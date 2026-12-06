// S1  0:00–0:12.3  雨窗
// reads：雨在玻璃上流 → 人影站在窗前（背影）→ 左手贴上玻璃，掌印在雾里洇开 → 转身，脸先是空的，然后定了 →
//        走到门边，把靠着的粉伞提起来。
// 镜头：玻璃特写 1.62× → 拉到 1.0×（他站在窗前）→ 贴玻璃时微推 → 转身时推进到脸（有效 u≈55）→
//       拉回全景、摇到门口，看他拿伞。
// 世界坐标：窗洞 548..1260（玻璃 566..1242 × 146..806，窗台 800..840），桌 1320..1588，门 1608..1872，地面 980。
(() => {
  const T0 = 0;

  const GX = 870, GY = 980, GU = 34;      // 他：世界 x / 脚 / 单位（站得比 c02 的小一点，因为要看见整个房间）
  const ARM = 1.14;                        // 贴玻璃那只手抬到的角度（1.57 = 竖直向上）

  // 手贴到玻璃上的落点：qback + flip，只有近侧那条 L 臂抬起来（根部 4.7u，臂长 2.2u）。
  // clawd 会把整只身体按 sq 压缩、按 dy 抬起来，所以算落点时要跟着乘 (1+sq*.6) / (1-sq)，
  // sq/dy 取按玻璃那段的平均值（sad 的呼吸），否则掌印会比手低十几像素。
  const PR_SQ = .085, PR_DY = -.15;
  const handX = GX - ((4.7 + .55 * clamp((ARM - .7) / .9)) * GU + 2.2 * GU * Math.cos(ARM)) * (1 + PR_SQ * .6);
  const handY = GY + PR_DY * GU - (4.5 * GU + 2.2 * GU * Math.sin(ARM)) * (1 - PR_SQ);

  // 门边靠着的粉伞：手柄 (1643,812) 正好是他站定后右手的位置（view q，右手根 5u + 臂 2.2u*cos(.2)），
  // 所以拿伞时只有 rot 在变，手柄一动不动，没有位移跳变。
  const UMB_X = 1643, UMB_Y = 812, UMB_R = 2.4985;   // 1.42*s*cos(2.4985) = 168 → 伞尖落在地面 980
  const HAND_R = 5 * GU + 2.2 * GU * Math.cos(.2);   // 右手（view q）离身体中心的水平距离 = 243

  shots([[T0, (t, lt, dur) => {
    // ---------- 镜头 ----------
    let cx = 900, cy = 370, z = 1.62;
    if (lt < 3.0) {                                   // 雨打玻璃：贴着看
      const k = ease(lt / 3);
      z = lerp(1.62, 1.38, k); cx = lerp(900, 912, k); cy = lerp(370, 400, k);
    } else if (lt < 5.4) {                            // 拉开：原来他一直站在窗前
      const k = ease((lt - 3) / 2.4);
      z = lerp(1.38, 1.0, k); cx = lerp(912, 960, k); cy = lerp(400, 548, k);
    } else if (lt < 7.6) {                            // settle 在他的背影上
      const k = ease((lt - 5.4) / 2.2);
      z = lerp(1.0, 1.05, k); cx = lerp(960, 930, k); cy = lerp(548, 560, k);
    } else if (lt < 8.9) {                            // 手按上去：轻轻往前推
      const k = ease((lt - 7.6) / 1.3);
      z = lerp(1.05, 1.12, k); cx = lerp(930, 940, k); cy = lerp(560, 578, k);
    } else if (lt < 9.5) {                            // 转身的同时推成特写，让脸占满
      const k = ease((lt - 8.9) / .6);
      z = lerp(1.12, 1.62, k); cx = lerp(940, GX, k); cy = lerp(578, 800, k);
    } else if (lt < 10.35) {                          // 停一下：空脸 → 定了
      const k = ease((lt - 9.5) / .85);
      z = lerp(1.62, 1.60, k); cx = lerp(GX, GX + 4, k); cy = lerp(800, 797, k);
    } else if (lt < 11.45) {                          // 拉回去，跟着他往门走
      const k = ease((lt - 10.35) / 1.1);
      z = lerp(1.60, 1.05, k); cx = lerp(GX + 4, 1230, k); cy = lerp(797, 612, k);
    } else {                                          // 停在门口，看他拿伞
      const k = ease((lt - 11.45) / .85);
      z = lerp(1.05, 1.0, k); cx = lerp(1230, 1400, k); cy = lerp(612, 630, k);
    }
    camBegin(cx, cy, z);

    // ---------- 房间 ----------
    if (!plate('room', -200, -200, 2800, 1500, () => roomBody())) roomBody();
    roomLights(t);
    roomItems(t);
    glassRain(t, 566, 146, 1242, 806);

    // 玻璃上一块早先呼的雾，慢慢洇开、再散掉（在他右上方，不挡人）
    const fogK = clamp((lt - 3.2) / 2.2) * clamp((11.6 - lt) / 3.4);
    if (fogK > .01) {
      blob(1132, 626, 74 + 9 * (lt - 3.2), 88, '#BFD4E6', 6 + 10 * fogK, 18, .15);
      blob(1116, 664, 24, 20, '#CFE0EC', 6 * fogK, 12, .1);
    }

    // 手掌印：正好落在手的落点上（画在他之前——他在玻璃前面，印在玻璃上）
    if (lt > 7.35 && lt < 11.4) {
      const k = clamp((lt - 7.35) / .55) * clamp((11.4 - lt) / 1.8);
      blob(handX, handY + 4, 32, 36, '#CFE0EC', 14 * k, 16, .1);              // 掌
      for (let i = 0; i < 3; i++) {                                           // 三根指头
        blob(handX - 22 + i * 22, handY - 24 - Math.abs(i - 1) * 5, 10, 25, '#D6E4EE', 11 * k, 12, .1);
      }
      blob(handX - 2, handY + 54, 9, 24, '#CFE0EC', 7 * k, 10, .1);           // 往下抹的一道
    }

    // ---------- 他 ----------
    const st = stroll(t, 10.30, 11.36, GX, 1400, GU);
    const hx = lt < 10.30 ? GX : st.x;
    let pose;
    if (lt < 9.0) {
      // 背影：左手从身侧慢慢抬起来贴上玻璃，肩一沉
      const reach = ease(seg(lt, 6.35, 7.45));
      pose = { view: 'qback', flip: true, aL: lerp(-.72, ARM, reach),
               dy: -.10 - .10 * Math.abs(Math.sin(bpOf(t) * Math.PI)) };
    } else if (lt < 9.72) {
      pose = Object.assign(turn(t, 9.0, 9.72, .625, 1.0),
                           { aL: lerp(ARM, .2, ease(seg(lt, 9.0, 9.5))) });
    } else if (lt < 10.30) {
      pose = { view: 'front', flip: false, aL: .2 };
    } else if (lt < 10.62) {
      // 转身往门口：front → q，再迈步
      const sw = Math.sin(bpOf(t) * Math.PI) * ease(seg(lt, 10.30, 10.85));
      pose = Object.assign({}, st, turn(t, 10.30, 10.60, 1.0, 1.125), { aL: .2 + .45 * sw, aR: .2 - .3 * sw });
    } else if (lt < 11.36) {
      const sw = Math.sin(bpOf(t) * Math.PI) * ease(seg(lt, 10.30, 10.85));
      pose = Object.assign({}, st, { view: 'q', flip: false, aL: .2 + .45 * sw, aR: .2 - .3 * sw });
    } else {
      pose = Object.assign({}, st, { view: 'q', flip: false, aL: .45, aR: .2 });   // 站定，右手在伞柄上
    }
    // 情绪用 emotions 演：转身后先是空（sad），10.0 才定下来（determined）。
    // 颜色交回 him（night 光），不然 emotions 的 tint 会在换情绪的瞬间变色pop。
    const face = emotions(t, [[0, 'sad', { emote: null }], [10.0, 'determined', { emote: null }]]);
    delete face.col; delete face.dk; delete face.lt;
    face.tint = null; face.tintK = 0;
    him(hx, GY, GU, t, { light: 'night', face, pose });

    // ---------- 粉伞（门边）----------
    // 11.34 他走到，抓住手柄；11.82 提起来。手柄钉在右手位置，只有角度在变。
    const grab = clamp((lt - 11.34) / .48);
    const rot = lerp(UMB_R, .2, backOut(ease(grab)));
    const ux = lerp(UMB_X, st.x + HAND_R, ease(grab));
    const uy = lerp(UMB_Y, UMB_Y + (st.dy || 0) * GU, ease(grab));
    umbrellaClosed(t, ux, uy, 148, rot, XC.pink);

    camEnd();

    // 从深蓝黑里 iris 打开（整支片子的第一个画面）
    if (lt < .62) iris(960, 540, lerp(.5, 1560, easeIn(lt / .62)), PAL.ink);
  }]]);
})();
