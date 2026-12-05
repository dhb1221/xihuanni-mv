// S5  0:53.97–1:15.40  长椅 · 副歌 1
// 歌词：喜欢你 那双眼动人 / 笑声更迷人 / 愿再可 轻抚你 / 那可爱面容 / 挽手说梦话 / 像昨天 你共我
// reads：两人各一只耳机坐在长椅上 → 她的眼睛（近景）→ 她笑出声 → 害羞 → 一只手（他的）抚上她的脸，
//        她闭上眼 → 回到双人：肩靠着肩，她说着话 → 拉远，整条金色街道，只有他们两个。
(() => {
  const T0 = 53.97;

  shots([[T0, (t, lt, dur) => {
    const herX = 1320, himX = 1060;
    const seatY = ST.seatY;

    // ---------- 分镜段 ----------
    // A 双人 0–2.3 | B 她近景 2.3–10.6 | C 双人 10.6–16.2 | D 拉远 16.2–end
    let cx = 1150, cy = 720, z = 1.38;

    if (lt < 2.3) { cx = 1150; cy = 720; z = 1.38; }
    else if (lt < 10.6) {
      const k = ease((lt - 2.3) / 8.3);
      cx = 1320; cy = lerp(620, 610, k); z = lerp(1.95, 2.08, k);
    } else if (lt < 16.2) {
      const k = ease((lt - 10.6) / 5.6);
      cx = lerp(1105, 1120, k); cy = 720; z = 1.46;
    } else {
      const k = ease((lt - 16.2) / (dur - 16.2));
      cx = lerp(1110, 1055, k); cy = lerp(720, 712, k); z = lerp(1.34, 1.12, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:gold', -140, -140, 2220, 1360, () => streetBody('gold'))) streetBody('gold');
    streetLights(t, 'gold');
    if (lt < 2.35 || lt > 10.6) bench(t, 'gold');
    goldDust(t, 36);
    for (let i = 0; i < 20; i++) {
      const x = 120 + hash(i * 4.7) * (W - 200) + Math.sin(t * .45 + i) * 30;
      const y = 240 + hash(i * 8.3) * 760 + Math.sin(t * .65 + i * 2) * 20;
      const r = 3 + hash(i * 2.1) * 4;
      paint(ellPts(x, y, r * 1.6, r, 8, 0, hash(i) * 3), { wash: i % 3 ? '#F7CFC4' : '#FBE6D8', fillOp: 140, tex: .2, ink: null });
    }

    // ---------- A：双人 ----------
    if (lt < 2.35) {
      her(herX, seatY + 60, 30, t, {
        light: 'gold', emo: 'laugh',
        pose: { noLegs: true, view: 'q', flip: true, dy: .02 * Math.sin(t * 2) },
        face: { lookX: -.6, mouth: 'laugh', eyes: 'closed', blush: .45 },
      });
      hangLegs(herX, seatY + 60 - 63, 30, t, { swing: .3, col: '#E6BEB2', dk: '#C99A90' });
      him(himX, 980, 30, t, {
        light: 'gold', emo: 'laugh',
        pose: { noLegs: true, view: 'q', flip: false, dy: .02 * Math.sin(t * 2 + 1) },
        face: { lookX: .5, mouth: 'grin', eyes: 'happy', blush: .35 },
      });
      hangLegs(himX, seatY + 60 - 63, 30, t, { swing: .24, col: '#2E3A52', dk: '#202A3E' });
      // 耳机线：耳 → 座 → 耳
      pen([[herX - 46, seatY + 60 - 6.1 * 30], [herX - 90, seatY - 20], [herX - 160, seatY + 10], [himX + 120, seatY + 6], [himX + 42, seatY + 60 - 6.1 * 30]], 1.5, '#EFE4D0', 'inkfine', .5);
      // 随身听放在两人中间
      walkman(t, 1190, seatY - 6, 46, -.05);
    }

    // ---------- B：她的近景 ----------
    if (lt >= 2.35 && lt <= 10.6) {
      const u = 56, hx2 = herX, hy2 = seatY + 60;
      const laugh = clamp(seg(lt, 4.3, 4.8)) * (1 - clamp(seg(lt, 6.9, 7.5)));
      const shy = clamp(seg(lt, 6.9, 7.8));
      const touched = clamp(seg(lt, 8.9, 9.5));
      const lean = .06 * laugh;
      her(hx2, hy2, u, t, {
        light: 'gold', emo: 'laugh',
        pose: {
          noLegs: true, noShadow: true, view: 'q', flip: true,
          dy: -.08 * laugh - .06 * touched + lean, rot: -.03 * touched + .015 * Math.sin(t * 1.1),
        },
        face: {
          lookX: lerp(lerp(-.3, -.5, shy), .1, touched), lookY: -.05 + .1 * shy,
          mouth: touched > .4 ? 'smile' : (laugh > .4 ? 'laugh' : 'grin'),
          eyes: touched > .4 ? 'closed' : (laugh > .4 ? 'closed' : (shy > .5 ? 'shine' : 'happy')),
          blush: .35 + .3 * shy + .2 * touched, squint: .1,
        },
      });
      // 耳机线从耳后垂出画面
      pen([[hx2 - 1.6 * u + 6, hy2 - 6.2 * u + 30], [hx2 - 2.2 * u, hy2 - 4.6 * u], [hx2 - 2.8 * u, hy2 - 5.2 * u]], 1.8, '#EFE4D0', 'inkfine', .5);
      paint(ellPts(hx2 - 1.55 * u, hy2 - 6.2 * u, 7, 9, 10), { wash: '#3A3440', fill: '#5A5460', fillOp: 180, tex: .2, ink: PAL.ink, sw: .9 });
      // 太阳侧的发丝高光
      pen([[hx2 + 3.6 * u, hy2 - 8.6 * u], [hx2 + 4.6 * u, hy2 - 7.2 * u], [hx2 + 4.4 * u, hy2 - 5.2 * u]], 2.2, '#FFE9C0', 'inkfine', .5);
      // 他的手：从左边进来，抚上她的脸
      if (touched > .02) {
        const hxx = hx2 - 3.5 * u + .5 * u * touched, hyy = hy2 - 6.0 * u + .6 * u * (1 - touched);
        // 袖口
        paint(ribbon([[hx2 - 8 * u, hyy + 1.2 * u], [hx2 - 6 * u, hyy + .8 * u], [hxx - .7 * u, hyy + .2 * u]], 1.5 * u, 1.3 * u),
              { wash: '#B98A5E', tex: .35, ink: PAL.ink, sw: 1.4 });
        paint(ellPts(hxx, hyy, .72 * u, .62 * u, 14), { wash: '#E8B79A', fill: '#C08E74', fillOp: 70, tex: .3, ink: PAL.ink, sw: 1.4 });
        paint(ellPts(hxx - .1 * u, hyy + .3 * u, .5 * u, .2 * u, 10), { fill: '#B9876B', fillOp: 80, ink: null });
      }
    }

    // ---------- C：双人（肩靠肩）----------
    if (lt > 10.6 && lt < 16.4) {
      const lean = clamp(seg(lt, 11.2, 13.0));
      const talk = .5 + .5 * Math.sin(t * 7.5);
      her(herX, seatY + 60, 30, t, {
        light: 'gold', emo: 'love',
        pose: { noLegs: true, view: 'q', flip: true, dy: -.12 * lean, rot: -.06 * lean },
        face: { lookX: -.7, mouth: talk > .5 ? 'grin' : 'smile', eyes: 'happy', blush: .5 },
      });
      hangLegs(herX, seatY + 60 - 63, 30, t, { swing: .22, col: '#E6BEB2', dk: '#C99A90' });
      him(himX + 30 * lean, 980, 30, t, {
        light: 'gold', emo: 'laugh',
        pose: { noLegs: true, view: 'q', flip: false, dy: -.12 * lean, rot: .05 * lean },
        face: { lookX: .6, mouth: 'grin', eyes: 'happy', blush: .4 },
      });
      hangLegs(himX + 30 * lean, seatY + 60 - 63, 30, t, { swing: .2, col: '#2E3A52', dk: '#202A3E' });
      // 挽着的手
      paint(ellPts(herX - 2.4 * 30, seatY + 60 - 4.2 * 30 + 8, 14, 12, 12), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 60, tex: .3, ink: PAL.ink, sw: 1 });
      paint(ellPts(himX + 30 * lean + 2.2 * 30, seatY + 60 - 4.0 * 30 + 10, 15, 13, 12), { wash: '#E8B79A', fill: '#C08E74', fillOp: 60, tex: .3, ink: PAL.ink, sw: 1 });
      // 线
      pen([[herX - 46, seatY + 60 - 6.1 * 30], [herX - 110, seatY - 30], [himX + 120, seatY - 34], [himX + 66, seatY + 60 - 6.1 * 30]], 1.4, '#EFE4D0', 'inkfine', .5);
    }

    // ---------- D：拉远 ----------
    if (lt >= 16.2) {
      const lean = 1;
      her(herX, seatY + 60, 30, t, {
        light: 'gold', emo: 'love',
        pose: { noLegs: true, view: 'q', flip: true, dy: -.14, rot: -.05 + .01 * Math.sin(t * .9) },
        face: { lookX: -.4, mouth: 'smile', eyes: 'happy', blush: .5 },
      });
      hangLegs(herX, seatY + 60 - 63, 30, t, { swing: .2, col: '#E6BEB2', dk: '#C99A90' });
      him(himX + 34, 980, 30, t, {
        light: 'gold', emo: 'relieved',
        pose: { noLegs: true, view: 'q', flip: false, dy: -.1, rot: .03 },
        face: { lookX: .4, lookY: -.05, mouth: 'smile', eyes: 'happy', blush: .35 },
      });
      hangLegs(himX + 34, seatY + 60 - 63, 30, t, { swing: .18, col: '#2E3A52', dk: '#202A3E' });
      // 记忆的光晕：越拉远越亮
      const k = clamp((lt - 16.2) / (dur - 16.2));
      glow(1560, 520, 520 + 160 * k, '#FFEBC6', .26 + .2 * k);
      paint(rectPts(-200, -200, W + 400, H + 400), { fill: '#FFEBC6', fillOp: 26 * k * k, bleed: .9, tex: .5, ink: null });
      // 他们投在金色地面上的影子合成一个
      paint([[himX - 120, 980], [herX + 160, 980], [herX + 40, 1064], [himX - 260, 1060]], { wash: '#9E6E48', washOp: 45, tex: .6, ink: null });
    }

    camEnd();
  }]]);
})();
