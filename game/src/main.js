// Striker Showdown: the browser loop. A fixed 60 Hz simulation, a
// title screen, live play, and a full-time screen with play again.
// With ?shot=start|play|action|end in the URL the named screenshot
// scene is staged synchronously and drawn frozen, which is how the
// screenshots are taken. Coming back to a hidden tab resets the clock
// so the first frame back does not lurch.

import { STEP, VIEW } from './config.js';
import { attachInput, moveVector } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { createMatch, stepMatch } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;

let world = createMatch(seed);
let screen = 'title';
let staged = false;

if (shotName) {
  screen = stageShot(shotName, world);
  staged = true;
}

const input = attachInput(canvas);
let last = performance.now();
let accumulator = 0;
let lastAnnounced = '';

document.addEventListener('visibilitychange', () => {
  last = performance.now();
  accumulator = 0;
});

function announce(text) {
  if (text === lastAnnounced) return;
  lastAnnounced = text;
  status.textContent = text;
}

function stepInput() {
  const move = moveVector(input);
  const step = {
    mx: move.mx,
    my: move.my,
    charging: input.charging,
    release: input.released,
    aimX: input.aimX,
    aimY: input.aimY,
  };
  input.released = false;
  return step;
}

function frame(now) {
  requestAnimationFrame(frame);
  if (staged) {
    draw(ctx, world, screen);
    return;
  }
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;

  if (screen === 'title') {
    if (input.enter || input.clicked) {
      input.enter = false;
      input.clicked = false;
      screen = 'play';
    }
  } else if (screen === 'over') {
    if (input.enter || input.clicked) {
      input.enter = false;
      input.clicked = false;
      world = createMatch(world.seed + 1);
      screen = 'play';
      accumulator = 0;
    }
  } else {
    let steps = 0;
    while (accumulator >= STEP && steps < 5) {
      stepMatch(world, STEP, stepInput());
      accumulator -= STEP;
      steps += 1;
    }
    if (steps === 5) accumulator = 0;
    if (world.phase === 'over') screen = 'over';
  }

  if (world.phase === 'goal') announce(`Goal! Orange ${world.scoreOrange}, Teal ${world.scoreTeal}.`);
  else if (screen === 'over') announce(`Full time. Orange ${world.scoreOrange}, Teal ${world.scoreTeal}.`);
  else announce(`Orange ${world.scoreOrange}, Teal ${world.scoreTeal}.`);

  draw(ctx, world, screen);
}

requestAnimationFrame(frame);
