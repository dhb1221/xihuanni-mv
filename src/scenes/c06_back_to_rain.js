// S6  1:15.40–1:26.23  回到雨里（间奏 · 10.83s / 260f）
// S5 最后一帧（金色、两个人坐着）在这里被硬切回同一个构图：长椅还在，她不见了。
// 一个事件：他终于伸手去摸她坐过的那块木板——是湿的、凉的——然后闭起眼睛让雨打在脸上。
// reads：① 雨还在，长椅是空的 ② 他走到她那头 ③ 手落在她坐过的木板上 ④ 他直起身，闭眼
//        ⑤ 近景：雨顺脸流下 ⑥ 灯下的雨丝一点点变金（闪回，接 S7 的金色街道）
(() => {
  const T0 = 75.40;
  const SEAT = 1320;   // 她坐过的地方（= S5 的 herX）
  const U = 34;

  shots([[T0, (t, lt, dur) => {
    // ---------- 相机：只往前推，没有任何切点 ----------
    const e1 = ease(seg(lt, 0, 1.6));     // 先几乎不动，让"空了"落进眼睛里
    const e2 = ease(seg(lt, 1.6, 3.5));   // 跟着他走过长椅
    const e3 = ease(seg(lt, 3.5, 5.2));   // 手落下去
    const e4 = ease(seg(lt, 5.2, 8.0));   // 推到他脸上
    const e5 = ease(seg(lt, 8.0, dur));   // 金回来
    const cx = 1055 + 7 * e1 + 88 * e2 + 50 * e3 + 75 * e4 + 10 * e5;
    const cy = 712 + 4 * e1 + 24 * e2 + 20 * e3 + 30 * e4 + 2 * e5;
    const z = 1.12 + .02 * e1 + .18 * e2 + .21 * e3 + .80 * e4 + .15 * e5;
    camBegin(cx, cy, z);
    const SX = x => W / 2 + (x - cx) * z, SY = y => H / 2 + (y - cy) * z;

    // ---------- 世界 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night');
    bench(t, 'night');
    // 她坐过的那块木板：被雨泡出的浅色印子，边沿还挂着水光
    paint(ellPts(SEAT, ST.seatY - 2, 58, 9, 16), { wash: '#9DB4CC', washOp: 44, tex: .6, ink: null });
    paint(ellPts(SEAT, ST.seatY + 1, 40, 4, 14), { fill: '#5E7C94', fillOp: 70, tex: .25, ink: null });
    puddle(t, 1230, 1008, 210, 'night');

    // ---------- 他 ----------
    const st = stroll(lt, 1.6, 3.5, 900, 1240, U);
    const moving = lt > 1.6 && lt < 3.5;
    const lean = ease(seg(lt, 3.5, 4.3)) * (1 - ease(seg(lt, 5.0, 6.0)));
    const touch = clamp(seg(lt, 3.8, 4.3));
    const lift = clamp(seg(lt, 5.1, 6.0));
    const shut = clamp(seg(lt, 6.0, 6.9));
    const eo = clamp(seg(lt, 9.3, 10.4));
    const br = Math.sin(t * TAU * .42);
    const gold = clamp((lt - 8.0) / 2.3);

    longShadow(st.x, 984, U, 1, '#141A2C');
    if (lt < 5.4) rainSplash(t, 'night');

    him(st.x, 980, U, t, {
      light: lt > 9.2 ? 'dawn' : 'night',
      emo: 'sad',
      pose: {
        view: 'q', flip: false,
        walk: moving ? st.walk : null,
        dy: (moving ? -Math.abs(Math.sin(st.walk * Math.PI)) * .45 : 0) + .5 * lean - .05 * br,
        sq: .1 * lean + .02 * br,
        rot: .014 * Math.sin(t * TAU * .3) + .05 * lean,
        aR: lerp(lerp(-.8, -1.26, touch), -.28, lift),   // 垂着 → 落到木板上 → 抬起来
        aL: -.8 + .04 * br,
      },
      face: {
        emote: null,
        lookX: .06,
        lookY: lerp(lerp(.55, .95, lean), -.4, eo),
        eyes: shut > .85 ? 'closed' : 'sad',
        squint: .9 * shut,
        mouth: 'frown',
      },
    });

    // 指头压上去：湿木头被压出一小圈水纹，抬手时水从指头滴下来
    if (touch > .05 && lift < .55) {
      const k = frac(lt * .9);
      const r = 8 + k * 26;
      pen(ellPts(SEAT + 4, ST.seatY + 9, r, r * .3, 14), .8, mixCol('#B4C8DA', '#1A2338', .4), 'inkfine', .4);
    }
    if (lift > .15 && lt < 7.4) {
      for (let i = 0; i < 3; i++) {
        const k = frac(lt * 1.1 + i * .33);
        if (k > .72) continue;
        const x = SEAT - 10 + i * 11, y = ST.seatY + 6 + k * 96;
        pen([[x, y], [x - 3, y + 13]], 1.35, mixCol('#C8DCE8', '#22304C', .3), 'inkfine', .4);
      }
    }
    camEnd();

    // ---------- 雨（屏幕空间：推进到近景时雨丝不该跟着相机一起放大） ----------
    rain(t, { n: 44, sw: 1.15, len: 44, speed: 980, wind: -.2, seed: 11, col: '#7E97B8' });
    rain(t, { n: 12, near: true, sw: 1.95, len: 96, speed: 1460, wind: -.22, seed: 5 });

    // ---------- 近景：雨顺脸流下来 ----------
    const faceK = clamp((z - 1.65) / .5);
    if (faceK > .02) {
      const fx0 = SX(1240 - 4.2 * U), fx1 = SX(1240 + 4.6 * U);
      const fy0 = SY(980 - 8.4 * U), fy1 = SY(980 - 3.4 * U);
      for (let i = 0; i < 8; i++) {
        const ph = frac(t * .52 + hash(i * 2.7));
        const x = lerp(fx0, fx1, hash(i * 5.3) * .9 + .05) + Math.sin(t * 1.2 + i) * 3;
        const y = lerp(fy0, fy1, ph);
        if (y > fy1 - 24) continue;
        pen([[x + 3, y], [x, y + 30]], 1.5, mixCol('#DCEBF2', '#33456E', .35), 'inkfine', .4);
        paint(ellPts(x, y + 30, 2.2, 2.9, 8), { fill: '#EAF4FA', fillOp: 120 * faceK, tex: .1, ink: null });
      }
      // 下巴尖上挂着的一滴水
      const dk = frac(lt * .5);
      paint(ellPts(SX(1240 + 1.3 * U), SY(980 - 3.6 * U) + dk * 46, 2.4 + dk * 2, 3.4 + dk * 3, 10),
            { fill: '#DCEEF6', fillOp: 140, tex: .1, ink: null });
    }

    // ---------- 灯下的雨开始被照成金色 ----------
    if (gold > .01) {
      glow(1330, -300, 1000, XC.lampHot, .18 * gold);
      glow(760, 300, 620, '#F0C98E', .08 * gold);
      rain(t, { n: Math.round(2 + 20 * gold), near: true, sw: 1.5, len: 82, speed: 1400, wind: -.2, seed: 31, col: '#F5CE94', mix: '#8A6A3E' });
      for (let i = 0; i < 12; i++) {
        const s = hash(i * 4.7), s2 = hash(i * 9.1 + 3);
        const x = 520 + s * 1360 + Math.sin(t * .5 + i) * 16;
        const y = 900 - frac(s2 + t * .035) * 780;
        const r = 1.5 + hash(i * 6.3) * 3;
        paint(ellPts(x, y, r, r, 8), { fill: '#FFF0CC', fillOp: (40 + hash(i) * 90) * gold, tex: .1, ink: null });
      }
    }
  }]]);
})();
