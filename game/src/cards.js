// Kartu Takdir — the card catalogue. Every card is data: cost, kind,
// rarity and an fx bag of effect numbers; the rules text is generated
// from those numbers, so an upgraded card always tells the truth.
// `up` overrides fx fields (and sometimes cost) for the campfire upgrade.

export const CARDS = {
  // ---- starter deck -------------------------------------------------
  tebasan: {
    name: 'Tebasan Keris', kind: 'attack', rarity: 'starter', cost: 1,
    target: 'enemy', art: 'keris', fx: { dmg: 6 }, up: { dmg: 9 },
  },
  perisai: {
    name: 'Perisai Anyaman', kind: 'skill', rarity: 'starter', cost: 1,
    target: 'self', art: 'shield', fx: { block: 5 }, up: { block: 8 },
  },
  hembusan: {
    name: 'Hembusan Angin', kind: 'skill', rarity: 'starter', cost: 0,
    target: 'self', art: 'wind', fx: { draw: 1 }, up: { draw: 2 },
  },

  // ---- common -------------------------------------------------------
  tombak: {
    name: 'Tusukan Tombak', kind: 'attack', rarity: 'common', cost: 1,
    target: 'enemy', art: 'spear', fx: { dmg: 8 }, up: { dmg: 11 },
  },
  hujanPanah: {
    name: 'Hujan Panah', kind: 'attack', rarity: 'common', cost: 1,
    target: 'all', art: 'arrows', fx: { dmg: 4 }, up: { dmg: 6 },
  },
  kerisRacun: {
    name: 'Keris Beracun', kind: 'attack', rarity: 'common', cost: 1,
    target: 'enemy', art: 'poisonBlade', fx: { dmg: 4, poison: 3 },
    up: { dmg: 6, poison: 4 },
  },
  tariPedang: {
    name: 'Tari Pedang', kind: 'attack', rarity: 'common', cost: 1,
    target: 'enemy', art: 'twinBlades', fx: { dmg: 3, hits: 2 },
    up: { dmg: 4, hits: 2 },
  },
  dindingBatu: {
    name: 'Dinding Batu', kind: 'skill', rarity: 'common', cost: 2,
    target: 'self', art: 'wall', fx: { block: 11 }, up: { block: 15 },
  },
  langkahAngin: {
    name: 'Langkah Angin', kind: 'skill', rarity: 'common', cost: 1,
    target: 'self', art: 'step', fx: { block: 4, draw: 1 },
    up: { block: 6, draw: 1 },
  },
  jamuPahit: {
    name: 'Jamu Pahit', kind: 'skill', rarity: 'common', cost: 1,
    target: 'enemy', art: 'potion', fx: { poison: 5 }, up: { poison: 7 },
  },
  sapuanSapu: {
    name: 'Sapuan Lidi', kind: 'attack', rarity: 'common', cost: 0,
    target: 'enemy', art: 'broom', fx: { dmg: 3 }, up: { dmg: 5 },
  },

  // ---- uncommon -----------------------------------------------------
  semburanBara: {
    name: 'Semburan Bara', kind: 'attack', rarity: 'uncommon', cost: 2,
    target: 'enemy', art: 'flame', fx: { dmg: 14 }, up: { dmg: 19 },
  },
  pukulanGamelan: {
    name: 'Pukulan Gamelan', kind: 'attack', rarity: 'uncommon', cost: 2,
    target: 'enemy', art: 'gong', fx: { dmg: 10, weak: 2 },
    up: { dmg: 13, weak: 2 },
  },
  sayatanBulan: {
    name: 'Sayatan Bulan', kind: 'attack', rarity: 'uncommon', cost: 0,
    target: 'enemy', art: 'moonBlade', fx: { dmg: 3, draw: 1 },
    up: { dmg: 5, draw: 1 },
  },
  tikamanBayangan: {
    name: 'Tikaman Bayangan', kind: 'attack', rarity: 'uncommon', cost: 1,
    target: 'enemy', art: 'shadow', fx: { dmg: 7, bonusVsPoisoned: 6 },
    up: { dmg: 9, bonusVsPoisoned: 8 },
  },
  kabutPagi: {
    name: 'Kabut Pagi', kind: 'skill', rarity: 'uncommon', cost: 1,
    target: 'all', art: 'mist', fx: { weak: 2 }, up: { weak: 3 },
  },
  mantraPelindung: {
    name: 'Mantra Pelindung', kind: 'skill', rarity: 'uncommon', cost: 1,
    target: 'self', art: 'ward', fx: { block: 9, exhaust: true },
    up: { block: 13, exhaust: true },
  },
  seduhJamu: {
    name: 'Seduh Jamu', kind: 'skill', rarity: 'uncommon', cost: 0,
    target: 'self', art: 'cup', fx: { heal: 4, exhaust: true },
    up: { heal: 7, exhaust: true },
  },
  racunMeresap: {
    name: 'Racun Meresap', kind: 'power', rarity: 'uncommon', cost: 1,
    target: 'self', art: 'venom', fx: { power: { kind: 'poisonAllPerTurn', amount: 1 } },
    up: { power: { kind: 'poisonAllPerTurn', amount: 2 } },
  },
  kudaKuda: {
    name: 'Kuda-Kuda Baja', kind: 'skill', rarity: 'uncommon', cost: 1,
    target: 'self', art: 'stance', fx: { block: 6, dexterity: 1, exhaust: true },
    up: { block: 8, dexterity: 1, exhaust: true },
  },

  // ---- rare ---------------------------------------------------------
  ledakanMeriam: {
    name: 'Ledakan Meriam', kind: 'attack', rarity: 'rare', cost: 3,
    target: 'enemy', art: 'cannon', fx: { dmg: 26 }, up: { dmg: 34 },
  },
  tarianKabut: {
    name: 'Tarian Kabut', kind: 'skill', rarity: 'rare', cost: 2,
    target: 'self', art: 'dance', fx: { block: 10, draw: 2 },
    up: { block: 13, draw: 2 },
  },
  semangatLeluhur: {
    name: 'Semangat Leluhur', kind: 'power', rarity: 'rare', cost: 1,
    target: 'self', art: 'ancestor', fx: { strength: 2 },
    up: { strength: 3 },
  },
  kulitBatu: {
    name: 'Kulit Batu', kind: 'power', rarity: 'rare', cost: 1,
    target: 'self', art: 'stoneSkin', fx: { dexterity: 2 },
    up: { dexterity: 3 },
  },
  apiAbadi: {
    name: 'Api Abadi', kind: 'power', rarity: 'rare', cost: 2,
    target: 'self', art: 'eternalFlame',
    fx: { power: { kind: 'strengthPerTurn', amount: 1 } },
    up: { cost: 1, power: { kind: 'strengthPerTurn', amount: 1 } },
  },
  panenRaya: {
    name: 'Panen Raya', kind: 'skill', rarity: 'rare', cost: 1,
    target: 'self', art: 'harvest', fx: { energy: 2, draw: 1, exhaust: true },
    up: { energy: 2, draw: 2, exhaust: true },
  },
  badaiKeris: {
    name: 'Badai Keris', kind: 'attack', rarity: 'rare', cost: 2,
    target: 'all', art: 'storm', fx: { dmg: 8, vuln: 1 },
    up: { dmg: 11, vuln: 1 },
  },
};

// The deck Rara carries through the gerbang: five keris cuts, four woven
// shields and one breath of wind to keep the hand moving.
export const STARTER_DECK = [
  'tebasan', 'tebasan', 'tebasan', 'tebasan', 'tebasan',
  'perisai', 'perisai', 'perisai', 'perisai',
  'hembusan',
];

// Cards that can appear as fight rewards and shop stock, by rarity.
export function rewardPool() {
  const pool = { common: [], uncommon: [], rare: [] };
  for (const [id, def] of Object.entries(CARDS)) {
    if (pool[def.rarity]) pool[def.rarity].push(id);
  }
  return pool;
}

let nextUid = 1;

// A physical card in a deck: which catalogue entry, whether the campfire
// upgraded it, and a stable id so animations can track it.
export function makeCard(id, up = false) {
  return { id, up, uid: nextUid++ };
}

export function cardDef(card) {
  return CARDS[card.id];
}

// The numbers a card actually plays with: base fx, or the upgraded merge.
export function cardFx(card) {
  const def = CARDS[card.id];
  return card.up ? { ...def.fx, ...def.up } : def.fx;
}

export function cardCost(card) {
  const def = CARDS[card.id];
  return card.up && def.up.cost !== undefined ? def.up.cost : def.cost;
}

export function cardName(card) {
  return CARDS[card.id].name + (card.up ? '+' : '');
}

// Rules text built from the fx numbers, one short clause per effect, so
// the card face never disagrees with what playing it does.
export function cardText(card) {
  const def = CARDS[card.id];
  const fx = cardFx(card);
  const parts = [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    const who = def.target === 'all' ? ' ke SEMUA musuh' : '';
    parts.push(hits > 1
      ? `Serang ${fx.dmg} × ${hits} kali${who}.`
      : `Serang ${fx.dmg}${who}.`);
  }
  if (fx.bonusVsPoisoned) parts.push(`+${fx.bonusVsPoisoned} jika musuh beracun.`);
  if (fx.block) parts.push(`Dapat ${fx.block} Blok.`);
  if (fx.poison) parts.push(def.target === 'all'
    ? `SEMUA musuh kena ${fx.poison} Racun.`
    : `Musuh kena ${fx.poison} Racun.`);
  if (fx.weak) parts.push(def.target === 'all'
    ? `SEMUA musuh ${fx.weak} Lemah.`
    : `Musuh ${fx.weak} Lemah.`);
  if (fx.vuln) parts.push(def.target === 'all'
    ? `SEMUA musuh ${fx.vuln} Rentan.`
    : `Musuh ${fx.vuln} Rentan.`);
  if (fx.draw) parts.push(`Ambil ${fx.draw} kartu.`);
  if (fx.energy) parts.push(`Dapat ${fx.energy} Energi.`);
  if (fx.heal) parts.push(`Pulih ${fx.heal} HP.`);
  if (fx.strength) parts.push(`Dapat ${fx.strength} Kuat.`);
  if (fx.dexterity) parts.push(`Dapat ${fx.dexterity} Lincah.`);
  if (fx.power) {
    if (fx.power.kind === 'strengthPerTurn') {
      parts.push(`Tiap giliran: +${fx.power.amount} Kuat.`);
    } else if (fx.power.kind === 'poisonAllPerTurn') {
      parts.push(`Akhir giliran: SEMUA musuh +${fx.power.amount} Racun.`);
    }
  }
  if (fx.exhaust) parts.push('Musnah.');
  return parts.join(' ');
}

// Shop price by rarity, with a little wobble rolled per visit.
export function cardPrice(cardId, rng) {
  const base = { common: 45, uncommon: 75, rare: 150 }[CARDS[cardId].rarity] || 50;
  return Math.round(base * (0.9 + rng() * 0.25));
}
