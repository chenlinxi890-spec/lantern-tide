// Lantern Tide — a complete fishing day: choose a spot, read the shadows, cast,
// tell a nibble from a bite, fight the fish on tension, then log it or sell it
// at the shop and buy better gear. Keyboard + mouse, no network, all original.

import { SPOTS, SPECIES, BAITS, RODS, LINES, RARITY_COLOR, pickSpecies, rollWeight, fishValue } from './species.js';
import { drawScene, roundRect, W, H, WATER_Y, ANGLER } from './render.js';
import { drawFish } from './fish-art.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Deterministic seed for screenshot scenes (?seed=), live play reseeds by time.
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed')) || (Date.now() % 2147483647);
function rand() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const st = {
  t: 0, phase: 'title', overlay: null, shot: params.get('shot') || null,
  spotIndex: 1, spot: SPOTS[1],
  day: 1, clockMin: 6 * 60 + 40, coins: 35, soldToday: 0,
  caughtTotal: 0, log: [], inventory: [], collection: {},
  baitIndex: 0, rodIndex: 0, lineIndex: 0,
  ownedBait: [true, false, false], ownedRod: [true, false, false], ownedLine: [true, false, false],
  aimX: 820, charge: 0, chargeDir: 1, holding: false,
  bobber: null, lineTo: null, lineSag: 30, tension: 0,
  rodTip: { x: ANGLER.x + 150, y: ANGLER.y - 118 }, rodGrip: { x: 34, y: -34 },
  rodBend: 0, anglerLean: 0,
  shadows: [], ripples: [], particles: [], bubbles: [],
  cast: null, fight: null, pendingCatch: null, message: '', messageUntil: 0,
  buttons: [], keys: {}, mouse: { x: 0, y: 0 }, reelClickAt: 0,
};
const bait = () => BAITS[st.baitIndex];
const rod = () => RODS[st.rodIndex];
const line = () => LINES[st.lineIndex];
const dayWorth = () => st.soldToday + st.inventory.reduce((s, f) => s + f.value, 0);
const clockText = () => {
  const h = Math.floor(st.clockMin / 60), m = Math.floor(st.clockMin % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

function say(text, seconds = 3.2) {
  st.message = text;
  st.messageUntil = st.t + seconds;
  statusEl.textContent = text;
}

function spawnShadows() {
  st.shadows = [];
  const pool = st.spot.pool;
  for (let i = 0; i < 7; i++) {
    const species = pool[Math.floor(rand() * pool.length)];
    const sp = SPECIES[species];
    st.shadows.push({
      species, phase: rand() * 9,
      x: 420 + rand() * 780,
      y: WATER_Y + 46 + sp.depth * (H - WATER_Y - 120) + (rand() - 0.5) * 36,
      len: 52 + sp.maxKg * 4.5 + rand() * 26,
      dir: rand() < 0.5 ? -1 : 1,
      speed: 9 + rand() * 16,
    });
  }
}
spawnShadows();

function addRipple(x, y, r = 12, life = 1.1) {
  st.ripples.push({ x, y, r, age: 0, life });
}
function splash(x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    st.particles.push({
      x, y, vx: (rand() - 0.5) * 190 * power, vy: -(60 + rand() * 190) * power,
      r: 1.6 + rand() * 3.2, age: 0, life: 0.55 + rand() * 0.4, color: 'rgba(235,250,255,A)',
    });
  }
  addRipple(x, WATER_Y + 4, 16 * power, 1.2);
}

// ---------- flow ----------
function startDay() {
  st.phase = 'idle'; st.overlay = null;
  st.clockMin = 6 * 60 + 40; st.soldToday = 0;
  st.bobber = null; st.lineTo = null; st.fight = null; st.cast = null;
  spawnShadows();
  say(`Day ${st.day} at ${st.spot.name}. Aim with the mouse, hold SPACE or mouse to charge a cast.`);
}
function setSpot(i) {
  if (st.phase === 'fighting' || st.phase === 'flying') return;
  st.spotIndex = i; st.spot = SPOTS[i];
  st.bobber = null; st.lineTo = null; st.cast = null;
  if (st.phase !== 'title') st.phase = 'idle';
  spawnShadows();
  say(`${st.spot.name} — ${st.spot.blurb}`);
}
function advanceClock(minutes) {
  st.clockMin += minutes;
  if (st.clockMin >= 20 * 60 && !['fighting', 'caught', 'bite'].includes(st.phase) && !st.shot) endDay();
}
function endDay() {
  st.phase = 'dayend'; st.overlay = null;
  st.bobber = null; st.lineTo = null;
  sfx.catchJingle('fine');
}
function beginCharge() {
  if (st.phase !== 'idle' || st.overlay) return;
  st.phase = 'charging'; st.charge = 0; st.chargeDir = 1;
  sfx.castCharge();
}
function releaseCast() {
  if (st.phase !== 'charging') return;
  const power = st.charge;
  const range = (430 + power * 470) * (0.92 + rod().power * 0.08);
  const landX = clamp(ANGLER.x + range, 400, 1240);
  st.cast = {
    power, landX, x: st.rodTip.x, y: st.rodTip.y, t: 0,
    baitDepth: clamp(0.14 + power * 0.72 + bait().depthBias * 0.35, 0.05, 1),
  };
  st.phase = 'flying';
  sfx.castRelease(power);
}
function landBobber() {
  const c = st.cast;
  st.bobber = { x: c.landX, y: WATER_Y + 3 };
  st.lineTo = { x: c.landX, y: WATER_Y + 3 };
  splash(c.landX, WATER_Y + 2, 12, 0.8);
  sfx.plip();
  // How long until a real bite: depth fit and nearby shadows speed it up.
  const near = st.shadows.filter((f) => Math.abs(f.x - c.landX) < 190).length;
  const wait = clamp(6.4 - near * 0.9 - bait().rareBoost * 9, 2.2, 7.5) * (0.75 + rand() * 0.6);
  st.cast = { ...c, waitAt: st.t + wait, nibbleAt: st.t + wait * (0.35 + rand() * 0.3), nibbled: false, biteEnds: 0 };
  st.phase = 'waiting';
  advanceClock(18);
  say('The bobber settles. Watch it — a nibble dips, a bite drags it under.');
}
function startBite() {
  const speciesId = pickSpecies(st.spot, st.cast.baitDepth, bait().rareBoost, rand);
  const sp = SPECIES[speciesId];
  st.cast.speciesId = speciesId;
  st.cast.biteEnds = st.t + clamp(0.95 - sp.fight * 0.16, 0.55, 0.95);
  st.phase = 'bite';
  splash(st.bobber.x, WATER_Y, 18, 1.1);
  sfx.bite();
  say('BITE! Press SPACE or click NOW to set the hook!', 1.4);
}
function hookFish() {
  const speciesId = st.cast.speciesId;
  const sp = SPECIES[speciesId];
  const kg = rollWeight(sp, rand);
  st.fight = {
    speciesId, kg, value: fishValue(sp, kg),
    dist: clamp((st.bobber.x - ANGLER.x) / 880, 0.35, 1),
    stamina: 0.55 + sp.fight * 0.55, tension: 0.25,
    fishX: st.bobber.x, fishY: WATER_Y + 60 + sp.depth * 190,
    runDir: 0, runUntil: 0, nextRunAt: st.t + 1.6 + rand() * 1.6,
    overTensionFor: 0, jumpAt: st.t + 2 + rand() * 3, jumping: 0,
  };
  st.bobber = null;
  st.phase = 'fighting';
  sfx.hook(); sfx.splash(1.2);
  say(`Hooked! A ${sp.name} — hold to reel, ease off when the line screams.`);
}
function loseFish(why) {
  st.fight = null; st.cast = null; st.bobber = null; st.lineTo = null; st.tension = 0;
  st.phase = 'idle';
  if (why === 'snap') { sfx.snap(); say('The line snapped! A stronger line or a gentler hand next time.'); }
  else { sfx.escape(); say('It shook the hook and vanished into the green.'); }
  advanceClock(12);
}
function landFish() {
  const f = st.fight;
  const sp = SPECIES[f.speciesId];
  const cm = Math.round(18 + Math.cbrt(f.kg) * 26 + rand() * 4);
  st.pendingCatch = {
    speciesId: f.speciesId, name: sp.name, kg: f.kg, cm, value: f.value,
    rarity: sp.rarity, spot: st.spot.name, day: st.day, time: clockText(),
  };
  st.fight = null; st.cast = null; st.lineTo = null; st.tension = 0;
  st.phase = 'caught';
  splash(ANGLER.x + 120, WATER_Y, 30, 1.5);
  sfx.splash(1.5); sfx.catchJingle(sp.rarity);
  advanceClock(16);
  say(`Caught a ${sp.name}, ${f.kg.toFixed(2)} kg!`);
}
function keepCatch() {
  const c = st.pendingCatch;
  if (!c) return;
  st.inventory.push(c); st.log.push(c);
  st.collection[c.speciesId] = (st.collection[c.speciesId] || 0) + 1;
  st.caughtTotal++;
  st.pendingCatch = null;
  st.phase = 'idle';
  say(`${c.name} in the creel. ${st.caughtTotal} caught all told — today's worth ${dayWorth()} coins.`);
}
function releaseCatch() {
  const c = st.pendingCatch;
  if (!c) return;
  st.log.push({ ...c, released: true });
  st.collection[c.speciesId] = (st.collection[c.speciesId] || 0) + 1;
  st.caughtTotal++;
  st.pendingCatch = null;
  st.phase = 'idle';
  say(`Released the ${c.name}. The lake remembers a kindness.`);
}
function sellAll() {
  if (!st.inventory.length) { sfx.deny(); say('The creel is empty — nothing to sell.'); return; }
  const total = st.inventory.reduce((s, f) => s + f.value, 0);
  st.coins += total; st.soldToday += total; st.inventory = [];
  sfx.coin();
  say(`Sold the day's catch for ${total} coins.`);
}
function buy(kind, index) {
  const table = kind === 'bait' ? BAITS : kind === 'rod' ? RODS : LINES;
  const owned = kind === 'bait' ? st.ownedBait : kind === 'rod' ? st.ownedRod : st.ownedLine;
  const item = table[index];
  if (owned[index]) {
    if (kind === 'bait') st.baitIndex = index;
    if (kind === 'rod') st.rodIndex = index;
    if (kind === 'line') st.lineIndex = index;
    sfx.buy(); say(`Equipped ${item.name}.`);
    return;
  }
  if (st.coins < item.cost) { sfx.deny(); say(`${item.name} costs ${item.cost} coins — sell some fish first.`); return; }
  st.coins -= item.cost; owned[index] = true;
  if (kind === 'bait') st.baitIndex = index;
  if (kind === 'rod') st.rodIndex = index;
  if (kind === 'line') st.lineIndex = index;
  sfx.buy(); say(`Bought and equipped ${item.name}.`);
}

// ---------- update ----------
function update(dt) {
  st.t += dt;
  for (const f of st.shadows) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(st.t * 0.9 + f.phase) * 6 * dt;
    if (f.x > 1260) f.dir = -1;
    if (f.x < 380) f.dir = 1;
  }
  for (const r of st.ripples) { r.age += dt; r.r += dt * 46; }
  st.ripples = st.ripples.filter((r) => r.age < r.life);
  for (const p of st.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  st.particles = st.particles.filter((p) => p.age < p.life);
  if (rand() < dt * 2.2) st.bubbles.push({ x: 420 + rand() * 800, y: H - 20, r: 1.5 + rand() * 2.6 });
  for (const b of st.bubbles) { b.y -= dt * 26; b.x += Math.sin(st.t * 3 + b.y * 0.05) * dt * 8; }
  st.bubbles = st.bubbles.filter((b) => b.y > WATER_Y + 14);
  if (st.shot) { updateShotPose(dt); return; }

  const reeling = st.holding || st.keys[' '];
  if (st.phase === 'charging') {
    st.charge += st.chargeDir * dt * 0.85;
    if (st.charge >= 1) { st.charge = 1; st.chargeDir = -1; }
    if (st.charge <= 0) { st.charge = 0; st.chargeDir = 1; }
  } else if (st.phase === 'flying') {
    const c = st.cast;
    c.t += dt / 0.85;
    const x = lerp(st.rodTip.x, c.landX, c.t);
    const y = lerp(st.rodTip.y, WATER_Y + 3, c.t) - Math.sin(c.t * Math.PI) * (120 + c.power * 130);
    st.lineTo = { x, y }; st.lineSag = 8;
    if (c.t >= 1) landBobber();
  } else if (st.phase === 'waiting') {
    const c = st.cast;
    st.bobber.y = WATER_Y + 3 + Math.sin(st.t * 2.4) * 2.2;
    st.lineTo = { x: st.bobber.x, y: st.bobber.y }; st.lineSag = 34;
    if (!c.nibbled && st.t >= c.nibbleAt && st.t < c.waitAt - 0.5) {
      c.nibbled = true;
      st.bobber.y += 7;
      addRipple(st.bobber.x, WATER_Y + 4, 10, 0.8);
      sfx.nibble();
      say('A nibble… not yet. Wait for the drag-under.', 1.8);
    }
    if (st.t >= c.waitAt) startBite();
  } else if (st.phase === 'bite') {
    st.bobber.y = WATER_Y + 13 + Math.sin(st.t * 22) * 2;
    st.lineTo = { x: st.bobber.x, y: st.bobber.y }; st.lineSag = 6;
    if (rand() < dt * 14) splash(st.bobber.x, WATER_Y, 3, 0.7);
    if (st.t > st.cast.biteEnds) {
      st.phase = 'idle'; st.bobber = null; st.lineTo = null; st.cast = null;
      sfx.escape();
      say('Too slow — it spat the bait. Cast again.');
      advanceClock(8);
    }
  } else if (st.phase === 'fighting') {
    updateFight(dt, reeling);
  }

  // Rod pose follows the phase.
  const targetTip = st.phase === 'charging'
    ? { x: ANGLER.x + 118, y: ANGLER.y - 138 }
    : st.phase === 'fighting'
      ? { x: ANGLER.x + 158, y: ANGLER.y - 96 }
      : { x: ANGLER.x + 150, y: ANGLER.y - 118 };
  st.rodTip.x = lerp(st.rodTip.x, targetTip.x, dt * 7);
  st.rodTip.y = lerp(st.rodTip.y, targetTip.y, dt * 7);
  st.rodBend = lerp(st.rodBend, st.phase === 'fighting' ? st.tension * 0.9 : st.phase === 'charging' ? 0.35 : 0.06, dt * 6);
  st.anglerLean = lerp(st.anglerLean, st.phase === 'fighting' ? -st.tension * 0.06 : 0, dt * 5);
}

function updateFight(dt, reeling) {
  const f = st.fight;
  const sp = SPECIES[f.speciesId];
  // Runs: the fish bolts left or right; counter with A/D or arrows.
  if (st.t >= f.nextRunAt && f.runDir === 0) {
    f.runDir = rand() < 0.5 ? -1 : 1;
    f.runUntil = st.t + 1.1 + rand() * 0.7;
    say(f.runDir < 0 ? 'It runs LEFT — hold A or ← to turn it!' : 'It runs RIGHT — hold D or → to turn it!', 1.6);
  }
  const countering = (f.runDir < 0 && (st.keys['a'] || st.keys['arrowleft']))
    || (f.runDir > 0 && (st.keys['d'] || st.keys['arrowright']));
  const wrongWay = f.runDir !== 0 && !countering
    && (st.keys['a'] || st.keys['d'] || st.keys['arrowleft'] || st.keys['arrowright']);
  if (f.runDir !== 0 && st.t > f.runUntil) {
    f.runDir = 0;
    f.nextRunAt = st.t + 2.2 + rand() * 2.4;
  }
  const runPull = f.runDir !== 0 ? (countering ? 0.10 : wrongWay ? 0.55 : 0.34) * sp.fight : 0;
  const tired = f.stamina <= 0;
  if (reeling) {
    const gain = (tired ? 0.16 : 0.105) * rod().power;
    f.dist -= gain * dt * (1 - f.tension * 0.45);
    f.tension += dt * (0.34 + sp.fight * 0.22 + runPull) / (rod().tensionCap * line().strength);
    f.stamina -= dt * (f.tension > 0.35 && f.tension < 0.85 ? 0.16 : 0.07);
    if (st.t - st.reelClickAt > 0.09) { st.reelClickAt = st.t; sfx.reelClick(); }
  } else {
    f.tension -= dt * 0.55;
    f.dist += dt * (0.028 + runPull * 0.10) * (tired ? 0.4 : 1);
    f.stamina += dt * 0.03;
  }
  f.tension = clamp(f.tension, 0, 1.25);
  f.stamina = clamp(f.stamina, 0, 1.6);
  f.dist = clamp(f.dist, 0, 1.12);
  st.tension = f.tension;
  if (f.tension >= 1) {
    f.overTensionFor += dt;
    if (f.overTensionFor > 0.38) { loseFish('snap'); return; }
  } else f.overTensionFor = Math.max(0, f.overTensionFor - dt * 2);
  if (f.dist >= 1.1) { loseFish('escape'); return; }
  // Fish position: distance maps to x, depth shallows as it tires.
  const targetX = ANGLER.x + 120 + f.dist * 760 + (f.runDir * 46);
  f.fishX = lerp(f.fishX, targetX, dt * 3.2);
  const depthY = WATER_Y + 54 + sp.depth * 200 * clamp(f.stamina, 0.25, 1);
  if (st.t >= f.jumpAt && f.jumping <= 0) { f.jumping = 0.62; f.jumpAt = st.t + 2.6 + rand() * 3.4; splash(f.fishX, WATER_Y, 14, 1); sfx.splash(0.9); }
  if (f.jumping > 0) {
    f.jumping -= dt;
    const jt = 1 - Math.max(0, f.jumping) / 0.62;
    f.fishY = WATER_Y - Math.sin(jt * Math.PI) * 74;
  } else {
    f.fishY = lerp(f.fishY, depthY, dt * 2.4);
    if (f.fishY < WATER_Y + 90 && rand() < dt * 6) splash(f.fishX, WATER_Y, 2, 0.6);
  }
  st.lineTo = { x: f.fishX - 26, y: f.fishY };
  st.lineSag = clamp(30 - f.tension * 34, 2, 30);
  if (f.dist <= 0.055) landFish();
}

// Screenshot scenes: real game state, posed — the same renderer, no compositing.
function updateShotPose(dt) {
  if (st.phase === 'fighting' && st.fight) {
    st.fight.fishY = WATER_Y - 46 + Math.sin(st.t * 2.2) * 7;
    st.lineTo = { x: st.fight.fishX - 34, y: st.fight.fishY };
    if (rand() < dt * 10) splash(st.fight.fishX, WATER_Y, 3, 0.9);
  }
  if (st.phase === 'bite' && st.bobber) {
    st.bobber.y = WATER_Y + 12 + Math.sin(st.t * 20) * 2;
    st.lineTo = { x: st.bobber.x, y: st.bobber.y };
    if (rand() < dt * 12) splash(st.bobber.x, WATER_Y, 3, 0.8);
  }
}
function setupShot(name) {
  st.day = 3; st.clockMin = 17 * 60 + 25; st.coins = 148; st.soldToday = 96;
  const seedCatch = [
    ['perch', 1.84, 31], ['trout', 2.46, 58], ['carp', 3.92, 66], ['eel', 1.67, 57],
  ];
  st.log = seedCatch.map(([id, kg, value], i) => ({
    speciesId: id, name: SPECIES[id].name, kg, cm: 34 + i * 7, value,
    rarity: SPECIES[id].rarity, spot: 'Lantern Pier', day: 3, time: `1${2 + i}:1${i}`,
  }));
  st.inventory = st.log.slice(2);
  st.caughtTotal = 7;
  st.collection = { perch: 3, trout: 2, carp: 1, eel: 1 };
  st.baitIndex = 1; st.ownedBait = [true, true, false];
  if (name === 'cover' || name === 'fight') {
    setSpot(1);
    st.phase = 'fighting'; st.tension = 0.72;
    st.fight = {
      speciesId: 'salmon', kg: 6.84, value: 212, dist: 0.52, stamina: 0.44,
      tension: 0.72, fishX: 760, fishY: WATER_Y - 46, runDir: 1,
      runUntil: 1e9, nextRunAt: 1e9, overTensionFor: 0, jumpAt: 1e9, jumping: 0,
    };
    st.lineTo = { x: 726, y: WATER_Y - 46 }; st.lineSag = 4; st.rodBend = 0.65;
    say('It runs RIGHT — hold D or → to turn it!', 9999);
  } else if (name === 'bite') {
    setSpot(0); st.clockMin = 7 * 60 + 12;
    st.phase = 'bite';
    st.bobber = { x: 806, y: WATER_Y + 12 };
    st.cast = { speciesId: 'trout', baitDepth: 0.45, biteEnds: 1e9 };
    st.lineTo = { x: 806, y: WATER_Y + 12 }; st.lineSag = 8;
    say('BITE! Press SPACE or click NOW to set the hook!', 9999);
  } else if (name === 'catch') {
    setSpot(2); st.clockMin = 19 * 60 + 48;
    st.phase = 'caught';
    st.pendingCatch = {
      speciesId: 'koi', name: 'Moon Koi', kg: 4.27, cm: 63, value: 238,
      rarity: 'prize', spot: 'Deep Moonpool', day: 3, time: '19:48',
    };
    say('Caught a Moon Koi, 4.27 kg!', 9999);
  } else if (name === 'shop') {
    setSpot(1);
    st.phase = 'idle'; st.overlay = 'shop';
    say("The pier shop weighs the day's catch.", 9999);
  }
}

// ---------- drawing ----------
function text(str, x, y, size = 18, color = '#f4f8f2', align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function panel(x, y, w, h, alpha = 0.86) {
  ctx.fillStyle = `rgba(10,28,40,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.45)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}
function button(x, y, w, h, label, action, opts = {}) {
  const hover = st.mouse.x >= x && st.mouse.x <= x + w && st.mouse.y >= y && st.mouse.y <= y + h;
  ctx.fillStyle = opts.primary ? (hover ? '#ffb84a' : '#f29a38') : hover ? 'rgba(70,120,140,0.95)' : 'rgba(24,54,72,0.92)';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe1a8' : 'rgba(160,220,210,0.5)';
  ctx.lineWidth = 1.4; roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 17, opts.primary ? '#2b1a08' : '#eaf6f0', 'center', 700);
  st.buttons.push({ x, y, w, h, action });
}

function draw() {
  st.buttons = [];
  drawScene(ctx, st);
  if (st.phase === 'fighting' && st.fight) drawHookedFish();
  if (st.phase === 'bite') drawBiteMark();
  if (st.phase === 'idle' && !st.overlay) drawAim();
  if (st.phase === 'charging') drawCharge();
  drawHud();
  drawMiniLog();
  if (st.phase === 'fighting') drawFightMeters();
  if (st.message && st.t < st.messageUntil && st.phase !== 'title' && !st.overlay) drawMessage();
  drawHint();
  if (st.phase === 'title') drawTitle();
  if (st.phase === 'caught' && st.pendingCatch) drawCatchCard();
  if (st.phase === 'dayend') drawDayEnd();
  if (st.overlay === 'log') drawLog();
  if (st.overlay === 'shop') drawShop();
  if (st.overlay === 'help') drawHelp();
}

function drawHookedFish() {
  const f = st.fight;
  const sp = SPECIES[f.speciesId];
  const len = 96 + Math.cbrt(f.kg) * 62;
  const facing = f.runDir > 0 ? 1 : -1;
  ctx.save();
  ctx.translate(f.fishX, f.fishY);
  ctx.rotate(f.fishY < WATER_Y ? -0.5 * facing : Math.sin(st.t * 9) * 0.16);
  ctx.translate(-f.fishX, -f.fishY);
  drawFish(ctx, sp, f.fishX, f.fishY, len, facing, st.t, { wiggle: 0.13, wiggleSpeed: 11 });
  ctx.restore();
}
function drawBiteMark() {
  const x = st.bobber.x, y = WATER_Y - 64 + Math.sin(st.t * 10) * 5;
  ctx.fillStyle = '#ffcf3f';
  ctx.strokeStyle = '#7a4a08'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 30); ctx.lineTo(x + 17, y + 8); ctx.lineTo(x - 17, y + 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  text('!', x, y - 4, 30, '#5d3200', 'center', 900);
  // The fish itself, mouth at the bobber.
  drawFish(ctx, SPECIES[st.cast.speciesId || 'trout'], x + 66, WATER_Y + 34, 118, -1, st.t, { wiggle: 0.1, wiggleSpeed: 9 });
}
function drawAim() {
  const x = clamp(st.aimX, 400, 1240);
  ctx.strokeStyle = 'rgba(255,240,200,0.75)';
  ctx.setLineDash([5, 7]); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, WATER_Y + 6, 34, 10, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  const near = st.shadows.some((f) => Math.abs(f.x - x) < 120);
  text(near ? 'fish below!' : 'aim', x, WATER_Y - 22, 15, near ? '#ffe28a' : 'rgba(255,255,255,0.75)', 'center', 700);
}
function drawCharge() {
  const x = ANGLER.x + 40, y = 120, w = 300, h = 22;
  panel(x - 14, y - 36, w + 28, 84, 0.8);
  text('CAST POWER — release to throw', x + w / 2, y - 16, 16, '#ffe1a8', 'center', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c98a'); grad.addColorStop(0.65, '#ffd97a'); grad.addColorStop(1, '#ff7a5c');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w * st.charge, h, 8); ctx.fill();
  text(st.charge < 0.4 ? 'shallow water' : st.charge < 0.75 ? 'mid-depth' : 'the deep!', x + w / 2, y + h + 16, 15, '#cfe8dd', 'center');
}
function drawHud() {
  panel(14, 12, 1252, 54, 0.82);
  text('🏮 Lantern Tide', 30, 39, 24, '#ffe1a8', 'left', 900);
  SPOTS.forEach((spot, i) => {
    button(252 + i * 168, 20, 158, 38, `${spot.key} ${spot.name}`, () => setSpot(i),
      { primary: i === st.spotIndex, size: 15 });
  });
  text(`Day ${st.day} · ${clockText()}`, 790, 39, 18, '#eaf6f0', 'left', 700);
  text(`🪙 ${st.coins}`, 918, 39, 19, '#ffd97a', 'left', 800);
  text(`🎣 ${st.caughtTotal} caught`, 1012, 39, 17, '#cfe8dd', 'left', 700);
  button(1136, 20, 56, 38, isMuted() ? '🔇' : '🔊', () => { ensureAudio(); toggleMute(); }, { size: 16 });
  button(1198, 20, 56, 38, '?', () => { st.overlay = st.overlay === 'help' ? null : 'help'; }, { size: 18 });
}
function drawMiniLog() {
  if (st.phase === 'title' || st.overlay) return;
  const x = 992, y = 78, w = 274;
  const rows = st.log.slice(-4).reverse();
  const h = 112 + Math.max(1, rows.length) * 30;
  panel(x, y, w, h, 0.78);
  text("📖 Today's log", x + 16, y + 22, 17, '#ffe1a8', 'left', 800);
  text(`worth ${dayWorth()} 🪙`, x + w - 16, y + 22, 16, '#ffd97a', 'right', 800);
  if (!rows.length) text('No fish yet — first cast!', x + 16, y + 52, 15, '#cfe8dd');
  rows.forEach((c, i) => {
    const ry = y + 52 + i * 30;
    drawFish(ctx, SPECIES[c.speciesId], x + 34, ry, 44, 1, st.t, { wiggle: 0.03 });
    text(c.name, x + 66, ry, 15, RARITY_COLOR[c.rarity], 'left', 700);
    text(`${c.kg.toFixed(2)}kg · ${c.value}🪙`, x + w - 14, ry, 14, '#eaf6f0', 'right');
  });
  button(x + 14, y + h - 44, 118, 34, 'Log (L)', () => { st.overlay = 'log'; }, { size: 15 });
  button(x + w - 132, y + h - 44, 118, 34, 'Shop (B)', () => { st.overlay = 'shop'; }, { size: 15 });
}
function drawFightMeters() {
  const f = st.fight;
  const x = 330, y = 600, w = 620;
  panel(x - 18, y - 44, w + 36, 104, 0.85);
  const sp = SPECIES[f.speciesId];
  text(`${sp.name} · ${f.kg.toFixed(2)} kg`, x, y - 22, 18, RARITY_COLOR[sp.rarity], 'left', 800);
  text(f.runDir < 0 ? '◀◀ RUNNING LEFT — hold A' : f.runDir > 0 ? 'RUNNING RIGHT — hold D ▶▶' : 'hold SPACE / mouse to reel · release to ease tension',
    x + w, y - 22, 16, f.runDir ? '#ffcf3f' : '#cfe8dd', 'right', 700);
  // Tension bar with green sweet zone and red snap zone.
  text('LINE', x, y + 8, 14, '#cfe8dd', 'left', 800);
  const bx = x + 52, bw = w - 52;
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, bx, y - 2, bw, 18, 7); ctx.fill();
  ctx.fillStyle = 'rgba(87,201,138,0.55)'; ctx.fillRect(bx + bw * 0.35, y - 2, bw * 0.5, 18);
  ctx.fillStyle = 'rgba(255,90,70,0.65)'; ctx.fillRect(bx + bw * 0.85, y - 2, bw * 0.15, 18);
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#57c98a'); grad.addColorStop(0.7, '#ffd97a'); grad.addColorStop(1, '#ff5a46');
  ctx.fillStyle = grad;
  roundRect(ctx, bx, y - 2, bw * clamp(f.tension, 0, 1), 18, 7); ctx.fill();
  // Distance + stamina.
  text('DIST', x, y + 38, 14, '#cfe8dd', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, bx, y + 28, bw * 0.62, 14, 6); ctx.fill();
  ctx.fillStyle = '#7ee0ff'; roundRect(ctx, bx, y + 28, bw * 0.62 * clamp(f.dist, 0, 1), 14, 6); ctx.fill();
  text('FISH', bx + bw * 0.66, y + 38, 14, '#cfe8dd', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, bx + bw * 0.74, y + 28, bw * 0.26, 14, 6); ctx.fill();
  ctx.fillStyle = '#ff9ed2'; roundRect(ctx, bx + bw * 0.74, y + 28, bw * 0.26 * clamp(f.stamina, 0, 1), 14, 6); ctx.fill();
}
function drawMessage() {
  ctx.font = '700 20px "Trebuchet MS", sans-serif';
  const w = Math.min(980, ctx.measureText(st.message).width + 44);
  panel(W / 2 - w / 2, 76, w, 42, 0.82);
  text(st.message, W / 2, 98, 20, '#fff6e0', 'center', 700);
}
function drawHint() {
  if (st.phase === 'title' || st.overlay) return;
  const hints = {
    idle: 'Mouse aims · HOLD Space/mouse = charge cast · 1/2/3 spots · L log · B shop',
    charging: 'Release to cast — farther is deeper, deeper is rarer',
    flying: '…',
    waiting: 'Wait for the bobber to drag under. A nibble is a lie.',
    bite: 'SPACE / CLICK — SET THE HOOK!',
    fighting: 'Hold to reel in the green · release in the red · A/D turns a run',
    caught: 'Enter = keep in creel · R = release',
    dayend: 'The lanterns take over. Sell up and sleep.',
  };
  panel(14, H - 46, 700, 34, 0.7);
  text(hints[st.phase] || '', 28, H - 28, 16, '#eaf6f0', 'left', 600);
  text(`${rod().name} · ${line().name} · ${bait().name}`, W - 24, H - 28, 15, 'rgba(234,246,240,0.85)', 'right');
}
function drawTitle() {
  ctx.fillStyle = 'rgba(8,22,36,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(330, 92, 620, 520, 0.92);
  text('🏮', W / 2, 158, 54, '#ffd97a', 'center');
  text('LANTERN TIDE', W / 2, 222, 58, '#ffe1a8', 'center', 900);
  text('One pier, three waters, ten fish worth lying about.', W / 2, 262, 19, '#cfe8dd', 'center');
  const lines = [
    '🎯  Aim with the mouse. Hold SPACE to charge, release to cast.',
    '👀  Fish shadows show where they cruise — cast to them, deep for rare ones.',
    '🪝  A nibble dips the bobber. A BITE drags it under — strike then!',
    '🎣  Hold to reel, keep tension in the green, turn runs with A / D.',
    '📖  Log every catch, sell at the shop, buy rod, line and glowing bait.',
    '🌙  Dawn shallows, dusk pier, midnight moonpool — spots 1 · 2 · 3.',
  ];
  lines.forEach((l, i) => text(l, 386, 308 + i * 34, 17.5, '#eaf6f0', 'left', 600));
  button(W / 2 - 150, 528, 300, 56, '▶  Start fishing', () => { ensureAudio(); startDay(); }, { primary: true, size: 22 });
}
function drawCatchCard() {
  const c = st.pendingCatch;
  const sp = SPECIES[c.speciesId];
  ctx.fillStyle = 'rgba(8,22,36,0.45)'; ctx.fillRect(0, 0, W, H);
  panel(370, 118, 540, 452, 0.94);
  text(c.rarity === 'prize' ? '✨ PRIZE CATCH ✨' : c.rarity === 'rare' ? '★ RARE CATCH ★' : 'CAUGHT!', W / 2, 158, 26, RARITY_COLOR[c.rarity], 'center', 900);
  // Portrait pool.
  const g = ctx.createRadialGradient(W / 2, 268, 10, W / 2, 268, 190);
  g.addColorStop(0, 'rgba(70,160,180,0.85)'); g.addColorStop(1, 'rgba(16,54,76,0.9)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(W / 2, 268, 218, 86, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(W / 2, 268, 218, 86, 0, 0, Math.PI * 2); ctx.stroke();
  drawFish(ctx, sp, W / 2, 268, 300, 1, st.t, { wiggle: 0.05, wiggleSpeed: 5 });
  text(c.name, W / 2, 382, 36, '#fff6e0', 'center', 900);
  text(`${c.kg.toFixed(2)} kg · ${c.cm} cm · ${c.rarity} · worth ${c.value} 🪙`, W / 2, 420, 20, '#ffd97a', 'center', 700);
  text(`${c.spot} · Day ${c.day} · ${c.time} · ${st.caughtTotal + 1}th fish of your life here`, W / 2, 450, 16, '#cfe8dd', 'center');
  button(430, 482, 196, 52, 'Keep (Enter)', keepCatch, { primary: true, size: 18 });
  button(654, 482, 196, 52, 'Release (R)', releaseCatch, { size: 18 });
}
function drawDayEnd() {
  ctx.fillStyle = 'rgba(8,22,36,0.5)'; ctx.fillRect(0, 0, W, H);
  panel(360, 140, 560, 420, 0.94);
  text(`🌙 Day ${st.day} done`, W / 2, 196, 38, '#ffe1a8', 'center', 900);
  const todays = st.log.filter((c) => c.day === st.day);
  const best = todays.reduce((a, c) => (!a || c.value > a.value ? c : a), null);
  text(`Fish today: ${todays.length}   ·   Day's worth: ${dayWorth()} 🪙`, W / 2, 248, 21, '#eaf6f0', 'center', 700);
  text(best ? `Best: ${best.name}, ${best.kg.toFixed(2)} kg (${best.value} 🪙)` : 'The lake kept its secrets today.', W / 2, 286, 19, '#cfe8dd', 'center');
  text(`Coins: ${st.coins} · In creel: ${st.inventory.length} fish`, W / 2, 324, 18, '#ffd97a', 'center');
  button(430, 372, 196, 52, 'Shop (B)', () => { st.overlay = 'shop'; }, { size: 18 });
  button(654, 372, 196, 52, `Sleep → Day ${st.day + 1}`, () => { st.day++; startDay(); }, { primary: true, size: 18 });
  text('Tip: the Moonpool at night hides Old Lanternjaw. Bring Starwire.', W / 2, 478, 16, '#9fc8bb', 'center');
}
function drawLog() {
  ctx.fillStyle = 'rgba(8,22,36,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(240, 84, 800, 552, 0.95);
  text('📖 Fishing Log', 286, 126, 32, '#ffe1a8', 'left', 900);
  text(`${st.caughtTotal} caught · ${Object.keys(st.collection).length}/10 species · today worth ${dayWorth()} 🪙`, 994, 126, 17, '#ffd97a', 'right', 700);
  const rows = st.log.slice(-9).reverse();
  if (!rows.length) text('Nothing yet. The first page is the hardest.', W / 2, 300, 20, '#cfe8dd', 'center');
  rows.forEach((c, i) => {
    const y = 178 + i * 44;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; roundRect(ctx, 272, y - 19, 736, 38, 8); ctx.fill(); }
    drawFish(ctx, SPECIES[c.speciesId], 318, y, 58, 1, st.t, { wiggle: 0.03 });
    text(c.name, 362, y, 18, RARITY_COLOR[c.rarity], 'left', 700);
    text(`${c.kg.toFixed(2)} kg · ${c.cm} cm`, 560, y, 16, '#eaf6f0');
    text(c.released ? 'released' : `${c.value} 🪙`, 730, y, 16, '#ffd97a');
    text(`${c.spot} · D${c.day} ${c.time}`, 994, y, 15, '#9fc8bb', 'right');
  });
  button(W / 2 - 110, 578, 220, 44, 'Close (L / Esc)', () => { st.overlay = null; }, { primary: true });
}
function drawShop() {
  ctx.fillStyle = 'rgba(8,22,36,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(190, 70, 900, 584, 0.95);
  text('🏪 Pier Shop', 236, 112, 32, '#ffe1a8', 'left', 900);
  text(`🪙 ${st.coins} coins · creel ${st.inventory.length} fish worth ${st.inventory.reduce((s, f) => s + f.value, 0)} · today ${dayWorth()}`, 1044, 112, 17, '#ffd97a', 'right', 700);
  button(236, 136, 390, 48, `Sell all fish (+${st.inventory.reduce((s, f) => s + f.value, 0)} 🪙)`, sellAll, { primary: true, size: 18 });
  text('Selling turns the day into gear. Gear turns tomorrow into bigger fish.', 654, 160, 16, '#cfe8dd');
  const sections = [
    ['Bait — depth & rarity', BAITS, st.ownedBait, st.baitIndex, 'bait'],
    ['Rod — reel power & tension room', RODS, st.ownedRod, st.rodIndex, 'rod'],
    ['Line — how hard you may pull', LINES, st.ownedLine, st.lineIndex, 'line'],
  ];
  sections.forEach(([title, table, owned, equipped, kind], si) => {
    const y = 216 + si * 128;
    text(title, 236, y, 18, '#ffe1a8', 'left', 800);
    table.forEach((item, i) => {
      const x = 236 + i * 282;
      const isEq = equipped === i;
      ctx.fillStyle = isEq ? 'rgba(87,201,138,0.20)' : 'rgba(255,255,255,0.06)';
      roundRect(ctx, x, y + 16, 268, 88, 10); ctx.fill();
      ctx.strokeStyle = isEq ? '#57c98a' : 'rgba(160,220,210,0.35)';
      roundRect(ctx, x, y + 16, 268, 88, 10); ctx.stroke();
      text(item.name, x + 16, y + 38, 17, '#fff6e0', 'left', 800);
      text(item.blurb, x + 16, y + 62, 13.5, '#cfe8dd');
      button(x + 16, y + 74, 236, 24, isEq ? '✓ Equipped' : owned[i] ? 'Equip' : `Buy · ${item.cost} 🪙`,
        () => buy(kind, i), { primary: !owned[i] && st.coins >= item.cost, size: 14 });
    });
  });
  button(W / 2 - 110, 602, 220, 42, 'Close (B / Esc)', () => { st.overlay = null; }, { primary: true });
}
function drawHelp() {
  ctx.fillStyle = 'rgba(8,22,36,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(300, 96, 680, 500, 0.95);
  text('How to fish Lantern Tide', W / 2, 142, 30, '#ffe1a8', 'center', 900);
  const lines = [
    ['Aim', 'Mouse moves the cast marker. Shadows = fish, depth = species.'],
    ['Cast', 'Hold SPACE / mouse to charge, release. Farther casts sink deeper.'],
    ['Bite', 'Nibble = small dip, ignore it. Bite = bobber dragged under, strike fast.'],
    ['Fight', 'Hold to reel. Tension green = safe, red = snapping. Release to cool it.'],
    ['Runs', 'Fish bolts left/right — hold A/D (or ←/→) that way to turn it.'],
    ['Spots', '1 Reed Shallows (dawn) · 2 Lantern Pier (dusk) · 3 Deep Moonpool (night).'],
    ['Shop', 'B sells the creel and buys bait, rods, line. L opens the log.'],
    ['Day', '06:40–20:00. Every cast costs time; sell up before dark.'],
  ];
  lines.forEach(([k, v], i) => {
    text(k, 356, 196 + i * 44, 18, '#ffd97a', 'left', 800);
    text(v, 452, 196 + i * 44, 16.5, '#eaf6f0');
  });
  button(W / 2 - 110, 536, 220, 44, 'Close (?)', () => { st.overlay = null; }, { primary: true });
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('mousemove', (e) => {
  st.mouse = canvasPos(e);
  st.aimX = st.mouse.x;
});
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  const p = canvasPos(e);
  st.mouse = p;
  for (let i = st.buttons.length - 1; i >= 0; i--) {
    const b = st.buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  }
  pressAction();
});
window.addEventListener('mouseup', () => { releaseAction(); });
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); ensureAudio(); pressAction(); }, { passive: false });
canvas.addEventListener('touchend', (e) => { e.preventDefault(); releaseAction(); }, { passive: false });

function pressAction() {
  if (st.shot) return;
  st.holding = true;
  if (st.overlay) return;
  if (st.phase === 'title') { startDay(); return; }
  if (st.phase === 'idle') beginCharge();
  else if (st.phase === 'bite') hookFish();
  else if (st.phase === 'waiting') {
    // Striking at a nibble spooks the fish half the time.
    if (rand() < 0.5) {
      st.phase = 'idle'; st.bobber = null; st.lineTo = null; st.cast = null;
      sfx.escape(); say('You struck at a nibble and spooked it. Patience.');
    } else say('Easy… that was only a nibble.', 1.4);
  }
}
function releaseAction() {
  const wasHolding = st.holding;
  st.holding = false;
  if (wasHolding && st.phase === 'charging') releaseCast();
}
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) e.preventDefault();
  ensureAudio();
  if (e.repeat) { st.keys[key] = true; return; }
  st.keys[key] = true;
  if (key === '1' || key === '2' || key === '3') setSpot(Number(key) - 1);
  else if (key === 'l') st.overlay = st.overlay === 'log' ? null : 'log';
  else if (key === 'b') st.overlay = st.overlay === 'shop' ? null : 'shop';
  else if (key === '?' || key === 'h') st.overlay = st.overlay === 'help' ? null : 'help';
  else if (key === 'escape') st.overlay = null;
  else if (key === 'm') toggleMute();
  else if (key === 'enter') {
    if (st.phase === 'title') startDay();
    else if (st.phase === 'caught') keepCatch();
    else if (st.phase === 'dayend' && !st.overlay) { st.day++; startDay(); }
  } else if (key === 'r' && st.phase === 'caught') releaseCatch();
  else if (key === ' ') pressAction();
});
window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  st.keys[key] = false;
  if (key === ' ') releaseAction();
});

// ---------- boot ----------
if (st.shot) setupShot(st.shot);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
