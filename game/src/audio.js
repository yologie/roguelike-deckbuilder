// Kartu Takdir — every sound is synthesised live: gamelan-flavoured
// plucks on a pelog-ish scale, keris whooshes, gong thuds and coin
// pings. No audio files, nothing loaded; the context wakes on the
// first click or key, as browsers require.

let ctx = null;
let master = null;
let muted = false;
let ambientTimer = 0;

// A pelog-flavoured scale around A: the tower hums in these notes.
const SCALE = [220, 246.9, 277.2, 329.6, 370, 440, 493.9, 554.4, 659.3];

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, { type = 'sine', dur = 0.3, gain = 0.2, at = 0, slide = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A metallophone pluck: bright fundamental, fast decay, faint overtone.
function pluck(noteIndex, at = 0, gain = 0.16) {
  const freq = SCALE[noteIndex % SCALE.length] * (noteIndex >= SCALE.length ? 2 : 1);
  tone(freq, { type: 'triangle', dur: 0.9, gain, at });
  tone(freq * 2.76, { type: 'sine', dur: 0.35, gain: gain * 0.35, at });
}

function noiseBurst({ dur = 0.18, gain = 0.2, freq = 900, q = 1, at = 0, sweepTo = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

// The named sounds combat and the screens ask for.
export function playSound(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'cardPlay':
      noiseBurst({ dur: 0.16, gain: 0.12, freq: 1400, sweepTo: 2600, q: 2 });
      pluck(4, 0.02, 0.08);
      break;
    case 'slash':
      noiseBurst({ dur: 0.14, gain: 0.22, freq: 3200, sweepTo: 700, q: 1.4 });
      tone(180, { type: 'sawtooth', dur: 0.12, gain: 0.06, slide: -90 });
      break;
    case 'block':
      tone(520, { type: 'square', dur: 0.09, gain: 0.05 });
      noiseBurst({ dur: 0.08, gain: 0.08, freq: 700, q: 3 });
      break;
    case 'heroHurt':
      tone(140, { type: 'sawtooth', dur: 0.22, gain: 0.14, slide: -60 });
      noiseBurst({ dur: 0.15, gain: 0.14, freq: 500, q: 1 });
      break;
    case 'enemyDown':
      tone(98, { type: 'sine', dur: 0.7, gain: 0.3, slide: -30 });
      noiseBurst({ dur: 0.4, gain: 0.16, freq: 300, sweepTo: 90, q: 0.8 });
      pluck(2, 0.08, 0.12);
      break;
    case 'coin':
      tone(1320, { dur: 0.12, gain: 0.1 });
      tone(1760, { dur: 0.2, gain: 0.1, at: 0.07 });
      break;
    case 'heal':
      pluck(3, 0, 0.1); pluck(5, 0.12, 0.1); pluck(7, 0.24, 0.12);
      break;
    case 'power':
      tone(440, { type: 'triangle', dur: 0.5, gain: 0.12, slide: 220 });
      pluck(6, 0.05, 0.1);
      break;
    case 'debuff':
      tone(330, { type: 'triangle', dur: 0.4, gain: 0.1, slide: -140 });
      break;
    case 'charge':
      tone(110, { type: 'sawtooth', dur: 0.6, gain: 0.08, slide: 160 });
      break;
    case 'shuffle':
      noiseBurst({ dur: 0.25, gain: 0.07, freq: 2000, sweepTo: 1200, q: 1 });
      break;
    case 'step':
      pluck(1 + Math.floor(Math.random() * 4), 0, 0.07);
      break;
    case 'victory':
      [0, 2, 4, 5, 7, 9].forEach((n, i) => pluck(n, i * 0.13, 0.16));
      tone(98, { type: 'sine', dur: 1.6, gain: 0.22, at: 0.1 });
      break;
    case 'defeat':
      [5, 4, 2, 0].forEach((n, i) => pluck(n, i * 0.22, 0.14));
      tone(73, { type: 'sine', dur: 1.8, gain: 0.2, at: 0.2 });
      break;
    default:
      break;
  }
}

// Sparse ambient plucks while the tower is quiet; called from the loop.
export function ambientTick(dt) {
  if (!ctx || muted) return;
  ambientTimer -= dt;
  if (ambientTimer <= 0) {
    ambientTimer = 2.6 + Math.random() * 3.4;
    pluck(Math.floor(Math.random() * SCALE.length), 0, 0.045);
    if (Math.random() < 0.35) {
      pluck(Math.floor(Math.random() * SCALE.length), 0.45, 0.035);
    }
  }
}
