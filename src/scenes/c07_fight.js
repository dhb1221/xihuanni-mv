// S7  1:26.23–1:46.20  争吵 / 她递伞（19.97s / 479f）
// 歌词：满带理想的我曾经多冲动 / 屡怨与她相爱难有自由 / 愿你此刻可会知 / 是我衷心的说声
// 一个事件：她伸手拉他，他甩开——从那一秒起，金色开始下雨。
// reads：① 金色黄昏，两个人并排往她家走（中间已经隔着一个身位） ② 门口她转身伸手拉他
//        ③ 他甩开，说了重话 ④ 金色开始下雨 ⑤ 她把伞递到他胸前 ⑥ 他推开伞，走进雨里
//        ⑦ 他回头看她 ⑧ 她一个人撑开伞，低下头哭
(() => {
  const T0 = 86.23;
  const HERX = 200, HIMX = 530, GAIT = 330;

  shots([[T0, (t, lt, dur) => {
    const coldK = ease(seg(lt, 5.8, 14.0));   // 金色一路褪成冷色（不是纯蓝，是回忆里的雨）
    const rainK = clamp(seg(lt, 5.6, 8.2));

    // ---------- 相机：全程连续，只有一次跟着他回头摇回她 ----------
    const e1 = ease(seg(lt, 0, 3.6));
    const e2 = ease(seg(lt, 3.6, 9.0));
    const e3 = ease(seg(lt, 9.0, 12.6));
    const e4 = ease(seg(lt, 12.6, 15.0));
    const e5 = ease(seg(lt, 15.0, dur));
    const cx = 640 - 170 * e1 - 15 * e2 + 45 * e3 - 200 * e4 - 38 * e5;
    const cy = 700 - 10 * e2 + 10 * e3;
    const z = 1.30 + .16 * e2 - .16 * e3 + .42 * e4 + .26 * e5;
    camBegin(cx, cy, z);

    // ---------- 世界 ----------
    if (!plate('street:gold', -140, -140, 2220, 1360, () => streetBody('gold'))) streetBody('gold');
    streetLights(t, 'gold');
    doorDetail(t, 'gold', { open: false });
    if (coldK < .95) goldDust(t, Math.round(24 * (1 - coldK)));

    // ---------- 走位 ----------
    const walkK = ease(seg(lt, 0, 3.4));
    const walkA = 4.6 * walkK;
    const herX = lerp(560, HERX, walkK);
    const himX = herX + GAIT;
    const walking = lt < 4.4;
    // 她 3.6 转身面对他；14.5 又转回去面对家门（不再看他）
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
    const reach = clamp(seg(lt, 4.5, 5.0));            // 她伸手
    const away = clamp(seg(lt, 5.5, 5.95));            // 他甩开
    const offer = clamp(seg(lt, 6.3, 7.4));            // 她递伞
    const pushed = clamp(seg(lt, 8.1, 8.6));           // 他推开
    const leave = clamp(seg(lt, 9.1, 11.8));           // 他走进雨
    const opened = clamp(seg(lt, 14.6, 15.6));         // 她撑开伞
    const hug = clamp(seg(lt, 15.8, 17.0));

    const walkOffX = lerp(HIMX, 800, ease(leave));
    const hx = lt < 9.1 ? himX : walkOffX;

    // ---------- 她 ----------
    const herEmo = lt < 4.4 ? 'happy' : lt < 5.5 ? 'hopeful' : lt < 8.1 ? 'teary' : 'cry';
    her(herX, 980, 34, t, {
      light: 'gold',
      emo: herEmo,
      pose: {
        view: 'q', flip: herFlip, sx: herSX,
        walk: walking ? walkA : null,
        dy: walking ? -Math.abs(Math.sin(walkA * Math.PI)) * .3 : 0,
        rot: -.02 * hug + .01 * Math.sin(t * TAU * .4),
        aL: herEmo === 'cry' ? .85 + .12 * Math.sin(t * TAU * 3.1) : -.55,
        aR: lerp(lerp(-.7, .2, ease(reach)), -.32, ease(away)),
      },
      face: {
        emote: null,
        lookX: lt < 4.4 ? .35 : (lt < 6 ? .5 : .1),
        lookY: lt < 4.4 ? .1 : (lt < 6 ? -.05 : .55 + .1 * hug),
        mouth: lt < 4.4 ? 'smile' : lt < 5.5 ? 'wobble' : 'wail',
        eyes: lt < 4.4 ? 'happy' : lt < 5.5 ? 'shine' : 'cry',
        blush: lt < 4.4 ? .35 : 0,
        squint: lt > 8.1 ? .45 : 0,
      },
    });

    // ---------- 他 ----------
    him(hx, 980, 34, t, {
      light: 'gold',
      emo: lt < 5.6 ? 'bored' : lt < 9.0 ? 'angry' : 'sad',
      pose: {
        view: 'q', flip: himFlip, sx: himSX,
        walk: lt < 9.1 ? (walking ? walkA : null) : (leave < .98 ? 3.2 * leave : null),
        dy: (lt < 4.4 && walking) ? -Math.abs(Math.sin(walkA * Math.PI)) * .3 : 0,
        rot: .02 + .05 * away - .03 * reach,
        aL: -.6 + .5 * ease(pushed),
        aR: lerp(lerp(-.8, .12, ease(reach)), -.8, ease(away)),   // 她拉住的那只手
        dx: .1 * Math.sin(t * TAU * 16) * (away > 0 && away < 1 ? 1 : 0),
      },
      face: {
        emote: null,
        lookX: lt < 5.6 ? .5 : lt < 9.0 ? -.35 : (lt < 12.4 ? .45 : -.3),
        lookY: lt < 5.6 ? .35 : lt < 9.0 ? -.15 : .45,
        mouth: lt < 9.0 ? 'flat' : 'frown',
        eyes: lt < 5.6 ? 'narrow' : lt < 9.0 ? 'narrow' : 'sad',
        gloom: lt > 5.6 ? .25 : .1,
      },
    });

    // 她的手：画在他之后，才不会被他的身体吃掉（先搭在他胳膊上，被甩开后缩回胸口）
    if (lt > 4.6 && lt < 12) {
      const k = ease(reach) * (1 - ease(away));
      const bx = lerp(320, 430, k), by = lerp(862, 838, k);
      paint(ribbon([[316, 872], [lerp(316, bx, .5), lerp(872, by, .5) - 16], [bx, by]], 26, 18),
            { wash: '#E8B79A', tex: .35, ink: PAL.ink, sw: 1.3 });
      paint(ellPts(bx, by, 15, 13, 12), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 55, tex: .3, ink: PAL.ink, sw: 1.1 });
    }
    // 他甩手时的两笔动作线
    if (away > .05 && away < .92) {
      for (let i = 0; i < 2; i++) {
        const a = -.5 - i * .22;
        pen([[430 + Math.cos(a) * 64, 840 + Math.sin(a) * 40], [430 + Math.cos(a) * 116, 840 + Math.sin(a) * 74]],
            1.8, mixCol(XC.gold2, PAL.ink, .25), 'inkfine', .35);
      }
    }

    // ---------- 伞（画在两个人之后） ----------
    if (opened < .02) {
      const ux = lerp(lerp(herX - 128, 392, ease(offer)), 306, ease(pushed));
      const uy = lerp(lerp(900, 818, ease(offer)), 884, ease(pushed));
      const ur = lerp(lerp(.1, -.12, ease(offer)), -.72, ease(pushed));
      umbrellaClosed(t, ux, uy, 140, ur, '#D98D9C');
      paint(ellPts(ux - 4, uy - 6, 12, 11, 10), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 55, tex: .3, ink: PAL.ink, sw: 1 });
    } else {
      const s = 200 * backOut(clamp(opened / .92));
      umbrellaOpen(t, 286, 884, s, -.04 + .03 * Math.sin(t * .9), '#D98D9C', { drip: opened > .9 });
      paint(ellPts(282, 872, 11, 10, 10), { wash: '#F6CBA8', fill: '#CE9078', fillOp: 55, tex: .3, ink: PAL.ink, sw: 1 });
    }
    camEnd();

    // ---------- 雨（屏幕空间） ----------
    if (rainK > .01) {
      rain(t, { n: Math.round(48 * rainK), sw: 1.15, len: 46, speed: 1000, wind: -.16, seed: 21, col: '#7E97B8' });
      if (rainK > .5) rain(t, { n: Math.round(10 * (rainK - .5) * 2), near: true, sw: 1.9, len: 92, speed: 1420, wind: -.18, seed: 3 });
      // 伞面上的水花
      if (opened > .6) {
        for (let i = 0; i < 5; i++) {
          const k = frac(t * 1.5 + i * .37);
          if (k > .5) continue;
          pen(ellPts(300 + (hash(i * 3.1) - .5) * 300, 640, 6 + k * 12, (6 + k * 12) * .35, 10), .9,
              mixCol('#B4C8DA', '#2B3A5C', .4), 'inkfine', .4);
        }
      }
    }

    // ---------- 冷色压下来（金色的街道还在，只是被雨和暗调透过去） ----------
    if (coldK > .01) {
      paint(rectPts(-40, -40, W + 80, H + 80), { fill: '#3A4E7A', fillOp: 108 * coldK, bleed: 1, tex: .5, ink: null });
      paint(rectPts(-40, -40, W + 80, H + 80), { wash: '#2E3F63', washOp: 56 * coldK * coldK, tex: .85, ink: null });
      paint(rectPts(-40, -40, W + 80, 540), { fill: '#46608C', fillOp: 40 * coldK, bleed: .95, tex: .6, ink: null });
    }
  }]]);
})();
