// S10  2:25.52–2:41.64  她家门口哭
// 歌词：以往为了自我挣扎 / 从不知 她的痛苦
// reads：雨夜，她家门口的台阶上坐着一个人 → 是她，抱着膝盖哭 → 泪水混着雨 →
//        她把伞抱在怀里，像抱着一个人 → 拉远，整条街空的，只有她和那盏门灯。
(() => {
  const T0 = 145.52;
  const DX = 180;              // 门中心
  const STEP = 958;            // 台阶面
  const hx = 196;              // 她坐的位置

  shots([[T0, (t, lt, dur) => {
    let cx = 205, cy = 800, z = 1.4;
    if (lt < 3.2) { cx = 205; cy = 800; z = 1.4; }
    else if (lt < 7.5) {
      const k = ease((lt - 3.2) / 4.3);
      cx = lerp(205, 200, k); cy = lerp(800, 790, k); z = lerp(1.4, 1.78, k);
    } else if (lt < 11.8) {
      cx = 200; cy = 772; z = 1.95;
    } else {
      const k = ease((lt - 11.8) / Math.max(.01, dur - 11.8));
      cx = lerp(230, 260, k); cy = lerp(790, 810, k); z = lerp(1.45, 1.16, k);
    }
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night', { lampOn: true });
    doorDetail(t, 'night', { open: .35 });

    // 台阶上的她（坐得很低，缩成一团）
    const rock = .03 * Math.sin(t * 1.6);
    const close = lt >= 7.5 && lt < 11.8;
    const u = close ? 52 : 34;
    const bye = close ? 0 : 0;
    const body = {
      light: 'night', emo: 'cry',
      pose: {
        view: 'q', flip: true, noLegs: true, noShadow: !close,
        dy: .12 + rock, rot: .05 + rock * .5,
        aL: 1.9, aR: 1.75,
      },
      face: close ? {
        lookX: -.1, lookY: .35, mouth: 'wail', eyes: 'cry', squint: .55, gloom: .6, blush: .25,
      } : {
        lookX: 0, lookY: .5, mouth: 'frown', eyes: 'cry', squint: .4, gloom: .6,
      },
    };
    her(hx, STEP + 60, u, t, body);
    if (!close) {
      hangLegs(hx, STEP + 60 - 2.1 * 34, 34, t, { col: '#3A3446', dk: '#2A2634', swing: .1 });
      // 缩起来的膝盖：亮一块
      paint(ellPts(hx + 8, STEP + 8, 72, 44, 16), { wash: '#C98FA0', washOp: 60, tex: .5, ink: null });
    }

    // 擦眼泪（近景）
    if (close) {
      const wipe = clamp(seg(lt, 8.4, 9.0)) * (1 - clamp(seg(lt, 10.2, 10.9)));
      if (wipe > .02) {
        const wx = hx - 1.6 * u + wipe * 40, wy = STEP + 60 - 6.4 * u + 30 * wipe;
        paint(ribbon([[hx - 4.0 * u, STEP + 60 - 3.6 * u], [hx - 3.1 * u, STEP + 60 - 4.6 * u], [wx, wy]], .62 * u, .5 * u),
              { wash: XC.her, tex: .3, ink: PAL.ink, sw: 1.6 });
        paint(ellPts(wx, wy, .58 * u, .5 * u, 14), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 60, tex: .35, ink: PAL.ink, sw: 1.6 });
      }
      // 眼泪顺着脸
      for (let i = 0; i < 3; i++) {
        const ph = (t * .5 + i * .33) % 1;
        const tx = hx + .7 * u + i * .3 * u, ty = STEP + 60 - 6.6 * u + ph * 1.6 * u;
        blob(tx, ty, 3.4, 4.6, '#CDE1F4', 170, 8, .3);
      }
      // 门灯把她的侧脸照亮
      glow(hx - 2.6 * u, STEP + 60 - 6.6 * u, 220, XC.lampHot, .2);
    }

    // 伞：一直抱在怀里（近景里是她怀里的粉色一团）
    if (!close) {
      umbrellaClosed(t, hx + 60, STEP + 46, 96, Math.PI + .5, '#D98D9C');
    } else {
      paint(ellPts(hx + .9 * u, STEP + 60 - 2.2 * u, 1.5 * u, .6 * u, 14, .5), { wash: '#D98D9C', tex: .5, ink: PAL.ink, sw: 1.4 });
    }

    // 雨 + 门口的风
    rain(t, { n: lt > 3.2 ? 46 : 54, near: 14, sw: 1.1, len: 60, speed: 1080, wind: -.16, seed: 41 });
    rainSplash(t, 'night');
    // 门灯周围的金色雨丝
    for (let i = 0; i < 10; i++) {
      const x = DX - 60 + hash(i * 5.3) * 190;
      const y = 600 + ((t * 700 + hash(i * 8.1) * 500) % 360);
      pen([[x, y], [x - 8, y + 56]], 1.1, '#E8C08C', 'inkfine', .4);
    }
    camEnd();
  }]]);
})();
