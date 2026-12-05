// S13  3:17.50–3:38.00  天亮，灯灭，伞留下
// 没有歌词。他坐在长椅上等天亮 → 天边一点点亮 → 路灯灭 → 他站起来，
// 把伞和耳机放在长椅上，走向海边 → 镜头留在长椅上。
(() => {
  const T0 = 197.50;
  const benchX = 1160;

  shots([[T0, (t, lt, dur) => {
    // 0–4 坐 | 4–8 天亮 | 8–12 起身放下伞 | 12–16 走向海 | 16–end 镜头留在长椅
    let cx = 1200, cy = 700, z = 1.25;
    if (lt < 8.0) { cx = 1200; cy = 700; z = 1.25; }
    else if (lt < 12.0) {
      const k = ease((lt - 8.0) / 4.0);
      cx = lerp(1200, 1215, k); cy = 700; z = lerp(1.25, 1.3, k);
    } else if (lt < 16.0) {
      const k = ease((lt - 12.0) / 4.0);
      cx = lerp(1215, 1300, k); cy = 706; z = 1.22;
    } else {
      const k = ease((lt - 16.0) / Math.max(.01, dur - 16.0));
      cx = lerp(1300, 1165, k); cy = lerp(706, 716, k); z = lerp(1.22, 1.45, k);
    }
    camBegin(cx, cy, z);

    // ---------- 白天的那条街 ----------
    if (!plate('street:dawn', -140, -140, 2220, 1360, () => streetBody('dawn'))) streetBody('dawn');
    // 天空从夜蓝变到灰白再到暖 —— 压在场景上
    const dawnK = clamp((lt - 2.0) / 9.0);
    if (dawnK > 0) {
      paint(rectPts(-200, -200, W + 400, 660), { fill: '#8FA8C0', fillOp: 90 * dawnK, bleed: .98, tex: .7, ink: null });
      paint(rectPts(-200, 330, W + 400, 180), { fill: '#F3D7B0', fillOp: 110 * dawnK, bleed: .98, tex: .7, ink: null });
      paint(rectPts(-200, 400, W + 400, 70), { fill: '#FFE6BC', fillOp: 130 * dawnK * dawnK, bleed: .98, tex: .6, ink: null });
      glow(1560, 452, 420 + 240 * dawnK, '#FFDCA6', .3 * dawnK);
    }
    // 路灯：6.5 起抖，8.2 灭
    const lampOn = lt < 6.5 || (lt < 8.2 && Math.sin(t * 43) > -.2);
    streetLights(t, 'dawn', { lampOn });
    if (!lampOn) {
      // 熄掉后灯罩只是一块冷铁
      paint(ellPts(1420, 300, 22, 12, 12), { wash: '#4A4A52', tex: .4, ink: PAL.ink, sw: 1.2 });
    }
    bench(t, 'dawn');
    puddle(t, 1080, 1016, 260, 'dawn');
    // 晨雾
    mistBand(t, 860, '#D8E2E6', 26 + 10 * dawnK);

    // ---------- 他 ----------
    if (lt < 12.2) {
      const standK = clamp(seg(lt, 8.2, 9.6));
      him(benchX + 20, lerp(938, 980, standK), 30, t, {
        light: dawnK > .5 ? 'dawn' : 'night', emo: 'relieved',
        pose: {
          view: 'q', flip: true, noLegs: standK < .9, dy: .02 * standK,
          aL: 1.5, aR: .4,
        },
        face: { lookX: .1, lookY: -.15, mouth: 'smile', eyes: 'closed', squint: .1, blush: .15 },
      });
      if (standK < .9) hangLegs(benchX + 20, 938 - 2.1 * 30, 30, t, { col: '#2A3446', dk: '#1E2838', swing: .04 });
    }
    if (lt >= 12.2) {
      const wx = lerp(1150, 1580, ease(clamp((lt - 12.2) / 5.2)));
      const walk = lt < 17.4 ? bpOf(t) * .8 : 0;
      him(wx, 980, lt > 17.0 ? 26 : 30, t, {
        light: 'dawn', emo: 'relieved',
        pose: { view: 'back', walk, dy: Math.abs(Math.sin(bpOf(t) * Math.PI)) * .4 },
        face: null,
      });
    }

    // ---------- 长椅上的伞和耳机 ----------
    if (lt > 9.8) {
      const put = clamp(seg(lt, 9.8, 11.2));
      const ux = lerp(benchX + 20, benchX - 90, put);
      umbrellaClosed(t, ux, lerp(934, 866, put), 128, Math.PI + .07, '#D98D9C');
      if (put > .9) {
        earphone(t, benchX - 190, 872, 22, { col: '#EFE4D0', rot: -.3, sag: 40 });
        earphone(t, benchX + 40, 878, 18, { col: '#EFE4D0', rot: .4, sag: 26 });
      }
    }

    // 第一束阳光斜着打过来
    if (dawnK > .3) {
      const ray = clamp((lt - 5.0) / 6);
      for (let i = 0; i < 5; i++) {
        const x0 = 1560 + i * 40;
        paint([[x0, 380], [x0 - 360 - i * 40, 1080], [x0 - 520 - i * 40, 1080], [x0 - 60, 380]],
              { wash: '#FFE9C2', washOp: 16 * ray, tex: .8, ink: null });
      }
    }
    camEnd();
  }]]);
})();
