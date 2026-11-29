// A small seeded random number generator.
//
// Nothing in the simulation may call Math.random: the game has to be reproducible, because the
// screenshots are taken from a scripted match and the same seed must always give the same frame.

/** A generator that gives the same sequence for the same seed. */
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random number in a range. */
export function between(next, low, high) {
  return low + next() * (high - low);
}
