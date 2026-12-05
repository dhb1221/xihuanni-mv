// S11  2:41.64–2:54.01  雨停之前（间奏）
// 没有歌词。他坐回长椅上，仰头，闭眼，让雨打在脸上；雨一点点变稀；
// 睁眼时，路灯稳住了，天上有一线极淡的青 —— 天快亮了。
(() => {
  const T0 = 161.64;

  shots([[T0, (t, lt, dur) => {
    const benchX = 1160;
    // 0–3 坐着的全景 | 3–6 仰头 | 6–9 雨变稀 | 9–end 睁眼
    let cx = 1150, cy = 700, z = 1.5;
    if (lt < 3.0) { cx = 1150; cy = 700; z = 1.5; }
    else if (lt < 6.2) {
      const k = ease((lt - 3.0) / 3.2);
      cx = lerp(1150, 1172, k); cy = lerp(700, 664, k); z = lerp(1.5, 1.78, k);
    } else if (lt < 9.2) {
      cx = 1172; cy = 662; z = 1.8;
    } else {
      const k = ease((lt - 9.2) / Math.max(.01, dur - 9.2));
      cx = lerp(1172, 1150, k); cy = lerp(662, 688, k); z = lerp(1.8, 1.52, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night', { lampOn: true });
    bench(t, 'night');
    puddle(t, 1080, 1016, 280, 'night');

    // 天边一线青（只在最后 3 秒）
    const dawnK = clamp((lt - 8.4) / 4.0);
    if (dawnK > 0) {
      paint(rectPts(-200, 380, W + 400, 70), { fill: '#7FA6C0', fillOp: 30 * dawnK, bleed: .95, tex: .6, ink: null });
      paint(rectPts(-200, 350, W + 400, 40), { fill: '#C8D8DA', fillOp: 18 * dawnK, bleed: .95, tex: .6, ink: null });
    }

    // 雨：越来越稀，最后只剩几丝
    const rainN = Math.round(lerp(56, 9, clamp(lt / 10)));
    rain(t, { n: rainN, near: 14, sw: 1.1, len: 62, speed: 1080, wind: -.1, seed: 55 });
    rainSplash(t, 'night');

    // ---------- 他 ----------
    const sitUp = lt < 3.6;
    const leanBack = clamp(seg(lt, 3.2, 4.4)) * (1 - clamp(seg(lt, 9.0, 9.9)));
    const open = clamp(seg(lt, 9.2, 9.9));
    him(benchX + 20, 938, 30, t, {
      light: 'night', emo: 'sad',
      pose: {
        view: 'q', flip: true, noLegs: true,
        dy: .06 * leanBack, rot: -.03 * leanBack,
        aL: .35, aR: 1.05 + .1 * Math.sin(t * 1.2),
      },
      face: {
        lookY: lerp(.15, -.55, leanBack) + .25 * (1 - open), lookX: .05,
        mouth: open > .5 ? 'flat' : 'frown',
        eyes: leanBack > .5 && open < .5 ? 'closed' : 'sad',
        lid: .2, gloom: .35 * (1 - dawnK),
      },
    });
    hangLegs(benchX + 20, 938 - 2.1 * 30, 30, t, { col: '#2A3446', dk: '#1E2838', swing: .05 });

    // 他脸上被雨打出的水点
    for (let i = 0; i < 5; i++) {
      const ph = (t * .6 + hash(i * 4.4)) % 1;
      if (ph > .8) continue;
      const x = benchX + 20 - 60 + hash(i * 7.2) * 120;
      const y = 938 - 6.4 * 30 + ph * 60;
      blob(x, y, 2.4, 3.2, '#DFEEF8', 150, 8, .3);
    }

    // 最后一滴：从路灯的灯罩边缘落下，落进水洼
    const dropK = clamp(seg(lt, 10.4, 11.6));
    if (dropK > 0 && dropK < 1) {
      const dy = 300 + dropK * dropK * 700;
      blob(1420, dy, 4.5, 6.5, '#DCEBF6', 200, 8, .2);
      pen([[1420, dy - 20], [1420, dy + 4]], 1.4, '#DCEBF6', 'inkfine', .3);
    }
    if (dropK >= 1) {
      const ringK = clamp((lt - 11.6) / .8);
      paint(ellPts(1420, 1012, 20 + ringK * 70, 5 + ringK * 16, 14), {
        wash: '#AEC6D8', washOp: 40 * (1 - ringK), tex: .2, border: 0, ink: null,
      });
    }
    camEnd();
  }]]);
})();
