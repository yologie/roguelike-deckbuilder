// Kartu Takdir — shared constants: frame size, palette, run tuning.
// A roguelike deckbuilder in a three-floor Javanese temple tower: climb
// the node map, fight turn-based card battles against guardians whose
// intents are shown before they act, and take the crown of the Raja Arca.

export const W = 1280;
export const H = 720;

// Night-temple palette: indigo sky, warm torch gold, batik reds and teals.
export const PAL = {
  skyTop: '#141033',
  skyMid: '#2a1a52',
  skyLow: '#4a2560',
  moon: '#f7e7bd',
  stone: '#3b3358',
  stoneDark: '#241d3d',
  stoneLight: '#574b7d',
  gold: '#f2c14e',
  goldSoft: '#ffd98a',
  ember: '#ff8a3d',
  batikRed: '#c73e4e',
  teal: '#2ec4b6',
  jade: '#57cc7a',
  poison: '#9be15d',
  parchment: '#f3e5c3',
  parchmentDark: '#d9c08d',
  ink: '#2b1d12',
  textLight: '#f6ecd7',
  textDim: '#b9a8d9',
  danger: '#ff5d5d',
  blockBlue: '#7fd4ff',
};

export const RUN = {
  heroName: 'Rara, Penari Kartu',
  heroMaxHp: 72,
  startGold: 60,
  floors: 3,
  energyPerTurn: 3,
  handSize: 5,
  rewardChoices: 3,
  campfireHealFrac: 0.3,
  cardRemovePrice: 75,
};

// Card frame colours by kind, so a hand reads at a glance.
export const KIND_STYLE = {
  attack: { frame: '#8e2f3c', frameHi: '#c73e4e', label: 'Serangan' },
  skill: { frame: '#1f6f6b', frameHi: '#2ec4b6', label: 'Jurus' },
  power: { frame: '#6b4fa1', frameHi: '#9d7bdb', label: 'Mantra' },
};

export const RARITY_STYLE = {
  starter: { gem: '#9a8fb5', label: 'Awal' },
  common: { gem: '#cfd6e4', label: 'Umum' },
  uncommon: { gem: '#57cc7a', label: 'Langka' },
  rare: { gem: '#f2c14e', label: 'Pusaka' },
};

// Room kinds on the tower map, with the glyph drawn inside each node.
export const ROOM_STYLE = {
  start: { glyph: '⌂', label: 'Gerbang', color: '#ffd98a' },
  battle: { glyph: '⚔', label: 'Penjaga', color: '#ff8a7a' },
  elite: { glyph: '♞', label: 'Jenderal', color: '#ff5d5d' },
  shop: { glyph: '◉', label: 'Pasar', color: '#f2c14e' },
  campfire: { glyph: '♨', label: 'Api Unggun', color: '#ffab5e' },
  treasure: { glyph: '✦', label: 'Peti Pusaka', color: '#ffe27a' },
  event: { glyph: '?', label: 'Peristiwa', color: '#b79ced' },
  boss: { glyph: '♛', label: 'Raja Arca', color: '#ff3860' },
  stairs: { glyph: '⇑', label: 'Tangga Naik', color: '#7fd4ff' },
};
