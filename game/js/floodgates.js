// The named twist: 3 floodgates. Each one blocks a shortcut corridor and
// opens on the clock, releasing its water into the maze.
const GATES = [
  { id: 1, name: "Gate I — Sluice", x: 13, y: 3, opensAt: 25, water: 18 },
  { id: 2, name: "Gate II — Millrace", x: 7, y: 9, opensAt: 50, water: 27 },
  { id: 3, name: "Gate III — Deep Lock", x: 19, y: 13, opensAt: 75, water: 34 },
];

function gateState(gate, elapsed) {
  if (elapsed >= gate.opensAt) return { open: true, label: "OPEN — water out", secondsLeft: 0 };
  const secondsLeft = Math.ceil(gate.opensAt - elapsed);
  return { open: false, label: `opens in ${secondsLeft}s`, secondsLeft };
}

function blockedCells(elapsed) {
  const blocked = new Set();
  for (const gate of GATES) {
    if (elapsed < gate.opensAt) blocked.add(gate.y * 27 + gate.x);
  }
  return blocked;
}

function nextGate(elapsed) {
  return GATES.find((g) => elapsed < g.opensAt) || null;
}
