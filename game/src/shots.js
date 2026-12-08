// Screenshot scenes behind ?shot=start|play|action|end. Each scene
// plays the real rules forward from a fresh seeded match, steered by
// an autopilot that drives the orange controlled player the way a
// player would: chase the ball, charge, and release toward the goal.
// The same seed always gives the same frame.

import { CENTRE, PITCH, STEP } from './config.js';
import { stepMatch } from './world.js';

// Drive the controlled player: run at the ball, and once close, hold
// a charge and release a power shot at the goal, alternating the aim
// between the two corners so finishes look placed, not straight.
function autopilotInput(world, ap) {
  const me = world.players[world.controlled];
  const ball = world.ball;
  const goal = { x: PITCH.x + PITCH.width, y: CENTRE.y };
  const dBall = Math.hypot(ball.x - me.x, ball.y - me.y);
  let mx = 0;
  let my = 0;
  if (dBall > 26) {
    mx = ball.x - me.x;
    my = ball.y - me.y;
  } else {
    mx = goal.x - me.x;
    my = goal.y - me.y;
  }
  let charging = false;
  let release = false;
  if (dBall < 32) {
    ap.hold += STEP;
    charging = true;
    if (ap.hold > 0.55) {
      release = true;
      charging = false;
      ap.hold = 0;
      ap.shotsFired += 1;
    }
  } else {
    ap.hold = 0;
  }
  const aim = { x: goal.x, y: goal.y + (ap.side ? -34 : 34) };
  ap.side = !ap.side;
  return { mx, my, charging, release, aimX: aim.x, aimY: aim.y };
}

function runSteps(world, count, ap) {
  const idle = { mx: 0, my: 0, charging: false, release: false, aimX: null, aimY: null };
  for (let index = 0; index < count; index += 1) {
    stepMatch(world, STEP, ap ? autopilotInput(world, ap) : idle);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it:
 * 'title' for the kickoff cover, 'play' for live action, 'over' for
 * the full-time frame. Any other name stages the title scene.
 */
export function stageShot(name, world) {
  const ap = { hold: 0, shotsFired: 0, side: false };
  if (name === 'play') {
    runSteps(world, Math.round(11 / STEP), ap);
    return 'play';
  }
  if (name === 'action') {
    // Play until a power shot is flying, then a few frames more so the
    // trail reads on screen.
    for (let index = 0; index < Math.round(50 / STEP); index += 1) {
      stepMatch(world, STEP, autopilotInput(world, ap));
      const speed = Math.hypot(world.ball.vx, world.ball.vy);
      if (ap.shotsFired > 0 && speed > 620) {
        runSteps(world, 9, null);
        break;
      }
    }
    return 'play';
  }
  if (name === 'end') {
    // The whole 90 seconds, autopilot against the AI, to full time.
    for (let index = 0; index < Math.round(96 / STEP); index += 1) {
      if (world.phase === 'over') break;
      stepMatch(world, STEP, autopilotInput(world, ap));
    }
    return 'over';
  }
  runSteps(world, Math.round(1.2 / STEP), null);
  return 'title';
}
