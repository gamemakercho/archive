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

function createWorld(columns, rows, spawn, areas) {
  const world = { columns, rows, spawn, tileSize: 16, walkable: new Set() };
  for (const [left, top, width, height] of areas) {
    for (let y = top; y < top + height; y += 1) {
      for (let x = left; x < left + width; x += 1) {
        world.walkable.add(tileIndex({ x, y }, world));
      }
    }
  }
  return world;
}

const world = createWorld(25, 25, { x: 12, y: 15 }, paths);

function tileIndex(tile, layout = world) {
  return tile.y * layout.columns + tile.x;
}

function sameTile(a, b) {
  return a.x === b.x && a.y === b.y;
}

function isWalkable(tile, layout = world) {
  return tile.x >= 0 && tile.x < layout.columns &&
    tile.y >= 0 && tile.y < layout.rows && layout.walkable.has(tileIndex(tile, layout));
}

function adjacentTile(tile, direction) {
  const { dx, dy } = directions[direction];
  return { x: tile.x + dx, y: tile.y + dy };
}

function findPath(start, goal, layout = world) {
  if (!isWalkable(start, layout) || !isWalkable(goal, layout)) return null;
  const startIndex = tileIndex(start, layout);
  const goalIndex = tileIndex(goal, layout);
  const visited = new Map([[startIndex, null]]);
  const queue = [start];

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const tile = queue[cursor];
    const index = tileIndex(tile, layout);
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
      const nextIndex = tileIndex(next, layout);
      if (!isWalkable(next, layout) || visited.has(nextIndex)) continue;
      visited.set(nextIndex, { from: index, direction });
      queue.push(next);
    }
  }
  return null;
}
