# 喜欢你 — 手绘 MV

G.E.M. 邓紫棋《喜欢你》的代码手绘 MV：p5.js + p5.brush 逐帧水彩与墨线，没有 3D、没有文字。
235.4 秒 / 24 fps / 5650 帧，全部在 GitHub Actions 上渲染。

## 结构

```
src/config.js      歌曲时长 / BPM / 音频
src/core.js        画笔、相机、板、纸纹（底座）
src/clawd.js       角色（底座）
src/xihuanni.js    这条雨街的世界、光、道具、Clawd 与她的造型
src/scenes/c01..c14.js   14 个镜头
scripts/render_all.sh    分段渲染 + ffmpeg 编码
.github/workflows/       render / preview / split / finish
```

## 看和渲

浏览器打开 `studio.html?loop=53.9` 看第 53.9 秒。

- 本地一帧：`node render.mjs --stills=60 --out=out/still.jpg`
- GitHub 预览：Actions → preview → 填秒数
- 全片：Actions → render-mv → mode=full（14 镜并行，最后自动编码成 `xihuanni-mv.mp4`）

## 分镜

见 [STORYBOARD.md](STORYBOARD.md)。
