// A small seeded random number generator: the same seed gives the same game,
// which is what makes the screenshot scenes repeatable. Mulberry32 — a tiny
// 32-bit generator with a long-enough period for a few minutes of play.

export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
