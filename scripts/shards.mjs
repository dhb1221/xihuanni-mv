#!/usr/bin/env node
// shards.mjs — split the whole MV into N render jobs of frame ranges.
//
// The single source of truth for the shot table is scripts/render_all.sh itself
// (its SHOTS=(...) array), so this file can never drift from what render_all.sh
// renders.  Every shard is a half-open frame range [from, to) — the same
// convention as render_all.sh --from-frame/--to-frame and shoot.mjs --from/--to.
//
//   node scripts/shards.mjs                          # human table (default max 300 frames/job)
//   node scripts/shards.mjs --max=300 --json         # machine JSON: [{shot,part,from,to,frames,label}]
//   node scripts/shards.mjs --github                 # {"include":[...]} for a workflow matrix
//   node scripts/shards.mjs --spf=12 --parallel=20   # also estimate wall-clock time
//   node scripts/shards.mjs --exact=60               # 60 equal shards, may cross shots (noplate=1 only!)
//   node scripts/shards.mjs --exact=60 --repo-count=3 --repo-index=1
//                                                    # this repo's contiguous share of the plan
//   node scripts/shards.mjs --missing=out/frames --json
//                                                    # which frame ranges are still missing/too small
//
// Notes
//  - Shards never leave a tail smaller than --min frames: an orphan tail of 20
//    frames still pays a full 60-95 s browser cold start, so it is merged back.
//  - --shots=4,13 restricts the plan to some shots (useful for a repair run).
//  - --exact crosses shot boundaries on purpose.  With NOPLATE=1 there is no
//    per-shot plate cache to lose, and the only per-page cost (browser cold
//    start) is paid once per shard, not once per shot.  Do NOT use --exact with
//    plates: MAX_PLATES is 12 and a page that walks over the 12th shot loses
//    the bake and falls back to painting every frame (50-176 s/frame).
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const HERE = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const arg = (name, dflt) => {
  const hit = process.argv.slice(2).find((a) => a === '--' + name || a.startsWith('--' + name + '='));
  if (hit === undefined) return dflt;
  return hit === '--' + name ? true : hit.slice(hit.indexOf('=') + 1);
};
const MAX = Number(arg('max', 300));
const MIN = Number(arg('min', 120));
const FPS = Number(arg('fps', 24));
const SPF = Number(arg('spf', 0));
const PARALLEL = Number(arg('parallel', 20));
const EXACT = Number(arg('exact', 0));
const REPO_COUNT = Number(arg('repo-count', 1));
const REPO_INDEX = Number(arg('repo-index', 0));
const MISSING = String(arg('missing', ''));
const MIN_BYTES = Number(arg('min-bytes', 6000));
const BUDGET = Number(arg('budget', 19000)); // render seconds per job (350 min limit minus install/upload/slack)
const LOG = String(arg('log', ''));
const COSTS_RAW = String(arg('costs', ''));
const ONLY = String(arg('shots', ''))
  .split(',')
  .map((s) => Number(s.trim()))
  .filter((n) => n > 0);
const JSON_OUT = !!arg('json', false) || !!arg('github', false);
const GITHUB = !!arg('github', false);

if (!(MAX > 0) || MAX > 2000) {
  console.error('--max must be 1..2000 frames per job');
  process.exit(2);
}
if (EXACT < 0 || EXACT > 2000) {
  console.error('--exact must be 1..2000 shards');
  process.exit(2);
}
if (!(REPO_COUNT >= 1) || REPO_COUNT > 10) {
  console.error('--repo-count must be 1..10');
  process.exit(2);
}
if (!(REPO_INDEX >= 0) || REPO_INDEX >= REPO_COUNT) {
  console.error(`--repo-index must be 0..${REPO_COUNT - 1} (--repo-count=${REPO_COUNT})`);
  process.exit(2);
}

const sh = fs.readFileSync(path.join(ROOT, 'scripts/render_all.sh'), 'utf8');
const shotsLine = sh.match(/^SHOTS=\((.*)\)\s*$/m);
if (!shotsLine) {
  console.error('cannot find SHOTS=(...) in scripts/render_all.sh');
  process.exit(1);
}
const seconds = shotsLine[1]
  .trim()
  .split(/\s+/)
  .map(Number);
if (seconds.length < 2 || seconds.some((n) => !Number.isFinite(n))) {
  console.error('bad SHOTS array in scripts/render_all.sh: ' + shotsLine[1]);
  process.exit(1);
}
const sec2f = (s) => Math.round(s * FPS);
const TOTAL = sec2f(seconds[seconds.length - 1]);
const pad = (v, n) => String(v).padStart(n, '0'); // filenames: zero fill
const col = (v, n) => String(v).padStart(n, ' '); // table columns: space fill

// ------------------------------------------------------- per-shot cost model
// Frame counts alone are a bad way to balance jobs: S1 costs ~2.7x S4 per frame.
// A shard gets frames_per_job = BUDGET / spf(shot), so every job takes about the
// same wall-clock no matter which shot it renders.  Costs come from --costs
// (shot:seconds pairs) and/or --log (a shoot.mjs log with "t=40s  66209 ms"
// lines), which is how the real numbers get in.
const SPF_BY_SHOT = new Map();
if (COSTS_RAW) {
  for (const part of COSTS_RAW.split(',').map((s) => s.trim()).filter(Boolean)) {
    const [k, v] = part.split(':').map(Number);
    if (!(k >= 1 && v > 0)) {
      console.error(`bad --costs entry "${part}" (want shot:seconds, e.g. --costs=1:176,4:66)`);
      process.exit(2);
    }
    SPF_BY_SHOT.set(k, v);
  }
}
if (LOG) {
  const sums = new Map();
  const counts = new Map();
  for (const line of fs.readFileSync(LOG, 'utf8').split('\n')) {
    const m = line.match(/t=(\d+)s\s+(\d+)\s*ms/);
    if (!m) continue;
    const t = Number(m[1]);
    let shot = 0;
    for (let k = 0; k < seconds.length - 1; k++) {
      if (t >= seconds[k] && t < seconds[k + 1]) {
        shot = k + 1;
        break;
      }
    }
    if (!shot) continue;
    sums.set(shot, (sums.get(shot) || 0) + Number(m[2]) / 1000);
    counts.set(shot, (counts.get(shot) || 0) + 1);
  }
  for (const [shot, sum] of sums) SPF_BY_SHOT.set(shot, Math.round((sum / counts.get(shot)) * 10) / 10);
  if (!SPF_BY_SHOT.size) console.error('--log: no "t=<sec>s  <ms> ms" lines found (nothing to learn)');
}
const DEFAULT_SPF = 66; // measured noplate steady state; only used for shots with no cost data
const costOf = (shot) => SPF_BY_SHOT.get(shot) ?? (SPF || DEFAULT_SPF); // s/frame
const perShotMax = (shot) => Math.max(1, Math.min(MAX, Math.floor(BUDGET / Math.max(1, costOf(shot)))));
const HAVE_COSTS = SPF_BY_SHOT.size > 0;
if (HAVE_COSTS && SPF_BY_SHOT.size < seconds.length - 1) {
  const unknown = [];
  for (let k = 1; k < seconds.length; k++) if (!SPF_BY_SHOT.has(k)) unknown.push('S' + k);
  console.error(`cost data missing for ${unknown.join(' ')} — using ${SPF || DEFAULT_SPF} s/frame for those`);
}
const costOfShard = (s) => {
  let sec = 0;
  for (const shot of s.shots) {
    const a = Math.max(s.from, sec2f(seconds[shot - 1]));
    const b = Math.min(s.to, sec2f(seconds[shot]));
    if (b > a) sec += (b - a) * costOf(shot);
  }
  return sec;
};

// ---------------------------------------------------------------- --missing
// Report the frame ranges that are absent (or smaller than MIN_BYTES, i.e. a
// blank/failed frame) under a frame directory.  Output is directly usable as
// finish.yml ranges / render_all.sh --from-frame/--to-frame arguments.
if (MISSING) {
  const dir = path.isAbsolute(MISSING) ? MISSING : path.join(ROOT, MISSING);
  if (!fs.existsSync(dir)) {
    console.error(`--missing: ${dir} does not exist (no frames rendered yet?)`);
    process.exit(1);
  }
  const ranges = [];
  let missing = 0;
  for (let f = 0; f < TOTAL; f++) {
    const p = path.join(dir, 'f' + pad(f, 5) + '.jpg');
    let ok = false;
    try {
      ok = fs.statSync(p).size >= MIN_BYTES;
    } catch {
      ok = false;
    }
    if (ok) continue;
    missing++;
    const last = ranges[ranges.length - 1];
    if (last && f === last.to) last.to = f + 1;
    else ranges.push({ from: f, to: f + 1 });
  }
  if (JSON_OUT) {
    process.stdout.write(JSON.stringify(ranges) + '\n');
    process.exit(0);
  }
  console.log(`frames in ${dir}: ${TOTAL - missing}/${TOTAL} ok, ${missing} missing or < ${MIN_BYTES} B`);
  console.log(`missing in ${ranges.length} contiguous range(s):`);
  ranges.slice(0, 40).forEach((r) => {
    console.log(
      `  ${col(r.from, 5)}-${col(r.to, 5)}  ${col(r.to - r.from, 4)} frames  ` +
        `→ bash scripts/render_all.sh --from-frame=${r.from} --to-frame=${r.to}`
    );
  });
  if (ranges.length > 40) console.log(`  … ${ranges.length - 40} more range(s); use --json for the full list`);
  process.exit(0);
}

// ---------------------------------------------------------------- shard plan
const shotAt = (f) => {
  for (let k = 0; k < seconds.length - 1; k++) {
    if (f >= sec2f(seconds[k]) && f < sec2f(seconds[k + 1])) return k + 1;
  }
  return seconds.length - 1;
};
const shotsIn = (from, to) => {
  const list = [];
  for (let k = 0; k < seconds.length - 1; k++) {
    const a = sec2f(seconds[k]);
    const b = sec2f(seconds[k + 1]);
    if (a < to && b > from) list.push(k + 1);
  }
  return list;
};

// Split [len] frames into k parts as evenly as possible, then fold a tail that
// would be smaller than MIN frames back into the previous part.
function cut(len, max, min) {
  let k = Math.max(1, Math.ceil(len / max));
  for (;;) {
    const size = Math.ceil(len / k);
    const parts = [];
    for (let s = 0; s < len; s += size) parts.push([s, Math.min(s + size, len)]);
    const tail = parts[parts.length - 1];
    if (parts.length > 1 && tail[1] - tail[0] < min) {
      parts.pop();
      parts[parts.length - 1][1] = len;
    }
    const biggest = Math.max(...parts.map(([a, b]) => b - a));
    if (biggest <= max || k === 1) return parts;
    k += 1;
  }
}

const label = (sl, i, n) =>
  (sl.length === 1 ? 'S' + sl[0] : 'S' + sl[0] + '-S' + sl[sl.length - 1]) + 'p' + (i + 1) + 'of' + n;

let shards = [];
if (EXACT > 0) {
  // Cut points: equal frame counts normally, equal *cost* once per-shot costs
  // are known (a shard straddling S1 must get fewer frames than one in S4).
  const cuts = [];
  if (HAVE_COSTS) {
    const cum = new Float64Array(TOTAL + 1);
    for (let f = 0; f < TOTAL; f++) cum[f + 1] = cum[f] + costOf(shotAt(f));
    for (let i = 1; i < EXACT; i++) {
      const target = (cum[TOTAL] * i) / EXACT;
      let lo = 0;
      let hi = TOTAL;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] < target) lo = mid + 1;
        else hi = mid;
      }
      cuts.push(lo);
    }
  } else {
    for (let i = 1; i < EXACT; i++) cuts.push(Math.round((i * TOTAL) / EXACT));
  }
  const bounds = [0, ...cuts.filter((c) => c > 0 && c < TOTAL), TOTAL].filter(
    (v, i, arr) => i === 0 || v !== arr[i - 1]
  );
  for (let i = 0; i + 1 < bounds.length; i++) {
    const from = bounds[i];
    const to = bounds[i + 1];
    const sl = shotsIn(from, to);
    shards.push({
      shot: sl[0],
      shots: sl,
      part: i + 1,
      parts: bounds.length - 1,
      from,
      to,
      frames: to - from,
      label: label(sl, i, bounds.length - 1),
    });
  }
} else {
  for (let k = 0; k < seconds.length - 1; k++) {
    const shot = k + 1;
    if (ONLY.length && !ONLY.includes(shot)) continue;
    const a = sec2f(seconds[k]);
    const b = sec2f(seconds[k + 1]);
    const parts = cut(b - a, perShotMax(shot), MIN);
    parts.forEach(([p0, p1], i) => {
      shards.push({
        shot,
        shots: [shot],
        part: i + 1,
        parts: parts.length,
        from: a + p0,
        to: a + p1,
        frames: p1 - p0,
        label: label([shot], i, parts.length),
      });
    });
  }
}

// ---------------------------------------------- per-repo contiguous partition
let planSize = shards.length;
if (REPO_COUNT > 1) {
  const a = Math.floor((REPO_INDEX * planSize) / REPO_COUNT);
  const b = Math.floor(((REPO_INDEX + 1) * planSize) / REPO_COUNT);
  const share = shards.slice(a, b).map((s, i) => ({
    ...s,
    repo_index: REPO_INDEX,
    repo_count: REPO_COUNT,
    global: a + i + 1,
    of_total: planSize,
    part: i + 1,
    parts: b - a,
  }));
  shards = share;
}

const total = shards.reduce((n, s) => n + s.frames, 0);
const heaviest = shards.length ? shards.reduce((m, s) => Math.max(m, s.frames), 0) : 0;
const repoNote =
  REPO_COUNT > 1 ? ` (repo ${REPO_INDEX + 1}/${REPO_COUNT} of a ${planSize}-shard plan)` : '';

if (JSON_OUT) {
  const out = GITHUB ? { include: shards } : shards;
  process.stdout.write(JSON.stringify(out) + '\n');
  process.exit(0);
}

const slowest = HAVE_COSTS ? Math.max(...shards.map(costOfShard)) : 0;
console.log(
  `shards: ${shards.length} jobs, ${total} frames${repoNote}, ` +
    (EXACT > 0 ? `exact ${EXACT}, ` : `max ${MAX}/job, `) +
    `heaviest ${heaviest} frames` +
    (HAVE_COSTS ? `, slowest ≈ ${Math.round(slowest / 60)} min` : '') +
    '\n'
);
if (HAVE_COSTS) {
  const spf = [...SPF_BY_SHOT.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => `S${k}=${v}s`);
  console.log(`cost model: ${spf.join(' ')}  (budget ${Math.round(BUDGET / 60)} min/job)\n`);
}
console.log('job  repo shots      from-   to  len' + (HAVE_COSTS ? '  est' : ''));
shards.forEach((s, i) => {
  const shots = s.shots.length === 1 ? String(s.shots[0]) : `${s.shots[0]}..${s.shots[s.shots.length - 1]}`;
  const est = HAVE_COSTS ? '  ' + col(Math.round(costOfShard(s) / 60), 3) + 'm' : '';
  console.log(
    `${col(i + 1, 3)} ${s.repo_count > 1 ? col(s.repo_index + 1, 4) : '  - '} ${col(shots, 10)} ` +
      `${col(s.from, 6)}-${col(s.to, 6)} ${col(s.frames, 4)}${est}`
  );
});
if (HAVE_COSTS && slowest > 350 * 60) {
  const bad = shards.filter((s) => costOfShard(s) > 350 * 60).length;
  console.log(`\n!! ${bad} job(s) estimated over the 350 min job limit — lower --max or raise --exact`);
}
if (total < TOTAL && !REPO_COUNT) {
  console.log(`\n!! plan covers ${total} of ${TOTAL} frames — pass every shot (drop --shots) for a full run`);
}
if (SPF > 0 || HAVE_COSTS) {
  const COLD = 95; // one browser cold start per job (measured 95-116 s)
  const jobSec = (s) => (HAVE_COSTS ? costOfShard(s) : SPF * s.frames) + COLD;
  const totalSec = shards.reduce((t, s) => t + jobSec(s), 0);
  const waves = Math.ceil(shards.length / PARALLEL);
  const heavyS = shards.reduce((a, b) => (jobSec(b) > jobSec(a) ? b : a), shards[0]);
  const heavy = jobSec(heavyS);
  const wallSec = (waves - 1) * heavy + jobSec(shards[0]); // slowest job per wave + fast tail
  const floorSec = totalSec / PARALLEL;
  const h = (sec) => `${Math.floor(sec / 3600)} h ${Math.round((sec % 3600) / 60)} min`;
  console.log(`\n${Math.min(PARALLEL, shards.length)} jobs in parallel${HAVE_COSTS ? '' : ` @ ${SPF} s/frame`}:`);
  console.log(`  slowest job: ${Math.round(heavy / 60)} min (${heavyS.label}) — the 350 min job limit allows ~${Math.floor((330 * 60 - COLD) / (HAVE_COSTS ? costOf(heavyS.shot) : SPF))} frames of its shot`);
  console.log(`  ${shards.length} jobs = ${waves} wave(s) → wall clock ≈ ${h(wallSec)} (floor ${h(floorSec)})`);
  console.log(`  total runner time: ${h(totalSec)}`);
}
