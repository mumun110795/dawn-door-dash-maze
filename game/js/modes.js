// Real title numbers: 24 mazes in the Dawn Atlas, a 90-second par on
// every maze, a Daily seed, and an Endless chain that keeps dealing mazes.
const MAZE_COUNT = 24;
const PAR_SECONDS = 90;

function dailySeed(date = new Date()) {
  const stamp = `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}-${date.getUTCDate()}`;
  let h = 2166136261;
  for (const ch of stamp) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0) % 900000 + 100000;
}

function mazeSeed(mode, index, date = new Date()) {
  if (mode === "daily") return dailySeed(date) + index * 7919;
  if (mode === "endless") return 400000 + index * 104729;
  return 90210 + index * 15485863 % 800000;
}

function mazeName(index) {
  const names = [
    "First Light", "Parchment Turn", "Sluice Steps", "Millrace Bend", "Dawn Market",
    "Bell Tower Loop", "Canal Cross", "Sun Gate", "Tide Archive", "Lantern Row",
    "Ferry Slip", "Glasshouse", "Old Aqueduct", "Beacon Stair", "Harbor Maze",
    "Clock Garden", "Salt Pan", "Rooftop Run", "Deep Lock", "Ember Court",
    "Mist Causeway", "Golden Exit", "Keeper's Trial", "The Last Dawn Door",
  ];
  return names[index % MAZE_COUNT];
}
