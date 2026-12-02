// NOVA RING — the screenshot scenes behind ?shot=start|play|wave|end.
// Each one plays the real rules forward from a fresh world for a fixed number
// of steps, steered by an autopilot, so the frame is what a short game really
// looks like and the same seed always gives the same frame.

import { CENTER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const END_LIMIT_SECONDS = 300;
const SAMPLE = STEP;

/** Angle from the core to an enemy. */
function enemyAngle(e) {
  return Math.atan2(e.y - CENTER.y, e.x - CENTER.x);
}

/** The nearest live enemy to the core — the one that must die first. */
function nearestThreat(state) {
  let best = null;
  let bestDist = Infinity;
  for (const e of state.enemies) {
    if (!e.active) continue;
    const d = Math.hypot(e.x - CENTER.x, e.y - CENTER.y);
    if (d < bestDist) {
      bestDist = d;
      best = e;
    }
  }
  return best;
}

/** The farthest live enemy — the wrong target, for the losing pilot. */
function farthestThreat(state) {
  let best = null;
  let bestDist = -1;
  for (const e of state.enemies) {
    if (!e.active) continue;
    const d = Math.hypot(e.x - CENTER.x, e.y - CENTER.y);
    if (d > bestDist) {
      bestDist = d;
      best = e;
    }
  }
  return best;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Good pilot: aim at the nearest threat, fire once the turret lines up. */
function goodPilot(world) {
  const state = world.state;
  const threat = nearestThreat(state);
  if (!threat) return { aim: state.turretAngle, firing: false };
  const aim = enemyAngle(threat);
  return { aim, firing: Math.abs(angleDiff(aim, state.turretAngle)) < 0.1 };
}

/** Bad pilot: chases the farthest enemy, so the near ones break through. */
function badPilot(world) {
  const state = world.state;
  const threat = farthestThreat(state);
  if (!threat) return { aim: state.turretAngle, firing: false };
  const aim = enemyAngle(threat);
  return { aim, firing: Math.abs(angleDiff(aim, state.turretAngle)) < 0.1 };
}

function liveEnemies(state) {
  let count = 0;
  for (const e of state.enemies) {
    if (!e.active) continue;
    if (Math.hypot(e.x - CENTER.x, e.y - CENTER.y) < 480) count += 1;
  }
  return count;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names stage the title scene. The play and
 * wave scenes run until the wave is properly under way — enemies on screen,
 * the wave banner faded — so the frame shows the game at its busiest, not a
 * quiet gap between waves.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) world.step(SAMPLE, 0, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
      const move = badPilot(world);
      const events = world.step(SAMPLE, move.aim, move.firing, false);
      if (events & EVENT_OVER) break;
    }
    const over = world.state.integrity === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const targetWave = name === 'wave' ? 4 : 3;
  const targetFoes = name === 'wave' ? 4 : 4;
  const cap = name === 'wave' ? 90 : 60;
  for (let i = 0; i < cap / SAMPLE; i += 1) {
    const move = goodPilot(world);
    const events = world.step(SAMPLE, move.aim, move.firing, false);
    if (events & EVENT_OVER) break;
    if (world.state.wave >= targetWave && liveEnemies(world.state) >= targetFoes && world.state.waveBanner <= 0) break;
  }
  const over = world.state.integrity === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
