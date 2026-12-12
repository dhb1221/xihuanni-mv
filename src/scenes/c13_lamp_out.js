// S13  3:17.50–3:38.00  天亮，灯灭，伞留下
// 没有歌词。他坐在长椅上等天亮 → 天边一点点亮 → 路灯闪两下灭 →
// 他站起来，把粉伞和耳机放在长椅上，转身走向海边 → 镜头留在长椅上。
// 收尾与 c14 直接接：同一张长椅、同一把伞，位置和朝向在这里定死。
(() => {
  const T0 = 197.50;
  const BX = 1160;                 // 长椅中心
  const SEAT = 878;                // 座面高度
  const UMB_X = BX - 74, UMB_Y = 864;   // 粉伞最后摆在长椅上的位置（c14 沿用同一处）
  const EAR_X = BX + 46, EAR_Y = 874;   // 耳机

  function kf1(t, pts) {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (t < pts[i][0]) {
        return lerp(pts[i - 1][1], pts[i][1], ease((t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])));
      }
    }
    return pts[pts.length - 1][1];
  }

  // ---------------- 道具：收拢的粉伞（伞面褶皱 + 伞尖 + 手柄勾） ----------------
  function closedUmbrella(x, y, ang, len, col) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const P = (d, off) => [x + ca * d - sa * off, y + sa * d + ca * off];
    // 伞面：中间鼓、两头收的带子
    const top = [], bot = [];
    for (let i = 0; i <= 6; i++) {
      const d = 12 + i * (len * .62) / 6;
      const w = 4 + 13 * Math.sin(Math.PI * (i / 6) * .78 + .30);
      top.push(P(d, -w)); bot.push(P(d, w));
    }
    paint(top.concat(bot.reverse()),
          { wash: col, washOp: 252, fill: '#8E4E5C', fillOp: 55, tex: .28,
            ink: '#5E2F3A', sw: 1.4, br: 'ink', curv: .5 });
    // 三道褶，让伞面不是一块布
    for (let j = -1; j <= 1; j++) {
      const L = [];
      for (let i = 0; i <= 5; i++) {
        const d = 16 + i * (len * .58) / 5;
        L.push(P(d, j * (2.5 + i * 1.6)));
      }
      pen(L, 1.3, '#7E4451', 'ink', .45);
    }
    // 伞尖
    pen([P(-2, 0), P(16, 0)], 4.6, '#3A3F4A', 'ink', 0);
    // 伞杆 + 手柄的勾
    pen([P(len * .66, 0), P(len * .93, 0)], 4.2, '#6B5A4A', 'ink', 0);
    pen([P(len * .93, 0), P(len * .995, 3.5), P(len * 1.035, 10), P(len * 1.02, 17)],
        4.6, '#6B5A4A', 'ink', .85);
  }

  // ---------------- 道具：耳机（两个耳塞 + 一根线） ----------------
  function earbuds(x, y, ang, s) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const P = (d, off) => [x + ca * d - sa * off, y + sa * d + ca * off];
    const A = P(-s * .46, 0), B = P(s * .46, 0);
    pen([A, P(0, s * .20), B], 2.2, '#DCD2C0', 'ink', .85);
    for (let i = 0; i < 2; i++) {
      const q = i ? B : A;
      paint(ellPts(q[0], q[1], s * .15, s * .19, 10, .5, ang),
            { wash: '#F3E9D8', fill: '#C9BFA8', fillOp: 60, tex: .2, ink: '#8A7F6B', sw: 1.1, br: 'ink' });
      pen([P(i ? s * .58 : -s * .58, -s * .05), P(i ? s * .70 : -s * .70, -s * .18)], 2, '#D9CFBC', 'ink', .4);
    }
  }

  shots([[T0, (t, lt, dur) => {
    // ---------------- 摄影机：长椅压在下 1/3，最后推近伞 ----------------
    const cx = kf1(lt, [[0, 1245], [9.0, 1240], [12.6, 1200], [16.4, 1170], [20.5, 1150]]);
    const cy = kf1(lt, [[0, 632], [9.0, 646], [12.6, 672], [16.4, 692], [20.5, 702]]);
    const z  = kf1(lt, [[0, 1.22], [9.0, 1.26], [12.6, 1.34], [16.4, 1.40], [20.5, 1.42]]);
    camBegin(cx, cy, z);

    // ---------------- 天亮：夜蓝 → 灰白 → 暖 ----------------
    const dawnK = clamp(seg(lt, 1.6, 11.0));
    if (!plate('street:dawn', -140, -140, 2220, 1360, () => streetBody('dawn'))) streetBody('dawn');
    band(-200, -200, W + 400, 640, '#8FA8C0', 54 + 52 * dawnK, .7);
    band(-200, 336, W + 400, 176, '#F3D7B0', 74 + 74 * dawnK, .7);
    band(-200, 402, W + 400, 62, '#FFE6BC', 30 + 100 * dawnK * dawnK, .6);

    // ---------------- 路灯：6.2 起抖，8.2 灭 ----------------
    const lampOn = lt < 6.2 || (lt < 8.2 && Math.sin(t * 47) > -.25);
    streetLights(t, 'dawn', { lampOn });
    if (lampOn) glow(ST.lampX, 300, 150, '#FFC069', .40 + .10 * Math.sin(t * 31));
    else {
      // 灭了以后只是一块冷铁，余温一两秒
      paint(ellPts(ST.lampX, 300, 22, 12, 12), { wash: '#454A54', tex: .4, ink: PAL.ink, sw: 1.2 });
      if (lt < 9.6) glow(ST.lampX, 300, 96, '#FFC069', .18 * (1 - seg(lt, 8.2, 9.6)));
    }

    bench(t, 'dawn');
    puddle(t, 1080, 1016, 260, 'dawn');
    mistBand(t, 862, '#D8E2E6', 22 + 10 * dawnK);

    // ---------------- 他 ----------------
    if (lt < 12.4) {
      const standK = clamp(seg(lt, 8.4, 9.8));
      const lookUp = clamp(seg(lt, 5.6, 6.6));
      him(BX + 20, lerp(938, 980, standK), 30, t, {
        light: dawnK > .5 ? 'dawn' : 'night', emo: 'relieved',
        pose: {
          view: 'q', flip: true, noLegs: standK < .85, dy: .02 * standK,
          aL: -1.05, aR: -.95,
        },
        face: {
          lookX: .05, lookY: -.15 - .45 * lookUp * (1 - standK),
          mouth: 'smile', eyes: lookUp > .5 ? 'look' : 'closed', squint: .12, blush: .15,
        },
      });
      if (standK < .85) hangLegs(BX + 20, 938 - 2.1 * 30, 30, t, { col: '#2A3446', dk: '#1E2838', swing: .04 });
    } else {
      // 转身走向海边（右），越走越小
      const wk = clamp(seg(lt, 12.4, 17.8));
      const wx = lerp(1180, 1620, ease(wk));
      const walk = wk > 0 && wk < 1 ? .8 : 0;
      him(wx, 980, lerp(30, 24, ease(clamp(seg(lt, 13.4, 18.2)))), t, {
        light: 'dawn', emo: 'relieved',
        pose: { view: 'back', walk, dy: Math.abs(Math.sin(bpOf(t) * Math.PI)) * .35 },
      });
    }

    // ---------------- 把伞和耳机放在长椅上 ----------------
    if (lt > 9.4) {
      const put = clamp(seg(lt, 9.4, 11.2));
      if (lt < 11.4) closedUmbrella(lerp(BX + 16, UMB_X, ease(put)), lerp(890, UMB_Y, ease(put)), -.055, 196, '#D98D9C');
      else closedUmbrella(UMB_X, UMB_Y, -.055, 196, '#D98D9C');
      // 伞尖还在滴水
      if (lt > 14.6) {
        const dk = seg(lt, 14.6, 15.4);
        if (dk < 1) speck(UMB_X - 96, UMB_Y + 4 + dk * dk * 120, 3.4, '#EAF4FA', .2);
      }
      const earPut = clamp(seg(lt, 11.2, 12.2));
      if (earPut > 0) {
        const ey = lerp(EAR_Y - 26, EAR_Y, ease(earPut));
        earbuds(EAR_X, ey, .10, 76);
        if (earPut > .96) earbuds(EAR_X + 96, EAR_Y + 3, -.22, 62);
      }
    }

    // ---------------- 斜射的晨光（两道细光柱，别用大面积 fill） ----------------
    if (dawnK > .25) {
      const ray = clamp(seg(lt, 5.0, 12.5));
      paint(ribbon([[1760, 250], [1080, 1120]], 120, 46), { wash: '#FFEAC6', washOp: 13 * ray, tex: .85, ink: null });
      paint(ribbon([[1860, 300], [1300, 1120]], 84, 30), { wash: '#FFF0D4', washOp: 11 * ray, tex: .85, ink: null });
      glow(1560, 452, 420 + 220 * dawnK, '#FFDCA6', .30 * dawnK);
    }
    camEnd();
  }]]);
})();
