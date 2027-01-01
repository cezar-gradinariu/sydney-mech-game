// The Rust yards: a mech works that closed years ago. Halls you can walk through, gantry cranes, repair bays, trains
// that no longer run, chimneys and scrap. What is where comes first, so that rocks, trees and roads can keep off it.
// The half-built mechs that stand about here are drawn in hulks.js. The numbers are YARDS in balance.js.
import * as T from 'three';
import { V, lerp, rnd } from './core.js';
import { YARDS } from './balance.js';
import { MAP } from './maps.js';
import { H, sd } from './geography.js';
import { C, ink, scene } from './ink.js';
import { beams, boxG, solid, solids } from './geometry.js';
import { byBridge } from './works.js';

/* ---------- what is where ---------- */
const on = MAP.id === 'yards';
// ground that is built on: x and z of the middle, and how far it goes to each side
const plots = [];
const plot = (x, z, w, d) => plots.push([x, z, w / 2, d / 2]);
if (on) {
  const { tracks, sidings, halls, bays, aprons } = YARDS;
  for (const x of tracks) plot(x, 100, 9, MAP.edge * 2.4);
  for (const [z, from, to] of sidings) plot((from + to) / 2, z, to - from, 9);
  for (const [x, z, long, wide, , turn] of halls)
    turn ? plot(x, z, wide + 14, long + 30) : plot(x, z, long + 30, wide + 14);
  for (const q of [...bays, ...aprons]) plot(...q);
}
// whether something `r` metres wide would stand on any of it
const paved = (x, z, r = 0) =>
  plots.some(([a, b, w, d]) => Math.abs(x - a) < w + r && Math.abs(z - b) < d + r);

/* ---------- building it ---------- */
// half-built mechs, for hulks.js: x, z, y, which way, which one, how big, and what is missing
const hulks = [];
// boxes: x, y and z of the middle, width, height, depth, turned by, colour, tipped by
const boxes = [],
  floors = [],
  panes = [],
  stripes = [],
  lamps = [],
  steel = [],
  paint = [],
  pipes = [];
const RUSTY = ['#8a4a2e', '#9c6038', '#75503c', '#6d6259', '#7f7466', '#5f6d6b', '#a07a42', '#5a4a42'].map(C),
  LIVERY = ['#7d3f2c', '#5d7372', '#a5803f', '#6e6a62', '#8b5236', '#4f5f66'].map(C),
  // whole, dusty, or a hole in the wall
  GLASS = ['#54707a', '#6f7a72', '#2b2a2a', '#40545a'].map(C),
  any = l => l[(rnd() * l.length) | 0];
const box = (x, y, z, w, h, d, c = any(RUSTY), ry = 0, rx = 0, rz = 0) =>
  boxes.push([x, y + h / 2, z, w, h, d, ry, c, rx, rz]);
// something overhead: you walk under it, and your head stops there if you jump
const over = (x, z, w, d, ry, y0, y1) => {
  solid(x, z, w, d, ry, y0, y1);
  solids.at(-1).roof = true;
};
const wall = (x, y, z, w, h, d, c, ry = 0) => {
  box(x, y, z, w, h, d, c, ry);
  solid(x, z, w, d, ry, y - 3, y + h);
};
// a girder made of four long rods and the braces between them
const lattice = (l, a, b, w, step = w * 1.3) => {
  const way = b.clone().sub(a),
    n = Math.max(2, Math.round(way.length() / step)),
    f = way.clone().normalize(),
    s = (Math.abs(f.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(f).normalize(),
    u = f.clone().cross(s),
    at = (k, i, j) =>
      a
        .clone()
        .addScaledVector(way, k)
        .addScaledVector(s, (i * w) / 2)
        .addScaledVector(u, (j * w) / 2),
    round = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
  for (const [i, j] of round) l.push([at(0, i, j), at(1, i, j), w * 0.13]);
  for (let k = 0; k < n; k++)
    round.forEach(([i, j], q) => {
      const [i2, j2] = round[(q + 1) % 4];
      l.push([at(k / n, i, j), at((k + 1) / n, i2, j2), w * 0.07]);
    });
};
// a frame that holds a mech while people work on it
const cradle = (x, z, ry, size = 1) => {
  const y = H(x, z),
    c = Math.cos(ry),
    s = Math.sin(ry),
    P = (u, h, v) => V(x + (u * c + v * s) * size, y + h * size, z + (v * c - u * s) * size);
  for (const u of [-6.4, 6.4]) {
    for (const v of [-1.5, 4.5]) steel.push([P(u, 0, v), P(u, 15.5, v), 0.6 * size]);
    for (const h of [5.5, 10.5, 15.5]) {
      steel.push([P(u, h, -1.5), P(u, h, 4.5), 0.45 * size]);
      const p = P(u * 1.12, h, 1.5);
      box(p.x, p.y, p.z, 2.4 * size, 0.25 * size, 7 * size, RUSTY[3], ry);
    }
    steel.push([P(u, 0, -1.5), P(u, 5.5, 4.5), 0.25 * size], [P(u, 5.5, 4.5), P(u, 10.5, -1.5), 0.25 * size]);
  }
  steel.push(
    [P(-6.4, 15.5, 4.5), P(6.4, 15.5, 4.5), 0.6 * size],
    [P(0, 15.5, 4.5), P(0, 8, 2.4), 0.3 * size],
  );
  const g = P(0, 0, 0.6);
  stripes.push([g.x, y + 0.35, g.z, 15 * size, 0.5, 10 * size, ry]);
  solid(g.x, g.z, 12 * size, 7 * size, ry, y - 2, y + 15 * size);
};
const KINDS = [
  'goanna',
  'cassowary',
  'koala',
  'dingo',
  'magpie',
  'kookaburra',
  'wombat',
  'saltie',
  'pelican',
];
const LACKS = [
  ['LA', 'HD'],
  ['RA', 'LA', 'RT'],
  ['RA', 'HD'],
  ['LT', 'LA'],
  ['top'],
  ['LA', 'RA', 'HD'],
  ['RL', 'LA'],
  [],
];
let made = 0;
const stand = (x, z, ry, size = 1, lacks = LACKS[made % LACKS.length]) => {
  cradle(x, z, ry, size);
  hulks.push({ x, z, y: H(x, z) + 0.6, ry, k: KINDS[(made * 5) % KINDS.length], size, lacks });
  made++;
};

/* ---------- halls ---------- */
// open at both ends and in the middle of each side, with a raised strip of roof down the middle and a crane inside
const hall = ([x, z, L, W, tall, turn = 0, rail = 0]) => {
  const y = H(x, z),
    col = any(RUSTY),
    trim = any(RUSTY),
    thick = 1.6,
    // along the hall, and across it
    at = (u, v) => (turn ? [x + v, z + u] : [x + u, z + v]),
    put = (f, u, v, h0, lu, h, lv, ...more) => {
      const [X, Z] = at(u, v);
      f(X, y + h0, Z, ...(turn ? [lv, h, lu] : [lu, h, lv]), ...more);
    },
    lid = (u, v, h0, lu, h, lv, c) => {
      const [X, Z] = at(u, v);
      put(box, u, v, h0, lu, h, lv, c);
      over(X, Z, ...(turn ? [lv, lu] : [lu, lv]), 0, y + h0, y + h0 + h);
    },
    P = (u, h, v) => {
      const [X, Z] = at(u, v);
      return V(X, y + h, Z);
    },
    n = Math.round(L / 22),
    bay = L / n,
    door = tall * 0.72,
    gap = Math.min(W * 0.52, 74),
    // half the way in at the side
    side = Math.max(13, bay * 0.75),
    mid = W * 0.14;
  put((...q) => floors.push(q), 0, 0, 0.12, L + 26, 0.3, W + 6);
  for (const s of [-1, 1]) {
    // ends: a wall to each side of the door, and one over it
    for (const v of [-1, 1]) {
      put(wall, (s * L) / 2, (v * (gap + W)) / 4, 0, thick, tall, (W - gap) / 2, col);
      put((...q) => stripes.push(q), s * (L / 2 + 0.9), v * (gap / 2 + 1), 5, 0.5, 10, 2);
    }
    lid((s * L) / 2, 0, door, thick, tall - door, gap, trim);
    // a door that was slid open and never shut
    put(box, s * (L / 2 + 1.8), (gap + W) / 4, 0.5, 0.7, door, (W - gap) / 2 - 2, any(RUSTY));
    // long sides
    const len = L / 2 - side;
    for (const e of [-1, 1]) {
      put(wall, e * (side + len / 2), (s * W) / 2, 0, len, tall, thick, col);
      const m = Math.max(1, Math.round(len / bay));
      for (let i = 0; i < m; i++) {
        const u = e * (side + ((i + 0.5) * len) / m);
        put(box, e * (side + (i * len) / m), s * (W / 2 + 1), 0, 1.4, tall - 1, 1.6, trim);
        if (rnd() > 0.2)
          put(
            (...q) => panes.push(q),
            u,
            (s * W) / 2,
            tall * 0.72,
            (len / m) * 0.7,
            tall * 0.16,
            thick + 0.5,
            0,
            any(GLASS),
          );
        else put(box, u, s * (W / 2 + 0.3), tall * 0.5, (len / m) * 0.9, tall * 0.4, thick + 0.4, any(RUSTY));
      }
    }
    lid(0, (s * W) / 2, door * 0.8, side * 2, tall - door * 0.8, thick, trim);
  }
  // roof, with bays that fell in long ago
  for (let i = 0; i < n; i++) {
    const u = -L / 2 + (i + 0.5) * bay;
    for (const s of [-1, 1]) {
      if (rnd() < YARDS.holes) continue;
      lid(u, (s * (W / 2 + mid)) / 2, tall, bay, 1.2, W / 2 - mid, i % 3 ? RUSTY[3] : RUSTY[0]);
    }
    if (rnd() > YARDS.holes) {
      lid(u, 0, tall + 6, bay, 1, mid * 2 + 4, RUSTY[2]);
      for (const s of [-1, 1])
        put((...q) => panes.push(q), u, s * mid, tall + 3.2, bay * 0.86, 4.6, 0.5, 0, any(GLASS));
    }
  }
  // columns and trusses
  for (let i = 0; i <= n; i++) {
    const u = lerp(-L / 2 + 1.5, L / 2 - 1.5, i / n);
    for (const s of [-1, 1]) {
      if (Math.abs(u) > side) steel.push([P(u, 0, s * (W / 2 - 2)), P(u, tall, s * (W / 2 - 2)), 1.5]);
      steel.push([P(u, tall, s * mid), P(u, tall + 6, s * mid), 0.8]);
    }
    steel.push([P(u, tall - 0.6, -W / 2), P(u, tall - 0.6, W / 2), 0.9]);
    steel.push([P(u, tall - 5, -W / 2 + 2), P(u, tall - 5, W / 2 - 2), 0.7]);
    const m = Math.round(W / 9);
    for (let k = 0; k < m; k++) {
      const v = q => lerp(-W / 2 + 2, W / 2 - 2, q / m);
      steel.push([
        P(u, k % 2 ? tall - 5 : tall - 0.6, v(k)),
        P(u, k % 2 ? tall - 0.6 : tall - 5, v(k + 1)),
        0.4,
      ]);
    }
  }
  // the crane inside, on rails along both walls
  const run = tall * 0.78,
    cu = (rnd() - 0.5) * L * 0.6,
    cv = (rnd() - 0.5) * W * 0.3;
  for (const s of [-1, 1])
    paint.push([P(-L / 2, run, s * (W / 2 - 3.4)), P(L / 2, run, s * (W / 2 - 3.4)), 1.1]);
  for (const s of [-2, 2])
    paint.push([P(cu + s, run + 1.4, 3.4 - W / 2), P(cu + s, run + 1.4, W / 2 - 3.4), 1.6]);
  put(box, cu, cv, run + 2, 6, 2.6, 6, LIVERY[2]);
  steel.push([P(cu, run + 2, cv), P(cu, run * 0.45, cv), 0.25]);
  put(box, cu, cv, run * 0.45 - 2, 1.6, 2.4, 1.2, RUSTY[7]);
  for (let u = -L / 2 + bay; u < L / 2; u += bay * 2)
    if (rnd() < 0.7) {
      steel.push([P(u, tall - 5, 0), P(u, tall - 11, 0), 0.12]);
      const p = P(u, tall - 11.6, 0);
      lamps.push([p.x, p.y, p.z, 2.4, 0.7, 2.4]);
    }
  // mechs along both sides, clear of the doors and of the middle
  const big = tall > 70 ? 2.4 : 1,
    step = 21 * big;
  for (const s of [-1, 1])
    for (let u = side + step * 0.55; u < L / 2 - step * 0.4; u += step)
      for (const e of [-1, 1]) {
        const [X, Z] = at(e * u, s * (W / 2 - 6 - 6.5 * big));
        if (rnd() < 0.72) stand(X, Z, (turn ? Math.PI / 2 : 0) + (s > 0 ? 0 : Math.PI), big);
        else heap(X, Z, 5 * big);
      }
  // a chimney or two up the outside
  if (!rail)
    for (const e of [-1, 1]) {
      const p = P(e * L * 0.36, 0, W / 2 + 4);
      pipes.push([p, p.clone().setY(y + tall + 9), 1.5, RUSTY[1]]);
    }
};

/* ---------- cranes ---------- */
// one that strides over whatever is under it
const gantry = ([x, z, span, tall, turn = 0, load = '']) => {
  const y = H(x, z),
    P = (u, h, v) => (turn ? V(x + v, y + h, z + u) : V(x + u, y + h, z + v)),
    half = span / 2,
    foot = tall * 0.17;
  for (const s of [-1, 1]) {
    for (const v of [-1, 1]) {
      lattice(paint, P(s * half, 3, v * foot), P(s * (half - 5), tall, v * foot * 0.35), 5);
      const p = P(s * half, 0, v * foot);
      box(p.x, y, p.z, turn ? 13 : 6, 4, turn ? 6 : 13, RUSTY[7]);
      stripes.push([p.x, y + 4.6, p.z, turn ? 13.2 : 6.2, 1.2, turn ? 6.2 : 13.2]);
      solid(p.x, p.z, turn ? 13 : 7, turn ? 7 : 13, 0, y - 3, y + tall);
    }
    paint.push([P(s * half, 9, -foot), P(s * half, 9, foot), 2.2]);
    // the rails it ran on
    paint.push([P(s * half, 0.4, -foot - 45), P(s * half, 0.4, foot + 45), 0.7]);
    for (const v of [-1, 1])
      steel.push([P(s * half, 9, v * foot), P(s * (half - 2.5), tall * 0.5, -v * foot * 0.67), 1.1]);
  }
  for (const v of [-6, 6]) lattice(paint, P(-half - 16, tall + 4, v), P(half + 16, tall + 4, v), 8, 11);
  const m = P(0, 0, 0);
  over(m.x, m.z, turn ? 22 : span + 32, turn ? span + 32 : 22, 0, y + tall, y + tall + 8.5);
  // the trolley, its cab, and a hook as big as a house
  const u = (rnd() - 0.5) * span * 0.3,
    c = P(u, tall + 8, 0);
  box(c.x, c.y, c.z, 15, 6, 15, LIVERY[2]);
  const cab = P(half - 16, tall - 7, 9);
  box(cab.x, cab.y, cab.z, 6, 6, 6, LIVERY[1]);
  panes.push([cab.x, cab.y + 3.4, cab.z, 6.4, 2.4, 6.4, 0, GLASS[0]]);
  const low = tall * (load ? 0.68 : 0.42);
  for (const [a, b] of [
    [-3, -3],
    [3, -3],
    [3, 3],
    [-3, 3],
  ])
    steel.push([P(u + a, tall + 8, b), P(u + a * 0.4, low, b * 0.4), 0.3]);
  const h = P(u, low - 5, 0);
  box(h.x, h.y, h.z, 5, 5.5, 4, LIVERY[2]);
  steel.push([P(u, low - 5, 0), P(u, low - 10, 0), 1.3], [P(u, low - 10, 0), P(u + 3.4, low - 9, 0), 1.3]);
};
// one on a tower, with a long arm. A broken one has its arm on the ground
const jib = ([x, z, tall, reach, a, broken = 0]) => {
  const y = H(x, z),
    P = (o, h, s = 0) =>
      V(x + Math.cos(a) * o - Math.sin(a) * s, y + h, z + Math.sin(a) * o + Math.cos(a) * s),
    base = tall * 0.3;
  for (const i of [-7, 7])
    for (const j of [-7, 7]) {
      paint.push([V(x + i, y - 1, z + j), V(x + i * 0.5, y + base, z + j * 0.5), 1.8]);
      solid(x + i * 0.9, z + j * 0.9, 3, 3, 0, y - 3, y + base);
    }
  box(x, y + base, z, 11, 2, 11, LIVERY[4]);
  over(x, z, 9, 9, 0, y + base, y + tall + 6);
  lattice(paint, V(x, y + base, z), V(x, y + tall, z), 5.5);
  const c = P(-3, tall);
  box(c.x, c.y, c.z, 17, 7, 9, LIVERY[1], -a);
  const w = P(-15, tall + 0.5);
  box(w.x, w.y, w.z, 8, 7, 9, RUSTY[7], -a);
  const g = P(6.2, tall + 1.4, 3);
  panes.push([g.x, g.y + 2, g.z, 4, 3.4, 4, -a, GLASS[0]]);
  const top = P(-2, tall + 20);
  paint.push([P(3, tall + 6, 3), top, 0.9], [P(3, tall + 6, -3), top, 0.9], [P(-9, tall + 6), top, 0.9]);
  if (broken) {
    const knee = P(reach * 0.3, tall * 0.72),
      end = P(reach * 0.82, 0);
    end.y = H(end.x, end.z) + 2;
    lattice(paint, P(5, tall + 3), knee, 3.6);
    lattice(paint, knee, end, 3.6);
    steel.push([top, knee, 0.25]);
    solid(
      ...P(reach * 0.7, 0)
        .toArray()
        .filter((_, i) => i !== 1),
      reach * 0.24,
      6,
      -a,
      y - 3,
      y + 7,
    );
    return;
  }
  const tip = P(reach, tall + reach * 0.42);
  lattice(paint, P(5, tall + 3), tip, 3.6);
  steel.push([top, tip, 0.3], [top, P(reach * 0.55, tall + reach * 0.24), 0.25]);
  steel.push([tip, tip.clone().setY(y + tall * 0.5), 0.22]);
  box(tip.x, y + tall * 0.5 - 3, tip.z, 2, 3, 1.6, LIVERY[2]);
};

/* ---------- railway ---------- */
const sleepers = [];
const track = (x, z0, z1, turn = 0) => {
  const G = MAP.edge * 1.15;
  // in lengths, so that it follows the ground where that isn't level
  for (let a = Math.max(z0, 100 - G); a < Math.min(z1, 100 + G); a += 50) {
    const b = Math.min(a + 50, z1),
      P = (q, s) => {
        const [X, Z] = turn ? [q, x + s] : [x + s, q];
        return V(X, H(X, Z), Z);
      };
    if (sd(...(turn ? [a, x] : [x, a])) < 6) continue;
    const m = P(a, 0).lerp(P(b, 0), 0.5);
    floors.push(turn ? [m.x, m.y, m.z, b - a, 0.5, 6.4] : [m.x, m.y, m.z, 6.4, 0.5, b - a]);
    for (const s of [-1.7, 1.7])
      steel.push([P(a, s).add({ x: 0, y: 0.75, z: 0 }), P(b, s).add({ x: 0, y: 0.75, z: 0 }), 0.3]);
    for (let q = a; q < b; q += 3.4) {
      const p = P(q, 0);
      sleepers.push(turn ? [p.x, p.y + 0.4, p.z, 0.9, 0.35, 5.2] : [p.x, p.y + 0.4, p.z, 5.2, 0.35, 0.9]);
    }
  }
};
// what runs on it. Each is 19 metres from buffer to buffer
const CAR = 19;
const wagon = (x, z, kind, ry = 0, tip = 0) => {
  const y = H(x, z) + 0.9,
    c = any(LIVERY),
    s = Math.sin(ry),
    k = Math.cos(ry),
    at = (u, v) => [x + u * k + v * s, z + v * k - u * s],
    put = (u, h, v, w, t, d, col = c) => {
      const [X, Z] = at(u, v);
      box(X, y + h, Z, w, t, d, col, ry, 0, tip);
    };
  put(0, 1, 0, 4.6, 0.8, 17.4, RUSTY[7]);
  for (const v of [-6, 6]) put(0, 0, v, 3.8, 1.3, 4, RUSTY[7]);
  let tall = 6.4;
  if (kind === 'loco') {
    put(0, 1.8, 2, 3.4, 3.6, 12.4);
    put(0, 1.8, -5.4, 4.6, 5, 4.4);
    put(0, 1.8, -7.9, 4.2, 2.6, 1);
    const [X, Z] = at(0, -5.4);
    panes.push([X, y + 5.6, Z, 4.8, 1.5, 4.6, ry, GLASS[2]]);
    for (const v of [0, 3, 6]) put(0, 5.4, v, 1.6, 0.8, 1.6, RUSTY[3]);
    stripes.push([...[at(0, -8.5)].map(([a, b]) => [a, y + 1.6, b])[0], 4.6, 1.2, 0.3, ry]);
  } else if (kind === 'box') {
    put(0, 1.8, 0, 4.7, 5.2, 16.6);
    put(0, 2.2, 0, 4.9, 4.4, 4, any(LIVERY));
    tall = 7.8;
  } else if (kind === 'tank') {
    const [a, b] = [at(0, -7.8), at(0, 7.8)];
    pipes.push([V(a[0], y + 3.9, a[1]), V(b[0], y + 3.9, b[1]), 2.2, c]);
    put(0, 5.8, 0, 1.6, 1.1, 1.6, RUSTY[3]);
    tall = 7;
  } else if (kind === 'open') {
    for (const u of [-2.2, 2.2]) put(u, 1.8, 0, 0.3, 2.8, 16.6);
    for (const v of [-8.2, 8.2]) put(0, 1.8, v, 4.6, 2.8, 0.3);
    for (let i = 0; i < 7; i++) {
      const [X, Z] = at((rnd() - 0.5) * 2, -6.6 + i * 2.2);
      box(X, y + 2.6, Z, 1 + rnd() * 2, 1 + rnd() * 1.6, 1 + rnd() * 2, any(RUSTY), rnd() * 3, rnd(), rnd());
    }
  } else {
    // a flat one, with a leg or an arm of somebody's mech on it
    const [X, Z] = at(0, 0);
    hulks.push({ x: X, z: Z, y: y + 3.4, ry, k: any(KINDS), size: 1, limb: true });
    for (const v of [-4, 4]) put(0, 1.8, v, 4.2, 0.6, 0.8, RUSTY[6]);
    tall = 5;
  }
  solid(x, z, 5, 18, ry, y - 3, y + tall);
};
const train = ([track, from, kinds]) =>
  kinds.split(' ').forEach((k, i) => k !== '-' && wagon(YARDS.tracks[track], from + i * CAR, k));

/* ---------- smaller things ---------- */
// scrap in a pile
function heap(x, z, r) {
  const y = H(x, z);
  for (let i = 0; i < 9 + r * 1.6; i++) {
    const a = rnd() * 6.283,
      q = Math.sqrt(rnd()),
      s = 0.7 + rnd() * r * 0.42;
    box(
      x + Math.cos(a) * q * r,
      y + (1 - q) * r * 0.62 - s * 0.4,
      z + Math.sin(a) * q * r,
      s * (0.6 + rnd()),
      s * (0.3 + rnd() * 0.6),
      s * (0.6 + rnd() * 1.4),
      any(RUSTY),
      rnd() * 3,
      rnd() - 0.5,
      rnd() - 0.5,
    );
  }
  for (let i = 0; i < 3; i++) {
    const a = rnd() * 6.283;
    pipes.push([
      V(x + Math.cos(a) * r, y + 0.4, z + Math.sin(a) * r),
      V(x - Math.cos(a) * r * 0.4, y + r * (0.5 + rnd() * 0.5), z - Math.sin(a) * r * 0.4),
      0.25 + r * 0.03,
      any(RUSTY),
    ]);
  }
  solid(x, z, r * 1.35, r * 1.35, 0.4, y - 3, y + r * 0.5);
}
const crates = (x, z, ry, n = 3) => {
  const y = H(x, z);
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * 6.6,
      X = x + Math.cos(ry) * o,
      Z = z - Math.sin(ry) * o,
      up = 1 + ((rnd() * 3) | 0);
    for (let k = 0; k < up; k++)
      box(X, y + k * 6, Z, 5.8, 5.9, 14, any(LIVERY), ry + (k ? (rnd() - 0.5) * 0.12 : 0));
    solid(X, Z, 5.8, 14, ry, y - 3, y + up * 6);
  }
};
const chimney = ([x, z, tall, r]) => {
  const y = H(x, z);
  const o = new T.Mesh(new T.CylinderGeometry(r * 0.62, r, tall, 20, 1).translate(0, tall / 2, 0), mBrick);
  o.position.set(x, y - 1, z);
  scene.add(o);
  for (const k of [0.3, 0.6, 0.96]) {
    const q = lerp(r, r * 0.62, k) * 1.06;
    pipes.push([V(x, y + tall * k - 1, z), V(x, y + tall * k + 1, z), q, RUSTY[7]]);
  }
  box(x, y, z, r * 2.6, 6, r * 2.6, RUSTY[4]);
  solid(x, z, r * 2, r * 2, 0, y - 3, y + tall);
};
const cooler = ([x, z, tall, r]) => {
  const y = H(x, z),
    l = [];
  for (let i = 0; i <= 14; i++) {
    const k = i / 14;
    l.push(new T.Vector2(r * (0.62 + 0.38 * Math.pow(Math.abs(k - 0.72) / 0.72, 1.7)), k * tall));
  }
  const o = new T.Mesh(new T.LatheGeometry(l, 36), mStack);
  o.position.set(x, y + 5, z);
  scene.add(o);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 6.283,
      b = ((i + 0.5) / 22) * 6.283;
    steel.push([
      V(x + Math.cos(a) * r * 1.05, y - 1, z + Math.sin(a) * r * 1.05),
      V(x + Math.cos(b) * r * 0.99, y + 6, z + Math.sin(b) * r * 0.99),
      1.2,
    ]);
  }
  for (const a of [0, 0.785]) solid(x, z, r * 1.45, r * 1.45, a, y - 3, y + tall);
};
let mBrick, mStack;
// a pipe on legs, high enough to walk under
const pipeline = ([x0, z0, x1, z1]) => {
  const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 34);
  for (let i = 0; i < n; i++) {
    const P = (k, s, h) => {
      const x = lerp(x0, x1, k),
        z = lerp(z0, z1, k) + s;
      return V(x, H(x, z) + h, z);
    };
    for (const s of [-1.8, 1.8]) {
      // one length of it came down
      const low = i % 7 === 4 && s > 0;
      pipes.push([P(i / n, s, 22), P((i + 1) / n, s, low ? 1.5 : 22), 1.35, RUSTY[low ? 0 : 5]]);
      steel.push([P(i / n, s * 2, 0), P(i / n, s, 23), 0.8]);
    }
    steel.push([P(i / n, -4, 20.4), P(i / n, 4, 20.4), 0.8]);
    const p = P(i / n, 0, 0);
    solid(p.x, p.z, 1.4, 6, 0, p.y - 3, p.y + 23);
  }
};

/* ---------- all of it ---------- */
const boxes3 = (mat, l, geo = boxG) => {
  const I = new T.InstancedMesh(geo, mat, Math.max(1, l.length)),
    o = new T.Object3D();
  o.rotation.order = 'YXZ';
  I.count = l.length;
  l.forEach(([x, y, z, w, h, d, ry = 0, c, rx = 0, rz = 0], i) => {
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.scale.set(w, h, d);
    o.updateMatrix();
    I.setMatrixAt(i, o.matrix);
    if (c) I.setColorAt(i, c);
  });
  I.frustumCulled = false;
  scene.add(I);
};
const rods = (mat, l) => {
  const g = new T.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2),
    I = new T.InstancedMesh(g, mat, l.length),
    o = new T.Object3D();
  l.forEach(([a, b, r, c], i) => {
    o.position.copy(a).lerp(b, 0.5);
    o.lookAt(b);
    o.scale.set(r, r, a.distanceTo(b));
    o.updateMatrix();
    I.setMatrixAt(i, o.matrix);
    I.setColorAt(i, c);
  });
  I.frustumCulled = false;
  scene.add(I);
};
// everything put on the lists above, drawn. Other places build with the same parts, and call this once
// clean: looked after, so without the rust and the oil
const raise = clean => {
  const white = C('#ffffff'),
    mode = clean ? 0 : 7,
    plate = ink({ mode, c: white, id: 0.7, lo: 0.3, hi: 0.86, ink: 0.4 });
  boxes3(plate, boxes);
  boxes3(ink({ mode: clean ? 0 : 9, c: C('#8f877b'), id: 0.25, lo: 0.22, hi: 0.5, ink: 0.2 }), floors);
  boxes3(ink({ c: white, id: 0.95, lo: 0.4, hi: 0.85, ink: 0.3 }), panes);
  boxes3(ink({ mode: 8, c: C('#c79a3a'), id: 0.5, lo: 0.4, hi: 0.8, ink: 0.3 }), stripes);
  boxes3(ink({ c: C('#ffe2a0'), id: 0.2, lo: 0.95, hi: 1, ink: 0.02, glow: 1, hot: 0.8 }), lamps);
  boxes3(ink({ c: C('#5b4636'), id: 0.8, lo: 0.4, hi: 0.85, ink: 0.4 }), sleepers);
  beams(ink({ mode, c: C('#6b4a3a'), id: 0.9, lo: 0.45, hi: 0.92, ink: 0.4 }), steel);
  beams(ink({ mode, c: C('#b98238'), id: 0.6, lo: 0.35, hi: 0.86, ink: 0.35 }), paint);
  rods(ink({ mode, c: white, id: 0.6, lo: 0.3, hi: 0.86, ink: 0.4 }), pipes);
};
const buildYards = () => {
  const Y = YARDS,
    far = Math.hypot;
  mBrick = ink({ mode: 1, local: 1, c: C('#8d5a44'), id: 0.8, lo: 0.3, hi: 0.8, ink: 0.4 });
  mStack = ink({ mode: 1, local: 1, c: C('#a89c8c'), id: 0.75, lo: 0.2, hi: 0.72, ink: 0.35, two: 1 });
  for (const x of Y.tracks) track(x, -4000, 4000);
  for (const [z, from, to] of Y.sidings) track(z, from, to, 1);
  for (const [x, z, w, d] of [...Y.aprons, ...Y.bays]) floors.push([x, H(x, z) + 0.05, z, w, 0.3, d]);
  Y.halls.forEach(hall);
  // repair bays in the open: a row of cradles facing the way in
  for (const [x, z, w, d] of Y.bays)
    for (let u = -w / 2 + 14; u <= w / 2 - 14; u += 28)
      for (const s of [-1, 1])
        rnd() < 0.8
          ? stand(x + u, z + s * (d / 2 - 12), s > 0 ? 0 : Math.PI)
          : heap(x + u, z + s * (d / 2 - 12), 6);
  Y.gantries.forEach(gantry);
  Y.jibs.forEach(jib);
  Y.trains.forEach(train);
  Y.chimneys.forEach(chimney);
  Y.coolers.forEach(cooler);
  Y.pipes.forEach(pipeline);
  // the great ones that were never finished
  for (const [x, z, k, size, lacks] of Y.giants) {
    hulks.push({ x, z, y: H(x, z), ry: Math.PI, k, size, lacks });
    solid(x, z, 11 * size, 8 * size, 0, H(x, z) - 3, H(x, z) + 13 * size);
    for (const s of [-1, 1]) {
      const X = x + s * 8.4 * size;
      for (const v of [-9, 9]) steel.push([V(X, H(X, z), z + v), V(X, H(X, z) + 11 * size, z + v), 1.4]);
      for (let h = 9; h < 11 * size; h += 9) box(X, H(X, z) + h, z, 5, 0.4, 22, RUSTY[3]);
    }
  }
  // and everything that was left lying about
  const free = (x, z, r) =>
    sd(x, z) > 18 + r &&
    far(x + 50, z - 100) < MAP.edge * 1.04 &&
    far(x - MAP.start[0], z - MAP.start[1]) > 80 &&
    far(x - MAP.fort[0], z - MAP.fort[1]) > 185 &&
    far(x - MAP.huts[0], z - MAP.huts[1]) > 150 &&
    !(Math.abs(x) < 48 && z > -420 && z < 760) &&
    !byBridge(x, z, r) &&
    !paved(x, z, r) &&
    !solids.some(s => far(s.x - x, s.z - z) < Math.min(far(s.w, s.d), 60) + r + 9);
  for (let i = 0, n = 0; i < 6000 && n < Y.litter; i++) {
    const a = rnd() * 6.283,
      r = Math.sqrt(rnd()) * MAP.edge,
      x = -50 + Math.cos(a) * r,
      z = 100 + Math.sin(a) * r;
    if (!free(x, z, 15)) continue;
    const k = rnd();
    if (k < 0.42) crates(x, z, any([0, 1.571, 0.2]), 2 + ((rnd() * 3) | 0));
    else if (k < 0.72) heap(x, z, 6 + rnd() * 8);
    else if (k < 0.86) wagon(x, z, any(['box', 'tank', 'open', 'flat']), rnd() * 3, rnd() < 0.4 ? 0.3 : 0);
    else stand(x, z, rnd() * 6.283);
    n++;
  }
  raise();
};
// drawn on the map: rows of x, z, width, depth, and a colour
const yardMap = () =>
  !on
    ? []
    : [
        ...YARDS.aprons.map(q => [...q, '#c9c2b6']),
        ...YARDS.bays.map(q => [...q, '#bfb2a0']),
        ...YARDS.tracks.map(x => [x, 100, 3, MAP.edge * 2.4, '#5b4636']),
        ...YARDS.sidings.map(([z, a, b]) => [(a + b) / 2, z, b - a, 3, '#5b4636']),
        ...YARDS.halls.map(([x, z, l, w, , t]) => [x, z, t ? w : l, t ? l : w, '#9c6a4c']),
        ...YARDS.coolers.map(([x, z, , r]) => [x, z, r * 1.8, r * 1.8, '#8d8a86']),
      ];

export {
  box,
  boxes3,
  buildYards,
  crates,
  floors,
  heap,
  hulks,
  lamps,
  lattice,
  over,
  paint,
  panes,
  paved,
  pipes,
  plot,
  raise,
  steel,
  stripes,
  track,
  wagon,
  wall,
  yardMap,
};
