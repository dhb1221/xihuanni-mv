// S9  2:07.74–2:25.52  夜里独行（17.78s / 427f）
// 歌词：每晚夜里自我独行 / 随处荡 多冰冷
// 一个事件：他一个人走在雨里，路过还亮着的小卖铺——里面有一对人。他停住，肩膀塌下去，再往前走。
// reads：① 侧面跟拍：他一个人走进雨里（手里拎着把没收起的伞） ② 小卖铺暖光里有一对人
//        ③ 他停住（背对镜头），肩膀塌下来 ④ 他又往前走 ⑤ 路灯闪了一下，暗下去
(() => {
  const T0 = 127.74;

  shots([[T0, (t, lt, dur) => {
    // A 0–6.8 侧面跟拍 | B 6.8–12.6 背后停住 | C 12.6–end 背后继续走
    let cx = 980, cy = 690, z = 1.42;
    if (lt < 6.8) {
      const k = ease(lt / 6.8);
      cx = lerp(980, 1110, k); cy = 690; z = lerp(1.42, 1.34, k);
    } else if (lt < 12.6) {
      cx = 1080; cy = 700; z = 1.16;
    } else {
      const k = ease((lt - 12.6) / Math.max(.01, dur - 12.6));
      cx = lerp(1080, 1140, k); cy = lerp(700, 672, k); z = lerp(1.16, 1.28, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    const lampAlive = lt < 15.2 || (lt < 16.8 && Math.sin((lt - 15.2) * 14) > 0);
    streetLights(t, 'night', { lampOn: lampAlive });
    bench(t, 'night');
    puddle(t, 1080, 1016, 260, 'night');
    puddle(t, 1320, 1022, 220, 'night');

    // ---------- 小卖铺里那对人（暖光里的黑影） ----------
    if (lt < 8.6) {
      const sh = 1 - clamp(seg(lt, 7.0, 8.6));
      paint(rectPts(806, 722, 252, 188), { wash: '#FFC27A', washOp: 70, fill: '#D89A5E', fillOp: 150, tex: .55, ink: null });
      glow(930, 812, 230, '#FFC27A', .30 * sh);
      for (let i = 0; i < 2; i++) {
        const px = 856 + i * 78, py = 906 - (i ? 14 : 0);
        paint(rrPts(px - 21, py - 122, 42, 122, 15), { wash: '#241C22', fillOp: 235, tex: .2, ink: null });
        paint(ellPts(px, py - 138, 25, 26, 14), { wash: '#241C22', fillOp: 235, tex: .2, ink: null });
      }
    }
    rain(t, { n: 34, sw: 1.2, len: 64, speed: 1120, wind: -.11, seed: 31, col: '#8FA3BE' });
    rain(t, { n: 8, near: true, sw: 1.9, len: 104, speed: 1450, wind: -.13, seed: 12 });

    // ---------- A：侧面跟拍 ----------
    if (lt < 6.8) {
      const wx = lerp(620, 1060, ease(seg(lt, 0, 6.8)));
      const wp = Math.abs(wx - 620) / (4 * 30);
      const sw = Math.sin(wp * TAU);
      him(wx, 980, 30, t, {
        light: 'night', emo: 'sad',
        pose: {
          view: 'q', flip: false, walk: wp,
          dy: .30 + -.26 * Math.abs(Math.sin(wp * Math.PI)),
          rot: .01 * Math.sin(t * .7),
          // 走路时两条胳膊前后摆，别垂成两根棍
          aL: -.55 + .32 * sw,
          aR: -.45 - .32 * sw,
        },
        face: { emote: null, lookX: .12, lookY: .3, mouth: 'flat', eyes: 'sad', gloom: .4, squint: .1 },
      });
      // 伞拎在身侧、伞尖朝后上方（手柄在手里，rot 不能给 π，否则整把伞翻到画面外）
      umbrellaClosed(t, wx + 182, 868, 104, .26, '#D98D9C');
      // 他走过时肩膀被雨打湿的亮点
      for (let i = 0; i < 6; i++) {
        const sx = wx - 58 + hash(i * 4.1) * 116;
        const sy = 980 - 6.6 * 30 + 18 + hash(i * 9.3) * 44;
        if (hash(i + Math.floor(t * 12)) > .6) blob(sx, sy, 2.2, 2.6, '#DCE8F4', 120, 8);
      }
    }

    // ---------- B/C：背后 ----------
    if (lt >= 6.8) {
      const stopK = clamp(seg(lt, 9.2, 10.0));
      const goK = clamp(seg(lt, 12.6, 13.4));
      const walkOn = lt < 9.2 || lt > 12.6;
      const off = lt > 12.6 ? ease(seg(lt, 12.6, dur)) : 0;
      const x = 1168 + 108 * off;
      const u = 38 - 2 * off;
      const wp = Math.abs(x - 1168) / (4 * 37);
      const swB = Math.sin(wp * TAU);
      him(x, 980, u, t, {
        light: 'night', emo: 'sad',
        pose: {
          view: 'back', flip: false,
          walk: walkOn ? wp : 0,
          dy: (walkOn ? -.28 * Math.abs(Math.sin(wp * Math.PI)) : 0) + .55 * stopK - .55 * goK,
          rot: .012 * Math.sin(t * .7) + .03 * stopK - .03 * goK,
          sq: .05 * stopK,
          aL: -.55 + .30 * swB * (walkOn ? 1 : 0),
          aR: -.45 - .30 * swB * (walkOn ? 1 : 0),
        },
        face: { emote: null },
      });
      // 脚边的水洼与涟漪
      paint(ellPts(x, 1014, 34, 9, 14), { wash: '#17203A', washOp: 90, tex: .7, ink: null });
      for (let i = 0; i < 4; i++) {
        const a = frac(t * .9 + i * .27);
        paint(ellPts(x - 40 + i * 26, 1014, 10 + a * 44, 3 + a * 12, 12),
              { ink: null, border: 0, wash: '#8FA6BE', washOp: 26 * (1 - a), tex: .2 });
      }
    }

    // 路灯最后闪两下，暗掉
    if (lt > 15.2) {
      const f = lampAlive ? 1 : .18;
      glow(1420, 300, 260 * f, XC.lampHot, .2 * f);
    }
    camEnd();
    rainSplash(t, 'night');
  }]]);
})();
