// The map fills as you go: every corridor cell you enter is inked in.
function createMapFill(totalOpen) {
  const seen = new Set();
  return {
    visit(x, y) { seen.add(y * 27 + x); },
    has(x, y) { return seen.has(y * 27 + x); },
    count() { return seen.size; },
    percent() { return Math.round((seen.size / totalOpen) * 100); },
    total: totalOpen,
  };
}
