// S7  1:26.23–1:46.20  争吵（19.97s / 479f）
// 歌词：如果放开手 / 是我们最后的结局
// 一个事件：他先转身走开，她伸手去够——够不着；他停下来，她递伞，被推开；
//           他走进雨里，回头一次；她撑开伞，站在雨里哭。
// reads：① 并肩走，她先停住转身 ② 他继续走，她伸手够他的袖子（先碰到、再够不着）
//        ③ 他甩开继续走 ④ 递伞 / 推开 ⑤ 他走进雨 ⑥ 她撑伞哭，冷色压下来
(() => {
  const T0 = 86.23;
  const U = 34;

  shots([[T0, (t, lt, dur) => {
    // ---------- 相机：一条连续曲线，没有切点 ----------
    const e1 = ease(seg(lt, 0, 3.4));       // 并肩走
    const e2 = ease(seg(lt, 3.4, 5.6));     // 她转身、够不到
    const e3 = ease(seg(lt, 5.6, 8.8));     // 他停半步 / 递伞
    const e4 = ease(seg(lt, 8.8, 12.6));    // 他走进雨
    const e5 = ease(seg(lt, 12.6, dur));    // 她撑伞哭
    const cx = 700 - 410 * e1 + 55 * e2 + 120 * e3 + 130 * e4 - 330 * e5;
    const cy = 706 - 4 * e2 + 6 * e3 + 4 * e4 + 12 * e5;
    const z = 1.30 + .06 * e1 + .18 * e2 + .06 * e3 - .22 * e4 + .42 * e5;
    camBegin(cx, cy, z);
    const SX = x => W / 2 + (x - cx) * z, SY = y => H / 2 + (y - cy) * z;

    // ---------- 世界：金街，越到后面越冷 ----------
    const coldK = clamp(seg(lt, 5.0, 14.2));
    if (!plate('street:gold', -140, -140, 2220, 1360, () => streetBody('gold'))) streetBody('gold');
    streetLights(t, 'gold', { lampOn: true });
    doorDetail(t, 'gold', { open: .18 });
    bench(t, 'gold');
    puddle(t, 1240, 984, 210, 'gold');
    puddle(t, 640, 990, 150, 'gold');

    // ---------- 走位 ----------
    const walkL = ease(seg(lt, 0, 3.4));
    const chase = ease(seg(lt, 6.6, 7.8));      // 她追上去递伞
    const home2 = ease(seg(lt, 12.6, 14.6));    // 她退回门口
    const herX = lerp(lerp(lerp(560, 90, walkL), 330, chase), 250, home2);
    const himX = lerp(lerp(lerp(890, 400, walkL), 640, ease(seg(lt, 3.8, 6.0))), 960, ease(seg(lt, 8.8, 11.6)));

    // 转身：她 3.3–3.75 转向他、14.4–14.9 转回门口；他 3.4–3.85 转身走开
    const tr1 = clamp(seg(lt, 3.3, 3.75)) * Math.PI;
    const tr2 = clamp(seg(lt, 14.4, 14.9)) * Math.PI;
    const th = clamp(seg(lt, 3.4, 3.85)) * Math.PI;
    const herFlip = lt < 14.4 ? (tr1 <= Math.PI / 2) : (tr2 > Math.PI / 2);
    const herSx = lt < 14.4 ? Math.abs(Math.cos(tr1)) : Math.abs(Math.cos(tr2));
    const himFlip = th <= Math.PI / 2;
    const himSx = Math.abs(Math.cos(th));

    const himMoving = (lt > .05 && lt < 3.4) || (lt > 3.9 && lt < 6.0) || (lt > 8.9 && lt < 11.5);
    const herMoving = (lt > .05 && lt < 3.35) || (lt > 6.6 && lt < 7.75) || (lt > 12.6 && lt < 14.6);
    const himPh = lt < 3.4 ? lt * 1.15 : (lt < 6 ? lt * 1.05 + .4 : lt * 1.1);
    const herPh = lt < 3.4 ? lt * 1.15 : lt * 1.0;

    // 事件
    const reach = clamp(seg(lt, 3.7, 4.2));       // 她伸手
    const yank = clamp(seg(lt, 4.2, 4.55));       // 他甩开
    const drop = clamp(seg(lt, 5.6, 6.0));        // 她的手落下去
    const carry = clamp(seg(lt, 7.0, 7.8));       // 把伞横过来递
    const shove = clamp(seg(lt, 8.15, 8.4)) * (1 - clamp(seg(lt, 8.6, 9.0)));
    const dropU = clamp(seg(lt, 8.3, 8.9));       // 伞被拍到地上
    const pickK = clamp(seg(lt, 13.2, 14.4));
    const opened = clamp(seg(lt, 14.6, 15.6));
    const hug = clamp(seg(lt, 15.8, 17.2));

    const himSwing = himMoving ? Math.sin(himPh * TAU * .9) : 0;
    const herSwing = herMoving ? Math.sin(herPh * TAU * .95) : 0;

    // ---------- 世界之后：影子 ----------
    longShadow(himX, 984, U, 1, '#8A5E3E');
    longShadow(herX, 984, U, .8, '#8A5E3E');

    // ---------- 她 ----------
    const herEmo = lt < 3.4 ? 'happy' : lt < 5.6 ? 'hopeful' : lt < 14.4 ? 'sad' : 'cry';
    her(herX, 980, U, t, {
      light: 'gold', emo: herEmo,
      pose: {
        view: 'q', flip: herFlip, sx: Math.max(.14, herSx),
        walk: herMoving ? herPh : null,
        // 伸出去的那条胳膊（朝他的那侧）：碰到 → 他甩开 → 她的手落下去
        aR: clamp(lerp(lerp(-.52, -.02, reach), -.95, drop)) + (herMoving ? .1 * herSwing : 0),
        aL: -.55 + .06 * Math.sin(t * TAU * .5) + (herMoving ? -.1 * herSwing : 0),
        dy: -.02 - .12 * hug + (herMoving ? -.03 * Math.abs(herSwing) : 0),
        rot: .05 * hug,
      },
      face: { emote: null, lookX: .28, lookY: .06, mouth: lt < 5.6 ? 'wobble' : 'frown', blush: .3, squint: .12 },
    });

    // 她的手：伸出去时的那只——指尖停在他袖子前 40px 的地方（够不着）
    if (reach > .02 && drop < .98) {
      const hx = herX + 5.2 * U * (herFlip ? -1 : 1) * (1 - drop * .55);
      const hy = 836 + 10 * drop;
      paint(ellPts(hx, hy, 17, 15, 10), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 70, tex: .3, ink: PAL.ink, sw: 1.2 });
      if (yank > .05 && yank < .95) {
        pen([[hx + 12, hy - 14], [hx + 34, hy - 26]], 2.2, XC.gWall, 'ink', .3);
        pen([[hx + 10, hy + 4], [hx + 38, hy + 2]], 2, XC.gWall, 'ink', .3);
      }
    }

    // ---------- 他 ----------
    const himEmo = lt < 3.4 ? 'relieved' : lt < 9.0 ? 'bored' : lt < 12.0 ? 'neutral' : 'sad';
    him(himX, 980, U, t, {
      light: 'gold', emo: himEmo,
      pose: {
        view: 'q', flip: himFlip, sx: Math.max(.14, himSx),
        walk: himMoving ? himPh : null,
        // 左边那条（朝着她的）：被她勾住 → 甩开（直接落到身侧）
        aL: lerp(-.55 - .14 * himSwing, -1.32, yank) + .5 * shove,
        aR: -.45 - .16 * himSwing * (lt < 3.4 || lt > 8.9 ? 1 : .4),
        dx: .34 * yank * (1 - clamp(seg(lt, 6.0, 7.0))) + .1 * shove,
        rot: -.03 * yank * (1 - clamp(seg(lt, 6.0, 8.0))),
        sq: -.05 * (lt > 4.2 ? Math.exp(-(lt - 4.2) * 7) : 0),
        lookX: lt > 11.7 && lt < 12.9 ? -.5 : .1,
      },
      face: {
        emote: null, lookX: lt > 11.7 && lt < 12.9 ? -.5 : .1, lookY: .1,
        eyes: lt > 11.7 && lt < 12.9 ? 'look' : 'narrow',
        mouth: lt < 9 ? 'flat' : 'frown', squint: .2, gloom: .2 * coldK,
      },
    });

    // ---------- 伞 ----------
    const umCol = '#D98D9C';
    if (opened < .02) {
      // 递伞：横在胸前，伞尖一直顶到他身上；被推开后落到她脚边
      const hx0 = lt < 7.0 ? herX + 5.3 * U * (herFlip ? -1 : 1) : lerp(herX + 4.6 * U, herX + 5.6 * U, carry);
      const hy0 = lerp(848, 840, carry);
      const rot0 = lerp(Math.PI, .10, carry);
      const hx = lerp(lerp(lerp(hx0, herX + 5.0 * U, shove), 430, dropU), herX + 3.4 * U, pickK);
      const hy = lerp(lerp(hy0, 946, dropU), 866, pickK);
      const rot = lerp(lerp(lerp(rot0, .34, shove), 1.28, dropU), .10, pickK);
      umbrellaClosed(t, hx, hy, 118, rot, umCol);
      if (shove > .05) pen([[hx + 40, hy - 60], [hx + 70, hy - 96]], 2.2, XC.gWall, 'ink', .3);
    }
    if (opened > .02) {
      const s = 148 * Math.max(.64, backOut(clamp(opened / .92)));
      umbrellaOpen(t, herX + 3.6 * U, 834, s, -.05 + .05 * Math.sin(t * 2.2), umCol, { drip: true });
      // 伞下那一小块暗部，把她眼睛衬出来
      paint(ellPts(herX, 792, 4.4 * U, 1.2 * U, 14), { wash: '#7A5A52', washOp: 34, tex: .5, ink: null });
    }

    // ---------- 冷色压下来（回忆里的雨，不是纯蓝） ----------
    camEnd();
    if (coldK > .01) {
      if (coldK > .25) {
        rain(t, { n: Math.round(34 * coldK), sw: 1.2, len: 46, speed: 960, wind: -.6, seed: 21, col: '#9AA6C4' });
        if (coldK > .55) rainSplash(t, 'night');
      }
      // 大面积色罩一律走 wash（带 bleed 的 fill 会把整片纸推到白）
      paint(rectPts(-140, -140, W + 280, H + 280), { wash: '#3A4E7A', washOp: 100 * coldK, tex: .45, ink: null });
      paint(rectPts(-140, -140, W + 280, H * 1.4), { wash: '#2E3F63', washOp: 46 * coldK * coldK, tex: .6, ink: null });
      paint(rectPts(-140, -140, W + 280, 420), { wash: '#46608C', washOp: 34 * coldK, tex: .7, ink: null });
      if (opened > .3) {
        // 伞还在滴
        for (let i = 0; i < 6; i++) {
          const ph = frac(lt * 1.4 + i * .37);
          speck(SX(herX + 3.6 * U) + (i - 3) * 34, SY(700) + 300 * ph, 2.2, '#C6D4EA', .2);
        }
      }
    }
  }]]);
})();
