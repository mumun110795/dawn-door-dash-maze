// One clock, shown as arithmetic everywhere it appears:
//   time left = 90 - elapsed + valves x 2 - flood drain
const RUN_SECONDS = 90;

function timeLeft(elapsed, valves, floodDrain) {
  return Math.max(0, RUN_SECONDS - elapsed + valves * 2 - floodDrain);
}

function ledgerLines(run) {
  const bonus = run.valves * 2;
  const left = timeLeft(run.elapsed, run.valves, run.floodDrain);
  return [
    ["Run clock", `${RUN_SECONDS}s`],
    ["Time in maze", `-${run.elapsed.toFixed(1)}s`],
    [`Brass valves x ${run.valves}`, `+${bonus}s`],
    ["Flood drain", `-${run.floodDrain.toFixed(1)}s`],
    ["TIME LEFT", `${left.toFixed(1)}s`],
    ["Steps taken", `${run.steps}`],
    ["Map inked", `${run.mapPercent}%`],
    ["Gates opened", `${run.gatesOpen} / 3`],
  ];
}

function score(run) {
  const left = timeLeft(run.elapsed, run.valves, run.floodDrain);
  return Math.round(left * 40 + run.mapPercent * 6 + run.valves * 150 - run.steps * 2);
}
