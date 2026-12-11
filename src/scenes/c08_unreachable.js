// S8  1:46.20–2:07.74  触不到的她（副歌 2 · 21.54s / 517f）
// 歌词：再次副歌。这一遍是「想再要一次，却已经没有了」。
// 一个事件：他走进记忆里的金街，她站在长椅边对他挥手；两只手快碰到时，她的手碎成金屑。
// reads：① 金街，他在远处走近，她在长椅边挥手 ② 两个人越走越近 ③ 特写：两只手靠近
//        ④ 指尖刚要碰上，她的手碎成金屑飞走 ⑤ 他一个人坐在长椅上，耳机线垂到空着的那半边
// 这一镜是整部片子最重的一下：碎成金屑给足 3 秒，之后空长椅再给 8 秒。
(() => {
  const T0 = 106.20;
  const HERX = 1570, HIMX = 1100, BENCHX = 1160;
  const CUT1 = 6.9;    // 切到手（落在拍点上：t=113.1）
  const CUT2 = 13.0;   // 切到空长椅（t=119.2）

  shots([[T0, (t, lt, dur) => {
    // ---------- 相机 ----------
    let cx, cy, z;
    if (lt < CUT1) {                       // A/B：一个镜头，从中景推近
      const k = ease(seg(lt, 0, CUT1));
      cx = lerp(1120, 1300, k); cy = 700; z = lerp(1.12, 1.35, k);
    } else if (lt < CUT2) {                // C：两个人都在画面里，手在中间碰
      const k = ease(seg(lt, CUT1, CUT2));
      cx = lerp(1335, 1385, k); cy = lerp(745, 762, k); z = lerp(1.26, 1.40, k);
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
      const waveK = clamp(seg(lt, 3.4, 4.2)) * (1 - clamp(seg(lt, 6.4, 7.0)));
      her(HERX, 980, 28, t, {
        light: 'gold', emo: 'happy',
        pose: {
          view: 'q', flip: true, rot: .012 * Math.sin(t * .9),
          // 挥手 = 手臂抬起来左右晃（不再另画一条假胳膊，否则她有三只手）
          aL: lerp(-.75, .98 + .14 * Math.sin(t * 6.4), waveK),
          aR: -.75 + .04 * Math.sin(t * TAU * .5),
        },
        face: { emote: null, lookX: -.3, lookY: .1, mouth: 'smile', eyes: 'shine', blush: .3, squint: .1 },
      });
    }

    // ---------- C：两个人都在画面里，两只手在中间靠近 ----------
    if (lt >= CUT1 && lt < CUT2) {
      const u = 32;
      const reach = ease(clamp(seg(lt, CUT1 + .5, 9.6)));
      const brk = clamp(seg(lt, 9.4, 12.6));        // 碎掉，慢慢碎
      const back = clamp(seg(lt, 11.6, 12.9));
      // 他的手：从身侧抬起来，平伸向中间（0 是平伸，- 是放下）
      him(HIMX, 980, u, t, {
        light: 'gold', emo: 'love',
        pose: {
          view: 'q', flip: false,
          aR: lerp(-1.15, -.04, reach) + .05 * Math.sin(t * TAU * .6) - .30 * back,
          aL: -.78 + .03 * Math.sin(t * TAU * .5),
          dy: -.04 * reach + .06 * back, rot: .02 * reach,
        },
        face: {
          emote: null, lookX: .3, lookY: -.05, mouth: 'smile', eyes: 'shine',
          blush: .25, squint: .12, gloom: .4 * back,
        },
      });
      her(HERX, 980, u, t, {
        light: 'gold', emo: 'love',
        pose: {
          view: 'q', flip: true,
          aR: lerp(-1.10, 0, reach),          // 她的右手（朝他那边）
          aL: -.72 + .04 * Math.sin(t * TAU * .42),
        },
        face: { emote: null, lookX: -.35, lookY: -.05, mouth: 'smile', eyes: 'shine', blush: .32, squint: .1 },
      });

      // 指尖之间那一点光
      if (reach > .72 && brk < .5) glow(1335, 836, 120 * (1 - brk * 2), XC.sunHot, .30);
      // 碎成金屑：她的手先被吃掉（她的手在 1340,836，他的手停在 1330,836）
      if (brk > .02) {
        const fx = 1340, fy = 836;
        for (let i = 0; i < 40; i++) {
          const ph = clamp((brk - hash(i * 1.7) * .5) / .5);
          if (ph <= 0) continue;
          const bx = fx + (hash(i * 3.1) - .5) * (70 + 120 * ph);
          const by = fy + (hash(i * 5.7) - .5) * (60 + 90 * ph) - ph * (40 + hash(i) * 170);
          const r = 4 + hash(i * 2.9) * 11;
          paint(ellPts(bx, by, r, r * .82, 8), {
            wash: i % 3 ? '#F7D6A0' : '#EFC1B4', fillOp: 150 * (1 - .45 * ph), tex: .45, ink: null,
          });
        }
        paint(ellPts(fx, fy, 34 + 34 * brk, 28 + 28 * brk, 12),
              { wash: '#FFE3B0', washOp: 150 * brk * (1 - brk), tex: .6, ink: null });
        for (let i = 0; i < 20; i++) {
          const ph = clamp((lt - 9.8 - hash(i) * 1.6) / 2.6);
          if (ph <= 0) continue;
          const sx = fx + (hash(i * 6.3) - .5) * 120 + Math.sin(ph * 4 + i) * 22;
          const sy = fy + (hash(i * 9.7) - .5) * 90 - ph * (140 + hash(i) * 240);
          paint(ellPts(sx, sy, 3.5 + hash(i) * 5, 2.2 + hash(i) * 3.5, 7, ph * 2),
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
