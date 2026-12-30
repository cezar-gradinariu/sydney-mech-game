// Houses that come as 3D models: which there are, how much room each needs, and their shapes in any colours.
// tools/house.mjs makes the data.
import * as T from 'three';
import { clamp, sm } from './core.js';
import { C, ink } from './ink.js';
import cottage from './models/houses/cottage.js';
import harbour from './models/houses/harbour.js';
import queenslander from './models/houses/queenslander.js';
import station from './models/houses/station.js';
import terrace from './models/houses/terrace.js';

const FAMILY = { cottage, harbour, queenslander, station, terrace },
  HOMES = {};
for (const f in FAMILY) for (const q of FAMILY[f].homes) HOMES[q.n] = { ...q, of: FAMILY[f] };
const mHome = ink({ c: C('#ffffff'), vc: 1, panes: 1, id: 0.65, lo: 0.4, hi: 0.85, ink: 0.3, two: 1 });

// unpacked when somebody first needs it
const unpack = q => {
  if (!q.at) {
    const bytes = Uint8Array.from(atob(q.data), c => c.charCodeAt(0));
    q.at = new Int16Array(bytes.buffer, 0, q.spots);
    q.tris = new Uint16Array(bytes.buffer, q.spots * 2);
  }
  return q;
};
// what to write beside the corners of its glass: that it is glass, and a number that every corner of one window shares
const rooms = (q, from, count) => {
  const of = new Map(),
    top = k => {
      while (of.get(k) !== k) k = of.get(k);
      return k;
    },
    key = i => [0, 1, 2].map(a => q.at[q.tris[i] * 3 + a]).join();
  for (let i = from; i < from + count; i += 3) {
    const l = [key(i), key(i + 1), key(i + 2)];
    for (const k of l) if (!of.has(k)) of.set(k, k);
    for (const k of l) of.set(top(k), top(l[0]));
  }
  const out = [];
  for (let i = from; i < from + count; i++) {
    const n = top(key(i))
      .split(',')
      .reduce((a, v, c) => a + v * [12.7, 78.2, 37.7][c], 0);
    out.push(2, Math.abs(Math.sin(n) * 437.5) % 1);
  }
  return out;
};
// one house as a single shape. tint: which of its family's sets of colours. want: whether a run of a sort is in it, and
// far: only what can be seen from a long way off. lift: how much higher the ground is at x, z than under the house, for
// fences and tanks that stand beside it
const homeShape = (n, { tint = 0, want = () => true, far = false, lift } = {}) => {
  const q = unpack(HOMES[n]),
    { base, paints } = q.of,
    set = { ...base, ...paints[tint % paints.length] },
    runs = q.runs.filter(([, sort, large]) => want(sort) && (!far || large)),
    size = runs.reduce((a, r) => a + r[4], 0),
    p = new Float32Array(size * 3),
    c = new Float32Array(size * 3),
    // glass is marked, with a number for each window, so that light can come on behind it
    uv = new Float32Array(size * 2);
  let k = 0;
  for (const [slot, , , from, count] of runs) {
    const { r, g, b } = C(set[slot] ?? '#999999');
    if (slot === 'windows') uv.set(rooms(q, from, count), (k / 3) * 2);
    for (let i = from; i < from + count; i++, k += 3) {
      const at = q.tris[i] * 3,
        [x, y, z] = [q.at[at] / 100, q.at[at + 1] / 100, q.at[at + 2] / 100];
      p[k] = x;
      p[k + 1] = y + (lift ? lift(x, z) * beside(q, x, z) : 0);
      p[k + 2] = z;
      c[k] = r;
      c[k + 1] = g;
      c[k + 2] = b;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
};
// 0 in a building and on its verandah, 1 out in the yard
const beside = (q, x, z) =>
  sm(
    2.6,
    5.5,
    Math.min(
      ...q.boxes.map(([a, b, w, d]) =>
        Math.hypot(Math.max(0, Math.abs(x - a) - w / 2), Math.max(0, Math.abs(z - b) - d / 2)),
      ),
    ),
  );
// where a point of a house at x, z that faces `a` is in the world. A house that faces 0 has its front to the south
const outOf = (x, z, a, u, v) => [
  x + u * Math.cos(a) + v * Math.sin(a),
  z - u * Math.sin(a) + v * Math.cos(a),
];
// a grid of points over the ground it needs, corners and all
const spread = (n, x, z, a, step = 6) => {
  const [x0, x1, z0, z1] = HOMES[n].room,
    l = [],
    i = Math.ceil((x1 - x0) / step),
    j = Math.ceil((z1 - z0) / step);
  for (let p = 0; p <= i; p++)
    for (let q = 0; q <= j; q++) l.push(outOf(x, z, a, x0 + ((x1 - x0) * p) / i, z0 + ((z1 - z0) * q) / j));
  return l;
};
// how far a point is from the ground a house needs
const awayFrom = (n, x, z, a, px, pz) => {
  const [x0, x1, z0, z1] = HOMES[n].room,
    dx = px - x,
    dz = pz - z,
    u = dx * Math.cos(a) - dz * Math.sin(a),
    v = dx * Math.sin(a) + dz * Math.cos(a);
  return Math.hypot(u - clamp(u, x0, x1), v - clamp(v, z0, z1));
};
// the ground it needs, as a turned box: the middle, half its width and depth, and which way it faces
const roomOf = (n, x, z, a) => {
  const [x0, x1, z0, z1] = HOMES[n].room;
  return [...outOf(x, z, a, (x0 + x1) / 2, (z0 + z1) / 2), (x1 - x0) / 2, (z1 - z0) / 2, a];
};
// whether two such boxes come nearer to each other than `gap`
const meet = (p, q, gap = 0) => {
  const dx = q[0] - p[0],
    dz = q[1] - p[1];
  if (Math.hypot(dx, dz) > p[2] + p[3] + q[2] + q[3] + gap) return false;
  for (const a of [p[4], p[4] + Math.PI / 2, q[4], q[4] + Math.PI / 2]) {
    const c = Math.cos(a),
      s = Math.sin(a),
      // how far a box reaches along that line
      half = ([, , w, d, b]) => w * Math.abs(Math.cos(b - a)) + d * Math.abs(Math.sin(b - a));
    if (Math.abs(dx * c - dz * s) >= half(p) + half(q) + gap) return false;
  }
  return true;
};

export { FAMILY, HOMES, awayFrom, homeShape, mHome, meet, outOf, roomOf, spread };
