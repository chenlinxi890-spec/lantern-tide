// Lantern Tide — the painted lake: sky, hills, water with depth, the pier and
// its lanterns, reeds, fish shadows cruising under the surface, ripples.
// The interface lives in main.js; this file only paints the world.

import { drawFish } from './fish-art.js';
import { SPECIES } from './species.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 302;
export const PIER_X = 308;
export const ANGLER = { x: 238, y: 252 };

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScene(ctx, st) {
  const spot = st.spot;
  drawSky(ctx, spot, st.t);
  drawHills(ctx, spot, st.t);
  drawWater(ctx, spot, st);
  drawUnderwaterLife(ctx, st);
  drawPier(ctx, spot, st.t);
  drawAngler(ctx, st);
  drawLineAndBobber(ctx, st);
  drawParticles(ctx, st);
  if (st.vignette !== false) drawVignette(ctx);
}

function drawSky(ctx, spot, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, spot.sky[2]);
  g.addColorStop(0.55, spot.sky[1]);
  g.addColorStop(1, spot.sky[0]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);
  // Sun or moon with a halo.
  const sx = W * 0.74, sy = WATER_Y * spot.sunY + 30;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150);
  halo.addColorStop(0, 'rgba(255,240,200,0.75)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = spot.sun;
  ctx.beginPath(); ctx.arc(sx, sy, spot.id === 'moonpool' ? 30 : 38, 0, Math.PI * 2); ctx.fill();
  if (spot.id === 'moonpool') {
    ctx.fillStyle = 'rgba(160,170,200,0.5)';
    for (const [dx, dy, r] of [[-10, -6, 6], [8, 10, 8], [14, -12, 4]]) {
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W, y = (i * 97) % 220;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Drifting clouds.
  ctx.fillStyle = spot.id === 'moonpool' ? 'rgba(70,90,140,0.42)' : 'rgba(255,244,226,0.52)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 331 + t * (4 + i)) % (W + 260)) - 130;
    const cy = 44 + i * 34;
    cloud(ctx, cx, cy, 46 + i * 9);
  }
  // Distant birds at dawn and dusk.
  if (spot.id !== 'moonpool') {
    ctx.strokeStyle = 'rgba(40,50,70,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const bx = ((i * 420 + t * 26) % (W + 120)) - 60;
      const by = 70 + i * 26 + Math.sin(t * 2 + i * 2) * 5;
      const flap = Math.sin(t * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.5, r * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.7, y + r * 0.12, r * 0.9, r * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.75, y + r * 0.10, r * 1.0, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, spot, t) {
  hillBand(ctx, spot.hillFar, WATER_Y, 96, 0.004, 40);
  hillBand(ctx, spot.hill, WATER_Y, 58, 0.007, 130);
  // Pine silhouettes on the near hill.
  ctx.fillStyle = spot.hill;
  for (let i = 0; i < 26; i++) {
    const x = 330 + i * 38 + ((i * 53) % 17);
    const base = WATER_Y - 18 - Math.sin(x * 0.007 + 130) * 26;
    pine(ctx, x, base, 26 + ((i * 29) % 22));
  }
}

function hillBand(ctx, color, baseY, amp, freq, phase) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 2);
  for (let x = 0; x <= W; x += 16) {
    ctx.lineTo(x, baseY - 14 - (Math.sin(x * freq + phase) * 0.5 + 0.5) * amp);
  }
  ctx.lineTo(W, baseY + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x + h * 0.28, baseY - h * 0.35);
  ctx.lineTo(x + h * 0.13, baseY - h * 0.35);
  ctx.lineTo(x + h * 0.34, baseY);
  ctx.lineTo(x - h * 0.34, baseY);
  ctx.lineTo(x - h * 0.13, baseY - h * 0.35);
  ctx.lineTo(x - h * 0.28, baseY - h * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, spot, st) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, spot.water[0]);
  g.addColorStop(0.45, spot.water[1]);
  g.addColorStop(1, spot.water[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun glitter path.
  const sx = W * 0.74;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 9;
    const spread = 26 + i * 3.4;
    const x = sx + Math.sin(st.t * 1.6 + i * 2.3) * spread * 0.55;
    const w = 14 + ((i * 37) % 30);
    ctx.fillStyle = `rgba(255,236,180,${0.20 - i * 0.0035})`;
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }
  ctx.restore();
  // Moving surface wavelets.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 16 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const yy = y + Math.sin(x * 0.02 + st.t * 1.8 + row * 1.7) * 2.6;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Light rays slanting into the deep.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = 480 + i * 170 + Math.sin(st.t * 0.4 + i) * 18;
    const grad = ctx.createLinearGradient(x, WATER_Y, x + 90, H);
    grad.addColorStop(0, 'rgba(190,240,230,0.10)');
    grad.addColorStop(1, 'rgba(190,240,230,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 56, WATER_Y);
    ctx.lineTo(x + 170, H);
    ctx.lineTo(x + 60, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Ripples (cast rings, nibbles, splashes).
  for (const r of st.ripples) {
    const a = Math.max(0, 1 - r.age / r.life);
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.30, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.30 * a})`;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.19, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawUnderwaterLife(ctx, st) {
  // Weed beds and rocks along the bottom.
  for (let i = 0; i < 22; i++) {
    const x = 340 + i * 44 + ((i * 61) % 23);
    const sway = Math.sin(st.t * 1.3 + i * 1.9) * 7;
    ctx.strokeStyle = i % 3 ? 'rgba(46,140,110,0.55)' : 'rgba(70,170,130,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - 44, x + sway, H - 74 - ((i * 37) % 40));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(16,42,54,0.65)';
  for (let i = 0; i < 9; i++) {
    const x = 380 + i * 108 + ((i * 47) % 31);
    ctx.beginPath();
    ctx.ellipse(x, H - 6, 34 + ((i * 29) % 26), 15, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Cruising fish shadows — the readable hint of where to cast.
  for (const f of st.shadows) {
    const sp = SPECIES[f.species];
    drawFish(ctx, sp, f.x, f.y, f.len, f.dir, st.t, {
      silhouette: 'rgba(8,34,48,0.42)', phase: f.phase, wiggleSpeed: 4.2,
    });
  }
  // Bubbles.
  ctx.fillStyle = 'rgba(220,250,255,0.5)';
  for (const b of st.bubbles) {
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPier(ctx, spot, t) {
  // Posts down into the water.
  ctx.fillStyle = '#4a3428';
  for (const px of [36, 150, 268]) ctx.fillRect(px, WATER_Y - 6, 16, 150);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const px of [36, 150, 268]) ctx.fillRect(px + 11, WATER_Y - 6, 5, 150);
  // Deck planks.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7a5a40' : '#86664a';
    ctx.fillRect(i * 38 - 6, WATER_Y - 22, 36, 16);
  }
  ctx.fillStyle = '#5d4230';
  ctx.fillRect(0, WATER_Y - 8, PIER_X + 30, 6);
  // Reeds at the pier's edge and far bank.
  reedClump(ctx, 330, WATER_Y + 26, t, 7);
  reedClump(ctx, 1218, WATER_Y + 34, t + 2, 9);
  reedClump(ctx, 1120, WATER_Y + 18, t + 4, 5);
  // Lanterns on posts — the game's namesake, lit at dusk and night.
  lantern(ctx, 66, WATER_Y - 118, t, spot.id !== 'shallows');
  lantern(ctx, 292, WATER_Y - 96, t + 1.3, true);
  // Bucket and tackle box beside the angler.
  ctx.fillStyle = '#b84a2b';
  ctx.beginPath();
  ctx.moveTo(168, WATER_Y - 22); ctx.lineTo(196, WATER_Y - 22);
  ctx.lineTo(191, WATER_Y - 52); ctx.lineTo(173, WATER_Y - 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a3520';
  ctx.fillRect(170, WATER_Y - 56, 24, 6);
  ctx.fillStyle = '#2e6f8e';
  roundRect(ctx, 96, WATER_Y - 48, 52, 26, 4); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(116, WATER_Y - 40, 12, 6);
}

function reedClump(ctx, x, baseY, t, n) {
  for (let i = 0; i < n; i++) {
    const rx = x + (i - n / 2) * 9;
    const h = 62 + ((i * 41) % 44);
    const sway = Math.sin(t * 1.5 + i * 1.3) * 5;
    ctx.strokeStyle = i % 2 ? '#3f7d54' : '#54966a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(rx, baseY);
    ctx.quadraticCurveTo(rx + sway * 0.4, baseY - h * 0.6, rx + sway, baseY - h);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#6a4a2e';
      ctx.beginPath();
      ctx.ellipse(rx + sway, baseY - h - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function lantern(ctx, x, topY, t, lit) {
  ctx.fillStyle = '#3c2c20';
  ctx.fillRect(x - 3, topY + 26, 6, WATER_Y - 22 - topY - 26);
  ctx.fillRect(x - 14, topY, 28, 6);
  const flicker = lit ? 0.85 + 0.15 * Math.sin(t * 9 + x) * Math.sin(t * 5.3) : 0;
  if (lit) {
    const g = ctx.createRadialGradient(x, topY + 16, 2, x, topY + 16, 74);
    g.addColorStop(0, `rgba(255,205,120,${0.55 * flicker})`);
    g.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 78, topY - 62, 156, 156);
  }
  ctx.fillStyle = lit ? '#ffd98a' : '#c9c2b2';
  roundRect(ctx, x - 10, topY + 6, 20, 22, 5); ctx.fill();
  ctx.strokeStyle = '#3c2c20'; ctx.lineWidth = 2;
  roundRect(ctx, x - 10, topY + 6, 20, 22, 5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, topY + 6); ctx.lineTo(x, topY + 28); ctx.stroke();
}

function drawAngler(ctx, st) {
  const { x, y } = ANGLER;
  const lean = st.anglerLean || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  // Legs and boots on the deck.
  ctx.strokeStyle = '#33405e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-9, 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, 6); ctx.lineTo(13, 30); ctx.stroke();
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(-19, 28, 17, 7);
  ctx.fillRect(8, 28, 18, 7);
  // Coat.
  const coat = ctx.createLinearGradient(0, -52, 0, 12);
  coat.addColorStop(0, '#d86a4a'); coat.addColorStop(1, '#b84a2b');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-15, 10);
  ctx.quadraticCurveTo(-17, -34, -6, -50);
  ctx.lineTo(12, -50);
  ctx.quadraticCurveTo(19, -30, 16, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(-15, -6, 32, 5);
  // Scarf, head, hat.
  ctx.fillStyle = '#2e8a9e';
  ctx.fillRect(-8, -58, 22, 9);
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(3, -68, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b84a';
  ctx.beginPath(); ctx.ellipse(3, -78, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -79, 13, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.beginPath(); ctx.arc(10, -68, 2.2, 0, Math.PI * 2); ctx.fill();
  // Arms to the rod grip.
  const grip = st.rodGrip || { x: 34, y: -34 };
  ctx.strokeStyle = '#c65d4e'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(8, -44); ctx.quadraticCurveTo(22, -36, grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#b84a2b';
  ctx.beginPath(); ctx.moveTo(6, -40); ctx.quadraticCurveTo(16, -26, grip.x - 12, grip.y + 8); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Rod: a tapered curve from grip to tip, bending with tension.
  const tip = st.rodTip;
  const gripAbs = { x: x + (st.rodGrip?.x ?? 34), y: y + (st.rodGrip?.y ?? -34) };
  const bend = st.rodBend || 0;
  const midX = (gripAbs.x + tip.x) / 2 + bend * 26;
  const midY = (gripAbs.y + tip.y) / 2 + bend * 44;
  ctx.strokeStyle = '#5d4230';
  ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripAbs.x - 16, gripAbs.y + 10);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gripAbs.x, gripAbs.y);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#33405e';
  ctx.beginPath(); ctx.arc(gripAbs.x - 4, gripAbs.y + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d4ea';
  ctx.beginPath(); ctx.arc(gripAbs.x - 4, gripAbs.y + 12, 3.4, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndBobber(ctx, st) {
  if (!st.lineTo) return;
  const tip = st.rodTip;
  const end = st.lineTo;
  const sag = st.lineSag ?? 26;
  ctx.strokeStyle = st.tension > 0.75 ? 'rgba(255,240,220,0.95)' : 'rgba(240,248,255,0.8)';
  ctx.lineWidth = st.tension > 0.75 ? 2.2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (st.bobber) {
    const b = st.bobber;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.sin(st.t * 2.4) * 0.14);
    ctx.fillStyle = '#e84a4a';
    ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8ee';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.4)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#33405e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -17); ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(0, -18, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawParticles(ctx, st) {
  for (const p of st.particles) {
    const a = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color.replace('A', String(a.toFixed(3)));
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawVignette(ctx) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, 'rgba(6,16,28,0)');
  g.addColorStop(1, 'rgba(6,16,28,0.34)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}
