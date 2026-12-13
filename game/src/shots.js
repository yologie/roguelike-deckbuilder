// Kartu Takdir — deterministic ?shot=1..4 scenes for screenshots.
// Each is a real run state posed mid-climb: 1 the cover fight (hand,
// energy, intents, deck and discard), 2 the floor-3 room map under the
// boss, 3 the card reward choice, 4 the Raja Arca boss fight. The
// clock is frozen, so every render is identical.

import { makeCard } from './cards.js';
import { createCombat } from './combat.js';
import { generateFloor } from './map.js';
import { childSeed, makeRng } from './random.js';
import { createRun, gainRelic, rollRewardCards } from './run.js';

// A mid-run deck: starters plus the shape of two floors of rewards.
function grownDeck() {
  return [
    'tebasan', 'tebasan', 'tebasan', 'perisai', 'perisai', 'perisai',
    'hembusan', 'kerisRacun', 'tombak', 'hujanPanah', 'langkahAngin',
    'jamuPahit', 'dindingBatu', 'sayatanBulan', 'kabutPagi',
  ].map((id, i) => makeCard(id, i === 7 || i === 12));
}

export function applyShot(R, shot) {
  R.frozen = true;
  if (shot === 1) {
    // Cover: floor 2, Buto Rawa winding up an 11-damage club while the
    // Dukun Bayangan readies a curse; Rara holds five varied cards.
    R.floor = 2;
    R.hp = 54;
    R.gold = 137;
    R.deck = grownDeck();
    gainRelic(R, 'perisaiBulan');
    gainRelic(R, 'mataElang');
    gainRelic(R, 'kantongEmas');
    R.stats = { rooms: 9, slain: 11, elites: 1 };
    R.combat = createCombat(R, ['butoRawa', 'dukunBayangan'], {
      log: 'Buto Rawa mengangkat gadanya — Blok atau serang duluan?',
    });
    const C = R.combat;
    C.turn = 3;
    C.energy = 3;
    C.heroBlock = 8;
    C.hand = ['semburanBara', 'perisai', 'kerisRacun', 'langkahAngin', 'tariPedang']
      .map((id) => makeCard(id, id === 'kerisRacun'));
    C.drawPile = grownDeck().slice(0, 9);
    C.discardPile = grownDeck().slice(0, 5);
    C.enemies[0].hp = 34;
    C.enemies[0].statuses.poison = 3;
    C.enemies[0].intent = C.enemies[0].def.moves[0]; // Pukulan Gada 11
    C.enemies[1].hp = 27;
    C.enemies[1].block = 6;
    C.enemies[1].intent = C.enemies[1].def.moves[0]; // Kutukan
    C.floaters = [
      { who: 0, text: '-9', color: '#ff8a7a', t: 0.35, life: 1.15, drift: -14 },
      { who: 'hero', text: '+8 Blok', color: '#7fd4ff', t: 0.55, life: 1.15, drift: 10 },
    ];
    R.screen = 'combat';
  } else if (shot === 2) {
    // Floor 3 map, two rows climbed, the Raja Arca waiting at the top.
    R.floor = 3;
    R.hp = 47;
    R.gold = 203;
    R.deck = grownDeck();
    gainRelic(R, 'perisaiBulan');
    gainRelic(R, 'kerisPusaka');
    gainRelic(R, 'kendiAir');
    gainRelic(R, 'mataElang');
    R.stats = { rooms: 15, slain: 19, elites: 2 };
    R.map = generateFloor(makeRng(childSeed(R.seed, 3)), 3);
    // Walk a plausible road up the first two rows.
    let node = R.map.nodes[R.map.startId];
    node.visited = true;
    node.cleared = true;
    for (let step = 0; step < 2; step++) {
      node = R.map.nodes[node.next[0]];
      node.visited = true;
      node.cleared = true;
    }
    R.nodeId = node.id;
    R.message = 'Pilih ruangan bercahaya — api unggun sebelum puncak, atau jenderal demi pusaka?';
    R.screen = 'map';
  } else if (shot === 3) {
    // Reward choice after an elite: three cards, gold and a relic won.
    R.floor = 2;
    R.hp = 49;
    R.gold = 186;
    R.deck = grownDeck();
    gainRelic(R, 'perisaiBulan');
    gainRelic(R, 'kantongEmas');
    R.stats = { rooms: 11, slain: 14, elites: 1 };
    R.reward = {
      cards: ['badaiKeris', 'tarianKabut', 'racunMeresap'],
      gold: 48,
      relic: 'jimatApi',
      fromTreasure: false,
    };
    R.screen = 'reward';
  } else if (shot === 4) {
    // The boss: Raja Arca gathering bara for a meteor, Rara low but
    // holding a rare-heavy hand and a full relic bar.
    R.floor = 3;
    R.hp = 38;
    R.gold = 264;
    R.deck = grownDeck();
    gainRelic(R, 'perisaiBulan');
    gainRelic(R, 'kerisPusaka');
    gainRelic(R, 'tandukPerang');
    gainRelic(R, 'jimatApi');
    gainRelic(R, 'kendiAir');
    R.stats = { rooms: 19, slain: 24, elites: 2 };
    R.combat = createCombat(R, ['rajaArca'], {
      isBoss: true,
      log: 'Raja Arca mengumpulkan bara — meteor berikutnya 21!',
    });
    const C = R.combat;
    C.turn = 6;
    C.energy = 3;
    C.heroBlock = 11;
    C.heroStatuses.strength = 2;
    C.hand = ['ledakanMeriam', 'mantraPelindung', 'tikamanBayangan', 'panenRaya', 'perisai']
      .map((id) => makeCard(id, id === 'mantraPelindung'));
    C.drawPile = grownDeck().slice(0, 7);
    C.discardPile = grownDeck().slice(0, 8);
    C.enemies[0].hp = 86;
    C.enemies[0].statuses.poison = 4;
    C.enemies[0].statuses.vuln = 1;
    C.enemies[0].intent = { kind: 'attack', dmg: 21, label: 'Meteor Candi' };
    C.floaters = [
      { who: 0, text: '-14', color: '#ff8a7a', t: 0.3, life: 1.15, drift: -72 },
    ];
    R.screen = 'combat';
  }
  return R;
}
