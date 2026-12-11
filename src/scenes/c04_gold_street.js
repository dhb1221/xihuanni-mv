// S4  0:33.85–0:53.97  金色街道 · 她
// 歌词：再次泛起心里无数的思念 / 以往片刻欢笑仍挂在脸上 / 愿你此刻可会知 / 是我衷心的说声
// reads：记忆开场——同一条街变成金色黄昏、没有雨 → 他走进来，脚步慢下来 → 长椅上坐着她（背对海）
//        → 她转头看见他，笑了 → 他也笑了 → 他走到长椅边 → 她举起一只耳机递给他。
(() => {
  const T0 = 33.85;

  shots([[T0, (t, lt, dur) => {
    const st = stroll(t, 34.0, 38.2, 250, 760, 34);
    const st2 = stroll(t, 40.4, 44.0, 760, 1000, 34);
    const hx = t < 40.4 ? st.x : st2.x;
    const walking = (t > 34.0 && t < 38.2) || (t > 40.4 && t < 44.0);

    // ---------- 镜头 ----------
    let cx = 520, cy = 650, z = 1.05;
    if (lt < 1.4) { const k = ease(lt / 1.4); cx = lerp(520, 600, k); cy = lerp(650, 660, k); }
    else if (lt < 4.2) { const k = ease((lt - 1.4) / 2.8); cx = lerp(600, 780, k); cy = 670; z = lerp(1.05, 1.1, k); }
    else if (lt < 6.4) { const k = ease((lt - 4.2) / 2.2); cx = lerp(780, 1030, k); cy = 690; z = lerp(1.1, 1.22, k); }
    else if (lt < 9.2) { const k = ease((lt - 6.4) / 2.8); cx = lerp(1030, 1150, k); cy = 700; z = lerp(1.22, 1.35, k); }
    else if (lt < 12.4) { const k = ease((lt - 9.2) / 3.2); cx = lerp(1150, 1165, k); z = lerp(1.35, 1.45, k); }
    else { const k = ease((lt - 12.4) / 7.7); cx = lerp(1165, 1185, k); cy = 700; z = lerp(1.45, 1.5, k); }
    camBegin(cx, cy, z);

    // ---------- 金色街道 ----------
    if (!plate('street:gold', -140, -140, 2220, 1360, () => streetBody('gold'))) streetBody('gold');
    streetLights(t, 'gold');
    // 春天：给树补一层明显的花冠（库里的 treeBody 只给了几团很淡的 blob，在金色底上读成枯枝）
    for (let i = 0; i < 16; i++) {
      const a = hash(i * 4.7 + 2) * TAU, r = 60 + hash(i * 2.3 + 1) * 118;
      const x = 585 + Math.cos(a) * r * 1.3, y = 516 + Math.sin(a) * r * .7;
      const rr = 15 + hash(i * 6.1) * 20;
      paint(ellPts(x, y, rr * 1.2, rr, 10, 0, hash(i) * 3),
        { wash: i % 3 ? XC.blossom : XC.leaf, fill: i % 3 ? XC.blossomDk : XC.leafDk, fillOp: 80, tex: .3, ink: null });
    }
    bench(t, 'gold');
    // 长椅上的粉伞（她的）
    umbrellaClosed(t, 1408, 706, 136, Math.PI + .13, XC.pink);
    // 长椅与他的影子（太阳在右边，影子往左）
    paint([[880, 980], [1440, 980], [1230, 1066], [700, 1072]], { wash: '#9E6E48', washOp: 45, tex: .6, ink: null });
    goldDust(t, 26);
    // 花瓣
    for (let i = 0; i < 14; i++) {
      const x = 120 + hash(i * 4.7) * (W - 200) + Math.sin(t * .5 + i) * 26;
      const y = 240 + hash(i * 8.3) * 760 + Math.sin(t * .7 + i * 2) * 18;
      const r = 3 + hash(i * 2.1) * 4;
      paint(ellPts(x, y, r * 1.6, r, 8, 0, hash(i) * 3), { wash: i % 3 ? '#F7CFC4' : '#FBE6D8', fillOp: 150, tex: .2, ink: null });
    }

    // ---------- 她（坐在长椅上）----------
    const herX = 1320, herY = ST.seatY + 2 * 30;
    const notice = clamp(seg(t, 38.6, 39.4));
    const toSea = 1 - notice;
    her(herX, herY, 30, t, {
      light: 'gold', emo: 'happy', sit: true, dress: '#FFC3D0',
      pose: { noLegs: true, view: 'q', flip: true, dy: .03 * Math.sin(t * 1.5) },
      face: {
        lookX: lerp(.85, -.45, notice), lookY: lerp(.05, -.02, notice),
        mouth: 'smile', blush: .25 + .25 * notice,
        eyes: notice > .6 ? 'happy' : 'normal',
      },
    });
    hangLegs(herX, herY - 2.1 * 30, 30, t, { swing: .26, col: '#E6BEB2', dk: '#C99A90' });

    // ---------- 他 ----------
    const himX = walking ? hx : (t < 40.4 ? 760 : 1000);
    let pose;
    if (walking) pose = Object.assign({}, hx < 760 ? st : st2, { view: 'side', flip: false, aL: -.40 });
    else pose = { view: 'side', flip: false, aL: -.38, dy: .05 + .04 * Math.sin(t * 1.4) };
    const near = clamp(seg(t, 44.4, 45.6));
    const offer = clamp(seg(t, 46.6, 47.5));
    const takeK = clamp(seg(t, 48.4, 49.3));
    if (takeK > 0) pose.aL = lerp(pose.aL, .95, takeK);
    him(himX, 980, 34, t, {
      light: 'gold',
      emo: t < 40.2 ? 'happy' : 'love',
      pose,
      face: {
        lookY: lerp(0, -.12, near), lookX: lerp(.1, .35, clamp(seg(t, 39.6, 41.0))),
        mouth: 'smile', blush: .2 + .3 * near, eyes: near > .5 ? 'shine' : 'normal',
      },
    });
    // 他的长影子
    paint([[himX - 150, 976], [himX + 150, 976], [himX + 40, 1060], [himX - 260, 1058]], { wash: '#9E6E48', washOp: 40, tex: .6, ink: null });

    // ---------- 递耳机 ----------
    if (offer > 0) {
      // 她的手：从膝上抬起来
      const hxx = herX - 3.4 * 30 - 20 * offer, hyy = herY - 4.2 * 30 + 60 * (1 - offer) - 12 * takeK;
      paint(ellPts(hxx, hyy, 13, 15, 12), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 60, tex: .3, ink: PAL.ink, sw: 1.1 });
      // 耳机线：从她耳朵垂到手上
      const earX = herX - 1.6 * 30, earY = herY - 6.2 * 30;
      pen([[earX, earY + 8], [earX - 26, earY + 54], [hxx - 4, hyy - 26], [hxx, hyy - 4]], 1.5, '#EFE4D0', 'inkfine', .5);
      // 耳塞
      paint(ellPts(hxx, hyy - 8, 7, 9, 10), { wash: '#3A3440', fill: '#5A5460', fillOp: 180, tex: .2, ink: PAL.ink, sw: .9 });
      paint(ellPts(hxx - 2, hyy - 11, 3, 3.6, 8), { wash: '#C6C0CC', tex: .2, ink: null });
    }

    camEnd();
  }]]);
})();
