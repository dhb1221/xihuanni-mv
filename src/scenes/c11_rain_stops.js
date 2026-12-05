// S11 rain_stops — 待写。
(() => {
  shots([[161.64, (t, lt, dur) => {
    camBegin(960, 540, 1);
    band(-120, -120, W + 240, H + 240, PAL.paper, 255, .1);
    stroke([[0, 760], [800, 748], [1920, 762]], 1.2, PAL.ink, 'ink', .3);
    clawd(960, 760, 22, feel('sad', t));
    camEnd();
  }]]);
})();
