// Seeded recursive-backtracker maze. Same seed = same maze, every run.
const COLS = 27;
const ROWS = 17;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function generateMaze(seed = 90210) {
  const rand = rng(seed);
  const cells = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      cells.push({ x, y, wall: x % 2 === 0 || y % 2 === 0, visited: false });
    }
  }
  const at = (x, y) => cells[y * COLS + x];
  const stack = [at(1, 1)];
  at(1, 1).visited = true;
  at(1, 1).wall = false;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = [[2, 0], [-2, 0], [0, 2], [0, -2]]
      .map(([dx, dy]) => [cur.x + dx, cur.y + dy])
      .filter(([x, y]) => x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1 && !at(x, y).visited);
    if (!options.length) { stack.pop(); continue; }
    const [nx, ny] = options[Math.floor(rand() * options.length)];
    at((cur.x + nx) / 2, (cur.y + ny) / 2).wall = false;
    at(nx, ny).wall = false;
    at(nx, ny).visited = true;
    stack.push(at(nx, ny));
  }
  // Knock out a few extra walls so the flood shortcut dilemma is real:
  // loops give the player a short wet route and a long dry route.
  let knocked = 0;
  while (knocked < 26) {
    const x = 1 + Math.floor(rand() * (COLS - 2));
    const y = 1 + Math.floor(rand() * (ROWS - 2));
    const c = at(x, y);
    if (c.wall && ((x % 2 === 0) !== (y % 2 === 0))) { c.wall = false; knocked++; }
  }
  return { cells, at, start: { x: 1, y: 1 }, exit: { x: COLS - 2, y: ROWS - 2 } };
}

function openCells(maze) {
  return maze.cells.filter((c) => !c.wall);
}

function findPath(maze, from, to, blocked) {
  const key = (x, y) => y * COLS + x;
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      if (maze.at(nx, ny).wall || blocked.has(key(nx, ny)) || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), cur);
      queue.push({ x: nx, y: ny });
    }
  }
  if (!prev.has(key(to.x, to.y))) return null;
  const path = [];
  let cur = { x: to.x, y: to.y };
  while (cur) { path.unshift(cur); cur = prev.get(key(cur.x, cur.y)); }
  return path;
}
