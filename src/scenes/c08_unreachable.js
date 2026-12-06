// S8  1:46.20–2:07.74  触不到的她（副歌 2 · 21.54s / 517f）
// 歌词：再次副歌。这一遍是「想再要一次，却已经没有了」。
// 一个事件：他走进记忆里的金街，她站在长椅边对他挥手；两只手快碰到时，她的手碎成金屑。
// reads：① 金街，他在远处走近，她在长椅边挥手 ② 两个人越走越近 ③ 特写：两只手靠近
//        ④ 指尖刚要碰上，她的手碎成金屑飞走 ⑤ 他一个人坐在长椅上，耳机线垂到空着的那半边
// 这一镜是整部片子最重的一下：碎成金屑给足 3 秒，之后空长椅再给 8 秒。
(() => {
  const T0 = 106.20;
  const HERX = 1330, HIMX = 1105, BENCHX = 1160;
  const CUT1 = 6.9;    // 切到手（落在拍点上：t=113.1）
  const CUT2 = 13.0;   // 切到空长椅（t=119.2）

  shots([[T0, (t, lt, dur) => {
    // ---------- 相机 ----------
    let cx, cy, z;
    if (lt < CUT1) {                       // A/B：一个镜头，从中景推近
      const k = ease(seg(lt, 0, CUT1));
      cx = lerp(1120, 1240, k); cy = 694; z = lerp(1.15, 1.50, k);
    } else if (lt < CUT2) {                // C：两只手的特写
      cx = 1222; cy = 796; z = 2.0;
    } else {                               // D：空长椅，慢慢地再退一点
      const k = ease(seg(lt, CUT2, dur));
      cx = lerp(1215, 1240, k); cy = lerp(720, 730, k); z = lerp(1.32, 1.22, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:gold', -140, -140, 2220, 1360, () => streetBody('gold'))) streetBody('gold');
    streetLights(t, 'gold');
    bench(t, 'gold');
    const fade = clamp(seg(lt, 14.0, 20.0));   // 金慢慢褪成回忆里的雨
    goldDust(t, Math.round(30 * (1 - .7 * fade)));
    for (let i = 0; i < 16; i++) {
      const x = 260 + hash(i * 4.3) * 1500 + Math.sin(t * .5 + i) * 26;
      const y = 240 + ((t * 60 + hash(i * 7.7) * 820) % 780);
      paint(ellPts(x, y, 7, 4, 8, .6 + Math.sin(t + i) * .3), { wash: i % 3 ? '#F1AEB4' : '#F7D6C6', fillOp: 160, tex: .3, ink: null });
    }

    // ---------- A/B：他走近，她在长椅边挥手 ----------
    if (lt < CUT1) {
      const wx = lt < 3.4 ? lerp(300, 780, ease(seg(lt, 0, 3.4))) : lerp(780, HIMX, ease(seg(lt, 3.4, CUT1)));
      const step = Math.abs(wx - 300) / (4 * 28);
      him(wx, 980, 28, t, {
        light: 'gold', emo: lt < 3.4 ? 'hopeful' : 'love',
        pose: {
          view: 'q', flip: false,
          walk: lt < CUT1 - .3 ? step : null,
          dy: lt < CUT1 - .3 ? -Math.abs(Math.sin(step * Math.PI)) * .4 : 0,
        },
        face: { emote: null, lookX: .5, mouth: lt < 3.4 ? 'smile' : 'grin', eyes: 'happy', blush: .2 },
      });
      her(HERX, 980, 28, t, {
        light: 'gold', emo: 'happy',
        pose: { view: 'q', flip: true, rot: .012 * Math.sin(t * .9) },
        face: { emote: null, lookX: -.3, lookY: .1, mouth: 'smile', eyes: 'shine', blush: .3, squint: .1 },
      });
      // 她挥手：手臂从身侧抬到头顶左右晃
      const wave = clamp(seg(lt, 3.6, 4.4)) * (1 - clamp(seg(lt, 6.3, 6.9)));
      if (wave > .02) {
        const sw = 26 * Math.sin(t * 5.2) * wave;
        const u = 28;
        paint(ribbon([[HERX - 4.4 * u, 980 - 4.4 * u], [HERX - 5.8 * u, 980 - 6.6 * u], [HERX - 6.2 * u + sw, 980 - 8.2 * u]], 15, 11),
              { wash: XC.her, tex: .3, ink: PAL.ink, sw: 1.3 });
        paint(ellPts(HERX - 6.2 * u + sw, 980 - 8.2 * u, 16, 15, 12),
              { wash: '#F6CBA8', fill: '#CE9078', fillOp: 60, tex: .3, ink: PAL.ink, sw: 1.3 });
      }
    }

    // ---------- C：两只手 ----------
    if (lt >= CUT1 && lt < CUT2) {
      const u = 56;
      const reach = ease(clamp(seg(lt, CUT1 + .3, 9.4)));
      const brk = clamp(seg(lt, 9.4, 12.6));        // 碎掉，慢慢碎
      const hx = 1072 + 78 * reach;                 // 他的手从左边来，停在 1150
      const hxx = 1420 - 178 * reach;               // 她的手从右边来，停在 1242（指尖差一点）
      // 他的手（最后会往回缩一点）
      const back = clamp(seg(lt, 11.4, 12.9));
      const hxp = hx - 46 * back;
      paint(ribbon([[hxp - 320, 858], [hxp - 140, 816], [hxp, 802]], 54, 42), { wash: XC.him, tex: .3, ink: PAL.ink, sw: 1.6 });
      paint(ellPts(hxp, 802, 46, 39, 16), { wash: '#E8B79A', fill: '#C08E74', fillOp: 60, tex: .35, ink: PAL.ink, sw: 1.6 });
      // 她的手：被金屑一点一点吃掉
      if (brk < .97) {
        const a = 1 - brk * .95;
        paint(ribbon([[hxx + 320, 858], [hxx + 140, 816], [hxx, 802]], 52, 40),
              { wash: XC.her, washOp: 255 * a, tex: .3, ink: PAL.ink, sw: 1.6 * a });
        paint(ellPts(hxx, 802, 42, 36, 16),
              { wash: '#F6CBA8', washOp: 255 * a, fill: '#CE9078', fillOp: 60 * a, tex: .35, ink: PAL.ink, sw: 1.6 * a });
      }
      // 指尖之间那一点光
      if (reach > .75 && brk < .55) glow(lerp(hxp, hxx, .5), 802, 100 * (1 - brk), XC.sunHot, .34);
      // 碎成金屑：先把她的手吃掉，再飞起来
      if (brk > 0) {
        for (let i = 0; i < 64; i++) {
          const ph = clamp((brk - hash(i * 1.7) * .55) / .45);
          if (ph <= 0) continue;
          const bx = hxx + (hash(i * 3.1) - .5) * (150 + 180 * ph);
          const by = 802 + (hash(i * 5.7) - .5) * (120 + 120 * ph) - ph * (60 + hash(i) * 150);
          const r = 5 + hash(i * 2.9) * 13;
          paint(ellPts(bx, by, r, r * .82, 8), {
            wash: i % 3 ? '#F7D6A0' : '#EFC1B4', fillOp: 150 * (1 - .45 * ph), tex: .45, ink: null,
          });
        }
        // 手的位置上那一团亮
        paint(ellPts(hxx, 802, 70 + 60 * brk, 58 + 50 * brk, 14),
              { wash: '#FFE3B0', washOp: 150 * brk * (1 - brk), tex: .6, ink: null });
        // 飞走的细屑
        for (let i = 0; i < 34; i++) {
          const ph = clamp((lt - 9.8 - hash(i) * 1.6) / 2.4);
          if (ph <= 0) continue;
          const sx = hxx + (hash(i * 6.3) - .5) * 190 + Math.sin(ph * 4 + i) * 24;
          const sy = 802 + (hash(i * 9.7) - .5) * 130 - ph * (140 + hash(i) * 260);
          paint(ellPts(sx, sy, 4 + hash(i) * 6, 2.5 + hash(i) * 4, 7, ph * 2),
                { wash: i % 2 ? '#F7D6A0' : '#F3C0B6', fillOp: 200 * (1 - ph * .55), tex: .3, ink: null });
        }
      }
    }

    // ---------- D：他一个人坐在长椅上 ----------
    if (lt >= CUT2) {
      const u = 28, hy = 938;
      const br = Math.sin(t * TAU * .34);
      him(1210, hy, u, t, {
        light: 'gold', emo: 'sad',
        pose: {
          view: 'q', flip: false, noLegs: true, dy: -.02 + .02 * br,
          aL: -1.18 + .05 * br, aR: -1.12 + .04 * br,
          rot: -.015 + .012 * Math.sin(t * TAU * .2),
        },
        face: { emote: null, lookX: .34, lookY: .42, mouth: 'frown', eyes: 'sad', gloom: .3 + .3 * fade, squint: .12 },
      });
      hangLegs(1210, hy - 2.1 * u, u, t, { col: '#2A3446', dk: '#1E2838', swing: .05 });
      // 耳机线：从耳朵垂下来，落到空着的那半边木板上
      pen([[1210 + 1.3 * u, hy - 6.9 * u], [1210 + 2.4 * u, hy - 5.4 * u], [1286, 902], [1338, 920], [1352, 904]], 1.5, '#EFE4D0', 'inkfine', .55);
      paint(ellPts(1354, 908, 9, 7, 8), { wash: '#3A3440', fill: '#5A5460', fillOp: 180, ink: PAL.ink, sw: .9 });
      // 空着的那半边：雨水积在木板上的反光（和 c06 里她坐过的那块是同一块）
      paint(ellPts(1322, 879, 62, 8, 16), { wash: '#C9B48C', washOp: 40 + 30 * fade, tex: .6, ink: null });
    }
    camEnd();

    // ---------- 回忆里的雨：金慢慢退，雨落下来 ----------
    if (fade > .02) {
      rain(t, { n: Math.round(38 * fade), sw: 1.15, len: 46, speed: 980, wind: -.18, seed: 41, col: '#8A93AC' });
      if (fade > .5) rain(t, { n: Math.round(8 * (fade - .5) * 2), near: true, sw: 1.9, len: 90, speed: 1420, wind: -.2, seed: 7 });
      paint(rectPts(-140, -140, W + 280, H + 280), { fill: '#3B4A6B', fillOp: 74 * fade, bleed: .98, tex: .6, ink: null });
    }
  }]]);
})();
