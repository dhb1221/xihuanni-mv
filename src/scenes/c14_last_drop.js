// S14  3:38.00–3:55.42  空街，一滴水
// 没有歌词。天亮了，街是空的。长椅上放着那把粉伞和两副耳机。
// 屋檐落下一滴水，砸在水洼里，把太阳晃了一下 —— 然后画面淡成纸。
(() => {
  const T0 = 218.00;

  shots([[T0, (t, lt, dur) => {
    const benchX = 1160;
    let cx = 1160, cy = 720, z = 1.15;
    if (lt < 5.0) { cx = 1160; cy = 720; z = 1.15; }
    else if (lt < 10.2) {
      const k = ease((lt - 5.0) / 5.2);
      cx = lerp(1160, 1085, k); cy = lerp(720, 838, k); z = lerp(1.15, 2.25, k);
    } else if (lt < 14.0) {
      cx = 1090; cy = 860; z = 2.1;
    } else {
      const k = ease((lt - 14.0) / Math.max(.01, dur - 14.0));
      cx = lerp(1120, 1240, k); cy = lerp(800, 470, k); z = lerp(1.9, 1.25, k);
    }
    camBegin(cx, cy, z);

    // ---------- 天亮后的空街 ----------
    if (!plate('street:dawn', -140, -140, 2220, 1360, () => streetBody('dawn'))) streetBody('dawn');
    paint(rectPts(-200, -200, W + 400, 660), { fill: '#A9C0D2', fillOp: 40, bleed: .98, tex: .7, ink: null });
    paint(rectPts(-200, 330, W + 400, 190), { fill: '#F6DCB4', fillOp: 120, bleed: .98, tex: .7, ink: null });
    glow(1560, 452, 520, '#FFDCA6', .34);
    streetLights(t, 'dawn', { lampOn: false });
    bench(t, 'dawn');
    puddle(t, 1080, 1016, 300, 'dawn');
    mistBand(t, 880, '#E2EAEC', 30);

    // 长椅上的伞和耳机
    umbrellaClosed(t, benchX - 90, 866, 128, Math.PI + .07, '#D98D9C');
    earphone(t, benchX - 190, 872, 22, { col: '#EFE4D0', rot: -.3, sag: 40 });
    earphone(t, benchX + 40, 878, 18, { col: '#EFE4D0', rot: .4, sag: 26 });
    // 伞上的水珠
    for (let i = 0; i < 7; i++) {
      const x = benchX - 90 + Math.cos(-1.2 + i * .16) * 56;
      const y = 866 - Math.sin(-1.2 + i * .16) * 110;
      blob(x, y, 3.2, 4.4, '#EAF4FA', 190, 8, .2);
    }

    // 屋檐的积水在滴
    const tick = (t * .62) % 1;
    if (lt < 10.4) {
      blob(1082, 704 + tick * 300, 3.4, 5.2, '#E8F4FC', 200, 8, .2);
    }

    // ---------- 那一滴 ----------
    if (lt >= 10.4) {
      const dk = clamp((lt - 10.4) / 1.15);
      if (dk < 1) {
        const y = 700 + dk * dk * 316;
        blob(1090, y, 8, 11, '#F2FAFF', 225, 10, .15);
        pen([[1090, y - 26], [1090, y + 6]], 2, '#F2FAFF', 'inkfine', .3);
        glow(1090, y, 40, '#FFE9C0', .3);
      }
      // 落进水洼：涟漪 + 太阳晃一下
      const ringK = clamp((lt - 11.55) / 1.6);
      if (ringK > 0) {
        for (let i = 0; i < 3; i++) {
          const rr = clamp(ringK - i * .18);
          paint(ellPts(1090, 1016, 28 + rr * 120, 6 + rr * 26, 16), {
            wash: i === 0 ? '#FFFFFF' : '#BBD2DE', washOp: 90 * (1 - rr) * (1 - i * .25), tex: .15, border: 0, ink: null,
          });
        }
        glow(1090, 1004, 180, '#FFE7B8', .3 * (1 - ringK * .4));
      }
      // 太阳从水洼里升起来
      if (lt > 13.4) {
        const k = clamp((lt - 13.4) / 2.6);
        glow(1120, 1000 - 240 * k, 360 + 260 * k, '#FFDFA8', .28);
        for (let i = 0; i < 6; i++) {
          const a = -0.2 - i * .12;
          pen([[1120, 1016], [1120 + Math.cos(a) * 420, 1016 + Math.sin(a) * 420]], 2.2, '#FFEBC4', 'inkfine', .4);
        }
      }
    }

    // ---------- 淡成纸 ----------
    flash(clamp((lt - (dur - 1.6)) / 1.6), '#F3EBDC');
    camEnd();
  }]]);
})();
