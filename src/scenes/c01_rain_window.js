// S1  0:00–0:12.3  雨窗
// reads：雨打在玻璃上（小珠 + 细拖尾）→ 拉开：他站在窗前 45°、侧身看着外面的雨 → 抬手贴上玻璃，
//        掌印在雾里洇开 → 转身面对屋子（脸先是空的，然后定成一点决心）→ 走到门边，提起靠在那儿的粉伞。
// 镜头：玻璃特写 1.72× → 1.0×（房间全貌）→ 贴玻璃时微推 → 转身时推成 1.6×（有效 u≈57）→ 拉回、摇到门口。
// 世界：窗洞 548..1260（玻璃 566..1242 × 146..806，窗台 830），门 1600..1900，地面 y=1000。
// 这一镜自己画房间（不再用 roomBody 的 plate）：
//   · roomBody 里那 8 个 bokeh 用的是大 bleed 的多层椭圆，在深蓝底上会褪成一圈圈灰环 —— 像是霉斑；
//   · 房间这一镜只出现一次，自己画是平涂、每帧更便宜，也省掉 2800×1500 的烘焙（S1 之前是单帧最贵的镜头）。
(() => {
  const T0 = 0;

  const GX = 760, GY = 1000, GU = 42;     // 他站在窗的左半幅，侧身朝右、手往前贴到玻璃上
  const ARM = 1.15;                       // 贴玻璃那只手（右手）抬到的角度，1.57 = 竖直向上
  const PR_SQ = .085, PR_DY = -.12;       // 贴玻璃那段 sad 的呼吸量（用来算掌印落点）

  // view q 的右手指尖，相对 (X, Y) 的偏移。臂根在 5u 处（clawd 的 q 视图 R 臂 px=5），
  // 指尖再向外 2.2u；clawd 还会把整只身体按 sq 压扁、按 dy 抬起，所以也要跟着乘 (1+sq*.6) / (1-sq)。
  const handOff = (u, a, sq, dy) => {
    const k = .55 * clamp((Math.abs(a) - .7) / .9) * u;
    return [(5 * u + k + 2.2 * u * Math.cos(a)) * (1 + sq * .6),
            (-4.5 * u - 2.2 * u * Math.sin(a)) * (1 - sq) + dy * u];
  };

  // 掌印落点 = 他贴上玻璃那一刻的手
  const hp = handOff(GU, ARM, PR_SQ, PR_DY);
  const handX = GX + hp[0], handY = GY + hp[1];

  // 门边靠墙的粉伞：伞尖落在地面 y=1000，手柄正好是他伸手能抓到的地方
  const STOP = 1400;                       // 他走到的位置（伸手正好够到门边的伞）
  const UMB_S = 100, UMB_R = Math.PI - .22;   // 长 1.42*100=142：伞尖落地 y1000，柄在 872 等他抓
  const gh = handOff(GU, -.45, 0, 0);
  const UMB_X = STOP + gh[0], UMB_Y = GY + gh[1];

  shots([[T0, (t, lt, dur) => {
    // ---------- 镜头 ----------
    let cx = 905, cy = 470, z = 1.66;
    if (lt < 2.6) {                                  // 雨打在玻璃上：贴着看
      z = 1.72; cx = 905; cy = 470;
    } else if (lt < 5.4) {                           // 拉开：原来他一直站在窗前
      const k = ease((lt - 2.6) / 2.8);
      z = lerp(1.66, 1.0, k); cx = lerp(905, 960, k); cy = lerp(470, 580, k);
    } else if (lt < 7.2) {                           // settle 在他身上
      const k = ease((lt - 5.4) / 1.8);
      z = lerp(1.0, 1.12, k); cx = lerp(960, 800, k); cy = lerp(580, 650, k);
    } else if (lt < 8.6) {                           // 手按上去：轻轻往前推
      const k = ease((lt - 7.2) / 1.4);
      z = lerp(1.12, 1.2, k); cx = lerp(800, 812, k); cy = lerp(650, 690, k);
    } else if (lt < 9.6) {                           // 转身的同时推成近景，让脸占住
      const k = ease((lt - 8.6) / 1.0);
      z = lerp(1.2, 1.55, k); cx = lerp(812, 825, k); cy = lerp(690, 800, k);
    } else if (lt < 10.5) {                          // 停一下：空脸 → 定了
      const k = ease((lt - 9.6) / .9);
      z = 1.6; cx = lerp(825, 824, k); cy = 797;
    } else if (lt < 11.6) {                          // 拉回去，跟着他往门走
      const k = ease((lt - 10.5) / 1.1);
      z = lerp(1.6, 1.02, k); cx = lerp(824, 1330, k); cy = lerp(797, 655, k);
    } else {                                         // 停在门口，看他拿伞
      const k = ease((lt - 11.6) / .7);
      z = lerp(1.02, 1.0, k); cx = lerp(1330, 1400, k); cy = lerp(655, 645, k);
    }
    camBegin(cx, cy, z);

    // ---------- 房间：三层明度（墙最暗 / 地板中 / 地毯最亮），大平面一律 band() 平涂 ----------
    band(-320, -220, 2560, 806, '#171223', 255, .16);        // 墙
    band(-320, 546, 2560, 36, '#241E30', 255, .18);          // 踢脚
    band(-320, 582, 2560, 640, '#332A3E', 255, .16);         // 地板
    for (let i = 0; i < 4; i++) pen([[-240, 672 + i * 118], [2220, 672 + i * 118]], 1.5, '#2A2335', 'inkfine', .2);
    speck(250, 980, 130, '#5C4436', 0);                        // 落地灯在地板上留的一滩暖光
    glow(250, 946, 340, XC.lamp, .14);

    // ---------- 窗 ----------
    band(548, 128, 712, 700, '#0A1220', 255, .1);            // 窗洞
    band(566, 146, 676, 664, '#16243C', 255, .12);           // 玻璃
    glow(1150, 706, 210, XC.lamp, .15);                      // 街对面的一盏暖灯
    glow(742, 620, 140, XC.winCool, .07);
    band(566, 606, 676, 200, '#33425E', 70, .18);            // 玻璃下层的水雾

    // 玻璃上的雨：小珠子 + 六道细拖尾（dot/pen 走墨线，几乎不花时间；全部留在玻璃里）
    for (let i = 0; i < 30; i++) {
      const gx = 578 + hash(i * 3.1 + 1) * 652;
      const gy = 156 + frac(hash(i * 7.3 + 3) * 1.7) * 636;
      speck(gx, gy, 1.1 + hash(i * 5.7) * 1.4, '#A7C0D8', .7);
    }
    for (let i = 0; i < 6; i++) {
      const gx = 606 + hash(i * 2.7 + 5) * 600;
      const sp = 84 + hash(i * 4.3) * 70;
      const gy = 160 + frac(hash(i * 9.1) * 2.3 + t * .1) * (610 - sp);
      pen([[gx, gy], [gx + 1.6, gy + sp]], 1.2, '#AFC7DC', 'inkfine', .35);
      speck(gx + 1.6, gy + sp, 1.8, '#DCEAF2', .4);
    }

    // 掌印：画在他之前（他在玻璃前面），印在玻璃的雾上
    if (lt > 7.95 && lt < 11.4) {
      const k = clamp((lt - 7.95) / .35) * clamp((11.4 - lt) / 2.2);
      blob(handX, handY + 3, 30, 34, '#CFE0EC', 13 * k, 14, .08);
      for (let i = 0; i < 3; i++) {
        blob(handX - 20 + i * 20, handY - 26 - Math.abs(i - 1) * 5, 9, 22, '#D6E4EE', 10 * k, 10, .08);
      }
      blob(handX - 1, handY + 52, 8, 26, '#CFE0EC', 7 * k, 10, .08);
    }

    // 窗框与窗台
    paint(rectPts(536, 116, 736, 22), { wash: '#584A66', tex: .2, bleed: .04, ink: PAL.ink, sw: 2 });
    paint(rectPts(536, 804, 736, 26), { wash: '#584A66', tex: .2, bleed: .04, ink: PAL.ink, sw: 2 });
    paint(rectPts(536, 116, 22, 714), { wash: '#584A66', tex: .2, bleed: .04, ink: PAL.ink, sw: 2 });
    paint(rectPts(1250, 116, 22, 714), { wash: '#584A66', tex: .2, bleed: .04, ink: PAL.ink, sw: 2 });
    paint(rectPts(898, 146, 8, 658), { wash: '#4A3F58', tex: .2, bleed: .04, ink: null });
    paint(rectPts(566, 464, 676, 8), { wash: '#4A3F58', tex: .2, bleed: .04, ink: null });
    paint(rectPts(516, 830, 776, 24), { wash: '#4A3F58', tex: .2, bleed: .04, ink: PAL.ink, sw: 2 });   // 窗台板
    paint(rectPts(516, 854, 776, 12), { wash: '#332B44', tex: .2, bleed: .04, ink: null });
    // 窗帘
    paint([[470, 96], [548, 128], [560, 812], [462, 844]], { wash: '#4A3242', tex: .3, bleed: .05, ink: PAL.ink, sw: 2.2 });
    paint([[1338, 96], [1260, 128], [1248, 812], [1346, 844]], { wash: '#4A3242', tex: .3, bleed: .05, ink: PAL.ink, sw: 2.2 });

    // ---------- 家具（每件 1 笔 paint + 墨线，读得出是床 / 落地灯 / 门）----------
    paint(rectPts(-150, 748, 470, 160), { wash: '#3B2C42', tex: .25, bleed: .04, ink: PAL.ink, sw: 2.6 });      // 床
    paint(rectPts(-150, 704, 216, 60), { wash: '#6A5866', tex: .25, bleed: .04, ink: PAL.ink, sw: 2.2 });      // 枕头
    paint([[116, 714], [336, 748], [322, 900], [92, 900]], { wash: '#7A4552', tex: .25, bleed: .04, ink: PAL.ink, sw: 2.2 });  // 毯子
    pen([[244, 648], [244, 1004]], 7, '#4A3F58', 'ink', 0);                                                    // 落地灯杆
    paint([[196, 648], [296, 648], [276, 566], [216, 566]], { wash: '#F0AE62', tex: .25, bleed: .05, ink: PAL.ink, sw: 2.6 });   // 灯罩
    paint(rectPts(206, 1004, 76, 14), { wash: '#3A3350', tex: .2, bleed: .04, ink: PAL.ink, sw: 1.8 });        // 灯座
    glow(246, 604, 340, XC.lamp, .3);
    paint(rectPts(1600, 262, 300, 738), { wash: '#1D1730', tex: .25, bleed: .04, ink: PAL.ink, sw: 2.6 });      // 门
    paint(rectPts(1624, 288, 252, 292), { wash: '#161228', tex: .2, bleed: .04, ink: PAL.ink, sw: 1.8 });
    paint(rectPts(1624, 618, 252, 344), { wash: '#161228', tex: .2, bleed: .04, ink: PAL.ink, sw: 1.8 });
    speck(1854, 660, 7, '#F0D08A', 0);                                                                           // 门把
    paint(ellPts(900, 1058, 380, 64, 26), { wash: '#4A3A52', tex: .25, bleed: .06, ink: null });               // 地毯（最亮一层）
    // 窗台上的两样东西：杯子 + 一只耳机（得在画面里读得出来）
    paint(rrPts(586, 774, 46, 56, 7), { wash: '#8A5A50', tex: .3, bleed: .05, ink: PAL.ink, sw: 2.2 });        // 杯子
    pen([[632, 786], [652, 796], [652, 814], [632, 824]], 2.6, PAL.ink, 'ink', .5);                            // 杯把
    pen([[1150, 806], [1178, 826], [1206, 806]], 1.8, '#EFE4D0', 'inkfine', .4);                               // 耳机线
    speck(1148, 804, 9, '#3A3440', 0);                                                                           // 耳塞
    speck(1208, 804, 9, '#3A3440', 0);

    // ---------- 他 ----------
    const st = stroll(t, 10.42, 11.6, GX, STOP, GU);
    const hx = lt < 10.42 ? GX : st.x;
    const reach = ease(seg(lt, 6.9, 7.9));
    let pose;
    if (lt < 8.7) {
      // 站在窗前 45°：看着外面的雨，右手慢慢抬起来贴上玻璃
      pose = { view: 'q', flip: false, aR: lerp(-.55, ARM, reach), aL: -.30 + .05 * Math.sin(bpOf(t) * Math.PI),
               dy: -.08 - .05 * reach };
    } else if (lt < 9.55) {
      // 转身：q → front，手从玻璃上收回来
      const k = ease(seg(lt, 8.7, 9.55));
      pose = Object.assign(turn(t, 8.7, 9.55, .125, 0), { aR: lerp(ARM, -.30, k), aL: lerp(-.30, -.40, k) });
    } else if (lt < 10.42) {
      pose = { view: 'front', flip: false, aR: -.38, aL: -.45, dy: -.05 };
    } else if (lt < 11.55) {
      const sw = Math.sin(bpOf(t) * Math.PI) * ease(seg(lt, 10.42, 10.9));
      pose = Object.assign({}, st, { view: 'q', flip: false, aL: -.40 + .32 * sw, aR: -.45 - .22 * sw });
    } else if (lt < 12.06) {
      pose = { view: 'q', flip: false, aL: -.38, aR: lerp(-.45, -.62, ease(seg(lt, 11.55, 12.0))) };
    } else {
      pose = { view: 'q', flip: false, aL: -.34, aR: lerp(-.62, .5, ease(seg(lt, 12.06, 12.3))) };
    }
    // 情绪用 emotions 演（不许硬换 emo）：站在窗前是空的（sad），转身后 8.7 定成 determined。
    // 颜色交回 him（night 光），不然 emotions 的 tint 会在换情绪的瞬间把整只人变蓝。
    const face = emotions(t, [[0, 'sad', { emote: null }], [8.7, 'determined', { emote: null }]]);
    delete face.col; delete face.dk; delete face.lt;
    face.tint = null; face.tintK = 0;
    him(hx, GY, GU, t, { light: 'night', face, pose });

    // ---------- 门边靠墙的粉伞 ----------
    const grab = ease(seg(lt, 11.88, 12.04));
    const lift = ease(seg(lt, 11.98, 12.3));
    const go = handOff(GU, pose.aR ?? .2, face.sq || 0, pose.dy ?? 0);
    umbrellaClosed(t, lerp(UMB_X, hx + go[0], grab), lerp(UMB_Y, GY + go[1], grab),
      UMB_S, lerp(UMB_R, .18, lift), XC.pink);

    camEnd();

    // 从深蓝黑里 iris 打开（整支片子的第一个画面）
    if (lt < .62) iris(960, 540, lerp(.5, 1560, easeIn(lt / .62)), PAL.ink);
  }]]);
})();
