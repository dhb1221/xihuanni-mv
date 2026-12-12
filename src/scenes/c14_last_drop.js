// S14  218.00–235.42  空街，一滴水
// 没有歌词。天亮了，街是空的：长椅上是那把粉伞和一副耳机。
// 屋檐落下一滴水，砸进水洼；水面晃开，太阳从水洼里升起来，最后淡成纸。
// 全片最后一镜：最后一帧必须能"停住"。
// 构图：长椅和伞压在画面右侧 1/3，左边留给湿路面的反光和天光；
// 那一滴水是画面中心，必须真的好看。
(() => {
  const T0 = 218.00;
  const BENCH = 1160;                    // 长椅中心
  const PU_X = 1000, PU_Y = 1016;        // 水洼（画面偏左，反光在这里）
  const EAVE_X = 1046, EAVE_Y = 706;     // 屋檐滴水的位置
  const DROP_T = 9.90, IMP_T = 11.05;    // 脱手 / 落水
  const SUN_X = 1560, SUN_Y = 452;       // 最后的太阳
  const UMB_X = BENCH - 74, UMB_Y = 864; // 和 c13 收尾同一个位置

  function kf1(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i];
        return lerp(a[1], b[1], ease((t - a[0]) / (b[0] - a[0])));
      }
    }
    return keys[keys.length - 1][1];
  }

  // ---- 收拢的粉伞（和 c13 一致：伞面褶皱 + 伞尖 + 手柄勾）----
  function closedUmbrella(x, y, ang, len, col) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const P = (d, off) => [x + ca * d - sa * off, y + sa * d + ca * off];
    const top = [], bot = [];
    for (let i = 0; i <= 6; i++) {
      const d = 12 + i * (len * .62) / 6;
      const w = 4 + 13 * Math.sin(Math.PI * (i / 6) * .78 + .30);
      top.push(P(d, -w)); bot.push(P(d, w));
    }
    paint(top.concat(bot.reverse()),
          { wash: col, washOp: 252, fill: '#8E4E5C', fillOp: 55, tex: .28,
            ink: '#5E2F3A', sw: 1.4, br: 'ink', curv: .5 });
    for (let j = -1; j <= 1; j++) {
      const L = [];
      for (let i = 0; i <= 5; i++) {
        const d = 16 + i * (len * .58) / 5;
        L.push(P(d, j * (2.5 + i * 1.6)));
      }
      pen(L, 1.3, '#7E4451', 'ink', .45);
    }
    pen([P(-2, 0), P(16, 0)], 4.6, '#3A3F4A', 'ink', 0);
    pen([P(len * .66, 0), P(len * .93, 0)], 4.2, '#6B5A4A', 'ink', 0);
    pen([P(len * .93, 0), P(len * .995, 3.5), P(len * 1.035, 10), P(len * 1.02, 17)],
        4.6, '#6B5A4A', 'ink', .85);
  }

  // ---- 耳机（两个耳塞 + 一根线）----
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

  // ---- 水滴的形状：下圆上尖，不是一个橄榄球 ----
  function dropShape(x, y, r) {
    const p = [];
    for (let i = 0; i <= 9; i++) {
      const a = Math.PI - (i / 9) * Math.PI;
      p.push([x + Math.cos(a) * r * .84, y - Math.sin(a) * r * .92]);
    }
    p.push([x, y - r * 2.15]);
    return p;
  }

  shots([[T0, (t, lt, dur) => {
    // ---------------- 摄影机：空街 → 推近水洼 → 升起 ----------------
    const cx = kf1(lt, [[0, 902], [4.4, 946], [9.0, 986], [14.6, 1002], [16.8, 1080]]);
    const cy = kf1(lt, [[0, 690], [4.4, 766], [9.0, 846], [14.6, 862], [16.8, 566]]);
    const z  = kf1(lt, [[0, 1.14], [4.4, 1.44], [9.0, 2.06], [14.6, 2.12], [16.8, 1.16]]);
    camBegin(cx, cy, z);

    const warmK = clamp(seg(lt, 3.4, 13.2));
    const riseK = clamp(seg(lt, 12.6, 16.9));

    // ---------------- 天亮后的空街 ----------------
    if (!plate('street:dawn', -140, -140, 2220, 1360, () => streetBody('dawn'))) streetBody('dawn');
    // 大平面用 band（wash），不用大 fill —— fill 带 bleed 会褪成纸色
    band(-200, -200, W + 400, 640, '#AEC4D4', 30 + 16 * warmK, .7);
    band(-200, 334, W + 400, 180, '#F6DCB4', 86 + 46 * warmK, .7);
    band(-200, 402, W + 400, 60, '#FFEDCE', 24 + 74 * warmK * warmK, .6);
    streetLights(t, 'dawn', { lampOn: false });
    bench(t, 'dawn');
    puddle(t, PU_X, PU_Y, 300, 'dawn');
    mistBand(t, 900, '#E4ECEE', 20);
    // 左边的湿路面：一条斜着拉长的天光反射
    band(-40, 930, 900, 120, '#D8E4E8', 34 + 18 * warmK, .8);
    glow(SUN_X, SUN_Y - 30 * riseK, 380 + 300 * riseK, '#FFD9A0', .15 + .12 * riseK);

    // ---------------- 长椅上的伞和耳机 ----------------
    closedUmbrella(UMB_X, UMB_Y, -.055, 196, '#D98D9C');
    earbuds(BENCH + 46, 874, .10, 76);
    earbuds(BENCH + 142, 877, -.22, 62);
    // 伞面上还挂着的水珠（雨刚停，全片最后一处水）
    for (let i = 0; i < 6; i++) {
      const a = -1.30 + i * .19;
      speck(UMB_X + Math.cos(a) * 54, 832 - Math.sin(a) * 30, 2.6 + hash(i) * .7, '#EAF4FA', .3);
    }

    // ---------------- 屋檐一滴一滴积起来 ----------------
    if (lt < DROP_T - .12) {
      const b = frac(t * .55);
      speck(EAVE_X, EAVE_Y + b * b * 44, 2.2 + b * 2.6, '#EAF6FD', .2);
    }

    // ---------------- 那一滴：从屋檐掉下来 ----------------
    if (lt >= DROP_T && lt < IMP_T) {
      const k = clamp(seg(lt, DROP_T, IMP_T));
      const dy = EAVE_Y + k * k * (PU_Y - 26 - EAVE_Y);
      // 拖尾（越掉越快，丝越长）
      pen([[EAVE_X, dy - 22 - k * 26], [EAVE_X, dy - 6]], 1.5, '#EAF6FF', 'inkfine', .3);
      glow(EAVE_X, dy, 52, '#FFF2D2', .32);
      // 水滴本体：上尖下圆 + 里面一点高光 —— 这一镜的主角
      paint(dropShape(EAVE_X, dy, 8.4),
            { wash: '#EAF6FF', washOp: 236, fill: '#FFFFFF', fillOp: 110,
              tex: .12, ink: '#8FA6B4', sw: .9, br: 'inkfine', curv: .6 });
      speck(EAVE_X - 2.4, dy - 1.2, 2.2, '#FFFFFF', .4);
    }

    // ---------------- 落进水洼 ----------------
    if (lt >= IMP_T) {
      const k = clamp(seg(lt, IMP_T, IMP_T + 3.6));
      // 溅起来的一小簇水花（短、快，别抢涟漪的戏）
      const sd = seg(lt, IMP_T, IMP_T + .34);
      if (sd > 0 && sd < 1) {
        for (let i = 0; i < 7; i++) {
          const a = -1.9 + i * .30;
          const r = 16 + sd * (44 + hash(i * 3.7) * 40);
          speck(PU_X + 46 + Math.cos(a) * r,
              PU_Y - 6 + Math.sin(a) * r * .72 - sd * 26,
              3.0 - sd * 1.3, '#F4FBFF', .2);
        }
      }
      // 涟漪：三圈，一圈比一圈淡、慢
      for (let i = 0; i < 3; i++) {
        const rr = clamp((k - i * .17) * 1.28);
        if (rr <= 0) continue;
        paint(ellPts(PU_X + 46, PU_Y, 26 + rr * 152, 6 + rr * 30, 18, .5),
              { wash: '#FFFFFF', washOp: 74 * (1 - rr) * (1 - i * .18), tex: .12, ink: null });
      }
      glow(PU_X + 46, PU_Y - 12, 168, '#FFEAC0', .26 * (1 - k * .45));
      flash(.20 * clamp(1 - Math.abs(lt - IMP_T) / .30), '#FFF8EA');
    }

    // ---------------- 水洼里的太阳升起来 ----------------
    if (riseK > 0) {
      const e = ease(riseK);
      const sx = lerp(PU_X + 52, SUN_X, e);
      const sy = lerp(PU_Y - 10, SUN_Y + 46, e);
      glow(sx, sy, 300 + 230 * e, '#FFE0AC', .30 * (1 - .22 * e));
      paint(ellPts(sx, sy, 50 + 44 * e, 42 + 34 * e, 14, .8),
            { wash: '#FFF0CE', washOp: 205 * Math.min(1, riseK * 1.6), tex: .3, ink: null });
      if (e > .55) {
        for (let i = 0; i < 4; i++) {
          const a = .22 + i * .17;
          pen([[sx + Math.cos(a) * 70, sy + Math.sin(a) * 70],
               [sx + Math.cos(a) * (150 + 60 * e), sy + Math.sin(a) * (150 + 60 * e)]],
              2.0, '#FFF3D8', 'inkfine', .3);
        }
      }
    }

    // ---------------- 淡成纸（留一点画面，最后一帧不空） ----------------
    const fade = clamp(seg(lt, dur - 2.9, dur - .22));
    if (fade > 0) flash(.58 * fade * fade, '#F4ECDC');

    camEnd();
  }]]);
})();
