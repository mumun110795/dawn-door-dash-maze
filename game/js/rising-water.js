// Water rises one band per opened gate. Flooded corridors slow the hero
// and drain air; brass valves buy seconds back.

function waterLevel(elapsed) {
  return GATES.filter((g) => elapsed >= g.opensAt).length;
}

function floodedRows(level) {
  // Rows (from the bottom) under water at each level.
  return [0, 4, 8, 12][level] || 0;
}

function isFlooded(cell, level, rows) {
  return level > 0 && cell.y >= rows - floodedRows(level);
}

function floodPercent(level) {
  return [0, 24, 47, 71][level] || 0;
}

const VALVES = [
  { x: 5, y: 3 }, { x: 21, y: 5 }, { x: 11, y: 11 }, { x: 3, y: 13 }, { x: 23, y: 9 },
];
const VALVE_SECONDS = 2;
