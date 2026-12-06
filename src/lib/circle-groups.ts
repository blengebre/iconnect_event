/**
 * Splits a room into small circles that are good for each other.
 *
 * A circle's quality is the sum of its pairs' two-way match scores, with a heavy
 * penalty for two people from the same company (they can talk at the office).
 * We place people greedily, then keep swapping pairs between circles while that
 * raises the total. Pure and deterministic: same input, same circles.
 */

export const CIRCLE_NAMES = [
  "Entoto", "Lalibela", "Simien", "Axum", "Gondar", "Harar", "Tana", "Bale", "Awash", "Omo",
  "Wenchi", "Langano", "Yeha", "Konso", "Menagesha", "Abijatta", "Gheralta", "Sof Omar", "Chebera", "Danakil",
];

export function circleName(position: number) {
  const base = CIRCLE_NAMES[(position - 1) % CIRCLE_NAMES.length];
  const lap = Math.floor((position - 1) / CIRCLE_NAMES.length);
  return lap ? `${base} ${lap + 1}` : base;
}

export const CIRCLE_SIZES = [4, 5, 6] as const;
const SAME_COMPANY_PENALTY = 80;

export type GroupInput = {
  /** Guest ids, any order. */
  ids: string[];
  /** Two-way fit for a pair, 0..100. Called for every pair, so keep it cheap or memoised. */
  affinity: (a: string, b: string) => number;
  company?: (id: string) => string | null | undefined;
  size: number;
  /** Guests the organizer pinned to a circle: id → circle index. They never move. */
  locked?: Map<string, number>;
  /** At least this many circles (to keep circles that hold locked guests). */
  minCircles?: number;
};

/** Circle count for a room: about `size` per circle, never a circle of one or two if avoidable. */
export function circleCount(n: number, size: number) {
  if (n <= 0) return 0;
  return Math.max(1, Math.ceil(n / size));
}

export function formGroups({ ids, affinity, company, size, locked = new Map(), minCircles = 0 }: GroupInput): string[][] {
  const people = [...new Set(ids)].sort();
  const k = Math.max(circleCount(people.length, size), minCircles, ...[...locked.values()].map((i) => i + 1));
  if (k === 0) return [];

  // Pair weights, computed once.
  const idx = new Map(people.map((id, i) => [id, i]));
  const n = people.length;
  const w: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const ci = company?.(people[i])?.trim().toLowerCase();
      const cj = company?.(people[j])?.trim().toLowerCase();
      const v = affinity(people[i], people[j]) - (ci && ci === cj ? SAME_COMPANY_PENALTY : 0);
      w[i][j] = v;
      w[j][i] = v;
    }
  }

  // Balanced capacities: sizes differ by at most one.
  const cap = Array.from({ length: k }, (_, c) => Math.floor(n / k) + (c < n % k ? 1 : 0));
  const groups: number[][] = Array.from({ length: k }, () => []);
  const where = new Array<number>(n).fill(-1);
  const fixed = new Array<boolean>(n).fill(false);

  for (const [id, c] of locked) {
    const i = idx.get(id);
    if (i === undefined || c >= k) continue;
    groups[c].push(i);
    where[i] = c;
    fixed[i] = true;
  }
  // A circle may hold more locked guests than its share; take the excess from the largest others.
  for (let c = 0; c < k; c++) {
    while (groups[c].length > cap[c]) {
      // Take from the circle with the most free room, so no single circle shrinks a lot.
      let donor = -1;
      for (let d = 0; d < k; d++) if (d !== c && cap[d] > groups[d].length && cap[d] > 1 && (donor < 0 || cap[d] > cap[donor])) donor = d;
      if (donor < 0) break;
      cap[donor]--; cap[c]++;
    }
  }

  const gain = (i: number, g: number[]) => g.reduce((s, j) => s + w[i][j], 0);

  // Greedy: people with the strongest best match go first, each to the circle they fit best.
  const top = w.map((row, i) => Math.max(0, ...row.filter((_, j) => j !== i)));
  const order = people.map((_, i) => i).filter((i) => !fixed[i]).sort((a, b) => top[b] - top[a] || a - b);
  for (const i of order) {
    let best = -1, bestScore = -Infinity;
    for (let c = 0; c < k; c++) {
      if (groups[c].length >= cap[c]) continue;
      // Empty circles score a little above zero so early people spread out instead of piling up.
      const s = groups[c].length ? gain(i, groups[c]) / groups[c].length : 1;
      if (s > bestScore) { bestScore = s; best = c; }
    }
    if (best < 0) best = groups.reduce((m, g, c) => (g.length < groups[m].length ? c : m), 0);
    groups[best].push(i);
    where[i] = best;
  }

  // Local search: swap two people between circles while it improves the total.
  for (let pass = 0; pass < 40; pass++) {
    let improved = false;
    for (let a = 0; a < n; a++) {
      if (fixed[a]) continue;
      for (let b = a + 1; b < n; b++) {
        if (fixed[b] || where[a] === where[b]) continue;
        const A = groups[where[a]], B = groups[where[b]];
        const delta = gain(a, B) - w[a][b] + gain(b, A) - w[a][b] - (gain(a, A) - w[a][a]) - (gain(b, B) - w[b][b]);
        if (delta > 0.5) {
          A[A.indexOf(a)] = b;
          B[B.indexOf(b)] = a;
          [where[a], where[b]] = [where[b], where[a]];
          improved = true;
        }
      }
    }
    if (!improved) break;
  }

  return groups.map((g) => g.map((i) => people[i]).sort());
}

/** Average pair score inside a circle, 0..100. */
export function circleFit(ids: string[], affinity: (a: string, b: string) => number) {
  let sum = 0, pairs = 0;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { sum += affinity(ids[i], ids[j]); pairs++; }
  return pairs ? Math.round(sum / pairs) : 0;
}
