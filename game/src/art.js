// Kartu Takdir — all artwork is drawn here on the canvas: the moonlit
// temple tower, Rara the card dancer, every guardian's figure, and the
// little scene inside each card's art window. No image files anywhere.

import { H, PAL, W } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// Deterministic star field: same sky every frame, no stored array.
function starAt(i) {
  let h = (i * 2654435761) >>> 0;
  h ^= h >> 13;
  const x = (h % 1280);
  const y = ((h >> 8) % 380);
  const r = 0.6 + ((h >> 16) % 10) / 7;
  return [x, y, r];
}

// A stepped candi silhouette: stacked stone tiers narrowing to a spire.
function candiSilhouette(ctx, cx, baseY, width, height, color) {
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const w = width * (1 - t * 0.72);
    const tierH = height / tiers;
    const y = baseY - (i + 1) * tierH;
    ctx.fillStyle = color;
    ctx.fillRect(cx - w / 2, y, w, tierH + 1);
    ctx.fillRect(cx - w / 2 - 4, y + tierH - 5, w + 8, 5);
  }
  poly(ctx, [
    [cx - width * 0.07, baseY - height],
    [cx + width * 0.07, baseY - height],
    [cx, baseY - height - height * 0.16],
  ], color);
}

// The tower chamber every screen shares: night sky, moon, far candis,
// arched stone wall, tiled floor and two flickering torches.
export function drawBackdrop(ctx, animT, mood = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PAL.skyTop);
  sky.addColorStop(0.55, PAL.skyMid);
  sky.addColorStop(1, PAL.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 130; i++) {
    const [x, y, r] = starAt(i);
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(animT * 0.7 + i * 1.7));
    ctx.globalAlpha = tw * 0.8;
    circle(ctx, x, y, r, '#e8defc');
  }
  ctx.globalAlpha = 1;

  // Moon with a soft halo, upper right.
  const halo = ctx.createRadialGradient(1085, 105, 10, 1085, 105, 150);
  halo.addColorStop(0, 'rgba(247,231,189,0.5)');
  halo.addColorStop(1, 'rgba(247,231,189,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(920, 0, 340, 270);
  circle(ctx, 1085, 105, 44, PAL.moon);
  circle(ctx, 1070, 92, 8, 'rgba(210,190,150,0.55)');
  circle(ctx, 1102, 122, 6, 'rgba(210,190,150,0.45)');
  circle(ctx, 1096, 84, 5, 'rgba(210,190,150,0.4)');

  // Far temple skyline and drifting mist.
  candiSilhouette(ctx, 150, 470, 300, 330, 'rgba(24,16,48,0.85)');
  candiSilhouette(ctx, 1150, 480, 260, 290, 'rgba(24,16,48,0.8)');
  candiSilhouette(ctx, 640, 460, 420, 250, 'rgba(32,22,62,0.55)');
  ctx.fillStyle = 'rgba(200,180,240,0.07)';
  for (let i = 0; i < 3; i++) {
    const y = 400 + i * 46 + Math.sin(animT * 0.24 + i * 2.1) * 7;
    ctx.beginPath();
    ctx.ellipse(640 + Math.sin(animT * 0.11 + i) * 60, y, 760, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone floor with perspective seams and a worn gold inlay circle.
  const floor = ctx.createLinearGradient(0, 500, 0, H);
  floor.addColorStop(0, '#463a6e');
  floor.addColorStop(1, '#241b40');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 500, W, H - 500);
  ctx.strokeStyle = 'rgba(20,14,40,0.55)';
  ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 90, 500);
    ctx.lineTo(640 + i * 190, H);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const y = 528 + i * 52;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(242,193,78,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, 612, 430, 62, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(242,193,78,0.18)';
  ctx.beginPath();
  ctx.ellipse(640, 612, 360, 48, 0, 0, Math.PI * 2);
  ctx.stroke();

  drawTorch(ctx, 66, 470, animT);
  drawTorch(ctx, W - 66, 470, animT + 1.3);

  if (mood > 0) {
    ctx.fillStyle = `rgba(120,10,30,${mood * 0.16})`;
    ctx.fillRect(0, 0, W, H);
  }
  // Vignette to seat the scene.
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,2,16,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

function drawTorch(ctx, x, baseY, animT) {
  ctx.fillStyle = '#2c2145';
  ctx.fillRect(x - 7, baseY - 96, 14, 110);
  ctx.fillStyle = '#574b7d';
  ctx.fillRect(x - 16, baseY - 108, 32, 14);
  const flick = Math.sin(animT * 11 + x) * 3 + Math.sin(animT * 23 + x * 2) * 2;
  const glow = ctx.createRadialGradient(x, baseY - 128, 4, x, baseY - 128, 95);
  glow.addColorStop(0, 'rgba(255,170,80,0.55)');
  glow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 95, baseY - 223, 190, 190);
  poly(ctx, [
    [x - 13, baseY - 104], [x + 13, baseY - 104],
    [x + flick, baseY - 152 - Math.abs(flick) * 2],
  ], '#ff8a3d');
  poly(ctx, [
    [x - 7, baseY - 104], [x + 7, baseY - 104],
    [x + flick * 0.6, baseY - 134],
  ], '#ffd98a');
}

// Soft ellipse shadow under a figure.
export function drawShadow(ctx, x, groundY, rx) {
  ellipse(ctx, x, groundY + 6, rx, rx * 0.18, 'rgba(8,4,24,0.45)');
}

// Rara, the card dancer: batik-red dress with gold trim, hair bun with a
// gold pin, a fan of glowing cards in her raised hand, scarf trailing.
export function drawHero(ctx, x, groundY, h, animT, flash = 0) {
  const bob = Math.sin(animT * 2.1) * h * 0.012;
  const top = groundY - h + bob;
  drawShadow(ctx, x, groundY, h * 0.34);
  const u = h / 100; // one design unit

  // Trailing scarf.
  ctx.strokeStyle = 'rgba(46,196,182,0.85)';
  ctx.lineWidth = 5 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6 * u, top + 34 * u);
  ctx.quadraticCurveTo(
    x - 34 * u, top + 44 * u + Math.sin(animT * 3) * 3 * u,
    x - 44 * u, top + 66 * u + Math.sin(animT * 2.4 + 1) * 4 * u);
  ctx.stroke();

  // Dress: layered batik skirt.
  const dress = ctx.createLinearGradient(x, top + 30 * u, x, groundY);
  dress.addColorStop(0, '#d94f63');
  dress.addColorStop(1, '#7e2233');
  poly(ctx, [
    [x - 9 * u, top + 32 * u], [x + 10 * u, top + 32 * u],
    [x + 24 * u, groundY], [x - 22 * u, groundY],
  ], dress);
  poly(ctx, [
    [x - 22 * u, groundY], [x + 24 * u, groundY],
    [x + 19 * u, groundY - 10 * u], [x - 17 * u, groundY - 10 * u],
  ], '#f2c14e');
  // Batik diamonds down the skirt.
  ctx.fillStyle = 'rgba(255,217,138,0.8)';
  for (let i = 0; i < 3; i++) {
    const cy = top + (52 + i * 15) * u;
    const s = 3.4 * u;
    poly(ctx, [[x, cy - s], [x + s, cy], [x, cy + s], [x - s, cy]], 'rgba(255,217,138,0.8)');
  }
  // Sash and torso.
  poly(ctx, [
    [x - 10 * u, top + 20 * u], [x + 11 * u, top + 20 * u],
    [x + 9 * u, top + 36 * u], [x - 9 * u, top + 36 * u],
  ], '#8e2f3c');
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x - 10 * u, top + 33 * u, 20 * u, 3.4 * u);

  // Arms: left lowered, right raised holding the card fan.
  ctx.strokeStyle = '#e8b08a';
  ctx.lineWidth = 6 * u;
  ctx.beginPath();
  ctx.moveTo(x - 8 * u, top + 24 * u);
  ctx.quadraticCurveTo(x - 20 * u, top + 38 * u, x - 16 * u, top + 52 * u);
  ctx.stroke();
  const handX = x + 24 * u;
  const handY = top + 12 * u + Math.sin(animT * 2.1 + 0.6) * 1.6 * u;
  ctx.beginPath();
  ctx.moveTo(x + 9 * u, top + 24 * u);
  ctx.quadraticCurveTo(x + 20 * u, top + 20 * u, handX, handY);
  ctx.stroke();
  // The fan of three glowing cards.
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(i * 0.42 + 0.25);
    const cg = ctx.createLinearGradient(0, -20 * u, 0, 0);
    cg.addColorStop(0, '#ffe9b0');
    cg.addColorStop(1, '#f2c14e');
    rr(ctx, -5 * u, -21 * u, 10 * u, 15 * u, 2 * u);
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = '#8a5a12';
    ctx.lineWidth = 1.1 * u;
    ctx.stroke();
    circle(ctx, 0, -13.5 * u, 2.2 * u, '#c73e4e');
    ctx.restore();
  }

  // Head, hair bun, gold pin and earring.
  circle(ctx, x + 1 * u, top + 11 * u, 9.5 * u, '#f0bd93');
  ctx.beginPath();
  ctx.arc(x + 1 * u, top + 9 * u, 9.8 * u, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fillStyle = '#241318';
  ctx.fill();
  circle(ctx, x - 6 * u, top + 1 * u, 5 * u, '#241318');
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 1.6 * u;
  ctx.beginPath();
  ctx.moveTo(x - 11 * u, top - 3 * u);
  ctx.lineTo(x - 1 * u, top + 4 * u);
  ctx.stroke();
  circle(ctx, x - 11 * u, top - 3 * u, 2 * u, '#ff5d7a');
  circle(ctx, x + 8 * u, top + 15 * u, 1.7 * u, '#f2c14e');
  // Eyes looking toward the guardians.
  circle(ctx, x + 6.5 * u, top + 11 * u, 1.25 * u, '#241318');
  ctx.strokeStyle = '#a34a3a';
  ctx.lineWidth = 1.2 * u;
  ctx.beginPath();
  ctx.arc(x + 6 * u, top + 15.5 * u, 2.6 * u, 0.2, Math.PI * 0.75);
  ctx.stroke();

  if (flash > 0) {
    ctx.globalAlpha = flash * 0.55;
    ellipse(ctx, x, top + 50 * u, 26 * u, 52 * u, '#ffffff');
    ctx.globalAlpha = 1;
  }
}

// ---- guardian figures -------------------------------------------------
// Each is drawn facing left, toward Rara, standing on groundY with
// height h. Flat shapes, gold trim and glowing eyes keep them readable
// at screenshot size; flash whites them out for a hit frame.

function eyes(ctx, x, y, gap, r, color = '#ffd23e') {
  circle(ctx, x - gap, y, r, color);
  circle(ctx, x + gap, y, r, color);
}

function stoneBody(ctx, x, top, u, w, tone, trim) {
  const g = ctx.createLinearGradient(x - w * u, top, x + w * u, top + 100 * u);
  g.addColorStop(0, tone);
  g.addColorStop(1, '#2c2447');
  poly(ctx, [
    [x - w * u, top + 100 * u], [x - (w - 6) * u, top + 34 * u],
    [x + (w - 6) * u, top + 34 * u], [x + w * u, top + 100 * u],
  ], g);
  ctx.fillStyle = trim;
  ctx.fillRect(x - (w - 2) * u, top + 58 * u, (w - 2) * 2 * u, 3.4 * u);
  // Carved chest spiral.
  ctx.strokeStyle = 'rgba(242,193,78,0.65)';
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.arc(x, top + 47 * u, 7 * u, 0.4, Math.PI * 1.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, top + 47 * u, 3.6 * u, Math.PI * 1.7, Math.PI * 3.4);
  ctx.stroke();
}

function drawStoneGuardian(ctx, x, groundY, h, animT) {
  const u = h / 100;
  const top = groundY - h;
  // Arms like pillars, fists at the floor.
  ctx.fillStyle = '#453a6b';
  rr(ctx, x - 34 * u, top + 36 * u, 13 * u, 58 * u, 6 * u); ctx.fill();
  rr(ctx, x + 21 * u, top + 36 * u, 13 * u, 58 * u, 6 * u); ctx.fill();
  circle(ctx, x - 27 * u, groundY - 6 * u, 9 * u, '#574b7d');
  circle(ctx, x + 27 * u, groundY - 6 * u, 9 * u, '#574b7d');
  stoneBody(ctx, x, top, u, 24, '#574b7d', '#f2c14e');
  // Blocky head with a tiered crown and moss.
  rr(ctx, x - 15 * u, top + 6 * u, 30 * u, 30 * u, 5 * u);
  ctx.fillStyle = '#65578f';
  ctx.fill();
  ctx.fillStyle = '#453a6b';
  ctx.fillRect(x - 17 * u, top + 2 * u, 34 * u, 6 * u);
  ctx.fillRect(x - 11 * u, top - 4 * u, 22 * u, 6 * u);
  circle(ctx, x, top - 8 * u, 3.4 * u, '#f2c14e');
  eyes(ctx, x - 2 * u, top + 19 * u, 6.5 * u, 2.6 * u);
  ctx.fillStyle = '#2c2447';
  ctx.fillRect(x - 8 * u, top + 28 * u, 16 * u, 3 * u);
  // Fangs.
  poly(ctx, [[x - 7 * u, top + 28 * u], [x - 3.6 * u, top + 28 * u], [x - 5.4 * u, top + 34 * u]], '#f3e5c3');
  poly(ctx, [[x + 3.6 * u, top + 28 * u], [x + 7 * u, top + 28 * u], [x + 5.4 * u, top + 34 * u]], '#f3e5c3');
  ellipse(ctx, x + 12 * u, top + 10 * u, 7 * u, 3.4 * u, 'rgba(87,204,122,0.5)');
}

function drawBat(ctx, x, groundY, h, animT, queen = false) {
  const u = h / 100;
  const hover = Math.sin(animT * 3.4 + x) * 5 * u;
  const cy = groundY - h * 0.62 + hover;
  const flap = Math.sin(animT * 9 + x) * 0.5;
  // Wings.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(x, cy);
    ctx.scale(side, 1);
    ctx.rotate(-flap * 0.55);
    poly(ctx, [
      [4 * u, 0], [38 * u, -20 * u], [34 * u, -2 * u], [40 * u, 4 * u],
      [28 * u, 8 * u], [30 * u, 16 * u], [12 * u, 12 * u], [4 * u, 10 * u],
    ], queen ? '#5b2a6e' : '#3d2c5e');
    ctx.restore();
  }
  // Body, ears, face.
  ellipse(ctx, x, cy + 6 * u, 13 * u, 17 * u, queen ? '#6e357f' : '#4a3870');
  poly(ctx, [[x - 11 * u, cy - 12 * u], [x - 4 * u, cy - 26 * u], [x - 1 * u, cy - 11 * u]], '#4a3870');
  poly(ctx, [[x + 11 * u, cy - 12 * u], [x + 4 * u, cy - 26 * u], [x + 1 * u, cy - 11 * u]], '#4a3870');
  circle(ctx, x, cy - 6 * u, 11 * u, queen ? '#7d4291' : '#574b7d');
  eyes(ctx, x - 1 * u, cy - 8 * u, 4.6 * u, 2.1 * u, '#ff5d7a');
  poly(ctx, [[x - 5 * u, cy + 1 * u], [x - 2 * u, cy + 1 * u], [x - 3.6 * u, cy + 7 * u]], '#fff');
  poly(ctx, [[x + 2 * u, cy + 1 * u], [x + 5 * u, cy + 1 * u], [x + 3.6 * u, cy + 7 * u]], '#fff');
  if (queen) {
    // A crooked gold crown.
    poly(ctx, [
      [x - 9 * u, cy - 16 * u], [x - 9 * u, cy - 26 * u], [x - 4 * u, cy - 19 * u],
      [x, cy - 29 * u], [x + 4 * u, cy - 19 * u], [x + 9 * u, cy - 26 * u],
      [x + 9 * u, cy - 16 * u],
    ], '#f2c14e');
    circle(ctx, x, cy - 19 * u, 2.4 * u, '#ff3860');
  }
}

function drawSnake(ctx, x, groundY, h, animT) {
  const u = h / 100;
  const sway = Math.sin(animT * 2.2 + x) * 4 * u;
  // Coiled body.
  ellipse(ctx, x, groundY - 8 * u, 30 * u, 11 * u, '#2e7d5b');
  ellipse(ctx, x - 2 * u, groundY - 20 * u, 23 * u, 10 * u, '#35916a');
  ellipse(ctx, x - 3 * u, groundY - 31 * u, 16 * u, 8.5 * u, '#2e7d5b');
  // Scale bands.
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 2.4 * u;
  for (const [rx, ry, yy] of [[30, 11, 8], [23, 10, 20], [16, 8.5, 31]]) {
    ctx.beginPath();
    ctx.ellipse(x - 2 * u, groundY - yy * u, rx * u, ry * u, 0, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  // Raised neck and hood.
  ctx.strokeStyle = '#35916a';
  ctx.lineWidth = 13 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4 * u, groundY - 34 * u);
  ctx.quadraticCurveTo(x - 14 * u, groundY - 58 * u, x - 12 * u + sway, groundY - 78 * u);
  ctx.stroke();
  ellipse(ctx, x - 10 * u + sway, groundY - 72 * u, 15 * u, 19 * u, '#2e7d5b');
  ellipse(ctx, x - 10 * u + sway, groundY - 72 * u, 10 * u, 14 * u, '#c9e7a8');
  circle(ctx, x - 13 * u + sway, groundY - 84 * u, 8.5 * u, '#35916a');
  eyes(ctx, x - 14 * u + sway, groundY - 86 * u, 3.6 * u, 1.9 * u, '#ffd23e');
  // Forked tongue.
  ctx.strokeStyle = '#ff5d7a';
  ctx.lineWidth = 1.8 * u;
  const tx = x - 21 * u + sway;
  const ty = groundY - 80 * u;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - 9 * u, ty + 2 * u);
  ctx.moveTo(tx - 9 * u, ty + 2 * u);
  ctx.lineTo(tx - 13 * u, ty - 2 * u);
  ctx.moveTo(tx - 9 * u, ty + 2 * u);
  ctx.lineTo(tx - 13 * u, ty + 6 * u);
  ctx.stroke();
}

function drawMonkey(ctx, x, groundY, h, animT) {
  const u = h / 100;
  const top = groundY - h;
  const bounce = Math.abs(Math.sin(animT * 4 + x)) * 3 * u;
  // Tail curling up.
  ctx.strokeStyle = '#8a5a3b';
  ctx.lineWidth = 4.6 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 14 * u, groundY - 26 * u);
  ctx.quadraticCurveTo(x + 34 * u, groundY - 40 * u, x + 30 * u, groundY - 66 * u);
  ctx.stroke();
  // Legs and belly.
  ellipse(ctx, x - 9 * u, groundY - 8 * u, 8 * u, 10 * u, '#7a4c30');
  ellipse(ctx, x + 10 * u, groundY - 8 * u, 8 * u, 10 * u, '#7a4c30');
  ellipse(ctx, x, top + 58 * u - bounce, 17 * u, 24 * u, '#96683f');
  ellipse(ctx, x - 2 * u, top + 62 * u - bounce, 11 * u, 16 * u, '#e8c39a');
  // Arms, one clutching a stolen coin pouch.
  ctx.strokeStyle = '#96683f';
  ctx.lineWidth = 6.4 * u;
  ctx.beginPath();
  ctx.moveTo(x - 13 * u, top + 46 * u - bounce);
  ctx.quadraticCurveTo(x - 26 * u, top + 58 * u, x - 22 * u, top + 74 * u - bounce);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 13 * u, top + 46 * u - bounce);
  ctx.quadraticCurveTo(x + 24 * u, top + 40 * u, x + 20 * u, top + 30 * u - bounce);
  ctx.stroke();
  ellipse(ctx, x + 20 * u, top + 34 * u - bounce, 7 * u, 8.5 * u, '#c73e4e');
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x + 16 * u, top + 26 * u - bounce, 8 * u, 3.4 * u);
  // Head with big ears and a grin.
  circle(ctx, x - 15 * u, top + 24 * u - bounce, 6.4 * u, '#96683f');
  circle(ctx, x + 15 * u, top + 24 * u - bounce, 6.4 * u, '#96683f');
  circle(ctx, x - 15 * u, top + 24 * u - bounce, 3.4 * u, '#e8c39a');
  circle(ctx, x + 15 * u, top + 24 * u - bounce, 3.4 * u, '#e8c39a');
  circle(ctx, x, top + 24 * u - bounce, 14 * u, '#a9764a');
  ellipse(ctx, x - 2 * u, top + 29 * u - bounce, 9.5 * u, 7.5 * u, '#f0d3ab');
  eyes(ctx, x - 3 * u, top + 21 * u - bounce, 5 * u, 2.2 * u, '#241318');
  ctx.strokeStyle = '#6b3d22';
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.arc(x - 3 * u, top + 29 * u - bounce, 5.4 * u, 0.15, Math.PI * 0.85);
  ctx.stroke();
}

function drawOgre(ctx, x, groundY, h, animT) {
  const u = h / 100;
  const top = groundY - h;
  // Stumpy legs, huge belly.
  ellipse(ctx, x - 13 * u, groundY - 9 * u, 10 * u, 12 * u, '#4a6b3a');
  ellipse(ctx, x + 14 * u, groundY - 9 * u, 10 * u, 12 * u, '#4a6b3a');
  const belly = ctx.createLinearGradient(x, top + 30 * u, x, groundY);
  belly.addColorStop(0, '#6da354');
  belly.addColorStop(1, '#3f6132');
  ellipse(ctx, x, top + 62 * u, 27 * u, 34 * u, belly);
  ellipse(ctx, x - 3 * u, top + 68 * u, 18 * u, 24 * u, '#8fbf74');
  // Sarong band.
  ctx.fillStyle = '#8e2f3c';
  ctx.fillRect(x - 24 * u, top + 80 * u, 48 * u, 9 * u);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x - 24 * u, top + 80 * u, 48 * u, 2.4 * u);
  // Arms; right one hoists a spiked club.
  ctx.strokeStyle = '#5d8a47';
  ctx.lineWidth = 10 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 22 * u, top + 44 * u);
  ctx.quadraticCurveTo(x - 34 * u, top + 62 * u, x - 30 * u, top + 80 * u);
  ctx.stroke();
  const raise = Math.sin(animT * 1.6 + x) * 4 * u;
  ctx.beginPath();
  ctx.moveTo(x + 22 * u, top + 44 * u);
  ctx.quadraticCurveTo(x + 34 * u, top + 30 * u, x + 32 * u, top + 16 * u + raise);
  ctx.stroke();
  ctx.save();
  ctx.translate(x + 32 * u, top + 16 * u + raise);
  ctx.rotate(0.5);
  ctx.fillStyle = '#7a4c30';
  rr(ctx, -3.4 * u, -34 * u, 6.8 * u, 38 * u, 3 * u);
  ctx.fill();
  ellipse(ctx, 0, -38 * u, 9 * u, 13 * u, '#96683f');
  ctx.fillStyle = '#cfd6e4';
  for (const [sx, sy] of [[-7, -44], [7, -44], [-8, -34], [8, -34], [0, -50]]) {
    circle(ctx, sx * u, sy * u, 2 * u, '#cfd6e4');
  }
  ctx.restore();
  // Head: underbite, tusks, one gold earring.
  circle(ctx, x - 2 * u, top + 24 * u, 17 * u, '#6da354');
  ellipse(ctx, x - 4 * u, top + 33 * u, 13 * u, 8 * u, '#5d8a47');
  poly(ctx, [[x - 13 * u, top + 34 * u], [x - 8.6 * u, top + 34 * u], [x - 11 * u, top + 24 * u]], '#f3e5c3');
  poly(ctx, [[x + 3 * u, top + 34 * u], [x + 7.4 * u, top + 34 * u], [x + 5.2 * u, top + 24 * u]], '#f3e5c3');
  eyes(ctx, x - 4 * u, top + 20 * u, 6.4 * u, 2.5 * u, '#ffd23e');
  ctx.strokeStyle = '#33502a';
  ctx.lineWidth = 3.4 * u;
  ctx.beginPath();
  ctx.moveTo(x - 13 * u, top + 14 * u);
  ctx.lineTo(x - 4 * u, top + 17 * u);
  ctx.moveTo(x + 6 * u, top + 14 * u);
  ctx.lineTo(x - 1 * u, top + 17 * u);
  ctx.stroke();
  circle(ctx, x + 14 * u, top + 30 * u, 3 * u, '#f2c14e');
  // Topknot.
  circle(ctx, x - 2 * u, top + 6 * u, 5.4 * u, '#241318');
}

function drawShaman(ctx, x, groundY, h, animT, priest = false) {
  const u = h / 100;
  const top = groundY - h;
  const sway = Math.sin(animT * 1.8 + x) * 2 * u;
  // Robe.
  const robe = ctx.createLinearGradient(x, top + 24 * u, x, groundY);
  robe.addColorStop(0, priest ? '#3a2a5e' : '#2e4a5e');
  robe.addColorStop(1, priest ? '#1c1233' : '#16283a');
  poly(ctx, [
    [x - 12 * u + sway, top + 28 * u], [x + 12 * u + sway, top + 28 * u],
    [x + 22 * u, groundY], [x - 22 * u, groundY],
  ], robe);
  ctx.strokeStyle = priest ? '#ff3860' : '#2ec4b6';
  ctx.lineWidth = 2.2 * u;
  ctx.beginPath();
  ctx.moveTo(x + sway, top + 30 * u);
  ctx.lineTo(x, groundY - 4 * u);
  ctx.stroke();
  // Staff with a glowing orb.
  ctx.strokeStyle = '#7a4c30';
  ctx.lineWidth = 3.6 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 20 * u, groundY);
  ctx.lineTo(x - 24 * u + sway, top + 14 * u);
  ctx.stroke();
  const orbGlow = 0.6 + 0.4 * Math.sin(animT * 4 + x);
  ctx.globalAlpha = orbGlow * 0.5;
  circle(ctx, x - 24 * u + sway, top + 10 * u, 10 * u, priest ? '#ff3860' : '#2ec4b6');
  ctx.globalAlpha = 1;
  circle(ctx, x - 24 * u + sway, top + 10 * u, 5.4 * u, priest ? '#ff7a9c' : '#8ff0e4');
  // Hooded head, shadow face, glowing eyes.
  poly(ctx, [
    [x - 13 * u + sway, top + 30 * u], [x + sway, top - 2 * u],
    [x + 13 * u + sway, top + 30 * u],
  ], priest ? '#2c1e4a' : '#223c4e');
  ellipse(ctx, x + sway, top + 20 * u, 8.4 * u, 10 * u, '#120a24');
  eyes(ctx, x - 1 * u + sway, top + 19 * u, 3.8 * u, 1.9 * u, priest ? '#ff5d7a' : '#8ff0e4');
  if (priest) {
    // Horned circlet.
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2.4 * u;
    ctx.beginPath();
    ctx.arc(x + sway, top + 12 * u, 10 * u, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    poly(ctx, [[x - 11 * u + sway, top + 10 * u], [x - 16 * u + sway, top - 4 * u], [x - 6 * u + sway, top + 6 * u]], '#f2c14e');
    poly(ctx, [[x + 11 * u + sway, top + 10 * u], [x + 16 * u + sway, top - 4 * u], [x + 6 * u + sway, top + 6 * u]], '#f2c14e');
  }
  // Sleeve arm reaching out.
  ctx.strokeStyle = priest ? '#3a2a5e' : '#2e4a5e';
  ctx.lineWidth = 8 * u;
  ctx.beginPath();
  ctx.moveTo(x - 10 * u + sway, top + 40 * u);
  ctx.quadraticCurveTo(x - 22 * u, top + 48 * u, x - 24 * u, top + 58 * u);
  ctx.stroke();
  circle(ctx, x - 24 * u, top + 59 * u, 3.6 * u, '#c9a37e');
}

function drawScorpion(ctx, x, groundY, h, animT) {
  const u = h / 100;
  const wave = Math.sin(animT * 2.6 + x) * 3 * u;
  // Legs.
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 3.6 * u;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 10 * u, groundY - 16 * u);
      ctx.quadraticCurveTo(
        x + side * (24 + i * 4) * u, groundY - 26 * u,
        x + side * (30 + i * 5) * u, groundY - 2 * u);
      ctx.stroke();
    }
  }
  // Segmented golden body.
  for (let i = 0; i < 4; i++) {
    ellipse(ctx, x + (14 - i * 10) * u, groundY - (20 + i * 2) * u,
      (15 - i * 1.6) * u, (11 - i) * u, i % 2 ? '#d99a26' : '#f2c14e');
  }
  // Claws raised toward Rara.
  for (const dy of [0, 16]) {
    ctx.strokeStyle = '#d99a26';
    ctx.lineWidth = 5.4 * u;
    ctx.beginPath();
    ctx.moveTo(x - 22 * u, groundY - 24 * u);
    ctx.quadraticCurveTo(x - 36 * u, groundY - (34 + dy) * u, x - 40 * u, groundY - (48 + dy) * u);
    ctx.stroke();
    const cx = x - 41 * u;
    const cy = groundY - (52 + dy) * u;
    poly(ctx, [[cx, cy], [cx - 12 * u, cy - 9 * u], [cx - 4 * u, cy + 2 * u]], '#f2c14e');
    poly(ctx, [[cx, cy], [cx - 13 * u, cy + 5 * u], [cx - 3 * u, cy + 6 * u]], '#d99a26');
  }
  // Tail arching over with a stinger.
  ctx.strokeStyle = '#d99a26';
  ctx.lineWidth = 7 * u;
  ctx.beginPath();
  ctx.moveTo(x + 26 * u, groundY - 24 * u);
  ctx.quadraticCurveTo(x + 46 * u, groundY - 58 * u, x + 22 * u + wave, groundY - 84 * u);
  ctx.stroke();
  poly(ctx, [
    [x + 22 * u + wave, groundY - 84 * u],
    [x + 30 * u + wave, groundY - 96 * u],
    [x + 13 * u + wave, groundY - 92 * u],
  ], '#8a5a12');
  circle(ctx, x + 20 * u + wave, groundY - 88 * u, 3 * u, '#9be15d');
  eyes(ctx, x - 24 * u, groundY - 30 * u, 4 * u, 2 * u, '#241318');
}

function drawDragon(ctx, x, groundY, h, animT) {
  const u = h / 100;
  const sway = Math.sin(animT * 1.9 + x) * 3.4 * u;
  // Coiled serpent body with belly plates.
  ellipse(ctx, x + 6 * u, groundY - 9 * u, 34 * u, 12 * u, '#a83232');
  ellipse(ctx, x + 2 * u, groundY - 22 * u, 26 * u, 11 * u, '#c73e4e');
  ctx.strokeStyle = 'rgba(255,217,138,0.55)';
  ctx.lineWidth = 2.6 * u;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(x + (18 - i * 11) * u, groundY - 16 * u, 7 * u, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  }
  // Rising neck.
  ctx.strokeStyle = '#c73e4e';
  ctx.lineWidth = 16 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8 * u, groundY - 28 * u);
  ctx.quadraticCurveTo(x - 22 * u, groundY - 56 * u, x - 16 * u + sway, groundY - 82 * u);
  ctx.stroke();
  ctx.strokeStyle = '#e8c39a';
  ctx.lineWidth = 7 * u;
  ctx.beginPath();
  ctx.moveTo(x - 13 * u, groundY - 34 * u);
  ctx.quadraticCurveTo(x - 25 * u, groundY - 56 * u, x - 20 * u + sway, groundY - 78 * u);
  ctx.stroke();
  // Back fins.
  ctx.fillStyle = '#ff8a3d';
  for (let i = 0; i < 4; i++) {
    const fy = groundY - (44 + i * 13) * u;
    const fx = x + (-4 + i * 3) * u + sway * (i / 4);
    poly(ctx, [[fx, fy], [fx + 12 * u, fy - 7 * u], [fx + 3 * u, fy + 6 * u]], '#ff8a3d');
  }
  // Head: snout, horns, whiskers, ember glow in the throat.
  const hx = x - 18 * u + sway;
  const hy = groundY - 88 * u;
  ellipse(ctx, hx, hy, 15 * u, 10.5 * u, '#c73e4e');
  ellipse(ctx, hx - 12 * u, hy + 3 * u, 9 * u, 6.4 * u, '#a83232');
  poly(ctx, [[hx + 4 * u, hy - 8 * u], [hx + 14 * u, hy - 22 * u], [hx + 10 * u, hy - 4 * u]], '#f3e5c3');
  poly(ctx, [[hx - 4 * u, hy - 9 * u], [hx + 2 * u, hy - 24 * u], [hx + 4 * u, hy - 6 * u]], '#f3e5c3');
  eyes(ctx, hx - 4 * u, hy - 3 * u, 5 * u, 2.4 * u, '#ffd23e');
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 3; i++) {
    poly(ctx, [
      [hx - (17 - i * 6) * u, hy + 7 * u],
      [hx - (14 - i * 6) * u, hy + 7 * u],
      [hx - (15.5 - i * 6) * u, hy + 12 * u],
    ], '#fff');
  }
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.moveTo(hx - 18 * u, hy + 1 * u);
  ctx.quadraticCurveTo(hx - 30 * u, hy - 4 * u, hx - 36 * u, hy + 4 * u + Math.sin(animT * 3) * 2 * u);
  ctx.stroke();
  const ember = 0.5 + 0.5 * Math.sin(animT * 5 + x);
  ctx.globalAlpha = 0.35 + ember * 0.4;
  circle(ctx, hx - 8 * u, hy + 12 * u, 6 * u, '#ff8a3d');
  ctx.globalAlpha = 1;
}

function drawGeneral(ctx, x, groundY, h, animT) {
  const u = h / 100;
  const top = groundY - h;
  // Armoured skirt and torso over the stone body.
  stoneBody(ctx, x, top, u, 23, '#6b5a8f', '#ff3860');
  ctx.fillStyle = '#8a2f45';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(x + (-20 + i * 9) * u, top + 76 * u, 7.4 * u, 20 * u);
  }
  // Pauldrons and arms; left arm raises a stone sword.
  circle(ctx, x - 24 * u, top + 38 * u, 10 * u, '#f2c14e');
  circle(ctx, x + 24 * u, top + 38 * u, 10 * u, '#f2c14e');
  ctx.strokeStyle = '#574b7d';
  ctx.lineWidth = 10 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 24 * u, top + 44 * u);
  ctx.quadraticCurveTo(x + 34 * u, top + 62 * u, x + 30 * u, top + 80 * u);
  ctx.stroke();
  const raise = Math.sin(animT * 1.7 + x) * 3 * u;
  ctx.beginPath();
  ctx.moveTo(x - 24 * u, top + 44 * u);
  ctx.quadraticCurveTo(x - 36 * u, top + 34 * u, x - 38 * u, top + 20 * u + raise);
  ctx.stroke();
  ctx.save();
  ctx.translate(x - 38 * u, top + 20 * u + raise);
  ctx.rotate(-0.65);
  poly(ctx, [[-3 * u, 0], [3 * u, 0], [1.6 * u, -40 * u], [0, -47 * u], [-1.6 * u, -40 * u]], '#cfd6e4');
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-7 * u, -2 * u, 14 * u, 3.6 * u);
  ctx.restore();
  // Helmet with a red plume.
  rr(ctx, x - 14 * u, top + 8 * u, 28 * u, 26 * u, 6 * u);
  ctx.fillStyle = '#65578f';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, top + 10 * u, 15 * u, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#f2c14e';
  ctx.fill();
  poly(ctx, [
    [x - 3 * u, top - 4 * u], [x + 16 * u, top - 12 * u],
    [x + 18 * u, top + 2 * u], [x + 2 * u, top + 4 * u],
  ], '#ff3860');
  eyes(ctx, x - 2 * u, top + 20 * u, 6 * u, 2.5 * u, '#ff5d7a');
  ctx.fillStyle = '#2c2447';
  ctx.fillRect(x - 7 * u, top + 28 * u, 14 * u, 2.8 * u);
}

function drawBoss(ctx, x, groundY, h, animT) {
  const u = h / 100;
  const top = groundY - h;
  const breathe = Math.sin(animT * 1.4) * 1.6 * u;
  // Four arms: two raised with blades, two braced like pillars.
  ctx.strokeStyle = '#453a6b';
  ctx.lineWidth = 11 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 26 * u, top + 52 * u);
  ctx.quadraticCurveTo(x - 44 * u, top + 70 * u, x - 42 * u, groundY - 8 * u);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 26 * u, top + 52 * u);
  ctx.quadraticCurveTo(x + 44 * u, top + 70 * u, x + 42 * u, groundY - 8 * u);
  ctx.stroke();
  const raise = Math.sin(animT * 1.5) * 3.4 * u;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 24 * u, top + 42 * u);
    ctx.quadraticCurveTo(
      x + side * 42 * u, top + 30 * u,
      x + side * 44 * u, top + 14 * u + raise * side);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + side * 44 * u, top + 14 * u + raise * side);
    ctx.rotate(side * 0.55);
    poly(ctx, [[-3.2 * u, 0], [3.2 * u, 0], [1.8 * u, -42 * u], [0, -50 * u], [-1.8 * u, -42 * u]], '#e8defc');
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-7.4 * u, -2 * u, 14.8 * u, 3.8 * u);
    ctx.restore();
  }
  stoneBody(ctx, x, top + breathe, u, 27, '#65578f', '#ff3860');
  // Ember core in the chest.
  const pulse = 0.55 + 0.45 * Math.sin(animT * 4.2);
  ctx.globalAlpha = 0.4 + pulse * 0.45;
  circle(ctx, x, top + 47 * u + breathe, 11 * u, '#ff8a3d');
  ctx.globalAlpha = 1;
  circle(ctx, x, top + 47 * u + breathe, 5.6 * u, '#ffd98a');
  // Crowned head: tiered crown, third eye, great fangs.
  rr(ctx, x - 16 * u, top + 8 * u + breathe, 32 * u, 30 * u, 6 * u);
  ctx.fillStyle = '#7563a3';
  ctx.fill();
  poly(ctx, [
    [x - 18 * u, top + 10 * u + breathe], [x - 18 * u, top - 8 * u + breathe],
    [x - 9 * u, top + 1 * u + breathe], [x, top - 14 * u + breathe],
    [x + 9 * u, top + 1 * u + breathe], [x + 18 * u, top - 8 * u + breathe],
    [x + 18 * u, top + 10 * u + breathe],
  ], '#f2c14e');
  circle(ctx, x, top - 2 * u + breathe, 3.2 * u, '#ff3860');
  eyes(ctx, x - 2 * u, top + 22 * u + breathe, 7 * u, 2.9 * u, '#ff5d7a');
  circle(ctx, x - 2 * u, top + 14 * u + breathe, 2.6 * u, '#ffd23e');
  ctx.fillStyle = '#2c2447';
  ctx.fillRect(x - 10 * u, top + 31 * u + breathe, 20 * u, 3.6 * u);
  poly(ctx, [[x - 9 * u, top + 31 * u + breathe], [x - 5 * u, top + 31 * u + breathe], [x - 7 * u, top + 39 * u + breathe]], '#f3e5c3');
  poly(ctx, [[x + 5 * u, top + 31 * u + breathe], [x + 9 * u, top + 31 * u + breathe], [x + 7 * u, top + 39 * u + breathe]], '#f3e5c3');
}

// Dispatch one guardian figure by its art key, with hit-flash whitening.
export function drawEnemyFigure(ctx, art, x, groundY, h, animT, flash = 0) {
  drawShadow(ctx, x, groundY, h * 0.36);
  switch (art) {
    case 'stoneGuardian': drawStoneGuardian(ctx, x, groundY, h, animT); break;
    case 'bat': drawBat(ctx, x, groundY, h, animT, false); break;
    case 'batQueen': drawBat(ctx, x, groundY, h, animT, true); break;
    case 'snake': drawSnake(ctx, x, groundY, h, animT); break;
    case 'monkey': drawMonkey(ctx, x, groundY, h, animT); break;
    case 'ogre': drawOgre(ctx, x, groundY, h, animT); break;
    case 'shaman': drawShaman(ctx, x, groundY, h, animT, false); break;
    case 'priest': drawShaman(ctx, x, groundY, h, animT, true); break;
    case 'scorpion': drawScorpion(ctx, x, groundY, h, animT); break;
    case 'dragon': drawDragon(ctx, x, groundY, h, animT); break;
    case 'general': drawGeneral(ctx, x, groundY, h, animT); break;
    case 'boss': drawBoss(ctx, x, groundY, h, animT); break;
    default: drawStoneGuardian(ctx, x, groundY, h, animT); break;
  }
  if (flash > 0) {
    ctx.globalAlpha = flash * 0.5;
    ellipse(ctx, x, groundY - h * 0.5, h * 0.34, h * 0.52, '#ffffff');
    ctx.globalAlpha = 1;
  }
}

// ---- card art ----------------------------------------------------------
// One small painted scene per card, drawn inside the art window (x,y,w,h)
// over a dusk gradient with a low temple silhouette, so every card face
// carries a picture, not just a symbol.

function artBackdrop(ctx, x, y, w, h, top, bottom) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  circle(ctx, x + w * 0.8, y + h * 0.24, h * 0.13, 'rgba(247,231,189,0.9)');
  candiSilhouette(ctx, x + w * 0.18, y + h, w * 0.42, h * 0.52, 'rgba(16,10,36,0.55)');
  candiSilhouette(ctx, x + w * 0.86, y + h, w * 0.34, h * 0.4, 'rgba(16,10,36,0.45)');
}

function bladeShape(ctx, cx, cy, len, wdt, color, wavy = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.7);
  ctx.beginPath();
  ctx.moveTo(-wdt, 0);
  if (wavy) {
    for (let i = 1; i <= 4; i++) {
      const t = i / 4;
      ctx.quadraticCurveTo(
        (i % 2 ? wdt * 1.7 : -wdt * 1.7), -len * (t - 0.125),
        0, -len * t);
    }
  } else {
    ctx.lineTo(0, -len);
  }
  ctx.lineTo(wdt, 0);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = '#7a4c30';
  ctx.fillRect(-wdt * 0.7, 0, wdt * 1.4, len * 0.24);
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-wdt * 1.9, -len * 0.02, wdt * 3.8, len * 0.05);
  ctx.restore();
}

export function drawCardArt(ctx, art, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const cx = x + w / 2;
  const cy = y + h / 2;
  const u = h / 100;
  switch (art) {
    case 'keris':
      artBackdrop(ctx, x, y, w, h, '#5e2438', '#2a1230');
      bladeShape(ctx, cx, cy + 26 * u, 62 * u, 7 * u, '#e8defc', true);
      break;
    case 'poisonBlade':
      artBackdrop(ctx, x, y, w, h, '#23402a', '#12241c');
      bladeShape(ctx, cx, cy + 26 * u, 62 * u, 7 * u, '#cfe8b8', true);
      circle(ctx, cx + 16 * u, cy + 18 * u, 5 * u, '#9be15d');
      circle(ctx, cx + 24 * u, cy + 30 * u, 3.4 * u, '#9be15d');
      break;
    case 'shield': {
      artBackdrop(ctx, x, y, w, h, '#1f4a4e', '#12283a');
      poly(ctx, [
        [cx - 26 * u, cy - 30 * u], [cx + 26 * u, cy - 30 * u],
        [cx + 26 * u, cy + 6 * u], [cx, cy + 36 * u], [cx - 26 * u, cy + 6 * u],
      ], '#2ec4b6');
      poly(ctx, [
        [cx - 19 * u, cy - 23 * u], [cx + 19 * u, cy - 23 * u],
        [cx + 19 * u, cy + 4 * u], [cx, cy + 27 * u], [cx - 19 * u, cy + 4 * u],
      ], '#f3e5c3');
      ctx.strokeStyle = '#1f6f6b';
      ctx.lineWidth = 3 * u;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 9 * u, cy - 23 * u);
        ctx.lineTo(cx + i * 9 * u, cy + 18 * u);
        ctx.stroke();
      }
      break;
    }
    case 'wind':
    case 'step':
    case 'mist':
    case 'dance': {
      artBackdrop(ctx, x, y, w, h, '#2a4a6e', '#1a2440');
      ctx.strokeStyle = 'rgba(190,235,255,0.9)';
      ctx.lineWidth = 4.4 * u;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const yy = cy + (i - 1) * 17 * u;
        ctx.beginPath();
        ctx.moveTo(cx - 34 * u, yy);
        ctx.quadraticCurveTo(cx - 6 * u, yy - 13 * u, cx + 16 * u, yy);
        ctx.quadraticCurveTo(cx + 30 * u, yy + 8 * u, cx + 22 * u, yy + 13 * u);
        ctx.stroke();
      }
      if (art === 'dance') {
        circle(ctx, cx, cy - 26 * u, 7 * u, '#f0bd93');
        poly(ctx, [[cx - 6 * u, cy - 18 * u], [cx + 6 * u, cy - 18 * u],
          [cx + 15 * u, cy + 22 * u], [cx - 15 * u, cy + 22 * u]], '#c73e4e');
      }
      break;
    }
    case 'spear':
      artBackdrop(ctx, x, y, w, h, '#5e2438', '#2a1230');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(0.65);
      ctx.fillStyle = '#7a4c30';
      ctx.fillRect(-2.6 * u, -8 * u, 5.2 * u, 52 * u);
      poly(ctx, [[-7 * u, -8 * u], [7 * u, -8 * u], [0, -42 * u]], '#e8defc');
      ctx.fillStyle = '#ff3860';
      poly(ctx, [[0, -8 * u], [16 * u, 2 * u], [0, 8 * u]], '#ff3860');
      ctx.restore();
      break;
    case 'arrows': {
      artBackdrop(ctx, x, y, w, h, '#4a2a52', '#241433');
      for (let i = 0; i < 5; i++) {
        const ax = cx + (i - 2) * 17 * u;
        const ay = cy - 6 * u + Math.abs(i - 2) * 7 * u;
        ctx.strokeStyle = '#e8c39a';
        ctx.lineWidth = 3 * u;
        ctx.beginPath();
        ctx.moveTo(ax + 12 * u, ay - 26 * u);
        ctx.lineTo(ax - 8 * u, ay + 20 * u);
        ctx.stroke();
        poly(ctx, [[ax - 8 * u, ay + 20 * u], [ax - 15 * u, ay + 10 * u],
          [ax - 2 * u, ay + 12 * u]], '#e8defc');
        poly(ctx, [[ax + 12 * u, ay - 26 * u], [ax + 4 * u, ay - 20 * u],
          [ax + 14 * u, ay - 15 * u]], '#ff3860');
      }
      break;
    }
    case 'twinBlades':
      artBackdrop(ctx, x, y, w, h, '#5e2438', '#2a1230');
      bladeShape(ctx, cx - 16 * u, cy + 28 * u, 56 * u, 6 * u, '#e8defc');
      ctx.save();
      ctx.translate(cx + 16 * u, cy + 28 * u);
      ctx.scale(-1, 1);
      ctx.translate(-(cx + 16 * u), -(cy + 28 * u));
      bladeShape(ctx, cx + 16 * u, cy + 28 * u, 56 * u, 6 * u, '#ffd98a');
      ctx.restore();
      break;
    case 'wall': {
      artBackdrop(ctx, x, y, w, h, '#2e3a5e', '#1a1f3a');
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 3; col++) {
          const bx = cx - 36 * u + col * 25 * u + (row % 2) * 12 * u;
          const by = cy - 30 * u + row * 16 * u;
          rr(ctx, bx, by, 22 * u, 13 * u, 2.4 * u);
          ctx.fillStyle = row % 2 ? '#65578f' : '#574b7d';
          ctx.fill();
        }
      }
      break;
    }
    case 'potion':
    case 'cup':
    case 'venom': {
      artBackdrop(ctx, x, y, w, h, '#23402a', '#12241c');
      ellipse(ctx, cx, cy + 12 * u, 20 * u, 22 * u, 'rgba(155,225,93,0.85)');
      ctx.fillStyle = '#7a4c30';
      ctx.fillRect(cx - 6 * u, cy - 22 * u, 12 * u, 14 * u);
      ctx.fillStyle = '#c9a37e';
      ctx.fillRect(cx - 7 * u, cy - 27 * u, 14 * u, 6 * u);
      circle(ctx, cx - 7 * u, cy + 16 * u, 4.4 * u, 'rgba(255,255,255,0.55)');
      circle(ctx, cx + 8 * u, cy + 4 * u, 3.2 * u, 'rgba(255,255,255,0.45)');
      circle(ctx, cx + 2 * u, cy - 34 * u, 3.6 * u, 'rgba(155,225,93,0.8)');
      break;
    }
    case 'broom': {
      artBackdrop(ctx, x, y, w, h, '#4a3a1e', '#2a1f10');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(0.6);
      ctx.fillStyle = '#7a4c30';
      ctx.fillRect(-2.4 * u, -40 * u, 4.8 * u, 44 * u);
      poly(ctx, [[-3 * u, 4 * u], [3 * u, 4 * u], [14 * u, 38 * u], [-14 * u, 38 * u]], '#d9b96a');
      ctx.strokeStyle = '#a9823f';
      ctx.lineWidth = 2 * u;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 2 * u, 8 * u);
        ctx.lineTo(i * 6 * u, 36 * u);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'flame':
    case 'eternalFlame': {
      artBackdrop(ctx, x, y, w, h, '#5e2a1e', '#2a1208');
      const layers = [['#ff6a2a', 34], ['#ff9a3d', 25], ['#ffd98a', 15]];
      for (const [color, size] of layers) {
        poly(ctx, [
          [cx - size * 0.62 * u, cy + 30 * u],
          [cx - size * 0.3 * u, cy - size * 0.2 * u],
          [cx, cy - size * 1.35 * u],
          [cx + size * 0.34 * u, cy - size * 0.3 * u],
          [cx + size * 0.62 * u, cy + 30 * u],
        ], color);
      }
      if (art === 'eternalFlame') {
        ctx.strokeStyle = '#f2c14e';
        ctx.lineWidth = 3.4 * u;
        ctx.beginPath();
        ctx.arc(cx, cy + 2 * u, 38 * u, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'gong': {
      artBackdrop(ctx, x, y, w, h, '#4a2a52', '#241433');
      circle(ctx, cx, cy, 34 * u, '#d99a26');
      circle(ctx, cx, cy, 27 * u, '#f2c14e');
      circle(ctx, cx, cy, 11 * u, '#d99a26');
      circle(ctx, cx - 9 * u, cy - 11 * u, 5 * u, 'rgba(255,255,255,0.5)');
      ctx.strokeStyle = '#7a4c30';
      ctx.lineWidth = 4 * u;
      ctx.beginPath();
      ctx.moveTo(cx + 34 * u, cy + 34 * u);
      ctx.lineTo(cx + 14 * u, cy + 12 * u);
      ctx.stroke();
      circle(ctx, cx + 12 * u, cy + 10 * u, 6.4 * u, '#c73e4e');
      break;
    }
    case 'moonBlade': {
      artBackdrop(ctx, x, y, w, h, '#232a5e', '#12143a');
      ctx.beginPath();
      ctx.arc(cx - 4 * u, cy, 30 * u, Math.PI * 0.32, Math.PI * 1.68);
      ctx.arc(cx + 12 * u, cy, 24 * u, Math.PI * 1.62, Math.PI * 0.38, true);
      ctx.closePath();
      ctx.fillStyle = '#e8defc';
      ctx.fill();
      circle(ctx, cx + 26 * u, cy - 24 * u, 3 * u, '#ffd98a');
      circle(ctx, cx + 34 * u, cy + 8 * u, 2.2 * u, '#ffd98a');
      break;
    }
    case 'shadow': {
      artBackdrop(ctx, x, y, w, h, '#1c1c33', '#0d0d1f');
      ellipse(ctx, cx, cy + 34 * u, 30 * u, 7 * u, 'rgba(0,0,0,0.6)');
      poly(ctx, [
        [cx - 14 * u, cy + 32 * u], [cx - 8 * u, cy - 14 * u],
        [cx, cy - 34 * u], [cx + 10 * u, cy - 12 * u], [cx + 15 * u, cy + 32 * u],
      ], '#12102a');
      eyes(ctx, cx - 1 * u, cy - 14 * u, 5 * u, 2.4 * u, '#ff5d7a');
      bladeShape(ctx, cx + 22 * u, cy + 24 * u, 40 * u, 5 * u, '#b79ced');
      break;
    }
    case 'ward': {
      artBackdrop(ctx, x, y, w, h, '#1f4a4e', '#12283a');
      ctx.strokeStyle = '#8ff0e4';
      ctx.lineWidth = 3.4 * u;
      ctx.beginPath();
      ctx.arc(cx, cy, 32 * u, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 24 * u, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        circle(ctx, cx + Math.cos(a) * 28 * u, cy + Math.sin(a) * 28 * u, 2.8 * u, '#ffd98a');
      }
      poly(ctx, [[cx, cy - 15 * u], [cx + 11 * u, cy + 10 * u], [cx - 11 * u, cy + 10 * u]], 'rgba(143,240,228,0.8)');
      break;
    }
    case 'stance': {
      artBackdrop(ctx, x, y, w, h, '#2e3a5e', '#1a1f3a');
      ellipse(ctx, cx, cy + 32 * u, 34 * u, 8 * u, 'rgba(0,0,0,0.45)');
      poly(ctx, [[cx - 26 * u, cy + 32 * u], [cx - 6 * u, cy - 6 * u],
        [cx + 2 * u, cy - 6 * u], [cx - 12 * u, cy + 32 * u]], '#574b7d');
      poly(ctx, [[cx + 26 * u, cy + 32 * u], [cx + 6 * u, cy - 6 * u],
        [cx - 2 * u, cy - 6 * u], [cx + 12 * u, cy + 32 * u]], '#453a6b');
      circle(ctx, cx, cy - 22 * u, 10 * u, '#f0bd93');
      ctx.fillStyle = '#c73e4e';
      ctx.fillRect(cx - 13 * u, cy - 14 * u, 26 * u, 10 * u);
      break;
    }
    case 'cannon': {
      artBackdrop(ctx, x, y, w, h, '#3a2a2e', '#1c1216');
      ctx.save();
      ctx.translate(cx - 6 * u, cy + 14 * u);
      ctx.rotate(-0.42);
      rr(ctx, -34 * u, -11 * u, 62 * u, 22 * u, 8 * u);
      ctx.fillStyle = '#3d3d4d';
      ctx.fill();
      ellipse(ctx, 28 * u, 0, 6 * u, 11 * u, '#17171f');
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(-30 * u, -11 * u, 5 * u, 22 * u);
      ctx.fillRect(12 * u, -11 * u, 5 * u, 22 * u);
      ctx.restore();
      circle(ctx, cx - 18 * u, cy + 32 * u, 11 * u, '#7a4c30');
      circle(ctx, cx - 18 * u, cy + 32 * u, 4 * u, '#f2c14e');
      circle(ctx, cx + 30 * u, cy - 22 * u, 9 * u, '#17171f');
      break;
    }
    case 'ancestor': {
      artBackdrop(ctx, x, y, w, h, '#3a2a5e', '#1c1233');
      ellipse(ctx, cx, cy, 24 * u, 32 * u, '#e8c39a');
      poly(ctx, [
        [cx - 24 * u, cy - 18 * u], [cx - 24 * u, cy - 38 * u],
        [cx - 12 * u, cy - 26 * u], [cx, cy - 44 * u],
        [cx + 12 * u, cy - 26 * u], [cx + 24 * u, cy - 38 * u],
        [cx + 24 * u, cy - 18 * u],
      ], '#f2c14e');
      eyes(ctx, cx, cy - 6 * u, 9 * u, 3 * u, '#241318');
      ctx.strokeStyle = '#8a5a3b';
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.arc(cx, cy + 12 * u, 10 * u, 0.2, Math.PI - 0.2);
      ctx.stroke();
      circle(ctx, cx, cy + 24 * u, 3.4 * u, '#ff3860');
      break;
    }
    case 'stoneSkin': {
      artBackdrop(ctx, x, y, w, h, '#2e3a5e', '#1a1f3a');
      poly(ctx, [
        [cx - 30 * u, cy + 34 * u], [cx - 26 * u, cy - 8 * u],
        [cx - 8 * u, cy - 32 * u], [cx + 16 * u, cy - 26 * u],
        [cx + 30 * u, cy + 6 * u], [cx + 24 * u, cy + 34 * u],
      ], '#65578f');
      ctx.strokeStyle = 'rgba(242,193,78,0.7)';
      ctx.lineWidth = 2.6 * u;
      ctx.beginPath();
      ctx.moveTo(cx - 14 * u, cy - 20 * u);
      ctx.lineTo(cx - 4 * u, cy + 2 * u);
      ctx.lineTo(cx - 12 * u, cy + 24 * u);
      ctx.moveTo(cx + 12 * u, cy - 14 * u);
      ctx.lineTo(cx + 6 * u, cy + 12 * u);
      ctx.stroke();
      break;
    }
    case 'harvest': {
      artBackdrop(ctx, x, y, w, h, '#4a3a1e', '#2a1f10');
      ctx.strokeStyle = '#d9b96a';
      ctx.lineWidth = 3.2 * u;
      ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + 36 * u);
        ctx.quadraticCurveTo(cx + i * 7 * u, cy, cx + i * 11 * u, cy - 30 * u);
        ctx.stroke();
        ellipse(ctx, cx + i * 11 * u, cy - 32 * u, 4.4 * u, 8 * u, '#f2c14e', i * 0.22);
      }
      ctx.fillStyle = '#c73e4e';
      ctx.fillRect(cx - 11 * u, cy + 22 * u, 22 * u, 7 * u);
      break;
    }
    case 'storm': {
      artBackdrop(ctx, x, y, w, h, '#232a5e', '#12143a');
      ellipse(ctx, cx - 14 * u, cy - 22 * u, 26 * u, 14 * u, '#3d4470');
      ellipse(ctx, cx + 16 * u, cy - 26 * u, 22 * u, 12 * u, '#333a63');
      bladeShape(ctx, cx - 18 * u, cy + 34 * u, 44 * u, 5.4 * u, '#e8defc', true);
      bladeShape(ctx, cx + 4 * u, cy + 38 * u, 50 * u, 5.4 * u, '#ffd98a', true);
      bladeShape(ctx, cx + 24 * u, cy + 32 * u, 40 * u, 5 * u, '#b79ced', true);
      break;
    }
    default:
      artBackdrop(ctx, x, y, w, h, '#3a2a5e', '#1c1233');
      bladeShape(ctx, cx, cy + 26 * u, 58 * u, 7 * u, '#e8defc', true);
      break;
  }
  ctx.restore();
}
