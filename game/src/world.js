// NOVA RING — the world: one fixed-step simulation of the defense.
// Enemies spawn outside the field and drift at the core. The turret rides the
// ring and fires outward. A breach costs one integrity; three breaches end the
// game. Kills chain a combo that raises the multiplier, and kills made close
// to the core pay double — the risk the scoring rewards.

import { CENTER, COMBO, CORE, ENEMY, INTEGRITY, PICKUP, POOL, RING, STEP, TURRET, WAVE } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_KILL = 1;
export const EVENT_BREACH = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_PICKUP = 16;

const TAU = Math.PI * 2;

function angleTo(target, x, y) {
  return Math.atan2(target - y, x - CENTER.x);
}

function turnToward(angle, target, maxStep) {
  let diff = target - angle;
  while (diff > Math.PI) diff -= TAU;
  while (diff < -Math.PI) diff += TAU;
  if (diff > maxStep) return angle + maxStep;
  if (diff < -maxStep) return angle - maxStep;
  return target;
}

function pickKind(random, wave) {
  const roll = random();
  if (wave >= 3 && roll < 0.14) return 'brute';
  if (wave >= 2 && roll < 0.42) return 'dart';
  return 'drifter';
}

export function createWorld(random) {
  const state = {
    score: 0,
    combo: 0,
    mult: 1,
    integrity: INTEGRITY,
    wave: 1,
    time: 0,
    kills: 0,
    breached: 0,
    overcharge: 0,
    shake: 0,
    flash: 0,
    intermission: 0,
    spawnLeft: 0,
    spawnTimer: 0,
    turretAngle: -Math.PI / 2,
    fireTimer: 0,
    waveBanner: 0,
    enemies: [],
    bolts: [],
    pickups: [],
    popups: [],
    stars: [],
  };
  for (let i = 0; i < POOL.enemies; i += 1) {
    state.enemies.push({ active: false, kind: 'drifter', x: 0, y: 0, vx: 0, vy: 0, hp: 1, radius: 10, speed: 0, points: 0, zig: 0, zigPhase: 0 });
  }
  for (let i = 0; i < POOL.bolts; i += 1) {
    state.bolts.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  }
  for (let i = 0; i < POOL.pickups; i += 1) {
    state.pickups.push({ active: false, kind: 'repair', x: 0, y: 0, life: 0 });
  }
  for (let i = 0; i < POOL.popups; i += 1) {
    state.popups.push({ active: false, x: 0, y: 0, text: '', life: 0, color: '#e6f1f5' });
  }
  for (let i = 0; i < 90; i += 1) {
    state.stars.push({ x: random() * 1280, y: random() * 720, r: 0.6 + random() * 1.5, tw: random() * TAU });
  }

  function reset() {
    state.score = 0;
    state.combo = 0;
    state.mult = 1;
    state.integrity = INTEGRITY;
    state.wave = 1;
    state.time = 0;
    state.kills = 0;
    state.breached = 0;
    state.overcharge = 0;
    state.shake = 0;
    state.flash = 0;
    state.intermission = 0;
    state.waveBanner = 2.4;
    state.turretAngle = -Math.PI / 2;
    state.fireTimer = 0;
    for (const e of state.enemies) e.active = false;
    for (const b of state.bolts) b.active = false;
    for (const p of state.pickups) p.active = false;
    for (const p of state.popups) p.active = false;
    beginWave();
  }

  function waveCount(wave) {
    return WAVE.baseCount + WAVE.perWave * (wave - 1);
  }

  function beginWave() {
    state.spawnLeft = waveCount(state.wave);
    state.spawnTimer = 0.6;
    state.waveBanner = 2.4;
  }

  function spawnEnemy() {
    const kind = pickKind(random, state.wave);
    const def = ENEMY[kind];
    const speedScale = Math.min(1 + (state.wave - 1) * (WAVE.speedScale - 1), WAVE.maxSpeedScale);
    for (const e of state.enemies) {
      if (e.active) continue;
      const a = random() * TAU;
      const r = 560 + random() * 40;
      e.active = true;
      e.kind = kind;
      e.x = CENTER.x + Math.cos(a) * r;
      e.y = CENTER.y + Math.sin(a) * r;
      e.hp = def.hp;
      e.radius = def.radius;
      e.speed = def.speed * speedScale * (0.9 + random() * 0.2);
      e.points = def.points;
      e.zig = kind === 'dart' ? 1.6 + random() * 1.2 : 0;
      e.zigPhase = random() * TAU;
      return;
    }
  }

  function spawnMite(x, y) {
    for (const e of state.enemies) {
      if (e.active) continue;
      const def = ENEMY.mite;
      const a = Math.atan2(CENTER.y - y, CENTER.x - x) + (random() - 0.5) * 0.9;
      e.active = true;
      e.kind = 'mite';
      e.x = x;
      e.y = y;
      e.hp = def.hp;
      e.radius = def.radius;
      e.speed = def.speed * (0.9 + random() * 0.2);
      e.points = def.points;
      e.zig = 0;
      e.zigPhase = 0;
      return;
    }
  }

  function fireBolt() {
    for (const b of state.bolts) {
      if (b.active) continue;
      const a = state.turretAngle;
      b.active = true;
      b.x = CENTER.x + Math.cos(a) * (RING.radius + 14);
      b.y = CENTER.y + Math.sin(a) * (RING.radius + 14);
      b.vx = Math.cos(a) * TURRET.boltSpeed;
      b.vy = Math.sin(a) * TURRET.boltSpeed;
      b.life = TURRET.boltLife;
      return;
    }
  }

  function addPopup(x, y, text, color) {
    for (const p of state.popups) {
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      p.text = text;
      p.life = 0.9;
      p.color = color;
      return;
    }
  }

  function dropPickup(x, y) {
    if (random() > PICKUP.dropChance) return;
    for (const p of state.pickups) {
      if (p.active) continue;
      p.active = true;
      p.kind = state.integrity < INTEGRITY && random() < 0.55 ? 'repair' : 'overcharge';
      p.x = x;
      p.y = y;
      p.life = PICKUP.life;
      return;
    }
  }

  function killEnemy(e, events) {
    e.active = false;
    state.kills += 1;
    state.combo += 1;
    state.mult = 1 + Math.min(Math.floor(state.combo / COMBO.step), COMBO.maxMult - 1);
    const dx = e.x - CENTER.x;
    const dy = e.y - CENTER.y;
    const close = Math.hypot(dx, dy) < CORE.radius + COMBO.closeRange;
    const gained = e.points * state.mult * (close ? COMBO.closeMult : 1);
    state.score += gained;
    addPopup(e.x, e.y, `+${gained}${close ? ' CLOSE!' : ''}`, close ? '#fbbf24' : '#e6f1f5');
    if (e.kind === 'brute') {
      spawnMite(e.x - 14, e.y);
      spawnMite(e.x + 14, e.y);
    }
    dropPickup(e.x, e.y);
    return events | EVENT_KILL;
  }

  function breach(e) {
    e.active = false;
    state.integrity -= 1;
    state.breached += 1;
    state.combo = 0;
    state.mult = 1;
    state.shake = 0.45;
    state.flash = 0.5;
    if (state.integrity <= 0) return EVENT_BREACH | EVENT_OVER;
    return EVENT_BREACH;
  }

  /**
   * Advance one fixed step. `aim` is the angle the turret should turn toward,
   * `firing` whether the trigger is held. `ambient` runs the world behind the
   * title screen: enemies drift in and fade at the ring, never breaching.
   */
  function step(dt, aim, firing, ambient) {
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.waveBanner > 0) state.waveBanner = Math.max(0, state.waveBanner - dt);
    if (state.overcharge > 0) state.overcharge = Math.max(0, state.overcharge - dt);
    state.turretAngle = turnToward(state.turretAngle, aim, TURRET.turnSpeed * dt);

    let events = EVENT_NONE;

    if (!ambient) {
      state.fireTimer -= dt;
      if (firing && state.fireTimer <= 0) {
        fireBolt();
        state.fireTimer = state.overcharge > 0 ? TURRET.overchargeCooldown : TURRET.fireCooldown;
      }
      if (state.intermission > 0) {
        state.intermission -= dt;
        if (state.intermission <= 0) {
          state.wave += 1;
          beginWave();
        }
      } else if (state.spawnLeft > 0) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnEnemy();
          state.spawnLeft -= 1;
          const interval = Math.max(WAVE.spawnInterval * Math.pow(WAVE.intervalScale, state.wave - 1), WAVE.minInterval);
          state.spawnTimer = interval * (0.75 + random() * 0.5);
        }
      } else {
        let anyLive = false;
        for (const e of state.enemies) if (e.active) { anyLive = true; break; }
        if (!anyLive) {
          state.intermission = WAVE.intermission;
          events |= EVENT_WAVE;
        }
      }
    } else {
      // Title screen: drift a few enemies in for atmosphere; they fade at the ring.
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy();
        state.spawnTimer = 2.4;
      }
    }

    for (const e of state.enemies) {
      if (!e.active) continue;
      const dx = CENTER.x - e.x;
      const dy = CENTER.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      let mx = dx / dist;
      let my = dy / dist;
      if (e.zig > 0) {
        e.zigPhase += dt * 4;
        const px = -my;
        const py = mx;
        const wob = Math.sin(e.zigPhase) * e.zig * 0.5;
        mx += px * wob;
        my += py * wob;
        const m = Math.hypot(mx, my) || 1;
        mx /= m;
        my /= m;
      }
      e.x += mx * e.speed * dt;
      e.y += my * e.speed * dt;
      if (dist < CORE.breachRadius + e.radius) {
        if (ambient) {
          e.active = false;
        } else {
          events |= breach(e);
          if (events & EVENT_OVER) return events;
        }
      }
    }

    for (const b of state.bolts) {
      if (!b.active) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || Math.hypot(b.x - CENTER.x, b.y - CENTER.y) > 760) {
        b.active = false;
        continue;
      }
      for (const e of state.enemies) {
        if (!e.active) continue;
        const dx = e.x - b.x;
        const dy = e.y - b.y;
        const rr = e.radius + TURRET.boltRadius;
        if (dx * dx + dy * dy < rr * rr) {
          b.active = false;
          e.hp -= 1;
          if (e.hp <= 0) events |= killEnemy(e, EVENT_NONE);
          break;
        }
      }
    }

    for (const p of state.pickups) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      const dx = CENTER.x - p.x;
      const dy = CENTER.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      p.x += (dx / dist) * PICKUP.driftSpeed * dt;
      p.y += (dy / dist) * PICKUP.driftSpeed * dt;
      const tx = CENTER.x + Math.cos(state.turretAngle) * RING.radius;
      const ty = CENTER.y + Math.sin(state.turretAngle) * RING.radius;
      if (Math.hypot(p.x - tx, p.y - ty) < 42) {
        p.active = false;
        if (p.kind === 'repair') {
          state.integrity = Math.min(INTEGRITY, state.integrity + 1);
          addPopup(tx, ty, '+1 CORE', '#34d399');
        } else {
          state.overcharge = PICKUP.overchargeTime;
          addPopup(tx, ty, 'OVERCHARGE!', '#22d3ee');
        }
        events |= EVENT_PICKUP;
      }
    }

    for (const p of state.popups) {
      if (!p.active) continue;
      p.life -= dt;
      p.y -= 34 * dt;
      if (p.life <= 0) p.active = false;
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
