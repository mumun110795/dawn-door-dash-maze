
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const scene = Number(params.get("scene") || 0);

const CELL = 32;
const OX = 208;
const OY = 104;

let mode = params.get("mode") || "atlas"; // atlas | daily | endless
let mazeIndex = Math.min(MAZE_COUNT - 1, Math.max(0, Number(params.get("maze") || 6)));
let maze, map, hero, rival, path, rivalPath, elapsed, steps, valves, floodDrain, takenValves, finished, message;
let keys = new Set();
let moveCooldown = 0;
let last = performance.now();

function reset(index = mazeIndex, keepMode = mode) {
  mazeIndex = index; mode = keepMode;
  maze = generateMaze(mazeSeed(mode, mazeIndex));
  // Dawn doors sit on corridor cells; make sure their cells are open.
  for (const g of GATES) maze.at(g.x, g.y).wall = false;
  for (const v of VALVES) maze.at(v.x, v.y).wall = false;
  map = createMapFill(openCells(maze).length);
  hero = { x: maze.start.x, y: maze.start.y, px: maze.start.x, py: maze.start.y, facing: 1 };
  rival = { x: maze.start.x, y: maze.start.y, px: maze.start.x, py: maze.start.y, progress: 0 };
  rivalPath = findPath(maze, maze.start, maze.exit, new Set()) || [];
  path = [];
  elapsed = 0; steps = 0; valves = 0; floodDrain = 0;
  takenValves = new Set(); finished = null;
  message = "Race Keeper Mira to the exit beacon!";
  map.visit(hero.x, hero.y);
  if (scene) stageScene(scene);
}

function stageScene(n) {
  // Deterministic staging for the four dossier frames: real game state,
  // frozen at the moment each frame has to prove.
  const full = findPath(maze, maze.start, maze.exit, new Set()) || [];
  const put = (frac, rivalFrac) => {
    const i = Math.min(full.length - 1, Math.floor(full.length * frac));
    hero.x = full[i].x; hero.y = full[i].y; hero.px = hero.x; hero.py = hero.y;
    steps = i;
    const j = Math.min(rivalPath.length - 1, Math.floor(rivalPath.length * rivalFrac));
    rival.x = rivalPath[j].x; rival.y = rivalPath[j].y; rival.px = rival.x; rival.py = rival.y;
    rival.progress = j;
    for (let k = 0; k <= i; k++) map.visit(full[k].x, full[k].y);
    // Ink a few explored side corridors so the map % reads like a real run.
    for (const c of openCells(maze)) {
      if (Math.abs(c.x - hero.x) + Math.abs(c.y - hero.y) <= 4) map.visit(c.x, c.y);
    }
  };
  if (n === 1) { elapsed = 38.4; valves = 2; floodDrain = 3.2; put(0.46, 0.52); message = "Gate II opens in 12s — beat Mira to the beacon!"; }
  if (n === 2) { elapsed = 67.8; valves = 3; floodDrain = 6.5; put(0.68, 0.61); message = "Wet shortcut or dry long way? Price it!"; }
  if (n === 3) { mode = "daily"; elapsed = 19.6; valves = 1; floodDrain = 0; put(0.24, 0.19); message = `Daily seed ${dailySeed()} — same maze for everyone today.`; }
  if (n === 4) {
    elapsed = 71.3; valves = 4; floodDrain = 5.4; put(0.97, 0.88);
    hero.x = maze.exit.x; hero.y = maze.exit.y; hero.px = hero.x; hero.py = hero.y;
    finished = "win"; message = "Beacon lit — you beat Mira home!";
  }
}

function runState() {
  return {
    elapsed, valves, floodDrain, steps,
    mapPercent: map.percent(),
    gatesOpen: waterLevel(elapsed),
  };
}

function tryMove(dx, dy) {
  if (finished) return;
  const nx = hero.x + dx, ny = hero.y + dy;
  if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return;
  if (maze.at(nx, ny).wall) { message = "Stone wall — no way through."; return; }
  if (blockedCells(elapsed).has(ny * COLS + nx)) {
    const gate = GATES.find((g) => g.x === nx && g.y === ny);
    message = `${gate.name} is shut — ${gateState(gate, elapsed).label}.`;
    return;
  }
  hero.x = nx; hero.y = ny;
  if (dx) hero.facing = dx;
  steps++;
  map.visit(nx, ny);
  const vi = VALVES.findIndex((v) => v.x === nx && v.y === ny);
  if (vi >= 0 && !takenValves.has(vi)) {
    takenValves.add(vi); valves++;
    message = `Brass valve +${VALVE_SECONDS}s on the clock!`;
  }
  if (nx === maze.exit.x && ny === maze.exit.y) {
    finished = "win";
    message = "Beacon lit — you beat Mira home!";
  }
}

addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === "r") reset(mazeIndex, mode);
  if (k === "d") reset(0, "daily");
  if (k === "e") reset(0, "endless");
  if (k === "n" && finished) {
    if (mode === "endless") reset(mazeIndex + 1, "endless");
    else reset(Math.min(MAZE_COUNT - 1, mazeIndex + 1), mode);
  }
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

canvas.addEventListener("click", (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (canvas.width / r.width);
  const y = (e.clientY - r.top) * (canvas.height / r.height);
  const cx = Math.floor((x - OX) / CELL), cy = Math.floor((y - OY) / CELL);
  if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS || maze.at(cx, cy).wall) return;
  const found = findPath(maze, hero, { x: cx, y: cy }, blockedCells(elapsed));
  if (found) { path = found.slice(1); message = `Path inked: ${path.length} steps.`; }
});

function update(dt) {
  if (scene || finished) return;
  elapsed += dt;
  const level = waterLevel(elapsed);
  if (isFlooded(hero, level, ROWS)) floodDrain += dt * 0.6;
  // Keeper Mira races the same maze at a steady, beatable pace.
  rival.progress = Math.min(rivalPath.length - 1, rival.progress + dt * 1.55);
  const ri = Math.floor(rival.progress);
  rival.x = rivalPath[ri].x; rival.y = rivalPath[ri].y;
  if (rival.x === maze.exit.x && rival.y === maze.exit.y) {
    finished = "rival"; message = "Mira lit the beacon first — press R and run it back.";
  }
  if (timeLeft(elapsed, valves, floodDrain) <= 0) {
    finished = "time"; message = "The dawn clock ran out — press R to retry.";
  }
  moveCooldown -= dt;
  const flooded = isFlooded(hero, level, ROWS);
  if (moveCooldown <= 0) {
    let moved = false;
    if (keys.has("arrowleft") || keys.has("a")) { tryMove(-1, 0); moved = true; }
    else if (keys.has("arrowright") || keys.has("d")) { tryMove(1, 0); moved = true; }
    else if (keys.has("arrowup") || keys.has("w")) { tryMove(0, -1); moved = true; }
    else if (keys.has("arrowdown") || keys.has("s")) { tryMove(0, 1); moved = true; }
    else if (path.length) {
      const next = path[0];
      tryMove(Math.sign(next.x - hero.x), Math.sign(next.y - hero.y));
      if (hero.x === next.x && hero.y === next.y) path.shift();
      moved = true;
    }
    if (moved) moveCooldown = flooded ? 0.24 : 0.13;
  }
  hero.px += (hero.x - hero.px) * Math.min(1, dt * 14);
  hero.py += (hero.y - hero.py) * Math.min(1, dt * 14);
  rival.px += (rival.x - rival.px) * Math.min(1, dt * 10);
  rival.py += (rival.y - rival.py) * Math.min(1, dt * 10);
}

function cellPx(x, y) { return [OX + x * CELL + CELL / 2, OY + y * CELL + CELL / 2]; }

function drawMaze(t) {
  const level = waterLevel(elapsed);
  // parchment board
  panel(ctx, OX - 10, OY - 10, COLS * CELL + 20, ROWS * CELL + 20, "#f8ecd2");
  for (const c of maze.cells) {
    const x = OX + c.x * CELL, y = OY + c.y * CELL;
    if (c.wall) {
      const shade = ((c.x * 7 + c.y * 13) % 5) / 5;
      ctx.fillStyle = ["#7a4a21", "#86552a", "#71431d", "#8f5f30", "#7d4f24"][Math.floor(shade * 5)];
      ctx.fillRect(x, y, CELL, CELL);
      ctx.fillStyle = "rgba(255,230,180,.28)";
      ctx.fillRect(x, y, CELL, 7);
      ctx.fillStyle = "rgba(60,32,8,.35)";
      ctx.fillRect(x, y + CELL - 6, CELL, 6);
      ctx.strokeStyle = "rgba(70,40,12,.5)"; ctx.lineWidth = 1;
      ctx.strokeRect(x + .5, y + .5, CELL - 1, CELL - 1);
    } else {
      const inked = map.has(c.x, c.y);
      ctx.fillStyle = inked ? "#ffe9b8" : "#f3e2ba";
      ctx.fillRect(x, y, CELL, CELL);
      if (inked) {
        ctx.fillStyle = "rgba(242,177,52,.35)";
        ctx.beginPath(); ctx.arc(x + CELL / 2, y + CELL / 2, 5, 0, Math.PI * 2); ctx.fill();
      }
      if (isFlooded(c, level, ROWS)) {
        ctx.fillStyle = "rgba(29,127,168,.62)";
        ctx.fillRect(x, y + 8 + Math.sin(t * 3 + c.x) * 2, CELL, CELL - 8);
        ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 3, y + 13 + Math.sin(t * 4 + c.x * 1.7) * 2);
        ctx.quadraticCurveTo(x + CELL / 2, y + 8, x + CELL - 3, y + 13);
        ctx.stroke();
      }
    }
  }
  // inked click-path
  ctx.fillStyle = CORAL;
  for (const p of path) {
    const [px, py] = cellPx(p.x, p.y);
    ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
  }
  // brass valves
  VALVES.forEach((v, i) => {
    if (takenValves.has(i)) return;
    const [px, py] = cellPx(v.x, v.y);
    ctx.save(); ctx.translate(px, py); ctx.rotate(t * 1.6 + i);
    ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
    for (let s = 0; s < 4; s++) {
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(s * Math.PI / 2) * 11, Math.sin(s * Math.PI / 2) * 11); ctx.stroke();
    }
    ctx.restore();
    tag(ctx, "+2s", px, py - 24, "#8a5a12", "#fff6dd", 11);
  });
  // dawn doors (floodgates)
  for (const g of GATES) {
    const [px, py] = cellPx(g.x, g.y);
    const st = gateState(g, elapsed);
    ctx.save(); ctx.translate(px, py);
    if (!st.open) {
      ctx.fillStyle = TEAL; ctx.fillRect(-14, -16, 28, 32);
      ctx.fillStyle = GOLD;
      for (let i = -1; i <= 1; i++) ctx.fillRect(i * 9 - 2, -16, 4, 32);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-14, -16, 28, 32);
    } else {
      ctx.strokeStyle = TEAL; ctx.lineWidth = 4;
      ctx.strokeRect(-14, -16, 28, 32);
      ctx.fillStyle = "rgba(29,127,168,.5)"; ctx.fillRect(-14, 2, 28, 14);
    }
    ctx.restore();
    tag(ctx, st.open ? `${g.name.split(" ")[1]} OPEN` : `${g.name.split(" ")[1]} ${st.secondsLeft}s`,
      px, py - 30, st.open ? WATER : CORAL, "#fff6dd", 11);
  }
  // exit beacon: one giant dawn-door beam, the standout landmark
  const [ex, ey] = cellPx(maze.exit.x, maze.exit.y);
  const pulse = 1 + Math.sin(t * 5) * 0.08;
  const beam = ctx.createLinearGradient(0, OY, 0, ey);
  beam.addColorStop(0, "rgba(255,190,60,0)");
  beam.addColorStop(0.55, "rgba(255,176,32,.52)");
  beam.addColorStop(1, "rgba(255,214,110,.75)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(ex - 16 * pulse, ey - 20);
  ctx.lineTo(ex - 64, OY - 6);
  ctx.lineTo(ex + 64, OY - 6);
  ctx.lineTo(ex + 16 * pulse, ey - 20);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,150,20,.8)"; ctx.lineWidth = 5;
  for (const off of [-44, -22, 0, 22, 44]) {
    ctx.beginPath(); ctx.moveTo(ex + off * 0.3, ey - 24); ctx.lineTo(ex + off, OY + 30); ctx.stroke();
  }
  const glow = ctx.createRadialGradient(ex, ey, 2, ex, ey, 96 * pulse);
  glow.addColorStop(0, "rgba(255,224,140,.98)");
  glow.addColorStop(1, "rgba(255,214,110,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(ex, ey, 96 * pulse, 0, Math.PI * 2); ctx.fill();
  // oversized dawn door
  ctx.fillStyle = "#fff3c4"; ctx.fillRect(ex - 19, ey - 34, 38, 58);
  ctx.strokeStyle = "#8a5a12"; ctx.lineWidth = 4; ctx.strokeRect(ex - 19, ey - 34, 38, 58);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.moveTo(ex - 27, ey - 34); ctx.lineTo(ex, ey - 62); ctx.lineTo(ex + 27, ey - 34); ctx.closePath(); ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#8a5a12";
  ctx.beginPath(); ctx.arc(ex + 10, ey - 4, 4, 0, Math.PI * 2); ctx.fill();
  tag(ctx, "EXIT BEACON", ex - 14, ey - 82, CORAL, "#fff6dd", 15);
  // start
  const [sx, sy] = cellPx(maze.start.x, maze.start.y);
  tag(ctx, "START", sx + 8, sy - 26, TEAL, "#fff6dd", 11);
  // rising-water wave crest sweeping the flood boundary
  if (level > 0) {
    const wy = OY + (ROWS - floodedRows(level)) * CELL;
    ctx.fillStyle = "rgba(29,127,168,.38)";
    ctx.beginPath();
    ctx.moveTo(OX, wy + 26);
    for (let x = 0; x <= COLS * CELL; x += 24) {
      ctx.quadraticCurveTo(OX + x + 12, wy - 20 - Math.sin(t * 4 + x * 0.05) * 7, OX + x + 24, wy + 10);
    }
    ctx.lineTo(OX + COLS * CELL, wy + 44); ctx.lineTo(OX, wy + 44);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    for (let x = 0; x <= COLS * CELL; x += 24) {
      const cy = wy - 6 - Math.sin(t * 4 + x * 0.05) * 7;
      if (x === 0) ctx.moveTo(OX + x, cy + 12);
      ctx.quadraticCurveTo(OX + x + 12, cy - 14, OX + x + 24, cy + 12);
    }
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (let x = 30; x < COLS * CELL; x += 86) {
      ctx.beginPath(); ctx.arc(OX + x, wy - 26 - Math.sin(t * 5 + x) * 6, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(OX + x + 22, wy - 38 - Math.cos(t * 4 + x) * 6, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // racers: Mira is a BIG named threat, hero oversized to match
  const heroDist = Math.max(0, (findPath(maze, hero, maze.exit, blockedCells(elapsed)) || []).length - 1);
  const rivalDist = Math.max(0, rivalPath.length - 1 - Math.floor(rival.progress));
  const [hx, hy] = cellPx(hero.px, hero.py);
  drawHero(ctx, hx, hy, 64, hero.facing, t);
  const [rx, ry] = cellPx(rival.px, rival.py);
  drawRival(ctx, rx, ry, 78, t);
  tag(ctx, `YOU · ${heroDist} to beacon`, hx, hy - 74, CORAL, "#fff6dd", 14);
  tag(ctx, `MIRA · ${rivalDist} to beacon`, rx + 26, ry - 92, "#d90429", "#fff6dd", 14);
  tag(ctx, "EXIT BEACON", ex - 14, ey - 82, CORAL, "#fff6dd", 15);
  // danger banner: the race gap in one glance
  const gap = heroDist - rivalDist;
  const banner = gap > 0 ? `⚠ MIRA ${gap} CELLS AHEAD — CATCH HER!`
    : gap < 0 ? `MIRA ${-gap} CELLS BEHIND — DON'T STOP!` : "DEAD HEAT WITH MIRA!";
  ctx.save();
  ctx.font = "900 25px Georgia, serif";
  const bw = ctx.measureText(banner).width + 44;
  ctx.fillStyle = gap > 0 ? "#d90429" : TEAL;
  roundRect(ctx, 640 - bw / 2, OY + 8, bw, 42, 21); ctx.fill();
  ctx.strokeStyle = "#fff6dd"; ctx.lineWidth = 3;
  roundRect(ctx, 640 - bw / 2, OY + 8, bw, 42, 21); ctx.stroke();
  ctx.fillStyle = "#fff6dd"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(banner, 640, OY + 30);
  ctx.restore();
  return { heroDist, rivalDist };
}

function drawTop(race) {
  const left = timeLeft(elapsed, valves, floodDrain);
  panel(ctx, 12, 10, 1256, 62, INK);
  text(ctx, "DAWN DOOR DASH", 28, 32, 27, GOLD, "left", "900");
  text(ctx, `24 Mazes · ${PAR_SECONDS}-Second Par · Exit Beacon Race · Daily & Endless`, 28, 57, 14, PAPER);
  const eq = `${RUN_SECONDS} - ${elapsed.toFixed(1)} + ${valves}x2 - ${floodDrain.toFixed(1)} = ${left.toFixed(1)}s LEFT`;
  text(ctx, eq, 640, 32, 23, "#fff6dd", "center", "900");
  bar(ctx, 470, 50, 340, 12, left / RUN_SECONDS, left < 15 ? CORAL : GOLD, "#2c5a73");
  text(ctx, `Maze ${mazeIndex + 1}/24 · ${mazeName(mazeIndex)}`, 1252, 32, 19, PAPER, "right", "900");
  text(ctx, mode === "daily" ? `DAILY seed ${dailySeed()}` : mode === "endless" ? `ENDLESS chain ${mazeIndex + 1}` : "DAWN ATLAS",
    1252, 57, 14, GOLD, "right");
}

function drawLeft(race) {
  panel(ctx, 12, 84, 184, 560);
  text(ctx, "EXIT BEACON RACE", 104, 106, 15, CORAL, "center", "900");
  text(ctx, `YOU ${race.heroDist}`, 28, 140, 24, CORAL, "left", "900");
  text(ctx, `MIRA ${race.rivalDist}`, 28, 176, 24, "#d90429", "left", "900");
  const lead = race.rivalDist - race.heroDist;
  text(ctx, lead > 0 ? `You lead by ${lead}` : lead < 0 ? `Mira leads by ${-lead}` : "Dead heat!", 28, 212, 16, lead >= 0 ? CORAL : "#d90429", "left", "900");
  text(ctx, "cells to beacon", 28, 238, 13, INK, "left", "400");

  text(ctx, "3 DAWN DOORS", 104, 286, 15, CORAL, "center", "900");
  GATES.forEach((g, i) => {
    const st = gateState(g, elapsed);
    const y = 316 + i * 62;
    text(ctx, g.name, 24, y, 13.5, INK, "left", "900");
    text(ctx, st.open ? `OPEN · flood +${g.water}%` : `shut · ${st.label}`, 24, y + 20, 13, st.open ? WATER : CORAL);
    bar(ctx, 24, y + 32, 152, 8, st.open ? 1 : elapsed / g.opensAt, st.open ? WATER : GOLD);
  });

  text(ctx, "PRICED DILEMMA", 104, 520, 15, CORAL, "center", "900");
  panel(ctx, 22, 536, 164, 96, "#fff0d6");
  text(ctx, "WET −18 steps", 32, 558, 16, WATER, "left", "900");
  text(ctx, "≈6s drain", 32, 582, 15, INK, "left", "700");
  text(ctx, "DRY +18 steps", 32, 604, 16, TEAL, "left", "900");
  text(ctx, "0s drain", 32, 626, 15, INK, "left", "700");
}

function drawRight() {
  panel(ctx, 1084, 84, 184, 560);
  const pct = map.percent();
  text(ctx, "MAP FILLS AS YOU GO", 1176, 106, 14, CORAL, "center", "900");
  text(ctx, `${pct}%`, 1176, 142, 40, INK, "center", "900");
  text(ctx, `${map.count()} / ${map.total} corridors inked`, 1176, 172, 13, INK, "center", "400");
  bar(ctx, 1100, 188, 152, 14, pct / 100, GOLD);
  // mini map
  const mx = 1104, my = 216, mw = 144, mh = 92;
  ctx.fillStyle = "#f3e2ba"; ctx.fillRect(mx, my, mw, mh);
  for (const c of maze.cells) {
    ctx.fillStyle = c.wall ? "#7a4a21" : map.has(c.x, c.y) ? GOLD : "#e9d9b8";
    ctx.fillRect(mx + c.x * (mw / COLS), my + c.y * (mh / ROWS), mw / COLS + .5, mh / ROWS + .5);
  }
  ctx.fillStyle = CORAL;
  ctx.beginPath(); ctx.arc(mx + (hero.x + .5) * mw / COLS, my + (hero.y + .5) * mh / ROWS, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(mx + (maze.exit.x + .5) * mw / COLS, my + (maze.exit.y + .5) * mh / ROWS, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b98a3e"; ctx.strokeRect(mx, my, mw, mh);

  text(ctx, "RUN COUNTERS", 1176, 336, 15, CORAL, "center", "900");
  const rows = [
    ["Steps", `${steps}`],
    ["Valves", `${valves}/5 (+${valves * 2}s)`],
    ["Flood", `${floodPercent(waterLevel(elapsed))}%`],
    ["Score", `${score(runState())}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 1100, 372 + i * 42, 16, INK, "left", "400");
    text(ctx, v, 1252, 372 + i * 42, 17, INK, "right", "900");
  });
  const ng = nextGate(elapsed);
  panel(ctx, 1096, 552, 160, 76, ng ? "#ffe3d6" : "#dff2e4");
  text(ctx, ng ? "NEXT DOOR" : "ALL DOORS OPEN", 1176, 572, 13, CORAL, "center", "900");
  text(ctx, ng ? `${ng.name}` : "Water is in. Run!", 1176, 594, 13, INK, "center", "700");
  text(ctx, ng ? gateState(ng, elapsed).label : `${floodPercent(3)}% flooded`, 1176, 614, 13, WATER, "center", "900");
}

function drawBottom() {
  panel(ctx, 12, 656, 1256, 132, INK);
  text(ctx, message, 28, 694, 24, GOLD, "left", "900");
  text(ctx, "WASD move · click = path · R retry · D daily · E endless",
    28, 736, 16, PAPER);
  text(ctx, `Maze ${mazeIndex + 1}/24 · Daily seed ${dailySeed()} · Par ${PAR_SECONDS}s`,
    28, 768, 15, PAPER, "left", "400");
  // mode chips: the title promises, big
  [["24 MAZES", TEAL], ["DAILY", CORAL], ["ENDLESS", WATER]].forEach(([label, color], i) => {
    panel(ctx, 640 + i * 150, 676, 138, 44, color);
    text(ctx, label, 640 + i * 150 + 69, 698, 17, "#fff6dd", "center", "900");
  });
  // atlas pips
  for (let i = 0; i < MAZE_COUNT; i++) {
    ctx.fillStyle = i === mazeIndex ? GOLD : i < mazeIndex ? TEAL : "#2c5a73";
    ctx.beginPath(); ctx.arc(880 + i * 15, 766, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawReceipt() {
  ctx.fillStyle = "rgba(23,58,77,.55)";
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 340, 120, 600, 560, PAPER);
  text(ctx, "DAWN DOOR DASH — RECEIPT", 640, 162, 27, CORAL, "center", "900");
  text(ctx, `Maze ${mazeIndex + 1}/24 · ${mazeName(mazeIndex)} · ${mode.toUpperCase()}`, 640, 196, 16, INK, "center");
  const lines = ledgerLines(runState());
  lines.forEach(([k, v], i) => {
    const y = 238 + i * 36;
    if (k === "TIME LEFT") { ctx.fillStyle = "#ffe9b8"; ctx.fillRect(380, y - 16, 520, 32); }
    text(ctx, k, 400, y, 17, INK, "left", k === "TIME LEFT" ? "900" : "400");
    text(ctx, v, 880, y, 17, k === "TIME LEFT" ? CORAL : INK, "right", "900");
  });
  const left = timeLeft(elapsed, valves, floodDrain);
  text(ctx, `Score = ${left.toFixed(1)}x40 + ${map.percent()}x6 + ${valves}x150 - ${steps}x2 = ${score(runState())}`,
    640, 548, 17, TEAL, "center", "900");
  text(ctx, finished === "win" ? "Beacon lit before Mira — par beaten." : message, 640, 584, 16, INK, "center");
  panel(ctx, 400, 606, 220, 52, CORAL);
  text(ctx, "N · NEXT MAZE", 510, 632, 16, "#fff6dd", "center", "900");
  panel(ctx, 660, 606, 220, 52, TEAL);
  text(ctx, "E · ENDLESS", 770, 632, 16, "#fff6dd", "center", "900");
}

function drawSystems() {
  // Frame 3 job: prove the systems — atlas of 24, daily seed, endless.
  panel(ctx, 300, 150, 680, 430, PAPER);
  text(ctx, "24 MAZES · DAILY & ENDLESS", 640, 188, 26, CORAL, "center", "900");
  text(ctx, `Daily seed today: ${dailySeed()} — one maze, everyone, same dawn.`, 640, 220, 16, INK, "center");
  for (let i = 0; i < MAZE_COUNT; i++) {
    const x = 348 + (i % 8) * 76, y = 258 + Math.floor(i / 8) * 74;
    panel(ctx, x, y, 64, 60, i === mazeIndex ? "#ffe9b8" : "#fffaf0");
    text(ctx, `${i + 1}`, x + 32, y + 20, 19, i === mazeIndex ? CORAL : INK, "center", "900");
    text(ctx, mazeName(i).split(" ")[0], x + 32, y + 42, 11, INK, "center", "400");
  }
  text(ctx, "Atlas: 24 hand-seeded mazes · Daily: UTC seed · Endless: chain past 24, par stays 90s",
    640, 500, 15, TEAL, "center", "700");
  text(ctx, "Press D for Daily · E for Endless · click any corridor to ink a path",
    640, 532, 15, INK, "center", "400");
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  const t = now / 1000;
  // dawn sky wash
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, "#ffe9c9"); sky.addColorStop(.55, "#f8ecd2"); sky.addColorStop(1, "#cfe8df");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = "rgba(242,177,52,.5)";
  ctx.beginPath(); ctx.arc(640, 96, 120, 0, Math.PI * 2); ctx.fill();
  const race = drawMaze(scene ? 2.2 : t);
  drawTop(race);
  drawLeft(race);
  drawRight();
  drawBottom();
  if (scene === 3) drawSystems();
  if (scene === 4 || (finished && !scene)) drawReceipt();
  requestAnimationFrame(frame);
}

reset();
requestAnimationFrame(frame);
