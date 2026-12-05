# 用 GitHub Actions 免费渲染这部 MV

这台手机跑不动（软件 GL + 内存不足，实测 54 s/帧且会被系统杀），
所以真正的渲染交给 GitHub 的免费 runner：14 个镜头并行，公开仓库不计分钟数。

工程里已经有：

- `.github/workflows/render.yml` —— 渲染流水线（smoke / full 两种模式）
- `scripts/render_all.sh` —— 分镜分块、断点续渲、ffmpeg 合成（CI 里也是它）
- `scripts/shoot.mjs` —— 单帧渲染器，支持 `CHROME_PATH`、`GL_MODE`、`--noplate`

## 一次性准备（在手机上 3 分钟）

1. 在 github.com 建一个**空**仓库，名字随便（例如 `oldboy-mv`），**选 Public**
   （公开仓库的 Actions 分钟数不计量；私有仓库只有 2000 分钟/月，跑不完 7200 帧）。
2. 建一个 token：Settings → Developer settings → Personal access tokens → Fine-grained tokens
   → 只勾这个仓库的 **Contents: Read and write**。
3. 在 dsh-go 的终端里推代码（把两处替换掉）：

```bash
cd /sdcard/创造视频/oldboy-mv
git remote add origin https://<TOKEN>@github.com/<你的用户名>/oldboy-mv.git
git push -u origin main
```

推成功后 remote 里会留下 token，建议推完就改掉：

```bash
git remote set-url origin https://github.com/<你的用户名>/oldboy-mv.git
```

## 第一次跑：smoke（3 帧，约 3 分钟）

仓库页面 → **Actions** → 左边 `render-mv` → **Run workflow** → `mode = smoke` → Run。

跑完在页面的 **Artifacts** 里下载 `smoke-frames`，里面是 3 张 1920×1080 的图（t=6s / 40s / 210s）。
这是唯一必须先确认的一步：**如果这 3 张图正常**，正式渲染就一定能出片；如果出现黑屏或横向撕裂，
把 mode 里的 `noplate` 切成 `0` 再跑一次（用静态缓存），还是不行就把那 3 张图发回来。

## 正式跑：full（7200 帧，约 30–90 分钟）

同样的入口，`mode = full`，其余默认：

- `noplate = 1`（CI 的软件 GL 建不起第二个 WebGL 上下文时的稳妥选择）
- 14 个 job 并行，每个 job 渲一个镜头，渲完上传 `frames-N` artifact
- 最后一个 `encode` job 把 14 份帧合起来，用 ffmpeg + `assets/song.m4a` 合成
  `out/oldboy-mv.mp4`（24 fps、300 秒、H.264）

在 `encode` 的 Artifacts 里下载 `oldboy-mv-mp4`。

## 断了/失败了怎么办

- 单个镜头 job 超时或挂掉：点那个 job 的 **Re-run failed jobs**，已渲的帧不会重做
  （`render_all.sh` 用 `f%05d.jpg` 是否存在且 ≥6 kB 判断）。
- 只想重跑某几个镜头：临时改 workflow 里 `matrix.shot: [1, 2, ...]`，或者本地跑
  `bash scripts/render_all.sh --from-shot=9 --to-shot=9 --no-encode`。
- 帧数不够（`encode` 会打印 `n/7200` 并给 warning）：缺哪段补哪段，再单独跑 encode。

## 三个已知的坑

| 坑 | 现象 | 现状 |
|---|---|---|
| res<1 | 画面横向撕裂 | **只能 RES=1**，脚本默认已改 |
| plate 静态缓存 | 软件 GL 上创建第二个 WebGL 上下文失败 → shader 初始化报错 | 默认 `NOPLATE=1` 逐帧画；想试缓存把 noplate 设 0 |
| 手机端 | 单帧 54 s、App 被 LMK 杀 | 不要再在手机上整片渲染 |

## 费用

公开仓库的 Actions 对 standard runner 不计量；这个工程不下载额外镜像，只有
`@puppeteer/browsers` 装的 Chrome（约 150 MB）和 npm 依赖，磁盘空间足够。
私有仓库的话 7200 帧大约要 2500–6000 分钟，会超 2000 分钟额度。
