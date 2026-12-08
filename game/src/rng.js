// A tiny seeded RNG (mulberry32) so a match staged for a screenshot
// with a given seed always plays out the same way. Seeds may be
// numbers or strings; strings are folded to a 32-bit hash first.

function foldSeed(seed) {
  if (typeof seed === 'number') return seed >>> 0;
  let hash = 2166136261;
  const text = String(seed);
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function makeRng(seed) {
  let a = foldSeed(seed);
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A value in [min, max) from a rng function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}
