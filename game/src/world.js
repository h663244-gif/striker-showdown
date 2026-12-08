// The match simulation: pure logic, no DOM, no canvas. The live loop,
// the screenshot staging and a Node test harness all step the same code.
//
// A match is 3-a-side. Orange attacks right, teal attacks left. The ball
// bounces off the cage walls except through a goal mouth. The clock runs
// 90 seconds; at 0:00 the phase becomes 'over' and the match can end.
// After a goal the conceding team kicks off again.

import { BALL, CENTRE, GOAL, MATCH_SECONDS, PITCH, PLAYER, SHOT, attackGoal, formation, ownGoal } from './config.js';
import { makeRng, range } from './rng.js';

export function createMatch(seed) {
  const world = {
    seed,
    rng: makeRng(seed),
    timeLeft: MATCH_SECONDS,
    scoreOrange: 0,
    scoreTeal: 0,
    phase: 'play', // 'play' | 'goal' | 'over'
    banner: 0,
    scorer: null,
    charge: 0,
    shake: 0,
    flash: 0,
    tick: 0,
    ball: { x: CENTRE.x, y: CENTRE.y, vx: 0, vy: 0, trail: [] },
    players: [],
    controlled: 0,
  };
  resetPositions(world, 'orange');
  return world;
}

export function resetPositions(world, kickoffTeam) {
  world.players = [];
  for (const team of ['orange', 'teal']) {
    for (const slot of formation(team)) {
      world.players.push({
        team,
        role: slot.role,
        num: slot.num,
        x: slot.x,
        y: slot.y,
        homeX: slot.x,
        homeY: slot.y,
        vx: 0,
        vy: 0,
        hold: 0,
      });
    }
  }
  const kicker = world.players.find((p) => p.team === kickoffTeam && p.role === 'striker');
  kicker.x = CENTRE.x + (kickoffTeam === 'orange' ? -34 : 34);
  kicker.y = CENTRE.y + range(world.rng, -10, 10);
  world.ball.x = CENTRE.x;
  world.ball.y = CENTRE.y;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.trail = [];
  world.charge = 0;
  world.controlled = world.players.findIndex((p) => p.team === 'orange' && p.role === 'striker');
}

// Fire the ball from the shooter toward (aimX, aimY) with the given
// charge in [0, 1]. Power shots leave a trail, a flash and a shake.
export function shootBall(world, player, aimX, aimY, power) {
  const dx = aimX - player.x;
  const dy = aimY - player.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = SHOT.minSpeed + (SHOT.maxSpeed - SHOT.minSpeed) * power;
  const ball = world.ball;
  ball.x = player.x + (dx / dist) * (PLAYER.radius + BALL.radius + 2);
  ball.y = player.y + (dy / dist) * (PLAYER.radius + BALL.radius + 2);
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.trail = [];
  if (power >= SHOT.powerLine) {
    world.flash = 1;
    world.shake = 6;
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function decayFx(world, dt) {
  world.shake *= Math.exp(-6 * dt);
  if (world.shake < 0.05) world.shake = 0;
  world.flash *= Math.exp(-5 * dt);
  if (world.flash < 0.02) world.flash = 0;
}

function onGoal(world, team) {
  if (team === 'orange') world.scoreOrange += 1;
  else world.scoreTeal += 1;
  world.scorer = team;
  world.phase = 'goal';
  world.banner = 1.6;
  world.charge = 0;
  world.shake = 8;
  world.flash = 1;
}

function movePlayer(world, player, mx, my, speed, dt) {
  const len = Math.hypot(mx, my);
  const nx = len > 0 ? mx / len : 0;
  const ny = len > 0 ? my / len : 0;
  const targetVx = nx * speed;
  const targetVy = ny * speed;
  const blend = Math.min(1, 10 * dt);
  player.vx += (targetVx - player.vx) * blend;
  player.vy += (targetVy - player.vy) * blend;
  player.x = clamp(player.x + player.vx * dt, PITCH.x + PLAYER.radius, PITCH.x + PITCH.width - PLAYER.radius);
  player.y = clamp(player.y + player.vy * dt, PITCH.y + PLAYER.radius, PITCH.y + PITCH.height - PLAYER.radius);
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// One AI player's decision for this step: chase, support or guard, and
// shoot when holding the ball close to the goal it attacks. Keepers
// stay quick enough to cut out slow rollers but not power shots.
function aiMove(world, player, dt) {
  const ball = world.ball;
  const opp = attackGoal(player.team);
  const own = ownGoal(player.team);
  const mates = world.players.filter((q) => q.team === player.team && q !== player);
  const nearest = mates.every((q) => distance(q.x, q.y, ball.x, ball.y) >= distance(player.x, player.y, ball.x, ball.y));
  const dBall = distance(player.x, player.y, ball.x, ball.y);
  let tx;
  let ty;
  let wantShot = false;

  if (nearest && dBall < 430) {
    if (dBall < PLAYER.kickRange + 8) {
      tx = opp.x;
      ty = opp.y + (player.y - CENTRE.y) * 0.2;
      player.hold += dt;
      const dGoal = distance(player.x, player.y, opp.x, opp.y);
      if ((dGoal < 350 && player.hold > 0.25) || player.hold > 0.9) wantShot = true;
    } else {
      tx = ball.x;
      ty = ball.y;
      player.hold = 0;
    }
  } else if (player.role === 'keeper') {
    const inward = player.team === 'orange' ? 1 : -1;
    tx = own.x + inward * 55;
    ty = CENTRE.y + (ball.y - CENTRE.y) * 0.55;
    player.hold = 0;
  } else {
    tx = player.homeX + (ball.x - CENTRE.x) * 0.32;
    ty = player.homeY + (ball.y - CENTRE.y) * 0.3;
    player.hold = 0;
  }

  const speed = player.role === 'keeper' ? PLAYER.aiSpeed * 0.95 : PLAYER.aiSpeed;
  movePlayer(world, player, tx - player.x, ty - player.y, speed, dt);

  if (wantShot) {
    const jitter = range(world.rng, -30, 30);
    shootBall(world, player, opp.x, opp.y + jitter, 0.55 + world.rng() * 0.35);
    player.hold = 0;
  }
}

function stepBall(world, dt) {
  const ball = world.ball;
  const mouthHalf = GOAL.mouth / 2;

  // Player contact: a slow ball is trapped and carried, a fast one
  // rebounds off the player.
  for (const player of world.players) {
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const d = Math.hypot(dx, dy);
    const min = PLAYER.radius + BALL.radius;
    if (d < min && d > 0.001) {
      const nx = dx / d;
      const ny = dy / d;
      ball.x = player.x + nx * min;
      ball.y = player.y + ny * min;
      const speed = Math.hypot(ball.vx, ball.vy);
      const closing = (ball.vx - player.vx) * nx + (ball.vy - player.vy) * ny;
      if (speed < 170) {
        ball.vx = player.vx * 1.02 + nx * 20;
        ball.vy = player.vy * 1.02 + ny * 20;
      } else if (closing < 0) {
        ball.vx -= 1.55 * closing * nx;
        ball.vy -= 1.55 * closing * ny;
        ball.vx += player.vx * 0.25;
        ball.vy += player.vy * 0.25;
      }
    }
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const damp = Math.exp(-BALL.friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx *= BALL.maxSpeed / speed;
    ball.vy *= BALL.maxSpeed / speed;
  }

  // Goals: through a mouth, past the line.
  if (ball.x < PITCH.x - 4 && Math.abs(ball.y - CENTRE.y) < mouthHalf) {
    onGoal(world, 'teal');
    return;
  }
  if (ball.x > PITCH.x + PITCH.width + 4 && Math.abs(ball.y - CENTRE.y) < mouthHalf) {
    onGoal(world, 'orange');
    return;
  }

  // Cage walls: side walls always bounce; end walls bounce everywhere
  // except inside a goal mouth, where the ball runs into the net.
  if (ball.y < PITCH.y + BALL.radius) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * BALL.wallBounce;
  }
  if (ball.y > PITCH.y + PITCH.height - BALL.radius) {
    ball.y = PITCH.y + PITCH.height - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * BALL.wallBounce;
  }
  if (Math.abs(ball.y - CENTRE.y) >= mouthHalf) {
    if (ball.x < PITCH.x + BALL.radius) {
      ball.x = PITCH.x + BALL.radius;
      ball.vx = Math.abs(ball.vx) * BALL.wallBounce;
    }
    if (ball.x > PITCH.x + PITCH.width - BALL.radius) {
      ball.x = PITCH.x + PITCH.width - BALL.radius;
      ball.vx = -Math.abs(ball.vx) * BALL.wallBounce;
    }
  }

  // Power-shot trail, fading as the ball slows.
  if (speed > 520) {
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 12) ball.trail.shift();
  } else if (ball.trail.length > 0) {
    ball.trail.shift();
  }
}

// Advance the match one step. `input` is the controlled player's input
// ({ mx, my, charging, release, aimX, aimY }) or null for no input.
export function stepMatch(world, dt, input) {
  world.tick += 1;
  if (world.phase === 'over') return;
  world.timeLeft -= dt;
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    world.phase = 'over';
    world.banner = 0;
    return;
  }
  if (world.phase === 'goal') {
    world.banner -= dt;
    if (world.banner <= 0) {
      resetPositions(world, world.scorer === 'orange' ? 'teal' : 'orange');
      world.phase = 'play';
    }
    decayFx(world, dt);
    return;
  }

  // The controlled player is the orange player nearest the ball.
  let best = 0;
  let bestDist = Infinity;
  world.players.forEach((player, index) => {
    if (player.team !== 'orange') return;
    const d = distance(player.x, player.y, world.ball.x, world.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = index;
    }
  });
  world.controlled = best;
  const me = world.players[world.controlled];

  if (input && input.charging) {
    world.charge = Math.min(1, world.charge + dt / SHOT.chargeTime);
  }
  if (input && input.release && world.charge > 0.04) {
    const aim =
      input.aimX === null || input.aimX === undefined
        ? attackGoal('orange')
        : { x: input.aimX, y: input.aimY };
    shootBall(world, me, aim.x, aim.y, world.charge);
    world.charge = 0;
  } else if (input && !input.charging) {
    world.charge = 0;
  }

  movePlayer(world, me, input ? input.mx : 0, input ? input.my : 0, PLAYER.maxSpeed, dt);
  for (let index = 0; index < world.players.length; index += 1) {
    if (index !== world.controlled) aiMove(world, world.players[index], dt);
  }
  stepBall(world, dt);
  decayFx(world, dt);
}
