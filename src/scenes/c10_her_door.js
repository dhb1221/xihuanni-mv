// S10  2:25.52–2:41.64  她家门口哭（16.12s / 387f）
// 歌词：以往为了自我挣扎 / 从不知 她的痛苦
// 一个事件：她还坐在门口台阶上，抱着那把伞哭。镜头一路推到她的脸，再退回来——街是空的。
// reads：① 雨夜，门口台阶上缩着一个人（是她） ② 推近：她抱着伞，膝盖缩在胸口
//        ③ 近景：她抬手擦泪，泪混着雨 ④ 门灯的暖光只在门这一小块 ⑤ 拉远：整条街空的，只有她和那盏灯
(() => {
  const T0 = 145.52;
  const DX = 180;              // 门中心
  const STEP = 958;            // 台阶面
  const hx = 196;              // 她坐的位置
  const SIT = 990;             // 她的"脚"基准（屁股坐在台阶 958 的边沿上）

  shots([[T0, (t, lt, dur) => {
    // ---------- 相机：一个镜头，推近再退远，没有切点 ----------
    const k1 = ease(seg(lt, 3.2, 8.4));      // 全景 → 中景
    const k2 = ease(seg(lt, 8.4, 10.4));     // 中景 → 近景（只推到这里，再近脸就成一块板）
    const k3 = ease(seg(lt, 10.4, dur));     // 近景 → 拉远
    const z = 1.10 + .34 * k1 + .28 * k2 - .62 * k3;
    const u = 34;
    const cx = 220 - 8 * k1 + 16 * k2 + 64 * k3;
    const cy = 830 - 6 * k1 - 9 * k2 + 5 * k3;
    camBegin(cx, cy, z);
    const closeK = clamp(k2 * (1 - k3));
    const SX = x => W / 2 + (x - cx) * z, SY = y => H / 2 + (y - cy) * z;

    // ---------- 世界 ----------
    if (!plate('street:night', -140, -140, 2220, 1360, () => streetBody('night'))) streetBody('night');
    streetLights(t, 'night', { lampOn: true });
    doorDetail(t, 'night', { open: .35 });

    // ---------- 她 ----------
    const rock = .03 * Math.sin(t * 1.6);
    her(hx, SIT, u, t, {
      light: 'night', emo: 'cry', sit: true,
      pose: {
        view: 'q', flip: true, noLegs: true, noShadow: false,
        dy: .34 + rock, rot: .085 + rock * .5, sq: .05,
        // 手臂垂下去抱住膝上的伞（+ 是举起、- 是放下，之前写成 1.9 才像举重）
        aL: -1.18 + rock * .1, aR: -1.02 + rock * .1,
      },
      face: {
        emote: null, lookX: -.12, lookY: .42,
        mouth: 'wail', eyes: 'sad', squint: .82, gloom: .55,
      },
    });
    hangLegs(hx, SIT - 2.0 * u, u * .84, t, { col: '#3A3446', dk: '#2A2634', swing: .07 });

    // 抱在怀里的伞（横在她膝上，像抱着一个人）——画在她之后
    umbrellaClosed(t, hx - 74, SIT - 2.4 * u, 3.2 * u, 1.35, '#D98D9C');
    paint(ellPts(hx - 14, SIT - 2.9 * u, 1.5 * u, .62 * u, 14, .5), { wash: '#D98D9C', washOp: 90, tex: .55, ink: null });

    // ---------- 近景：抬手擦泪 ----------
    if (closeK > .02) {
      const up = clamp(seg(lt, 9.0, 9.35));
      const across = clamp(seg(lt, 9.35, 9.75));
      const down = clamp(seg(lt, 10.0, 10.5));
      const wipe = up * (1 - down);
      if (wipe > .02) {
        // 手背从外眼角往下抹过脸颊，抹到下巴就落下（不举到头顶）
        const wx = hx - 2.0 * u - across * .5 * u;
        const wy = lerp(SIT - 5.9 * u, SIT - 4.3 * u, ease(across)) + .10 * u * down;
        paint(ribbon([[hx - 4.2 * u, SIT - 2.6 * u], [hx - 3.6 * u, SIT - 4.2 * u], [wx, wy]], .42 * u, .34 * u),
              { wash: XC.her, tex: .3, ink: PAL.ink, sw: 1.3 });
        paint(ellPts(wx, wy, .34 * u, .30 * u, 12),
              { wash: '#F6CBA8', fill: '#CE9078', fillOp: 60, tex: .35, ink: PAL.ink, sw: 1.3 });
      }
      // 眼泪只留两条，从外眼角往下淌
      for (let i = 0; i < 2; i++) {
        const ph = frac(t * .42 + i * .5);
        const tx = hx - 2.2 * u + i * 4.4 * u, ty = SIT - 5.7 * u + ph * 1.5 * u;
        pen([[tx, ty], [tx + .1 * u, ty + .55 * u]], 2.4, mixCol('#DCEBF8', '#6E8AA8', .35), 'inkfine', .4);
        blob(tx + .05 * u, ty + .6 * u, .11 * u, .17 * u, '#CFE4F6', 150, 8, .3);
      }
      // 门灯把她的侧脸和肩照亮
      glow(hx - 2.4 * u, SIT - 6.4 * u, 240, XC.lampHot, .22 * closeK);
    }
    // 她脚边台阶上的水
    paint(ellPts(hx + 60, STEP + 6, 90, 12, 14), { wash: '#9DB4CC', washOp: 34, tex: .6, ink: null });
    camEnd();

    // ---------- 雨 ----------
    rain(t, { n: 30, sw: 1.1, len: 60, speed: 1080, wind: -.16, seed: 41, col: '#8FA3BE' });
    rain(t, { n: 8, near: true, sw: 1.75, len: 100, speed: 1420, wind: -.18, seed: 9 });

    // 门灯周围被照亮的那一小片雨丝（屏幕空间）
    for (let i = 0; i < 10; i++) {
      const x = SX(DX - 90 + hash(i * 5.3) * 260);
      const y = SY(560) + ((t * 620 + hash(i * 8.1) * 420) % (SY(980) - SY(560)));
      pen([[x, y], [x - 7, y + 48]], 1.1, '#E8C08C', 'inkfine', .4);
    }

    // ---------- 回忆里的雨：冷色压着，门灯那一块不压 ----------
    const fade = clamp(seg(lt, 12.6, dur));
    if (fade > .02) {
      paint(rectPts(-140, -140, W + 280, H + 280), { fill: '#3B4A6B', fillOp: 40 * fade, bleed: .98, tex: .6, ink: null });
      glow(SX(DX), SY(610), 420 * z, XC.lampHot, .16 * fade);
    }
  }]]);
})();
