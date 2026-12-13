// Kartu Takdir — wiring and the game loop. Screens live in run.js,
// rules in combat.js, drawing in render.js; this file translates
// clicks and keys into actions and keeps the clock. ?shot=1..4 poses
// the deterministic screenshot scenes and signals the driver.

import { H, W } from './config.js';
import { ambientTick, playSound, toggleMute, unlockAudio } from './audio.js';
import { cardDef } from './cards.js';
import { endTurn, playCard, updateCombat } from './combat.js';
import { createInput, hitTest } from './input.js';
import { createUi, draw } from './render.js';
import {
  afterCombat, afterDefeat, backToMap, buyShopCard, buyShopRelic,
  campfireRest, campfireUpgrade, chooseEvent, claimReward, createRun,
  enterNode, removeDeckCard, startClimb,
} from './run.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
const seedParam = Number(params.get('seed') || 0);

let R = createRun(seedParam || 20261213);
if (shot >= 1 && shot <= 4) applyShot(R, shot);
const ui = createUi();
let endTimer = 0; // pause on a won/lost fight before the next screen

// Debug handle for playtesting (state only; the game needs no console).
window.__kartu = R;

function restart() {
  R = createRun((R.seed + 1) >>> 0);
  window.__kartu = R;
  endTimer = 0;
  startClimb(R);
  playSound('shuffle');
}

// Clicking a hand card: self/all cards play at once; a targeted card
// with several living guardians arms targeting until one is clicked.
function clickCard(handIdx) {
  const C = R.combat;
  if (!C || C.phase !== 'player') return;
  const card = C.hand[handIdx];
  if (!card) return;
  if (C.targeted === handIdx) {
    C.targeted = null;
    return;
  }
  const def = cardDef(card);
  const living = C.enemies.filter((e) => !e.dead);
  if (def.target === 'enemy' && living.length > 1) {
    C.targeted = handIdx;
    playSound('cardPlay');
    return;
  }
  const targetIdx = def.target === 'enemy' ? C.enemies.indexOf(living[0]) : -1;
  if (!playCard(R, C, handIdx, targetIdx)) {
    C.log = 'Energi tidak cukup untuk kartu itu.';
    playSound('debuff');
  }
}

function dispatch(action) {
  if (!action) return;
  const [verb, arg] = action.split(':');
  const n = Number(arg);
  switch (verb) {
    case 'start': startClimb(R); playSound('step'); break;
    case 'restart': restart(); break;
    case 'mute': toggleMute(); break;
    case 'deckView': R.deckView = true; break;
    case 'closeDeck': R.deckView = false; break;
    case 'node': {
      const node = R.map.nodes[n];
      playSound('step');
      enterNode(R, node);
      break;
    }
    case 'card': clickCard(n); break;
    case 'enemy': {
      const C = R.combat;
      if (C && C.targeted !== null) {
        if (!playCard(R, C, C.targeted, n)) C.targeted = null;
      }
      break;
    }
    case 'endTurn': if (R.combat) endTurn(R, R.combat); break;
    case 'reward': claimReward(R, R.reward.cards[n]); playSound('coin'); break;
    case 'skipReward': claimReward(R, null); break;
    case 'treasureClaim': claimReward(R, null); playSound('coin'); break;
    case 'shopCard': if (buyShopCard(R, n)) playSound('coin'); break;
    case 'shopRelic': if (buyShopRelic(R)) playSound('power'); break;
    case 'shopRemove': R.shop.removeMode = true; break;
    case 'shopBack': R.shop.removeMode = false; break;
    case 'removeCard': if (removeDeckCard(R, n)) playSound('coin'); break;
    case 'leaveShop': backToMap(R, 'Meninggalkan pasar, kantong lebih ringan.'); break;
    case 'rest': campfireRest(R); playSound('heal'); break;
    case 'upgradeMode': R.campfireMode = 'upgrade'; break;
    case 'campfireBack': R.campfireMode = null; break;
    case 'upgradeCard': if (campfireUpgrade(R, n)) playSound('power'); break;
    case 'event': chooseEvent(R, n); playSound('step'); break;
    case 'eventContinue':
      R.event = null;
      backToMap(R, 'Peristiwa berlalu. Pendakian berlanjut.');
      break;
    default: break;
  }
}

createInput(canvas, {
  onMove(x, y) {
    ui.mouseX = x;
    ui.mouseY = y;
  },
  onClick(x, y, rightButton) {
    unlockAudio();
    if (R.frozen) return;
    if (rightButton) {
      if (R.combat) R.combat.targeted = null;
      return;
    }
    dispatch(hitTest(ui, x, y));
  },
  onKey(code) {
    unlockAudio();
    if (R.frozen) return;
    if (code === 'KeyM') { toggleMute(); return; }
    if (code === 'KeyD') { R.deckView = !R.deckView; return; }
    if (code === 'Escape') {
      if (R.deckView) R.deckView = false;
      else if (R.combat) R.combat.targeted = null;
      return;
    }
    if (R.screen === 'title' && (code === 'Enter' || code === 'Space')) {
      dispatch('start');
      return;
    }
    if ((R.screen === 'win' || R.screen === 'lose') && code === 'KeyR') {
      restart();
      return;
    }
    if (R.screen === 'combat') {
      if (code.startsWith('Digit')) {
        const idx = Number(code.slice(5)) - 1;
        if (idx >= 0 && idx < 9) clickCard(idx);
      } else if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
        dispatch('endTurn');
      }
    }
    if (R.screen === 'reward' && code.startsWith('Digit')) {
      const idx = Number(code.slice(5)) - 1;
      if (idx >= 0 && idx < R.reward.cards.length) dispatch(`reward:${idx}`);
    }
  },
});

let last = performance.now();
let animT = shot ? 2.35 : 0; // fixed clock for screenshot scenes
let statusT = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!R.frozen) {
    animT += dt;
    ambientTick(dt);
    if (R.screen === 'combat' && R.combat) {
      updateCombat(R, R.combat, dt);
      for (const name of R.combat.events) playSound(name);
      R.combat.events = [];
      // Let the last guardian fall (or Rara) before changing screens.
      if (R.combat.phase === 'won' || R.combat.phase === 'lost') {
        endTimer += dt;
        if (endTimer > 1.05) {
          endTimer = 0;
          if (R.combat.phase === 'won') afterCombat(R);
          else afterDefeat(R);
        }
      } else {
        endTimer = 0;
      }
    }
    statusT -= dt;
    if (status && statusT <= 0) {
      statusT = 1;
      status.textContent = R.screen === 'combat' && R.combat
        ? `Bertarung di lantai ${R.floor}. HP ${R.hp} dari ${R.maxHp}. Energi ${R.combat.energy}.`
        : `Kartu Takdir, lantai ${R.floor}. HP ${R.hp} dari ${R.maxHp}, emas ${R.gold}.`;
    }
  }
  draw(ctx, R, ui, animT);
  if (shot && !window.__shotReady) {
    requestAnimationFrame(() => {
      draw(ctx, R, ui, animT);
      window.__shotReady = true;
    });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
