// main.js — fixed-step 60 Hz loop, sharp canvas resize, ?shot staging mode, simple autopilot
// that chases the lowest orb so staged scenes (and the title attract mode) stay alive.
import { W, H } from './config.js';
import { createGame, stepGame, startRun } from './gamecore.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 33) >>> 0;
const shotKind = params.get('shot');

const audio = createAudio();
const game = createGame(seed, audio);

function confirm() {
  audio.unlock();
  if (game.screen === 'title' || game.screen === 'over') startRun(game);
}
const input = createInput(canvas, confirm, () => { if (game.screen === 'play') game.paused = !game.paused; });

if (shotKind) {
  stageShot(game, shotKind);
  if (shotKind === 'play' || shotKind === 'risk' || shotKind === 'late') game.screen = 'play';
}

function autopilot() {
  // Chase the lowest living orb; used in shot mode so the scene keeps moving honestly.
  let target = null;
  for (const o of game.orbs) if (!target || o.y > target.y) target = o;
  if (target) input.mouseX = target.x + target.vx * 0.12;
}

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  while (acc >= STEP) {
    if (shotKind && game.screen === 'play') autopilot();
    if (input.confirmPulse) {
      input.confirmPulse = false;
      if (!shotKind) confirm();
    }
    stepGame(game, STEP, input);
    acc -= STEP;
  }
  render(ctx, game);
}
requestAnimationFrame(frame);
export { W, H };
