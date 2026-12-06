// shoot.mjs — memory-safe frame renderer for this phone (no GPU, software WebGL via lavapipe).
// Two modes:
//   preview  node scripts/shoot.mjs --times=0.6,4,8 --out=out/check/s1 [--res=.5 --q=.82]
//   range    node scripts/shoot.mjs --from=0 --to=240 --out=out/frames [--fps=24 --res=.5 --q=.9]
// Preview mode writes f%02d.jpg (position in the list, always overwritten).
// Range mode writes f%05d.jpg = frame index (i / fps), the layout render.mjs --encode and
// scripts/render_all.sh expect, and SKIPS frames that already exist (that is the resume path).
//
// Why this is written the way it is (this phone has ~3 GB free and the App gets LMK-killed when a
// headless Chromium page grows): the page — i.e. the whole software GL renderer, all of p5.brush's
// masks and framebuffers — is thrown away every --chunk frames (default 1 = every frame) and opened
// fresh for the next one. A frame that comes out blank/black (dropped GL context, OOM'd page) is
// retried up to --retries times (default 2) with a NEW page, and whatever still fails is listed in
// <out>/failed.txt instead of being silently written as a black JPEG.
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, writeFileSync, appendFileSync, renameSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

// ---------- args ----------
const args = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) args[m[1]] = m[2] ?? true;
}
const num = (v, d) => { const n = +(v ?? d); return Number.isFinite(n) ? n : d; };
const FPS = Math.max(1, num(args.fps, 24));
const Q = num(args.q, .9);
const RES = args.res ?? .5;
const OUT = String(args.out || (args.times ? 'out/check/shot' : 'out/frames'));
const CHUNK = Math.max(1, Math.round(num(args.chunk, 1)));     // frames per page; 1 = release the page after every frame
const RETRIES = Math.max(0, Math.round(num(args.retries, 2)));  // extra attempts for one time point
const MIN = num(args.min, 6000);                               // bytes; a real 960x540 frame is 30-80 kB
const TIMEOUT = num(args.timeout, 300000);                     // ms per frame before the page is considered hung
const PAGETIMEOUT = num(args.pagetimeout, 240000);              // ms to wait for window.ready; plate bakes can push a cold page well past 2 min
const KEEP = !!args.keep;                                      // one page for the whole run (fast, leaks)
const GUARD = Math.round(num(args.guard, 700));                 // MB of MemAvailable required before opening a page

const times = args.times ? String(args.times).split(',').filter(Boolean).map(Number) : null;
let from = Math.round(num(args.from, NaN)), to = Math.round(num(args.to, NaN));
if (!times) {
  if (!Number.isFinite(from)) from = 0;
  if (!Number.isFinite(to)) {
    console.error('usage: node scripts/shoot.mjs --from=0 --to=240 [--fps=24 --res=.5 --q=.9 --chunk=1]');
    console.error('       node scripts/shoot.mjs --times=0.6,4,8 --out=out/check/s1 [--res=.5 --q=.82]');
    process.exit(2);
  }
}

// ---------- chrome ----------
const CHROMES = [process.env.CHROME_PATH, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
  `${homedir()}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`];
const CHROME = CHROMES.find(p => p && existsSync(p));
if (!CHROME) { console.error('no chrome binary found (set CHROME_PATH)'); process.exit(1); }

mkdirSync(OUT, { recursive: true });
const FAILED = `${OUT}/failed.txt`;
try { writeFileSync(FAILED, ''); } catch { /* read-only dir is fatal anyway, first failure will show it */ }

// ---------- memory ----------
const rssMB = () => { try { const s = readFileSync('/proc/self/statm', 'utf8').split(' '); return Math.round(+s[1] * 4096 / 1048576); } catch { return -1; } };
const availMB = () => { try { const m = /MemAvailable:\s+(\d+) kB/.exec(readFileSync('/proc/meminfo', 'utf8')); return m ? Math.round(+m[1] / 1024) : -1; } catch { return -1; } };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// Never open (or keep) a page when the phone is already out of memory — that is what killed the App.
async function waitForMemory(tag) {
  for (let i = 0; i < 30; i++) {
    const av = availMB();
    if (av < 0 || av >= GUARD) return true;
    console.log(`[mem] only ${av} MB available (need ${GUARD}) before ${tag}; waiting 10 s (${i + 1}/30)`);
    await sleep(10000);
  }
  return false;
}

// ---------- browser ----------
let browser = null;
async function launch() {
  // GL_MODE=swiftshader for CI / GPUs without Vulkan; default keeps the phone's lavapipe path.
  const glMode = String(process.env.GL_MODE || 'vulkan').toLowerCase();
  const glArgs = glMode === 'swiftshader'
    ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--enable-unsafe-swiftshader'];
  return puppeteer.launch({
    executablePath: CHROME, headless: true, protocolTimeout: 0,
    args: ['--no-sandbox', '--allow-file-access-from-files', '--ignore-gpu-blocklist', ...glArgs,
      '--disable-dev-shm-usage', '--renderer-process-limit=1', '--js-flags=--max-old-space-size=2048',
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
      '--window-size=1920,1080', '--mute-audio']
  });
}

let page = null, pageN = 0, framesOnPage = 0;
const PAGE_LOGS = [];                                    // last lines the page logged, shown if it never becomes ready
async function openPage() {
  if (page) return page;                                  // reused until --chunk frames are done
  if (!browser) browser = await launch();
  if (!await waitForMemory('opening a page')) throw new Error('out of memory: MemAvailable stayed below ' + GUARD + ' MB');
  const t0 = Date.now();
  let pg;
  try { pg = await browser.newPage(); }
  catch (e) {                                             // the browser itself died: start a new one
    console.log('[browser] gone (' + String(e.message).split('\n')[0].slice(0, 80) + '), relaunching');
    try { await browser.close(); } catch { /* already gone */ }
    browser = await launch(); pg = await browser.newPage();
  }
  pg.on('pageerror', e => console.log('[page error]', String(e.message).split('\n')[0].slice(0, 160)));
  pg.on('error', e => console.log('[page crash]', String(e.message).split('\n')[0].slice(0, 160)));
  // Page-side diagnostics we deliberately log with a leading '[' (e.g. core.js's
  // `[plate] <key> <ms>` / `[plate] could not bake ...`) are forwarded too, so a CI
  // log tells whether the static plates really baked and how long each one took.
  pg.on('console', m => {
    const ty = m.type(), tx = m.text();
    PAGE_LOGS.push(ty + ' ' + tx.slice(0, 160));
    if (PAGE_LOGS.length > 60) PAGE_LOGS.shift();
    if (ty === 'error' || ty === 'warning' || (ty === 'log' && tx.startsWith('['))) console.log('[console:' + ty + ']', tx.slice(0, 220));
  });
  const extra = args.noplate ? '&noplate' : (args.glonly ? '&glonly' : '');
  await pg.goto(pathToFileURL(resolve('studio.html')).href + '?render&res=' + RES + extra, { waitUntil: 'domcontentloaded', timeout: 90000 });
  try {
    await pg.waitForFunction('window.ready === true', { timeout: PAGETIMEOUT, polling: 1000 });
  } catch (e) {
    // The page never said ready. Say WHY: which setup stage it died in, and what the page itself logged.
    const diag = await pageDiag(pg);
    console.log('[page diag] ready wait gave up after ' + PAGETIMEOUT / 1000 + ' s: ' + JSON.stringify(diag));
    throw e;
  }
  await pg.evaluate(() => Promise.race([document.fonts && document.fonts.ready, new Promise(r => setTimeout(r, 3000))])).catch(() => {});
  page = pg; framesOnPage = 0; pageN++;
  console.log(`[page] #${pageN} ready in ${((Date.now() - t0) / 1000).toFixed(1)} s  res=${RES}  avail=${availMB()} MB`);
  return page;
}
async function dropPage() {
  const pg = page; page = null; framesOnPage = 0;
  if (!pg) return;
  try { await pg.close(); } catch { /* already gone */ }
  if (!KEEP && pageN % 20 === 0) {                       // recycle the browser too, its GL driver state leaks as well
    try { await browser.close(); } catch { /* already gone */ }
    browser = null;
  }
}

// ---------- why did a page never become ready? ----------
async function pageDiag(pg) {
  const d = { logs: PAGE_LOGS.slice(-15) };
  try {
    const r = await Promise.race([
      pg.evaluate(() => ({
        readyState: document.readyState,
        ready: window.ready,
        renderAt: typeof window.renderAt,
        plateLog: !!window.__plateLog,
        flagged: Object.keys(window).filter(k => /^(boot|err|fail|stage|setup|plate|scene)/i.test(k)).slice(0, 12),
        body: ((document.body && document.body.innerText) || '').slice(0, 120),
      })),
      new Promise((_, rej) => setTimeout(() => rej(new Error('evaluate hung (page is blocked, not just slow)')), 15000)),
    ]);
    Object.assign(d, r);
  } catch (e) { d.probeErr = String(e.message).slice(0, 140); }
  return d;
}

// ---------- one frame ----------
async function renderOnce(t) {
  const pg = await openPage();
  const job = pg.evaluate((tt, q) => window.renderAt(tt, 'image/jpeg', q), t, Q);
  job.catch(() => {});                                   // a timed-out evaluate settles later; do not make it unhandled
  let timer = null;
  const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('frame timeout after ' + TIMEOUT + ' ms; page dropped')), TIMEOUT); });
  let url;
  try { url = await Promise.race([job, timeout]); } finally { clearTimeout(timer); }
  const b64 = url.slice(url.indexOf(',') + 1);
  const bytes = Math.round(b64.length * .75);
  if (bytes < MIN) throw new Error(`blank frame (${bytes} B < ${MIN}); the GL context most likely died`);
  framesOnPage++;
  return Buffer.from(b64, 'base64');
}

function save(file, buf) {
  writeFileSync(file + '.tmp', buf);
  renameSync(file + '.tmp', file);                       // atomic: a kill -9 never leaves a half frame behind
}

// ---------- plan ----------
function fileSize(f) { try { return statSync(f).size; } catch { return 0; } }
const plan = [];
if (times) {
  times.forEach((t, i) => plan.push({ t, file: `${OUT}/f${String(i).padStart(2, '0')}.jpg`, always: true, label: `t=${t}s` }));
} else {
  for (let i = from; i < to; i++) plan.push({ t: i / FPS, file: `${OUT}/f${String(i).padStart(5, '0')}.jpg`, frame: i });
}
const todo = plan.filter(j => j.always || fileSize(j.file) < MIN);
const skipped = plan.length - todo.length;
if (!todo.length) { console.log(`nothing to do: all ${plan.length} frames in ${OUT} already exist`); process.exit(0); }
console.log(`${todo.length}/${plan.length} frames to render → ${OUT}  (${skipped} already done, fps=${FPS} q=${Q} res=${RES} chunk=${CHUNK} retries=${RETRIES})`);

// ---------- run ----------
const failures = [];
const t0 = Date.now();
let done = 0, retried = 0;

async function shutdown() {
  await dropPage();
  try { if (browser) await browser.close(); } catch { /* already gone */ }
}
process.on('SIGINT', async () => { console.log('\ninterrupted — frames already written stay valid, rerun the same command to resume'); await shutdown(); process.exit(130); });

for (const job of todo) {
  let err = null, buf = null, ms = 0;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    if (!KEEP && framesOnPage >= CHUNK) await dropPage();       // release the page (and its GL memory) between frames
    const a = Date.now();
    try { buf = await renderOnce(job.t); ms = Date.now() - a; break; }
    catch (e) {
      ms = Date.now() - a; err = e;
      console.log(`[retry ${attempt + 1}/${RETRIES}] ${job.label ?? 'frame ' + job.frame} failed after ${ms} ms: ${String(e.message).split('\n')[0]}`);
      console.log('[stack] ' + String(e.stack || e).split('\n').slice(0, 6).join(' | ').slice(0, 900));
      await dropPage();                                        // a fresh context is the only reliable cure
      if (attempt < RETRIES) { retried++; await sleep(2000); }
    }
  }
  if (!buf) {
    failures.push({ job, err });
    appendFileSync(FAILED, `${job.frame ?? job.label}\t${job.t.toFixed(3)}\t${String(err && err.message).split('\n')[0]}\n`);
    continue;
  }
  save(job.file, buf);
  done++;
  console.log(`${String(job.frame ?? job.label).padEnd(12)} ${ms} ms  ${Math.round(buf.length / 1024)} kB  rss=${rssMB()} MB  avail=${availMB()} MB  [${done}/${todo.length}]`);
  if (!KEEP && framesOnPage >= CHUNK) await dropPage();
  if (done % 25 === 0) {
    const el = (Date.now() - t0) / 1000, per = el / done;
    console.log(`-- ${done}/${todo.length}  ${per.toFixed(1)} s/frame  ~${((todo.length - done) * per / 60).toFixed(0)} min left`);
  }
}

await shutdown();
const secs = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`done ${done}/${todo.length} frames in ${secs} s (${(secs / Math.max(1, done)).toFixed(1)} s/frame, ${retried} retries, ${pageN} pages)`);
if (failures.length) {
  console.log(`${failures.length} frame(s) FAILED — listed in ${FAILED}`);
  for (const f of failures) console.log(`  ${f.job.frame ?? f.job.label}: ${String(f.err && f.err.message).split('\n')[0]}`);
  process.exit(1);
}
