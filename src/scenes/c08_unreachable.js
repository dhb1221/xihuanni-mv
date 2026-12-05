// S8  1:46.20–2:07.74  触不到的她（副歌 2）
// 歌词又一遍副歌。这一遍是「想再要一次，却已经没有了」：
// 他走进记忆里的金街 → 她站在长椅边对他笑 → 两只手快碰到时，她的手碎成金屑 →
// 他一个人站在那儿，最后在长椅上坐下，耳机线垂下来，那头是空的。
(() => {
  const T0 = 106.20;

  shots([[T0, (t, lt, dur) => {
    const herX = 1330, benchX = 1160;
    const gone = clamp(seg(lt, 10.2, 12.0));

    let cx = 1120, cy = 700, z = 1.15;
    if (lt < 3.4) { cx = 1120; cy = 700; z = 1.15; }
    else if (lt < 7.2) {
      const k = ease((lt - 3.4) / 3.8);
      cx = lerp(1120, 1240, k); cy = 694; z = lerp(1.15, 1.5, k);
    } else if (lt < 12.4) {
      cx = 1222; cy = 796; z = 2.0;
    } else {
      const k = ease((lt - 12.4) / Math.max(.01, dur - 12.4));
      cx = lerp(1180, 1090, k); cy = lerp(720, 706, k); z = lerp(1.36, 1.1, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:gold', -140, -140, 2220, 1360, () => streetBody('gold'))) streetBody('gold');
    streetLights(t, 'gold');
    if (lt < 12.4) bench(t, 'gold');
    goldDust(t, 30);
    // 空中的旧花瓣
    for (let i = 0; i < 16; i++) {
      const x = 260 + hash(i * 4.3) * 1500 + Math.sin(t * .5 + i) * 26;
      const y = 240 + ((t * 60 + hash(i * 7.7) * 820) % 780);
      paint(ellPts(x, y, 7, 4, 8, .6 + Math.sin(t + i) * .3), { wash: i % 3 ? '#F1AEB4' : '#F7D6C6', fillOp: 160, tex: .3, ink: null });
    }
    // 越往后越冷
    const fade = clamp((lt - 13.0) / 8.0);

    // ---------- A/B：他走近，她站着笑 ----------
    if (lt < 7.2) {
      const wx = lt < 3.4 ? lerp(300, 760, ease(lt / 3.4)) : lerp(760, 1105, ease((lt - 3.4) / 3.4));
      him(wx, 980, 30, t, {
        light: 'gold', emo: lt < 3.4 ? 'hopeful' : 'love',
        pose: { view: 'q', flip: false, walk: bpOf(t) * .95 },
        face: { lookX: .5, mouth: lt < 3.4 ? 'smile' : 'grin', eyes: 'happy', blush: .2 },
      });
      her(herX, 980, 30, t, {
        light: 'gold', emo: 'sad',
        pose: { view: 'q', flip: true, rot: .01 * Math.sin(t * .9) },
        face: { lookX: .3, lookY: .1, mouth: 'smile', eyes: 'shine', blush: .3, squint: .1 },
      });
      // 她轻轻挥手
      const wave = clamp(seg(lt, 4.0, 4.6)) * (1 - clamp(seg(lt, 6.2, 6.8)));
      if (wave > .02) {
        paint(ribbon([[herX - 4.2 * 30, 980 - 4.4 * 30], [herX - 6 * 30, 980 - 6.6 * 30], [herX - 6.4 * 30 + 10 * Math.sin(t * 5), 980 - 8 * 30]], 13, 10),
              { wash: XC.her, tex: .3, ink: PAL.ink, sw: 1.2 });
        paint(ellPts(herX - 6.4 * 30 + 10 * Math.sin(t * 5), 980 - 8 * 30, 15, 14, 12),
              { wash: '#F6CBA8', fill: '#CE9078', fillOp: 60, tex: .3, ink: PAL.ink, sw: 1.2 });
      }
    }

    // ---------- C：两只手 ----------
    if (lt >= 7.2 && lt < 12.5) {
      const u = 56;
      const reach = clamp(seg(lt, 7.4, 9.4));
      const breakK = clamp(seg(lt, 10.0, 12.0));
      const hx = 1222 - 150 + 100 * reach;   // 他的手从左边进来
      const hxx = 1222 + 150 - 100 * reach;  // 她的手从右边进来
      // 袖口与手
      if (breakK < .98) {
        paint(ribbon([[hx - 300, 852], [hx - 130, 812], [hx, 800]], 52, 40), { wash: XC.him, tex: .3, ink: PAL.ink, sw: 1.6 });
        paint(ellPts(hx, 800, 44, 38, 16), { wash: '#E8B79A', fill: '#C08E74', fillOp: 60, tex: .35, ink: PAL.ink, sw: 1.6 });
        paint(ribbon([[hxx + 300, 852], [hxx + 130, 812], [hxx, 800]], 50, 38), { wash: XC.her, tex: .3, ink: PAL.ink, sw: 1.6 });
        paint(ellPts(hxx, 800, 40, 35, 16), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 60, tex: .35, ink: PAL.ink, sw: 1.6 });
      }
      // 指尖之间的一点光
      if (reach > .8 && breakK <.5) glow(lerp(hx, hxx, .5), 800, 90 * (1 - breakK * 2), XC.sunHot, .3);
      // 她的手碎成金屑：用背景色的点把轮廓吃掉，再加飞起来的碎屑
      if (breakK > 0) {
        for (let i = 0; i < 46; i++) {
          const bx = hxx + (hash(i * 3.1) - .5) * 180, by = 800 + (hash(i * 5.7) - .5) * 150;
          const r = 6 + hash(i * 2.9) * 12;
          paint(ellPts(bx, by + 20 * breakK * hash(i), r, r * .8, 8), {
            wash: i % 3 ? '#F6D7A8' : '#EFC1B4', fillOp: 90 * breakK, tex: .5, ink: null,
          });
        }
        // 轮廓上先破掉的洞
        for (let i = 0; i < 24; i++) {
          const bx = hxx + (hash(i * 8.1) - .5) * 160, by = 800 + (hash(i * 4.4) - .5) * 130;
          paint(ellPts(bx, by, 10 + 12 * breakK, 10 + 12 * breakK, 8), {
            wash: '#F1D9B6', fill: '#EBC99A', fillOp: 200 * breakK, tex: .35, ink: null,
          });
        }
      }
      // 飞走的碎屑
      for (let i = 0; i < 26; i++) {
        const ph = clamp((lt - 10.2 - hash(i) * 1.2) / 1.6);
        if (ph <= 0) continue;
        const sx = hxx + (hash(i * 6.3) - .5) * 170;
        const sy = 800 + (hash(i * 9.7) - .5) * 140 - ph * (120 + hash(i) * 220);
        paint(ellPts(sx + Math.sin(ph * 4 + i) * 16, sy, 5 + hash(i) * 6, 3 + hash(i) * 4, 7, ph * 2),
              { wash: i % 2 ? '#F7D6A0' : '#F3C0B6', fillOp: 190 * (1 - ph * .5), tex: .3, ink: null });
      }
    }

    // ---------- D：他一个人坐下 ----------
    if (lt >= 12.4) {
      const sitK = clamp(seg(lt, 16.2, 17.4));
      const hy = lerp(980, 938, sitK);
      him(benchX + 40, hy, 30, t, {
        light: fade > .5 ? 'night' : 'gold', emo: fade > .4 ? 'sad' : 'relieved',
        pose: {
          view: 'q', flip: true, noLegs: sitK > .5, dy: -.04 * sitK,
          aL: 1.85 + .07 * Math.sin(t * .7), aR: .3,
        },
        face: { lookX: -.1, lookY: .25, mouth: 'frown', eyes: 'sad', lid: .2, gloom: .4 * fade },
      });
      if (sitK > .5) hangLegs(benchX + 40, hy - 2.1 * 30, 30, t, { col: '#2A3446', dk: '#1E2838', swing: .06 });
      // 耳机线：一头在他耳朵上，另一头垂到长椅空着的那边
      pen([[benchX + 40 - 46, 938 - 6.2 * 30 + 8], [benchX - 10, 900], [benchX - 140, 872], [benchX - 210, 930]], 1.6, '#EFE4D0', 'inkfine', .55);
      paint(ellPts(benchX - 210, 934, 8, 6, 8), { wash: '#3A3440', fill: '#5A5460', fillOp: 180, ink: PAL.ink, sw: .9 });
    }

    // ---------- 冷色 ----------
    if (fade > 0) {
      paint(rectPts(-140, -140, W + 280, H + 280), { fill: '#3B4A6B', fillOp: 74 * fade, bleed: .98, tex: .6, ink: null });
    }
    camEnd();
  }]]);
})();
