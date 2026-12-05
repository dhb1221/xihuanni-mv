# 渲染链路（RENDER）

这台手机没有 GPU，Chromium 走软件 WebGL（ANGLE + lavapipe/Vulkan），可用内存只有 3 GB 左右。
渲染这条链路上**每一层都是为「内存一涨、App 就被 LMK 杀掉」这个事实设计的**：页面用完就扔、
每帧出完就检查、断点续渲、失败帧落盘。这篇文章解释黑屏到底怎么回事、改了什么、怎么跑、没内存时怎么办。

---

## 1. 一条命令

```bash
cd /sdcard/创造视频/oldboy-mv
bash scripts/render_all.sh
```

它会：按 14 个镜头的时间区间分块 → 每块调 `scripts/shoot.mjs` 渲缺失的帧到 `out/frames/f%05d.jpg`
→ 全部齐了之后 ffmpeg 合成 `out/oldboy-mv.mp4`（24 fps，`assets/song.m4a`，300 s）。
中途 Ctrl-C、崩溃、被系统杀掉都没关系：**再跑同一条命令就接着渲**。

先看看还差多少帧（不渲染、不开浏览器，很安全）：

```bash
bash scripts/render_all.sh --status
```

---

## 2. res<1 黑屏：结论

### 现象
`studio.html?render&res=.5` 出图 960×540 全黑，JPEG 只有 3.3–3.8 kB；同样代码 `res=1` 正常。

### 静态阅读确认的依赖关系（p5.brush 2.2.3，`node_modules/p5.brush/src/`）
p5.brush **确实**依赖 canvas 宽高、像素密度和离屏 mask，但两条都从 p5 renderer 现读，res=.5 自身是自洽的：

- `adapters/p5/target.js` 的 `resolveTarget()` 用 `sketchRenderer.width/height` 作为 `Cwidth/Cheight`，
  `syncDensity()` 用 `Renderer.pixelDensity()` 作为 `Density`；`core/color.js` 的
  `getTargetPixelSize()` = `round(Cwidth*Density) × round(Cheight*Density)`，scissor box、
  `blendSourceFramebuffer`、`glMask`、`fillMaskFramebuffer` 全按这个尺寸建 → 960×540、density 1，没问题。
- 关键在 `core/gl/shader.vert`：合成 pass 完全忽略顶点属性，用 `gl_VertexID` 造全屏三角形
  （`vec3 v = vec3(-1); v[gl_VertexID] = 3.; gl_Position = vec4(v.x, -v.y, 0, 1);`），
  **几何与模型矩阵无关，永远覆盖整屏**，只受 SCISSOR 约束。
  → 所以「黑」不可能来自笔触坐标缩放错位那一类 bug，`scale(RS); translate(-W/2,-H/2)` 的写法是对的。
- `core/gl/shader.frag`：mask 为 0 的地方 `outColor = source`，mask 非 0 才混色。
  也就是说这条唯一的全屏写回通道，**把 `u_source`（默认 framebuffer 经 `blitFramebuffer` 拷进
  `blendSourceFramebuffer` 的副本）原样写回**。如果那次 blit 没成功，`blendSourceFramebuffer` 还是初始的
  透明黑，整个画面就被写成透明黑 → `toDataURL('image/jpeg')` 得到纯黑、3.3 kB 的图。这与观测完全吻合。

### 为什么最终判成「运行期上下文丢了」，而不是某个必然的 res bug
决定性反证：`out/check/test.jpg` 是**同一套 960×540 路径**渲出来的接触印相，纸纹、笔触、角色都在。
res<1 的数学是对的，这个路径出过正常帧。同时：

- 失败的那一帧是 `res=.5` 的 `f00.jpg`，之后没有后续帧（进程/页面没了），符合「渲到一半上下文被丢」；
- 全项目没有 `background()`/`clear()`（画面本来就靠纸纹铺底），也没有黑色淡入淡出（c12 收尾是淡到
  `PAL.paper`），所以黑帧不可能是场景内容；
- 代码里**没有任何地方检查过 WebGL 上下文是否丢失**，丢了也只会安静地出一张黑图（旧的
  `scripts/shoot.mjs` 只按「文件存在」判断是否已渲）。

所以最可能的成因是：软件驱动（lavapipe）在内存紧张时丢了 WebGL 上下文，p5.brush 的 blit 源变成空的，
合成 pass 把透明黑写满整屏，`toDataURL` 照常返回，于是黑帧被静默写盘并当成「已完成」。

### 一条命令就能确认（下次有人要跑渲染时先跑这个）
```bash
node scripts/diag.mjs .5
```
它用同一套 Vulkan 参数开页面，渲 `T=8`，然后 `gl.readPixels` 统计非黑像素比例，打印
`{size, pctPainted, centroid, lost}`。判读：

- `lost: true`，或 `pctPainted ≈ 0` 且 `centroid` 为空 → **上下文丢了/没画上**，就是本文的结论；
- `pctPainted` 很低但 `lost: false`、`centroid` 偏一侧 → 是 SCISSOR/视口类问题，回头查
  `core/color.js` 的 `toScissorBox` 与 `withScissor`（`Density≠1` 时单位会对不上）；
- `pctPainted` 正常（比如 >50%）→ 画面其实画上了，黑的是**读回**那一步（`drawImage(WebGL canvas)`
  在 `preserveDrawingBuffer:false` 下跨过一次合成就为空），那就把 `composite()` 换成
  `gl.readPixels` + `putImageData` 读回。**这一条我没能实测**（本机不许开浏览器），别盲改。

### 最小修复（已落地，`src/core.js`）
不是去改 p5.brush 的合成数学（那会让 res<1 与 res=1 走两条路），而是**让失败可见、可重试、可续渲**：

1. `watchGL()`：在 setup 里给 p5 canvas 挂 `webglcontextlost` / `webglcontextrestored`，
   记录 `glLost`；`window.glLost()` 同时看 `gl.isContextLost()`。
2. `window.renderAt()` 开头 `if (window.glLost()) throw Error('GL_CONTEXT_LOST')` —— 上下文丢了就报错，
   **不再返回黑图**。`scripts/shoot.mjs` 捕获后丢掉页面、重开、重渲（同一时间点最多 2 次重试）。
3. `composite()` 先 `clearRect`，并把 `drawLetters()` 与 `overlayHook()` 包进 `save(); scale(RS, RS); …; restore()`
   —— 逐字用 1920×1080 设计坐标画在 960×540 的画布上，res<1 时会放大 2 倍且偏移，这是真实的 res bug（顺手修掉）。
4. `renderSheet()` 的裁剪源坐标乘 `RS`，res<1 时拼图不再切错位置。

代价：其它工具（`render.mjs --frames/--stills`）遇到丢失的上下文会**报错退出**而不是写出黑图 —— 这是故意的。

### 还没做、留给下一次能跑渲染的人
- 若 `diag.mjs` 显示 `lost:false` 且 `pctPainted` 正常 → 把 `composite()` 改成 `gl.readPixels` 读回
  （唯一两行级别的替换点，在 `composite()` 里 `drawImage(drawingContext.canvas, …)` 那一行）。
- 若确认是 p5.brush 的 blit 在 res<1 下不稳 → 试 `--res=1` 渲小尺寸镜头做对照实验；
  真有需要再考虑给 `studio.html` 传 `?density=`。

---

## 3. 改了什么

| 文件 | 改动 |
|---|---|
| `src/core.js` | 上下文丢失检测（`watchGL`/`window.glLost`）、`renderAt` 丢失即抛错、`composite` 的 `clearRect` + 字幕/overlay 按 `RS` 缩放、`renderSheet` 裁剪乘 `RS` |
| `scripts/shoot.mjs` | 加固：`--from/--to` 帧号区间 + 断点续渲、同一时间点最多重试 2 次（每次都换新页面）、每帧后释放页面（`--chunk=1` 默认）、单帧超时、`failed.txt`、每帧打印耗时/RSS/可用内存、开页前内存闸门 |
| `scripts/render_all.sh` | 新增：按镜头分块调度 `shoot.mjs`、缺帧跳过、块失败重试一次、ffmpeg 合成 24 fps + 音频 |
| `docs/RENDER.md` | 本文 |

> 我没能执行任何命令（本 session 的 bash 被环境策略拒绝，见第 6 节），所以 `node --check` / `bash -n`
> **一次都没跑过**。语法是逐行人工核对的；第一次运行请先跑第 5 节的 5 帧小样。

---

## 4. 怎么跑

### 预览若干时间点（最安全，先看风格）
```bash
node scripts/shoot.mjs --times=0.6,4,8 --out=out/check/s1 --res=.5 --q=.82
```
输出 `out/check/s1/f00.jpg`、`f01.jpg`…（按列表位置命名，永远覆盖）。

### 渲一段帧号区间（可断点续渲）
```bash
node scripts/shoot.mjs --from=0 --to=240 --out=out/frames --res=.5 --q=.9
```
帧号 = `round(秒 × 24)`，文件名 5 位 `f%05d.jpg`，已存在且 ≥6 kB 的帧自动跳过。
加 `--keep` 可以整批复用一个页面（快，但会泄漏内存，只适合小批量）。

### 整片
```bash
bash scripts/render_all.sh                # 补所有缺帧 + 合成
bash scripts/render_all.sh --status       # 只看进度
bash scripts/render_all.sh --from-shot=7 --to-shot=9    # 只渲 S7–S9
bash scripts/render_all.sh --no-encode    # 只渲不出片
bash scripts/render_all.sh --encode-only  # 帧齐了，只跑 ffmpeg
```

镜头起始秒（与 `STORYBOARD.md`、各场景的 `shots([[t0, …]])` 一致）：
S1 0 / S2 20.83 / S3 46.51 / S4 65.30 / S5 95.81 / S6 121.50 / S7 140.34 / S8 160.33 /
S9 178.00 / S10 196.46 / S11 215.40 / S12 241.82 / S13 268.35 / S14 285.00（末帧 300 s = 7200 帧）。

### 只用帧合成
```bash
ffmpeg -y -framerate 24 -i out/frames/f%05d.jpg -i assets/song.m4a \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest \
  -movflags +faststart -t 300 out/oldboy-mv.mp4
```

### 环境变量（`render_all.sh`）
`RES=.5`（画布缩放，越小越省内存）· `Q=.9`（JPEG 质量）· `CHUNK=1`（每多少帧换一个页面，
1 = 每帧都换，最省内存）· `SEG=240`（每次 `shoot.mjs` 调用的帧数，即浏览器重启周期）·
`GUARD=700`（开页前要求的最低 MemAvailable，MB）· `FRAMES=out/frames` · `MP4=out/oldboy-mv.mp4`。

---

## 5. 第一次跑：先来 5 帧

```bash
node scripts/shoot.mjs --from=0 --to=5 --out=out/probe --res=.5 --q=.9
```
看日志里这三件事，再决定要不要整片：

1. `[page] #1 ready in X s` —— 开一次页面的固定成本。**`CHUNK=1` 时每帧都要付这笔钱**，
   如果 X 很大（>10 s），整片会很慢，把 `CHUNK` 调大（4、8）直到内存能扛住；反正断了能续。
2. `1234 ms … rss=… MB avail=… MB` —— 单帧耗时与内存。`avail` 一路下滑就该停。
3. 出来的 5 张图是不是真的画上了（`out/probe/f00000.jpg` 应该 30–80 kB；**<6 kB 就是黑帧**，
   脚本会当失败重试，最后写进 `out/probe/failed.txt`）。

---

## 6. 内存不够怎么办（按顺序试）

1. **先别开浏览器**：`--status`、`diag.mjs`、拼图都不需要开页面；本 session 就是被禁止开浏览器的。
2. 关掉 App 里其它会话/终端，等 `MemAvailable` 回到 `GUARD` 以上；`shoot.mjs` 和 `render_all.sh`
   都会自己等（每 10–15 s 轮询一次），等不到就报错退出，不会硬开把 App 拖死。
3. 降 `RES`（`.5` → `.4`）、降 `Q`（`.9` → `.82`）、降 `SEG`（`240` → `120`，更频繁重启浏览器）。
4. `CHUNK=1` 是最省内存的（每帧一个新页面）。反过来，**时间是靠 `CHUNK` 省下来的**：
   先量第 5 节的固定成本再决定。
5. 分镜头渲：`--from-shot=7 --to-shot=7`，一次一个镜头，中间让手机歇一会儿。
6. 实在不行：把 `out/frames/` 拷到电脑上合成（帧是标准 JPEG，路径与帧号跟机器无关）。
7. 出现 `failed.txt`：里面是帧号、时间点、失败原因。**修好内存压力后重跑同一条命令即可**，
   已经渲好的帧不会重做。

已知失败原因与含义：
- `GL_CONTEXT_LOST` —— 上下文丢了（本文第 2 节），换新页面重试通常就好；
- `blank frame (N B < 6000)` —— 出了黑图/空图，同上；
- `frame timeout after 300000 ms` —— 页面卡死（软件 GL 太慢或已死），换页重试；
- `out of memory: MemAvailable stayed below 700 MB` —— 手机真的没内存了，先腾内存。

---

## 7. 约定与坑

- 帧号 = `round(秒 × 24)`，`out/frames/f%05d.jpg`，`f00000`…`f07199`。想换 fps 就同时改
  `render_all.sh` 的 `FPS`/`TOTAL` 和 ffmpeg 的 `-framerate`。
- `out/frames/failed.txt` 每次 `shoot.mjs` 启动都会清空重写（只反映本次运行的失败）。
- res<1 时画布只有 `1920×RS`，**所有 2D 叠加（字幕、拟声字、karaoke overlay、接触印相裁剪）都必须
  乘/缩 `RS`**；`drawWorld()` 里用 `scale(RS); translate(-W/2,-H/2)` 那套世界坐标本来就是对的，别动。
- 不要在 `draw()` 里加 `background()`：纸纹是逐帧 `image(paperG, 0, 0)` 铺的，加背景会盖掉纸。
- 正式出片建议 `--res=1`（内存吃得下时），此时 `RS=1`，上面那些 `RS` 分支自动退化成无操作。
- 音乐 `assets/song.m4a` 全曲 300.0 s，BPM 71.8（拍长 0.8357 s，offset 0.06）。这些只影响镜头内部的
  节奏设计；帧是按 24 fps 均匀采样的，不需要对拍，所以 `render_all.sh` 不读 `src/config.js`。
- `out/frames/` 与 `render.mjs --frames` 是同一套命名（`f%05d.jpg`），两个工具可以互相续渲。
