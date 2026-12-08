// Canvas rendering for Striker Showdown: a walled street pitch at
// night, four floodlights, neon-bright team colours, and a scoreboard
// that always shows both scores and the match clock. Everything is
// drawn from the world state, so a staged screenshot is the game.

import { BALL, CENTRE, GOAL, PITCH, PLAYER, TEAMS, VIEW } from './config.js';

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function clockText(seconds) {
  // A hair under the next whole second: float accumulation over 60 Hz
  // steps can leave 75.0000001, which must still read 1:15, not 1:16.
  const total = Math.max(0, Math.ceil(seconds - 1e-6));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest < 10 ? '0' : ''}${rest}`;
}

function drawGlow(ctx, x, y, radius, alpha) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, `rgba(255, 244, 200, ${alpha})`);
  glow.addColorStop(0.35, `rgba(255, 236, 170, ${alpha * 0.45})`);
  glow.addColorStop(1, 'rgba(255, 236, 170, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawPitch(ctx) {
  // Asphalt under the lights.
  const turf = ctx.createLinearGradient(0, PITCH.y, 0, PITCH.y + PITCH.height);
  turf.addColorStop(0, '#232c42');
  turf.addColorStop(0.5, '#1b2336');
  turf.addColorStop(1, '#141b2b');
  ctx.fillStyle = turf;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);

  // Mow stripes, barely there under the floodlights.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  const stripe = PITCH.width / 11;
  for (let index = 0; index < 11; index += 2) {
    ctx.fillRect(PITCH.x + index * stripe, PITCH.y, stripe, PITCH.height);
  }

  // Line markings.
  ctx.strokeStyle = 'rgba(240, 246, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(CENTRE.x, PITCH.y);
  ctx.lineTo(CENTRE.x, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240, 246, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty arcs in front of each goal.
  ctx.beginPath();
  ctx.arc(PITCH.x, CENTRE.y, 110, -Math.PI / 3, Math.PI / 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width, CENTRE.y, 110, Math.PI - Math.PI / 3, Math.PI + Math.PI / 3);
  ctx.stroke();
}

function drawGoal(ctx, left) {
  const mouthHalf = GOAL.mouth / 2;
  const outer = left ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
  const inner = left ? PITCH.x : PITCH.x + PITCH.width;
  const x0 = Math.min(outer, inner);
  // The net sits in shadow behind the line.
  ctx.fillStyle = 'rgba(10, 14, 24, 0.55)';
  ctx.fillRect(x0, CENTRE.y - mouthHalf, GOAL.depth, GOAL.mouth);
  ctx.fillStyle = 'rgba(190, 210, 235, 0.16)';
  ctx.fillRect(x0, CENTRE.y - mouthHalf, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(220, 232, 248, 0.4)';
  ctx.lineWidth = 1;
  for (let x = x0 + 6; x < x0 + GOAL.depth; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, CENTRE.y - mouthHalf);
    ctx.lineTo(x, CENTRE.y + mouthHalf);
    ctx.stroke();
  }
  for (let y = CENTRE.y - mouthHalf + 8; y < CENTRE.y + mouthHalf; y += 8) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + GOAL.depth, y);
    ctx.stroke();
  }
  // Posts and bar, bright white.
  ctx.strokeStyle = '#f4f8ff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(inner, CENTRE.y - mouthHalf);
  ctx.lineTo(outer, CENTRE.y - mouthHalf);
  ctx.lineTo(outer, CENTRE.y + mouthHalf);
  ctx.lineTo(inner, CENTRE.y + mouthHalf);
  ctx.stroke();
}

function drawFloodlights(ctx) {
  const towers = [
    { x: 52, y: 66 },
    { x: VIEW.width - 52, y: 66 },
    { x: 52, y: VIEW.height - 66 },
    { x: VIEW.width - 52, y: VIEW.height - 66 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const tower of towers) drawGlow(ctx, tower.x, tower.y, 240, 0.55);
  drawGlow(ctx, CENTRE.x, CENTRE.y, 520, 0.16);
  ctx.restore();
  for (const tower of towers) {
    ctx.strokeStyle = '#3a4358';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(tower.x, tower.y + 8);
    ctx.lineTo(tower.x, tower.y + 34);
    ctx.stroke();
    ctx.fillStyle = '#fff6cf';
    roundedRect(ctx, tower.x - 16, tower.y - 8, 32, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#7d8698';
    roundedRect(ctx, tower.x - 16, tower.y - 8, 32, 4, 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, player, team, controlled, charge) {
  const shadow = 5;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + PLAYER.radius - 2, PLAYER.radius * 0.95, shadow, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = team.dark;
  ctx.stroke();
  // Shirt stripe.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x - 9, player.y - 3);
  ctx.lineTo(player.x + 9, player.y - 3);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.num), player.x, player.y + 7);
  if (controlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER.radius - 14);
    ctx.lineTo(player.x - 6, player.y - PLAYER.radius - 22);
    ctx.lineTo(player.x + 6, player.y - PLAYER.radius - 22);
    ctx.closePath();
    ctx.fill();
    if (charge > 0) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER.radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
      ctx.stroke();
    }
  }
}

function drawBall(ctx, ball) {
  for (let index = 0; index < ball.trail.length; index += 1) {
    const point = ball.trail[index];
    const alpha = (index / ball.trail.length) * 0.35;
    ctx.fillStyle = `rgba(255, 210, 63, ${alpha})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, BALL.radius * (0.4 + 0.6 * (index / ball.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius, BALL.radius * 0.9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7f9ff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b3242';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3.2, 0, Math.PI * 2);
  ctx.fill();
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2 + 0.6;
    ctx.fillStyle = '#2b3242';
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(angle) * 6.4, ball.y + Math.sin(angle) * 6.4, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, world) {
  const width = 430;
  const height = 62;
  const x = CENTRE.x - width / 2;
  const y = 18;
  ctx.fillStyle = 'rgba(6, 9, 18, 0.82)';
  roundedRect(ctx, x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  roundedRect(ctx, x, y, width, height, 12);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.orange.color;
  ctx.fillText('ORANGE', x + 20, y + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.teal.color;
  ctx.fillText('TEAL', x + width - 20, y + 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText(`${world.scoreOrange}  –  ${world.scoreTeal}`, CENTRE.x, y + 24);
  ctx.font = 'bold 17px "Courier New", monospace';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText(`◷ ${clockText(world.timeLeft)}`, CENTRE.x, y + 48);
  if (world.charge > 0) {
    const barWidth = 220;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    roundedRect(ctx, CENTRE.x - barWidth / 2, y + height + 8, barWidth, 8, 4);
    ctx.fill();
    ctx.fillStyle = world.charge >= 0.65 ? '#ffd23f' : '#ff7a1a';
    roundedRect(ctx, CENTRE.x - barWidth / 2, y + height + 8, barWidth * world.charge, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillText('POWER', CENTRE.x, y + height + 26);
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 14, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('3-A-SIDE  •  STREET  •  UNDER LIGHTS', CENTRE.x, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 76px "Arial Black", Arial, sans-serif';
  ctx.fillText('STRIKER', CENTRE.x, 244);
  ctx.fillText('SHOWDOWN', CENTRE.x, 322);
  ctx.fillStyle = '#ffb37a';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('ORANGE vs TEAL  —  90 seconds, most goals wins', CENTRE.x, 386);
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('Move: WASD / arrows    •    Hold Space or mouse to charge a power shot, release to fire', CENTRE.x, 436);
  ctx.fillText('Aim with the mouse. The white ring is you. First to the final whistle wins.', CENTRE.x, 464);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO KICK OFF', CENTRE.x, 528);
}

function drawGoalBanner(ctx, world) {
  const team = TEAMS[world.scorer];
  ctx.fillStyle = 'rgba(4, 6, 14, 0.45)';
  ctx.fillRect(0, CENTRE.y - 74, VIEW.width, 148);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = team.color;
  ctx.font = 'bold 64px "Arial Black", Arial, sans-serif';
  ctx.fillText('GOAL!', CENTRE.x, CENTRE.y - 18);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(`${team.name} scores  —  ${world.scoreOrange} : ${world.scoreTeal}`, CENTRE.x, CENTRE.y + 38);
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 14, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('◷  0:00', CENTRE.x, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px "Arial Black", Arial, sans-serif';
  ctx.fillText('FULL TIME', CENTRE.x, 244);
  const winner =
    world.scoreOrange > world.scoreTeal
      ? 'ORANGE WINS'
      : world.scoreTeal > world.scoreOrange
        ? 'TEAL WINS'
        : 'DRAW';
  ctx.fillStyle = winner === 'DRAW' ? '#dfe6f2' : TEAMS[winner === 'ORANGE WINS' ? 'orange' : 'teal'].color;
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(`${winner}  —  ORANGE ${world.scoreOrange} : ${world.scoreTeal} TEAL`, CENTRE.x, 322);
  ctx.fillStyle = '#dfe6f2';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('Ninety seconds under the lights. Press Enter or click to play again.', CENTRE.x, 386);
}

// Draw one frame. `screen` is 'title', 'play' or 'over'.
export function draw(ctx, world, screen) {
  ctx.save();
  const wobble = world.shake > 0 ? Math.sin(world.tick * 0.9) * world.shake * 0.4 : 0;
  ctx.translate(wobble, 0);
  ctx.fillStyle = '#05070f';
  ctx.fillRect(-10, 0, VIEW.width + 20, VIEW.height);
  drawPitch(ctx);
  drawGoal(ctx, true);
  drawGoal(ctx, false);
  for (const player of world.players) {
    drawPlayer(ctx, player, TEAMS[player.team], world.players.indexOf(player) === world.controlled, world.charge);
  }
  drawBall(ctx, world.ball);
  ctx.restore();
  drawFloodlights(ctx);
  drawScoreboard(ctx, world);
  if (world.phase === 'goal') drawGoalBanner(ctx, world);
  if (screen === 'title') drawTitle(ctx, world);
  if (screen === 'over') drawFullTime(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 244, 200, ${world.flash * 0.08})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
