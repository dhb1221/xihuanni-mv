// plates.js — 静态 plate 缓存的说明 + 自检工具（可选脚本，目前**没有被 studio.html 加载**）。
//
// studio.html 的脚本列表不在本任务的写域里，所以真正生效的实现写在了 src/core.js 的
// 「static plates: paint the still parts of a set once, blit them every frame」一节：
//   plate(key, x, y, w, h, bake[, den])   烘一块静态层并贴上去；返回 false 时调用方要自己画
//   bakePlate(...) / toImage(g)           内部：brush.load(WEBGL graphics) 画一次 → 拷进 p5.Image
//   resetPlates() / window.plateKeys()    清空 / 列出现有 plate
//   plateTranslate(x,y), glowAll(list), flushIfDirty()
//   （没有 platePush/platePop/plateRotate/plateScale：p5.Graphics 只挂 transform 模块，没有 push/pop；
//    bake 里要用 world 坐标，需要旋转就把点转过去）
//
// 本文件只补充浏览器里的自检入口。把它加进 studio.html（放在 core.js 之后）不会重复定义任何东西，
// 因为所有实现都从 core.js 的全局作用域里取。
//
// 用法（页面 already ready 之后，控制台里）：
//   await window.renderAt(0)      先正常渲染一帧：这一帧会把该镜头的静态层烘好（那帧会慢一些）
//   window.plateAudit()           每块 plate 的 key、像素尺寸、显存估算
//   window.plateSelfTest()        64×64 试烘一块，验证 brush.load(WEBGL 离屏画布) → 拷贝 这条链路
//   ?noplate                      地址栏加这个参数重载：所有 plate 停用，逐帧重画，做 A/B 对照
//   切到低分辨率预览：?res=0.5（plate 会按同样的缩放烘，尺寸更小）

(function platesTools() {
  if (typeof plate !== 'function') {
    console.warn('[plates] src/core.js is not loaded — nothing to report.');
    return;
  }

  window.plateAudit = () => Array.from(PLATES, ([key, img]) => ({
    key,
    w: img.width,
    h: img.height,
    mb: +(img.width * img.height * 4 / 1048576).toFixed(2)   // rough CPU/GPU cost of one plate
  }));

  // Bakes a 64x64 plate in a throwaway WEBGL graphics and checks that pixels actually arrived.
  // Safe to call outside draw(): it never touches the sketch canvas (the bake targets its own graphics).
  window.plateSelfTest = () => {
    if (NOPLATE) return { ok: false, why: '?noplate is on, plates are disabled' };
    const t0 = performance.now();
    let img;
    try {
      img = bakePlate('__selftest', 0, 0, 64, 64, () => {
        paint(rectPts(8, 8, 48, 48, 1), { wash: '#D97757', ink: null });
      });
    } catch (err) {
      return { ok: false, why: String(err) };
    }
    const d = img.drawingContext.getImageData(0, 0, img.width, img.height).data;
    let painted = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 8) painted++;
    return {
      ok: painted > 200,
      paintedPx: painted,
      px: img.width * img.height,
      ms: Math.round(performance.now() - t0)
    };
  };
})();
