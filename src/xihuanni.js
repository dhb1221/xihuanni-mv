// xihuanni.js — 《喜欢你》的世界、角色、道具。
//
// 同一条海边老街，三种光：
//   night  雨夜：靛蓝/墨绿 + 暖钠灯 + 湿地反光
//   gold   记忆：琥珀/蜜桃 + 金尘 + 长影子（干、暖）
//   dawn   黎明：冷蓝泛金 + 街道渐干
// 左半边：她家（门 x 90..270）→ 矮墙与树（x 380..760）→ 小卖铺（x 760..1080）
// 右半边：海与天（缺口 x 1400..1700），右楼角 x 1700..1920
// 长椅 x 1170 附近（座面 y 878），路灯 x 1420（灯头 y 300），地面线 y 980

const XC = {
  nSky0: '#0E1729', nSky1: '#152039', nSky2: '#1E2C49', nSky3: '#2A3A5C',
  nWall: '#2C3452', nWall2: '#242B46', nWallDk: '#1B2136', nRoof: '#151B2D',
  nRoad: '#222A44', nRoadDk: '#191F34',
  lamp: '#FFB45C', lampHot: '#FFE3B0', lampDk: '#D9822F',
  neon: '#FF6E9C', neonC: '#6FE0D8', winWarm: '#F0AE62', winCool: '#7FA8C8',
  rain: '#B7CCE0', rainFar: '#5F7391', mist: '#34445F',
  gold0: '#F8E0B4', gold1: '#F6CD92', gold2: '#F1B677', gold3: '#E99C5F',
  gWall: '#EACBA2', gWall2: '#E0BC90', gRoof: '#B5815A',
  gSea: '#DBB67F', gSeaDk: '#C39460', sun: '#FFEBC6', sunHot: '#FFFAEC',
  gRoad: '#CBA47A',
  dawn0: '#A6C2D2', dawn1: '#C9D6D7', dawn2: '#EAD7C4', dawn3: '#F6DFC8',
  ink: '#2A2430', cream: '#FFF4E2', rose: '#E2788F', roseLt: '#F8BBC8', pink: '#F3A7B4',
  her: '#F4C6A6', herDk: '#CE9078', herLt: '#FDDEC8',
  him: '#AE6A52', himDk: '#7C4536', himLt: '#CC8C72',
  leaf: '#7E9A5C', leafDk: '#5C7844', blossom: '#FCE3DA', blossomDk: '#F1C2BA',
  wood: '#7C5040', woodDk: '#543429', woodLt: '#AD7352',
  door: '#1A2135', step: '#2C3550', metal: '#1A2130'
};

const ST = {
  g: 980, edge: 900, hor: 430,
  lampX: 1420, lampBase: 1006, lampHeadY: 300,
  benchX: 1160, benchW: 520, seatY: 878, backY: 700,
  doorX: 90, doorW: 180,
  shopX: 760, shopW: 320, shopTop: 210,
  treeX: 585
};

// ---------- 画笔小工具 ----------
function band(x, y, w, h, col, op = 255, tex = .35) {
  paint(rectPts(x, y, w, h), { wash: col, washOp: op, tex, ink: null, bleed: .04 });
}
function blob(cx, cy, rx, ry, col, op = 120, n = 26, tex = .5) {
  paint(ellPts(cx, cy, rx, ry, n), { fill: col, fillOp: op, bleed: .8, tex, border: .08, ink: null });
}
function pen(pts, sw = 1, col = XC.ink, br = 'ink', curv = .5) { inkLine(pts, sw, col, br, curv); }
function shape(pts, col, o = {}) { paint(pts, Object.assign({ wash: col, tex: .35 }, o)); }

// ---------- 天空 / 海 / 地面 ----------
function skyLayer(mode) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  const sky = gold ? [XC.gold0, XC.gold1, XC.gold2, XC.gold3]
          : dawn ? [XC.dawn0, XC.dawn1, XC.dawn2, XC.dawn3]
          : [XC.nSky0, XC.nSky1, XC.nSky2, XC.nSky3];
  for (let i = 0; i < 4; i++) band(-240, -240 + i * 300, W + 480, 320, sky[i], 255, .28);
  // 云：拉长的水彩团
  for (let i = 0; i < 6; i++) {
    const cx = -140 + i * 390 + hash(i * 7.3) * 130;
    const cy = 110 + hash(i * 3.7) * 270;
    const col = gold ? mixCol('#F2B97D', '#FBE6C2', hash(i * 9.1))
              : dawn ? mixCol('#BCD0D8', '#EFD9C8', hash(i * 5.3))
              : mixCol('#0C1322', '#26344F', hash(i * 4.4));
    blob(cx, cy, 200 + hash(i * 5.1) * 180, 20 + hash(i * 2.9) * 22, col, gold ? 120 : 110, 24, .5);
  }
  // 太阳
  if (gold || dawn) {
    blob(1620, 468, 105, 100, gold ? XC.sun : '#FFF3E0', 150, 30, .25);
    blob(1620, 468, 62, 58, XC.sunHot, 190, 26, .2);
  }
  // 远岸
  const land = gold ? '#B57E54' : dawn ? '#7E97A6' : '#0E1526';
  paint([[-140, 436], [60, 406], [250, 422], [470, 396], [700, 420], [900, 404], [1110, 430], [1110, 448], [-140, 448]],
        { fill: land, fillOp: 240, bleed: .2, tex: .4, ink: null });
  // 灯塔（右侧一点暖光，夜里是节拍器）
  paint(rrPts(1782, 356, 22, 76, 4), { wash: gold ? '#9C6A48' : '#0D1322', tex: .3, ink: null });
  paint(rectPts(1778, 348, 30, 12), { wash: gold ? '#8A5C3E' : '#0A101C', tex: .2, ink: null });
  if (gold || dawn) {
    paint(rectPts(1786, 362, 14, 10), { wash: XC.cream, fillOp: 200, bleed: .2, ink: null });
  }
}

function seaLayer(mode) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  const cols = gold ? ['#E7C48B', '#DDB273', '#CD9A5F', '#B98A58']
             : dawn ? ['#C7D8DE', '#B2C8D2', '#9DB8C4', '#8AA6B4']
             : ['#2A4258', '#22384D', '#1B2D40', '#162534'];
  for (let i = 0; i < 4; i++) band(-240, 430 + i * 118, W + 480, 126, cols[i], 255, .3);
  pen([[-140, 430], [700, 428], [1200, 432], [2020, 430]], 1.5, gold ? '#A9744C' : dawn ? '#6E8794' : '#0C1624', 'ink', .2);
  // 波纹
  for (let i = 0; i < 28; i++) {
    const y = 446 + hash(i * 3.3) * 446;
    const w = 40 + hash(i * 7.7) * 200;
    const x = -120 + hash(i * 1.9) * (W + 240);
    const col = gold ? '#FBE6C4' : dawn ? '#EAF2F2' : '#7E97B4';
    pen([[x, y], [x + w * .5, y - 3], [x + w, y]], .9, mixCol(col, mode === 'night' ? '#16243A' : '#C9A06E', .45), 'inkfine', .4);
  }
  // 日光/月光带
  if (gold || dawn) {
    paint([[1500, 430], [1740, 430], [1910, 900], [1270, 900]], { fill: gold ? '#FFF0CE' : '#FDF2E0', fillOp: 42, bleed: .9, tex: .6, ink: null });
    for (let i = 0; i < 15; i++) {
      const y = 450 + i * 30, w = 40 + i * 26 + hash(i) * 50;
      pen([[1608 - w / 2, y], [1608, y - 2], [1608 + w / 2, y]], 1.3 + hash(i * 3) * 1.4, '#FFF8E6', 'inkfine', .4);
    }
  }
}

function groundLayer(mode) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  band(-240, 898, W + 480, 330, gold ? XC.gRoad : dawn ? '#B9B2A8' : XC.nRoad, 255, .35);
  for (const y of [946, 1006, 1066]) pen([[-120, y], [900, y + 6], [2020, y]], 1, gold ? '#A8845E' : '#151B2C', 'ink', .3);
  for (let i = 0; i < 12; i++) {
    const x = -60 + i * 180 + hash(i * 4.1) * 60;
    pen([[x, 946 + hash(i) * 18], [x + 4, 1090]], .8, gold ? '#B08B62' : '#161C2E', 'inkfine', .3);
  }
  pen([[-120, 898], [800, 900], [2020, 898]], 2, gold ? '#8E6A46' : '#101626', 'ink', .3);
  if (gold) paint([[560, 980], [670, 980], [390, 1090], [170, 1090]], { wash: '#B98A5E', washOp: 55, tex: .6, ink: null });
}

// ---------- 建筑 ----------
function windowPane(x, y, w, h, col, o = {}) {
  paint(rrPts(x, y, w, h, 3), { wash: col, washOp: o.op ?? 255, tex: .3, ink: PAL.ink, sw: 1.1 });
  if (o.warm) { paint(rectPts(x + 6, y + 6, w - 12, h - 12), { fill: o.warm, fillOp: o.warmOp ?? 60, bleed: .6, tex: .5, ink: null }); }
  pen([[x + w / 2, y], [x + w / 2, y + h]], 1.2, PAL.ink, 'ink', .2);
  pen([[x, y + h / 2], [x + w, y + h / 2]], 1.2, PAL.ink, 'ink', .2);
}

function houseBody(mode) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  const wall = gold ? XC.gWall : dawn ? '#B9A99A' : XC.nWall;
  const wallDk = gold ? XC.gWall2 : dawn ? '#A2917F' : XC.nWall2;
  const roof = gold ? XC.gRoof : dawn ? '#7E6A5C' : XC.nRoof;
  paint(rectPts(-60, 250, 440, 748), { wash: wall, tex: .45, ink: null });
  // 屋顶
  paint([[-80, 250], [400, 250], [378, 206], [0, 180]], { wash: roof, tex: .4, ink: PAL.ink, sw: 1.3 });
  pen([[-80, 250], [400, 250]], 2, mixCol(roof, PAL.ink, .4), 'ink', .2);
  // 墙的暗面
  paint(rectPts(330, 250, 50, 748), { wash: wallDk, washOp: 120, tex: .5, ink: null });
  // 门：凹进去的深色，细节由 doorDetail() 现场画
  paint(rectPts(ST.doorX, 636, ST.doorW, 344), { wash: gold ? '#8A5F44' : '#0C1120', tex: .3, ink: PAL.ink, sw: 1.2 });
  paint(rectPts(ST.doorX - 12, 622, ST.doorW + 24, 18), { wash: mixCol(wall, '#000000', .25), tex: .3, ink: PAL.ink, sw: 1 });
  // 窗
  windowPane(300, 540, 66, 150, gold ? '#FFD9A0' : '#141C30', { warm: gold ? '#FFEBC6' : '#2A3A58', warmOp: 120 });
  if (!gold) paint(rectPts(306, 546, 54, 80), { fill: '#E8B87A', fillOp: 90, bleed: .5, tex: .6, ink: null });
  // 二楼窗
  windowPane(120, 330, 110, 130, gold ? '#F6CE9C' : '#0F1626', { warm: gold ? '#FFEBC6' : '#E8B87A', warmOp: gold ? 150 : 60 });
  // 屋檐下的电线
  pen([[-60, 268], [180, 282], [420, 272], [700, 300], [960, 286]], 1.1, gold ? '#8A6446' : '#0B1120', 'inkfine', .4);
}

function shopBody(mode) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  const wall = gold ? '#E9C79C' : dawn ? '#B3A79A' : '#262E49';
  const wallDk = gold ? '#D9B283' : dawn ? '#9E9184' : '#1D2438';
  paint(rectPts(760, 210, 330, 788), { wash: wall, tex: .45, ink: null });
  paint(rectPts(1040, 210, 50, 788), { wash: wallDk, washOp: 150, tex: .5, ink: null });
  // 屋顶边
  paint(rectPts(740, 196, 370, 26), { wash: gold ? '#B5805A' : '#141A2C', tex: .3, ink: PAL.ink, sw: 1.1 });
  // 雨棚
  for (let i = 0; i < 8; i++) {
    const col = i % 2 ? (gold ? '#FFF3DF' : '#E4D6BD') : (gold ? '#C96A62' : '#8E3F4E');
    paint([ [764 + i * 40, 640], [804 + i * 40, 640], [812 + i * 40, 700], [772 + i * 40, 700] ],
          { wash: col, tex: .35, ink: PAL.ink, sw: .7 });
  }
  paint(rectPts(760, 694, 330, 14), { wash: gold ? '#A9714C' : '#101728', tex: .3, ink: PAL.ink, sw: 1 });
  // 橱窗
  paint(rectPts(790, 716, 262, 200), { wash: gold ? '#FFE6BC' : '#0F1626', tex: .3, ink: PAL.ink, sw: 1.4 });
  paint(rectPts(798, 724, 246, 184), { fill: gold ? '#FFF4D8' : XC.winWarm, fillOp: gold ? 200 : 130, bleed: .7, tex: .5, ink: null });
  if (!gold) {
    // 里面的货架和吊灯
    for (let i = 0; i < 3; i++) paint(rectPts(806, 760 + i * 44, 230, 8), { wash: '#4A3226', tex: .3, ink: null });
    for (let i = 0; i < 8; i++) paint(rectPts(814 + i * 28, 748 + (i % 3) * 44, 16, 12), { wash: mixCol('#D96F5A', '#E8C46A', hash(i * 3)), tex: .3, ink: null });
    pen([[920, 700], [920, 726]], 1.4, '#2A1E18', 'ink', .2);
    paint(ellPts(920, 732, 14, 12, 16), { wash: '#FFE0A6', fill: '#FFF2CE', fillOp: 200, ink: null });
  }
  // 灯牌（无字：抽象色块）
  paint(rrPts(812, 548, 210, 50, 8), { wash: gold ? '#B05A54' : '#241726', tex: .3, ink: PAL.ink, sw: 1.2 });
  for (let i = 0; i < 3; i++) {
    paint(rrPts(828 + i * 62, 562, 46, 22, 6), { wash: gold ? '#FFE9C8' : XC.neon, fill: '#FFFFFF', fillOp: gold ? 60 : 30, tex: .2, ink: null });
  }
}

function rightBlock(mode) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  const col = gold ? '#C9986C' : dawn ? '#8C8A86' : '#1B2238';
  paint(rectPts(1700, 240, 260, 758), { wash: col, tex: .45, ink: null });
  paint(rectPts(1880, 240, 80, 758), { wash: mixCol(col, '#000000', .25), tex: .5, ink: null });
  paint(rectPts(1690, 226, 280, 20), { wash: mixCol(col, PAL.ink, .4), tex: .3, ink: PAL.ink, sw: 1.1 });
  windowPane(1730, 330, 90, 120, gold ? '#F8D2A2' : '#0E1524', { warm: gold ? '#FFE9C4' : '#E8B87A', warmOp: gold ? 140 : 40 });
  windowPane(1730, 560, 90, 120, gold ? '#F8D2A2' : '#0E1524', { warm: gold ? '#FFE9C4' : '#E8B87A', warmOp: gold ? 140 : 0 });
  if (!gold) { paint(rectPts(1738, 568, 74, 70), { fill: '#E8B87A', fillOp: 40, bleed: .5, tex: .6, ink: null }); }
}

function treeBody(mode) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  const bark = gold ? '#8A6444' : dawn ? '#5E5248' : '#2A2536';
  paint(ribbon([[585, 980], [578, 870], [590, 760], [582, 690]], 26, 15), { wash: bark, tex: .5, ink: PAL.ink, sw: 1.2 });
  // 枝
  for (let i = 0; i < 7; i++) {
    const y0 = 700 - i * 34;
    const dx = (i % 2 ? 1 : -1) * (40 + hash(i * 3.3) * 90);
    pen([[585, y0], [585 + dx * .5, y0 - 60], [585 + dx, y0 - 110 - hash(i) * 40]], 2.2, bark, 'ink', .5);
    pen([[585 + dx * .6, y0 - 80], [585 + dx * .6 + (i % 2 ? 40 : -40), y0 - 130]], 1.4, bark, 'inkfine', .5);
  }
  if (gold || dawn) {
    // 花与叶
    for (let i = 0; i < 26; i++) {
      const a = hash(i * 5.1) * TAU, r = 40 + hash(i * 2.7) * 150;
      const x = 585 + Math.cos(a) * r * 1.25, y = 560 + Math.sin(a) * r * .8;
      blob(x, y, 10 + hash(i * 7) * 16, 8 + hash(i * 3) * 12, i % 3 ? XC.blossom : XC.leaf, i % 3 ? 170 : 120, 12, .4);
    }
  }
}

function lampPost(mode) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  const metal = gold ? '#6E4A34' : dawn ? '#4A4E52' : '#121A2A';
  paint(rrPts(ST.lampX - 16, 990, 32, 22, 5), { wash: metal, tex: .3, ink: PAL.ink, sw: 1 });
  paint(ribbon([[ST.lampX, ST.lampBase], [ST.lampX - 3, 760], [ST.lampX + 2, 540], [ST.lampX, 330]], 15, 9), { wash: metal, tex: .35, ink: PAL.ink, sw: 1.1 });
  paint(rrPts(ST.lampX - 9, 330, 18, 16, 3), { wash: metal, tex: .3, ink: PAL.ink, sw: 1 });
}

function streetBody(mode) {
  skyLayer(mode);
  seaLayer(mode);
  groundLayer(mode);
  rightBlock(mode);
  shopBody(mode);
  houseBody(mode);
  // 矮墙 + 树
  const gold = mode === 'gold', dawn = mode === 'dawn';
  paint(rectPts(380, 830, 380, 168), { wash: gold ? '#D9B589' : dawn ? '#9C948A' : '#232A42', tex: .5, ink: PAL.ink, sw: 1.1 });
  paint(rectPts(380, 818, 380, 20), { wash: gold ? '#B98D63' : dawn ? '#8A827A' : '#171E30', tex: .35, ink: PAL.ink, sw: 1 });
  for (let i = 0; i < 9; i++) pen([[388 + i * 42, 838], [396 + i * 42, 992]], .8, gold ? '#B08A62' : '#141A2B', 'inkfine', .3);
  treeBody(mode);
  lampPost(mode);
}

function street(mode) {
  if (!plate('street:' + mode, -140, -140, 2220, 1360, () => streetBody(mode))) streetBody(mode);
}

// 灯光、反光、光锥：每帧画（加色），不烘进 plate
function streetLights(t, mode, o = {}) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  const L = ST.lampX, HY = ST.lampHeadY;
  const lit = o.lampOn !== false;
  if (!gold && !dawn && lit) {
    glow(L, HY + 26, 300, XC.lamp, .34);
    glow(L, HY + 16, 110, XC.lampHot, .5);
    // 光锥
    paint([[L - 46, HY + 34], [L + 46, HY + 34], [L + 360, 1030], [L - 360, 1030]],
          { fill: XC.lamp, fillOp: 18, bleed: .9, tex: .3, ink: null });
    paint([[L - 20, HY + 40], [L + 20, HY + 40], [L + 150, 1030], [L - 150, 1030]],
          { fill: XC.lampHot, fillOp: 14, bleed: .9, tex: .3, ink: null });
    // 灯下地面反光
    for (let i = 0; i < 8; i++) {
      const y = 1000 + i * 11, w = 130 - i * 9 + Math.sin(t * 2.1 + i) * 12;
      paint(rectPts(L - w / 2, y, w, 9), { fill: i < 3 ? XC.lampHot : XC.lamp, fillOp: 46 - i * 4, bleed: .8, tex: .2, ink: null });
    }
    // 小卖铺橱窗的光
    glow(918, 820, 190, XC.winWarm, .22);
    paint(rectPts(800, 916, 240, 130), { fill: XC.winWarm, fillOp: 26, bleed: .9, tex: .3, ink: null });
    for (let i = 0; i < 4; i++) {
      const y = 945 + i * 24, w = 180 - i * 26;
      paint(rectPts(918 - w / 2, y, w, 7), { fill: XC.winWarm, fillOp: 34 - i * 5, bleed: .8, tex: .2, ink: null });
    }
    glow(918, 574, 130, XC.neon, .3);
    glow(918, 574, 46, '#FFD6E2', .5);
    glow(180, 630, 90, XC.winWarm, .16);
    // 远处的船灯
    glow(1650, 520, 26, '#FFD9A0', .35 + .2 * Math.sin(t * .9));
  }
  if (gold) {
    glow(1620, 470, 620, XC.sun, .34);
    glow(1620, 470, 240, XC.sunHot, .3);
    // 斜射的光柱
    for (let i = 0; i < 5; i++) {
      const y0 = 300 + i * 90;
      paint([[1300, y0], [1330, y0 + 24], [2000, 1010], [1940, 1046]], { fill: XC.sunHot, fillOp: 10, bleed: .9, tex: .4, ink: null });
    }
  }
  if (dawn) {
    glow(1620, 460, 520, '#FFF0D2', .22);
    glow(1620, 460, 200, '#FFF8E8', .2);
  }
  lampHead(t, L, HY, 1, { lit: !gold });
}

// ---------- 长椅 / 水洼 / 雨 ----------
function bench(t, mode, o) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  const backY = (o && o.backY) || 740;      // 靠背顶：原来 700 会把人整个挡住，压到 740
  const wood = gold ? '#C08A5C' : dawn ? '#8E7A68' : XC.wood;
  const woodDk = gold ? '#A06E46' : dawn ? '#6E5C4E' : XC.woodDk;
  const X = ST.benchX, HALF = 260;
  // 腿
  for (const lx of [X - 215, X - 30, X + 150]) {
    paint(rectPts(lx, ST.seatY + 10, 14, 96), { wash: gold ? '#5E4432' : '#161C2A', tex: .3, ink: PAL.ink, sw: 1 });
  }
  // 座板
  paint(rectPts(X - HALF, ST.seatY, HALF * 2, 22), { wash: wood, tex: .4, ink: PAL.ink, sw: 1.2 });
  pen([[X - HALF + 4, ST.seatY + 4], [X, ST.seatY + 2], [X + HALF - 4, ST.seatY + 4]], .9, mixCol(wood, '#FFFFFF', .35), 'inkfine', .3);
  // 靠背三条
  for (const y of [backY, backY + 36, backY + 72]) {
    paint(rectPts(X - HALF, y, HALF * 2, 18), { wash: y === backY ? wood : woodDk, tex: .4, ink: PAL.ink, sw: 1.1 });
  }
  // 立柱
  for (const lx of [X - HALF + 6, X + HALF - 20]) {
    paint(rectPts(lx, backY, 14, ST.seatY - backY + 10), { wash: woodDk, tex: .3, ink: PAL.ink, sw: 1 });
  }
  // 雨水高光
  if (!gold) pen([[X - HALF + 20, ST.seatY + 5], [X - 20, ST.seatY + 3], [X + HALF - 20, ST.seatY + 5]], 1.1, '#9FB4C8', 'inkfine', .3);
}

function puddle(t, x, y, w, mode) {
  const gold = mode === 'gold', dawn = mode === 'dawn';
  paint(ellPts(x, y, w, w * .16, 26), { wash: gold ? '#B58A60' : dawn ? '#9AA0A0' : '#151D33', tex: .3, ink: null, bleed: .2 });
  if (!gold) {
    paint(ellPts(x, y - 2, w * .9, w * .1, 24), { fill: '#4A6C82', fillOp: 40, bleed: .8, tex: .2, ink: null });
    // 涟漪
    for (let i = 0; i < 3; i++) {
      const k = frac(t * .55 + i / 3 + hash(x) * .5);
      if (k < .05) continue;
      const r = w * .15 + k * w * .7;
      pen(ellPts(x + (hash(i + x) - .5) * w * .8, y, r, r * .18, 16), .8, mixCol('#9FB4C8', '#1A2338', .35), 'inkfine', .4);
    }
  }
}

function rain(t, o = {}) {
  const n = o.n ?? 52, near = !!o.near;
  const x0 = -160, x1 = W + 160, y0 = -120, y1 = H + 140;
  const col = o.col || (near ? XC.rain : XC.rainFar);
  const sw = o.sw ?? (near ? 2.1 : 1.25);
  const len = o.len ?? (near ? 90 : 46);
  const speed = o.speed ?? (near ? 1500 : 1000);
  const wind = o.wind ?? .26;
  for (let i = 0; i < n; i++) {
    const h = hash(i * 3.71 + (o.seed || 0)), h2 = hash(i * 8.17 + 4 + (o.seed || 0));
    const sp = speed * (.65 + hash(i * 1.93) * .8);
    const y = ((h * (y1 - y0) + t * sp) % (y1 - y0)) + y0;
    const x = ((h2 * (x1 - x0) + t * sp * wind) % (x1 - x0)) + x0;
    const L = len * (.7 + hash(i * 5.7) * .7);
    pen([[x, y], [x - L * wind * .5, y - L * .5], [x - L * wind, y - L]], sw, mixCol(col, o.mix || '#22304C', .35), 'inkfine', .4);
  }
}

function rainSplash(t, mode) {
  const gold = mode === 'gold';
  if (gold) return;
  for (let i = 0; i < 16; i++) {
    const k = frac(t * 1.6 + i * .37);
    if (k > .85) continue;
    const x = 40 + hash(i * 2.3) * (W - 80);
    const y = 940 + hash(i * 6.1) * 130;
    const r = 3 + k * 15;
    pen(ellPts(x, y, r, r * .22, 10, 0), .85, mixCol('#A7BED2', '#1C2436', .45), 'inkfine', .4);
  }
}

// 窗玻璃上的雨（S1）：珠子 + 往下滑的痕
function glassRain(t, x0, y0, x1, y1) {
  const w = x1 - x0, h = y1 - y0;
  for (let i = 0; i < 54; i++) {
    const x = x0 + hash(i * 3.1) * w, y = y0 + hash(i * 7.7) * h;
    const r = 1.1 + hash(i * 1.9) * 2.6;
    paint(ellPts(x, y, r * .9, r * 1.2, 8), { fill: '#9FBBD6', fillOp: 70, bleed: .25, tex: .1, ink: null });
    paint(ellPts(x - r * .3, y - r * .35, r * .3, r * .26, 6), { fill: '#FFFFFF', fillOp: 120, bleed: .25, tex: .1, ink: null });
  }
  for (let i = 0; i < 9; i++) {
    const sx = x0 + 30 + hash(i * 5.3) * (w - 60);
    const sp = 6 + hash(i * 2.2) * 16;
    const head = y0 + frac(hash(i * 9.1) + t * sp / h) * h;
    const len = 30 + hash(i * 4.4) * 90;
    const pts = [];
    for (let k = 0; k <= 4; k++) pts.push([sx + Math.sin(k * 1.3 + i) * 2.5, Math.max(y0, head - len * (1 - k / 4))]);
    pen(pts, 1.4, mixCol('#B9CCDD', '#22304C', .25), 'inkfine', .4);
    paint(ellPts(sx, head, 3.6, 4.4, 10), { fill: '#DCEAF2', fillOp: 150, tex: .1, ink: null });
  }
}

// 她家门的细节（现场画，供 S7/S8/S10 近景）
function doorDetail(t, mode, o = {}) {
  const gold = mode === 'gold';
  const X = ST.doorX, Wd = ST.doorW;
  const cx = X + Wd / 2;
  // 门槛石阶
  paint(rrPts(X - 30, 958, Wd + 60, 26, 4), { wash: gold ? '#B98D63' : XC.step, tex: .4, ink: PAL.ink, sw: 1 });
  paint(rrPts(X - 44, 982, Wd + 88, 18, 3), { wash: gold ? '#A87E58' : '#232B42', tex: .4, ink: PAL.ink, sw: 1 });
  // 门框
  paint(rectPts(X - 10, 630, 10, 330), { wash: gold ? '#8A6444' : '#2B3148', tex: .3, ink: PAL.ink, sw: 1 });
  paint(rectPts(X + Wd, 630, 10, 330), { wash: gold ? '#7E5A3C' : '#262C42', tex: .3, ink: PAL.ink, sw: 1 });
  // 门板（有时半开一条缝，透出暖光）
  const open = o.open ?? 0;
  paint(rectPts(X, 640, Wd, 320), { wash: gold ? '#9A6A48' : '#0E1424', tex: .3, ink: PAL.ink, sw: 1 });
  if (open > 0) {
    paint(rectPts(X + Wd * (1 - .22 * open), 640, Wd * .22 * open, 320), { fill: '#FFDFA8', fillOp: 200, bleed: .4, tex: .3, ink: null });
    glow(X + Wd, 800, 150 * open, '#FFD9A0', .5 * open);
  }
  // 门上的小窗
  paint(rectPts(X + 26, 680, Wd - 52, 70), { wash: gold ? '#F6D6A6' : '#1A2238', tex: .3, ink: PAL.ink, sw: .9 });
  // 门把手
  paint(ellPts(X + Wd - 26, 840, 5, 7, 10), { wash: gold ? '#C9A06E' : '#B9A06E', tex: .2, ink: PAL.ink, sw: .6 });
  // 门灯
  glow(cx, 610, 120, XC.winWarm, .34);
  glow(cx, 610, 44, XC.lampHot, .5);
  paint(rrPts(cx - 14, 592, 28, 30, 4), { wash: gold ? '#B5805A' : '#242A40', tex: .3, ink: PAL.ink, sw: 1 });
  paint(rectPts(cx - 8, 600, 16, 14), { wash: '#FFE8BE', fill: '#FFF6E0', fillOp: 220, tex: .2, ink: null });
  // 门边的小盆栽
  paint(rrPts(X - 66, 900, 46, 62, 8), { wash: gold ? '#C97A5E' : '#5A3446', tex: .3, ink: PAL.ink, sw: 1 });
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * .34;
    pen([[X - 43, 900], [X - 43 + Math.cos(a) * 50, 900 + Math.sin(a) * 62]], 1.6, gold ? XC.leaf : '#48624E', 'ink', .4);
  }
  // 雨从门檐滴下（雨夜）
  if (!gold) {
    for (let i = 0; i < 5; i++) {
      const x = X - 20 + i * 46;
      const k = frac(t * .8 + i * .31);
      pen([[x, 626], [x, 626 + k * 40]], 1, mixCol('#AFC4D8', '#22304C', .3), 'inkfine', .4);
    }
  }
}

// ---------- 道具 ----------
// 伞：手柄在 (x,y)，s 是伞面半径的像素基准（默认 110），rot 弧度
function umbrellaOpen(t, x, y, s, rot, col, o = {}) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const P = (px, py) => [x + px * s * cs - py * s * sn, y + px * s * sn + py * s * cs];
  const H = 1.45 * s, R = 1.0 * s;
  // 伞面：上拱，下缘扇贝
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + i / 10 * Math.PI;
    pts.push(P(Math.cos(a) * R, -H - Math.sin(a) * .55 * s));
  }
  for (let i = 0; i <= 6; i++) {
    const px = R - i / 6 * 2 * R;
    const dip = Math.cos(i / 6 * Math.PI * 3) * .06;
    pts.push(P(px, -H + .12 * s + Math.abs(dip) * s));
  }
  paint(pts, { wash: col, fill: mixCol(col, '#FFFFFF', .25), fillOp: 70, tex: .4, ink: PAL.ink, sw: 1.4 });
  // 伞骨
  for (let i = 0; i < 4; i++) {
    const px = -R * .8 + i * (1.6 * R / 3);
    pen([P(0, -H - .5 * s), P(px * .55, -H - .2 * s), P(px, -H + .1 * s)], 1.2, mixCol(col, PAL.ink, .35), 'inkfine', .3);
  }
  // 伞柄
  pen([P(0, -H + .12 * s), P(0, -.1 * s)], 3.2, '#3A2A24', 'ink', .2);
  pen([P(0, -.1 * s), P(-.18 * s, .04 * s), P(-.3 * s, -.04 * s)], 2.4, '#3A2A24', 'ink', .3);
  // 伞面高光
  pen([P(-.55 * s, -H - .2 * s), P(-.2 * s, -H - .45 * s), P(.15 * s, -H - .38 * s)], 1.4, mixCol(String(col).slice(0, 7), '#FFF6E0', .5), 'inkfine', .4);
  // 滴水
  if (o.drip) {
    for (let i = 0; i < 4; i++) {
      const px = -R + (i + .5) * (2 * R / 4);
      const k = frac(t * 1.4 + i * .29);
      pen([P(px, -H + .14 * s), P(px, -H + .14 * s + k * .5 * s)], 1.1, mixCol(col, '#AFC4D8', .4), 'inkfine', .4);
    }
  }
}

function umbrellaClosed(t, x, y, s, rot, col) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const P = (px, py) => [x + px * s * cs - py * s * sn, y + px * s * sn + py * s * cs];
  paint(ribbon([P(0, 0), P(0, -.5), P(0, -1.3)], .18 * s, .1 * s), { wash: col, tex: .35, ink: PAL.ink, sw: 1.2 });
  paint(ribbon([P(0, -1.3), P(0, -1.42)], .26 * s, .1 * s), { wash: mixCol(col, PAL.ink, .25), tex: .3, ink: PAL.ink, sw: 1 });
  pen([P(0, -.1), P(-.06, .02), P(-.24, 0)], 2.6, '#3A2A24', 'ink', .3);
  pen([P(0, -.9), P(.02, -1.1)], 1, mixCol(col, '#FFFFFF', .4), 'inkfine', .4);
}

// 耳机：线 + 两个耳塞
function earphone(t, x, y, s, o = {}) {
  const col = o.col || '#E8DCC8';
  const a = o.rot || 0, cs = Math.cos(a), sn = Math.sin(a);
  const P = (px, py) => [x + px * s * cs - py * s * sn, y + px * s * sn + py * s * cs];
  const sag = o.sag ?? .35;
  pen([P(-.9, 0), P(-.4, sag * s), P(.3, sag * s * .8), P(.9, 0)], 1.4, col, 'inkfine', .5);
  pen([P(0, sag * s * .9), P(0, sag * s * .9 + .3 * s)], 1.4, col, 'inkfine', .3);
  for (const [px, py, r] of [[-.9, 0, .16], [.9, 0, .16]]) {
    paint(ellPts(...P(px, py), r * s, r * s * 1.2, 12), { wash: '#2E2A34', fill: '#4A4550', fillOp: 200, tex: .2, ink: PAL.ink, sw: .8 });
    paint(ellPts(...P(px - .04, py - .04), r * s * .5, r * s * .6, 10), { wash: '#8E8A94', tex: .2, ink: null });
  }
}

function walkman(t, x, y, s, rot) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const P = (px, py) => [x + px * s * cs - py * s * sn, y + px * s * sn + py * s * cs];
  paint(rrPts(...P(-.5, -.8), s, .8 * s, .12 * s), { wash: '#3A3A48', tex: .3, ink: PAL.ink, sw: 1 });
  paint(rectPts(...P(-.34, -.68), .68 * s, .5 * s), { wash: '#20202C', tex: .3, ink: PAL.ink, sw: .8 });
  paint(rectPts(...P(-.3, -.32), .28 * s, .1 * s), { wash: '#C9C0AE', tex: .2, ink: null });
  for (let i = 0; i < 3; i++) paint(ellPts(...P(.28, -.6 + i * .14), .05 * s, .05 * s, 8), { wash: i === 1 ? '#C9574E' : '#8A8A96', tex: .2, ink: null });
}

function photoCard(t, x, y, s, rot, o = {}) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const P = (px, py) => [x + px * s * cs - py * s * sn, y + px * s * sn + py * s * cs];
  paint(rectPts(...P(-.5, -.65), s, 1.3 * s), { wash: o.faceDown ? '#8E7D72' : '#EFE6D6', tex: .3, ink: PAL.ink, sw: 1 });
  if (!o.faceDown) {
    paint(rectPts(...P(-.4, -.55), .8 * s, .9 * s), { wash: o.img || '#C9A06E', tex: .4, ink: null });
    paint(ellPts(...P(-.12, -.25), .1 * s, .13 * s, 10), { wash: '#5C4A50', tex: .3, ink: null });
    paint(ellPts(...P(.1, -.22), .1 * s, .13 * s, 10), { wash: '#6E5054', tex: .3, ink: null });
  }
}

// ---------- 氛围 ----------
function goldDust(t, n = 42) {
  for (let i = 0; i < n; i++) {
    const s = hash(i * 4.3), s2 = hash(i * 9.7 + 2);
    const x = 60 + s * (W - 120) + Math.sin(t * .35 + i) * 18;
    const y = H + 40 - frac(s2 + t * (.015 + hash(i * 2.1) * .02)) * (H + 80);
    const r = 1.6 + hash(i * 6.6) * 3.4;
    paint(ellPts(x, y, r, r, 8), { fill: i % 3 ? '#FFF0CC' : '#FFD79A', fillOp: 60 + hash(i) * 90, bleed: .4, tex: .1, ink: null });
  }
}

function mistBand(t, y = 640, col = XC.mist, op = 20) {
  paint(rectPts(-120, y, W + 240, 160), { fill: col, fillOp: op + Math.sin(t * .5) * 4, bleed: .9, tex: .6, ink: null });
}

function longShadow(x, y, u, blur = 1, col = '#8A5E3E') {
  paint([[x - 1.6 * u, y], [x + 1.6 * u, y], [x + 6.2 * u * blur, y + 1.5 * u], [x - 6.2 * u * blur, y + 1.5 * u]],
        { wash: col, washOp: 60, tex: .6, ink: null });
}

// 小圆点：用一条极短墨线代替 paint（paint 每笔约 250 ms，墨线约 0.4 ms）。
// 金尘、水珠、亮点、扣子这类小元素一律用它，别用 paint(ellPts(...))。
function speck(x, y, r, col, rot) {
  const a = rot || 0, L = Math.max(.6, r * .55);
  pen([[x - Math.cos(a) * L, y - Math.sin(a) * L], [x + Math.cos(a) * L, y + Math.sin(a) * L]], Math.max(1, r * 1.9), col, 'ink', 0);
}

// ---------- 角色 ----------
function himHand(u, sw, skin = '#E8B79A', dk = '#C08E74') {
  paint(ellPts(0, 0, .6 * u, .55 * u, 12), { wash: skin, fill: dk, fillOp: 70, tex: .3, ink: PAL.ink, sw: sw * .7 });
}

function himClothes(u, sw, o, gold) {
  // 同样只在 -4.6u 以下做文章：外套下摆 + 两侧翻领 + 左肩围巾尾
  const coat = gold ? '#B98A5C' : '#2E3A52';
  const coatDk = gold ? '#8A6040' : '#1E2838';
  const scarf = gold ? '#E8C9A8' : '#A8434E';
  const scarfDk = mixCol(scarf, '#3A1218', .4);
  // 外套主体：整块覆盖 -4.8u 以下的躯干（脸在 -5u 以上，不会被盖）
  paint(rectPts(-4.78 * u, -4.8 * u, 9.56 * u, 2.55 * u, u * .04), { wash: coat, fill: coatDk, fillOp: 26, tex: .45, ink: PAL.ink, sw: sw * .7 });
  // 头发：头顶一层（停在眼睛上方 -7.1u），加两侧鬓角——没有这层他就是一块木板
  const hair = gold ? '#4A3228' : '#241E22';
  // 头发必须是一坨有体积的东西：盖住整个头顶（发际线 -6.95u，眼睛上沿 -7u），左右比身体宽 0.15u
  paint([[-5.15 * u, -6.95 * u], [-5.0 * u, -7.95 * u], [-2.6 * u, -8.5 * u], [0, -8.62 * u], [2.6 * u, -8.5 * u], [5.0 * u, -7.95 * u], [5.15 * u, -6.95 * u],
         [3.5 * u, -7.3 * u], [1.1 * u, -7.48 * u], [-1.1 * u, -7.46 * u], [-3.5 * u, -7.28 * u]], { wash: hair, tex: .4, ink: PAL.ink, sw: sw * .65 });
  for (const sx of [-1, 1]) paint([[sx * 4.85 * u, -7.5 * u], [sx * 5.12 * u, -6.7 * u], [sx * 4.95 * u, -5.3 * u], [sx * 4.6 * u, -5.55 * u], [sx * 4.55 * u, -7.0 * u]],
    { wash: hair, tex: .35, ink: PAL.ink, sw: sw * .55 });
  // 门襟与扣子
  pen([[0, -4.7 * u], [.18 * u, -3.9 * u], [0, -2.3 * u]], sw * .5, coatDk, 'ink', .3);
  for (let i = 0; i < 3; i++) paint(ellPts(-.22 * u, (-4.35 + i * .55) * u, .13 * u, .13 * u, 8), { wash: gold ? '#8A6444' : '#C9A06E', tex: .2, ink: null });
  // 领口 V
  paint([[-2.2 * u, -4.9 * u], [0, -4.2 * u], [2.2 * u, -4.9 * u], [1.4 * u, -4.98 * u], [0, -4.5 * u], [-1.4 * u, -4.98 * u]],
    { wash: gold ? '#FFF3DE' : '#C9BBA8', tex: .25, ink: PAL.ink, sw: sw * .55 });
  // 外套下摆（腿上方的一条深色）
  paint([[-4.7 * u, -3.3 * u], [-2.4 * u, -3.15 * u], [0, -3.3 * u], [2.6 * u, -3.15 * u], [4.7 * u, -3.3 * u], [4.6 * u, -2.3 * u], [0, -2.25 * u], [-4.6 * u, -2.3 * u]],
    { wash: coatDk, fill: coat, fillOp: 70, tex: .4, ink: PAL.ink, sw: sw * .65 });
  // 两侧翻领（肩到胸口，避开中间的嘴/下巴）
  for (const sx of [-1, 1]) {
    paint([[sx * 3.2 * u, -4.45 * u], [sx * 4.85 * u, -4.3 * u], [sx * 4.7 * u, -3.25 * u], [sx * 3.5 * u, -3.5 * u]],
      { wash: coat, fill: coatDk, fillOp: 80, tex: .35, ink: PAL.ink, sw: sw * .6 });
  }
  // 左肩围巾：一段领口 + 一条垂下的尾巴（都在左侧，压不到 x≈1.7u 的嘴）
  paint([[-4.9 * u, -4.6 * u], [-3.4 * u, -4.95 * u], [-2.3 * u, -4.55 * u], [-2.7 * u, -4.0 * u], [-4.0 * u, -4.15 * u], [-4.9 * u, -4.05 * u]],
    { wash: scarf, fill: scarfDk, fillOp: 70, tex: .4, ink: PAL.ink, sw: sw * .6 });
  paint([[-3.9 * u, -4.3 * u], [-2.6 * u, -4.35 * u], [-2.2 * u, -2.9 * u], [-3.1 * u, -2.75 * u], [-3.7 * u, -3.4 * u]],
    { wash: scarf, fill: scarfDk, fillOp: 60, tex: .4, ink: PAL.ink, sw: sw * .55 });
  // 外套口袋线 / 水渍光（雨夜）
  if (!gold) pen([[-4.2 * u, -3.9 * u], [-3.6 * u, -3.55 * u], [-4.1 * u, -3.2 * u]], sw * .55, '#8FA6BE', 'inkfine', .4);
}

function him(x, y, u, t, o = {}) {
  const gold = o.light === 'gold', dawn = o.light === 'dawn';
  const col = gold ? '#C08E60' : dawn ? '#8E7C6E' : XC.him;
  const dk = gold ? '#7E5A40' : dawn ? '#5E5048' : XC.himDk;
  const lt = gold ? '#E8C09A' : dawn ? '#B99A88' : XC.himLt;
  const emo = o.emo || (gold ? 'happy' : 'sad');
  const base = Object.assign({ col, dk, lt, tintK: 0, boilKey: o.key || 'him' }, feel(emo, t, o.face || {}));
  const pose = Object.assign({ view: 'q' }, o.pose || {});
  // 默认手臂垂下（clawd 的 aL/aR 默认 .2 = 几乎平举，会读成稻草人）；想抬手就显式传 pose.aL/aR。
  if (pose.aL === undefined) base.aL = -.55;
  if (pose.aR === undefined) base.aR = -.45;
  return clawd(x, y, u, Object.assign(base, {
    draw: (uu, sw) => himClothes(uu, sw, o, gold),
    armL: (uu, sw) => himHand(uu, sw, gold ? '#F0C49E' : '#E0B092', gold ? '#C9977A' : '#B9866C'),
    armR: (uu, sw) => himHand(uu, sw, gold ? '#F0C49E' : '#E0B092', gold ? '#C9977A' : '#B9866C')
  }, pose));
}

function herHand(u, sw, skin = '#F6CBA8', dk = '#CE9078') {
  paint(ellPts(0, 0, .55 * u, .5 * u, 12), { wash: skin, fill: dk, fillOp: 60, tex: .3, ink: PAL.ink, sw: sw * .65 });
}

function herClothes(u, sw, o, gold) {
  // 只画在“脖子以下”：clawd 的嘴在 -4.3u、眼在 -6u，任何盖过 -4.9u 的布料都会挡住脸。
  const dress = o.dress || (gold ? '#E4879A' : '#C99A9A');
  const dressDk = mixCol(dress, '#4A1F2A', .4);
  const dressLt = mixCol(dress, '#FFFFFF', .32);
  const hair = gold ? '#5C3A32' : '#382A2E';
  const hairLt = mixCol(hair, '#FFFFFF', .25);
  const sit = !!o.sit;
  // 裙摆后片（坐着时垫在身后，先画）
  if (sit) paint([[-4.3 * u, -3.0 * u], [-1.4 * u, -2.5 * u], [1.8 * u, -2.6 * u], [4.5 * u, -2.9 * u], [3.5 * u, -1.55 * u], [0, -1.2 * u], [-3.5 * u, -1.55 * u]],
    { wash: dressDk, tex: .45, ink: PAL.ink, sw: sw * .6 });
  const hem = sit ? -1.25 : -1.35;
  // 裙子（从胸口下沿 -3.75u 展开）
  paint([[-3.0 * u, -3.75 * u], [3.0 * u, -3.75 * u], [5.0 * u, hem * u], [2.4 * u, (hem + .18) * u], [0, (hem - .15) * u], [-2.4 * u, (hem + .18) * u], [-5.0 * u, hem * u]],
    { wash: dress, fill: dressLt, fillOp: 50, tex: .42, ink: PAL.ink, sw: sw * .75 });
  // 白色小圆领（只放两侧，避开正中的嘴）
  for (const sx of [-1, 1]) paint([[sx * 3.35 * u, -4.55 * u], [sx * 4.72 * u, -4.75 * u], [sx * 4.55 * u, -3.9 * u], [sx * 3.5 * u, -4.0 * u]],
    { wash: '#FBEAD8', tex: .2, ink: PAL.ink, sw: sw * .5 });
  // 腰带
  pen([[-4.3 * u, -3.6 * u], [-2 * u, -3.5 * u], [0, -3.55 * u], [2.2 * u, -3.5 * u], [4.3 * u, -3.6 * u]], sw * .65, dressDk, 'ink', .25);
  // 裙褶
  pen([[-2.1 * u, -3.3 * u], [-2.5 * u, -1.6 * u]], sw * .5, dressDk, 'inkfine', .2);
  pen([[0, -3.3 * u], [.1 * u, -1.5 * u]], sw * .5, dressDk, 'inkfine', .2);
  pen([[2.1 * u, -3.3 * u], [2.5 * u, -1.6 * u]], sw * .5, dressDk, 'inkfine', .2);
  // 两侧长发：贴在身体轮廓外侧（|x|>4.6u），不压眼睛
  for (const sx of [-1, 1]) {
    const pts = [[sx * 4.7 * u, -7.4 * u], [sx * 5.5 * u, -6.1 * u], [sx * 5.35 * u, -4.4 * u], [sx * 4.9 * u, -2.7 * u], [sx * 4.5 * u, -3.4 * u], [sx * 4.85 * u, -5.3 * u], [sx * 4.9 * u, -6.8 * u]];
    paint(pts, { wash: hair, fill: hairLt, fillOp: 35, tex: .45, ink: PAL.ink, sw: sw * .65 });
  }
  // 额前发（只到 -7.35u，眼睛上沿 -7u 留 0.35u）
  paint([[-4.95 * u, -7.9 * u], [-3.2 * u, -8.5 * u], [-.6 * u, -8.6 * u], [1.6 * u, -8.45 * u], [4.1 * u, -8.05 * u], [4.8 * u, -7.5 * u],
         [2.6 * u, -7.55 * u], [.4 * u, -7.4 * u], [-1.8 * u, -7.55 * u], [-3.9 * u, -7.5 * u]],
    { wash: hair, fill: hairLt, fillOp: 45, tex: .4, ink: PAL.ink, sw: sw * .65 });
}

function her(x, y, u, t, o = {}) {
  const gold = o.light !== 'night';
  const col = gold ? '#F6CBA8' : '#E6BEB2';
  const emo = o.emo || 'happy';
  const base = Object.assign({
    col, dk: gold ? '#C98F72' : '#B78C84', lt: gold ? '#FDE4CE' : '#F2D6C8',
    tintK: 0, boilKey: o.key || 'her', view: 'q', hat: o.hat ?? 'bow'
  }, feel(emo, t, o.face || {}));
  // 默认手臂垂下（同 him：clawd 默认 .2 接近平举）
  if (!o.pose || o.pose.aL === undefined) base.aL = -.5;
  if (!o.pose || o.pose.aR === undefined) base.aR = -.42;
  return clawd(x, y, u, Object.assign(base, {
    draw: (uu, sw) => herClothes(uu, sw, o, gold),
    armL: (uu, sw) => herHand(uu, sw),
    armR: (uu, sw) => herHand(uu, sw)
  }, o.pose || {}));
}

// 坐在长椅上垂下的腿（配合 noLegs）
function hangLegs(cx, hipY, u, t, o = {}) {
  const col = o.col || '#3A3550', dk = o.dk || '#2A2740';
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    const a = side * (o.swing ?? .18) * Math.sin(t * 1.9 + i * 1.2 + (o.ph || 0));
    const hip = [cx + side * 1.35 * u, hipY];
    const knee = [hip[0] + Math.sin(a) * 1.4 * u, hipY + 1.55 * u];
    const foot = [knee[0] + Math.sin(a * 1.4) * .55 * u, knee[1] + 1.45 * u];
    paint(ribbon([hip, [(hip[0] + knee[0]) / 2 + .1 * u, (hip[1] + knee[1]) / 2], knee], .95 * u, .78 * u), { wash: i ? dk : col, tex: .35, ink: PAL.ink, sw: 1 });
    paint(ribbon([knee, [(knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2], foot], .78 * u, .7 * u), { wash: i ? dk : col, tex: .35, ink: PAL.ink, sw: 1 });
    paint(rrPts(foot[0] - .3 * u, foot[1] - .3 * u, 1.3 * u, .6 * u, .28 * u), { wash: '#2A2430', tex: .3, ink: PAL.ink, sw: .9 });
  }
}

// ---------- 室内（S1） ----------
function roomBody() {
  // 墙
  band(-120, -120, W + 240, 680, '#241E33', 255, .5);
  band(-120, 520, W + 240, 60, '#2E2740', 255, .5);
  // 地板
  band(-120, 560, W + 240, 660, '#2A2333', 255, .45);
  for (let i = 0; i < 6; i++) pen([[-120, 620 + i * 96], [960, 628 + i * 96], [2040, 620 + i * 96]], .9, '#1C1727', 'ink', .3);
  // 窗洞（外面是雨夜）
  paint(rectPts(548, 128, 712, 700), { wash: '#0E1729', tex: .3, ink: PAL.ink, sw: 2 });
  paint(rectPts(566, 146, 676, 664), { wash: '#101B31', tex: .3, ink: null });
  // 窗外：虚化的街灯与店铺（bokeh）
  const bok = [[700, 300, 84, '#F2B26A'], [812, 420, 46, '#D08A5A'], [1010, 262, 58, '#9CC2DE'], [1088, 470, 38, '#FFD08A'],
               [902, 566, 70, '#C9798E'], [642, 520, 40, '#8FA8C4'], [1146, 352, 32, '#FFE0A8'], [824, 626, 54, '#5A7EA2']];
  for (const [x, y, r, c] of bok) {
    paint(ellPts(x, y, r * 1.25, r * 1.05, 22), { fill: c, fillOp: 26, bleed: .7, tex: .15, ink: null });
    paint(ellPts(x, y, r * .82, r * .68, 20), { fill: c, fillOp: 46, bleed: .55, tex: .15, ink: null });
    paint(ellPts(x, y, r * .42, r * .34, 16), { fill: mixCol(c, '#FFFFFF', .35), fillOp: 70, bleed: .4, tex: .1, ink: null });
  }
  // 雨夜的窗框
  paint(rectPts(548, 128, 712, 700), { ink: PAL.ink, sw: 2.2 });
  pen([[904, 136], [904, 812]], 7, '#1E2438', 'ink', .2);
  pen([[556, 470], [1252, 470]], 7, '#1E2438', 'ink', .2);
  // 窗台
  paint(rectPts(520, 800, 768, 26), { wash: '#3A2E3E', tex: .4, ink: PAL.ink, sw: 1.2 });
  paint(rectPts(520, 826, 768, 14), { wash: '#2A2232', tex: .4, ink: PAL.ink, sw: 1 });
  // 窗帘
  for (const [x, dir] of [[470, 1], [1300, -1]]) {
    paint([[x, 100], [x + 60 * dir, 120], [x + 74 * dir, 800], [x + 18 * dir, 812], [x + 30 * dir, 420]],
          { wash: '#5A3A48', fill: '#3E2834', fillOp: 70, tex: .5, ink: PAL.ink, sw: 1.1 });
  }
  // 落地灯（左）
  paint(rrPts(208, 950, 88, 22, 8), { wash: '#1A1520', tex: .3, ink: PAL.ink, sw: 1 });
  paint(rectPts(246, 600, 10, 356), { wash: '#1E1824', tex: .3, ink: PAL.ink, sw: 1 });
  paint([ [190, 600], [312, 600], [292, 526], [210, 526] ], { wash: '#C97A5E', fill: '#E8B06A', fillOp: 60, tex: .4, ink: PAL.ink, sw: 1.2 });
  // 床（左前）
  paint(rrPts(-80, 742, 430, 150, 14), { wash: '#3A3048', tex: .45, ink: PAL.ink, sw: 1.2 });
  paint(rrPts(-80, 700, 200, 70, 18), { wash: '#E8D8C8', tex: .35, ink: PAL.ink, sw: 1 });
  paint([[90, 706], [350, 736], [340, 890], [80, 890]], { wash: '#6E4A56', fill: '#4E3240', fillOp: 80, tex: .5, ink: PAL.ink, sw: 1.1 });
  // 地毯
  paint(ellPts(860, 986, 380, 66, 26), { wash: '#3A2C3E', tex: .5, ink: null });
  // 桌子（右）
  paint(rectPts(1320, 812, 268, 16), { wash: '#4A3428', tex: .4, ink: PAL.ink, sw: 1.1 });
  paint(rectPts(1338, 828, 12, 150), { wash: '#3A2820', tex: .3, ink: PAL.ink, sw: 1 });
  paint(rectPts(1558, 828, 12, 150), { wash: '#3A2820', tex: .3, ink: PAL.ink, sw: 1 });
  // 门（右）
  paint(rectPts(1608, 250, 264, 660), { wash: '#1A2135', tex: .35, ink: PAL.ink, sw: 1.6 });
  paint(rectPts(1626, 268, 228, 624), { wash: '#232B42', tex: .35, ink: PAL.ink, sw: 1.2 });
  paint(ellPts(1832, 590, 7, 9, 10), { wash: '#C9A06E', tex: .2, ink: PAL.ink, sw: .6 });
  // 墙上的画
  paint(rectPts(1420, 300, 150, 110), { wash: '#3A2C3E', tex: .4, ink: PAL.ink, sw: 1.2 });
  paint(rectPts(1430, 310, 130, 90), { fill: '#B98A5E', fillOp: 50, bleed: .5, tex: .6, ink: null });
}

function roomItems(t) {
  // 桌上：卡带机、两盘卡带、倒扣的相片
  walkman(t, 1400, 812, 52, -.06);
  paint(rectPts(1470, 788, 30, 20), { wash: '#C9B89A', tex: .3, ink: PAL.ink, sw: .8 });
  paint(rectPts(1476, 794, 18, 8), { wash: '#8A6A4E', tex: .2, ink: null });
  photoCard(t, 1530, 806, 46, .12, { faceDown: true });
  // 窗台上：耳机
  earphone(t, 1100, 792, 46, { col: '#E8DCC8', rot: .1 });
}

function roomLights(t) {
  glow(252, 566, 340, '#FFB46A', .3);
  glow(252, 566, 100, '#FFE2B0', .4);
  glow(960, 470, 420, '#6E8CB0', .12);
  // 窗外街灯在玻璃上的光
  glow(700, 300, 120, '#E8A55E', .2);
}

// ---------- 雨夜的合成音 ----------
// 雨点落在水洼/地面的细碎亮点
function wetGleam(t, mode) {
  if (mode === 'gold') return;
  for (let i = 0; i < 10; i++) {
    const x = 60 + hash(i * 3.9) * (W - 120);
    const y = 930 + hash(i * 7.1) * 140;
    const k = frac(t * .7 + i * .23);
    paint(ellPts(x, y, 2.2, .9, 8), { fill: '#C6D9E8', fillOp: 50 + k * 80, bleed: .3, tex: .1, ink: null });
  }
}

// ---------- 路灯（现场画，近景也清晰）----------
function lampHead(t, x, y, s = 1, o = {}) {
  const lit = o.lit !== false;
  const metal = o.metal || '#121A2A';
  const K = (px, py) => [x + px * s, y + py * s];
  // 顶盖与尖顶
  paint([K(-30, -46), K(30, -46), K(22, -58), K(-22, -58)], { wash: metal, tex: .3, ink: PAL.ink, sw: 1.2 });
  paint(ellPts(...K(0, -62), 8 * s, 5 * s, 12), { wash: metal, tex: .3, ink: PAL.ink, sw: 1 });
  // 灯罩
  paint([K(-44, 10), K(44, 10), K(30, -44), K(-30, -44)], { wash: lit ? '#2A2A34' : metal, tex: .35, ink: PAL.ink, sw: 1.4 });
  // 玻璃与灯泡
  paint([K(-32, 8), K(32, 8), K(26, -34), K(-26, -34)], { wash: lit ? '#FFE0A8' : '#2A3448', fill: lit ? '#FFF6DC' : '#8FA8C0', fillOp: lit ? 210 : 40, tex: .2, ink: PAL.ink, sw: 1 });
  if (lit) {
    paint(ellPts(...K(0, -10), 13 * s, 17 * s, 16), { wash: '#FFF6DC', fill: '#FFFFFF', fillOp: 230, tex: .1, ink: null });
    paint(ellPts(...K(0, -10), 7 * s, 9 * s, 12), { wash: '#FFFFFF', tex: .1, ink: null });
  }
  // 罩沿、支架
  pen([K(-42, 8), K(-20, 12), K(20, 12), K(42, 8)], 1.4, lit ? '#FFE7B8' : '#8FA0B8', 'inkfine', .4);
  pen([K(-6, -62), K(-6, -82)], 3 * s, metal, 'ink', .2);
  pen([K(-6, -82), K(20, -86), K(34, -72)], 3 * s, metal, 'ink', .3);
}

// S3 的「主角灯」：同一盏灯放大画，背景另画，不用街景 plate
function lampHero(t, x, y, s = 2.6) {
  const metal = '#141C2C';
  // 灯柱
  paint(ribbon([[x, y + 640 * s / 2.6], [x - 8, y + 380 * s / 2.6], [x + 4, y + 120]], 26 * s / 2.6, 16 * s / 2.6), { wash: metal, tex: .35, ink: PAL.ink, sw: 2 });
  pen([[x + 10, y + 140], [x + 26, y + 150], [x + 40, y + 120]], 3 * s / 2.6, metal, 'ink', .3);
  lampHead(t, x, y, s);
}
