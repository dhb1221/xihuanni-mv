// S7  1:26.23–1:46.20  争吵 / 她递伞（19.97s / 479f）
// 歌词：满带理想的我曾经多冲动 / 屡怨与她相爱难有自由 / 愿你此刻可会知 / 是我衷心的说声
// 一个事件：她伸手拉他，他甩开——从那一秒起，金色开始下雨。
// reads：① 金色黄昏，两个人并排往她家走（中间已经隔着一个身位） ② 门口她转身伸手拉他
//        ③ 他甩开，她的手停在半空 ④ 金色开始下雨 ⑤ 她把伞递到他胸前 ⑥ 他推开伞，走进雨里
//        ⑦ 他回头看她 ⑧ 她一个人撑开伞，低下头哭
// 走位要点：两个人相隔 500（=14.7u），各自的手臂横伸出去正好在中间碰上；
//           少一点就会叠成一个箱子，多一点就碰不到。
(() => {
  const T0 = 86.23;
  const HERX = 130, HIMX = 630, GAIT = 500;
  const U = 34;

  shots([[T0, (t, lt, dur) => {
    const coldK = ease(seg(lt, 5.8, 14.0));   // 金色一路褪成冷色（不是纯蓝，是回忆里的雨）
    const rainK = clamp(seg(lt, 5.6, 8.2));

    // ---------- 相机：全程连续 ----------
    const e1 = ease(seg(lt, 0, 3.6));      // 跟着走
    const e2 = ease(seg(lt, 3.6, 6.2));    // 推近到手和脸
    const e3 = ease(seg(lt, 6.2, 9.2));    // 停住
    const e4 = ease(seg(lt, 9.2, 12.4));   // 跟着他走开，退一点
    const e5 = ease(seg(lt, 12.4, dur));   // 摇回她，推近
    const cx = 660 - 270 * e1 - 10 * e2 + 90 * e4 - 170 * e5;
    const cy = 700 - 8 * e2 + 10 * e5;
    const z = 1.30 + .32 * e2 - .22 * e4 + .45 * e5;
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:gold', -140, -140, 2220, 1360, () => streetBody('gold'))) streetBody('gold');
    streetLights(t, 'gold');
    doorDetail(t, 'gold', { open: false });
    if (coldK < .95) goldDust(t, Math.round(22 * (1 - coldK)));

    // ---------- 走位 ----------
    const walkK = ease(seg(lt, 0, 3.4));
    const walkA = 4.6 * walkK;
    const herX = lerp(560, HERX, walkK);
    const himX = herX + GAIT;
    const walking = lt < 3.42;
    // 她 3.6 转身面对他；14.5 又转回去面对家门
    const tr1 = clamp(seg(lt, 3.6, 4.15)) * Math.PI;
    const tr2 = clamp(seg(lt, 14.5, 15.0)) * Math.PI;
    const herFlip = lt < 14.5 ? (tr1 <= Math.PI / 2) : (tr2 > Math.PI / 2);
    const herSX = Math.max(.12, Math.abs(Math.cos(lt < 14.5 ? tr1 : tr2)));
    // 他 8.6 转身走开；11.8 回头
    const th1 = clamp(seg(lt, 8.6, 9.15)) * Math.PI;
    const th2 = clamp(seg(lt, 11.8, 12.35)) * Math.PI;
    const himFlip = lt < 11.8 ? (th1 < Math.PI / 2) : (th2 > Math.PI / 2);
    const himSX = Math.max(.12, Math.abs(Math.cos(lt < 11.8 ? th1 : th2)));

    // ---------- 事件 ----------
    const reach = clamp(seg(lt, 4.2, 4.9));            // 她伸手
    const away = clamp(seg(lt, 5.6, 6.1));             // 他甩开
    const hang = 1 - clamp(seg(lt, 6.2, 6.8));         // 她的手停在半空，然后才放下
    const offer = clamp(seg(lt, 6.5, 7.5));            // 她递伞
    const pushed = clamp(seg(lt, 8.1, 8.7));           // 他推开
    const leave = clamp(seg(lt, 9.1, 11.8));           // 他走进雨
    const opened = clamp(seg(lt, 14.6, 15.6));         // 她撑开伞
    const hug = clamp(seg(lt, 15.8, 17.0));
    const shove = clamp(seg(lt, 7.9, 8.25)) * (1 - clamp(seg(lt, 8.45, 8.95)));  // 他伸手把伞推开

    const walkOffX = lerp(HIMX, 950, ease(leave));
    const hx = lt < 9.1 ? himX : walkOffX;

    // ---------- 她 ----------
    const herEmo = lt < 4.4 ? 'happy' : lt < 5.6 ? 'hopeful' : lt < 8.1 ? 'sad' : 'cry';
    her(herX, 980, U, t, {
      light: 'gold',
      emo: herEmo,
      pose: {
        view: 'q', flip: herFlip, sx: herSX,
        walk: walking ? walkA : null,
        dy: walking ? -Math.abs(Math.sin(walkA * Math.PI)) * .3 : .02 * hug,
        rot: -.02 * hug + .01 * Math.sin(t * TAU * .4),
        // 她那只手（朝他那边）：抬起来拉住他 → 停在半空 → 收回来
        aR: lerp(lerp(lerp(-.75, -.02, reach), -.55, away * hang), -.9 + .05 * hug, ease(seg(lt, 8.6, 9.4))),
        // 到结尾撑伞：手要抬到伞柄那里
        aL: herEmo === 'cry'
          ? lerp(-.6, .85, ease(clamp(seg(lt, 13.4, 14.8)))) + .06 * Math.sin(t * TAU * 2.4)
          : -.62,
      },
      face: {
        emote: null,
        lookX: lt < 4.4 ? .35 : (lt < 6 ? .5 : .1),
        lookY: lt < 4.4 ? .1 : (lt < 6 ? -.05 : .5 + .1 * hug),
        mouth: lt < 4.4 ? 'smile' : lt < 8.1 ? 'wobble' : 'wail',
        eyes: lt < 4.4 ? 'happy' : lt < 5.6 ? 'shine' : lt < 8.1 ? 'teary' : 'cry',
        blush: lt < 4.4 ? .35 : 0,
        squint: lt > 8.1 ? .45 : 0,
      },
    });

    // ---------- 他 ----------
    him(hx, 980, U, t, {
      light: 'gold',
      emo: lt < 5.2 ? 'bored' : lt < 9.0 ? 'angry' : 'sad',
      pose: {
        view: 'q', flip: himFlip, sx: himSX,
        walk: lt < 9.1 ? (walking ? walkA : null) : (leave < .98 ? 3.2 * leave : null),
        dy: (lt < 4.4 && walking) ? -Math.abs(Math.sin(walkA * Math.PI)) * .3 : 0,
        rot: .02 + .07 * away - .03 * reach,
        // 他那只手也伸出去（她要拉的就是这只），被拉住，然后再抽走
        aR: lerp(lerp(lerp(-.85, -.02, ease(seg(lt, 3.9, 4.4))), -1.3, ease(away)), -.45, ease(shove)),
        aL: -.62 + .45 * ease(pushed),
        dx: .22 * ease(away) + .1 * Math.sin(t * TAU * 16) * (away > 0 && away < 1 ? 1 : 0),
      },
      face: {
        emote: null,
        lookX: lt < 5.6 ? .5 : lt < 9.0 ? -.35 : (lt < 12.4 ? .45 : -.3),
        lookY: lt < 5.6 ? .35 : lt < 9.0 ? -.15 : .45,
        mouth: lt < 9.0 ? 'flat' : 'frown',
        eyes: lt < 12.4 ? 'narrow' : 'sad',
        gloom: lt > 5.6 ? .25 : .1,
      },
    });

    // ---------- 她的手：画在他之后，才不会被他的身体吃掉 ----------
    // 他抽手以后，她的手还停在半空（这就是这一镜的题眼）
    if (lt > 4.4 && lt < 9.2) {
      const k = ease(reach);
      const px = lerp(348, herX + 5 * U + 2.2 * U, k);   // 从身侧挪到指尖
      const py = 980 - 4.5 * U + lerp(60, 2, k) + (1 - hang) * 41;
      paint(ellPts(px, py, 15, 13, 12), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 55, tex: .3, ink: PAL.ink, sw: 1.2 });
    }
    // 他甩手时的两笔动作线
    if (away > .05 && away < .92) {
      for (let i = 0; i < 2; i++) {
        const a = -.55 - i * .22;
        const ox = himX - 5 * U - 2.2 * U + 30;
        pen([[ox + Math.cos(a) * 40, 842 + Math.sin(a) * 30], [ox + Math.cos(a) * 96, 842 + Math.sin(a) * 62]],
            1.7, mixCol(XC.gold2, PAL.ink, .3), 'inkfine', .35);
      }
    }

    // ---------- 伞（画在两个人之后） ----------
    const carryK = ease(offer);                        // 她把它递出去
    const dropK = ease(pushed);                        // 被他推开，掉在地上
    const pickK = ease(clamp(seg(lt, 13.3, 14.6)));    // 她弯腰捡起来
    // 手柄一直跟着她那只手：身侧 → 胸前横着递出去 → 被推掉在地上 → 捡起来
    const ux = lerp(lerp(lerp(355, 330, carryK), 300, dropK), 296, pickK);
    const uy = lerp(lerp(lerp(882, 806, carryK), 950, dropK), 850, pickK);
    const ur = lerp(lerp(lerp(.55, 1.50, carryK), 1.57, dropK), -.05, pickK);
    if (opened < .02) {
      umbrellaClosed(t, ux, uy, 130, ur, '#D98D9C');
    } else {
      const s = 150 * Math.max(.62, backOut(clamp(opened / .92)));
      umbrellaOpen(t, 300, 830, s, -.04 + .03 * Math.sin(t * .9), '#D98D9C', { drip: opened > .9 });
    }
    camEnd();

    // ---------- 雨（屏幕空间） ----------
    if (rainK > .01) {
      rain(t, { n: Math.round(34 * rainK), sw: 1.15, len: 46, speed: 1000, wind: -.16, seed: 21, col: '#7E97B8' });
      if (rainK > .5) rain(t, { n: Math.round(8 * (rainK - .5) * 2), near: true, sw: 1.9, len: 92, speed: 1420, wind: -.18, seed: 3 });
    }

    // ---------- 冷色压下来（金色的街道还在，只是被雨和暗调透过去） ----------
    if (coldK > .01) {
      paint(rectPts(-40, -40, W + 80, H + 80), { fill: '#3A4E7A', fillOp: 108 * coldK, bleed: 1, tex: .5, ink: null });
      paint(rectPts(-40, -40, W + 80, H + 80), { wash: '#2E3F63', washOp: 56 * coldK * coldK, tex: .85, ink: null });
      paint(rectPts(-40, -40, W + 80, 540), { fill: '#46608C', fillOp: 40 * coldK, bleed: .95, tex: .6, ink: null });
    }
  }]]);
})();
