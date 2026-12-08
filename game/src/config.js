// Striker Showdown: 3-a-side street soccer at night under floodlights.
// All tuning lives here so the sim, the renderer and the screenshot
// staging agree on one set of numbers.

export const VIEW = { width: 1280, height: 720 };

// The cage: a walled street pitch. The ball bounces off the side walls
// and the end walls except through the goal mouths.
export const PITCH = { x: 90, y: 110, width: 1100, height: 500 };
export const GOAL = { mouth: 170, depth: 26 };

export const MATCH_SECONDS = 90;
export const STEP = 1 / 60;

export const BALL = {
  radius: 9,
  // Light drag keeps the ball lively on asphalt without rolling forever.
  friction: 1.05,
  wallBounce: 0.72,
  maxSpeed: 980,
};

export const PLAYER = {
  radius: 16,
  maxSpeed: 268,
  aiSpeed: 226,
  kickRange: 30,
};

export const SHOT = {
  minSpeed: 430,
  maxSpeed: 940,
  // A full charge takes under two thirds of a second: power shots stay
  // snappy in a 90-second match.
  chargeTime: 0.65,
  // At or above this charge the shot is a power shot: trail, flash, shake.
  powerLine: 0.65,
};

export const TEAMS = {
  orange: { name: 'ORANGE', color: '#ff7a1a', dark: '#a34a00', trim: '#ffd9ad' },
  teal: { name: 'TEAL', color: '#17c3b2', dark: '#0a6e64', trim: '#c8fff6' },
};

// Where each team lines up at kickoff, in pitch coordinates. Keepers
// start a step off their line so they read as goalkeepers at a glance.
export function formation(team) {
  if (team === 'orange') {
    return [
      { role: 'striker', x: 470, y: 360, num: 7 },
      { role: 'mid', x: 320, y: 250, num: 8 },
      { role: 'keeper', x: 168, y: 360, num: 1 },
    ];
  }
  return [
    { role: 'striker', x: 810, y: 360, num: 9 },
    { role: 'mid', x: 960, y: 470, num: 6 },
    { role: 'keeper', x: 1112, y: 360, num: 1 },
  ];
}

// The goal a team attacks: orange attacks the right-hand goal.
export function attackGoal(team) {
  return team === 'orange'
    ? { x: PITCH.x + PITCH.width, y: PITCH.y + PITCH.height / 2 }
    : { x: PITCH.x, y: PITCH.y + PITCH.height / 2 };
}

export function ownGoal(team) {
  return attackGoal(team === 'orange' ? 'teal' : 'orange');
}

export const CENTRE = {
  x: PITCH.x + PITCH.width / 2,
  y: PITCH.y + PITCH.height / 2,
};
