// Kartu Takdir — the tower map. Each floor is a web of rooms climbing
// from the gerbang to the stairs (or, on floor 3, to the Raja Arca):
// pick a lit room, fight or rest or shop, and the road behind you stays
// drawn so the run reads as a journey.

import { pick, pickWeighted, randInt } from './random.js';

export const MAP_ROWS = 7; // gerbang row .. stairs/boss row

// Lay out one floor. Node x/y are normalised 0..1 (y up) so the renderer
// can place the map in any panel; edges only ever climb one row.
export function generateFloor(rng, floor) {
  const nodes = [];
  let id = 0;
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    const isFirst = row === 0;
    const isLast = row === MAP_ROWS - 1;
    const width = isFirst || isLast ? 1 : randInt(rng, 3, 4);
    const rowNodes = [];
    for (let col = 0; col < width; col++) {
      const spread = width === 1 ? 0.5 : 0.14 + (0.72 * col) / (width - 1);
      const node = {
        id: id++,
        row,
        col,
        x: spread + (width === 1 ? 0 : (rng() - 0.5) * 0.05),
        y: row / (MAP_ROWS - 1),
        type: 'battle',
        next: [],
        visited: false,
        cleared: false,
      };
      rowNodes.push(node);
      nodes.push(node);
    }
    rows.push(rowNodes);
  }

  // Edges: each room climbs to the nearest room above, sometimes two,
  // then a fix-up pass so no room above is orphaned.
  for (let row = 0; row < MAP_ROWS - 1; row++) {
    const above = rows[row + 1];
    for (const node of rows[row]) {
      const sorted = above.slice().sort((a, b) =>
        Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.45) node.next.push(sorted[1].id);
    }
    for (const target of above) {
      const hasParent = rows[row].some((n) => n.next.includes(target.id));
      if (!hasParent) {
        const nearest = rows[row].slice().sort((a, b) =>
          Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }

  assignRoomTypes(rng, rows, floor);
  return { floor, nodes, rows, startId: rows[0][0].id };
}

// Room kinds: gentle first row, elites only once the deck has grown,
// and guarantees — a pasar and an api unggun on every floor, a rest
// before the stairs, one peti pusaka somewhere in the middle rows.
function assignRoomTypes(rng, rows, floor) {
  rows[0][0].type = 'start';
  rows[MAP_ROWS - 1][0].type = floor === 3 ? 'boss' : 'stairs';
  let elites = 0;
  for (let row = 1; row < MAP_ROWS - 1; row++) {
    for (const node of rows[row]) {
      if (row === 1) {
        node.type = 'battle';
        continue;
      }
      node.type = pickWeighted(rng, [
        ['battle', 52],
        ['event', 13],
        ['shop', 8],
        ['campfire', 10],
        ['treasure', 5],
        ['elite', row >= 3 && elites < 2 ? 12 : 0],
      ]);
      if (node.type === 'elite') elites++;
    }
  }
  const middle = rows.slice(2, MAP_ROWS - 1).flat();
  const ensure = (type, candidates) => {
    if (middle.some((n) => n.type === type)) return;
    const open = candidates.filter((n) => n.type === 'battle' || n.type === 'event');
    if (open.length) pick(rng, open).type = type;
  };
  ensure('shop', middle);
  ensure('treasure', rows.slice(2, 5).flat());
  // A campfire on the last full row: rest or upgrade before the climb.
  const lastRow = rows[MAP_ROWS - 2];
  if (!lastRow.some((n) => n.type === 'campfire')) {
    pick(rng, lastRow).type = 'campfire';
  }
  ensure('campfire', middle);
}

export function nodeById(map, id) {
  return map.nodes[id];
}

// Rooms Rara may enter next: the start room before the climb begins,
// otherwise the unvisited rooms one edge above where she stands.
export function reachableNodes(map, currentId) {
  if (currentId === null || currentId === undefined) {
    return [map.nodes[map.startId]];
  }
  const here = map.nodes[currentId];
  return here.next.map((id) => map.nodes[id]).filter((n) => !n.visited);
}
