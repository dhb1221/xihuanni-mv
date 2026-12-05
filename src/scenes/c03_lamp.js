// S3  0:23.99–0:33.85  晚灯
// 歌词：望向孤单的晚灯 / 是那伤感的记忆
// reads：低角度看街灯 → 雨在灯光里落下 → 灯罩下积起一滴水，坠下 → 灯丝一暗又亮 →
//        灯里的雨变慢、变金色 —— 记忆要来了。
(() => {
  const T0 = 23.99;

  shots([[T0, (t, lt, dur) => {
    // ---------- 镜头 ----------
    let cx = 1400, cy = 590, z = 1.12;
    if (lt < 2.4) { const k = ease(lt / 2.4); cx = 1400; cy = lerp(590, 560, k); }
    else if (lt < 5.0) { const k = ease((lt - 2.4) / 2.6); cy = lerp(560, 470, k); z = lerp(1.12, 1.35, k); }
    else if (lt < 7.2) { const k = ease((lt - 5.0) / 2.2); cy = lerp(470, 432, k); z = lerp(1.35, 1.5, k); }
    else { const k = ease((lt - 7.2) / 2.66); cy = lerp(432, 420, k); z = lerp(1.5, 1.62, k); }
    camBegin(cx, cy, z);

    // ---------- 夜空 ----------
    for (let i = 0; i < 4; i++) band(-240, -240 + i * 300, W + 480, 320, ['#0C1424', '#121C30', '#1A2540', '#243250'][i], 255, .3);
    // 远处海面的一点亮
    paint(rectPts(-240, 900, W + 480, 220), { wash: '#0E1626', tex: .4, ink: null });
    // 低处的屋顶剪影
    paint([[-240, 1080], [-240, 820], [120, 800], [280, 812], [300, 1080]], { wash: '#080D18', tex: .4, ink: null });
    paint([[1500, 1080], [1500, 860], [1720, 842], [1980, 858], [2160, 840], [2160, 1080]], { wash: '#080D18', tex: .4, ink: null });
    for (let i = 0; i < 4; i++) {
      const x = 1540 + i * 140, y = 890 + (i % 2) * 30;
      paint(rectPts(x, y, 34, 40), { fill: '#E8B87A', fillOp: 40, bleed: .5, tex: .6, ink: null });
    }
    // 雨雾
    mistBand(t, 600, XC.mist, 14);

    // ---------- 灯 ----------
    const flick = 1 - .55 * Math.exp(-Math.pow((lt - 5.55) / .13, 2)) - .3 * Math.exp(-Math.pow((lt - 5.95) / .1, 2));
    glow(1400, 470, 400, '#FFB45C', .22 * flick);
    glow(1400, 452, 175, '#FFD79A', .32 * flick);
    // 光锥：从灯罩向下散开
    paint([[1400 - 110, 456], [1400 + 110, 456], [1400 + 620, 1120], [1400 - 620, 1120]],
          { fill: '#FFB45C', fillOp: 16 * flick, bleed: .9, tex: .3, ink: null });
    paint([[1400 - 60, 458], [1400 + 60, 458], [1400 + 300, 1120], [1400 - 300, 1120]],
          { fill: '#FFE3B0', fillOp: 12 * flick, bleed: .9, tex: .3, ink: null });

    // 雨：光里的暖，光外的冷
    const slow = lt > 7.3 ? 1 - .7 * clamp((lt - 7.3) / 2.2) : 1;
    const te = (t - T0) * slow;
    for (let i = 0; i < 58; i++) {
      const h = hash(i * 3.71), h2 = hash(i * 8.17 + 4);
      const sp = 900 * (.6 + hash(i * 1.93) * .9);
      const y = -120 + ((h * (H + 260) + te * sp) % (H + 260));
      const x = -160 + ((h2 * (W + 320) + te * sp * .27) % (W + 320));
      const inCone = Math.abs(x - 1400) < 340 + (y - 460) * .55 && y > 440;
      const col = inCone ? (lt > 7.0 ? '#FFD79A' : '#F6C489') : XC.rainFar;
      if (inCone) paint(rectPts(x, y - 60, 3, 62), { fill: col, fillOp: 60, bleed: .6, tex: .2, ink: null });
      pen([[x, y], [x - 16, y - 60]], inCone ? 1.7 : 1.1, mixCol(col, '#22304C', inCone ? .2 : .45), 'inkfine', .4);
    }

    lampHero(t, 1400, 420, 2.6);

    // 灯罩下积起的一滴水（27.35 是那伤感的记忆 → 水滴落下的引子）
    const dropGrow = clamp(seg(lt, 3.3, 5.1));
    if (lt > 3.3 && lt < 5.35) {
      const r = 3 + dropGrow * 9;
      paint(ellPts(1400, 456 + dropGrow * 6, r, r * 1.25, 14), { fill: '#FFF0CE', fillOp: 150, tex: .1, ink: null });
      paint(ellPts(1397, 452 + dropGrow * 6, r * .3, r * .4, 8), { fill: '#FFFFFF', fillOp: 220, ink: null });
    }
    if (lt > 5.35 && lt < 5.9) {
      const k = (lt - 5.35) / .55;
      pen([[1400, 456], [1400, 456 + 300 * k * k]], 2.2, '#FFF0CE', 'inkfine', .1);
    }

    // 结尾：金色渗进来
    if (lt > 7.4) {
      const k = clamp((lt - 7.4) / 2.4);
      paint(rectPts(-240, -240, W + 480, H + 480), { fill: '#F6CD92', fillOp: 70 * k * k, bleed: .9, tex: .5, ink: null });
      glow(1400, 430, 700 * k, '#FFEBC6', .35 * k);
    }

    camEnd();
  }]]);
})();
