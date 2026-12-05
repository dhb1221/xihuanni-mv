// S12  2:54.01–3:17.50  光里的她（最后一遍副歌）
// 歌词：喜欢你 那双眼动人 / 笑声更迷人 / 愿再可 轻抚你 / 那可爱面容 / 挽手说梦话 / 像昨天 你共我
// reads：灯下先是只有一团光 → 她从光里出来 → 两个人在路灯下靠近 → 她笑 → 他摸她的脸 →
//        牵着手，她说着话 → 拉远，她化成金色的光点往上升，他一个人站在灯下。
(() => {
  const T0 = 174.01;

  shots([[T0, (t, lt, dur) => {
    const himX = 1230, herX = 1400;

    let cx = 1290, cy = 690, z = 1.24;
    if (lt < 3.0) { cx = 1300; cy = 700; z = 1.28; }
    else if (lt < 9.2) {
      const k = ease((lt - 3.0) / 6.2);
      cx = lerp(1300, 1310, k); cy = 690; z = lerp(1.28, 1.6, k);
    } else if (lt < 14.5) {
      cx = 1348; cy = 626; z = 1.98;
    } else if (lt < 19.0) {
      const k = ease((lt - 14.5) / 4.5);
      cx = lerp(1300, 1305, k); cy = lerp(676, 682, k); z = lerp(1.52, 1.62, k);
    } else {
      const k = ease((lt - 19.0) / Math.max(.01, dur - 19.0));
      cx = lerp(1300, 1320, k); cy = lerp(690, 700, k); z = lerp(1.55, 1.06, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界：夜将尽，灯是暖的 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night', { lampOn: true });
    bench(t, 'night');
    puddle(t, 1080, 1016, 280, 'night');
    // 暖色从灯那里漫开
    const warmK = clamp(lt / 4);
    glow(1420, 420, 620, '#FFCE8A', .12 + .1 * warmK);
    paint(rectPts(-200, -200, W + 400, H + 400), { fill: '#FFD9A8', fillOp: 14 * warmK, bleed: .98, tex: .55, ink: null });

    // 光柱里先出来一团光
    const bloomK = clamp(seg(lt, .9, 2.7));
    if (bloomK > 0 && bloomK < 1) {
      for (let i = 0; i < 22; i++) {
        const a = hash(i * 3.7) * TAU, rr = 20 + hash(i * 8.1) * 150 * bloomK;
        const x = herX + Math.cos(a) * rr * .7, y = 980 - 5 * 36 + Math.sin(a) * rr * 1.4;
        blob(x, y, 4 + hash(i) * 10, 4 + hash(i) * 8, i % 2 ? '#FFE2B0' : '#FFEECB', 140, 8);
      }
      glow(herX, 800, 300 * bloomK, '#FFE0AC', .35);
    }

    // ---------- A：他站起、走向灯 ----------
    if (lt < 3.0) {
      const standK = clamp(seg(lt, .2, 1.4));
      const wx = lerp(1160, himX, ease(clamp(lt / 3.0)));
      him(wx, lerp(938, 980, standK), 32, t, {
        light: 'night', emo: 'hopeful',
        pose: {
          view: 'q', flip: false, noLegs: standK < .9, walk: standK > .6 ? bpOf(t) * .85 : 0,
          dy: .02,
        },
        face: { lookX: .4, lookY: -.1, mouth: 'smile', eyes: 'wide', blush: .2 },
      });
      if (standK < .9) hangLegs(wx, 938 - 2.1 * 32, 32, t, { col: '#2A3446', dk: '#1E2838', swing: .1 });
    }

    // ---------- B：两个人靠近 ----------
    if (lt >= 3.0 && lt < 9.2) {
      const near = clamp(seg(lt, 3.4, 5.2));
      const laugh = clamp(seg(lt, 6.0, 6.5)) * (1 - clamp(seg(lt, 7.4, 7.9)));
      him(himX + 14 * near, 980, 36, t, {
        light: 'night', emo: 'love',
        pose: { view: 'q', flip: false, aL: 1.1 + .2 * near },
        face: { lookX: .6, mouth: 'grin', eyes: 'happy', blush: .4 },
      });
      her(herX - 18 * near, 980, 36, t, {
        light: 'night', emo: 'love',
        pose: { view: 'q', flip: true, dy: -.02 * near - .05 * laugh, rot: -.02 * near },
        face: { lookX: -.5, mouth: laugh > .4 ? 'laugh' : 'grin', eyes: laugh > .4 ? 'closed' : 'shine', blush: .55 },
      });
      // 牵着的手
      if (near > .5) {
        const hx2 = lerp(himX + 4.4 * 36, herX - 5 * 36, .5), hy2 = 980 - 4.0 * 36 + 12;
        paint(ellPts(hx2, hy2, 15, 12, 12), { wash: '#E8B79A', fill: '#C08E74', fillOp: 50, tex: .3, ink: PAL.ink, sw: 1.2 });
        paint(ellPts(hx2 + 26, hy2 + 2, 13, 11, 12), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 50, tex: .3, ink: PAL.ink, sw: 1.2 });
      }
      // 灯下的金色雨丝
      for (let i = 0; i < 12; i++) {
        const x = 1300 + hash(i * 5.1) * 260;
        const y = 380 + ((t * 800 + hash(i * 7.9) * 600) % 600);
        pen([[x, y], [x - 6, y + 52]], 1.2, '#F3D19A', 'inkfine', .4);
      }
    }

    // ---------- C：她的近景 + 他的手 ----------
    if (lt >= 9.2 && lt < 14.6) {
      const u = 54, faceY = 980 - 6 * u;
      const touch = clamp(seg(lt, 9.3, 10.0));
      const close = clamp(seg(lt, 10.2, 11.2));
      her(herX, 980, u, t, {
        light: 'night', emo: 'love',
        pose: { noLegs: true, noShadow: true, view: 'q', flip: true, dy: -.02 * close, rot: -.025 * close },
        face: {
          lookX: lerp(-.2, 0, close), lookY: .1 * (1 - close),
          mouth: close > .5 ? 'smile' : 'grin',
          eyes: close > .5 ? 'closed' : 'shine', blush: .55 + .2 * close, squint: .15,
        },
      });
      // 他的手
      if (touch > .02) {
        const hxx = herX - 3.5 * u + .4 * u * touch, hyy = faceY + .8 * u;
        paint(ribbon([[herX - 8 * u, hyy + 1.4 * u], [herX - 6 * u, hyy + .9 * u], [hxx - .8 * u, hyy + .2 * u]], 1.55 * u, 1.35 * u),
              { wash: '#7E8AA6', tex: .35, ink: PAL.ink, sw: 1.5 });
        paint(ellPts(hxx, hyy, .74 * u, .64 * u, 14), { wash: '#E8B79A', fill: '#C08E74', fillOp: 60, tex: .3, ink: PAL.ink, sw: 1.5 });
      }
      // 睫毛、发梢上的光
      for (let i = 0; i < 4; i++) {
        const x = herX + (2.6 + i * .5) * u, y = faceY - (1.4 - i * .2) * u;
        blob(x, y, 3.4, 3.4, '#FFE9BE', 190, 8);
      }
    }

    // ---------- D：牵着手，她说话 ----------
    if (lt >= 14.6 && lt < 19.2) {
      const talk = .5 + .5 * Math.sin(t * 7.2);
      him(himX + 26, 980, 36, t, {
        light: 'night', emo: 'relieved',
        pose: { view: 'q', flip: false, aL: 1.35 },
        face: { lookX: .6, mouth: 'smile', eyes: 'happy', blush: .35 },
      });
      her(herX - 30, 980, 36, t, {
        light: 'night', emo: 'love',
        pose: { view: 'q', flip: true, rot: -.03, dy: -.03 },
        face: { lookX: -.6, mouth: talk > .5 ? 'grin' : 'smile', eyes: 'happy', blush: .55 },
      });
      paint(ellPts(lerp(himX + 26, herX - 30, .5), 980 - 4 * 36 + 12, 18, 14, 12),
            { wash: '#E8B79A', fill: '#C08E74', fillOp: 50, tex: .3, ink: PAL.ink, sw: 1.2 });
      // 两个人的影子被灯拉长、交叠
      paint([[himX - 160, 980], [herX + 160, 980], [herX + 40, 1078], [himX - 300, 1070]], { wash: '#141C30', washOp: 70, tex: .5, ink: null });
    }

    // ---------- E：她化成金色的光点 ----------
    if (lt >= 19.0) {
      const k = clamp((lt - 19.0) / 3.6);
      him(himX + 26, 980, 36, t, {
        light: 'night', emo: 'sad',
        pose: { view: 'q', flip: false, aL: lerp(1.35, .55, k), rot: -.02 * k },
        face: { lookX: .5, lookY: .1, mouth: 'frown', eyes: 'sad', lid: .2, gloom: .3 * k },
      });
      her(herX - 30, 980, 36, t, {
        light: 'night', emo: 'love',
        pose: { view: 'q', flip: true, rot: -.03, dy: -.03 },
        face: { lookX: -.6, mouth: 'smile', eyes: 'closed', blush: .5 },
      });
      // 用光点吃掉她：从脚往上
      for (let i = 0; i < 70; i++) {
        const bx = herX - 30 + (hash(i * 3.3) - .5) * 9 * 36;
        const by = 980 - hash(i * 6.7) * 8 * 36;
        const rise = clamp((k - (980 - by) / (8 * 36) * .55) * 1.8);
        if (rise <= 0) continue;
        const px = bx + Math.sin(rise * 3 + i) * 26 + rise * 40 * (hash(i * 2.1) - .5);
        const py = by - rise * (180 + hash(i * 5.5) * 260);
        paint(ellPts(px, py, 4 + hash(i) * 9, 4 + hash(i) * 8, 8, rise * 2),
              { wash: i % 3 ? '#FFE0A6' : '#FFEFCF', fillOp: 210 * (1 - rise * .35), tex: .25, ink: null });
      }
      // 光点上升把画面提亮
      glow(herX - 30, 700 - 260 * k, 420, '#FFDFAC', .22 * k);
      paint(rectPts(-200, -200, W + 400, H + 400), { fill: '#FFEFD2', fillOp: 30 * k * k * k, bleed: .98, tex: .5, ink: null });
    }

    camEnd();
  }]]);
})();
