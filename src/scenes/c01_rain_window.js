// S1  0:00–0:12.3  雨窗
// reads：雨在玻璃上流 → 一个人站在窗前（背影）→ 手掌贴着玻璃 → 他转过身，脸是空的 → 拿起门边的粉伞出门。
// 镜头：玻璃特写 1.55×，一路拉开到 1.0×，最后摇向门口。
(() => {
  const T0 = 0;

  shots([[T0, (t, lt, dur) => {
    // ---------- 镜头 ----------
    let cx = 900, cy = 430, z = 1.55;
    if (lt < 3.0) {
      z = lerp(1.55, 1.34, ease(lt / 3));
      cx = lerp(900, 912, lt / 3);
    } else if (lt < 6.4) {
      const k = ease((lt - 3) / 3.4);
      z = lerp(1.34, 1.0, k); cx = lerp(912, 960, k); cy = lerp(440, 542, k);
    } else if (lt < 9.0) {
      const k = ease((lt - 6.4) / 2.6);
      cx = lerp(960, 1024, k); cy = 546;
    } else if (lt < 9.9) {
      const k = ease((lt - 9.0) / .9);
      z = lerp(1.0, 1.08, k); cx = lerp(1024, 1118, k); cy = lerp(546, 602, k);
    } else {
      const k = ease((lt - 9.9) / 2.4);
      z = lerp(1.08, 1.1, k); cx = lerp(1118, 1408, k); cy = lerp(602, 640, k);
    }
    camBegin(cx, cy, z);

    // ---------- 房间 ----------
    if (!plate('room', -200, -200, 2800, 1500, () => roomBody())) roomBody();
    roomLights(t);
    roomItems(t);
    glassRain(t, 566, 146, 1242, 806);

    // 呼在玻璃上的雾：一小团，慢慢散
    const fogK = clamp((lt - 6.6) / 1.4) * clamp((11.6 - lt) / 2.4);
    if (fogK > .01) {
      blob(1180, 640, 78, 96, '#BFD4E6', 10 + 14 * fogK, 18, .15);
      blob(1160, 676, 26, 22, '#CFE0EC', 8 * fogK, 12, .1);
    }
    // 贴在玻璃上的手（三根手指的雾印）
    if (lt > 7.4 && lt < 11.2) {
      const k = clamp((lt - 7.4) / .6) * clamp((11.2 - lt) / 1.2);
      for (let i = 0; i < 3; i++) blob(1136 + i * 20, 700 - Math.abs(i - 1) * 6, 12, 34, '#D6E4EE', 8 * k, 12, .1);
    }

    // ---------- 他 ----------
    const st = stroll(t, 10.4, 11.9, 1240, 1570, 32);
    let pose;
    if (lt < 9.0) {
      pose = { view: 'qback', flip: true, aL: 1.12, dy: .1 + .05 * Math.sin(t * 1.3) };
    } else if (lt < 9.7) {
      pose = Object.assign(turn(t, 9.0, 9.7, .625, 1.0), { aL: lerp(1.12, .22, ease(seg(lt, 9.0, 9.55))) });
    } else if (lt < 10.4) {
      pose = { view: 'front', flip: false, aL: .2 };
    } else if (lt < 11.9) {
      pose = Object.assign({}, st, { aL: .22 });
    } else {
      pose = { view: 'q', flip: false, aL: .22 };
    }
    const emo = lt > 10.25 ? 'determined' : 'sad';
    const face = lt > 9.9 && lt < 10.3 ? { lookY: .35, lookX: .1 } : {};
    him(st.x, 900, 32, t, { light: 'night', emo, face, pose });

    // ---------- 粉伞（门边）----------
    if (lt < 11.5) {
      umbrellaClosed(t, 1522, 676, 148, Math.PI + .17, XC.pink);
    } else {
      const hx = st.x + 128, hy = 900 - 4.35 * 32 + (st.dy || 0) * 32;
      umbrellaClosed(t, hx, hy, 150, .16, XC.pink);
      // 拿伞的一下小回弹
      const pop = take(t, 11.5, .7);
      if (pop) { /* take 只用来带动效，不额外画 */ }
    }

    camEnd();
  }]]);
})();
