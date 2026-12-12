// S11  2:41.64–2:54.01  雨停之前（间奏）
// 没有歌词。他坐回长椅上，仰头，闭眼，让雨打在脸上；雨一点点变稀，
// 最后完全停住；睁眼时天上有一线极淡的青 —— 天快亮了。
// 灯罩边缘最后掉下一滴水，落进脚边的水洼：这是雨停的句号。
(() => {
  const T0 = 161.64;
  const BX = 1160;

  function kf1(t, pts) {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (t < pts[i][0]) {
        return lerp(pts[i - 1][1], pts[i][1], ease((t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])));
      }
    }
    return pts[pts.length - 1][1];
  }

  shots([[T0, (t, lt, dur) => {
    // 0–3.4 全景 | 3.4–6.6 推近仰头 | 6.6–9.4 雨稀、闭眼 | 9.4 睁眼 | 10.4 灯罩最后一滴
    const cx = kf1(lt, [[0, 1150], [3.4, 1156], [6.6, 1170], [9.4, 1172], [12.4, 1158]]);
    const cy = kf1(lt, [[0, 700], [3.4, 686], [6.6, 666], [9.4, 664], [12.4, 684]]);
    const z  = kf1(lt, [[0, 1.46], [3.4, 1.56], [6.6, 1.76], [9.4, 1.78], [12.4, 1.54]]);
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night', { lampOn: true });
    bench(t, 'night');
    puddle(t, 1420, 1012, 280, 'night');

    // 天边一线青：用 band + glow，不用大面积 fill
    const dawnK = clamp(seg(lt, 6.8, 12.0));
    if (dawnK > 0) {
      band(-200, 366, W + 400, 76, '#9DBDD0', 8 + 26 * dawnK, .6);
      band(-200, 348, W + 400, 40, '#C8D8DA', 4 + 18 * dawnK, .6);
      glow(1560, 452, 300, '#9CC0CE', .05 + .16 * dawnK);
    }

    // ---------- 雨：前 1/3 是密的，然后一段段变稀，10.4 之前完全停 ----------
    const rainN = Math.round(kf1(lt, [[0, 28], [3.4, 26], [6.6, 16], [8.6, 7], [10.2, 0], [12.4, 0]]));
    if (rainN > 0) rain(t, { n: rainN, near: 10, sw: 1.05, len: 64, speed: 1060, wind: -.1, seed: 55 });
    rainSplash(t, 'night');
    // 雨停之后，屋檐还在滴水（和 c14 那一滴同一个屋檐）
    if (lt > 10.2) {
      for (let i = 0; i < 2; i++) {
        const ph = frac(t * .42 + i * .5);
        if (ph < .55) speck(806 + i * 8, 636 + ph * ph * 380, 2.6, '#DCEBF6', .25);
      }
    }

    // ---------- 他 ----------
    const leanBack = clamp(seg(lt, 3.2, 4.6)) * (1 - clamp(seg(lt, 9.2, 10.0)));
    const open = clamp(seg(lt, 9.3, 10.0));
    him(BX + 20, 938, 30, t, {
      light: 'night', emo: 'sad',
      pose: {
        view: 'q', flip: true, noLegs: true,
        dy: .06 * leanBack, rot: -.035 * leanBack,
        aL: -.85, aR: -.75 + .06 * Math.sin(t * 1.1),
      },
      face: {
        lookY: lerp(.12, -.52, leanBack) + .22 * (1 - open), lookX: .04,
        mouth: open > .5 ? 'flat' : 'frown',
        eyes: leanBack > .5 && open < .5 ? 'closed' : 'sad',
        lid: .2, gloom: .32 * (1 - dawnK),
      },
    });
    hangLegs(BX + 20, 938 - 2.1 * 30, 30, t, { col: '#2A3446', dk: '#1E2838', swing: .05 });

    // 他脸上被雨打出的水点（用 dot，便宜）
    if (rainN > 4) {
      for (let i = 0; i < 5; i++) {
        const ph = (t * .6 + hash(i * 4.4)) % 1;
        if (ph > .8) continue;
        speck(BX + 20 - 58 + hash(i * 7.2) * 116, 938 - 6.6 * 30 + ph * 56, 2.4, '#DFEEF8', .35);
      }
    }

    // ---------- 最后一滴：灯罩边缘落进脚边的水洼 ----------
    const dropK = clamp(seg(lt, 10.4, 11.55));
    if (dropK > 0 && dropK < 1) {
      const dy = 314 + dropK * dropK * 690;
      pen([[1420, dy - 18], [1420, dy - 4]], 1.3, '#DCEBF6', 'inkfine', .3);
      paint(ellPts(1420, dy, 4.6, 6.6, 10, .4),
            { wash: '#E6F2FB', washOp: 225, fill: '#FFFFFF', fillOp: 90, tex: .12, ink: '#9AB0BE', sw: .7, br: 'inkfine' });
    }
    if (dropK >= 1) {
      const ringK = clamp((lt - 11.55) / .8);
      paint(ellPts(1420, 1012, 18 + ringK * 66, 4.5 + ringK * 15, 14),
            { wash: '#AEC6D8', washOp: 44 * (1 - ringK), tex: .2, ink: null });
      glow(1420, 1010, 60, '#CFE2EC', .10 * (1 - ringK));
    }
    camEnd();
  }]]);
})();
