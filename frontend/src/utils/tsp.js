// src/utils/tsp.js
// TSP between fixed ends: start=0, end=n-1. Nearest Neighbor + 2-Opt refinement.

export function solveTspBetweenFixedEnds(durations) {
  const n = durations.length;
  if (n <= 2) return [0, n - 1];

  const middle = [];
  for (let i = 1; i <= n - 2; i++) middle.push(i);

  const unvisited = new Set(middle);
  const seq = [0];
  let cur = 0;

  // NN
  while (unvisited.size) {
    let best = null;
    let bestCost = Infinity;
    for (const j of unvisited) {
      const cost = durations[cur][j] ?? Infinity;
      if (cost < bestCost) {
        bestCost = cost;
        best = j;
      }
    }
    seq.push(best);
    unvisited.delete(best);
    cur = best;
  }
  seq.push(n - 1);

  // 2-Opt
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 1; i < seq.length - 2; i++) {
      for (let k = i + 1; k < seq.length - 1; k++) {
        const a = seq[i - 1],
          b = seq[i],
          c = seq[k],
          d = seq[k + 1];
        const delta =
          (durations[a][c] + durations[b][d]) -
          (durations[a][b] + durations[c][d]);
        if (delta < -1e-6) {
          const mid = seq.slice(i, k + 1).reverse();
          seq.splice(i, mid.length, ...mid);
          improved = true;
        }
      }
    }
  }
  return seq;
}
