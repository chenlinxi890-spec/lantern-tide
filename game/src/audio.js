// Lantern Tide — all sound is synthesized with WebAudio: water, casts, bites,
// the reel's click and a small plucked-string catch jingle. No audio files.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWaterBed();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function startWaterBed() {
  // Filtered noise, slowly breathing — the lake under everything.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 2.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.06;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, freq, vol, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

export const sfx = {
  castCharge() { tone(220, 0.25, 'sine', 0.05, 440); },
  castRelease(power) { noiseBurst(0.35, 900 + power * 900, 0.16); tone(500 + power * 500, 0.3, 'sine', 0.05, 900 + power * 700); },
  plip() { tone(720, 0.14, 'sine', 0.16, 260); noiseBurst(0.12, 1400, 0.10); },
  nibble() { tone(980, 0.07, 'triangle', 0.10, 700); },
  bite() { tone(1250, 0.16, 'square', 0.10, 1700); noiseBurst(0.22, 1100, 0.22); },
  hook() { tone(660, 0.12, 'triangle', 0.18, 990); },
  reelClick() { noiseBurst(0.03, 2600, 0.05); },
  splash(big = 1) { noiseBurst(0.4, 700, 0.20 * big); noiseBurst(0.25, 1600, 0.12 * big, 0.05); },
  snap() { noiseBurst(0.08, 3200, 0.25); tone(180, 0.3, 'sawtooth', 0.08, 70); },
  escape() { tone(520, 0.35, 'sine', 0.12, 240); },
  coin() { tone(1320, 0.12, 'triangle', 0.14); tone(1760, 0.2, 'triangle', 0.12, null, 0.07); },
  buy() { tone(880, 0.1, 'triangle', 0.14); tone(1174, 0.16, 'triangle', 0.14, null, 0.08); },
  deny() { tone(220, 0.18, 'square', 0.07, 180); },
  catchJingle(rarity) {
    const base = rarity === 'prize' ? 659 : rarity === 'rare' ? 587 : 523;
    [0, 4, 7, 12].forEach((semi, i) => {
      tone(base * Math.pow(2, semi / 12), 0.42, 'triangle', 0.16, null, i * 0.11);
    });
    if (rarity === 'prize' || rarity === 'rare') {
      [16, 19, 24].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.5, 'sine', 0.10, null, 0.44 + i * 0.12));
    }
  },
};
