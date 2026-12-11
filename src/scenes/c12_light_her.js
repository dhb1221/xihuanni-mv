// S12  2:54.01–3:17.50  光里的她（最后一遍副歌）
// 歌词：喜欢你 那双眼动人 / 笑声更迷人 / 愿再可 轻抚你 / 那可爱面容 / 挽手说梦话 / 像昨天 你共我
// reads：天亮前街上只有灯的光 → 金色光点从灯下聚成她 → 他走近、她笑 →
//        他的手贴上她的脸（轻抚那可爱面容）→ 手滑下来扣在一起（挽手说梦话）→
//        她后退一步笑着 → 化成上升的光点 → 他一个人站着、睁着眼、笑里有泪 → 光漫成晨白。
// 承接：c11 他坐长椅仰头、雨变细 → 这里雨已经停了，没有雨，只有上升的金尘；出到 c13 清早的空街。
(() => {
  const T0 = 174.01;
  const G = 980;                     // 地面线
  const UX = 30;                     // 人物单位：一个镜头里不变，靠近靠摄影机推
  const HIM_X = 1135, HER_X = 1435;  // 两人相距 300（正好一个手臂 + 一个身体），他的手刚好够到她的脸
  const HIP_X = HIM_X + 4.9 * UX, HIP_Y = G - 4.5 * UX;   // 他的肩（手臂枢轴）≈ (1282, 845)
  // 手的位置直接给世界坐标，不再跟 clawd 的手臂角度算（否则引擎画的手臂 + 我画的手掌会叠成“木槌”）
  // 她的脸中心≈1390、眼≈800、嘴≈851：手掌放 (1348, 830)，在眼睛底下 30、嘴左边 42，两样都不挡
  const CHEEK_X = HER_X - 2.90 * UX, CHEEK_Y = G - 5.00 * UX;
  const JOIN_X = HER_X - 3.55 * UX, JOIN_Y = G - 3.20 * UX;
  const A_DOWN = -1.32;              // 手臂自然下垂（抬手的动作我自己画，只让肩稍微动一下）
  const A_REACH = -1.02;             // 伸手时肩端抬一点

  // 摄影机关键帧：一条连续的曲线，段和段之间不跳
  function kf1(lt, pts) {
    if (lt <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (lt < pts[i][0]) {
        const k = (lt - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
        return lerp(pts[i - 1][1], pts[i][1], ease(k));
      }
    }
    return pts[pts.length - 1][1];
  }

  // ---------------- 他的手：贴在她脸上（画在她之后，才压得住她的脸） ----------------
  function handOnCheek(px, py, u, k, sx, sy) {
    if (k <= .06) return;
    const g = .62 + .38 * clamp(k);
    // 整条前臂：肩端 → 肘 → 手背，一段渐细的带子（不是"细棍 + 圆球"，那就成木槌了）
    const elx = lerp(sx, px, .52) + u * .10, ely = lerp(sy, py, .52) + u * .55;
    paint(ribbon([[sx, sy], [elx, ely], [px - u * .24, py + u * .22]], u * .62, u * .44),
          { wash: '#C1846F', washOp: 245 * clamp(k * 2), fill: '#AE6A52', fillOp: 60 * clamp(k * 2),
            tex: .28, ink: '#4A2A22', sw: 1.5, br: 'ink', curv: .5 });
    // 手掌：斜着贴在她的颧骨上
    paint(ellPts(px, py, u * .60 * g, u * .46 * g, 12, .5, -.42),
          { wash: '#C98F72', washOp: 240 * clamp(k * 2), fill: '#AE6A52', fillOp: 90 * clamp(k * 2),
            tex: .28, ink: '#4A2A22', sw: 1.5, br: 'ink', curv: .7 });
    // 四指：顺着她的脸颊向右上散开，指间留缝 —— 这一下要读成"手在摸她的脸"
    const FA = [-.62, -.26, .10, .44], FL = [.42, .56, .52, .38];
    for (let i = 0; i < 4; i++) {
      const a = FA[i], l = u * FL[i] * g;
      const bx = px + Math.cos(a) * u * .42, by = py + Math.sin(a) * u * .34;
      pen([[bx, by],
           [bx + Math.cos(a - .20) * l * .55, by + Math.sin(a - .20) * l * .55],
           [bx + Math.cos(a + .16) * l, by + Math.sin(a + .16) * l]],
          u * .12, '#AE6A52', 'ink', .9);
    }
    // 拇指：压在她的下颌边上
    pen([[px - u * .34, py + u * .18], [px - u * .52, py + u * .44], [px - u * .40, py + u * .66]],
        u * .145, '#C1846F', 'ink', .9);
  }

  // ---------------- 扣在一起的手 ----------------
  function handJoin(px, py, u, k, herEdge) {
    if (k <= .08) return;
    const g = .40 + .60 * clamp(k);
    // 她的手臂从身体边上过来
    pen([[herEdge - u * .2, py + u * 1.6], [herEdge - u * .5, py + u * .9], [px + u * .1, py - u * .05]],
        u * .26 * g, '#E8B396', 'ink', .6);
    // 他的手（下面）
    paint(ellPts(px - u * .06, py + u * .10, u * .56 * g, u * .44 * g, 12, 1.2, -.25),
          { wash: '#C98F72', washOp: 240 * clamp(k * 2), fill: '#AE6A52', fillOp: 80 * clamp(k * 2),
            tex: .3, ink: '#4A2A22', sw: 1.5, br: 'ink' });
    // 她的手背（上面）
    paint(ellPts(px + u * .10, py - u * .06, u * .52 * g, u * .40 * g, 12, 1.1, .3),
          { wash: '#F3C6AA', washOp: 240 * clamp(k * 2), fill: '#CE9078', fillOp: 70 * clamp(k * 2),
            tex: .3, ink: '#4A2A22', sw: 1.4, br: 'ink' });
    // 她的手指扣在外面
    if (k > .5) {
      for (let i = 0; i < 3; i++) {
        pen([[px - u * .1, py + u * (.06 + i * .12)], [px + u * (.34 + i * .02), py + u * (.02 + i * .13)]],
            u * .12 * g, '#E8B396', 'ink', .7);
      }
    }
  }

  shots([[T0, (t, lt, dur) => {
    // ---------------- 摄影机 ----------------
    // 构图：两个人整体偏左，右边留给路灯和它的光锥（灯头要在画里，所以 z 压到 1.02）
    const cxShift = kf1(lt, [[0, 120], [9.4, 120], [12.8, 74], [15.2, 72], [18.4, 104], [23.5, 112]]);
    const cx = cxShift + kf1(lt, [[0, 1288], [3.4, 1296], [6.6, 1304], [9.4, 1316], [12.8, 1338],
                                  [15.2, 1342], [18.4, 1308], [20.2, 1306], [23.5, 1294]]);
    const cy = kf1(lt, [[0, 712], [3.4, 716], [6.6, 726], [9.4, 764], [12.8, 800],
                        [15.2, 802], [18.4, 786], [20.2, 788], [23.5, 816]]);
    const z  = kf1(lt, [[0, 1.02], [3.4, 1.04], [6.6, 1.10], [9.4, 1.28], [12.8, 1.62],
                        [15.2, 1.64], [18.4, 1.32], [20.2, 1.30], [23.5, 1.10]]);
    camBegin(cx, cy, z);

    // ---------------- 世界：天亮前，整条街只剩灯的光 ----------------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night', { lampOn: true });
    bench(t, 'night');
    puddle(t, 1090, 1016, 300, 'night');

    // 光的颜色一层层走：夜蓝 → 青 → 金 → 晨白
    const goldK = clamp(seg(lt, 1.2, 10.6));    // 暖金从灯下漫开
    const dawnK = clamp(seg(lt, 15.8, 22.6));   // 天边一线青，慢慢变宽
    const warmK = clamp(seg(lt, 9.0, 21.6));    // 太阳快出来，整片暖起来
    const veilK = clamp(seg(lt, 22.2, 23.49));  // 最后漫成晨白

    // 天边一线青（呼应 c11 结尾那道天光）
    if (dawnK > 0) {
      for (let i = 0; i < 2; i++) {
        blob(1300, 432 - i * 30, 620 + i * 220, 46 + i * 34 + 54 * dawnK,
             i ? '#C8D3CD' : '#8CA3B4', 30 + 34 * dawnK, 10, .8);
      }
      glow(1300, 470, 980, '#DDE4D8', .12 * dawnK);
    }
    // 灯的暖光：灯罩、光团、地面
    glow(ST.lampX, 372, 660, '#FFC079', .12 + .10 * goldK);
    glow(ST.lampX, 950, 470, '#FFD08A', .10 + .16 * goldK);
    paint(rectPts(-240, -240, W + 480, H + 480),
          { fill: '#FFD9A8', fillOp: 10 * goldK + 26 * warmK * warmK, bleed: .98, tex: .58, ink: null });

    // 灯下上升的金尘（不是雨：雨已经停了）
    const dustK = clamp(seg(lt, .5, 5.0));
    let dustN = 24;
    if (lt > 19.6) dustN = 24 + Math.round(26 * clamp(seg(lt, 19.6, 22.4)));
    for (let i = 0; i < dustN; i++) {
      const sd = i * 1.77 + 3.3;
      const f = frac(t * (.075 + hash(sd) * .075) + hash(sd * 2.1));
      const x = ST.lampX - 210 + hash(sd * 3.7) * 420 + Math.sin(f * 6.283 + i) * 16;
      const y = 1020 - f * (540 + hash(sd * 5.3) * 280);
      const a = Math.sin(f * Math.PI);
      paint(ellPts(x, y, 2.2 + hash(sd * 7.1) * 3.2, 2.0 + hash(sd * 9.3) * 2.8, 7, .5, f * 3),
            { wash: '#FFE7BC', washOp: 210 * a * dustK, tex: .2, ink: null });
    }

    // ---------------- 她：金光先在灯下聚成一团，再聚成她 ----------------
    const gather = clamp(seg(lt, 2.3, 3.80));
    if (gather > 0 && gather < 1) {
      for (let i = 0; i < 44; i++) {
        const sd = i * 2.31 + 7.7;
        const a0 = hash(sd) * TAU;
        const r0 = 110 + hash(sd * 3.3) * 320;
        const sx = HER_X + Math.cos(a0) * r0 * .85;
        const sy = 800 + Math.sin(a0) * r0 * 1.35;
        const tx = HER_X + (hash(sd * 5.1) - .5) * 8.4 * UX;
        const ty = G - 7.6 * UX + hash(sd * 7.9) * 6.2 * UX;
        const e = ease(gather);
        paint(ellPts(lerp(sx, tx, e), lerp(sy, ty, e), 5, 4.6, 8, .6),
              { wash: i % 3 ? '#FFE3B4' : '#FFF2D8', washOp: 235, tex: .25, ink: null });
      }
      glow(HER_X, 810, 240 * gather, '#FFE4B8', .30 * (1 - gather * .45));
    }
    const herOn = lt >= 3.72;
    const herBody = herOn && lt < 21.5;

    // ---------------- 他：走进来、停住、抬手 ----------------
    const walkIn = stroll(t, T0 + .4, T0 + 3.2, 934, 1070, UX);
    const walkUp = stroll(t, T0 + 4.9, T0 + 6.5, 1070, HIM_X, UX);
    let hx = HIM_X, hwalk = 0;
    if (lt < 3.2) { hx = walkIn.x; hwalk = walkIn.walk; }
    else if (lt < 4.9) { hx = 1070; }
    else if (lt < 6.5) { hx = walkUp.x; hwalk = walkUp.walk; }

    const raiseK = ease(seg(lt, 12.5, 13.7));   // 手抬起来
    const slideK = ease(seg(lt, 15.5, 16.7));   // 手从脸滑到牵手
    const dropK = ease(seg(lt, 20.7, 22.2));    // 手放下
    // 引擎画的手臂只跟着肩动一点点；真正的手臂+手由我自己画（两条叠一起会变“木槌”）
    let aR = lerp(A_DOWN, A_REACH, raiseK * (1 - dropK));
    aR = lerp(aR, A_DOWN, slideK);

    let hEyes = 'look', hMouth = 'flat', hLookX = .3, hLookY = .45, hBlush = .1, hEmo = 'hopeful', hSq = 0;
    if (lt < 3.4) { hEyes = 'sad'; hMouth = 'flat'; hLookX = .15; hLookY = .5; }
    else if (lt < 6.5) { hEyes = 'wide'; hMouth = 'O'; hLookX = .75; hLookY = -.25; hBlush = .18; }
    else if (lt < 9.4) { hEyes = 'happy'; hMouth = 'smile'; hBlush = .32; hLookY = -.1; hEmo = 'happy'; }
    else if (lt < 12.4) { hEyes = 'wide'; hMouth = 'O'; hBlush = .38; hLookY = -.15; hEmo = 'happy'; }
    else if (lt < 15.4) { hEyes = 'teary'; hMouth = 'smile'; hBlush = .42; hSq = .1; hEmo = 'happy'; }
    else if (lt < 20.4) { hEyes = 'happy'; hMouth = 'grin'; hBlush = .34; hLookY = -.1; hEmo = 'happy'; }
    else { hEyes = 'teary'; hMouth = 'smile'; hBlush = .28; hLookX = .55; hLookY = -.5; hEmo = 'happy'; }
    const hPose = { view: 'q', flip: false, walk: hwalk, dy: .01 };
    if (lt > 6.5) { hPose.aR = aR; hPose.aL = -1.24 + .10 * Math.sin(t * 1.3); }

    him(hx, G, UX, t, {
      light: 'night', emo: hEmo,
      pose: hPose,
      face: { eyes: hEyes, mouth: hMouth, lookX: hLookX, lookY: hLookY, blush: hBlush, squint: hSq },
    });

    // ---------------- 她 ----------------
    const backK = ease(seg(lt, 19.0, 20.1));      // 后退一步
    const herX = HER_X + 22 * backK;
    const herEdge = herX - 5 * UX;

    if (herBody) {
      const laugh = clamp(seg(lt, 7.0, 7.4)) * (1 - clamp(seg(lt, 8.4, 8.9)));
      const talk = .5 + .5 * Math.sin(t * 7.6);
      let eEyes = 'shine', eMouth = 'grin', eLookX = -.55, eLookY = -.05, eBlush = .5, eEmo = 'happy', eSq = 0;
      if (lt < 5.4) { eEyes = 'shine'; eMouth = 'smile'; eLookY = .3; eBlush = .35; }
      else if (lt < 7.0) { eEyes = 'shine'; eMouth = 'grin'; eBlush = .5; }
      else if (lt < 9.2) { eEyes = laugh > .4 ? 'closed' : 'shine'; eMouth = laugh > .4 ? 'laugh' : 'grin'; eBlush = .6; }
      else if (lt < 12.4) { eEyes = 'shine'; eMouth = 'grin'; eBlush = .55; eSq = .1; }
      else if (lt < 16.6) { eEyes = 'closed'; eMouth = 'smile'; eBlush = .62; eSq = .15; }   // 手贴上脸：闭眼
      else if (lt < 19.2) { eEyes = talk > .55 ? 'closed' : 'happy'; eMouth = talk > .55 ? 'open' : 'smile'; eBlush = .55; }  // 说梦话
      else { eEyes = 'closed'; eMouth = 'grin'; eBlush = .55; eLookY = -.1; }
      if (lt > 20.2) { eEyes = 'closed'; eMouth = 'smile'; eBlush = .4; }

      const lean = ease(seg(lt, 13.2, 15.0)) * (1 - ease(seg(lt, 16.0, 17.0)));  // 她往他手心偏
      her(herX, G, UX, t, {
        light: 'night', emo: eEmo,
        pose: {
          view: 'q', flip: true, aL: -1.30 - .1 * Math.sin(t * 1.1), aR: -1.36,
          dy: -.015 - .02 * laugh - .01 * lean,
          rot: -.03 * lean - .02 * (1 - lean) * backK,
        },
        face: { eyes: eEyes, mouth: eMouth, lookX: eLookX, lookY: eLookY, blush: eBlush, squint: eSq },
      });
      // 她"聚成"的那一瞬用一团光接住，避免身体凭空出现
      const born = clamp(1 - Math.abs(lt - 3.72) / .46);
      if (born > 0) {
        glow(HER_X, 830, 200 + 210 * born, '#FFEAC4', .55 * born);
        flash(.28 * born, '#FFF2DC');
      }
      // 路灯的暖光落在她脸上（glow 是加色，不会把皮肤调绿）
      const warmF = clamp(seg(lt, 6.0, 9.4)) * (1 - clamp(seg(lt, 18.6, 20.2)));
      if (warmF > 0) glow(herX - 1.0 * UX, G - 6.0 * UX, 120 + 70 * warmF, '#FFD7A2', .13 * warmF);
    }

    // ---------------- 他的手：贴脸 → 滑下来 → 扣在一起 ----------------
    if (lt >= 12.4 && lt < 20.9) {
      const cheek = ease(seg(lt, 12.9, 13.8));
      const hold = ease(seg(lt, 16.1, 17.0));
      if (lt < 17.4) handOnCheek(CHEEK_X, CHEEK_Y, UX, cheek * (1 - hold), HIP_X, HIP_Y);
      if (lt >= 16.65) handJoin(JOIN_X, JOIN_Y, UX, hold, herEdge);
    }

    // ---------------- 她化成上升的光点，然后不再画她 ----------------
    if (lt >= 19.6) {
      const k = clamp(seg(lt, 19.6, 23.2));
      for (let i = 0; i < 78; i++) {
        const sd = i * 3.1 + 11.3;
        const bx = herX - 4.6 * UX + hash(sd) * 9.2 * UX;
        const by = G - 7.9 * UX + hash(sd * 2.3) * 6.6 * UX;
        // 从脚往头散：贴着地面的先散，越高的越晚
        const th = (G - by) / (7.9 * UX);
        const r0 = clamp((k - th * .58) * 2.6);
        if (r0 <= 0) continue;
        const rise = clamp(r0) * (150 + hash(sd * 5.7) * 300);
        const px = bx + Math.sin(r0 * 3 + i) * 26 + r0 * 60 * (hash(sd * 2.9) - .5);
        const py = by - rise;
        paint(ellPts(px, py, 3.6 + hash(sd * 7.3) * 8, 3.4 + hash(sd * 8.1) * 7, 8, clamp(r0) * 2),
              { wash: i % 3 ? '#FFE0A6' : '#FFEFCF', washOp: 225 * (1 - clamp(r0) * .4), tex: .25, ink: null });
      }
      // 她消失的那一瞬：一团亮光盖住"停止画她"这一帧
      const burst = clamp(1 - Math.abs(lt - 21.5) / .75);
      if (burst > 0) {
        glow(herX, 800 - 60 * clamp((lt - 21.5) / .6), 300 + 260 * burst, '#FFF3DC', .55 * burst);
        glow(herX, 830, 170 + 140 * burst, '#FFFFFF', .30 * burst);
      }
      glow(herX, 760 - 180 * clamp(seg(lt, 19.6, 23.2)), 400, '#FFDFAC', .20 * clamp(seg(lt, 19.6, 22.4)));
    }

    // 光从地面上漫起来，把整个画面推向晨白
    if (warmK > 0) glow(1300, 1060, 900, '#FFE9C4', .16 * warmK * warmK);
    if (lt > 21.0) {
      const e = clamp(seg(lt, 21.0, 23.49));
      paint(rectPts(-300, -300, W + 600, H + 600),
            { fill: '#FFEFD8', fillOp: 8 + 30 * e * e, bleed: .98, tex: .5, ink: null });
      glow(1300, 900, 1000, '#FFFFF4', .10 + .20 * e);
    }
    if (veilK > 0) flash(.42 * veilK * veilK, '#FFF6E8');

    camEnd();
  }]]);
})();
