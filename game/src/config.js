// NOVA RING — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const CENTER = { x: 640, y: 360 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The nova core at the centre and the defense ring the turret rides on. */
export const CORE = { radius: 46, breachRadius: 58 };
export const RING = { radius: 150 };

/** The turret that orbits the ring and shoots outward. */
export const TURRET = {
  radius: 15,
  turnSpeed: 3.0,
  fireCooldown: 0.17,
  overchargeCooldown: 0.07,
  boltSpeed: 760,
  boltRadius: 5,
  boltLife: 1.1,
};

export const INTEGRITY = 3;

export const ENEMY = {
  drifter: { radius: 16, speed: 65, hp: 1, points: 100, color: '#f97316' },
  dart: { radius: 11, speed: 138, hp: 1, points: 150, color: '#ef4444' },
  brute: { radius: 26, speed: 40, hp: 3, points: 300, color: '#e11d48' },
  mite: { radius: 8, speed: 105, hp: 1, points: 50, color: '#fb7185' },
};

/** How a wave is built: base count plus per-wave growth, and how fast it arrives. */
export const WAVE = {
  baseCount: 7,
  perWave: 3,
  spawnInterval: 0.75,
  intervalScale: 0.93,
  minInterval: 0.28,
  speedScale: 1.06,
  maxSpeedScale: 1.9,
  intermission: 2.2,
};

/** Combo: every 4 chained kills raise the multiplier by one, up to x5. */
export const COMBO = { step: 4, maxMult: 5, closeRange: 260, closeMult: 2 };

export const PICKUP = {
  dropChance: 0.12,
  radius: 12,
  driftSpeed: 26,
  life: 9,
  overchargeTime: 8,
};

export const POOL = { enemies: 96, bolts: 128, pickups: 16, popups: 32 };

export const PALETTE = {
  backdrop: '#06121f',
  star: '#9db8c8',
  ring: '#1b6f7a',
  ringGlow: '#22d3ee',
  turret: '#22d3ee',
  turretDark: '#0e7490',
  bolt: '#a5f3fc',
  core: '#f59e0b',
  coreHot: '#fbbf24',
  coreHurt: '#ef4444',
  panel: '#0b1c2c',
  text: '#e6f1f5',
  muted: '#7d93a8',
  danger: '#f87171',
  good: '#34d399',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'nova-ring.best';
