const world = {
  columns: 25,
  rows: 25,
  tileSize: 16,
  spawn: { x: 12, y: 15 },
};

const directions = {
  up: { dx: 0, dy: -1, spriteRow: 3 },
  left: { dx: -1, dy: 0, spriteRow: 1 },
  right: { dx: 1, dy: 0, spriteRow: 2 },
  down: { dx: 0, dy: 1, spriteRow: 0 },
};

// Each rectangle describes walkable stone tiles on the village map.
const paths = [
  [1, 10, 23, 1],
  [4, 8, 1, 3],
  [12, 8, 1, 4],
  [20, 8, 1, 3],
  [11, 11, 3, 1],
  [9, 12, 7, 5],
  [11, 17, 3, 7],
  [1, 19, 23, 1],
  [4, 18, 1, 2],
  [20, 18, 1, 2],
];

const walkable = new Set();
for (const [left, top, width, height] of paths) {
  for (let y = top; y < top + height; y += 1) {
    for (let x = left; x < left + width; x += 1) {
      walkable.add(tileIndex({ x, y }));
    }
  }
}

function tileIndex(tile) {
  return tile.y * world.columns + tile.x;
}

function sameTile(a, b) {
  return a.x === b.x && a.y === b.y;
}

function isWalkable(tile) {
  return tile.x >= 0 && tile.x < world.columns &&
    tile.y >= 0 && tile.y < world.rows && walkable.has(tileIndex(tile));
}

function adjacentTile(tile, direction) {
  const { dx, dy } = directions[direction];
  return { x: tile.x + dx, y: tile.y + dy };
}

function findPath(start, goal) {
  if (!isWalkable(start) || !isWalkable(goal)) return null;
  const startIndex = tileIndex(start);
  const goalIndex = tileIndex(goal);
  const visited = new Map([[startIndex, null]]);
  const queue = [start];

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const tile = queue[cursor];
    const index = tileIndex(tile);
    if (index === goalIndex) {
      const route = [];
      let current = index;
      while (current !== startIndex) {
        const segment = visited.get(current);
        route.push(segment.direction);
        current = segment.from;
      }
      return route.reverse();
    }

    for (const direction of Object.keys(directions)) {
      const next = adjacentTile(tile, direction);
      const nextIndex = tileIndex(next);
      if (!isWalkable(next) || visited.has(nextIndex)) continue;
      visited.set(nextIndex, { from: index, direction });
      queue.push(next);
    }
  }
  return null;
}
