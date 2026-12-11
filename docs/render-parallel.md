# 多仓库并行渲染方案（render-ops 设计稿，未落地）

背景：单帧稳态 66 s（S4 实测 65–66 s，首帧 184 s 为页面预热）。全片 5650 帧 ≈ 6215 runner-分钟 ≈ 104 h。
单仓库 20 并发下墙钟下限 ≈ 5 h14（= 104 h / 20），实际分片波次后 7–10 h。
目标：用 2–3 个 public 仓库把墙钟压到 ~2–3 h，且**不降画面质量**（不砍 res、不砍 q、不砍 plate 之外的任何东西）。

---

## 0. 先做的前提验证（必须，1 次，~10 分钟）

GitHub 文档对"20 concurrent jobs"只写在账户级限额表里，没有明确写"每仓库"。方案完全依赖"每仓库 20"。
验证：镜像仓库就位后，**同一次提交**在两个仓库各派 5 个 shard 任务（每个 shard 只渲 20 帧，故意很小），
看两点：
- 两个仓库是否同时各跑 5 个 job（总 10 并发）；
- 单 shard 的 `[page] #1 ready` 与单帧耗时是否和单仓库一致（机队分数、真机 CPU 都是 4 vCPU，应当一致）。

若并发是**账号级**：本方案收益归零，退路是 ①场景侧降单帧成本（paint 调用密度，lead 已在做）②开第二个 GitHub 账号做镜像 ③接受通宵单仓库渲染。

---

## 1. 仓库命名与同步

| 角色 | 仓库 | 说明 |
|---|---|---|
| 主仓库 | `dhb1221/xihuanni-mv` | 唯一 Source of Truth，只做场景开发、plan、最终合并与交付 |
| 镜像 1 | `dhb1221/xihuanni-mv-r2` | 纯渲染农场，不接收 PR、不手工改文件 |
| 镜像 2 | `dhb1221/xihuanni-mv-r3` | 同上 |

同步规则（关键：三个仓库必须是**同一棵树**）：
- 用一次 API 提交把主仓库的 `HEAD` 树推进镜像：`GET /git/commits/{head}` → `POST /git/commits`（parents=[镜像当前 head] 或空树起点）→ `PATCH /git/refs/heads/main`。
  实际最简单的做法：`/git/trees/{tree_sha}` 拿到主仓库的 tree，直接给镜像造一个 `POST /git/commits {tree: <同一个 tree_sha>, message: "sync from main @<sha>"}`。这样镜像 commit 不同但**树相同**。
- 每次 dispatch 前把 `TREE_SHA`（`git rev-parse HEAD^{tree}` / `GET /git/commits/{head}` 的 tree.sha）写进 workflow 的 summary 和 artifact 名字里；
- 合并阶段断言 3 个仓库的 `tree_sha` 完全一致，不一致就拒绝合并（防止有人在镜像上偷偷改文件）。
- 镜像仓库：public、无需 secret（见 §4 variant A）；若走 variant B 才需要一个 PAT secret。

---

## 2. 分片分组（shard → repo）

单一事实来源仍是 `scripts/shards.mjs`（解析 `render_all.sh` 的 `SHOTS` 表）。新增两个开关：

- `--exact=N`：把 0..5650 **等分**成 N 个连续区间（每片 5650/N 帧），**允许跨镜**。
  理由：noplate=1 下没有 plate 缓存命中问题，跨镜不会额外开销；页面预热只发生一次（每片一次），与镜边界无关。
  （按镜对齐版本 `--max=M` 保留，用于"某镜重渲"的修补流程。）
- `--repo-count=R --repo-index=i`：把所有 shard 按**连续块**切给 R 个仓库：
  repo i 拿 `[floor(i*N/R), floor((i+1)*N/R))` 这些 shard。
  连续块的好处：每个仓库自己负责的帧区间是**一段连续视频**，segment 编码后可以直接按顺序拼，不需要全局寻址。

规模表（66 s/帧、每仓库 20 并发）：

| R | N | 每片帧数 | 每片时长 | 每仓 job | 波次 | 墙钟（渲染） |
|---|---|---|---|---|---|---|
| 1 | 40 | 141 | 2 h35 | 40 | 2 | ~5 h14 |
| 1 | 60 | 94 | 1 h43 | 60 | 3 | ~5 h14 |
| 2 | 40 | 141 | 2 h35 | 20 | 1 | **~2 h40** |
| 3 | 60 | 94 | 1 h43 | 20 | 1 | **~1 h50** |

推荐 **R=3 / N=60**（留 20% 余量给重试和慢片）；R=2 / N=40 是省钱版。
每片 job 的实际墙钟 = 2 min（装依赖+装 Chrome）+ 帧数×spf + 1–2 min（上传 artifact）+ 编码判断，都要算进 350 min 上限：N=60 → 103+4 ≈ 107 min，安全。

### 2.5 分片必须按**成本**而不是按帧数（2026-12-06 实测修正）

各镜的单帧成本差 2.7 倍，等帧切分会让 S1 的 job 先超时：

| 镜 | 帧区间 | 实测 spf | 说明 |
|---|---|---|---|
| S1 | 0–295 | ~176 s（实测含 plate 时 404 s） | room + 窗光斑，最贵 |
| S4 | 812–1295 | 65–66 s | 夜街雨，最稳的样本 |
| S7 | 2070–2549 | 待测（先按 120 s 估） | 雨夜长镜 |
| S12 | 4176–4740 | 待测（先按 90 s 估） | — |
| 其余 | — | 暂用默认 66 s | 有数据就覆盖 |

因此 `shards.mjs` 加了成本模型：

```
node scripts/shards.mjs --log=/tmp/preview.log --exact=60          # 从日志学 spf，按成本等分
node scripts/shards.mjs --costs=1:176,4:66,7:120 --exact=60        # 手工指定 spf
node scripts/shards.mjs --budget=19000 --max=300                   # 每片预算秒数（默认 19000 s ≈ 317 min）
```

规则：每片帧数 = `BUDGET / spf(该片所在镜)`，所以每个 job 的墙钟都落在 ~317 min 以内、波次对齐；
成本切片按 `sum(frames × spf)` 的等分位选切点（`--exact` 时自动做），不再出现"S1 的片超时、S4 的片空转"。
未知镜的 spf 用 `--spf`（默认 66）→ 会打一行 `cost data missing for S2 S3 …` 提醒。
`--missing=<dir>` 逐帧 stat（阈值 6000 B）输出缺口区间，直接喂 `finish.yml` 的 `ranges` 补帧。


---

## 3. artifact 命名与内容

每仓库的 render matrix 产出一个 artifact：

- 帧：**`frames-<from>-<to>`**（沿用现有命名，`merge-multiple` 下载时天然不撞名，因为区间全局唯一）。
  例：`frames-00000-00094`、`frames-01883-01977` …（5 位零填充，按 from 排序即正确顺序）。
- 每片附一个 `meta-<from>.json`：`{tree_sha, from, to, frames, spf_avg, chrome, run_id, repo}` —— 合并时逐个校验。
- 每仓库再产出一个 **`segs`** artifact（variant A 用）：`seg-00000-00094.mp4` … + `manifest.json`
  `manifest = {tree_sha, repo, repo_index, repo_count, N, fps, order:[{from,to,file,frames}], encode:{preset,crf,gop,pix_fmt,r}}`。

---

## 4. 合并与校验 —— 两条路线

### variant A（不需要任何 secret，推荐先上）
每个仓库自己把自己那一段帧**编码成无声 segment mp4**，主流程只下载 2–3 个 `segs` artifact（每个 ~60–100 MB），在手机/本机做无损拼接 + 挂音轨。

1. segment 编码参数必须**完全一致**，否则拼不了：
   `ffmpeg -framerate 24 -i f%05d.jpg -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -g 48 -keyint_min 48 -sc_threshold 0 -bf 2 -r 24 -vsync cfr -an seg-<from>-<to>.mp4`
   （`-g/-keyint_min/-sc_threshold` 固定 GOP，保证边界干净；`-an` 无声；`-t` 用帧数/24 精确控制）
2. 拼接（无损，先转 TS 再 concat，避开 mp4 时间戳缝隙）：
   ```
   for f in seg-*.mp4; do ffmpeg -y -i $f -c copy -bsf:v h264_mp4toannexb -f mpegts ${f%.mp4}.ts; done
   ffmpeg -y -f concat -safe 0 -i list.txt -c copy -bsf:a aac_adtstoasc -movflags +faststart silent.mp4
   ffmpeg -y -i silent.mp4 -i assets/song.m4a -c:v copy -c:a aac -b:a 192k -shortest -t 235.4 -movflags +faststart xihuanni-mv.mp4
   ```
3. 校验（`scripts/verify.sh` 扩展）：
   - 每个 manifest 的 `tree_sha` 相同；`order` 首尾相接、无洞无重叠（`from[i+1] == to[i]`，首 0 尾 5650）；
   - 每段 `ffprobe -count_frames` 帧数 == `to-from`；总帧数 == 5650；
   - 终版时长 235.4 ± 0.4 s、1920×1080、24/1、含 aac 音轨；
   - 抽 24 张均匀帧拼图 + `<10 kB` 黑帧审计（沿用现有 verify.sh）。

### variant B（更省事，但需要一个 secret）
主仓库 encode job 里用 PAT（细粒度、只授镜像仓库 `Actions: read`）跨仓库拉 artifact：
`gh run download <run_id> -R dhb1221/xihuanni-mv-r2 -n frames-00000-00094 -D out/frames`，然后**单次编码**产出唯一 mp4。
优点：只有一次编码、一次 ffprobe，验收简单；缺点：要加 secret `MIRROR_PAT`，且要跨仓库下载 ~1.7 GB artifact（runner 网络没问题，约 1–3 min）。
两条路线可以都写进 workflow，用 input `merge: local|remote` 切换。

---

## 5. 失败与重渲定位

- 每个 shard job 结束都打印/上传 `failed.txt`（shoot.mjs 已有：`frame\tt\tmsg`）与 `meta-<from>.json`；
- 主仓库的 **plan 步骤**在合并前做一次"点名校验"：从各仓库 run 的 artifacts 列表反查每个 shard 是否存在、`meta` 里 `frames == to-from`，缺哪个就红字列出 `repo/shard/from-to/缺帧数`；
- 失败重渲：优先用 GitHub 的 **Re-run failed jobs**（同一个 run，只重跑 fail 的 matrix 项），命令 `/repos/:repo/actions/runs/:run_id/rerun-failed-jobs`；
- 局部补帧：`--exact=0` 不适用，用 `finish.yml`（已有）传 `source_run` + 目标帧区间，产出 `fix-<from>`，合并阶段用 `cp -f` 覆盖同名帧后重编码该仓库的 segment；
- 帧数对不上但没 job 失败（upload 截断）：以 `frames-` 目录里实际帧数为准，`shards.mjs --missing` 直接算出缺口区间并派 `finish.yml`。

---

## 6. 操作顺序（等 lead 拍板）

1. lead 建 2 个 public 镜像仓库（我不动手），告诉我名字；
2. 我加 `--exact/--repo-count/--repo-index` 到 `shards.mjs`，加 `merge` 输入到 `render.yml`，`bash -n` + `node --check` + PyYAML 过一遍；
3. 我做 §0 的并发验证（每仓 5 个 20 帧 shard），拿到结论；
4. 场景定稿（16ee29f 之后的定稿提交）→ 三仓同树 → 同时 dispatch；
5. 渲染完：按 variant A 下 3 个 `segs` → 拼接挂音轨 → verify.sh → 交付 `/sdcard/Download/DSH-Go/xihuanni-mv.mp4` + `/sdcard/创造视频/xihuanni-mv-xihuanni.mp4`，手机通知。

---

## 7. 用实测数据修正规模表（2026-12-11，见 `docs/cost-plan.md`）

`d8d8d3e` 的 18 帧实测（run 48794612235）：**稳态平均 91 s/帧（不是 66）**，全片单线程 **≈142 h 40 min**。
后果：

| 配置 | 墙钟 | 说明 |
|---|---|---|
| 单仓 20 并发 | 下限 **7 h 08** | = 142.7 h / 20，任何分片都到不了 5.5 h |
| 双仓 40 并发 × 28 片 | **5 h 06** | 最慢片 307 min，余量 23 min |
| 双仓 40 并发 × 32 片 | **4 h 29** | 推荐，最慢片 269 min |
| 三仓 60 并发 × 42 片 | **3 h 26** | 可选 |

所以 §2 的"2 仓 2 h40"要按新成本修正为 **~5 h**；想再快只能三仓或降单帧成本（S1/S4 的 paint 面积是主要杠杆）。
分片用 `--costs` 而不是默认 66 s，否则最慢片会超 350 min 上限：`--costs=1:90,2:100,3:100,4:110,5:92,6:85,7:89,8:108,9:80,10:47,11:90,12:104,13:90,14:71`。

## 8. "两仓 5+5 小片实测"执行步骤（lead 跑 API，约 15 分钟）

目标：判定 GitHub "20 concurrent jobs" 是**每仓库**还是**每账号**。只有每仓库成立，多仓才乘并发。

### 8.1 准备
1. 建两个 public 仓（空仓即可）：`POST /user/repos {"name":"xihuanni-mv-r2","private":false}`，同理 `-r3`。
2. 在**主仓**放一个探针 workflow（lead 用 Contents API 推，或加入下一次正常提交）：

```yaml
name: concurrency-probe
on:
  workflow_dispatch:
    inputs:
      n: { default: "20" }
jobs:
  probe:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    strategy:
      fail-fast: false
      matrix:
        i: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]
    if: "github.event.inputs.n == '' || matrix.i <= fromJSON(github.event.inputs.n)"
    steps:
      - run: |
          date -u +"start %H:%M:%S"
          sleep 100
          date -u +"end   %H:%M:%S"
```

3. 镜像同步（**三仓同树**；空仓第一次用 root commit）：
   - `GET /repos/dhb1221/xihuanni-mv/git/commits/main` → 取 `tree.sha`（记作 `T`）与 `sha`。
   - 对每个镜像：`POST /repos/dhb1221/xihuanni-mv-rX/git/commits {"message":"sync from main @<sha>","tree":"<T>","parents":[]}` → 得 `C`；
     `POST /repos/dhb1221/xihuanni-mv-rX/git/refs {"ref":"refs/heads/main","sha":"<C>"}`。
   - 断言：`GET /repos/dhb1221/xihuanni-mv-rX/git/commits/main` 的 `tree.sha === T`。
   - 开 Actions：`PUT /repos/.../actions/permissions {"enabled":true}`；若 workflow 显示 disabled，`PUT /repos/.../actions/workflows/concurrency-probe.yml/enable`。

### 8.2 判定实验（关键：不能 5+5 都小于 20，那样两种解释都成立）
- 仓 A（r2）：`POST /repos/dhb1221/xihuanni-mv-r2/actions/workflows/concurrency-probe.yml/dispatches {"ref":"main","inputs":{"n":"20"}}`
- 仓 B（r3）：同一端点 `{"n":"5"}`，**与 A 同时**触发。
- 每 30 s 采一次两个仓库的 `GET /repos/<r>/actions/runs?status=in_progress`，记录 running 数；同时记 `GET /actions/runs/{id}/jobs` 里每个 job 的 `started_at`。
- **判据**：
  - 每个仓各自 20/5 个 job 全部同时 running（A 的 20 个 started_at 彼此相差 <90 s）→ 并发至少是**每仓库 20**；
  - 若 A 只同时跑 ~15、B 的 5 个要等 A 的 job 结束才启动（B 的 started_at 落在 A 结束之后 / 总 running 峰值始终 ≤20）→ 并发是**账号级**，多仓方案作废，退回 §0 的退路。

### 8.3 真实小片复核（可选，+12 min）
同一镜像上各派 `preview.yml`，`times` 取 5 个覆盖不同镜的帧（如 `100,120,140,160,180`），`noplate=1,chunk=5,pagetimeout=300000,timeout=600000`；
两仓各 5 帧 → 各 ~10 min。检查两仓日志的 `[page] ready` 与单帧 ms 是否与单仓一致（机队相同，应一致），并确认两仓日志时间线重叠。

### 8.4 收尾
- 探针 workflow 留在主仓无妨（不占正式并发，只在手动触发时跑）；
- 镜像仓库不需要 secret；正式渲染前把镜像同步到定稿 commit，并在 artifact 名/manifest 里带 `tree_sha`。


## 9. 一键脚本（推荐）：`scripts/farm_setup.mjs`

§8 的手工 API 步骤已封装成脚本，默认 dry-run，只读不写。token 从 `/tmp/ghtoken` 或 `--token=` 读。

```bash
# 1) 看计划（只读）：主仓 main 的 tree 会镜像到哪些仓、要不要新建
node scripts/farm_setup.mjs --mirrors=xihuanni-mv-r2,xihuanni-mv-r3

# 2) 真建：缺的建 public 仓 → 用主仓同一 tree 造 commit（有 main 就 fast-forward，没有就 root commit）
#    → 开 Actions → 断言每个镜像的 tree.sha 与主仓一致 → 写 /tmp/farm-manifest.json
node scripts/farm_setup.mjs --mirrors=xihuanni-mv-r2,xihuanni-mv-r3 --execute

# 3) 只检查现状（仓在不在、tree 对不对）
node scripts/farm_setup.mjs --mirrors=xihuanni-mv-r2,xihuanni-mv-r3 --check

# 4) 并发探针：A 仓 20 个 + B 仓 5 个 preview，采 20 次 in_progress 数，自动判定"每仓 20"还是"每账号 20"
node scripts/farm_setup.mjs --mirrors=xihuanni-mv-r2 --execute --probe --probe-a=20 --probe-b=5
```

镜像 commit 的核心（脚本内部做的就是这个，手工版见 §8）：

```js
// tree = 主仓 main 的 tree.sha，parents = [] → 一个只有内容、没有历史的 root commit
const commit = await api(`/repos/${mirror}/git/commits`, { method: 'POST',
  body: { message: `mirror of ${source}@${treeSha.slice(0, 7)}`, tree: treeSha, parents: [] } });
await api(`/repos/${mirror}/git/refs`, { method: 'POST', body: { ref: 'refs/heads/main', sha: commit.body.sha } });
```

判据：`peak A ≥ 15 && peak B ≥ 3` → 并发按仓库计，双仓方案成立；否则按账号计，退回单仓更细分片。
