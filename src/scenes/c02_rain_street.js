// S2  0:12.30–0:23.99  雨街
// 歌词：细雨带风湿透黄昏的街道 / 抹去雨水双眼无故地仰望 / 望向孤单的晚灯
// reads：他提着没打开的粉伞走进雨里（侧影）→ 在小卖铺雨棚下停住 → 抬臂用袖子抹掉脸上的雨 →
//        抬头看雨，雨落在脸上 → 目光越过雨，落在街尽头那盏孤单的晚灯上。
// 为什么用 side 视图：profile 的走路剪影最好读；而且只有 side 视图的近侧手臂会从身体前面扫过去，
// 才做得成"前臂横过脸"的抹脸（q 视图的近侧手臂在左边，抬起来只会在脑后）。
(() => {
  const T0 = 12.30;
  const GY = 980, GU = 36;

  // 收起的伞：库里的 umbrellaClosed 收成一条 0.18s 宽的细带，远看就是一根白棍。
  // 这里本地画一版：伞面收拢成锥形（宽一倍多）+ 两道伞骨 + 金属伞尖 + 手柄钩。
  function closedUmb(x, y, s, rot, col) {
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const P = (px, py) => [x + px * s * cs - py * s * sn, y + px * s * sn + py * s * cs];
    const dk = mixCol(col, PAL.ink, .3), lt = mixCol(col, '#FFFFFF', .38);
    paint([P(-.17, -.06), P(-.2, -.5), P(-.13, -1.16), P(.13, -1.16), P(.2, -.5), P(.17, -.06)],
      { wash: col, fill: dk, fillOp: 55, tex: .3, ink: PAL.ink, sw: 1.3 });
    pen([P(-.08, -1.06), P(-.13, -.5), P(-.11, -.1)], 1.0, dk, 'inkfine', .4);
    pen([P(.08, -1.06), P(.13, -.5), P(.11, -.1)], 1.0, dk, 'inkfine', .4);
    pen([P(-.04, -1.02), P(-.06, -.4)], 1.2, lt, 'inkfine', .3);
    pen([P(0, -1.16), P(0, -1.4)], 2.4, '#4A4550', 'ink', 0);
    pen([P(0, -.04), P(-.05, .1), P(-.2, .08)], 2.4, '#3A2A24', 'ink', .4);
  }

  shots([[T0, (t, lt, dur) => {
    const st = stroll(t, 12.85, 18.2, 250, 905, GU);
    const st2 = stroll(t, 22.4, 23.9, 905, 1050, GU);
    const walking = lt < 5.9 || lt > 10.6;
    const hx = lt < 5.9 ? st.x : (lt > 10.6 ? st2.x : 905);

    // ---------- 镜头 ----------
    let cx = 700, cy = 630, z = 1.08;
    if (lt < 1.5) {
      const k = ease(lt / 1.5); cx = lerp(700, 820, k); cy = lerp(630, 650, k);
    } else if (lt < 5.9) {                       // 跟拍：镜头在他前面一点
      const k = ease((lt - 1.5) / 4.4);
      cx = lerp(820, st.x + 130, k); cy = 662; z = lerp(1.08, 1.14, k);
    } else if (lt < 8.0) {                       // 停住，推近
      const k = ease((lt - 5.9) / 2.1);
      cx = lerp(st.x + 130, 880, k); cy = lerp(662, 706, k); z = lerp(1.14, 1.5, k);
    } else if (lt < 10.0) {                      // 抹脸 / 抬头：再推
      const k = ease((lt - 8.0) / 2.0);
      cx = lerp(880, 890, k); cy = lerp(706, 692, k); z = lerp(1.5, 1.62, k);
    } else {                                     // 拉回，摇向街那头的晚灯
      const k = ease((lt - 10.0) / 1.69);
      cx = lerp(890, 1370, k); cy = lerp(692, 520, k); z = lerp(1.62, 1.2, k);
    }
    camBegin(cx, cy, z);

    // ---------- 街 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night');
    doorDetail(t, 'night', { open: .12 });
    puddle(t, 640, 1030, 130, 'night');
    puddle(t, 1690, 1024, 120, 'night');
    wetGleam(t, 'night');
    bench(t, 'night');
    rain(t, { n: 26, seed: 1 });

    // ---------- 他 ----------
    const wipeK = clamp(seg(lt, 6.0, 6.4)) * (1 - clamp(seg(lt, 7.0, 7.4)));
    const lookUp = clamp(seg(lt, 7.4, 8.3));
    const gaze = clamp(seg(lt, 9.9, 10.5));
    const sway = walking ? 0 : .012 * Math.sin(t * 1.2);
    let pose;
    if (walking) {
      const w = lt < 5.9 ? st : st2;
      pose = Object.assign({}, w, { view: 'side', flip: false, aL: -.40 + .06 * Math.sin(t * 6.2) });
    } else {
      // 站定：先把肩塌下来，再抬手抹脸、抬头
      pose = {
        view: 'side', flip: false,
        dy: sway - .1 * wipeK, rot: sway * .5 - .03 * wipeK,
      };
    }
    // 抹脸：手臂从身侧抬到额头（6.05–6.45），顺着脸往下拖（6.45–7.05），再落回身侧（7.05–7.5）
    if (!walking) {
      let arm = .18;
      if (lt > 6.05) {
        arm = .18 + (2.62 - .18) * ease(seg(lt, 6.05, 6.45));
        arm = lerp(arm, 1.72, ease(seg(lt, 6.45, 7.05)));
        arm = lerp(arm, .18, ease(seg(lt, 7.05, 7.5)));
      }
      pose.aL = arm;
    }
    pose.dy = (pose.dy || 0) - lookUp * .18;
    // 情绪：sad（走在雨里）→ 抹完脸抬起来是 neutral → 望向晚灯 hopeful
    const face = emotions(t, [[0, 'sad', { emote: null }], [7.3, 'neutral', { emote: null }], [9.9, 'hopeful', { emote: null }]]);
    delete face.col; delete face.dk; delete face.lt; face.tint = null; face.tintK = 0;
    face.lookY = lerp(0, -.85, lookUp); face.lookX = lerp(-.2, .5, gaze);
    if (wipeK > .05) { face.eyes = 'squeeze'; face.squint = .85; face.mouth = 'flat'; }
    else { face.squint = .15 + .35 * lookUp; face.eyes = lookUp > .5 ? 'sleepy' : (face.eyes || 'normal'); }

    // 伞：在远侧那只手里（画在他之前，从他身后露出来），近侧的手才能空出来抹脸
    closedUmb(hx - 3.4 * GU, GY - 4.1 * GU + (pose.dy || 0) * GU, 140, .12 + .04 * Math.sin(t * 1.7), XC.pink);
    him(hx, GY, GU, t, { light: 'night', face, pose });

    // 甩掉的雨点
    if (wipeK > .08) {
      const k2 = wipeK;
      for (let i = 0; i < 3; i++) {
        const a = -1.3 + i * .6;
        paint(ellPts(hx + 1.4 * GU + Math.cos(a) * (26 + 14 * k2), 980 - 6.0 * GU + Math.sin(a) * (20 + 10 * k2), 2.4, 2, 8),
          { fill: '#C6D9E8', fillOp: 110, ink: null });
      }
    }

    // ---------- 雨（近处）----------
    rain(t, { n: 14, near: true, seed: 7 });
    rainSplash(t, 'night');

    camEnd();
  }]]);
})();
