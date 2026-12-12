// S8  1:46.20–2:07.74  触不到的她（副歌 2 · 21.54s / 517f）
// 歌词：再次副歌。这一遍是「想再要一次，却已经没有了」。
// 一个事件：他走进记忆里的金街，她站在长椅边对他挥手；他伸手过去，中间还差一掌——
//           她先化成金屑往天上走，然后他那只手也没了。
// reads：① 金街，他在远处走近，她在长椅边挥手 ② 她在他前方偏右，中间留着空档
//        ③ 他伸手，够不到 ④ 她先碎成金屑往上升 ⑤ 他一个人坐在长椅上，耳机线垂到空着的那半边
// 这一镜是整部片子最重的一下：碎成金屑给足 2.8 秒，之后空长椅再给 8 秒。
(() => {
  const T0 = 106.20;
  const HERX = 1570, HIMX = 1100, U32 = 32;
  const CUT1 = 6.9;    // 切到两个人（拍点：t=113.1）
  const CUT2 = 13.0;   // 切到空长椅（t=119.2）

  shots([[T0, (t, lt, dur) => {
    // ---------- 相机 ----------
    let cx, cy, z;
    if (lt < CUT1) {
      const k = ease(seg(lt, 0, CUT1));
      cx = lerp(1120, 1300, k); cy = 700; z = lerp(1.12, 1.35, k);
    } else if (lt < CUT2) {
      const k = ease(seg(lt, CUT1, CUT2));
      cx = lerp(1318, 1328, k); cy = lerp(742, 748, k); z = lerp(1.34, 1.40, k);
    } else {
      const k = ease(seg(lt, CUT2, dur));
      cx = lerp(1215, 1240, k); cy = lerp(720, 730, k); z = lerp(1.32, 1.22, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:gold', -140, -140, 2220, 1360, () => streetBody('gold'))) streetBody('gold');
    streetLights(t, 'gold');
    bench(t, 'gold');
    const fade = clamp(seg(lt, 14.0, 20.0));
    goldDust(t, Math.round(20 * (1 - .7 * fade)));
    for (let i = 0; i < 12; i++) {
      const x = 260 + hash(i * 4.3) * 1500 + Math.sin(t * .5 + i) * 26;
      const y = 240 + ((t * 60 + hash(i * 7.7) * 820) % 780);
      speck(x, y, 4.4, i % 3 ? '#F1AEB4' : '#F7D6C6', .7 + Math.sin(t + i) * .3);
    }

    // ---------- A/B：他走近，她站在长椅边挥手 ----------
    if (lt < CUT1) {
      const wx = lt < 3.4 ? lerp(300, 780, ease(seg(lt, 0, 3.4))) : lerp(780, HIMX, ease(seg(lt, 3.4, CUT1)));
      const step = Math.abs(wx - 300) / (4 * 28);
      him(wx, 980, 28, t, {
        light: 'gold', emo: lt < 3.4 ? 'hopeful' : 'love',
        pose: {
          view: 'q', flip: false,
          walk: lt < CUT1 - .3 ? step : null,
          dy: lt < CUT1 - .3 ? -Math.abs(Math.sin(step * Math.PI)) * .4 : 0,
          aL: lt < CUT1 - .3 ? -.55 + .3 * Math.sin(step * TAU) : -.6,
          aR: lt < CUT1 - .3 ? -.45 - .3 * Math.sin(step * TAU) : -.45,
        },
        face: { emote: null, lookX: .5, mouth: lt < 3.4 ? 'smile' : 'grin', eyes: 'happy', blush: .2 },
      });
      const waveK = clamp(seg(lt, 3.4, 4.2)) * (1 - clamp(seg(lt, 6.4, 7.0)));
      her(HERX, 980, 28, t, {
        light: 'gold', emo: 'happy',
        pose: {
          view: 'q', flip: true, rot: .012 * Math.sin(t * .9),
          // 挥手 = 靠近他的那条胳膊抬起来（flip 之后 aR 在朝他的那一侧）
          aR: lerp(-.75, .96 + .15 * Math.sin(t * 6.4), waveK),
          aL: -.75 + .04 * Math.sin(t * TAU * .5),
        },
        face: { emote: null, lookX: -.3, lookY: .1, mouth: 'smile', eyes: 'shine', blush: .3, squint: .1 },
      });
    }

    // ---------- C：他伸手，够不到；她先化成金屑，碎屑往上升 ----------
    if (lt >= CUT1 && lt < CUT2) {
      const u = U32;
      const reach = ease(clamp(seg(lt, CUT1 + .6, 9.9)));
      const brk = clamp(seg(lt, 9.7, 12.5));      // 她的手先没了
      const brkH = clamp(seg(lt, 11.2, 12.8));    // 他那只手后没

      him(HIMX, 980, u, t, {
        light: 'gold', emo: 'love',
        pose: {
          view: 'q', flip: false,
          aR: lerp(-1.12, -.06, reach) + .03 * Math.sin(t * TAU * .55),
          aL: -.70 + .03 * Math.sin(t * TAU * .45),
          dy: -.03 * reach, rot: .02 * reach,
        },
        face: {
          emote: null, lookX: .42, lookY: -.04, mouth: 'smile', eyes: 'shine',
          blush: .25, squint: .12, gloom: .35 * brk,
        },
      });
      her(HERX, 980, u, t, {
        light: 'gold', emo: 'love',
        pose: {
          view: 'q', flip: true,
          // 她朝他的那条胳膊也伸出来，但两个人的手之间始终留着一掌的空
          aR: lerp(-.95, -.10, reach),
          aL: -.72 + .04 * Math.sin(t * TAU * .42),
          dy: -.015 * reach,
        },
        face: { emote: null, lookX: -.35, lookY: -.06, mouth: 'smile', eyes: 'shine', blush: .32, squint: .1 },
      });

      // 中间那点光：两个人够不到的地方才最亮
      if (reach > .6 && (1 - brk) > .08) glow(1362, 826, 150 * reach * (1 - brk), XC.sunHot, .26);

      // 她被金色的尘吃掉：从下往上、从远处往近处
      if (brk > .03) {
        for (let i = 0; i < 8; i++) {
          const ph = clamp((brk - i * .085) * 1.7);
          if (ph <= 0) continue;
          const bx = HERX + (i - 3.5) * 52 + Math.sin(t * 2 + i) * 8;
          const by = 906 - (i % 3) * 74 - ph * 130;
          paint(ellPts(bx, by, 52 + 46 * ph, 62 + 38 * ph, 11), { wash: '#FFE3B0', washOp: 140 * ph, tex: .5, ink: null });
        }
      }
      // 金屑：只往上走，不横着飘
      for (let i = 0; i < 26; i++) {
        const ph = clamp((brk - hash(i * 2.3) * .5) / .5);
        if (ph <= 0) continue;
        const bx = HERX + (hash(i * 3.1) - .5) * 150 * (1 - ph * .55);
        const by = 880 + (hash(i * 5.7) - .5) * 210 - ph * (300 + hash(i) * 250);
        speck(bx, by, 3.4 + hash(i * 2.9) * 5.5, i % 3 ? '#F7D6A0' : '#EFC1B4', ph * 2 + i);
      }
      // 他那只手也慢慢没了
      if (brkH > .03) {
        const hx = HIMX + 5 * u + 66;
        for (let i = 0; i < 4; i++) {
          const ph = clamp((brkH - i * .18) * 1.6);
          if (ph <= 0) continue;
          paint(ellPts(hx + (i - 1.5) * 16, 838 - ph * 70, 40 + 30 * ph, 42 + 24 * ph, 10),
                { wash: '#FFE3B0', washOp: 130 * ph, tex: .5, ink: null });
        }
        for (let i = 0; i < 9; i++) {
          const ph = clamp((brkH - hash(i * 8.1) * .4) / .6);
          if (ph <= 0) continue;
          speck(hx + (hash(i * 4.7) - .5) * 90 * (1 - ph * .5), 838 - ph * (220 + hash(i) * 200),
              3 + hash(i * 1.9) * 4.5, '#F7D6A0', i * .8 + ph);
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
      speck(1354, 908, 7.5, '#5A5460');
      // 空着的那半边：雨水积在木板上的反光（和 c06 里她坐过的那块是同一块）
      paint(ellPts(1322, 879, 62, 8, 14), { wash: '#C9B48C', washOp: 40 + 30 * fade, tex: .6, ink: null });
    }
    camEnd();

    // ---------- 回忆里的雨：金慢慢退，雨落下来 ----------
    if (fade > .02) {
      rain(t, { n: Math.round(36 * fade), sw: 1.15, len: 46, speed: 980, wind: -.18, seed: 41, col: '#8A93AC' });
      if (fade > .5) rain(t, { n: Math.round(8 * (fade - .5) * 2), near: true, sw: 1.9, len: 90, speed: 1420, wind: -.2, seed: 7 });
      // 冷雨压过来：全屏用 wash，别用 fill（大面积 fill 会褪成纸白）
      paint(rectPts(-140, -140, W + 280, H + 280), { wash: '#3B4A6B', washOp: 74 * fade, tex: .6, ink: null });
    }
  }]]);
})();
