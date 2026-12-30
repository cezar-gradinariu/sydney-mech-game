// The lines of height on the map in the corner, as a surveyor draws them: thin ones, every fifth thicker, blue under
// water, and the heights of the hilltops. Worked out once, while the place loads.
import { TOPO } from './balance.js';

// height, wet: functions of x and z. box: the west and north edges and the length of a side, in metres
const survey = (height, wet, [x0, z0, side]) => {
  const n = Math.ceil(side / TOPO.grid) + 1,
    at = (i, o) => o + (i / (n - 1)) * side,
    hi = new Float32Array(n * n),
    sea = new Uint8Array(n * n);
  let low = 1e9,
    top = -1e9;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        x = at(i, x0),
        z = at(j, z0);
      hi[k] = height(x, z);
      sea[k] = wet(x, z) ? 1 : 0;
      if (sea[k]) continue;
      low = Math.min(low, hi[k]);
      top = Math.max(top, hi[k]);
    }
  // flat country gets lines closer together, or it would have none
  const step = TOPO.steps.find(s => (top - low) / s <= TOPO.most) ?? TOPO.steps.at(-1),
    lines = { thin: new Path2D(), thick: new Path2D(), deep: new Path2D() },
    cell = side / (n - 1);
  // where a line comes in at one side of a square and goes out at another
  const cross = (path, level, i, j) => {
    const k = j * n + i,
      q = [hi[k], hi[k + 1], hi[k + n + 1], hi[k + n]].map(h => h - level),
      on = [];
    for (let e = 0; e < 4; e++) {
      const a = q[e],
        b = q[(e + 1) % 4];
      if (a >= 0 === b >= 0) continue;
      const f = a / (a - b);
      on.push([i + [f, 1, 1 - f, 0][e], j + [0, f, 1, 1 - f][e]]);
    }
    for (let e = 0; e + 1 < on.length; e += 2) {
      path.moveTo(at(on[e][0], x0), at(on[e][1], z0));
      path.lineTo(at(on[e + 1][0], x0), at(on[e + 1][1], z0));
    }
  };
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const k = j * n + i,
        four = [k, k + 1, k + n, k + n + 1],
        under = four.reduce((s, c) => s + sea[c], 0);
      // the shore is drawn by itself
      if (under % 4) continue;
      const hs = four.map(c => hi[c]),
        a = Math.min(...hs),
        b = Math.max(...hs),
        gap = under ? TOPO.deep : step;
      // on a cliff only the thick ones, or they run together
      const steep = (b - a) / gap > cell / TOPO.apart;
      for (let l = Math.floor(a / gap) + 1; l * gap <= b; l++) {
        const thick = l % TOPO.thick === 0;
        if (under) cross(lines.deep, l * gap, i, j);
        else if (thick || !steep) cross(thick ? lines.thick : lines.thin, l * gap, i, j);
      }
    }
  // hilltops: nothing near is higher, and the land falls away from them
  const r = Math.round(TOPO.top.near / cell),
    tops = [];
  for (let j = r; j < n - r; j += 1)
    for (let i = r; i < n - r; i += 1) {
      const k = j * n + i,
        h = hi[k];
      if (sea[k] || h < hi[k - 1] || h < hi[k + 1] || h < hi[k - n] || h < hi[k + n]) continue;
      let least = h,
        best = true;
      for (let v = -r; v <= r && best; v++)
        for (let u = -r; u <= r; u++) {
          const c = hi[k + v * n + u];
          if (c > h) {
            best = false;
            break;
          }
          least = Math.min(least, c);
        }
      const x = at(i, x0),
        z = at(j, z0);
      if (
        best &&
        h - least > step * TOPO.top.over &&
        !tops.some(t => Math.hypot(t[0] - x, t[1] - z) < TOPO.top.near)
      )
        tops.push([x, z, Math.round(h)]);
    }
  return { ...lines, step, low, top, tops };
};

export { survey };
