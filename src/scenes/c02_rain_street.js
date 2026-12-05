// S2  0:12.30–0:23.99  雨街
// 歌词：细雨带风湿透黄昏的街道 / 抹去雨水双眼无故地仰望 / 望向孤单的晚灯
// reads：他提着没打开的粉伞走进雨里 → 在小卖铺雨棚下停住 → 用袖子抹掉脸上的雨 → 抬头看雨 →
//        目光越过雨，落在街尽头那盏晚灯上。
(() => {
  const T0 = 12.30;

  shots([[T0, (t, lt, dur) => {
    const st = stroll(t, 12.85, 18.2, 250, 905, 36);
    const hx = st.x;

    // ---------- 镜头 ----------
    let cx = 700, cy = 630, z = 1.08;
    if (lt < 1.5) {
      const k = ease(lt / 1.5); cx = lerp(700, 820, k); cy = lerp(630, 650, k);
    } else if (lt < 5.9) {
      const k = ease((lt - 1.5) / 4.4);
      cx = lerp(820, hx + 150, k); cy = 660; z = lerp(1.08, 1.14, k);
    } else if (lt < 8.0) {
      const k = ease((lt - 5.9) / 2.1);
      cx = lerp(hx + 150, hx - 30, k); cy = lerp(660, 706, k); z = lerp(1.14, 1.46, k);
    } else if (lt < 10.0) {
      const k = ease((lt - 8.0) / 2.0);
      cx = lerp(hx - 30, hx - 10, k); cy = lerp(706, 690, k); z = lerp(1.46, 1.62, k);
    } else {
      const k = ease((lt - 10.0) / 1.69);
      cx = lerp(hx - 10, 1370, k); cy = lerp(690, 520, k); z = lerp(1.62, 1.2, k);
    }
    camBegin(cx, cy, z);

    // ---------- 街 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night');
    doorDetail(t, 'night', { open: .12 });
    puddle(t, 640, 1030, 130, 'night');
    puddle(t, 1210, 1056, 170, 'night');
    puddle(t, 1690, 1024, 120, 'night');
    wetGleam(t, 'night');
    mistBand(t, 700, XC.mist, 12);
    rain(t, { n: 46, seed: 1 });
    bench(t, 'night');

    // ---------- 他 ----------
    const walking = lt < 5.9 || lt > 10.6;
    const wipeK = clamp(seg(lt, 6.0, 6.35)) * (1 - clamp(seg(lt, 7.0, 7.35)));
    const lookUp = clamp(seg(lt, 7.4, 8.3));
    const gaze = clamp(seg(lt, 9.9, 10.5));
    const sway = walking ? 0 : .01 * Math.sin(t * 1.2);
    let pose;
    if (lt < 5.9) {
      pose = Object.assign({}, st, { aL: .22, aR: -.22 });
    } else if (lt <= 10.6) {
      pose = {
        view: 'q', flip: false, aL: .22 - .1 * wipeK, aR: -.22,
        dy: sway, rot: sway * .5,
      };
    } else {
      pose = Object.assign({}, stroll(t, 22.9, 24.0, 905, 1010, 36), { aL: .22, aR: -.22 });
    }
    // 抹脸：左臂抬到脸侧
    if (wipeK > 0) pose.aL = lerp(.22, 2.15, wipeK);
    // 抬头
    const dyUp = -lookUp * .18;
    const face = Object.assign(
      { lookY: lerp(0, -.85, lookUp), squint: .15 + .35 * lookUp, lookX: -.1 },
      wipeK > 0 ? { eyes: 'squeeze', squint: .8, mouth: 'flat' } : {}
    );
    if (gaze > 0) { face.lookY = lerp(face.lookY, -.55, gaze); face.lookX = lerp(face.lookX, .5, gaze); }
    const emo = wipeK > .5 ? 'sad' : 'sad';
    him(pose.x ?? hx, 980, 36, t, { light: 'night', emo, face, pose: Object.assign(pose, { dy: (pose.dy || 0) + dyUp }) });

    // 他手里的粉伞（一直没打开）
    const ux = (pose.x ?? hx) + 4.3 * 36, uy = 980 - 4.3 * 36 + (pose.dy || 0) * 36;
    umbrellaClosed(t, ux, uy, 156, .2, XC.pink);

    // 抹脸的那只手
    if (wipeK > .05) {
      const k2 = wipeK;
      const hxx = (pose.x ?? hx) + 3.6 * 36, hyy = 980 - (6.0 - 2.4 * k2) * 36;
      paint(ellPts(hxx, hyy, 15, 19, 12), { wash: '#E0B092', fill: '#C08E74', fillOp: 80, tex: .3, ink: PAL.ink, sw: 1.1 });
      // 甩掉的雨点
      for (let i = 0; i < 3; i++) {
        const a = -1.2 + i * .7;
        paint(ellPts(hxx + Math.cos(a) * (22 + 10 * k2), hyy + Math.sin(a) * (18 + 8 * k2), 2.4, 2, 8), { fill: '#C6D9E8', fillOp: 120, ink: null });
      }
    }

    // ---------- 雨（近处）----------
    rain(t, { n: 22, near: true, seed: 7 });
    rainSplash(t, 'night');

    camEnd();
  }]]);
})();
