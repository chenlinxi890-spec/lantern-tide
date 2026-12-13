// Lantern Tide — the water's cast: three spots, ten original species, gear and bait.
// Every species has a silhouette family, a palette, a preferred depth band and a
// temperament, so where you cast and how deep you let the bait sink both matter.

export const SPOTS = [
  {
    id: 'shallows', name: 'Reed Shallows', key: '1',
    sky: ['#ffd9a0', '#ffb27d', '#7ec8c0'], water: ['#3fa7a0', '#1d6f74', '#0d454e'],
    hill: '#5d8a6a', hillFar: '#8fb08a', sun: '#fff3c4', sunY: 0.30,
    depth: 0.62, blurb: 'Warm dawn water. Small, eager fish among the reeds.',
    pool: ['dace', 'perch', 'carp', 'trout'],
  },
  {
    id: 'pier', name: 'Lantern Pier', key: '2',
    sky: ['#f7a56b', '#c65d7b', '#4a4a7a'], water: ['#2e6f8e', '#1b4a68', '#0e2c44'],
    hill: '#3c4a63', hillFar: '#5d6a8a', sun: '#ffd9a8', sunY: 0.42,
    depth: 0.78, blurb: 'Dusk off the old pier. Lanterns wake the bigger mouths.',
    pool: ['perch', 'trout', 'catfish', 'eel', 'salmon'],
  },
  {
    id: 'moonpool', name: 'Deep Moonpool', key: '3',
    sky: ['#1b2a52', '#27356b', '#3d5a80'], water: ['#1d4e6e', '#123a58', '#081f36'],
    hill: '#16233d', hillFar: '#24365a', sun: '#f4f1de', sunY: 0.18,
    depth: 0.94, blurb: 'Night water, very deep. Slow shadows, heavy fish.',
    pool: ['carp', 'eel', 'sturgeon', 'koi', 'leviathan'],
  },
];

// shape: body family drawn by fish-art.js. depth: 0 surface .. 1 bottom band the
// species cruises in. fight: stamina + run strength. value: coins per kilo.
export const SPECIES = {
  dace:      { name: 'Sunfin Dace',     shape: 'slim',  body: '#f2c14e', belly: '#fff0c9', fin: '#e07b39', pattern: 'stripe',  minKg: 0.2, maxKg: 1.1,  depth: 0.25, fight: 0.35, value: 9,   rarity: 'common' },
  perch:     { name: 'Amber Perch',     shape: 'deep',  body: '#e8913a', belly: '#ffe3b3', fin: '#b84a2b', pattern: 'bars',    minKg: 0.4, maxKg: 2.4,  depth: 0.45, fight: 0.55, value: 13,  rarity: 'common' },
  carp:      { name: 'Glass Carp',      shape: 'round', body: '#9fd8c9', belly: '#eafff6', fin: '#4fae94', pattern: 'scales',  minKg: 0.8, maxKg: 5.5,  depth: 0.70, fight: 0.70, value: 15,  rarity: 'common' },
  trout:     { name: 'Ember Trout',     shape: 'slim',  body: '#c65d4e', belly: '#ffd9c2', fin: '#7a2e35', pattern: 'spots',   minKg: 0.5, maxKg: 3.8,  depth: 0.40, fight: 0.85, value: 21,  rarity: 'fine' },
  catfish:   { name: 'Velvet Catfish',  shape: 'broad', body: '#5d6a8a', belly: '#c9d4ea', fin: '#33405e', pattern: 'plain',   minKg: 1.5, maxKg: 9.0,  depth: 0.85, fight: 0.95, value: 18,  rarity: 'fine' },
  eel:       { name: 'Lantern Eel',     shape: 'eel',   body: '#7ee0b8', belly: '#eafff2', fin: '#2e8a6a', pattern: 'glow',    minKg: 0.6, maxKg: 4.2,  depth: 0.65, fight: 1.05, value: 30,  rarity: 'rare' },
  salmon:    { name: 'Starback Salmon', shape: 'slim',  body: '#8fb8d8', belly: '#ffffff', fin: '#3d6a9e', pattern: 'stars',   minKg: 2.0, maxKg: 11.0, depth: 0.50, fight: 1.25, value: 27,  rarity: 'rare' },
  sturgeon:  { name: 'Pearl Sturgeon',  shape: 'broad', body: '#b8c4ce', belly: '#f4f8fa', fin: '#6a7a86', pattern: 'pearls',  minKg: 4.0, maxKg: 18.0, depth: 0.92, fight: 1.35, value: 34,  rarity: 'rare' },
  koi:       { name: 'Moon Koi',        shape: 'round', body: '#f7f3ea', belly: '#ffffff', fin: '#e8b4b8', pattern: 'moons',   minKg: 1.0, maxKg: 6.5,  depth: 0.35, fight: 0.80, value: 46,  rarity: 'prize' },
  leviathan: { name: 'Old Lanternjaw',  shape: 'broad', body: '#2e5a6e', belly: '#a8d8d0', fin: '#173a4a', pattern: 'glow',    minKg: 9.0, maxKg: 26.0, depth: 0.88, fight: 1.70, value: 55,  rarity: 'prize' },
};

export const RARITY_COLOR = { common: '#cfe8dd', fine: '#ffd97a', rare: '#7ee0ff', prize: '#ff9ed2' };

// Bait changes which depth band bites fastest and nudges rarity up.
export const BAITS = [
  { id: 'crumb',  name: 'Bread Crumb', cost: 0,  depthBias: 0.0,  rareBoost: 0.00, blurb: 'Floats high. Dace love it.' },
  { id: 'worm',   name: 'Reed Worm',   cost: 25, depthBias: 0.25, rareBoost: 0.04, blurb: 'Sinks to the middle water.' },
  { id: 'glow',   name: 'Glow Midge',  cost: 70, depthBias: 0.45, rareBoost: 0.10, blurb: 'A lit lure for deep, rare mouths.' },
];

export const RODS = [
  { id: 'twig',  name: 'Willow Twig',   cost: 0,   power: 1.00, tensionCap: 1.00, blurb: 'Bends like a reed. Forgiving.' },
  { id: 'pier',  name: 'Pier Rod',      cost: 90,  power: 1.22, tensionCap: 1.18, blurb: 'Stiffer spine, longer casts.' },
  { id: 'moon',  name: 'Moonwood Rod',  cost: 220, power: 1.45, tensionCap: 1.38, blurb: 'Built for Old Lanternjaw.' },
];

export const LINES = [
  { id: 'thread', name: 'Hemp Thread',  cost: 0,   strength: 1.00, blurb: 'Snaps if you bully it.' },
  { id: 'silk',   name: 'River Silk',   cost: 60,  strength: 1.30, blurb: 'Holds a hard run.' },
  { id: 'star',   name: 'Starwire',     cost: 160, strength: 1.65, blurb: 'Nearly unbreakable.' },
];

// Pick a species for a bite: weight by how close the bait's depth is to the
// species' cruising band, and by rarity (rarer = lighter base weight).
export function pickSpecies(spot, baitDepth, rareBoost, rand) {
  let total = 0;
  const weights = spot.pool.map((id) => {
    const s = SPECIES[id];
    const depthFit = Math.max(0.12, 1 - Math.abs(s.depth - baitDepth) * 1.6);
    const rarityW = { common: 1.0, fine: 0.62, rare: 0.34, prize: 0.15 }[s.rarity];
    const w = depthFit * (rarityW + rareBoost * (s.rarity === 'common' ? 0 : 2.2));
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < spot.pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return spot.pool[i];
  }
  return spot.pool[spot.pool.length - 1];
}

export function rollWeight(species, rand) {
  // Skew small: most fish are modest, a few are the story you tell at the shop.
  const t = Math.pow(rand(), 1.7);
  return species.minKg + (species.maxKg - species.minKg) * t;
}

export function fishValue(species, kg) {
  return Math.max(2, Math.round(species.value * kg * (0.85 + Math.min(0.6, kg / species.maxKg))));
}
