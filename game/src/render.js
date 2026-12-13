// Kartu Takdir — every screen drawn on the canvas: title, tower map,
// card combat with intents over the guardians, reward choice, pasar,
// api unggun, and the run's end. Drawing also registers the clickable
// regions (ui.hot) that input.js hit-tests, immediate-mode style.

import { H, KIND_STYLE, PAL, RARITY_STYLE, ROOM_STYLE, RUN, W } from './config.js';
import { drawBackdrop, drawCardArt, drawEnemyFigure, drawHero } from './art.js';
import { cardCost, cardDef, cardName, cardText } from './cards.js';
import { canPlay, intentDamage } from './combat.js';
import { reachableNodes } from './map.js';
import { RELICS, campfireHealAmount, runScore, scoreRank } from './run.js';
import { isMuted } from './audio.js';

export function createUi() {
  return { hot: [], mouseX: -1, mouseY: -1, hoverAction: null };
}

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

function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrapLines(ctx, str, maxWidth, size, weight = 600) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// A stone-and-gold button; registers its region and returns hover state.
function button(ctx, ui, x, y, w, h, label, action, opts = {}) {
  const hover = ui.mouseX >= x && ui.mouseX <= x + w && ui.mouseY >= y && ui.mouseY <= y + h;
  if (!opts.disabled) ui.hot.push({ x, y, w, h, action });
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (opts.disabled) {
    g.addColorStop(0, '#3a3350'); g.addColorStop(1, '#282140');
  } else if (opts.primary) {
    g.addColorStop(0, hover ? '#ffd98a' : '#f2c14e');
    g.addColorStop(1, hover ? '#e8a83e' : '#c98a26');
  } else {
    g.addColorStop(0, hover ? '#5d4f8a' : '#453a6b');
    g.addColorStop(1, hover ? '#453a6b' : '#2c2447');
  }
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#8a5a12' : 'rgba(242,193,78,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 21,
    opts.disabled ? '#8d82ad' : opts.primary ? '#3a2408' : PAL.textLight);
  return hover;
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  rr(ctx, x, y, w, h, 18);
  ctx.fillStyle = `rgba(24,17,46,${alpha})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// One card face: cost orb, name banner, painted art window, kind line
// and the rules text — legible in the hand and large in reward choices.
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const def = cardDef(card);
  const style = KIND_STYLE[def.kind];
  const u = w / 150;
  ctx.save();
  if (opts.angle) {
    ctx.translate(x + w / 2, y + h);
    ctx.rotate(opts.angle);
    ctx.translate(-(x + w / 2), -(y + h));
  }
  // Drop shadow and frame.
  rr(ctx, x + 3 * u, y + 5 * u, w, h, 12 * u);
  ctx.fillStyle = 'rgba(5,2,16,0.5)';
  ctx.fill();
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, style.frameHi);
  frame.addColorStop(1, style.frame);
  rr(ctx, x, y, w, h, 12 * u);
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffe27a' : opts.hover ? '#ffd98a' : 'rgba(20,12,30,0.8)';
  ctx.lineWidth = (opts.selected || opts.hover ? 3.4 : 2) * u;
  ctx.stroke();
  if (opts.selected) {
    ctx.shadowColor = 'rgba(255,210,62,0.9)';
    ctx.shadowBlur = 22 * u;
    rr(ctx, x, y, w, h, 12 * u);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // Parchment inner field.
  rr(ctx, x + 6 * u, y + 6 * u, w - 12 * u, h - 12 * u, 9 * u);
  ctx.fillStyle = PAL.parchment;
  ctx.fill();
  // Art window.
  const artX = x + 11 * u;
  const artY = y + 34 * u;
  const artW = w - 22 * u;
  const artH = h * 0.34;
  drawCardArt(ctx, def.art, artX, artY, artW, artH);
  ctx.strokeStyle = 'rgba(90,60,20,0.7)';
  ctx.lineWidth = 1.6 * u;
  ctx.strokeRect(artX, artY, artW, artH);
  // Name banner, shrunk to fit so the fan overlap never eats it.
  let nameSize = 16.5 * u;
  ctx.font = `700 ${nameSize}px Georgia, 'Times New Roman', serif`;
  const nameWidth = ctx.measureText(cardName(card)).width;
  if (nameWidth > w - 46 * u) nameSize *= (w - 46 * u) / nameWidth;
  text(ctx, cardName(card), x + w / 2 + 8 * u, y + 19 * u, nameSize, PAL.ink);
  // Kind + rarity line under the art, with the rarity gem.
  const kindY = artY + artH + 13 * u;
  ctx.beginPath();
  ctx.arc(x + 20 * u, kindY, 4.6 * u, 0, Math.PI * 2);
  ctx.fillStyle = RARITY_STYLE[def.rarity].gem;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,20,0.8)';
  ctx.lineWidth = 1.2 * u;
  ctx.stroke();
  text(ctx, `${style.label} · ${RARITY_STYLE[def.rarity].label}`,
    x + w / 2 + 6 * u, kindY, 12.5 * u, '#6b4a22', 'center', 700);
  // Rules text.
  const lines = wrapLines(ctx, cardText(card), w - 26 * u, 14.5 * u);
  lines.slice(0, 5).forEach((line, i) => {
    text(ctx, line, x + w / 2, kindY + 22 * u + i * 17.5 * u, 14.5 * u, '#33241a', 'center', 600);
  });
  // Cost orb, top-left, overlapping the frame.
  const cost = cardCost(card);
  const affordable = opts.affordable !== false;
  ctx.beginPath();
  ctx.arc(x + 15 * u, y + 15 * u, 15 * u, 0, Math.PI * 2);
  const orb = ctx.createRadialGradient(x + 10 * u, y + 9 * u, 2, x + 15 * u, y + 15 * u, 16 * u);
  orb.addColorStop(0, affordable ? '#ffe9b0' : '#d8b0b0');
  orb.addColorStop(1, affordable ? '#d99a26' : '#8e3a3a');
  ctx.fillStyle = orb;
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 2 * u;
  ctx.stroke();
  text(ctx, String(cost), x + 15 * u, y + 16 * u, 19 * u, affordable ? '#3a2408' : '#fff');
  if (opts.dim) {
    rr(ctx, x, y, w, h, 12 * u);
    ctx.fillStyle = 'rgba(16,10,32,0.45)';
    ctx.fill();
  }
  ctx.restore();
}

// A face-down card back for the draw and discard piles.
function drawCardBack(ctx, x, y, w, h, count, label) {
  const u = w / 150;
  rr(ctx, x + 3 * u, y + 4 * u, w, h, 11 * u);
  ctx.fillStyle = 'rgba(5,2,16,0.5)';
  ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#4a2560');
  g.addColorStop(1, '#241433');
  rr(ctx, x, y, w, h, 11 * u);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.8)';
  ctx.lineWidth = 2 * u;
  ctx.stroke();
  rr(ctx, x + 8 * u, y + 8 * u, w - 16 * u, h - 16 * u, 8 * u);
  ctx.strokeStyle = 'rgba(242,193,78,0.45)';
  ctx.stroke();
  // Keris diamond motif.
  const cx = x + w / 2;
  const cy = y + h / 2 - 8 * u;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26 * u);
  ctx.lineTo(cx + 15 * u, cy);
  ctx.lineTo(cx, cy + 26 * u);
  ctx.lineTo(cx - 15 * u, cy);
  ctx.closePath();
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 2.4 * u;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 5 * u, 0, Math.PI * 2);
  ctx.fillStyle = '#ff3860';
  ctx.fill();
  text(ctx, String(count), cx, y + h - 20 * u, 21 * u, PAL.goldSoft);
  text(ctx, label, cx, y + h + 15 * u, 14.5 * u, PAL.textDim);
}

// Health bar with numbers; block shown as a blue shield chip beside it.
function drawHpBar(ctx, x, y, w, hp, maxHp, block) {
  const h = 20;
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = 'rgba(10,6,24,0.75)';
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, frac > 0.35 ? '#c73e4e' : '#ff3860');
    g.addColorStop(1, frac > 0.35 ? '#e86a5e' : '#ff5d5d');
    rr(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, 7);
    ctx.fillStyle = g;
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(246,236,215,0.55)';
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 9);
  ctx.stroke();
  text(ctx, `${hp} / ${maxHp}`, x + w / 2, y + h / 2 + 1, 15, '#fff');
  if (block > 0) {
    const bx = x + w + 8;
    ctx.beginPath();
    ctx.moveTo(bx + 13, y - 3);
    ctx.lineTo(bx + 26, y + 3);
    ctx.lineTo(bx + 26, y + 14);
    ctx.quadraticCurveTo(bx + 26, y + 23, bx + 13, y + 27);
    ctx.quadraticCurveTo(bx, y + 23, bx, y + 14);
    ctx.lineTo(bx, y + 3);
    ctx.closePath();
    ctx.fillStyle = '#2a6e9e';
    ctx.fill();
    ctx.strokeStyle = PAL.blockBlue;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    text(ctx, String(block), bx + 13, y + 11, 15, '#fff');
  }
}

// Status chips under a figure: racun, lemah, rentan, kuat, lincah.
function drawStatusChips(ctx, cx, y, statuses) {
  const chips = [];
  if (statuses.poison) chips.push([`☠ ${statuses.poison}`, '#3f6212', '#c9f79b']);
  if (statuses.weak) chips.push([`↓ ${statuses.weak} Lemah`, '#4a3570', '#d6c2ff']);
  if (statuses.vuln) chips.push([`◎ ${statuses.vuln} Rentan`, '#6e3a12', '#ffd0a0']);
  if (statuses.strength) chips.push([`⚔ +${statuses.strength} Kuat`, '#6e2a12', '#ffc9a0']);
  if (statuses.dexterity) chips.push([`≋ +${statuses.dexterity} Lincah`, '#1e4a5e', '#b0e6ff']);
  if (!chips.length) return;
  ctx.font = "700 13.5px Georgia, serif";
  const widths = chips.map(([label]) => ctx.measureText(label).width + 18);
  const total = widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 6;
  let x = cx - total / 2;
  chips.forEach(([label, bg, fg], i) => {
    rr(ctx, x, y, widths[i], 23, 11);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(246,236,215,0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, label, x + widths[i] / 2, y + 12, 13.5, fg);
    x += widths[i] + 6;
  });
}

// The intent bubble over a guardian: what it will do next turn, with
// the damage number already including Kuat and Lemah.
function drawIntent(ctx, enemy, cx, y, animT) {
  const move = enemy.intent;
  if (!move) return;
  let icon = '?';
  let label = move.label;
  let color = '#e8defc';
  if (move.kind === 'attack' || move.kind === 'steal') {
    icon = '⚔';
    const dmg = intentDamage(enemy);
    label = move.hits > 1 ? `${dmg} × ${move.hits}` : `${dmg}`;
    if (move.kind === 'steal') label += ' +curi';
    color = '#ffb0a0';
  } else if (move.kind === 'defend') {
    icon = '🛡';
    label = `Blok ${move.block}`;
    color = '#b0e6ff';
  } else if (move.kind === 'buff') {
    icon = '↑';
    label = `+${move.strength} Kuat`;
    color = '#ffc9a0';
  } else if (move.kind === 'debuff') {
    icon = '☠';
    label = move.label;
    color = '#d6c2ff';
  } else if (move.kind === 'heal') {
    icon = '✚';
    label = `Pulih ${move.amount}`;
    color = '#b8f0c8';
  } else if (move.kind === 'charge') {
    icon = '☄';
    label = 'Bara…';
    color = '#ffd0a0';
  }
  const str = `${icon} ${label}`;
  ctx.font = "700 17px Georgia, serif";
  const w = ctx.measureText(str).width + 30;
  const bob = Math.sin(animT * 2.6 + enemy.slot * 1.7) * 3;
  const x = cx - w / 2;
  const yy = y + bob;
  rr(ctx, x, yy, w, 32, 16);
  ctx.fillStyle = 'rgba(16,10,36,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.75)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Little tail pointing at the guardian.
  ctx.beginPath();
  ctx.moveTo(cx - 7, yy + 31);
  ctx.lineTo(cx + 7, yy + 31);
  ctx.lineTo(cx, yy + 42);
  ctx.closePath();
  ctx.fillStyle = 'rgba(16,10,36,0.88)';
  ctx.fill();
  text(ctx, str, cx, yy + 17, 17, color);
}

// Top bar on every run screen: HP, gold, floor, relics, deck, score.
function drawTopBar(ctx, R, ui) {
  panel(ctx, 14, 12, W - 28, 58, 0.72);
  text(ctx, '♛', 44, 42, 26, PAL.gold);
  text(ctx, RUN.heroName, 66, 42, 19, PAL.textLight, 'left');
  drawHpBar(ctx, 268, 31, 190, R.hp, R.maxHp, 0);
  text(ctx, `◉ ${R.gold}`, 520, 42, 20, PAL.goldSoft, 'left');
  text(ctx, `Lantai ${R.floor} / 3`, 622, 42, 19, PAL.textLight, 'left');
  // Relic glyphs with a shared tooltip line on hover.
  let rx = 742;
  for (const id of R.relics) {
    const hover = ui.mouseX >= rx && ui.mouseX <= rx + 34 && ui.mouseY >= 24 && ui.mouseY <= 58;
    rr(ctx, rx, 24, 34, 34, 9);
    ctx.fillStyle = hover ? 'rgba(242,193,78,0.35)' : 'rgba(69,58,107,0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.6)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, RELICS[id].glyph, rx + 17, 42, 19, PAL.goldSoft);
    if (hover) ui.tooltip = `${RELICS[id].name} — ${RELICS[id].desc}`;
    rx += 40;
  }
  text(ctx, `Skor ${runScore(R, false)}`, 1078, 42, 18, PAL.textDim, 'right');
  button(ctx, ui, 1096, 22, 92, 38, `Dek ${R.deck.length}`, 'deckView', { size: 17 });
  button(ctx, ui, 1196, 22, 52, 38, isMuted() ? '♪̸' : '♪', 'mute', { size: 18 });
}

function drawTooltip(ctx, ui) {
  if (!ui.tooltip) return;
  ctx.font = "600 16px Georgia, serif";
  const w = ctx.measureText(ui.tooltip).width + 28;
  const x = Math.min(W - w - 16, Math.max(16, ui.mouseX - w / 2));
  rr(ctx, x, 78, w, 34, 10);
  ctx.fillStyle = 'rgba(16,10,36,0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.7)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, ui.tooltip, x + w / 2, 96, 16, PAL.textLight);
  ui.tooltip = null;
}

// ---- combat ------------------------------------------------------------

const HERO_X = 252;
const GROUND_Y = 528;

export function enemySlots(count) {
  if (count === 1) return [905];
  if (count === 2) return [778, 1046];
  return [700, 905, 1110];
}

function drawCombat(ctx, R, ui, animT) {
  const C = R.combat;
  const shakeX = C.shake > 0 ? Math.sin(animT * 70) * 7 * C.shake : 0;
  ctx.save();
  ctx.translate(shakeX, 0);

  // Turn banner and log line.
  text(ctx, C.isBoss ? '♛ Raja Arca ♛' : C.isElite ? 'Pertarungan Jenderal' : `Lantai ${R.floor} — Penjaga Menara`,
    W / 2, 96, 24, PAL.goldSoft);
  text(ctx, C.log, W / 2, 124, 17.5, PAL.textDim, 'center', 600);

  // Rara, flashing white for a beat when a hit lands through her block.
  // Her name, HP and statuses stack above her head, clear of the hand.
  drawHero(ctx, HERO_X, GROUND_Y, 224, animT, C.heroFlash || 0);
  const heroTop = GROUND_Y - 224;
  text(ctx, 'Rara', HERO_X, heroTop - 70, 18, PAL.textLight);
  drawHpBar(ctx, HERO_X - 86, heroTop - 56, 172, R.hp, R.maxHp, C.heroBlock);
  drawStatusChips(ctx, HERO_X, heroTop - 28, C.heroStatuses);
  if (C.powers.length) {
    const names = C.powers.map((p) => (p.kind === 'strengthPerTurn'
      ? `Api Abadi +${p.amount}` : `Racun Meresap +${p.amount}`));
    text(ctx, `Mantra: ${names.join(' · ')}`, HERO_X, GROUND_Y - 42, 15, '#d6c2ff', 'center', 600);
  }

  // Guardians with intents, HP and statuses.
  const slots = enemySlots(C.enemies.length);
  C.enemies.forEach((enemy, i) => {
    const cx = slots[i];
    const h = 196 * enemy.def.scale;
    const top = GROUND_Y - h;
    const lungeX = enemy.lunge > 0 ? -Math.sin(enemy.lunge * Math.PI) * 34 : 0;
    ctx.save();
    if (enemy.dead) ctx.globalAlpha = Math.max(0, 1 - enemy.deathT * 1.6);
    drawEnemyFigure(ctx, enemy.def.art, cx + lungeX, GROUND_Y, h, animT + i * 1.3, enemy.flash);
    ctx.restore();
    if (enemy.dead) return;
    // Intent bubble, then name, HP and statuses stacked above the head.
    drawIntent(ctx, enemy, cx, top - 116, animT);
    text(ctx, enemy.name, cx, top - 70, 17.5, PAL.textLight);
    drawHpBar(ctx, cx - 80, top - 56, 160, enemy.hp, enemy.maxHp, enemy.block);
    drawStatusChips(ctx, cx, top - 28, enemy.statuses);
    if (C.targeted !== null && C.phase === 'player') {
      const pulse = 0.6 + 0.4 * Math.sin(animT * 6);
      ctx.strokeStyle = `rgba(255,210,62,${pulse})`;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(cx, GROUND_Y - h / 2, h * 0.42, h * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
      text(ctx, '▼', cx, top - 140 + Math.sin(animT * 5) * 5, 26, '#ffd23e');
      ui.hot.push({ x: cx - 95, y: top - 60, w: 190, h: h + 90, action: `enemy:${i}` });
    }
  });

  // Floating combat numbers.
  for (const f of C.floaters) {
    const rise = f.t * 46;
    const alpha = 1 - Math.max(0, (f.t - f.life * 0.55) / (f.life * 0.45));
    let fx = W / 2;
    let fy = 300;
    if (f.who === 'hero') { fx = HERO_X; fy = GROUND_Y - 284; }
    else if (typeof f.who === 'number') {
      fx = slots[f.who];
      fy = Math.max(170, GROUND_Y - 196 * C.enemies[f.who].def.scale - 92);
    }
    ctx.globalAlpha = Math.max(0, alpha);
    text(ctx, f.text, fx + (f.drift || 0), fy - rise, 25, f.color);
    ctx.globalAlpha = 1;
  }

  // Energy orb and piles.
  const orbX = 118;
  const orbY = 596;
  const orbGlow = ctx.createRadialGradient(orbX, orbY, 6, orbX, orbY, 62);
  orbGlow.addColorStop(0, 'rgba(255,210,62,0.5)');
  orbGlow.addColorStop(1, 'rgba(255,210,62,0)');
  ctx.fillStyle = orbGlow;
  ctx.fillRect(orbX - 62, orbY - 62, 124, 124);
  ctx.beginPath();
  ctx.arc(orbX, orbY, 40, 0, Math.PI * 2);
  const orb = ctx.createRadialGradient(orbX - 12, orbY - 14, 4, orbX, orbY, 42);
  orb.addColorStop(0, '#ffe9b0');
  orb.addColorStop(1, '#d99a26');
  ctx.fillStyle = orb;
  ctx.fill();
  ctx.strokeStyle = '#8a5a12';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, `${C.energy}/${C.maxEnergy}`, orbX, orbY + 1, 27, '#3a2408');
  text(ctx, 'Energi', orbX, orbY + 56, 15.5, PAL.goldSoft);

  drawCardBack(ctx, 196, 580, 74, 104, C.drawPile.length, 'Dek');
  drawCardBack(ctx, W - 270, 580, 74, 104, C.discardPile.length, 'Buangan');
  if (C.exhaustPile.length) {
    text(ctx, `Musnah ${C.exhaustPile.length}`, W - 233, 712, 14, PAL.textDim);
  }

  // The hand, fanned along the bottom; hover lifts, targeting glows.
  const hand = C.hand;
  const cardW = 146;
  const cardH = 196;
  const spacing = hand.length > 1 ? Math.min(134, 640 / (hand.length - 1)) : 0;
  const startX = W / 2 - (spacing * (hand.length - 1)) / 2 - cardW / 2;
  hand.forEach((card, i) => {
    const cx = startX + i * spacing + cardW / 2;
    const fan = hand.length > 1 ? (i / (hand.length - 1) - 0.5) : 0;
    const baseY = 516 + Math.abs(fan) * 12;
    const hover = ui.mouseX >= cx - cardW / 2 && ui.mouseX <= cx + cardW / 2
      && ui.mouseY >= baseY && ui.mouseY <= baseY + cardH && C.phase === 'player';
    const selected = C.targeted === i;
    const lift = selected ? 64 : hover ? 40 : 0;
    const playable = canPlay(C, card);
    drawCard(ctx, card, cx - cardW / 2, baseY - lift, cardW, cardH, {
      angle: fan * 0.16,
      hover,
      selected,
      dim: !playable,
      affordable: playable,
    });
    if (C.phase === 'player') {
      ui.hot.push({
        x: cx - cardW / 2, y: baseY - lift, w: cardW, h: cardH,
        action: `card:${i}`,
      });
    }
    text(ctx, String(i + 1), cx, baseY - lift - 14, 14, 'rgba(246,236,215,0.65)');
  });

  if (C.targeted !== null) {
    panel(ctx, W / 2 - 230, 140, 460, 44, 0.9);
    text(ctx, 'Pilih musuh untuk diserang — Esc untuk batal', W / 2, 163, 18, '#ffd98a');
  }

  // End turn.
  const myTurn = C.phase === 'player';
  button(ctx, ui, W - 196, 428, 168, 58,
    myTurn ? 'Akhiri Giliran' : 'Penjaga…', 'endTurn',
    { primary: myTurn, disabled: !myTurn, size: 20 });
  text(ctx, `Giliran ${C.turn}`, W - 112, 506, 16, PAL.textDim);
  ctx.restore();
}

// ---- tower map -----------------------------------------------------------

function drawMap(ctx, R, ui, animT) {
  const map = R.map;
  text(ctx, `Menara Candi — Lantai ${R.floor}`, W / 2, 104, 30, PAL.goldSoft);
  text(ctx, R.floor === 3
    ? 'Puncak menara. Raja Arca menunggu di ruangan teratas.'
    : 'Pilih ruangan bercahaya. Jalan yang sudah dilewati berwarna emas.',
  W / 2, 134, 17.5, PAL.textDim, 'center', 600);

  const panelX = 330;
  const panelW = 620;
  const topY = 168;
  const bottomY = 636;
  panel(ctx, panelX, topY - 14, panelW, bottomY - topY + 44, 0.55);
  const px = (node) => panelX + 40 + node.x * (panelW - 80);
  const py = (node) => bottomY - node.y * (bottomY - topY);

  // Edges first, travelled ones in gold.
  for (const node of map.nodes) {
    for (const nextId of node.next) {
      const next = map.nodes[nextId];
      const travelled = node.visited && next.visited;
      ctx.strokeStyle = travelled ? 'rgba(242,193,78,0.95)' : 'rgba(150,135,200,0.4)';
      ctx.lineWidth = travelled ? 4 : 2.4;
      ctx.setLineDash(travelled ? [] : [7, 7]);
      ctx.beginPath();
      ctx.moveTo(px(node), py(node));
      ctx.lineTo(px(next), py(next));
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);

  const reachable = new Set(reachableNodes(map, R.nodeId).map((n) => n.id));
  for (const node of map.nodes) {
    const x = px(node);
    const y = py(node);
    const style = ROOM_STYLE[node.type];
    const isHere = R.nodeId === node.id;
    const canGo = reachable.has(node.id);
    const r = node.type === 'boss' ? 30 : 24;
    if (canGo) {
      const pulse = 0.55 + 0.45 * Math.sin(animT * 4.4);
      ctx.strokeStyle = `rgba(255,210,62,${pulse})`;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(x, y, r + 9 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ui.hot.push({ x: x - r - 8, y: y - r - 8, w: (r + 8) * 2, h: (r + 8) * 2, action: `node:${node.id}` });
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 3, x, y, r);
    g.addColorStop(0, node.visited ? '#5d4f8a' : '#453a6b');
    g.addColorStop(1, '#241b40');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = isHere ? '#ffe27a' : canGo ? '#ffd23e' : style.color;
    ctx.lineWidth = isHere || canGo ? 3.4 : 2.2;
    ctx.stroke();
    text(ctx, style.glyph, x, y + 1, node.type === 'boss' ? 30 : 24,
      node.visited && !isHere ? '#9a8fb5' : style.color);
    if (node.cleared && !isHere) {
      text(ctx, '✓', x + r - 2, y - r + 4, 17, '#57cc7a');
    }
    if (isHere) {
      // Rara's marker: a small gold dancer above the room.
      circle(ctx, x, y - r - 16, 7, '#f0bd93');
      ctx.beginPath();
      ctx.moveTo(x - 8, y - r - 2);
      ctx.lineTo(x + 8, y - r - 2);
      ctx.lineTo(x, y - r - 12);
      ctx.closePath();
      ctx.fillStyle = '#c73e4e';
      ctx.fill();
    }
    if (canGo || node.type === 'boss' || node.type === 'stairs') {
      text(ctx, style.label, x, y + r + 15, 14.5, canGo ? '#ffd98a' : PAL.textDim);
    }
  }

  // Legend and run summary on the right.
  const lx = 992;
  panel(ctx, lx, 168, 258, 330, 0.72);
  text(ctx, 'Ruangan Menara', lx + 129, 196, 20, PAL.goldSoft);
  const legend = ['battle', 'elite', 'shop', 'campfire', 'treasure', 'event', 'boss'];
  legend.forEach((type, i) => {
    const style = ROOM_STYLE[type];
    const y = 232 + i * 37;
    ctx.beginPath();
    ctx.arc(lx + 36, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#2c2447';
    ctx.fill();
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, style.glyph, lx + 36, y + 1, 16, style.color);
    text(ctx, style.label, lx + 62, y, 17, PAL.textLight, 'left', 600);
  });
  panel(ctx, 30, 168, 258, 196, 0.72);
  text(ctx, 'Pendakian Rara', 159, 196, 20, PAL.goldSoft);
  const rows = [
    ['HP', `${R.hp} / ${R.maxHp}`],
    ['Emas', `${R.gold}`],
    ['Kartu di dek', `${R.deck.length}`],
    ['Pusaka', `${R.relics.length}`],
    ['Musuh tumbang', `${R.stats.slain}`],
    ['Skor', `${runScore(R, false)}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 52, 232 + i * 23, 16, PAL.textDim, 'left', 600);
    text(ctx, v, 266, 232 + i * 23, 16, PAL.textLight, 'right');
  });

  if (R.message) {
    panel(ctx, W / 2 - 360, 664, 720, 42, 0.85);
    text(ctx, R.message, W / 2, 686, 17.5, PAL.textLight, 'center', 600);
  }
}

// ---- reward, treasure ----------------------------------------------------

function drawReward(ctx, R, ui, animT, treasure = false) {
  const reward = R.reward;
  text(ctx, treasure ? '✦ Peti Pusaka ✦' : 'Kemenangan!', W / 2, 118, 40, PAL.goldSoft);
  const gains = [];
  if (reward.gold) gains.push(`+${reward.gold} emas`);
  if (reward.relic) gains.push(`Pusaka: ${RELICS[reward.relic].name}`);
  text(ctx, gains.join('   ·   '), W / 2, 158, 21, PAL.textLight);
  if (reward.relic) {
    text(ctx, RELICS[reward.relic].desc, W / 2, 188, 17.5, PAL.textDim, 'center', 600);
  }
  if (treasure) {
    // A glowing chest with the relic rising out of it.
    const cx = W / 2;
    const cy = 400;
    const glow = ctx.createRadialGradient(cx, cy - 60, 8, cx, cy - 60, 210);
    glow.addColorStop(0, 'rgba(255,210,62,0.5)');
    glow.addColorStop(1, 'rgba(255,210,62,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 210, cy - 270, 420, 420);
    const bob = Math.sin(animT * 2.4) * 7;
    ctx.beginPath();
    ctx.arc(cx, cy - 118 + bob, 40, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(69,58,107,0.9)';
    ctx.fill();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (reward.relic) text(ctx, RELICS[reward.relic].glyph, cx, cy - 116 + bob, 42, PAL.goldSoft);
    // Chest body and open lid.
    rr(ctx, cx - 110, cy - 40, 220, 96, 12);
    ctx.fillStyle = '#7a4c30';
    ctx.fill();
    ctx.strokeStyle = '#4a2c18';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.save();
    ctx.translate(cx - 110, cy - 40);
    ctx.rotate(-0.62);
    rr(ctx, 0, -44, 220, 46, 12);
    ctx.fillStyle = '#96683f';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(cx - 14, cy - 46, 28, 40);
    circle(ctx, cx, cy - 24, 8, '#8a5a12');
    for (let i = 0; i < 7; i++) {
      circle(ctx, cx - 80 + i * 26, cy - 44 + Math.sin(i * 2.3) * 5, 10, '#ffd23e');
    }
    button(ctx, ui, W / 2 - 130, 540, 260, 58, 'Ambil & Lanjut', 'treasureClaim', { primary: true, size: 21 });
    return;
  }
  text(ctx, 'Pilih satu kartu untuk dekmu', W / 2, 222, 21, PAL.textDim, 'center', 600);
  const cardW = 196;
  const cardH = 274;
  reward.cards.forEach((id, i) => {
    const x = W / 2 + (i - 1) * 248 - cardW / 2;
    const y = 258;
    const hover = ui.mouseX >= x && ui.mouseX <= x + cardW && ui.mouseY >= y && ui.mouseY <= y + cardH;
    drawCard(ctx, { id, up: false }, x, y - (hover ? 14 : 0), cardW, cardH, { hover });
    ui.hot.push({ x, y: y - 14, w: cardW, h: cardH + 14, action: `reward:${i}` });
    text(ctx, String(i + 1), x + cardW / 2, y + cardH + 24, 15, 'rgba(246,236,215,0.65)');
  });
  button(ctx, ui, W / 2 - 110, 592, 220, 52, 'Lewati Kartu', 'skipReward', { size: 19 });
}

// ---- pasar (shop) ----------------------------------------------------------

function drawShop(ctx, R, ui, animT) {
  text(ctx, '◉ Pasar Menara ◉', W / 2, 112, 38, PAL.goldSoft);
  text(ctx, 'Pedagang tua menggelar kartunya di atas tikar. Emasmu: ' + R.gold,
    W / 2, 150, 19, PAL.textDim, 'center', 600);
  const cardW = 168;
  const cardH = 235;
  R.shop.cards.forEach((item, i) => {
    const x = 118 + i * 196;
    const y = 196;
    const afford = R.gold >= item.price;
    const hover = !item.sold && ui.mouseX >= x && ui.mouseX <= x + cardW
      && ui.mouseY >= y && ui.mouseY <= y + cardH;
    drawCard(ctx, { id: item.id, up: false }, x, y - (hover ? 10 : 0), cardW, cardH, {
      hover, dim: item.sold || !afford, affordable: afford,
    });
    if (item.sold) {
      text(ctx, 'TERJUAL', x + cardW / 2, y + cardH / 2, 26, '#ffd98a');
    } else {
      text(ctx, `◉ ${item.price}`, x + cardW / 2, y + cardH + 26, 21,
        afford ? PAL.goldSoft : '#ff8a7a');
      ui.hot.push({ x, y: y - 10, w: cardW, h: cardH + 10, action: `shopCard:${i}` });
    }
  });
  // Relic and card-removal services along the bottom.
  const ry = 500;
  panel(ctx, 118, ry, 500, 118, 0.8);
  if (R.shop.relic) {
    text(ctx, RELICS[R.shop.relic].glyph, 168, ry + 44, 40, PAL.goldSoft);
    text(ctx, RELICS[R.shop.relic].name, 206, ry + 34, 21, PAL.textLight, 'left');
    text(ctx, RELICS[R.shop.relic].desc, 206, ry + 64, 16, PAL.textDim, 'left', 600);
    if (R.shop.relicSold) {
      text(ctx, 'TERJUAL', 500, ry + 44, 22, '#ffd98a');
    } else {
      button(ctx, ui, 452, ry + 66, 140, 42, `Beli ◉ ${R.shop.relicPrice}`, 'shopRelic',
        { size: 17, disabled: R.gold < R.shop.relicPrice });
    }
  } else {
    text(ctx, 'Pusaka sudah habis.', 368, ry + 58, 18, PAL.textDim);
  }
  panel(ctx, 648, ry, 500, 118, 0.8);
  text(ctx, '✂ Buang Satu Kartu', 898, ry + 34, 21, PAL.textLight);
  text(ctx, R.shop.removeUsed
    ? 'Pedagang sudah membantumu sekali.'
    : 'Rampingkan dekmu: buang kartu yang tak lagi berguna.',
  898, ry + 64, 16, PAL.textDim, 'center', 600);
  if (!R.shop.removeUsed) {
    button(ctx, ui, 828, ry + 66, 140, 42, `Buang ◉ 75`, 'shopRemove',
      { size: 17, disabled: R.gold < 75 });
  }
  button(ctx, ui, W / 2 - 120, 644, 240, 54, 'Tinggalkan Pasar', 'leaveShop',
    { primary: true, size: 20 });
}

// ---- api unggun (campfire) -------------------------------------------------

function drawCampfire(ctx, R, ui, animT) {
  if (R.campfireMode === 'upgrade') {
    drawDeckGrid(ctx, R, ui, 'Pilih kartu untuk ditempa (upgrade)', 'upgradeCard',
      (card) => !card.up);
    button(ctx, ui, W / 2 - 100, 648, 200, 50, 'Kembali', 'campfireBack', { size: 18 });
    return;
  }
  text(ctx, '♨ Api Unggun ♨', W / 2, 120, 40, PAL.goldSoft);
  text(ctx, 'Di ceruk menara, api kecil menari. Istirahat, atau tempa kartumu.',
    W / 2, 160, 19, PAL.textDim, 'center', 600);
  // The fire itself, logs and rising sparks.
  const cx = W / 2;
  const cy = 452;
  const glow = ctx.createRadialGradient(cx, cy - 60, 10, cx, cy - 60, 300);
  glow.addColorStop(0, 'rgba(255,160,70,0.5)');
  glow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 300, cy - 360, 600, 480);
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 78, cy + 16);
  ctx.lineTo(cx + 66, cy - 8);
  ctx.moveTo(cx + 78, cy + 16);
  ctx.lineTo(cx - 66, cy - 8);
  ctx.stroke();
  for (const [color, size, sway] of [['#ff6a2a', 92, 0], ['#ff9a3d', 66, 1.4], ['#ffd98a', 40, 2.6]]) {
    const flick = Math.sin(animT * 9 + sway) * 7;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.55, cy + 8);
    ctx.quadraticCurveTo(cx - size * 0.3, cy - size * 0.5, cx + flick, cy - size * 1.5);
    ctx.quadraticCurveTo(cx + size * 0.34, cy - size * 0.5, cx + size * 0.55, cy + 8);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  for (let i = 0; i < 14; i++) {
    const t = (animT * 0.35 + i / 14) % 1;
    const sx = cx + Math.sin(i * 7.3 + animT) * 40 * t;
    const sy = cy - 30 - t * 190;
    ctx.globalAlpha = 1 - t;
    ctx.beginPath();
    ctx.arc(sx, sy, 3 - t * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd98a';
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawHero(ctx, cx - 250, cy + 26, 196, animT, 0);
  const heal = campfireHealAmount(R);
  button(ctx, ui, W / 2 - 330, 540, 300, 62, `Istirahat · Pulih ${heal} HP`, 'rest',
    { primary: true, size: 20 });
  button(ctx, ui, W / 2 + 30, 540, 300, 62, 'Tempa Kartu (Upgrade)', 'upgradeMode',
    { size: 20 });
  text(ctx, `HP sekarang ${R.hp} / ${R.maxHp}`, W / 2, 640, 17, PAL.textDim, 'center', 600);
}

// A grid of the whole deck, for upgrading, removing and just looking.
function drawDeckGrid(ctx, R, ui, title, actionPrefix, selectable = () => true) {
  text(ctx, title, W / 2, 112, 30, PAL.goldSoft);
  const cardW = 128;
  const cardH = 179;
  const perRow = 7;
  const rows = Math.ceil(R.deck.length / perRow);
  const startY = rows > 2 ? 148 : 190;
  R.deck.forEach((card, i) => {
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    const rowCount = Math.min(perRow, R.deck.length - row * perRow);
    const x = W / 2 + (col - (rowCount - 1) / 2) * (cardW + 14) - cardW / 2;
    const y = startY + row * (cardH + 16);
    const can = selectable(card);
    const hover = can && ui.mouseX >= x && ui.mouseX <= x + cardW
      && ui.mouseY >= y && ui.mouseY <= y + cardH;
    drawCard(ctx, card, x, y - (hover ? 8 : 0), cardW, cardH, { hover, dim: !can });
    if (can && actionPrefix) {
      ui.hot.push({ x, y: y - 8, w: cardW, h: cardH + 8, action: `${actionPrefix}:${i}` });
    }
  });
}

// ---- peristiwa (event) -------------------------------------------------------

function drawEvent(ctx, R, ui, animT) {
  const ev = R.event;
  panel(ctx, W / 2 - 380, 150, 760, 420, 0.88);
  text(ctx, '?', W / 2, 206, 44, '#b79ced');
  text(ctx, ev.title, W / 2, 258, 34, PAL.goldSoft);
  const lines = wrapLines(ctx, ev.body, 640, 20, 600);
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, 306 + i * 28, 20, PAL.textLight, 'center', 600);
  });
  if (ev.result) {
    const resultLines = wrapLines(ctx, ev.result, 640, 20, 700);
    resultLines.forEach((line, i) => {
      text(ctx, line, W / 2, 420 + i * 28, 20, '#ffd98a');
    });
    button(ctx, ui, W / 2 - 120, 486, 240, 54, 'Lanjutkan', 'eventContinue',
      { primary: true, size: 20 });
  } else {
    ev.choices.forEach((choice, i) => {
      button(ctx, ui, W / 2 - 300, 408 + i * 72, 600, 58, choice.label,
        `event:${i}`, { size: 19 });
    });
  }
}

// ---- title and run end -------------------------------------------------------

function drawTitle(ctx, R, ui, animT) {
  // The tower itself behind the title: three stacked candis.
  drawHero(ctx, 330, 600, 300, animT, 0);
  text(ctx, 'KARTU TAKDIR', W / 2 + 90, 170, 86, PAL.goldSoft);
  text(ctx, 'Daki menara candi tiga lantai. Susun dekmu, baca niat para penjaga,',
    W / 2 + 90, 232, 21, PAL.textLight, 'center', 600);
  text(ctx, 'dan rebut mahkota Raja Arca di puncak.',
    W / 2 + 90, 262, 21, PAL.textLight, 'center', 600);
  // A fan of the starter cards as a promise of the game.
  const fan = ['tebasan', 'kerisRacun', 'perisai', 'semburanBara', 'hembusan'];
  fan.forEach((id, i) => {
    const x = 560 + i * 118;
    const y = 330 + Math.abs(i - 2) * 16;
    drawCard(ctx, { id, up: i === 3 }, x, y, 132, 185, { angle: (i - 2) * 0.09 });
  });
  button(ctx, ui, W / 2 + 90 - 170, 566, 340, 66, 'Mulai Mendaki', 'start',
    { primary: true, size: 26 });
  text(ctx, 'Klik kartu untuk memainkan · angka 1–9 juga bisa · E akhiri giliran · D lihat dek · M bisu',
    W / 2 + 90, 664, 16.5, PAL.textDim, 'center', 600);
}

function drawEnd(ctx, R, ui, animT, won) {
  if (won) {
    text(ctx, '♛ MAHKOTA DIREBUT ♛', W / 2, 150, 56, PAL.goldSoft);
    text(ctx, 'Raja Arca runtuh jadi debu batu. Rara menari di puncak menara,',
      W / 2, 206, 21, PAL.textLight, 'center', 600);
    text(ctx, 'kartu-kartunya berkilau diterpa fajar.',
      W / 2, 234, 21, PAL.textLight, 'center', 600);
    drawHero(ctx, W / 2 - 230, 560, 270, animT, 0);
  } else {
    text(ctx, 'PENDAKIAN BERAKHIR', W / 2, 150, 52, '#ff8a7a');
    text(ctx, `Rara tumbang di lantai ${R.floor}. Menara menyimpan kartunya,`,
      W / 2, 206, 21, PAL.textLight, 'center', 600);
    text(ctx, 'menunggu penari berikutnya.',
      W / 2, 234, 21, PAL.textLight, 'center', 600);
  }
  const px = won ? W / 2 - 40 : W / 2 - 250;
  panel(ctx, px, 286, 500, 252, 0.85);
  text(ctx, 'Catatan Pendakian', px + 250, 322, 24, PAL.goldSoft);
  const rows = [
    ['Lantai dicapai', `${R.floor} / 3`],
    ['Ruangan dilewati', `${R.stats.rooms}`],
    ['Musuh tumbang', `${R.stats.slain}`],
    ['Jenderal dikalahkan', `${R.stats.elites}`],
    ['Pusaka dikumpulkan', `${R.relics.length}`],
    ['Kartu di dek akhir', `${R.deck.length}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, px + 44, 362 + i * 28, 18, PAL.textDim, 'left', 600);
    text(ctx, v, px + 456, 362 + i * 28, 18, PAL.textLight, 'right');
  });
  text(ctx, `Skor Akhir ${R.finalScore}`, W / 2, 578, 34, PAL.goldSoft);
  text(ctx, scoreRank(R.finalScore, won), W / 2, 616, 21, PAL.textLight, 'center', 600);
  button(ctx, ui, W / 2 - 160, 644, 320, 56, 'Daki Lagi (R)', 'restart',
    { primary: true, size: 22 });
}

// Deck overlay above any screen.
function drawDeckOverlay(ctx, R, ui) {
  ctx.fillStyle = 'rgba(8,4,24,0.78)';
  ctx.fillRect(0, 0, W, H);
  drawDeckGrid(ctx, R, ui, `Dek Rara — ${R.deck.length} kartu`, null);
  button(ctx, ui, W / 2 - 110, 648, 220, 50, 'Tutup (D)', 'closeDeck', { size: 18 });
}

// One frame: backdrop, the current screen, top bar, tooltip.
export function draw(ctx, R, ui, animT) {
  ui.hot = [];
  const mood = R.screen === 'combat' && R.combat && R.combat.isBoss ? 1 : 0;
  drawBackdrop(ctx, animT, mood);
  switch (R.screen) {
    case 'title': drawTitle(ctx, R, ui, animT); break;
    case 'map': drawMap(ctx, R, ui, animT); break;
    case 'combat': drawCombat(ctx, R, ui, animT); break;
    case 'reward': drawReward(ctx, R, ui, animT, false); break;
    case 'treasure': drawReward(ctx, R, ui, animT, true); break;
    case 'shop':
      if (R.shop.removeMode) {
        drawDeckGrid(ctx, R, ui, 'Pilih kartu untuk dibuang (◉ 75)', 'removeCard');
        button(ctx, ui, W / 2 - 100, 648, 200, 50, 'Kembali', 'shopBack', { size: 18 });
      } else {
        drawShop(ctx, R, ui, animT);
      }
      break;
    case 'campfire': drawCampfire(ctx, R, ui, animT); break;
    case 'event': drawEvent(ctx, R, ui, animT); break;
    case 'win': drawEnd(ctx, R, ui, animT, true); break;
    case 'lose': drawEnd(ctx, R, ui, animT, false); break;
    default: break;
  }
  if (R.screen !== 'title') drawTopBar(ctx, R, ui);
  if (R.deckView) drawDeckOverlay(ctx, R, ui);
  drawTooltip(ctx, ui);
}
