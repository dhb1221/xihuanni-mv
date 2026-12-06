#!/usr/bin/env node
// shards.mjs — split the whole MV into N render jobs of frame ranges.
//
// The single source of truth for the shot table is scripts/render_all.sh itself
// (its SHOTS=(...) array), so this file can never drift from what render_all.sh
// renders.  Every shard is a half-open frame range [from, to) — the same
// convention as render_all.sh --from-frame/--to-frame and shoot.mjs --from/--to.
//
//   node scripts/shards.mjs                       # human table (default max 300 frames/job)
//   node scripts/shards.mjs --max=300 --json      # machine JSON: [{shot,part,from,to,frames,label}]
//   node scripts/shards.mjs --github              # {"include":[...]} for a workflow matrix
//   node scripts/shards.mjs --spf=12 --parallel=20 # also estimate wall-clock time
//
// Notes
//  - Shards never leave a tail smaller than --min frames: an orphan tail of 20
//    frames still pays a full 60-95 s browser cold start, so it is merged back.
//  - --shots=4,13 restricts the plan to some shots (useful for a repair run).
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

const shards = [];
for (let k = 0; k < seconds.length - 1; k++) {
  const shot = k + 1;
  if (ONLY.length && !ONLY.includes(shot)) continue;
  const a = sec2f(seconds[k]);
  const b = sec2f(seconds[k + 1]);
  const parts = cut(b - a, MAX, MIN);
  parts.forEach(([p0, p1], i) => {
    shards.push({
      shot,
      part: i + 1,
      parts: parts.length,
      from: a + p0,
      to: a + p1,
      frames: p1 - p0,
      label: 'S' + shot + 'p' + (i + 1) + 'of' + parts.length,
    });
  });
}

const total = shards.reduce((n, s) => n + s.frames, 0);
const heaviest = shards.reduce((m, s) => Math.max(m, s.frames), 0);

if (JSON_OUT) {
  if (GITHUB) {
    process.stdout.write(JSON.stringify({ include: shards }) + '\n');
  } else {
    process.stdout.write(JSON.stringify(shards, null, 2) + '\n');
  }
  process.exit(0);
}

const pad = (v, n) => String(v).padStart(n);
console.log(`shards: ${shards.length} jobs, ${total} frames, max ${MAX}/job, heaviest ${heaviest} frames\n`);
console.log('job  shot part  frames        from-   to  len');
shards.forEach((s, i) => {
  console.log(
    `${pad(i + 1, 3)} ${pad('S' + s.shot, 5)} ${s.part}/${s.parts} ${pad(s.from, 6)}-${pad(s.to, 6)} ${pad(s.frames, 4)}`
  );
});
if (total < 5650) {
  console.log(`\n!! plan covers ${total} of 5650 frames — pass every shot (drop --shots) for a full run`);
}
if (SPF > 0) {
  const jobSec = (n) => n * SPF + 95; // + one browser cold start per job (measured ~95 s)
  const totalSec = shards.reduce((t, s) => t + jobSec(s.frames), 0);
  const waves = Math.ceil(shards.length / PARALLEL);
  const wallSec = waves * jobSec(heaviest);
  const floorSec = totalSec / PARALLEL;
  const h = (sec) => `${Math.floor(sec / 3600)} h ${Math.round((sec % 3600) / 60)} min`;
  console.log(`\n@ ${SPF} s/frame, ${PARALLEL} jobs in parallel:`);
  console.log(`  one job: ${jobSec(heaviest)} s (${h(jobSec(heaviest))}) — the 350 min job limit allows ${Math.floor((330 * 60 - 95) / SPF)} frames`);
  console.log(`  ${shards.length} jobs = ${waves} wave(s) × ${h(jobSec(heaviest))} → wall clock ≈ ${h(wallSec)} (floor ${h(floorSec)})`);
  console.log(`  total runner time: ${h(totalSec)}`);
}
