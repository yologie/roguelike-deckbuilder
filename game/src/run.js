// Kartu Takdir — one climb of the tower. The run owns Rara's health,
// gold, deck and relics, walks her across each floor's map, and turns
// cleared rooms into rewards: a card chosen from three, a relic from a
// peti pusaka, a rest or an upgrade at the api unggun.

import { RUN } from './config.js';
import { STARTER_DECK, cardPrice, makeCard, rewardPool } from './cards.js';
import { createCombat } from './combat.js';
import { ELITES, ENCOUNTERS } from './enemies.js';
import { generateFloor } from './map.js';
import { childSeed, makeRng, pick, pickWeighted, randInt, sample } from './random.js';

// Relics: small permanent bends in the rules, shown along the top bar.
export const RELICS = {
  perisaiBulan: { name: 'Perisai Bulan', glyph: '☾', desc: 'Awal pertarungan: +6 Blok.' },
  kerisPusaka: { name: 'Keris Pusaka', glyph: '†', desc: 'Awal pertarungan: +1 Kuat.' },
  tandukPerang: { name: 'Tanduk Perang', glyph: '♆', desc: 'Giliran pertama: +1 Energi.' },
  mataElang: { name: 'Mata Elang', glyph: '◎', desc: 'Giliran pertama: ambil +1 kartu.' },
  kendiAir: { name: 'Kendi Air Suci', glyph: '⚱', desc: 'Sesudah menang: pulih 3 HP.' },
  kantongEmas: { name: 'Kantong Emas', glyph: '◉', desc: 'Emas dari musuh +25%.' },
  jimatApi: { name: 'Jimat Api', glyph: '♨', desc: 'Musuh mulai dengan 2 Racun.' },
  selendangAngin: { name: 'Selendang Angin', glyph: '≋', desc: 'Awal pertarungan: +1 Lincah.' },
  batuAkik: { name: 'Batu Akik Merah', glyph: '◆', desc: '+10 HP maksimum, langsung pulih 10.' },
  loncengPerak: { name: 'Lonceng Perak', glyph: '♪', desc: 'Api unggun memulihkan lebih banyak.' },
};

export function createRun(seed) {
  const rng = makeRng(seed);
  const R = {
    seed,
    rng,
    screen: 'title',
    floor: 1,
    map: null,
    nodeId: null,
    hp: RUN.heroMaxHp,
    maxHp: RUN.heroMaxHp,
    gold: RUN.startGold,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    combat: null,
    reward: null,
    shop: null,
    event: null,
    campfireMode: null,
    deckView: false,
    message: '',
    stats: { rooms: 0, slain: 0, elites: 0 },
    finalScore: 0,
  };
  R.map = generateFloor(makeRng(childSeed(seed, 1)), 1);
  return R;
}

export function startClimb(R) {
  R.screen = 'map';
  R.message = 'Pilih ruangan bercahaya untuk mulai mendaki.';
}

// Step into a room: fights open combat, the rest open their own screens.
export function enterNode(R, node) {
  node.visited = true;
  R.nodeId = node.id;
  R.stats.rooms++;
  if (node.type === 'start') {
    node.cleared = true;
    R.message = 'Gerbang menara terbuka. Jalan ke atas bercabang.';
    return;
  }
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const table = node.type === 'boss'
      ? [['rajaArca']]
      : node.type === 'elite'
        ? ELITES[R.floor].map((id) => [id])
        : ENCOUNTERS[R.floor];
    const foes = pick(R.rng, table);
    R.combat = createCombat(R, foes, {
      isElite: node.type === 'elite',
      isBoss: node.type === 'boss',
      log: node.type === 'boss'
        ? 'Raja Arca bangkit dari takhtanya!'
        : node.type === 'elite'
          ? 'Seorang jenderal menara menghadang!'
          : 'Penjaga menara menghadang!',
    });
    R.screen = 'combat';
    return;
  }
  if (node.type === 'shop') {
    R.shop = rollShop(R);
    R.screen = 'shop';
    return;
  }
  if (node.type === 'campfire') {
    R.campfireMode = null;
    R.screen = 'campfire';
    return;
  }
  if (node.type === 'treasure') {
    R.reward = { cards: [], gold: randInt(R.rng, 25, 45), relic: rollRelic(R), fromTreasure: true };
    R.screen = 'treasure';
    return;
  }
  if (node.type === 'event') {
    R.event = rollEvent(R);
    R.screen = 'event';
    return;
  }
  if (node.type === 'stairs') {
    climbStairs(R);
  }
}

function climbStairs(R) {
  R.floor++;
  R.map = generateFloor(makeRng(childSeed(R.seed, R.floor)), R.floor);
  R.nodeId = null;
  R.screen = 'map';
  R.message = R.floor === 3
    ? 'Lantai terakhir. Raja Arca menunggu di puncak.'
    : `Naik ke lantai ${R.floor}. Penjaga makin berani.`;
}

// A won fight pays gold, maybe a relic, and offers one card of three.
export function afterCombat(R) {
  const C = R.combat;
  R.stats.slain += C.slain;
  if (C.isElite) R.stats.elites++;
  let gold = C.goldReward;
  if (R.relics.includes('kantongEmas')) gold = Math.round(gold * 1.25);
  R.gold += gold;
  if (R.relics.includes('kendiAir')) R.hp = Math.min(R.maxHp, R.hp + 3);
  const node = R.map.nodes[R.nodeId];
  node.cleared = true;
  if (C.isBoss) {
    R.finalScore = runScore(R, true);
    R.screen = 'win';
    return;
  }
  R.reward = {
    cards: rollRewardCards(R, C.isElite),
    gold,
    relic: C.isElite ? rollRelic(R) : null,
    fromTreasure: false,
  };
  R.screen = 'reward';
}

export function afterDefeat(R) {
  R.finalScore = runScore(R, false);
  R.screen = 'lose';
}

// Three reward cards, rarity-weighted; elites and the boss road skew rare.
export function rollRewardCards(R, elite) {
  const pool = rewardPool();
  const chosen = [];
  const weights = elite
    ? [['common', 35], ['uncommon', 40], ['rare', 25]]
    : [['common', 58], ['uncommon', 32], ['rare', 10]];
  while (chosen.length < RUN.rewardChoices) {
    const rarity = pickWeighted(R.rng, weights);
    const id = pick(R.rng, pool[rarity]);
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen;
}

export function rollRelic(R) {
  const unowned = Object.keys(RELICS).filter((id) => !R.relics.includes(id));
  return unowned.length ? pick(R.rng, unowned) : null;
}

export function gainRelic(R, id) {
  if (!id || R.relics.includes(id)) return;
  R.relics.push(id);
  if (id === 'batuAkik') {
    R.maxHp += 10;
    R.hp = Math.min(R.maxHp, R.hp + 10);
  }
}

// Take the reward (a card id, or null to skip) and return to the map.
export function claimReward(R, cardId) {
  if (R.reward) {
    if (R.reward.fromTreasure) R.gold += R.reward.gold;
    if (R.reward.relic) gainRelic(R, R.reward.relic);
    if (cardId) R.deck.push(makeCard(cardId));
  }
  R.reward = null;
  R.combat = null;
  backToMap(R, cardId ? 'Kartu baru masuk ke dek.' : 'Rara melanjutkan pendakian.');
}

export function backToMap(R, message) {
  const node = R.map.nodes[R.nodeId];
  if (node) node.cleared = true;
  R.screen = 'map';
  R.message = message;
}

// ---- pasar (shop) ----------------------------------------------------

function rollShop(R) {
  const pool = rewardPool();
  const ids = [
    ...sample(R.rng, pool.common, 2),
    ...sample(R.rng, pool.uncommon, 2),
    ...sample(R.rng, pool.rare, 1),
  ];
  return {
    cards: ids.map((id) => ({ id, price: cardPrice(id, R.rng), sold: false })),
    relic: rollRelic(R),
    relicPrice: randInt(R.rng, 140, 180),
    relicSold: false,
    removeUsed: false,
    removeMode: false,
  };
}

export function buyShopCard(R, index) {
  const item = R.shop.cards[index];
  if (!item || item.sold || R.gold < item.price) return false;
  R.gold -= item.price;
  item.sold = true;
  R.deck.push(makeCard(item.id));
  return true;
}

export function buyShopRelic(R) {
  if (!R.shop.relic || R.shop.relicSold || R.gold < R.shop.relicPrice) return false;
  R.gold -= R.shop.relicPrice;
  R.shop.relicSold = true;
  gainRelic(R, R.shop.relic);
  return true;
}

export function removeDeckCard(R, deckIndex) {
  if (R.shop.removeUsed || R.gold < RUN.cardRemovePrice) return false;
  if (deckIndex < 0 || deckIndex >= R.deck.length) return false;
  R.gold -= RUN.cardRemovePrice;
  R.shop.removeUsed = true;
  R.shop.removeMode = false;
  R.deck.splice(deckIndex, 1);
  return true;
}

// ---- api unggun (campfire) -------------------------------------------

export function campfireHealAmount(R) {
  const frac = R.relics.includes('loncengPerak') ? 0.45 : RUN.campfireHealFrac;
  return Math.round(R.maxHp * frac);
}

export function campfireRest(R) {
  const healed = Math.min(R.maxHp - R.hp, campfireHealAmount(R));
  R.hp += healed;
  backToMap(R, `Beristirahat di api unggun. Pulih ${healed} HP.`);
}

export function campfireUpgrade(R, deckIndex) {
  const card = R.deck[deckIndex];
  if (!card || card.up) return false;
  card.up = true;
  backToMap(R, 'Sebuah kartu ditempa jadi lebih tajam.');
  return true;
}

// ---- peristiwa (events) ----------------------------------------------

const EVENTS = [
  {
    title: 'Sendang Suci',
    body: 'Air sendang memantulkan bulan. Penjaga tua berkata: minum, atau ambil koin sesaji di tepinya — tidak keduanya.',
    choices: [
      { label: 'Minum air sendang (pulih 14 HP)', apply(R) {
        const healed = Math.min(R.maxHp - R.hp, 14);
        R.hp += healed;
        return `Airnya dingin dan manis. Pulih ${healed} HP.`;
      } },
      { label: 'Ambil koin sesaji (+45 emas)', apply(R) {
        R.gold += 45;
        return 'Koin kuno berdenting di kantong. +45 emas.';
      } },
    ],
  },
  {
    title: 'Penjudi Keliling',
    body: 'Seorang penjudi mengocok tiga tempurung kelapa. "Tiga puluh emas, Nona. Di bawah salah satunya ada pusaka."',
    choices: [
      { label: 'Pasang 30 emas', apply(R) {
        if (R.gold < 30) return 'Emasmu kurang. Penjudi itu mengangkat bahu.';
        R.gold -= 30;
        if (R.rng() < 0.55) {
          const relic = rollRelic(R);
          if (relic) {
            gainRelic(R, relic);
            return `Tempurung terangkat: ${RELICS[relic].name}!`;
          }
          R.gold += 60;
          return 'Tidak ada pusaka, tapi dia membayar dua kali lipat.';
        }
        return 'Kosong. Penjudi itu tersenyum dan pergi.';
      } },
      { label: 'Lewati saja', apply() {
        return 'Rara menggeleng dan melanjutkan jalan.';
      } },
    ],
  },
  {
    title: 'Pande Besi Tua',
    body: 'Di ceruk menara, seorang pande besi masih menempa. "Satu kartumu kutempa gratis, atau kuberi ramuan."',
    choices: [
      { label: 'Tempa kartu acak (upgrade)', apply(R) {
        const plain = R.deck.filter((c) => !c.up);
        if (!plain.length) return 'Semua kartumu sudah tajam.';
        pick(R.rng, plain).up = true;
        return 'Palu berdentang. Sebuah kartu kini lebih tajam.';
      } },
      { label: 'Ambil ramuan (pulih 8 HP)', apply(R) {
        const healed = Math.min(R.maxHp - R.hp, 8);
        R.hp += healed;
        return `Ramuan pahit, badan ringan. Pulih ${healed} HP.`;
      } },
    ],
  },
];

function rollEvent(R) {
  const def = pick(R.rng, EVENTS);
  return { ...def, result: null };
}

export function chooseEvent(R, index) {
  if (!R.event || R.event.result) return;
  R.event.result = R.event.choices[index].apply(R);
}

// ---- score -------------------------------------------------------------

export function runScore(R, won) {
  return (R.floor - 1) * 150
    + R.stats.rooms * 25
    + R.stats.slain * 10
    + R.stats.elites * 60
    + R.gold
    + R.hp * 2
    + (won ? 500 : 0);
}

export function scoreRank(score, won) {
  if (won && score >= 1400) return 'Legenda Menara';
  if (won) return 'Penakluk Raja Arca';
  if (score >= 700) return 'Penari Kartu Ulung';
  if (score >= 400) return 'Pendaki Berani';
  return 'Peziarah Pemula';
}
