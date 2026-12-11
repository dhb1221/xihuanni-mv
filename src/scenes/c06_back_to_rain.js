// S6  1:15.40–1:26.23  回到雨里（10.83s / 260f）
// 歌词：从不知 她的痛苦 / 分手后 的冷清雨夜
// 一个事件：长椅空了。他走过去，手按在她坐过的那块木板上，闭上眼——雨丝变金。
// reads：① 和 c05 最后一张同构图，但长椅另一边空了 ② 他走过去
//        ③ 手按在她坐过的地方 ④ 近景：闭眼，雨顺脸往下流 ⑤ 灯下的雨变金（滑向 S7）
(() => {
  const T0 = 75.40;
  const SEAT = 1320;           // S5 里她坐的位置
  const HIMX = 1080;           // 他停在这里：右手横伸过去正好按在 1320
  const U = 34;

  shots([[T0, (t, lt, dur) => {
    // ---------- 相机：一条连续的推镜，没有跳点 ----------
    const e1 = ease(seg(lt, 0, 1.6));
    const e2 = ease(seg(lt, 1.6, 3.5));
    const e3 = ease(seg(lt, 3.5, 6.2));
    const e4 = ease(seg(lt, 6.2, 9.4));
    const e5 = ease(seg(lt, 9.4, dur));
    const cx = 1055 + 3 * e1 + 27 * e2 + 75 * e3 + 85 * e4 + 7 * e5;
    const cy = 712 + 4 * e1 + 24 * e2 + 50 * e3 + 25 * e4 + 3 * e5;
    const z = 1.12 + .02 * e1 + .16 * e2 + .42 * e3 + .43 * e4 + .03 * e5;
    camBegin(cx, cy, z);
    const SX = x => W / 2 + (x - cx) * z, SY = y => H / 2 + (y - cy) * z;

    // ---------- 世界 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night', { lampOn: true });
    bench(t, 'night');
    puddle(t, 1330, 984, 190, 'night');
    puddle(t, 960, 990, 130, 'night');

    // ---------- 他 ----------
    const st = stroll(lt, 1.6, 3.5, 900, HIMX, U);
    const moving = lt > 1.6 && lt < 3.5;
    const lean = ease(seg(lt, 3.5, 4.3)) * (1 - ease(seg(lt, 5.4, 6.2)));
    const touch = clamp(seg(lt, 3.8, 4.3));
    const lift = clamp(seg(lt, 8.6, 9.4));
    const shut = clamp(seg(lt, 6.0, 6.9));
    const eo = clamp(seg(lt, 9.3, 10.0));
    const br = Math.sin(t * TAU * .42);
    const gold = clamp((lt - 8.0) / 2.3);

    longShadow(st.x, 984, U, 1, '#141A2C');
    // 灯从背后照过来（金回来的时候他先被照亮，脸还沉着）
    if (gold > .02) glow(st.x + 30, 760, 460, '#FFD9A0', .22 * gold);
    glow(st.x, 980 - 9.1 * U, 8.5 * U, '#FFE0B0', .05 + .18 * gold);
    him(st.x, 980, U, t, {
      light: 'night',
      emo: 'sad',
      pose: {
        view: 'q', flip: st.flip,
        walk: moving ? st.walk : null,
        dy: (moving ? st.dy : 0) + .30 * lean - .05 * br,
        sq: .08 * lean + .02 * br,
        rot: .014 * Math.sin(t * TAU * .3) + .04 * lean,
        // 垂着 → 落到她坐过的那块木板上（-0.68 是手刚好到椅面的角度）→ 抬起来
        aR: lerp(lerp(-.8, -.68, touch), -1.15, lift),
        aL: -.8 + .04 * br,
      },
      face: {
        emote: null,
        lookX: lerp(.06, .34, lean),
        lookY: lerp(.55, .95, lean * (1 - eo)) - .4 * eo,
        eyes: shut > .85 ? 'closed' : 'sad',
        mouth: 'frown',
        squint: .35 * shut,
      },
    });

    // 指头压上去：湿木头被压出一小圈水纹，抬手时水从指头滴下来
    if (touch > .05 && lift < .55) {
      const k = frac(lt * .9);
      pen(ellPts(SEAT, ST.seatY + 8, 8 + k * 26, (8 + k * 26) * .3, 14), .9,
          mixCol('#B4C8DA', '#1A2338', .4), 'inkfine', .4);
    }
    if (lift > .15 && lt < 10.6) {
      for (let i = 0; i < 3; i++) {
        const k = frac(lt * 1.1 + i * .33);
        if (k > .72) continue;
        const x = SEAT - 10 + i * 11, y = ST.seatY + 6 + k * 96;
        pen([[x, y], [x - 3, y + 13]], 1.35, mixCol('#C8DCE8', '#22304C', .3), 'inkfine', .4);
      }
    }
    camEnd();

    // ---------- 雨（屏幕空间：推到近景时雨丝不该跟着相机放大） ----------
    if (lt < 8.6) rainSplash(t, 'night');
    rain(t, { n: 32, sw: 1.15, len: 44, speed: 980, wind: -.2, seed: 11, col: '#7E97B8' });
    rain(t, { n: 8, near: true, sw: 1.85, len: 92, speed: 1380, wind: -.22, seed: 5 });

    // 近景：雨顺着他的脸往下流（画在屏幕上，才不会被拉成斜杠）
    const faceK = clamp((z - 1.62) / .5);
    if (faceK > .02) {
      const fx0 = SX(st.x - 4.0 * U), fx1 = SX(st.x + 4.0 * U);
      const fy0 = SY(980 - 6.6 * U), fy1 = SY(980 - 3.0 * U);
      for (let i = 0; i < 8; i++) {
        const k = frac(t * .55 + hash(i * 3.1));
        const x = lerp(fx0, fx1, hash(i * 7.7));
        const y = fy0 + k * (fy1 - fy0);
        pen([[x, y], [x - 3.5, y + 26 + hash(i) * 22]], 2.2,
            mixCol('#D8E6F2', '#2A3A52', .3), 'inkfine', .4);
      }
      // 下巴上挂着的一滴
      const dk = frac(t * .8);
      if (dk < .8) {
        const dx2 = SX(st.x + 2.1 * U), dy2 = SY(980 - 3.4 * U) + dk * 40;
        paint(ellPts(dx2, dy2, 3.6, 5.4, 10), { wash: '#CFE4F6', fillOp: 190, tex: .3, ink: null });
      }
    }

    // 后半个镜头灯下的雨丝开始变金
    if (gold > .02) {
      glow(1330, -260, 1000, XC.lampHot, .16 * gold);
      rain(t, { n: Math.round(2 + 20 * gold), sw: 1.5, len: 58, speed: 880, wind: -.24, seed: 41,
                col: mixCol('#D8C08C', '#FFC978', gold) });
      for (let i = 0; i < 12; i++) {
        const x = 1060 + hash(i * 3.3) * 520 + Math.sin(t * .6 + i) * 22;
        const y = 620 + ((t * 90 + hash(i * 5.1) * 460) % 400);
        paint(ellPts(x, y, 3 + hash(i) * 4, 2 + hash(i) * 3, 6),
              { wash: '#FFD9A0', fillOp: 200 * gold, tex: .3, ink: null });
      }
    }
  }]]);
})();
