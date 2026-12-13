// Kartu Takdir — the tower's guardians. Each enemy is data: hit points,
// the figure art.js draws for it, and a move list the intent system
// rolls from. The intent is always shown before the enemy acts, so a
// turn is a plan, never a surprise.

export const ENEMIES = {
  penjagaBatu: {
    name: 'Penjaga Batu', hp: [26, 32], art: 'stoneGuardian', scale: 1.0,
    gold: [10, 18],
    moves: [
      { kind: 'attack', dmg: 7, weight: 3, label: 'Hantaman Batu' },
      { kind: 'defend', block: 8, weight: 2, label: 'Berdiri Kokoh' },
      { kind: 'buff', strength: 2, weight: 1, maxUses: 2, label: 'Mengeras' },
    ],
  },
  kelelawarGua: {
    name: 'Kelelawar Gua', hp: [16, 20], art: 'bat', scale: 0.8,
    gold: [8, 14],
    moves: [
      { kind: 'attack', dmg: 3, hits: 2, weight: 3, label: 'Gigitan Ganda' },
      { kind: 'debuff', weak: 1, weight: 2, label: 'Jeritan Nyaring' },
      { kind: 'attack', dmg: 6, weight: 2, label: 'Sambar' },
    ],
  },
  ularRawa: {
    name: 'Ular Rawa', hp: [22, 27], art: 'snake', scale: 0.95,
    gold: [10, 16],
    moves: [
      { kind: 'attack', dmg: 6, weight: 3, label: 'Patukan' },
      { kind: 'debuff', poison: 2, weight: 2, label: 'Sembur Bisa' },
      { kind: 'defend', block: 6, weight: 1, label: 'Melilit' },
    ],
  },
  monyetPencuri: {
    name: 'Monyet Pencuri', hp: [18, 23], art: 'monkey', scale: 0.85,
    gold: [14, 24],
    moves: [
      { kind: 'steal', gold: 12, dmg: 4, weight: 2, maxUses: 2, label: 'Curi Emas' },
      { kind: 'attack', dmg: 5, weight: 3, label: 'Lempar Batu' },
      { kind: 'defend', block: 5, weight: 1, label: 'Bergelantungan' },
    ],
  },
  butoRawa: {
    name: 'Buto Rawa', hp: [42, 50], art: 'ogre', scale: 1.25,
    gold: [18, 28],
    moves: [
      { kind: 'attack', dmg: 11, weight: 3, label: 'Pukulan Gada' },
      { kind: 'buff', strength: 2, weight: 1, maxUses: 2, label: 'Mengamuk' },
      { kind: 'attack', dmg: 5, hits: 2, weight: 2, label: 'Hantam Tanah' },
    ],
  },
  dukunBayangan: {
    name: 'Dukun Bayangan', hp: [30, 36], art: 'shaman', scale: 1.0,
    gold: [18, 26],
    moves: [
      { kind: 'debuff', weak: 1, vuln: 1, weight: 2, label: 'Kutukan' },
      { kind: 'attack', dmg: 8, weight: 3, label: 'Panah Arwah' },
      { kind: 'heal', amount: 8, weight: 1, maxUses: 2, label: 'Sesaji Darah' },
    ],
  },
  kalajengkingEmas: {
    name: 'Kalajengking Emas', hp: [34, 40], art: 'scorpion', scale: 1.05,
    gold: [20, 30],
    moves: [
      { kind: 'attack', dmg: 8, poison: 1, weight: 3, label: 'Sengatan Emas' },
      { kind: 'defend', block: 10, weight: 2, label: 'Cangkang Keras' },
      { kind: 'attack', dmg: 4, hits: 3, weight: 2, label: 'Capit Bertubi' },
    ],
  },
  nagaApi: {
    name: 'Naga Api', hp: [54, 62], art: 'dragon', scale: 1.3,
    gold: [26, 38],
    moves: [
      { kind: 'attack', dmg: 13, weight: 3, label: 'Semburan Api' },
      { kind: 'attack', dmg: 6, hits: 2, weight: 2, label: 'Sabitan Ekor' },
      { kind: 'buff', strength: 2, weight: 1, maxUses: 3, label: 'Bara Membesar' },
    ],
  },
  pendetaKegelapan: {
    name: 'Pendeta Kegelapan', hp: [44, 52], art: 'priest', scale: 1.1,
    gold: [26, 36],
    moves: [
      { kind: 'attack', dmg: 10, healSelf: 5, weight: 3, label: 'Hisap Jiwa' },
      { kind: 'debuff', weak: 2, weight: 2, label: 'Doa Kelam' },
      { kind: 'defend', block: 12, weight: 1, label: 'Lingkaran Abu' },
    ],
  },

  // ---- elites -------------------------------------------------------
  jenderalArca: {
    name: 'Jenderal Arca', hp: [68, 76], art: 'general', scale: 1.3,
    gold: [40, 55], elite: true,
    moves: [
      { kind: 'attack', dmg: 12, weight: 3, label: 'Tebasan Pedang Batu' },
      { kind: 'defend', block: 14, strength: 1, weight: 2, label: 'Formasi Perang' },
      { kind: 'attack', dmg: 6, hits: 3, weight: 2, label: 'Hujan Tombak' },
    ],
  },
  ratuKelelawar: {
    name: 'Ratu Kelelawar', hp: [58, 66], art: 'batQueen', scale: 1.2,
    gold: [40, 55], elite: true,
    moves: [
      { kind: 'attack', dmg: 4, hits: 3, weight: 3, label: 'Kawanan Menggigit' },
      { kind: 'debuff', weak: 2, vuln: 1, weight: 2, label: 'Jeritan Ratu' },
      { kind: 'heal', amount: 12, weight: 1, maxUses: 2, label: 'Minum Darah' },
    ],
  },

  // ---- the boss -----------------------------------------------------
  rajaArca: {
    name: 'Raja Arca, Penguasa Menara', hp: [128, 136], art: 'boss', scale: 1.65,
    gold: [120, 120], boss: true,
    moves: [
      { kind: 'attack', dmg: 14, weight: 3, label: 'Pukulan Mahkota' },
      { kind: 'charge', weight: 2, maxUses: 3, label: 'Mengumpulkan Bara…',
        next: { kind: 'attack', dmg: 21, label: 'Meteor Candi' } },
      { kind: 'defend', block: 16, strength: 2, weight: 2, maxUses: 3, label: 'Dinding Kerajaan' },
      { kind: 'attack', dmg: 7, hits: 2, weight: 2, label: 'Dua Lengan Batu' },
    ],
  },
};

// Which guardians wait on each floor, alone or in pairs. Floor 3 pairs
// are the hard road to the boss; elites guard the best rewards.
export const ENCOUNTERS = {
  1: [
    ['penjagaBatu'], ['kelelawarGua', 'kelelawarGua'], ['ularRawa'],
    ['monyetPencuri'], ['penjagaBatu', 'kelelawarGua'], ['ularRawa', 'monyetPencuri'],
  ],
  2: [
    ['butoRawa'], ['dukunBayangan', 'kelelawarGua'], ['kalajengkingEmas'],
    ['butoRawa', 'monyetPencuri'], ['dukunBayangan', 'ularRawa'],
    ['kalajengkingEmas', 'kelelawarGua'],
  ],
  3: [
    ['nagaApi'], ['pendetaKegelapan', 'dukunBayangan'], ['nagaApi', 'kalajengkingEmas'],
    ['pendetaKegelapan'], ['butoRawa', 'dukunBayangan'], ['nagaApi', 'pendetaKegelapan'],
  ],
};

export const ELITES = {
  1: ['jenderalArca'],
  2: ['jenderalArca', 'ratuKelelawar'],
  3: ['ratuKelelawar', 'jenderalArca'],
};

export function enemyDef(id) {
  return ENEMIES[id];
}
