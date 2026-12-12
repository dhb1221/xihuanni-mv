#!/usr/bin/env node
/**
 * farm_setup.mjs — 渲染农场准备：把主仓的同一个 tree 镜像到 N 个 public 仓，
 * 用来把 20 job/仓库 的并发上限乘上去（多仓 = 多份 20 并发）。
 *
 * 默认 dry-run（只读 + 打印计划）。加 --execute 才建仓/建 commit/建 ref。
 *
 *   # 1) 先看计划（安全，只发 GET）
 *   node scripts/farm_setup.mjs --mirrors=xihuanni-mv-r2,xihuanni-mv-r3
 *
 *   # 2) 真正建仓（token 需要 repo 权限；建仓是账号级操作）
 *   node scripts/farm_setup.mjs --mirrors=xihuanni-mv-r2,xihuanni-mv-r3 --execute
 *
 *   # 3) 建完做「两仓并发」实测：A 仓 20 个探针 + B 仓 5 个探针
 *   node scripts/farm_setup.mjs --mirrors=xihuanni-mv-r2,xihuanni-mv-r3 --probe --execute
 *
 *   # 只检查现状（仓存在吗？tree 一致吗？）
 *   node scripts/farm_setup.mjs --mirrors=xihuanni-mv-r2,xihuanni-mv-r3 --check
 *
 * 关键点：镜像 commit 用 `tree = 主仓 tree.sha` 且 `parents = []` 造 **root commit**，
 * 所以镜像仓的历史与主仓完全无关但源码逐字节相同；渲染产物仍可跨仓按帧区间合并。
 * 脚本最后会断言每个镜像的 tree.sha 与主仓一致，不一致就拒绝继续。
 */
import fs from 'node:fs';

const args = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) args[m[1]] = m[2] === undefined ? '1' : m[2];
}
const DRY = args.execute !== '1';
const TOKEN = args.token || (fs.existsSync('/tmp/ghtoken') ? fs.readFileSync('/tmp/ghtoken', 'utf8').trim() : '');
const SOURCE = String(args.source || 'dhb1221/xihuanni-mv');
const OWNER = String(args.owner || SOURCE.split('/')[0]);
const MIRRORS = String(args.mirrors || 'xihuanni-mv-r2,xihuanni-mv-r3').split(',').map((s) => s.trim()).filter(Boolean)
  .map((n) => (n.includes('/') ? n : `${OWNER}/${n}`));
const MANIFEST = String(args.manifest || '/tmp/farm-manifest.json');
const CHROME_WORKFLOW = String(args.workflow || 'preview.yml');
const log = (...a) => console.log(...a);

function die(msg) { console.error('ERROR:', msg); process.exit(1); }

async function api(path, opts = {}) {
  const url = path.startsWith('http') ? path : `https://api.github.com${path}`;
  const headers = {
    Authorization: 'Bearer ' + TOKEN,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'dsh-farm-setup',
    ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    ...(opts.headers || {}),
  };
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
      const text = await r.text();
      let body = null;
      try { body = text ? JSON.parse(text) : null; } catch { body = text; }
      if (r.status >= 500 && attempt < 3) { await sleep(1500 * attempt); continue; }
      return { status: r.status, body };
    } catch (e) {
      if (attempt === 3) return { status: 0, body: String(e) };
      await sleep(1500 * attempt);
    }
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sourceTree() {
  const r = await api(`/repos/${SOURCE}/commits/main`);
  if (r.status !== 200) die(`cannot read ${SOURCE} main: HTTP ${r.status}`);
  return { sha: r.body.sha, tree: r.body.commit.tree.sha, message: r.body.commit.message.split('\n')[0] };
}

async function ensureRepo(full) {
  const r = await api(`/repos/${full}`);
  if (r.status === 200) { log(`  = ${full} exists (default_branch=${r.body.default_branch})`); return r.body; }
  if (r.status !== 404) die(`GET /repos/${full} -> HTTP ${r.status}`);
  if (DRY) { log(`  + would create ${full} (public)`); return null; }
  const c = await api('/user/repos', { method: 'POST', body: { name: full.split('/')[1], private: false, auto_init: false, description: 'xihuanni MV render farm mirror (same tree as main repo)' } });
  if (c.status !== 201) die(`create ${full} -> HTTP ${c.status} ${JSON.stringify(c.body).slice(0, 200)}`);
  log(`  + created ${full} (public)`);
  await sleep(2500); // GitHub 刚建仓时 git/* API 可能短暂 409
  return c.body;
}

async function ensureActions(full) {
  if (DRY) { log(`  * would enable Actions on ${full}`); return; }
  const r = await api(`/repos/${full}/actions/permissions`, { method: 'PUT', body: { enabled: true, allowed_actions: 'all', sha_pinning_required: false } });
  if (r.status === 204) log(`  * Actions enabled`);
  else if (r.status === 403 || r.status === 404) log(`  ! cannot set Actions permissions (HTTP ${r.status}) — 在网页 Settings → Actions 里手动确认可跑`);
  else log(`  ? Actions permissions -> HTTP ${r.status}`);
}

async function mirrorTree(full, tree) {
  // 已存在 main → 对比；不同则 fast-forward 一个新 commit
  let head = null;
  const ref = await api(`/repos/${full}/git/ref/heads/main`);
  if (ref.status === 200) {
    head = ref.body.object.sha;
    const c = await api(`/repos/${full}/git/commits/${head}`);
    if (c.status !== 200) die(`read ${full} main commit -> HTTP ${c.status}`);
    if (c.body.tree.sha === tree.sha) { log(`  ✓ ${full} already at tree ${tree.sha.slice(0, 7)} (${head.slice(0, 7)})`); return { commit: head, tree: tree.sha }; }
  } else if (ref.status !== 404) die(`GET ${full} ref -> HTTP ${ref.status}`);

  const message = `mirror of ${SOURCE}@${tree.sha.slice(0, 7)} — ${tree.message}`;
  if (DRY) {
    log(`  + would create ${head ? 'fast-forward' : 'root'} commit on ${full}: tree=${tree.sha.slice(0, 7)} parents=[${head ? head.slice(0, 7) : ''}]`);
    return { commit: '(dry)', tree: tree.sha };
  }
  const commit = await api(`/repos/${full}/git/commits`, { method: 'POST', body: { message, tree: tree.sha, parents: head ? [head] : [] } });
  if (commit.status !== 201) die(`create commit on ${full} -> HTTP ${commit.status} ${JSON.stringify(commit.body).slice(0, 200)}`);
  const sha = commit.body.sha;
  const upd = head
    ? await api(`/repos/${full}/git/refs/heads/main`, { method: 'PATCH', body: { sha, force: false } })
    : await api(`/repos/${full}/git/refs`, { method: 'POST', body: { ref: 'refs/heads/main', sha } });
  if (upd.status !== 200 && upd.status !== 201) die(`set ${full} main -> HTTP ${upd.status} ${JSON.stringify(upd.body).slice(0, 200)}`);
  log(`  ✓ ${full} main = ${sha.slice(0, 7)} (tree ${tree.sha.slice(0, 7)}, ${head ? 'fast-forward' : 'root commit'})`);
  return { commit: sha, tree: tree.sha };
}

async function probeWorkflow(full) {
  // 优先用 probe.yml（matrix 20 + input n，跑 sleep 100，最便宜）；没有才退回 preview 1 帧
  for (const wf of [String(args['probe-workflow'] || 'probe.yml'), 'preview.yml']) {
    const r = await api(`/repos/${full}/contents/.github/workflows/${wf}?ref=main`);
    if (r.status === 200) return wf;
  }
  return 'preview.yml';
}

async function dispatchProbe(full, n) {
  const wf = await probeWorkflow(full);
  const body = wf === 'preview.yml'
    ? { ref: 'main', inputs: { times: '6,9.45', res: '1', chunk: '2', noplate: '1', pagetimeout: '600000', timeout: '600000' } }
    : { ref: 'main', inputs: { n: String(n) } };
  const r = await api(`/repos/${full}/actions/workflows/${wf}/dispatches`, { method: 'POST', body });
  if (r.status === 204) { log(`  ${full}: dispatched ${wf} (n=${n})`); return n; }
  log(`  ! dispatch ${full} ${wf} -> HTTP ${r.status} ${JSON.stringify(r.body).slice(0, 160)}`);
  return 0;
}

async function sampleConcurrency(mirrors, ms) {
  const samples = [];
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const row = { t: Math.round((Date.now() - t0) / 1000) };
    let total = 0;
    for (const full of mirrors) {
      const r = await api(`/repos/${full}/actions/runs?per_page=100&status=in_progress`);
      const n = r.status === 200 ? r.body.total_count : -1;
      row[full.split('/')[1]] = n;
      if (n > 0) total += n;
    }
    row.total = total;
    samples.push(row);
    log(`  t+${row.t}s  ` + mirrors.map((m) => `${m.split('/')[1]}=${row[m.split('/')[1]]}`).join(' ') + `  total=${total}`);
    await sleep(20000);
  }
  return samples;
}

/* ---------------- main ---------------- */
log(`farm_setup: mode=${DRY ? 'DRY-RUN (加 --execute 才动手)' : 'EXECUTE'}  source=${SOURCE}`);
if (!TOKEN) die('no token: pass --token= or create /tmp/ghtoken');
const maintree = await sourceTree();
log(`source main: ${maintree.sha.slice(0, 7)} tree=${maintree.tree.slice(0, 7)} "${maintree.message}"`);

if (args.check === '1') {
  for (const full of MIRRORS) {
    const r = await api(`/repos/${full}`);
    if (r.status === 404) { log(`${full}: missing`); continue; }
    const c = await api(`/repos/${full}/commits/main`);
    const same = c.status === 200 && c.body.commit.tree.sha === maintree.tree;
    log(`${full}: exists, main=${c.status === 200 ? c.body.sha.slice(0, 7) : '?'}, tree ${same ? 'MATCHES main' : 'differs'}`);
  }
  process.exit(0);
}

const done = [];
for (const full of MIRRORS) {
  log(`\n[mirror] ${full}`);
  await ensureRepo(full);
  const m = await mirrorTree(full, maintree);
  await ensureActions(full);
  const v = await api(`/repos/${full}/commits/main`);
  if (!DRY && v.status === 200 && v.body.commit.tree.sha !== maintree.tree) die(`tree mismatch on ${full}: ${v.body.commit.tree.sha} != ${maintree.tree}`);
  done.push({ repo: full, commit: m.commit, tree: m.tree });
}

const manifest = { source: SOURCE, source_main: maintree.sha, tree: maintree.tree, mirrors: done, at: new Date().toISOString() };
if (!DRY) { fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2)); log(`\nmanifest -> ${MANIFEST}`); }
log(`\n${DRY ? 'dry-run finished — nothing created.' : 'mirrors ready.'}`);
log(`下一步（plan 里 --repo-index/--repo-count 用这些仓名）：`);
for (const m of done) log(`  ${m.repo}  (main=${String(m.commit).slice(0, 7)}, tree=${String(m.tree).slice(0, 7)})`);

if (args.probe === '1') {
  if (DRY) die('--probe needs --execute (it dispatches real runs)');
  const A = done[0], B = done[done.length - 1];
  const na = Number(args['probe-a'] || 20), nb = Number(args['probe-b'] || 5);
  const wait = Number(args['probe-wait'] || 240000);
  log(`\n[probe] A=${A.repo} x${na}, B=${B.repo} x${nb}, sampling ${wait} ms`);
  const a = await dispatchProbe(A.repo, na);
  const b = await dispatchProbe(B.repo, nb);
  reportProbe(await sampleConcurrency([A.repo, B.repo], wait), A.repo, B.repo, a, b);
}

function reportProbe(samples, A, B, na, nb) {
  const max = (k) => Math.max(...samples.map((s) => s[k] || 0));
  const last = samples[samples.length - 1] || {};
  const A2 = A.split('/')[1], B2 = B.split('/')[1];
  log(`\nprobe result: peak A=${max(A2)} (dispatched ${na})  peak B=${max(B2)} (dispatched ${nb})  peak total=${Math.max(...samples.map((s) => s.total))}`);
  const verdict = max(A2) >= 15 && max(B2) >= 3
    ? 'PER-REPO limit: 两个仓同时跑量超过 20 → 多仓并行成立，可以上双仓方案'
    : 'looks ACCOUNT-wide (or runners starved): 两仓合计没超过 20 → 多仓不加并发，先用单仓 + 更细分片';
  log(verdict);
  log(`peak snapshot: ${JSON.stringify(samples.reduce((a, b) => (b.total > (a.total || 0) ? b : a), {}))}`);
}
