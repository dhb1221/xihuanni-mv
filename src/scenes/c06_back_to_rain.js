// S6  1:15.40–1:26.23  回到雨里（间奏）
// 没有歌词。金光的记忆硬切回冷雨：他站在空掉的长椅前，伸手摸了摸她坐过的地方，
// 然后闭眼，任雨打在脸上；睁眼，抬头看灯。
(() => {
  const T0 = 75.40;

  shots([[T0, (t, lt, dur) => {
    const himX = 1030;
    // A 0–2.2 全景 | B 2.2–6.0 中景 | C 6.0–end 他脸上近景
    let cx = 1100, cy = 690, z = 1.12;
    if (lt < 2.2) { cx = 1100; cy = 690; z = 1.12; }
    else if (lt < 6.0) {
      const k = ease((lt - 2.2) / 3.8);
      cx = lerp(1100, 1108, k); cy = lerp(690, 676, k); z = lerp(1.12, 1.52, k);
    } else {
      const k = ease((lt - 6.0) / (dur - 6.0));
      cx = 1042; cy = lerp(640, 632, k); z = lerp(2.05, 2.14, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night');
    if (lt < 6.1) {
      bench(t, 'night');
      // 长椅上没人：只有两块被雨打湿的浅色印子
      paint(ellPts(1240, ST.seatY - 4, 90, 12, 14), { wash: '#8FA6BE', washOp: 40, tex: .6, ink: null });
      puddle(t, 1180, 1010, 210, 'night');
    }
    rain(t, { n: 58, near: 20, sw: 1.2, len: 70, speed: 1150, wind: -.14, seed: 7 });
    rainSplash(t, 'night');

    // ---------- A/B：他 ----------
    if (lt < 6.1) {
      const walk = lt < 2.0 ? stroll(t, 0.55, 2.0, 900, himX, 34) : { x: himX, walk: 0, view: 'q', flip: false, dy: 0 };
      const look = clamp(seg(lt, 2.6, 3.2));
      const reach = clamp(seg(lt, 3.2, 3.7)) * (1 - clamp(seg(lt, 4.5, 5.1)));
      const eyesK = clamp(seg(lt, 4.6, 5.2));
      him(walk.x, 980, 34, t, {
        light: 'night', emo: 'sad',
        pose: {
          view: walk.view, flip: walk.flip, walk: walk.walk, dy: walk.dy,
          aR: 1.05 + .35 * reach, aL: .22,
        },
        face: {
          lookX: .1, lookY: .35 + .35 * look, mouth: 'frown',
          eyes: eyesK > .5 ? 'closed' : 'sad', lid: .35, gloom: .7,
        },
      });
      // 摸一摸她坐过的地方
      if (reach > .02) {
        const hx = himX + 4.5 * 34, hy = 980 - 4.4 * 34;
        const tx = lerp(hx + 40, 1152, reach), ty = lerp(hy + 40, 858, reach);
        paint(ribbon([[hx, hy], [lerp(hx + 30, 1100, reach), lerp(hy + 30, 900, reach)], [tx, ty]], 20, 15),
              { wash: '#2A3446', tex: .35, ink: PAL.ink, sw: 1.6 });
        paint(ellPts(tx, ty, 20, 15, 14), { wash: '#D8A58A', fill: '#B98A72', fillOp: 70, tex: .35, ink: PAL.ink, sw: 1.4 });
      }
      // 伞：闭合，尖点地，靠在手边
      umbrellaClosed(t, 1082, 982, 150, Math.PI + .19, '#D98D9C');
    }

    // ---------- C：近景 ----------
    if (lt >= 6.0) {
      const u = 58, hx = 1040, hy = 980;
      const opened = clamp(seg(lt, 8.2, 8.8));
      const up = clamp(seg(lt, 9.0, 9.8));
      him(hx, hy, u, t, {
        light: 'night', emo: 'sad',
        pose: { noLegs: true, noShadow: true, view: 'q', flip: false, dy: -.03, rot: .02 },
        face: {
          lookY: lerp(.3, -.45, up), lookX: .1 * up,
          eyes: opened > .5 ? 'sad' : 'closed', lid: .3, gloom: .55 + .3 * (1 - opened),
          mouth: 'frown',
        },
      });
      // 脸上的雨
      for (let i = 0; i < 9; i++) {
        const ph = (t * .55 + hash(i * 3.3)) % 1;
        const x = hx - 3 * u + hash(i * 7.1) * 6 * u;
        const y = hy - 7.8 * u + ph * 3.4 * u;
        if (y > hy - 3 * u) continue;
        pen([[x + 4, y], [x, y + 26]], 1.6, PAL.mist, 'inkfine', .4);
        blob(x, y + 26, 2.6, 3.4, PAL.rainFar, 90, 8);
      }
      // 灯在画面外：右上方暖光
      glow(W - 60, -40, 560, XC.lampHot, .22 + .05 * Math.sin(t * 3.1));
    }

    // 最后一点：灯下的雨被照成金色
    if (lt > 7.6) {
      const k = clamp((lt - 7.6) / 3.2);
      for (let i = 0; i < 14; i++) {
        const x = 1250 + hash(i * 5.9) * 340 + Math.sin(t * .7 + i) * 14;
        const y = 260 + ((1180 * t * .7 + hash(i * 9.1) * 900) % 760);
        pen([[x, y], [x - 10, y + 74]], 1.3, '#F0C98E', 'inkfine', .4);
      }
    }
    camEnd();
  }]]);
})();
