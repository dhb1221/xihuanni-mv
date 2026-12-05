// S7  1:26.23–1:46.20  争吵 / 她递伞
// 歌词：满带理想的我曾经多冲动 / 屡怨与她相爱难有自由 / 愿你此刻可会知 / 是我衷心的说声
// reads：金色街道上他们并肩走 → 到她家门口，他甩开她的手 → 她递伞，他不接 → 他走进雨里 →
//        回头，她还站在门口 → 她慢慢撑开伞，抱着它哭。金色一路褪成冷蓝。
(() => {
  const T0 = 86.23;
  const DOOR = 180;

  shots([[T0, (t, lt, dur) => {
    const coldK = clamp((lt - 9.5) / 8.5);   // 金色褪去
    const rainK = clamp((lt - 8.0) / 2.0);   // 开始下雨

    let cx = 620, cy = 700, z = 1.3;
    if (lt < 3.4) { cx = 640; cy = 700; z = 1.3; }
    else if (lt < 9.8) {
      const k = ease((lt - 3.4) / 6.4);
      cx = lerp(640, 352, k); cy = 692; z = lerp(1.3, 1.58, k);
    } else if (lt < 13.5) {
      const k = ease((lt - 9.8) / 3.7);
      cx = lerp(352, 520, k); cy = 700; z = 1.42;
    } else if (lt < 17.0) {
      const k = ease((lt - 13.5) / 3.5);
      cx = lerp(560, 660, k); cy = 710; z = lerp(1.34, 1.12, k);
    } else {
      const k = ease((lt - 17.0) / Math.max(.01, dur - 17.0));
      cx = lerp(300, 236, k); cy = lerp(690, 700, k); z = lerp(1.72, 2.0, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    // 前 9 秒还是金色的回忆，之后用冷色压下去
    if (!plate('street:gold', -140, -140, 2220, 1360, () => streetBody('gold'))) streetBody('gold');
    streetLights(t, 'gold');
    goldDust(t, 26 * (1 - coldK * .8));
    doorDetail(t, 'gold', { open: false });

    // ---------- A：并肩走 ----------
    if (lt < 3.5) {
      const herX = lerp(430, 250, ease(lt / 3.4));
      const himX = herX + 118;
      her(herX, 980, 32, t, {
        light: 'gold', emo: 'happy',
        pose: { view: 'q', flip: true, walk: bpOf(t) * .9 },
        face: { lookX: .2, mouth: 'grin', eyes: 'happy', blush: .35 },
      });
      him(himX, 980, 32, t, {
        light: 'gold', emo: 'happy',
        pose: { view: 'q', flip: true, walk: bpOf(t) * .9 },
        face: { lookX: -.2, mouth: 'smile', eyes: 'happy', blush: .25 },
      });
      // 她手里的伞（还没撑开）
      umbrellaClosed(t, herX - 46, 866, 118, Math.PI + .12, '#D98D9C');
    }

    // ---------- B：门口 ----------
    if (lt >= 3.5 && lt < 9.8) {
      const gest = clamp(seg(lt, 4.0, 4.5)) * (1 - clamp(seg(lt, 6.2, 6.8)));
      const back = clamp(seg(lt, 5.6, 6.1));
      const offer = clamp(seg(lt, 6.9, 7.5)) * (1 - clamp(seg(lt, 8.6, 9.1)));
      const push = clamp(seg(lt, 8.0, 8.4));
      her(250, 980, 42, t, {
        light: 'gold', emo: offer > .3 ? 'nervous' : 'sad',
        pose: { view: 'q', flip: true, dy: -.06 * back, rot: .02 * back, aL: 1.0 + .5 * offer },
        face: {
          lookX: offer > .3 ? .3 : .2, lookY: .25 + .2 * back,
          mouth: offer > .3 ? 'wobble' : 'frown', eyes: offer > .3 ? 'teary' : 'sad', squint: .2,
        },
      });
      him(360 + 30 * back, 980, 44, t, {
        light: 'gold', emo: 'angry',
        pose: { view: 'q', flip: true, rot: -.03 * gest, aR: 1.15 + .85 * gest },
        face: {
          lookX: -.6 + .4 * gest, lookY: -.1 * gest, mouth: gest > .4 ? 'open' : 'flat',
          eyes: 'narrow', lid: .15 * gest,
        },
      });
      // 她递出去的伞
      if (offer > .02) {
        const ux = 250 - 3 * 42, uy = 980 - 3.2 * 42;
        const ox = lerp(ux, 318, offer), oy = lerp(uy + 60, 800, offer);
        umbrellaClosed(t, ox, oy, 120, Math.PI + .55 * offer, '#D98D9C');
      }
      // 他甩手时的一点动作线
      if (gest > .2 && gest < .95) {
        for (let i = 0; i < 3; i++) {
          const a = -.9 - i * .16;
          pen([[360 + Math.cos(a) * 150, 760 + Math.sin(a) * 150], [360 + Math.cos(a) * 208, 760 + Math.sin(a) * 208]], 2, XC.gold2, 'inkfine', .3);
        }
      }
    }

    // ---------- C：他走进雨里 ----------
    if (lt >= 9.8) {
      const walkX = lt < 13.5 ? lerp(360, 720, ease((lt - 9.8) / 3.7)) : 720;
      const lookBack = clamp(seg(lt, 13.8, 14.6));
      him(walkX, 980, 34, t, {
        light: coldK > .5 ? 'night' : 'gold', emo: lookBack > .5 ? 'sad' : 'angry',
        pose: {
          view: 'q', flip: lt < 13.5 ? true : false,
          walk: lt < 13.5 ? bpOf(t) * .95 : 0,
          rot: -.02 * lookBack,
        },
        face: {
          lookX: lookBack > .5 ? -.4 : .2, lookY: lookBack > .5 ? .1 : .3,
          mouth: lookBack > .5 ? 'frown' : 'flat',
          eyes: lookBack > .5 ? 'sad' : 'narrow', lid: .25,
        },
      });
      // 她留在门口
      const hug = clamp(seg(lt, 17.2, 18.4));
      const openK = clamp(seg(lt, 17.6, 18.6));
      her(240, 980, 34, t, {
        light: coldK > .5 ? 'night' : 'gold', emo: 'cry',
        pose: { view: 'q', flip: true, dy: .04 * hug, rot: .03 * hug },
        face: { lookX: -.2, lookY: .15, mouth: 'wail', eyes: 'cry', squint: .4, gloom: .5 },
      });
      // 伞：支在脚边，最后慢慢撑开
      if (openK < .15) umbrellaClosed(t, 240 - 54, 940, 116, Math.PI + .1, '#D98D9C');
      else {
        const s = lerp(.1, 1, ease(openK));
        umbrellaOpen(t, 240 - 30, 700, 150 * s, -.12 + .06 * Math.sin(t * .8), '#D98D9C', { drip: true });
        // 撑伞的手
        paint(ellPts(240 - 40, 700 + 10, 12, 11, 10), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 60, tex: .3, ink: PAL.ink, sw: 1 });
      }
    }

    // ---------- 雨 + 冷色罩 ----------
    if (rainK > 0) {
      rain(t, { n: Math.round(46 * rainK), near: 16, sw: 1.2, len: 64, speed: 1080, wind: -.12, seed: 21 });
      pop();
    }
    if (coldK > 0) {
      paint(rectPts(-140, -140, W + 280, H + 280), {
        fill: '#33456E', fillOp: 96 * coldK, bleed: .98, tex: .55, ink: null,
      });
      paint(rectPts(-140, -140, W + 280, H + 280), {
        wash: '#2B3A5C', washOp: 60 * coldK * coldK, tex: .8, ink: null,
      });
      // 冷光从上方压下来
      paint(rectPts(-140, -140, W + 280, 620), {
        fill: '#4D6795', fillOp: 46 * coldK, bleed: .95, tex: .6, ink: null,
      });
    }
    camEnd();
  }]]);
})();
