# PERF.md — 引擎性能改造（静态 plate 缓存）

任务：单帧从约 10 s（1920×1080, res=1）压到 ≤1.5 s。
写域：`src/core.js`、`src/plates.js`（新建）、`src/oldboy.js`、`src/school.js`、本文件。
**未改**：`src/scenes/*.js`、`studio.html`、`scripts/`、`render.mjs`。

## 1. 结论（量化 + 估计）

单帧成本几乎全部是 p5.brush 的像素填充量：一次 `paint()` 的耗时 ∝ 这个形状包围盒的面积
（p5.brush 按 dirty-rect 逐像素跑流场/纹理）。拿两个实测起点反推，成本 ≈ **4.2 µs / 每像素包围盒**：

| 镜头 | 现在（实测） | 静态大块面积 | 改造后静态大块 | 剩余面积主要来源 | 估计单帧 |
|---|---|---|---|---|---|
| S1 c01 房间 | ~10 s | ~2.6 Mpx（墙/地板/窗/桌/箱） | 5 次贴图 | 人物 + 46 尘埃 + 光束 | **~0.8–1.2 s** |
| S2 c02 教室 | 20.83 s | ~4.1 Mpx（墙/黑板/窗/天空/地板/光池） | 3 次贴图 | 两个角色 + 耳机线 | **~1.5–2.5 s** |

这是估算不是实测：本机 bash 工具在本会话里不可用（`workspace-write` 无可用沙箱后端，子代理又不能提权），
所以 **`node --check` 和 Chromium 都没跑**，全部改动是人工逐行核对过的。请在有 bash 的环境里：

```bash
node --check src/core.js && node --check src/oldboy.js && node --check src/school.js && node --check src/plates.js
```

拿到浏览器后最直接的量法（`renderSheet` 返回每帧毫秒数，不含 JPEG 编码）——第一帧含烘焙，看第二个数：

```js
(await window.renderSheet([5.0, 5.08], 1, 1920)).ms
```

## 2. 做了什么

### 2.1 plate 缓存（`src/core.js`）

```js
plate(key, x, y, w, h, bake[, den]) -> true  // 贴好了，别再画
                                    -> false // 自己画（?noplate / 烘焙失败 / 超过上限）
```

- 第一次用到某块静态层时，把它画进一块离屏 **`createGraphics(w*RS, h*RS, WEBGL)`**，因为 p5.brush 只能
  往 WEBGL target 上画（`brush.load(pg)`，README 明确支持 p5.Graphics(WEBGL)）。画完 `flushBrush()` 把
  brush 延迟的 wash/stroke 落到这块画布上，再拷进 **`p5.Image`**，然后把离屏画布丢掉。
- 之后每帧只有一次 `flushIfDirty()` + `image(img, x, y, w, h)`。
- **为什么拷成 p5.Image**：p5 对 `p5.Graphics` 是每次 `image()` 都整张重新上传纹理（p5.js:68387），
  而 `p5.Image` 只在 `_modified` 时重上传（p5.js:68349）——否则 1920×1080 的贴图每帧 8 MB 上传，改造就白做。
- 坐标系：`plate` 的 (x, y, w, h) 是 **world 矩形**；烘焙时把离屏画布的矩阵设成
  `scale(RS*den)` + `translate(-x-w/2, -y-h/2)`，粘贴时用同一个矩形，所以相机（camBegin）照常作用在 plate 上。
- 烘焙期间 brush 读的是离屏画布的矩阵，全局 `push/translate/rotate/scale` 对 brush 无效。而 p5 只把
  transform 模块（`translate/scale/rotate`）挂到 `p5.Graphics.prototype` 上，**没有 push/pop**，所以：
  `centred()` 不再 push/pop，改成 `plateTranslate(cx,cy)` 画完再 `plateTranslate(-cx,-cy)`（纯平移可交换）；
  `bake()` 里一律用 world 坐标，要旋转就转点（见 `boxesBody` 的 `T`），不调 `rotate()/scale()`。
  `bakePlate()` 里给离屏画布设矩阵也只调 `g.scale()` / `g.translate()`，不 push/pop（画完就丢）。
- `centred()` 顺手维护 `BRUSH_DIRTY`；`flushBrush()` 清标记，`flushIfDirty()` 只在真有笔触待落时才做合成。
  连续贴多块 plate、连续画多个光晕时因此**只 flush 一次**。
- 失败兜底：烘焙抛错 → `console.warn` + 记入 `PLATE_FAILED`，该镜头退化为逐帧重画（不会崩）。
  `MAX_PLATES = 12` 是保险丝；`?noplate` 关掉全部 plate 做 A/B；`window.resetPlates()` 清空。

### 2.2 plate 清单（RS=1 时的内存）

| key | world 区域 | 内容 | 内存 |
|---|---|---|---|
| `room:bg:0` / `room:bg:1` | 0,0,1920,1080 | 墙、护墙板、裂缝、地板 18 条板缝 + 12 条斜纹 | 8.3 MB |
| `room:win` | 1110,80,680,600 | 夜空、月亮、9 栋楼 + 窗灯、窗框、窗台、窗棂、窗帘 | 1.6 MB |
| `room:desk` | 690,600,670,396 | 桌面、抽屉、把手、桌腿 | 1.1 MB |
| `room:boxes` | 135,475,515,345 | 三个纸箱（带旋转） | 0.7 MB |
| `room:guitar` | -115,-308,230,386 | 吉他本体（自身坐标；花开贴纸仍逐帧） | 0.35 MB |
| `school:class:1` | 0,0,1920,1080 | 墙、黑板、木边、9 条粉笔痕、窗、天空、6 团树、地面、窗棂、地板线、光池 | 8.3 MB |
| `school:desk:…` | 490,820,960,230 | 连体课桌、中线、两摞书、笔袋 | 0.9 MB |
| `school:tree` | -270,-575,540,600 | 树干 + 6 团花 + 26 朵小花（烘 1.5×，因为要按 s=1.3/1.5 贴） | 2.9 MB |
| `school:corridor` | 0,0,1920,1080 | 墙、5 扇后退窗、地板线、远处门光 | 8.3 MB |

一整片 MV 渲染下来约 **33 MB/页面**（尺寸随 `?res=` 缩放）。离屏烘焙画布用完立即释放。
如果 `--frames` 开 3 个 worker，大约多 100 MB——手机上建议先 1–2 个 worker。

### 2.3 顺手修掉的固定开销（`core.js`）

- `paperG`（1920×1080 纸张）和 `glowTex`（256×256 光晕）原来都是 `p5.Graphics` → **每帧/每个光晕都整张重传纹理**。
  现在 `toImage()` 冻成 `p5.Image`，只上传一次。这是每帧都省的一笔（纸张 8 MB/帧）。
- 新增 `glowAll([[x,y,r,col,a], …])`：一排灯只 flush 一次、只设一次 blendMode。走廊 5 扇窗 + 门光 = 6 → 1。

### 2.4 削减逐帧画笔（数量，不是面积）

| 东西 | 之前 | 现在 | 说明 |
|---|---|---|---|
| 窗外星 | 22 | 10 | 半径 1.4–3.8 → 1.9–4.6，靠大小/透明度差补密度；压在窗棂上的星（位置由 hash 定）固定跳过 |
| 教室尘埃 | 40 | 14 | 位置公式不变，只减数量 |
| `dustMotes` | 调用方传 46 | 上限 16 | c01 传 46；2 px 的尘点，一打就够 |
| `dustPuff` | 14 | 8 | 开铁盒时的粉尘 |
| 走廊光晕 flush | 6 | 1 | `glowAll` |
| 窗外月/城光晕 flush | 2 | 1 | `glowAll` |

## 3. 逐镜头画笔调用数前后（按源码人工数，含 wash/fill/hatch 的 paint 与 inkLine）

| 镜头 | 之前 | 之后 | 消掉的部分 |
|---|---|---|---|
| S1 c01 房间 | ~268 | **~76** (−72%) | 墙/地板 36、窗外夜景 89（含 ~40 扇城市窗灯）、箱子 12、桌子 11、吉他 22、46 尘埃 → 16 |
| S2 c02 教室 | ~165 | **~74** (−55%) | 教室 84（含 40 尘埃）→ 15、课桌 6 → 0、吉他 16 → 0 |
| c04 走廊 | ~25 | **~7** | 墙/5 窗/地板线/门光进 plate，6 个光晕合成 1 次 |
| c03 / c12 花树 | ~33 | **~7** | 树 33（树干+6 团+26 朵）→ 1 次贴图（花瓣层仍逐帧，在场景文件里） |

更重要的是**消掉的是面积最大的那几次**：墙 1760×760、教室墙 1800×700、天空 880×384、地板 1800×420、
光池 830×430 这类几万到上百万像素的 wash。剩下的调用都是小面积（角色身体 ~几百 px 宽、尘点 ~30 px）。

## 4. S2 里还剩哪些贵的

1. **两个角色**（`her` + `himTeen`，各 ~20 次 paint/inkLine，身体 wash 是中等面积）。这是 S2 现在最贵的一块。
   角色每帧都在动，不能整块烘；要再降只能改 `src/clawd.js`（不在我写域）把「身体/轮廓」和「表情/眨眼」分层，
   身体按 boil 帧（12 fps）烘、表情逐帧画。S2 想稳定进 1.5 s，这是下一步最值得做的。
2. `earphoneCord`：9 次（1 条 spline + 2 个耳塞 + 3 组音符），sag 随 t 变。
3. `flowerPin`：6 次（5 瓣 + 花心），小面积。
4. `bell`：4 次（钟体 + 3 条摆动线）。
5. 光晕（`glow`）：每次 1 张 256×256 ADD 贴图，已经在 plate 之后 flush 免费的位置，成本很低。
6. 教室的 14 粒尘埃：每粒 bbox ~50 px，可忽略。

S2 之外还贵、但不在我写域的：`c07_stars.js` 的 170 颗星与 nightSky/roofDeck/cityFar、`c05_city.js` 的 cityFar。
它们的静态部分按同样办法包一层 `plate('c07:sky', 0,0,W,H, …)` 就能省，需要场景文件那边配合（API 已就绪）。

## 5. 视觉上的已知偏差（都很小，逐条可回退）

1. 房间墙色按 `dim` 只分「亮 / 暗」两档（`<.5` 算亮）：c01 的 `dim:.1` 与 c08/c09 的 `dim:0` 共用一块 plate，
   墙色差约 2/255。
2. 窗外城市窗灯按 `light ≥ .8` 烘成全亮：c01 传 `.9` 时窗灯亮 10%（视觉上无感）。
3. 窗的月亮光晕 / 城市光晕现在是 ADD 叠在窗框、窗台、窗帘**之后**（原来是之前），窗台会带一层暖光。
4. 教室的太阳光晕现在在窗棂、地板线之后（原来之前）。光斑位置在窗内，不压地板，影响很小。
5. 走廊 5 扇窗的光晕改成最后一起叠（原来穿插在每扇窗之间），相邻重叠处略亮。
6. 星光 22→10，且固定跳过压在窗棂上的星（那个位置由 hash 决定，不闪）。
7. 烘焙会消耗随机数流，所以「某块 plate 第一次被烘的那一 boil 帧」其余元素的抖动与相邻帧不同；
   下一帧起完全一致（镜头内不可见）。`bakePlate` 结束时已 `boilSeed('plate:'+key)` 归位。

## 6. 验证清单（需要在有 Chromium 的机器上做）

1. `node --check` 四个文件（见 §1）。
2. `window.plateSelfTest()` → 期望 `{ ok:true, paintedPx:>2000 }`。这一步单独验证
   `brush.load(WEBGL graphics)` → `flushBrush()` → 拷成 `p5.Image` 这条链路，不用渲染整镜头。
3. `await window.renderAt(0)` 一帧看造型有没有整体错位（错位说明 plate 矩阵算错）。
4. 逐镜头看：c01、c02、c03、c04、c08、c09、c12 各取一帧，对比 `?noplate` 版本（只有 §5 的差异）。
5. 量 `renderSheet([t, t+1/12]).ms` 第二个数（稳态帧时间）并按镜头记录。
6. 若某镜头贴图全黑/全透明：说明该 plate 烘焙失败，控制台会有 `[plate] could not bake …`，
   按提示看是 webgl1 回退还是坐标问题；临时用 `?noplate` 继续渲染。

## 7. 已知风险

- **本会话没跑过任何 JS**：bash 被沙箱拦掉（无可用后端，子代理不能提权），所以既没 `node --check`，
  也没起 Chromium（任务要求离线，手机内存只剩 3 GB）。语法与逻辑是人工逐行核对的，第一次跑请重点看控制台。
- `brush.load(pg)` 要求 webgl2；拿到 webgl1 的画布会抛错 → 已 catch 并退化为逐帧重画。
- GL context 丢失后（这台手机上偶发，`src/core.js` 里已有 `glLost()` 守卫）：贴图会失效，
  重新渲染前调 `window.resetPlates()`，下一帧会重新烘。
- 首次出现某块 plate 的那一帧会明显变慢（烘焙成本）。`render.mjs` 若对单帧有超时，注意把超时调大，
  或先 `await window.renderAt(t)` 预热一次。
- `core.js` 是多人写域：本次改动期间它也被别人改过（`watchGL`/`glLost`、`composite` 的 clearRect 与 RS 缩放）。
  合并时请留意别用旧的整文件覆盖——plate 一节在 `centred()` 之后、"lettering" 之前，约 80 行。
