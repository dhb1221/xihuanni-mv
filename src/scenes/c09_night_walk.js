// S9  2:07.74–2:25.52  夜里独行
// 歌词：每晚夜里自我独行 / 随处荡 多冰冷
// reads：雨里一个人走 → 路过亮着灯的小卖铺，里面有一对人 → 停下来，低头 → 从背后看，
//        他站在空长椅前，肩膀塌下去 → 又往前走，路灯闪。
(() => {
  const T0 = 127.74;

  shots([[T0, (t, lt, dur) => {
    // A 0–6.8 侧面跟拍 | B 6.8–11.5 背后 | C 11.5–end 背后继续走
    let cx = 980, cy = 690, z = 1.42;
    if (lt < 6.8) {
      const k = ease(lt / 6.8);
      cx = lerp(980, 1110, k); cy = 690; z = lerp(1.42, 1.34, k);
    } else if (lt < 11.5) {
      cx = 1160; cy = 700; z = 1.0;
    } else {
      const k = ease((lt - 11.5) / Math.max(.01, dur - 11.5));
      cx = lerp(1160, 1195, k); cy = lerp(700, 660, k); z = lerp(1.0, 1.2, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night', { lampOn: lt < 15.2 || Math.sin(t * 37) > -.4 });
    bench(t, 'night');
    puddle(t, 1080, 1016, 260, 'night');
    // 小卖铺里那对人（暖色剪影）
    if (lt < 7.4) {
      const fade = 1 - clamp(seg(lt, 6.2, 7.4));
      paint(rectPts(800, 716, 260, 200), { fill: '#3A2A22', fillOp: 210, tex: .5, ink: null });
      for (let i = 0; i < 2; i++) {
        const px = 880 + i * 84, py = 890 - (i ? 18 : 0);
        paint(rrPts(px - 20, py - 120, 40, 120, 14), { wash: '#1B1620', fillOp: 230, tex: .2, ink: null });
        paint(ellPts(px, py - 136, 26, 26, 14), { wash: '#1B1620', tex: .2, ink: null });
      }
      glow(940, 810, 200, '#FFC27A', .18 * fade);
    }
    rain(t, { n: 54, near: 18, sw: 1.2, len: 64, speed: 1120, wind: -.11, seed: 31 });
    rainSplash(t, 'night');

    // ---------- A：侧面 ----------
    if (lt < 6.8) {
      const wx = lerp(860, 1140, ease(lt / 6.8));
      const walkPhase = bpOf(t) * .9;
      him(wx, 980, 38, t, {
        light: 'night', emo: 'sad',
        pose: { view: 'q', flip: false, walk: walkPhase, dy: .4 + .4 * Math.cos(walkPhase * Math.PI) },
        face: { lookX: .1, lookY: .3, mouth: 'flat', eyes: 'sad', lid: .3, gloom: .4 },
      });
      umbrellaClosed(t, wx + 40, 982, 120, Math.PI + .2, '#D98D9C');
      // 肩膀上的雨点
      for (let i = 0; i < 8; i++) {
        const sx = wx - 70 + hash(i * 4.1) * 140;
        const sy = 980 - 8 * 38 + 20 + hash(i * 9.3) * 50;
        if (hash(i + Math.floor(t * 12)) > .6) blob(sx, sy, 2.2, 2.6, '#DCE8F4', 120, 8);
      }
    }

    // ---------- B/C：背后 ----------
    if (lt >= 6.8) {
      const stopK = clamp(seg(lt, 9.0, 9.8));
      const goK = clamp(seg(lt, 12.6, 13.4));
      const walkOn = lt < 9.0 || lt > 12.6;
      const x = lt > 12.6 ? lerp(1150, 1255, ease((lt - 12.6) / 4.6)) : 1150;
      const u = lt > 12.6 ? lerp(54, 50, ease((lt - 12.6) / 4.6)) : 54;
      const wp = bpOf(t) * .95;
      him(x, 980, u, t, {
        light: 'night', emo: goK > .6 ? 'sad' : 'bored',
        pose: {
          view: 'back', walk: walkOn ? wp : 0,
          dy: walkOn ? Math.abs(Math.sin(wp * Math.PI)) * .55 : .55 + .35 * stopK,
          rot: .012 * Math.sin(t * .7),
        },
        face: null,
      });
      // 塌下去的肩膀：两笔
      pen([[x - 3.8 * u, 980 - 7.7 * u + 10 * stopK], [x - 2.2 * u, 980 - 7.2 * u + 4 * stopK], [x, 980 - 7.4 * u]], 3.4, PAL.ink, 'ink', .5);
      // 他脚边的水洼与涟漪
      paint(ellPts(x, 1012, 150, 26, 16), { wash: '#17203A', washOp: 90, tex: .7, ink: null });
      for (let i = 0; i < 4; i++) {
        const a = frac(t * .9 + i * .27);
        paint(ellPts(x - 40 + i * 26, 1012, 10 + a * 44, 3 + a * 12, 12), { ink: null, border: 0, wash: '#8FA6BE', washOp: 26 * (1 - a), tex: .2 });
      }
    }

    // 路灯最后闪一下
    if (lt > 15.2) {
      const f = Math.sin(t * 41) > 0 ? 1 : .2;
      glow(1420, 300, 240 * f, XC.lampHot, .18 * f);
    }
    camEnd();
  }]]);
})();
