// config.js — the one place that knows how long the song is and how it moves.
//
// 喜欢你 (G.E.M. 邓紫棋) · 3:55.4 · 78 BPM. The audio the user sent has a few corrupt frames in the
// last 3.5 s of the outro, so the film ends where the clean audio ends (235.4 s = 5650 frames @ 24 fps).
// offset .07 = the first beat of the grid that the drum/piano transients land on (measured, not guessed).
const PROJECT = {
  duration: 235.4,
  bpm: 78,
  offset: .07,
  audio: 'assets/song.m4a'
};
