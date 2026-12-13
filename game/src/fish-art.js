// Lantern Tide — fish portraiture. Each species is drawn from its shape family,
// palette and pattern, so a Sunfin Dace never looks like a Pearl Sturgeon.
// drawFish(ctx, species, x, y, length, facing, t, opts) — facing 1 = head right.

const SHAPES = {
  slim:  { h: 0.30, nose: 0.52, tail: 0.34, finY: 0.16 },
  deep:  { h: 0.46, nose: 0.46, tail: 0.30, finY: 0.24 },
  round: { h: 0.42, nose: 0.44, tail: 0.28, finY: 0.20 },
  broad: { h: 0.38, nose: 0.50, tail: 0.30, finY: 0.18 },
  eel:   { h: 0.20, nose: 0.54, tail: 0.20, finY: 0.08 },
};

export function drawFish(ctx, sp, x, y, len, facing, t, opts = {}) {
  const s = SHAPES[sp.shape] || SHAPES.slim;
  const h = len * s.h;
  const wiggle = Math.sin(t * (opts.wiggleSpeed || 6) + (opts.phase || 0)) * (opts.wiggle ?? 0.06);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  ctx.rotate(wiggle * 0.6);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.silhouette) {
    ctx.fillStyle = opts.silhouette;
    bodyPath(ctx, len, h, s, wiggle);
    ctx.fill();
    tailPath(ctx, len, h, s, wiggle);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Tail fin (behind body), forked, wagging with the swim cycle.
  ctx.fillStyle = sp.fin;
  tailPath(ctx, len, h, s, wiggle);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.08, -h * (0.42 + s.finY * 2.2), len * 0.24, -h * 0.36);
  ctx.quadraticCurveTo(len * 0.10, -h * 0.30, -len * 0.05, -h * 0.42);
  ctx.fill();

  // Body with a belly gradient.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.55, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  bodyPath(ctx, len, h, s, wiggle);
  ctx.fill();

  // Pattern, clipped to the body.
  ctx.save();
  bodyPath(ctx, len, h, s, wiggle);
  ctx.clip();
  drawPattern(ctx, sp, len, h, t);
  ctx.restore();

  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.16, h * 0.16, len * 0.10, h * 0.20, 0.7 + wiggle, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.30, 0, h * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.12, len * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.beginPath(); ctx.arc(len * 0.395, -h * 0.12, len * 0.026, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.beginPath();
  ctx.arc(len * (s.nose - 0.015), h * 0.06, len * 0.035, 0.4, 2.2);
  ctx.stroke();
  if (sp.shape === 'broad' && sp.pattern === 'plain') drawWhiskers(ctx, len, h, t);
  ctx.restore();
}

function bodyPath(ctx, len, h, s, wiggle) {
  const noseX = len * s.nose;
  const tailX = -len * (1 - s.nose) + wiggle * len * 0.3;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(len * 0.30, -h * 0.62, -len * 0.10, -h * 0.55, tailX, -h * 0.10);
  ctx.lineTo(tailX, h * 0.10);
  ctx.bezierCurveTo(-len * 0.10, h * 0.55, len * 0.30, h * 0.62, noseX, 0);
  ctx.closePath();
}

function tailPath(ctx, len, h, s, wiggle) {
  const tailX = -len * (1 - s.nose) + wiggle * len * 0.3;
  const spread = h * (0.34 + s.tail);
  ctx.beginPath();
  ctx.moveTo(tailX + len * 0.02, 0);
  ctx.quadraticCurveTo(tailX - len * s.tail * 0.7, -spread, tailX - len * s.tail, -spread * 1.05);
  ctx.quadraticCurveTo(tailX - len * s.tail * 0.55, 0, tailX - len * s.tail, spread * 1.05);
  ctx.quadraticCurveTo(tailX - len * s.tail * 0.7, spread, tailX + len * 0.02, 0);
  ctx.closePath();
}

function drawPattern(ctx, sp, len, h, t) {
  ctx.save();
  if (sp.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(-len * 0.5, -h * 0.10, len, h * 0.16);
    ctx.fillStyle = sp.fin;
    ctx.fillRect(-len * 0.5, h * 0.08, len, h * 0.07);
  } else if (sp.pattern === 'bars') {
    ctx.fillStyle = 'rgba(90,40,20,0.45)';
    for (let i = 0; i < 5; i++) {
      const bx = len * (0.28 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(bx, 0, len * 0.035, h * 0.55, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = Math.max(1, len * 0.01);
    for (let row = -2; row <= 2; row++) {
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(len * (0.34 - i * 0.11) + (row % 2) * len * 0.05, row * h * 0.2, len * 0.055, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'spots' || sp.pattern === 'stars' || sp.pattern === 'pearls') {
    const n = sp.pattern === 'pearls' ? 9 : 16;
    for (let i = 0; i < n; i++) {
      const px = len * (0.36 - ((i * 37) % 80) / 100);
      const py = h * (((i * 53) % 70) / 100 - 0.35);
      if (sp.pattern === 'stars') drawStar(ctx, px, py, len * 0.028, 'rgba(255,240,180,0.95)');
      else {
        ctx.fillStyle = sp.pattern === 'pearls' ? 'rgba(255,255,255,0.95)' : 'rgba(60,20,25,0.55)';
        ctx.beginPath(); ctx.arc(px, py, len * (sp.pattern === 'pearls' ? 0.03 : 0.024), 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (sp.pattern === 'moons') {
    ctx.fillStyle = 'rgba(232,120,140,0.75)';
    for (let i = 0; i < 4; i++) {
      const px = len * (0.26 - i * 0.19);
      const py = h * (i % 2 ? 0.14 : -0.16);
      ctx.beginPath(); ctx.arc(px, py, len * 0.075, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.arc(px + len * 0.035, py - h * 0.05, len * 0.06, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(232,120,140,0.75)';
    }
  } else if (sp.pattern === 'glow') {
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.2);
    for (let i = 0; i < 6; i++) {
      const px = len * (0.34 - i * 0.14);
      const g = ctx.createRadialGradient(px, h * 0.05, 0, px, h * 0.05, len * 0.09);
      g.addColorStop(0, `rgba(190,255,220,${0.95 * pulse})`);
      g.addColorStop(1, 'rgba(190,255,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, h * 0.05, len * 0.09, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawWhiskers(ctx, len, h, t) {
  ctx.strokeStyle = 'rgba(220,230,245,0.85)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(len * 0.48, h * 0.10 * side);
    ctx.quadraticCurveTo(len * 0.62, h * 0.30 * side + Math.sin(t * 4) * 2, len * 0.70, h * 0.16 * side);
    ctx.stroke();
  }
}
