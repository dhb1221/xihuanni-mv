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
    else if (lt < 10.6) {                       // 近景：u=34 × 1.46 ≈ 50（大而不至于占满）
      const k = ease((lt - 2.3) / 8.3);
      cx = lerp(1272, 1268, k); cy = lerp(766, 758, k); z = lerp(1.44, 1.5, k);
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
    bench(t, 'gold');                       // 近景也留着靠背：背景不要只剩色块
    goldDust(t, 36);
    for (let i = 0; i < 12; i++) {
      const x = 120 + hash(i * 4.7) * (W - 200) + Math.sin(t * .45 + i) * 30;
      const y = 240 + hash(i * 8.3) * 760 + Math.sin(t * .65 + i * 2) * 20;
      const r = 3 + hash(i * 2.1) * 4;
      paint(ellPts(x, y, r * 1.6, r, 8, 0, hash(i) * 3), { wash: i % 3 ? '#F7CFC4' : '#FBE6D8', fillOp: 140, tex: .2, ink: null });
    }

    // ---------- A：双人 ----------
    if (lt < 2.35) {
      her(herX, seatY + 60, 30, t, {
        light: 'gold', emo: 'laugh', dress: '#FFC3D0',
        pose: { noLegs: true, view: 'q', flip: true, dy: .02 * Math.sin(t * 2) },
        face: { lookX: -.6, mouth: 'laugh', eyes: 'closed', blush: .45 },
      });
      hangLegs(herX, seatY + 60 - 63, 30, t, { swing: .3, col: '#E6BEB2', dk: '#C99A90' });
      him(himX, seatY + 60, 30, t, {
        light: 'gold', emo: 'laugh',
        pose: { noLegs: true, view: 'q', flip: false, dy: .02 * Math.sin(t * 2 + 1) },
        face: { lookX: .5, mouth: 'smile', eyes: 'happy', blush: .35 },
      });
      hangLegs(himX, seatY + 60 - 63, 30, t, { swing: .24, col: '#2E3A52', dk: '#202A3E' });
      // 耳机线：耳 → 座 → 耳
      pen([[herX - 46, seatY + 60 - 6.1 * 30], [herX - 90, seatY - 20], [herX - 160, seatY + 10], [himX + 120, seatY + 6], [himX + 42, seatY + 60 - 6.1 * 30]], 1.5, '#EFE4D0', 'inkfine', .5);
      // 随身听放在两人中间
      walkman(t, 1190, seatY - 6, 46, -.05);
    }

    // ---------- B：她的近景 ----------
    if (lt >= 2.35 && lt <= 10.6) {
      const u = 34, hx2 = herX, hy2 = ST.seatY + 2 * u;     // 坐在座面上：身体底 = 座面
      const top = hy2 - 8 * u;                              // 身体顶（头顶）
      const laugh = clamp(seg(lt, 4.3, 4.8)) * (1 - clamp(seg(lt, 6.9, 7.5)));
      const shy = clamp(seg(lt, 6.9, 7.8));
      const touch = ease(clamp(seg(lt, 8.6, 9.5)));
      // 身体用 emotions 演（笑 → 害羞 → 被抚到），脸用覆盖值守住"微笑 + 弯眼"，别变成张嘴的面具
      const face = emotions(t, [[2.35, 'laugh', { emote: null }], [6.9, 'shy', { emote: null }], [8.9, 'relieved', { emote: null }]]);
      delete face.col; delete face.dk; delete face.lt; face.tint = null; face.tintK = 0;
      face.mouth = 'smile';
      face.eyes = touch > .55 ? 'closed' : 'happy';
      face.lookX = lerp(lerp(-.35, -.55, shy), -.05, touch);
      face.lookY = -.05 + .1 * shy;
      face.blush = .4 + .3 * shy + .2 * touch;
      her(hx2, hy2, u, t, {
        light: 'gold', emo: 'laugh', dress: '#FFC3D0',
        pose: {
          noLegs: true, noShadow: true, view: 'q', flip: true,
          aL: -.62, aR: -.55,                                // 手垂在身侧（负值 = 垂下，不要横着伸出去）
          dy: -.05 * laugh - .05 * touch + .02 * Math.sin(t * 1.1), rot: -.025 * touch,
        },
        face,
      });
      // 头发的体积：her() 自带那层太薄，脸会读成纸箱。一顶刘海 + 两侧各一缕长发，
      // 盖住脸的左右边缘，只在 |x| > 3.8u 落笔，绝不压到眼睛。
      paint([[hx2 - 5.1 * u, top - 1], [hx2 + 5.1 * u, top - 1], [hx2 + 5.1 * u, top + .62 * u],
             [hx2 + 2.8 * u, top + .36 * u], [hx2, top + .58 * u], [hx2 - 2.8 * u, top + .36 * u], [hx2 - 5.1 * u, top + .62 * u]],
        { wash: '#4B3630', tex: .3, bleed: .04, ink: PAL.ink, sw: 1.6 });
      for (let sd = -1; sd <= 1; sd += 2) {
        paint([[hx2 + sd * 5.15 * u, top + .45 * u], [hx2 + sd * 3.85 * u, top + .45 * u],
               [hx2 + sd * 3.95 * u, hy2 - 2.7 * u], [hx2 + sd * 4.7 * u, hy2 - 2.35 * u], [hx2 + sd * 5.2 * u, hy2 - 2.55 * u]],
          { wash: '#4B3630', tex: .3, bleed: .04, ink: PAL.ink, sw: 1.5 });
      }
      // 裙子褶
      pen([[hx2 - 2.0 * u, hy2 - 3.25 * u], [hx2 - 1.55 * u, hy2 - 2.4 * u]], 1.6, '#D97F94', 'inkfine', .3);
      pen([[hx2 + .7 * u, hy2 - 3.2 * u], [hx2 + 1.15 * u, hy2 - 2.4 * u]], 1.6, '#D97F94', 'inkfine', .3);
      // 太阳侧的发丝高光（落在头发上，不压脸）
      pen([[hx2 + 4.05 * u, top + .55 * u], [hx2 + 4.85 * u, top + 1.4 * u], [hx2 + 4.8 * u, hy2 - 5.6 * u]], 2.4, '#FFE9C0', 'inkfine', .5);
      // 耳机：挂在发里（第二句她还在听歌），线垂下去
      speck(hx2 + 4.35 * u, hy2 - 6.2 * u, 8, '#3E3A46', .5);
      pen([[hx2 + 4.35 * u, hy2 - 5.9 * u], [hx2 + 4.7 * u, hy2 - 4.2 * u], [hx2 + 4.4 * u, hy2 - 3.0 * u]], 1.6, '#EFE4D0', 'inkfine', .5);
      // 他的手：从画面左边进来，慢慢落到她的脸颊上。u 变大之后他的身子够不到，
      // 所以这里只给前臂（袖子 + 手），把身子留在画外 —— 过肩镜头的常规做法。
      if (lt > 6.6) {
        const k = ease(clamp(seg(lt, 6.8, 9.4)));
        const cheekX = hx2 - 3.1 * u, cheekY = hy2 - 5.5 * u;
        const hxx = lerp(cheekX - 150, cheekX, k), hyy = lerp(cheekY + 96, cheekY, k);
        paint(ribbon([[hxx - 430, hyy + 258], [hxx - 214, hyy + 122], [hxx - 40, hyy + 18]], 96, 74),
          { wash: '#B98A5E', fill: '#8A6040', fillOp: 60, tex: .3, ink: PAL.ink, sw: 2 });
        paint(ellPts(hxx, hyy, .72 * u, .62 * u, 14), { wash: '#E8B79A', fill: '#C08E74', fillOp: 70, tex: .3, ink: PAL.ink, sw: 1.6 });
        paint(ellPts(hxx - .06 * u, hyy + .28 * u, .46 * u, .18 * u, 10), { fill: '#B9876B', fillOp: 70, ink: null });
      }
    }

    // ---------- C：双人（肩靠肩）----------
    if (lt > 10.6 && lt < 16.4) {
      const lean = clamp(seg(lt, 11.2, 13.0));
      const talk = .5 + .5 * Math.sin(t * 7.5);
      her(herX, seatY + 60, 30, t, {
        light: 'gold', emo: 'love', dress: '#FFC3D0',
        pose: { noLegs: true, view: 'q', flip: true, dy: -.12 * lean, rot: -.06 * lean },
        face: { lookX: -.7, mouth: 'smile', eyes: 'happy', blush: .5 },
      });
      hangLegs(herX, seatY + 60 - 63, 30, t, { swing: .22, col: '#E6BEB2', dk: '#C99A90' });
      him(himX + 30 * lean, seatY + 60, 30, t, {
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
        light: 'gold', emo: 'love', dress: '#FFC3D0',
        pose: { noLegs: true, view: 'q', flip: true, dy: -.14, rot: -.05 + .01 * Math.sin(t * .9) },
        face: { lookX: -.4, mouth: 'smile', eyes: 'happy', blush: .5 },
      });
      hangLegs(herX, seatY + 60 - 63, 30, t, { swing: .2, col: '#E6BEB2', dk: '#C99A90' });
      him(himX + 34, seatY + 60, 30, t, {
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
