// Dewfall Garden — main.js
// The game loop: owns the canvas, the state and the frame. Reads
// ?shot=<name>&seed=<n> to stage a deterministic screenshot garden,
// otherwise starts a fresh year. Exposes window.DEWFALL for play-tests.

import { CANVAS_W, CANVAS_H } from './config.js';
import { newGameState, snapshot } from './state.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { stateForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number.parseInt(params.get('seed') || '7', 10);

let state = shotName ? stateForShot(shotName, Number.isFinite(shotSeed) ? shotSeed : 7) : null;
if (!state) state = newGameState();

function restart() {
  state = newGameState();
}

attachInput(canvas, () => state, restart);

let lastMs = 0;
function frame(nowMs) {
  const dt = lastMs === 0 ? 0 : Math.min(100, nowMs - lastMs);
  lastMs = nowMs;
  // In shot mode the animation clock is frozen so a screenshot is exact.
  if (!state.shotMode) state.animMs += dt;
  drawGame(ctx, state);
  window.requestAnimationFrame(frame);
}

window.requestAnimationFrame(frame);

// A small handle for play-tests and the screenshot script.
window.DEWFALL = {
  snapshot: () => snapshot(state),
  state: () => state,
  canvasSize: () => ({ width: CANVAS_W, height: CANVAS_H }),
  setShot: (name, seed = 7) => {
    const staged = stateForShot(name, seed);
    if (staged) state = staged;
    return staged !== null;
  },
};
