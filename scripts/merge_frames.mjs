#!/usr/bin/env node
/**
 * merge_frames.mjs — 从 N 个渲染 artifact 目录合并 5650 帧 → 校验 → 编码 → 拼图 → ffprobe
 *
 * 纯 Node（不用 bash）：下载用 fetch，解压用内置 zip 解析，编码/拼图/探测用 spawn 调 ffmpeg/ffprobe。
 * 默认 **dry-run**：只打印计划与将执行的命令，不写 out/、不拷帧、不编码。加 --execute 才真跑。
 *
 * 用法：
 *   # 从一次 workflow run 的 artifacts 合并（自动下载 + 解压到 /tmp/merge-frames/）
 *   node scripts/merge_frames.mjs --runs=48794612235
 *   node scripts/merge_frames.mjs --runs=111,222 --repo=dhb1221/xihuanni-mv
 *
 *   # 从已经下载好的目录合并（每个目录里可以有子目录）
 *   node scripts/merge_frames.mjs --dirs=/tmp/a,/tmp/b
 *
 *   # 真跑：下载/拷贝 → 合并 → 编码 → 拼图 → ffprobe
 *   node scripts/merge_frames.mjs --runs=111 --execute
 *
 * 常用开关：
 *   --frames=out/frames        合并目标目录（默认 out/frames）
 *   --mp4=out/xihuanni-mv.mp4  输出视频（默认 out/xihuanni-mv.mp4）
 *   --audio=assets/song.m4a    音轨（默认 assets/song.m4a）
 *   --total=5650               期望帧数（默认 5650）
 *   --min-bytes=6000           小于此值疑似黑帧（默认 6000）
 *   --max-bytes=900000         大于此值疑似撕裂/脏帧（默认 900000）
 *   --sheet=out/sheet.jpg      24 格拼图输出（默认 out/sheet.jpg）
 *   --token-file=/tmp/ghtoken  下载 artifact 用的 GitHub token
 *   --keep-tmp                 保留 /tmp/merge-frames 下载目录
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';

const args = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([\w-]+)(?:=(.*))?$/.exec(a);
  if (m) args[m[1]] = m[2] === undefined ? true : m[2];
}
const EXECUTE = !!args.execute;
const DRY = !EXECUTE;
const TOTAL = Number(args.total || 5650);
const MINB = Number(args['min-bytes'] || 6000);
const MAXB = Number(args['max-bytes'] || 900000);
const FRAMES = args.frames || 'out/frames';
const MP4 = args.mp4 || 'out/xihuanni-mv.mp4';
const AUDIO = args.audio || 'assets/song.m4a';
const SHEET = args.sheet || 'out/sheet.jpg';
const REPO = args.repo || 'dhb1221/xihuanni-mv';
const TMP = args.tmp || '/tmp/merge-frames';
const TOKEN_FILE = args['token-file'] || '/tmp/ghtoken';

const log = (...a) => console.log(...a);
const die = (msg) => { console.error('ERROR: ' + msg); process.exit(1); };

/* ---------------- 极简 zip 解压（store / deflate） ---------------- */
function unzip(buf, dest) {
  const sig = 0x06054b50;
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0 && i > buf.length - 66000; i--) {
    if (buf.readUInt32LE(i) === sig) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip (no EOCD)');
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  let written = 0;
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) throw new Error('bad central dir at ' + off);
    const method = buf.readUInt16LE(off + 10);
    const csize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const cmtLen = buf.readUInt16LE(off + 32);
    const lho = buf.readUInt32LE(off + 42);
    const name = buf.toString('utf8', off + 46, off + 46 + nameLen);
    off += 46 + nameLen + extraLen + cmtLen;
    if (name.endsWith('/')) continue;
    const lnl = buf.readUInt16LE(lho + 26);
    const lel = buf.readUInt16LE(lho + 28);
    const dataOff = lho + 30 + lnl + lel;
    const raw = buf.subarray(dataOff, dataOff + csize);
    const data = method === 0 ? raw : zlib.inflateRawSync(raw);
    const out = path.join(dest, name);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, data);
    written++;
  }
  return written;
}

/* ---------------- 下载 artifacts ---------------- */
async function downloadArtifacts(runIds, token) {
  const H = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'dsh-merge' };
  const dirs = [];
  for (const id of runIds) {
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/runs/${id}/artifacts?per_page=100`, { headers: H });
    if (r.status !== 200) die(`runs/${id}/artifacts -> HTTP ${r.status}`);
    const list = (await r.json()).artifacts.filter((a) => !a.expired);
    log(`run ${id}: ${list.length} artifact(s)`);
    for (const a of list) {
      const out = path.join(TMP, String(id), a.name);
      if (fs.existsSync(out)) { log(`  = ${a.name} (cached)`); dirs.push(out); continue; }
      if (DRY) { log(`  + ${a.name} (${a.size_in_bytes} B, ${a.archive_download_url})`); dirs.push(out); continue; }
      const z = await fetch(a.archive_download_url, { headers: H, redirect: 'follow' });
      if (z.status !== 200) die(`${a.name} download -> HTTP ${z.status}`);
      const buf = Buffer.from(await z.arrayBuffer());
      fs.mkdirSync(out, { recursive: true });
      const n = unzip(buf, out);
      log(`  ↓ ${a.name}: ${buf.length} B zip -> ${n} file(s)`);
      dirs.push(out);
    }
  }
  return dirs;
}

/* ---------------- 收集帧 ---------------- */
function collectFrames(dirs) {
  const map = new Map();
  const walk = (dir) => {
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else {
        const m = /^f(\d{5})\.jpg$/.exec(e.name);
        if (m) {
          const idx = Number(m[1]);
          const prev = map.get(idx);
          if (!prev) map.set(idx, p);
          else if (fs.statSync(p).size > fs.statSync(prev).size) map.set(idx, p);
        }
      }
    }
  };
  for (const d of dirs) walk(d);
  return map;
}

/* ---------------- 校验 ---------------- */
function validate(map) {
  const missing = [];
  for (let i = 0; i < TOTAL; i++) if (!map.has(i)) missing.push(i);
  const ranges = [];
  for (const i of missing) {
    const last = ranges[ranges.length - 1];
    if (last && last.to === i) last.to = i + 1;
    else ranges.push({ from: i, to: i + 1 });
  }
  const small = [], big = [];
  let bytes = 0;
  for (const [i, p] of map) {
    const sz = fs.statSync(p).size;
    bytes += sz;
    if (sz < MINB) small.push([i, sz]);
    if (sz > MAXB) big.push([i, sz]);
  }
  return { missing, ranges, small, big, bytes, avg: map.size ? Math.round(bytes / map.size) : 0 };
}

/* ---------------- 命令 ---------------- */
const FF = (argsArr, label) => {
  const cmd = ['ffmpeg', ...argsArr].join(' ');
  log(`$ ${cmd}`);
  if (DRY) return { status: 0 };
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'warning', ...argsArr], { stdio: 'inherit' });
  if (r.status !== 0) die(`${label} failed (ffmpeg exit ${r.status})`);
  return r;
};

function encodeCmd() {
  return ['-y', '-framerate', '24', '-i', path.join(FRAMES, 'f%05d.jpg'), '-i', AUDIO,
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-c:v', 'libx264', '-preset', 'slow',
    '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', '235.4', MP4];
}
function sheetCmd() {
  return ['-y', '-framerate', '24', '-i', path.join(FRAMES, 'f%05d.jpg'),
    '-vf', "select='not(mod(n\\,236))',scale=480:-1,tile=6x4", '-frames:v', '1', SHEET];
}

function ffprobe() {
  log(`$ ffprobe -v error -show_entries format=duration:stream=index,codec_type,codec_name,width,height,r_frame_rate -of default=nw=1 ${MP4}`);
  if (DRY) return;
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=index,codec_type,codec_name,width,height,r_frame_rate', '-of', 'default=nw=1', MP4], { encoding: 'utf8' });
  const txt = (r.stdout || '') + (r.stderr || '');
  log(txt.trim());
  const dur = Number((/duration=([\d.]+)/.exec(txt) || [])[1] || 0);
  const fps = (/r_frame_rate=(\d+)\/(\d+)/.exec(txt) || []).slice(1).map(Number);
  const ok = Math.abs(dur - 235.4) <= 0.4 && fps.length === 2 && fps[0] === 24 && fps[1] === 1 && /codec_type=audio/.test(txt);
  log(ok ? 'VERIFY OK' : 'VERIFY FAIL');
  if (!ok) process.exitCode = 1;
}

/* ---------------- main ---------------- */
const runIds = String(args.runs || '').split(',').map((s) => s.trim()).filter(Boolean);
const dirsArg = String(args.dirs || '').split(',').map((s) => s.trim()).filter(Boolean);
log(`merge_frames: mode=${DRY ? 'DRY-RUN (加 --execute 才会真正下载/拷贝/编码)' : 'EXECUTE'} total=${TOTAL} frames=${FRAMES} mp4=${MP4}`);
if (!runIds.length && !dirsArg.length) die('need --runs=<id[,id]> or --dirs=<dir[,dir]>');

let dirs = dirsArg;
if (runIds.length) {
  if (!fs.existsSync(TOKEN_FILE) && !DRY) die(`token file not found: ${TOKEN_FILE}`);
  const token = fs.existsSync(TOKEN_FILE) ? fs.readFileSync(TOKEN_FILE, 'utf8').trim() : '';
  dirs = await downloadArtifacts(runIds, token);
}
if (!dirs.length) die('no artifact directories');

// 1) 收集 + 校验
const map = collectFrames(dirs);
const v = validate(map);
log(`\n[1/5] frames: ${map.size}/${TOTAL} present, avg ${v.avg} B, ${(v.bytes / 1e6).toFixed(0)} MB total`);
if (v.missing.length) {
  log(`  MISSING ${v.missing.length} frame(s) in ${v.ranges.length} range(s):`);
  for (const r of v.ranges.slice(0, 12)) log(`    --from-frame=${r.from} --to-frame=${r.to}`);
  if (v.ranges.length > 12) log(`    ... and ${v.ranges.length - 12} more`);
} else log('  all frames present');
if (v.small.length) log(`  WARN <${MINB} B (黑帧嫌疑): ${v.small.slice(0, 8).map(([i, s]) => `f${i}(${s}B)`).join(' ')}${v.small.length > 8 ? ` …+${v.small.length - 8}` : ''}`);
if (v.big.length) log(`  WARN >${MAXB} B (撕裂嫌疑): ${v.big.slice(0, 8).map(([i, s]) => `f${i}(${s}B)`).join(' ')}`);

// 2) 合并
log(`\n[2/5] merge -> ${FRAMES}`);
if (!DRY) fs.mkdirSync(FRAMES, { recursive: true });
let copied = 0;
for (const [idx, src] of [...map.entries()].sort((a, b) => a[0] - b[0])) {
  const dst = path.join(FRAMES, `f${String(idx).padStart(5, '0')}.jpg`);
  if (!DRY) {
    if (path.resolve(src) !== path.resolve(dst)) fs.copyFileSync(src, dst);
  }
  copied++;
}
log(`  ${DRY ? 'would copy' : 'copied'} ${copied} frame(s)`);

// 3) 编码
log('\n[3/5] encode');
if (v.missing.length) {
  log(`  !! ${v.missing.length} frame(s) missing — refuse to encode a holed video`);
  process.exitCode = 1;
} else {
  FF(encodeCmd(), 'encode');
}

// 4) 拼图
log('\n[4/5] sheet (24 tiles)');
FF(sheetCmd(), 'sheet');

// 5) ffprobe
log('\n[5/5] ffprobe');
if (v.missing.length) log('  skipped (incomplete frames)');
else ffprobe();

if (!DRY && !args['keep-tmp'] && runIds.length) {
  try { fs.rmSync(TMP, { recursive: true, force: true }); log(`\nremoved ${TMP}`); } catch {}
}
log(`\n${DRY ? 'dry-run finished — nothing written. Re-run with --execute to do it.' : 'done.'}`);
