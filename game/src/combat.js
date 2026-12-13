// Kartu Takdir — turn-based card combat. Rara plays cards with energy,
// enemies telegraph their intent a turn ahead, and statuses (Racun,
// Lemah, Rentan, Kuat, Lincah) bend the numbers. Enemy turns run through
// a timed queue so each guardian acts in view, one after another.

import { RUN } from './config.js';
import { cardCost, cardFx, cardDef } from './cards.js';
import { enemyDef } from './enemies.js';
import { pickWeighted, randInt, shuffle } from './random.js';

function blankStatuses() {
  return { poison: 0, weak: 0, vuln: 0, strength: 0, dexterity: 0 };
}

// Open a fight: shuffle the deck into the draw pile, wake the guardians
// with their first intents showing, and let relics speak first.
export function createCombat(R, enemyIds, opts = {}) {
  const C = {
    enemies: enemyIds.map((id, i) => spawnEnemy(R, id, i)),
    drawPile: shuffle(R.rng, R.deck.slice()),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 0,
    maxEnergy: RUN.energyPerTurn,
    turn: 0,
    phase: 'player',
    heroBlock: 0,
    heroFlash: 0,
    heroStatuses: blankStatuses(),
    powers: [],
    queue: [],
    floaters: [],
    events: [],
    targeted: null,
    shake: 0,
    log: opts.log || 'Penjaga menara menghadang!',
    isElite: !!opts.isElite,
    isBoss: !!opts.isBoss,
    goldReward: 0,
    slain: 0,
  };
  for (const e of C.enemies) {
    C.goldReward += randInt(R.rng, e.def.gold[0], e.def.gold[1]);
  }
  if (R.relics.includes('perisaiBulan')) C.heroBlock += 6;
  if (R.relics.includes('kerisPusaka')) C.heroStatuses.strength += 1;
  if (R.relics.includes('selendangAngin')) C.heroStatuses.dexterity += 1;
  if (R.relics.includes('jimatApi')) {
    for (const e of C.enemies) e.statuses.poison += 2;
  }
  for (const e of C.enemies) chooseIntent(R, C, e);
  startPlayerTurn(R, C, true);
  return C;
}

function spawnEnemy(R, id, slot) {
  const def = enemyDef(id);
  const hp = randInt(R.rng, def.hp[0], def.hp[1]);
  return {
    id, def, slot,
    name: def.name,
    hp, maxHp: hp,
    block: 0,
    statuses: blankStatuses(),
    intent: null,
    forcedNext: null,
    moveUses: {},
    lastMoves: [],
    flash: 0,
    lunge: 0,
    dead: false,
    deathT: 0,
  };
}

// Roll the enemy's next move from its pattern: weighted, capped uses,
// never the same move three turns running. A charge forces its follow-up.
export function chooseIntent(R, C, enemy) {
  if (enemy.forcedNext) {
    enemy.intent = enemy.forcedNext;
    enemy.forcedNext = null;
    return;
  }
  const options = enemy.def.moves
    .map((move, i) => [i, move])
    .filter(([, move]) => {
      if (move.maxUses && (enemy.moveUses[move.label] || 0) >= move.maxUses) return false;
      const last = enemy.lastMoves;
      if (last.length >= 2 && last[last.length - 1] === move.label
        && last[last.length - 2] === move.label) return false;
      return true;
    })
    .map(([i, move]) => [i, move.weight || 1]);
  const idx = pickWeighted(R.rng, options.length ? options : [[0, 1]]);
  enemy.intent = enemy.def.moves[idx];
}

// What the intent bubble promises: damage per hit after Kuat and Lemah,
// so the number over the enemy's head is the number that will land.
export function intentDamage(enemy) {
  const move = enemy.intent;
  if (!move || !move.dmg) return 0;
  let dmg = move.dmg + enemy.statuses.strength;
  if (enemy.statuses.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

function floater(C, who, text, color) {
  C.floaters.push({ who, text, color, t: 0, life: 1.15, drift: (C.floaters.length % 5 - 2) * 9 });
}

export function drawCards(R, C, count) {
  for (let i = 0; i < count; i++) {
    if (C.drawPile.length === 0) {
      if (C.discardPile.length === 0) return;
      C.drawPile = shuffle(R.rng, C.discardPile);
      C.discardPile = [];
      C.events.push('shuffle');
    }
    if (C.hand.length >= 10) return;
    C.hand.push(C.drawPile.pop());
  }
}

// A fresh player turn: block falls away, racun bites, energy refills,
// powers tick, and a new hand is drawn.
export function startPlayerTurn(R, C, first = false) {
  C.turn++;
  C.phase = 'player';
  C.heroBlock = 0;
  if (C.heroStatuses.poison > 0) {
    hurtHero(R, C, C.heroStatuses.poison, true);
    C.heroStatuses.poison--;
    if (C.phase === 'lost') return;
  }
  C.energy = C.maxEnergy + (first && R.relics.includes('tandukPerang') ? 1 : 0);
  for (const power of C.powers) {
    if (power.kind === 'strengthPerTurn') C.heroStatuses.strength += power.amount;
  }
  const draw = RUN.handSize + (first && R.relics.includes('mataElang') ? 1 : 0);
  drawCards(R, C, draw);
  C.log = first ? C.log : `Giliran ${C.turn} — mainkan kartumu.`;
}

export function canPlay(C, card) {
  return C.phase === 'player' && cardCost(card) <= C.energy;
}

// Damage into an enemy: Rentan amplifies, Blok absorbs, the rest lands.
function hurtEnemy(R, C, enemy, raw, ignoreBlock = false) {
  if (enemy.dead) return 0;
  let dmg = raw;
  if (!ignoreBlock && enemy.statuses.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (!ignoreBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, dmg);
    enemy.block -= absorbed;
    dealt = dmg - absorbed;
    if (absorbed > 0) floater(C, enemy.slot, `Blok ${absorbed}`, '#7fd4ff');
  }
  enemy.hp -= dealt;
  enemy.flash = 1;
  if (dealt > 0) floater(C, enemy.slot, `-${dealt}`, '#ff8a7a');
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0;
    enemy.dead = true;
    enemy.deathT = 0;
    C.slain++;
    C.events.push('enemyDown');
    floater(C, enemy.slot, 'Tumbang!', '#ffd98a');
  }
  if (C.enemies.every((e) => e.dead)) {
    C.phase = 'won';
    C.queue = [];
    C.events.push('victory');
  }
  return dealt;
}

// Damage into Rara: her Blok absorbs first, Rentan amplifies attacks.
function hurtHero(R, C, raw, ignoreBlock = false) {
  let dmg = raw;
  if (!ignoreBlock && C.heroStatuses.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (!ignoreBlock && C.heroBlock > 0) {
    const absorbed = Math.min(C.heroBlock, dmg);
    C.heroBlock -= absorbed;
    dealt = dmg - absorbed;
    if (absorbed > 0) {
      floater(C, 'hero', `Blok ${absorbed}`, '#7fd4ff');
      C.events.push('block');
    }
  }
  R.hp -= dealt;
  if (dealt > 0) {
    floater(C, 'hero', `-${dealt}`, '#ff5d5d');
    C.shake = Math.min(1, C.shake + 0.55);
    C.heroFlash = 1;
    C.events.push('heroHurt');
  }
  if (R.hp <= 0) {
    R.hp = 0;
    C.phase = 'lost';
    C.queue = [];
    C.events.push('defeat');
  }
  return dealt;
}

function gainBlock(C, amount) {
  const total = amount + C.heroStatuses.dexterity;
  C.heroBlock += total;
  floater(C, 'hero', `+${total} Blok`, '#7fd4ff');
  C.events.push('block');
}

// Play the hand card at handIdx onto targetIdx (ignored for self/all
// cards). Returns false when the card cannot be played right now.
export function playCard(R, C, handIdx, targetIdx = -1) {
  const card = C.hand[handIdx];
  if (!card || !canPlay(C, card)) return false;
  const def = cardDef(card);
  const fx = cardFx(card);
  const targets = def.target === 'all'
    ? C.enemies.filter((e) => !e.dead)
    : def.target === 'enemy'
      ? [C.enemies[targetIdx]].filter((e) => e && !e.dead)
      : [];
  if (def.target === 'enemy' && targets.length === 0) return false;

  C.energy -= cardCost(card);
  C.hand.splice(handIdx, 1);
  C.targeted = null;
  C.events.push(def.kind === 'attack' ? 'slash' : 'cardPlay');
  C.log = `Rara memainkan ${def.name}${card.up ? '+' : ''}.`;

  if (fx.dmg) {
    for (const enemy of targets) {
      const hits = fx.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = fx.dmg + C.heroStatuses.strength;
        if (fx.bonusVsPoisoned && enemy.statuses.poison > 0) dmg += fx.bonusVsPoisoned;
        if (C.heroStatuses.weak > 0) dmg = Math.floor(dmg * 0.75);
        hurtEnemy(R, C, enemy, Math.max(0, dmg));
      }
    }
  }
  for (const enemy of targets) {
    if (fx.poison) {
      enemy.statuses.poison += fx.poison;
      floater(C, enemy.slot, `Racun ${fx.poison}`, '#9be15d');
    }
    if (fx.weak) {
      enemy.statuses.weak += fx.weak;
      floater(C, enemy.slot, `Lemah ${fx.weak}`, '#b79ced');
    }
    if (fx.vuln) {
      enemy.statuses.vuln += fx.vuln;
      floater(C, enemy.slot, `Rentan ${fx.vuln}`, '#ffb35e');
    }
  }
  if (fx.block) gainBlock(C, fx.block);
  if (fx.draw) drawCards(R, C, fx.draw);
  if (fx.energy) {
    C.energy += fx.energy;
    floater(C, 'hero', `+${fx.energy} Energi`, '#ffd98a');
  }
  if (fx.heal) {
    R.hp = Math.min(R.maxHp, R.hp + fx.heal);
    floater(C, 'hero', `+${fx.heal} HP`, '#57cc7a');
    C.events.push('heal');
  }
  if (fx.strength) {
    C.heroStatuses.strength += fx.strength;
    floater(C, 'hero', `+${fx.strength} Kuat`, '#ffab5e');
  }
  if (fx.dexterity) {
    C.heroStatuses.dexterity += fx.dexterity;
    floater(C, 'hero', `+${fx.dexterity} Lincah`, '#7fd4ff');
  }
  if (fx.power) {
    C.powers.push({ ...fx.power });
    floater(C, 'hero', def.name, '#b79ced');
    C.events.push('power');
  }

  if (def.kind !== 'power') {
    if (fx.exhaust) C.exhaustPile.push(card);
    else C.discardPile.push(card);
  }
  return true;
}

// End the player turn: leftover hand discards, end-of-turn powers bite,
// then each living guardian acts on its shown intent, one beat apart.
export function endTurn(R, C) {
  if (C.phase !== 'player') return;
  C.phase = 'enemy';
  C.targeted = null;
  C.discardPile.push(...C.hand);
  C.hand = [];
  for (const power of C.powers) {
    if (power.kind === 'poisonAllPerTurn') {
      for (const e of C.enemies) if (!e.dead) e.statuses.poison += power.amount;
    }
  }
  if (C.heroStatuses.weak > 0) C.heroStatuses.weak--;
  if (C.heroStatuses.vuln > 0) C.heroStatuses.vuln--;
  C.log = 'Para penjaga bergerak…';

  let delay = 0.45;
  for (const enemy of C.enemies) {
    if (enemy.dead) continue;
    C.queue.push({ t: delay, fn: () => enemyAct(R, C, enemy) });
    delay += 0.85;
  }
  C.queue.push({
    t: delay + 0.15,
    fn: () => {
      if (C.phase === 'enemy') startPlayerTurn(R, C);
    },
  });
}

// One guardian's move: racun ticks first, then the intent lands, then
// the next intent is rolled and shown for the coming turn.
function enemyAct(R, C, enemy) {
  if (enemy.dead || C.phase === 'won' || C.phase === 'lost') return;
  enemy.block = 0;
  if (enemy.statuses.poison > 0) {
    hurtEnemy(R, C, enemy, enemy.statuses.poison, true);
    enemy.statuses.poison--;
    if (enemy.dead) return;
  }
  const move = enemy.intent;
  enemy.moveUses[move.label] = (enemy.moveUses[move.label] || 0) + 1;
  enemy.lastMoves.push(move.label);
  enemy.lunge = 1;
  C.log = `${enemy.name}: ${move.label}!`;

  if (move.kind === 'attack' || move.kind === 'steal') {
    const hits = move.hits || 1;
    for (let h = 0; h < hits; h++) {
      hurtHero(R, C, intentDamage(enemy));
      if (C.phase === 'lost') return;
    }
    if (move.poison) {
      C.heroStatuses.poison += move.poison;
      floater(C, 'hero', `Racun ${move.poison}`, '#9be15d');
    }
    if (move.healSelf) healEnemy(C, enemy, move.healSelf);
    if (move.kind === 'steal' && move.gold) {
      const taken = Math.min(R.gold, move.gold);
      R.gold -= taken;
      if (taken > 0) {
        floater(C, 'hero', `-${taken} emas`, '#f2c14e');
        C.events.push('coin');
      }
    }
  } else if (move.kind === 'defend') {
    enemy.block += move.block || 0;
    floater(C, enemy.slot, `+${move.block} Blok`, '#7fd4ff');
    if (move.strength) enemy.statuses.strength += move.strength;
    C.events.push('block');
  } else if (move.kind === 'buff') {
    enemy.statuses.strength += move.strength || 0;
    floater(C, enemy.slot, `+${move.strength} Kuat`, '#ffab5e');
    C.events.push('power');
  } else if (move.kind === 'debuff') {
    if (move.weak) C.heroStatuses.weak += move.weak;
    if (move.vuln) C.heroStatuses.vuln += move.vuln;
    if (move.poison) C.heroStatuses.poison += move.poison;
    floater(C, 'hero', move.label, '#b79ced');
    C.events.push('debuff');
  } else if (move.kind === 'heal') {
    healEnemy(C, enemy, move.amount || 0);
  } else if (move.kind === 'charge') {
    enemy.forcedNext = move.next;
    floater(C, enemy.slot, 'Bara terkumpul…', '#ff8a3d');
    C.events.push('charge');
  }

  if (enemy.statuses.weak > 0) enemy.statuses.weak--;
  if (enemy.statuses.vuln > 0) enemy.statuses.vuln--;
  chooseIntent(R, C, enemy);
}

function healEnemy(C, enemy, amount) {
  const healed = Math.min(enemy.maxHp - enemy.hp, amount);
  enemy.hp += healed;
  if (healed > 0) floater(C, enemy.slot, `+${healed} HP`, '#57cc7a');
  C.events.push('heal');
}

// Advance timers: the enemy queue, floating numbers, hit flashes.
export function updateCombat(R, C, dt) {
  for (const step of C.queue) step.t -= dt;
  while (C.queue.length && C.queue[0].t <= 0) {
    const step = C.queue.shift();
    step.fn();
    if (C.phase === 'won' || C.phase === 'lost') {
      C.queue = [];
      break;
    }
  }
  for (const f of C.floaters) f.t += dt;
  C.floaters = C.floaters.filter((f) => f.t < f.life);
  for (const e of C.enemies) {
    e.flash = Math.max(0, e.flash - dt * 3.2);
    e.lunge = Math.max(0, e.lunge - dt * 2.6);
    if (e.dead) e.deathT += dt;
  }
  C.shake = Math.max(0, C.shake - dt * 2.4);
  C.heroFlash = Math.max(0, (C.heroFlash || 0) - dt * 3.2);
}
