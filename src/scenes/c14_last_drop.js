// S14  218.00–235.42  空街，一滴水
// 没有歌词。天亮了，街是空的：长椅上是那把粉伞和一副耳机。
// 屋檐落下一滴水，砸进水洼；水面晃开，太阳从水洼里升起来，最后淡成纸。
// 这一镜是全片最后一镜，最后一帧必须能"停住"：构图稳定、干净、不空。
(() => {
  const T0 = 218.00;
  const BENCH = 1160;                    // 长椅
  const PU_X = 1080, PU_Y = 1016;        // 水洼
  const EAVE_X = 1084, EAVE_Y = 706;     // 屋檐滴水的位置
  const DROP_T = 9.90, IMP_T = 11.05;    // 脱手 / 落水
  const SUN_X = 1560, SUN_Y = 452;       // 最后的太阳

  // 本镜自己的关键帧插值（线性 + ease），不依赖引擎 kf 的签名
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

  shots([[T0, (t, lt, dur) => {
    // ---------------- 摄影机：极慢推近 → 停在水面 → 升起 ----------------
    // 最后一个关键帧在 16.8s，之后完全静止（最后半秒是真正"停住"的一帧）
    const cx = kf1(lt, [[0, 1240], [4.4, 1186], [9.0, 1092], [14.6, 1096], [16.8, 1148]]);
    const cy = kf1(lt, [[0, 700], [4.4, 726], [9.0, 848], [14.6, 856], [16.8, 706]]);
    const z  = kf1(lt, [[0, .96], [4.4, 1.10], [9.0, 2.08], [14.6, 2.14], [16.8, 1.12]]);
    camBegin(cx, cy, z);

    const warmK = clamp(seg(lt, 3.4, 13.2));   // 天一点点亮起来
    const riseK = clamp(seg(lt, 12.6, 16.9));  // 镜头从水洼升到天上

    // ---------------- 天亮后的空街 ----------------
    if (!plate('street:dawn', -140, -140, 2220, 1360, () => streetBody('dawn'))) streetBody('dawn');
    // 只有两块大 fill（天光 / 地平线暖带），不再整屏重画
    paint(rectPts(-200, -200, W + 400, 660),
          { fill: '#AEC4D4', fillOp: 34 + 14 * warmK, bleed: .98, tex: .7, ink: null });
    paint(rectPts(-200, 336, W + 400, 176),
          { fill: '#F6DCB4', fillOp: 96 + 40 * warmK, bleed: .98, tex: .7, ink: null });
    streetLights(t, 'dawn', { lampOn: false });
    bench(t, 'dawn');
    puddle(t, PU_X, PU_Y, 300, 'dawn');
    mistBand(t, 906, '#E4ECEE', 22);
    // 太阳只在这一镜的结尾出现
    glow(SUN_X, SUN_Y - 30 * riseK, 380 + 300 * riseK, '#FFD9A0', .16 + .12 * riseK);

    // ---------------- 长椅上的伞和耳机 ----------------
    umbrellaClosed(t, BENCH - 88, 866, 126, Math.PI + .07, '#D98D9C');
    earphone(t, BENCH - 196, 870, 21, { col: '#EFE4D0', rot: -.3, sag: 40 });
    earphone(t, BENCH + 34, 876, 17, { col: '#EFE4D0', rot: .4, sag: 26 });
    // 伞面上还挂着的水珠（雨刚停，这是全片最后一处水）
    for (let i = 0; i < 6; i++) {
      const a = -1.30 + i * .19;
      blob(BENCH - 88 + Math.cos(a) * 54, 866 - Math.sin(a) * 106, 2.8 + hash(i) * .8, 4.0,
           '#EAF4FA', 185, 8, .2);
    }

    // ---------------- 屋檐的水一滴一滴积起来 ----------------
    if (lt < DROP_T - .12) {
      const b = frac(t * .55);
      blob(EAVE_X, EAVE_Y + b * b * 44, 2.0 + b * 3.0, 2.8 + b * 4.6, '#EAF6FD', 205, 8, .15);
    }

    // ---------------- 那一滴：从屋檐掉下来 ----------------
    if (lt >= DROP_T && lt < IMP_T) {
      const k = clamp(seg(lt, DROP_T, IMP_T));
      const dy = EAVE_Y + k * k * (PU_Y - 26 - EAVE_Y);
      // 水滴本体：上尖下圆，一道亮边 —— 这一镜的主角
      paint(ellPts(EAVE_X, dy, 7.6, 9.8, 12, .4, 0),
            { wash: '#EAF6FF', washOp: 232, fill: '#FFFFFF', fillOp: 120,
              tex: .15, ink: '#8FA6B4', sw: .8, br: 'inkfine' });
      glow(EAVE_X, dy, 46, '#FFF2D2', .34);
      // 拖尾（越掉越快，丝越长）
      pen([[EAVE_X, dy - 26 - k * 22], [EAVE_X, dy - 8]], 1.6, '#EAF6FF', 'inkfine', .3);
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
          const x = PU_X + 4 + Math.cos(a) * r;
          const y = PU_Y - 6 + Math.sin(a) * r * .72 - sd * 26;
          blob(x, y, 3.2 - sd * 1.4, 3.8 - sd * 1.6, '#F4FBFF', 210 * (1 - sd), 8, .15);
        }
      }
      // 涟漪：三圈，一圈比一圈淡、慢
      for (let i = 0; i < 3; i++) {
        const rr = clamp((k - i * .17) * 1.28);
        if (rr <= 0) continue;
        paint(ellPts(PU_X + 4, PU_Y, 26 + rr * 152, 6 + rr * 30, 18, .5),
              { wash: '#FFFFFF', washOp: 76 * (1 - rr) * (1 - i * .18), tex: .12, ink: null });
      }
      glow(PU_X + 4, PU_Y - 12, 168, '#FFEAC0', .26 * (1 - k * .45));
      // 入水那一下的反光
      flash(.20 * clamp(1 - Math.abs(lt - IMP_T) / .30), '#FFF8EA');
    }

    // ---------------- 水洼里的太阳升起来 ----------------
    if (riseK > 0) {
      const e = ease(riseK);
      const sx = lerp(PU_X + 6, SUN_X, e);
      const sy = lerp(PU_Y - 10, SUN_Y + 46, e);
      // 先是水面上的一团倒影，然后被镜头带上天
      glow(sx, sy, 300 + 230 * e, '#FFE0AC', .30 * (1 - .22 * e));
      paint(ellPts(sx, sy, 50 + 44 * e, 42 + 34 * e, 14, .8),
            { wash: '#FFF0CE', washOp: 205 * Math.min(1, riseK * 1.6), tex: .3, ink: null });
      // 最后是几道很短的光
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
