// Roads: where they run, how they are drawn on the ground, and how far any place is from one. In Sydney they are the
// clear stretches of the street grid. In the wild they leave the huts for the edge of the map, round water, rocks and
// steep ground and over the bridges. The numbers are ROAD in balance.js.
import * as T from 'three';
import { V, clamp } from './core.js';
import { OPAL, PLAIN, ROAD } from './balance.js';
import { MAP, fb, haul, inBed, tracks } from './maps.js';
import { park, sd, terrain, walled } from './geography.js';
import { roadT } from './ink.js';
import { solids } from './geometry.js';
import './wild.js';
import { spans } from './works.js';

/* ---------- a way across country ---------- */
const CELL = 20;
// a square of cells, `R` metres to each side of the middle of the map. ok: whether you can be at a point.
// links: pairs of points joined by something other than ground, such as a bridge
const country = (R, ok, links = []) => {
  const N = Math.ceil((R * 2) / CELL),
    at = i => [-50 - R + ((i % N) + 0.5) * CELL, 100 - R + (((i / N) | 0) + 0.5) * CELL],
    cellOf = (x, z) => Math.floor((z - 100 + R) / CELL) * N + Math.floor((x + 50 + R) / CELL),
    high = new Float32Array(N * N),
    free = new Uint8Array(N * N),
    over = new Map();
  for (let i = 0; i < N * N; i++) {
    const [a, b] = at(i);
    high[i] = terrain(a, b);
    free[i] = ok(a, b);
  }
  for (const [p, q] of links) {
    const a = cellOf(...p),
      b = cellOf(...q),
      l = Math.hypot(p[0] - q[0], p[1] - q[1]);
    free[a] = free[b] = 1;
    over.set(a, [b, l]);
    over.set(b, [a, l]);
  }
  // how far it is from one place to everywhere else. toll: what each metre costs in a cell, from 0.2 up
  const spread = (x, z, toll = () => 1, steepest = 0.42, climb = 3) => {
    const far = new Float32Array(N * N).fill(1e9),
      from = new Int32Array(N * N).fill(-1),
      // places to look at next, nearest first, in steps of a few metres
      queue = [[cellOf(x, z)]];
    far[queue[0][0]] = 0;
    const reach = (i, j, d) => {
      if (d >= far[j]) return;
      far[j] = d;
      from[j] = i;
      (queue[(d / 4) | 0] ??= []).push(j);
    };
    for (let q = 0; q < queue.length; q++)
      for (const i of queue[q] ?? []) {
        if (((far[i] / 4) | 0) !== q) continue;
        const X = i % N;
        for (let dz = -1; dz <= 1; dz++)
          for (let dx = -1; dx <= 1; dx++) {
            const j = i + dz * N + dx;
            if ((!dx && !dz) || X + dx < 0 || X + dx >= N || j < 0 || j >= N * N || !free[j]) continue;
            const l = Math.hypot(dx, dz) * CELL,
              up = Math.abs(high[j] - high[i]) / l;
            if (up <= steepest) reach(i, j, far[i] + l * (1 + up * climb) * toll(j));
          }
        const o = over.get(i);
        if (o) reach(i, o[0], far[i] + o[1]);
      }
    return { far, from };
  };
  const back = (from, i) => {
    const l = [];
    for (; i >= 0; i = from[i]) l.push(i);
    return l;
  };
  return { N, at, back, cellOf, free, over, spread };
};

/* ---------- drawn on the ground ---------- */
// how far each dot of the picture is from the middle of a road, 255 being ROAD.reach metres or more
const { data, width: W } = roadT.image,
  HALF = MAP.edge * ROAD.span,
  DOT = (HALF * 2) / W,
  X0 = -50 - HALF,
  Z0 = 100 - HALF;
const draw = pts => {
  const r = ROAD.reach;
  for (let k = 1; k < pts.length; k++) {
    const [ax, az] = pts[k - 1],
      [bx, bz] = pts[k],
      dx = bx - ax,
      dz = bz - az,
      ll = dx * dx + dz * dz || 1,
      i0 = Math.max(0, Math.floor((Math.min(ax, bx) - r - X0) / DOT)),
      i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + r - X0) / DOT)),
      j0 = Math.max(0, Math.floor((Math.min(az, bz) - r - Z0) / DOT)),
      j1 = Math.min(W - 1, Math.ceil((Math.max(az, bz) + r - Z0) / DOT));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = X0 + (i + 0.5) * DOT - ax,
          z = Z0 + (j + 0.5) * DOT - az,
          t = clamp((x * dx + z * dz) / ll, 0, 1),
          d = (Math.hypot(x - dx * t, z - dz * t) / r) * 255;
        if (d < data[j * W + i]) data[j * W + i] = d;
      }
  }
  roadT.needsUpdate = true;
};
// metres to the middle of the nearest road, up to ROAD.reach
const toRoad = (x, z) => {
  const i = Math.floor((x - X0) / DOT),
    j = Math.floor((z - Z0) / DOT);
  return i < 0 || j < 0 || i >= W || j >= W ? ROAD.reach : (data[j * W + i] / 255) * ROAD.reach;
};

// a line `s` metres to the left of another
const beside = (l, s) =>
  l.map(([x, z], i) => {
    const [a, b] = l[Math.max(0, i - 1)],
      [c, d] = l[Math.min(l.length - 1, i + 1)],
      n = Math.hypot(c - a, d - b);
    return [x + ((d - b) / n) * s, z - ((c - a) / n) * s];
  });

/* ---------- where they run ---------- */
// each is a list of points, ROAD.step metres apart
const roads = [];
// what stands in the way, by squares of 60 metres
const block = new Map(),
  sq = v => Math.floor(v / 60);
for (const s of solids) {
  if (s.deck) continue;
  const r = Math.max(11, Math.hypot(s.w, s.d)) + 7;
  for (let i = sq(s.x - r); i <= sq(s.x + r); i++)
    for (let j = sq(s.z - r); j <= sq(s.z + r); j++) {
      const k = i * 4096 + j;
      block.has(k) ? block.get(k).push(s) : block.set(k, [s]);
    }
}
const open = (x, z, r) =>
  // nobody drives along the edge of a cliff
  sd(x, z) > (MAP.sheer ? 45 : 8) &&
  !inBed(x, z) &&
  ![-1, 1].some(s => walled(x + s * r, z) || walled(x, z + s * r)) &&
  !block.get(sq(x) * 4096 + sq(z))?.some(
    // a small house gets as much room as a large one, because a road runs straight from one square to the next
    s => Math.hypot(s.x - x, s.z - z) < Math.max(Math.hypot(s.w, s.d), s.kind === 'h' || s.of ? 11 : 0) + r,
  );
if (MAP.city) {
  // houses keep off the streets, so all that matters is how near the wall of anything comes
  const free = (x, z, r) =>
    sd(x, z) > 8 &&
    !block.get(sq(x) * 4096 + sq(z))?.some(s => {
      const dx = x - s.x,
        dz = z - s.z;
      return (
        Math.hypot(
          Math.max(0, Math.abs(dx * s.c - dz * s.s) - s.w),
          Math.max(0, Math.abs(dx * s.s + dz * s.c) - s.d),
        ) < r
      );
    });
  // clear stretches along a street. `f` gives x and z at a distance along it
  const survey = (f, from, to) => {
    let run = [];
    const end = () => {
      if (run.length > 11) roads.push(run);
      run = [];
    };
    for (let a = from; a <= to; a += ROAD.step) {
      const p = f(a);
      free(...p, ROAD.wide.sydney + 1) && park(...p) < 0.3 ? run.push(p) : end();
    }
    end();
  };
  for (let k = -14; k <= 14; k++) {
    // the same lines as the streets drawn on the ground
    survey(a => [0.98 * ROAD.grid[0] * k - 0.2 * a, 0.2 * ROAD.grid[0] * k + 0.98 * a], -1300, 1600);
    survey(a => [0.98 * a - 0.2 * ROAD.grid[1] * k, 0.2 * a + 0.98 * ROAD.grid[1] * k], -1500, 1500);
  }
} else if (MAP.id === 'plain') {
  // one, without a bend in it, a track to the lookout and one over the railway
  const line = (n, f) => roads.push(Array.from({ length: n + 1 }, (_, i) => f(i * ROAD.step))),
    from = -50 - MAP.edge * 1.08;
  line(Math.round((MAP.edge * 2.16) / ROAD.step), a => [from + a, PLAIN.road]);
  line(30, a => [tracks[0](a), PLAIN.road + a]);
  line(112, a => [tracks[1](a), PLAIN.road - a]);
} else if (ROAD.out[MAP.id]) {
  const [hx, hz] = MAP.huts,
    n = ROAD.out[MAP.id],
    // room to each side, and more round trunks as thick as houses
    berth = MAP.id === 'gondwana' ? 12 : 7,
    // both ends of each bridge, a little way onto the bank
    ends = spans.map(b =>
      [b.secs[0].s0 - 16, b.secs.at(-1).s1 + 16].map(s => [b.at[0] + b.dir[0] * s, b.at[1] + b.dir[1] * s]),
    ),
    land = country(
      MAP.edge * 1.12,
      (x, z) => open(x, z, berth) && Math.hypot(x - MAP.fort[0], z - MAP.fort[1]) > 170,
      ends,
    ),
    used = new Set(),
    // it wanders a little, and would sooner join a road than run beside one
    rough = new Float64Array(land.free.length),
    toll = i => {
      if (used.has(i)) return 0.35;
      if (rough[i]) return rough[i];
      const [x, z] = land.at(i);
      return (rough[i] = 0.8 + fb(x * 0.012 + 30, z * 0.012 + 5) * 1.2);
    };
  // out of the middle of the huts
  let home = null;
  for (let i = 0; i < land.free.length; i++) {
    const [x, z] = land.at(i),
      d = Math.hypot(x - hx, z - hz);
    if (land.free[i] && (!home || d < home[0])) home = [d, x, z];
  }
  const slope = (p, q) =>
    Math.abs(terrain(...p) - terrain(...q)) / (Math.hypot(p[0] - q[0], p[1] - q[1]) || 1);
  const smooth = cells => {
    let l = [];
    cells.forEach((c, i) => {
      l.push({ p: land.at(c) });
      const o = land.over.get(c);
      if (!o || o[0] !== cells[i + 1]) return;
      // straight over a bridge
      const [a, b] = ends.find(e => e.some(p => land.cellOf(...p) === c)),
        [p, q] = land.cellOf(...a) === c ? [a, b] : [b, a],
        m = Math.ceil(o[1] / ROAD.step);
      l.pop();
      for (let k = 0; k <= m; k++)
        l.push({ p: [p[0] + ((q[0] - p[0]) * k) / m, p[1] + ((q[1] - p[1]) * k) / m], fixed: true });
    });
    l = l.filter(
      (q, i) =>
        q.fixed || !l[i - 1]?.fixed || Math.hypot(q.p[0] - l[i - 1].p[0], q.p[1] - l[i - 1].p[1]) > 14,
    );
    // one after another, so that each is measured from where the one before it went
    for (let k = 0; k < 5; k++)
      for (let i = 1; i < l.length - 1; i++) {
        if (l[i].fixed) continue;
        const p = [0, 1].map(a => (l[i - 1].p[a] + 2 * l[i].p[a] + l[i + 1].p[a]) / 4);
        // corners are cut only as far as there is room, and not down a bank
        if (open(...p, berth) && slope(p, l[i - 1].p) < ROAD.steep && slope(p, l[i + 1].p) < ROAD.steep)
          l[i] = { p };
      }
    const c = new T.CatmullRomCurve3(l.map(({ p }) => V(p[0], 0, p[1]))),
      m = Math.round(c.getLength() / ROAD.step);
    c.arcLengthDivisions = m * 6;
    c.updateArcLengths();
    return c.getSpacedPoints(m).map(p => [p.x, p.z]);
  };
  for (let k = 0; k < n; k++) {
    const { far, from } = land.spread(home[1], home[2], toll, ROAD.steep, 9);
    // the easiest way out in this direction
    let best = -1,
      near = 1e9;
    // underground there is no way out but the tunnels and the lift, so each road goes to one of those
    if (MAP.under) {
      const [tx, tz] = [...OPAL.tunnels, MAP.start, OPAL.drill][k];
      for (let i = 0; i < far.length; i++) {
        const [x, z] = land.at(i),
          d = Math.hypot(x - tx, z - tz);
        if (far[i] < 1e8 && d < near) [best, near] = [i, d];
      }
    }
    for (let i = 0; i < far.length && !MAP.under; i++) {
      const [x, z] = land.at(i),
        r = Math.hypot(x + 50, z - 100);
      if (r < MAP.edge * 1.02 || r > MAP.edge * 1.1 || far[i] > 1e8) continue;
      if (Math.floor(((Math.atan2(z - 100, x + 50) / 6.2832 + 1.05) % 1) * n) !== k) continue;
      if (best < 0 || far[i] < far[best]) best = i;
    }
    if (best < 0) continue;
    const cells = land.back(from, best).reverse();
    cells.forEach(c => used.add(c));
    roads.push(smooth(cells));
  }
}
roads.forEach(draw);
// the trucks' own road is three times as wide, and nobody else drives on it
if (MAP.id === 'pit') for (const s of [-8, 0, 8]) draw(beside(haul, s));

// stretches of road that start between `near` and `far` metres from a place and pass close by it, as lists of points
const waysIn = (x, z, near, far) => {
  const l = [],
    off = ([a, b]) => Math.hypot(a - x, b - z);
  for (const p of roads) {
    const c = p.reduce((a, q, i) => (off(q) < off(p[a]) ? i : a), 0);
    if (off(p[c]) > ROAD.past) continue;
    for (const s of [-1, 1])
      for (let i = c; p[i]; i += s) {
        const d = off(p[i]);
        // one that wanders about for too long is no way in
        if (Math.abs(i - c) * ROAD.step > far * 1.6) break;
        if (d < (near + far) / 2 || d > far || Math.hypot(p[i][0] + 50, p[i][1] - 100) > MAP.edge - 60)
          continue;
        l.push((s > 0 ? p.slice(c, i + 1) : p.slice(i, c + 1).reverse()).reverse());
        break;
      }
  }
  return l;
};

// a track for a while, such as the one the enemy's trucks take: only one at a time
const plain = data.slice();
const lay = pts => {
  data.set(plain);
  if (pts) draw(pts);
  roadT.needsUpdate = true;
};

export { beside, country, lay, roads, toRoad, waysIn };
