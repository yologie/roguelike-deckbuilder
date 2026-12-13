// Kartu Takdir — seeded randomness. Every run, map, shuffle and reward
// draw flows from one seed, so a run is reproducible and the screenshot
// scenes pose exactly the same tower every time.

// A small fast PRNG (mulberry32 family): good enough for shuffling decks
// and laying out temple floors, tiny enough to read at a glance.
export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Derive a child seed for one part of the run (a floor, a fight) so the
// parts stay stable even when another part draws a different count.
export function childSeed(seed, salt) {
  let h = (seed ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function randInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function randRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Weighted pick from [value, weight] pairs — enemy intents and reward
// rarities both roll through here.
export function pickWeighted(rng, pairs) {
  let total = 0;
  for (const [, w] of pairs) total += w;
  let roll = rng() * total;
  for (const [value, w] of pairs) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return pairs[pairs.length - 1][0];
}

export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Draw `count` distinct items without replacement (reward choices, shop
// stock): shuffle a copy and take the front.
export function sample(rng, list, count) {
  return shuffle(rng, list).slice(0, count);
}
