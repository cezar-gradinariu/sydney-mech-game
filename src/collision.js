// Ground height, and what a shot hits first.
import * as T from 'three';
import { clamp } from './core.js';
import { G, drowned, overSea, roof, terrain } from './geography.js';
import { MAP } from './maps.js';
import { solidMade, solids } from './geometry.js';
import { shellMeshes } from './landmarks.js';
import { onSpan } from './works.js';
import { rimAt, rimHit } from './craters.js';

/* ---------- finding things in the world ---------- */
const CELL = 60,
  grid = new Map(),
  ck = (i, j) => i * 4096 + j,
  near = (x, z) => grid.get(ck(Math.floor(x / CELL) + 500, Math.floor(z / CELL) + 500)) || [];
const cells = (s, f) => {
  const r = Math.hypot(s.w, s.d) + 7;
  for (let i = Math.floor((s.x - r) / CELL); i <= Math.floor((s.x + r) / CELL); i++)
    for (let j = Math.floor((s.z - r) / CELL); j <= Math.floor((s.z + r) / CELL); j++)
      f(ck(i + 500, j + 500));
};
// solids made without solid(), such as fortress walls, must be put on the grid by hand
const enter = s => cells(s, k => (grid.has(k) ? grid.get(k).push(s) : grid.set(k, [s])));
const leave = s =>
  cells(s, k => {
    const l = grid.get(k),
      i = l ? l.indexOf(s) : -1;
    if (i >= 0) l.splice(i, 1);
  });
solids.forEach(enter);
solidMade.tell = enter;
const deckAt = (x, z) => onSpan(x, z)?.y ?? null;
const ground = (x, z, y) => {
  let g = terrain(x, z) + rimAt(x, z);
  const k = deckAt(x, z);
  if (k !== null && y > k - 7) g = Math.max(g, k);
  for (const s of near(x, z)) {
    if (s.dead || s.deck || s.kind === 'h' || s.of || s.y1 > y + 3.6 || s.y1 < g) continue;
    const dx = x - s.x,
      dz = z - s.z;
    if (Math.abs(dx * s.c - dz * s.s) < s.w + 1 && Math.abs(dx * s.s + dz * s.c) < s.d + 1) g = s.y1;
  }
  return g;
};
let stamp = 0;
const ray = new T.Raycaster();
// first thing a shot meets: {t, s: solid, water, land}. `deep` ignores the surface and looks down to the bed
const BED = -8.5;
const cast = (o, d, max, deep = false) => {
  let t = max,
    hit = null,
    // starting under water, the surface doesn't count until the shot has left it
    under = deep || (overSea(o) < 0 && drowned(o.x, o.z));
  const low = (x, z) => (!drowned(x, z) ? terrain(x, z) : under ? BED : G.sea);
  stamp++;
  for (let a = 0; a <= t; a += 16) {
    const x = o.x + d.x * a,
      z = o.z + d.z * a;
    for (const s of near(x, z)) {
      if (s.st === stamp || s.dead || s.mv) continue;
      s.st = stamp;
      const px = o.x - s.x,
        pz = o.z - s.z,
        u = px * s.c - pz * s.s,
        v = px * s.s + pz * s.c,
        du = d.x * s.c - d.z * s.s,
        dv = d.x * s.s + d.z * s.c;
      let lo = 0,
        hi = t;
      for (const [p, q, a0, a1] of [
        [u, du, -s.w, s.w],
        [v, dv, -s.d, s.d],
        [o.y, d.y, s.y0, s.y1],
      ]) {
        if (Math.abs(q) < 1e-6) {
          if (p < a0 || p > a1) {
            hi = -1;
            break;
          }
        } else {
          let m = (a0 - p) / q,
            n = (a1 - p) / q;
          if (m > n) [m, n] = [n, m];
          lo = Math.max(lo, m);
          hi = Math.min(hi, n);
        }
      }
      if (lo <= hi && lo < t && lo > 0) {
        t = lo;
        hit = { s };
      }
    }
    const y = o.y + d.y * a,
      g = low(x, z);
    if (y > G.sea && !deep) under = false;
    if (MAP.under && y > roof(x, z)) {
      let l = Math.max(0, a - 16),
        h = a;
      for (let i = 0; i < 5; i++) {
        const m = (l + h) / 2;
        o.y + d.y * m > roof(o.x + d.x * m, o.z + d.z * m) ? (h = m) : (l = m);
      }
      if (h < t) {
        t = h;
        hit = { roof: 1 };
      }
      break;
    }
    if (y < g) {
      let l = Math.max(0, a - 16),
        h = a;
      for (let i = 0; i < 5; i++) {
        const m = (l + h) / 2,
          X = o.x + d.x * m,
          Z = o.z + d.z * m;
        o.y + d.y * m < low(X, Z) ? (h = m) : (l = m);
      }
      if (h < t) {
        t = h;
        hit = drowned(o.x + d.x * h, o.z + d.z * h) ? { water: 1 } : { land: 1 };
      }
      break;
    }
  }
  const rim = rimHit(o, d, t);
  if (rim < t) {
    t = rim;
    hit = { land: 1 };
  }
  if (shellMeshes.length && (o.y < 95 || d.y < 0)) {
    const b = -(o.x * d.x + o.z * d.z),
      c = clamp(b, 0, t);
    if (Math.hypot(o.x + d.x * c, o.z + d.z * c) < 125) {
      ray.set(o, d);
      ray.near = 0;
      ray.far = t;
      const h = ray.intersectObjects(shellMeshes, false)[0];
      if (h) {
        t = h.distance;
        hit = { sail: 1 };
      }
    }
  }
  return { t, hit };
};

// metres a mech this wide and this tall can walk from p straight towards x, z before it touches a wall. The same walls stop
// it here as in move(): houses give way, and whoever already stands against a wall may walk along it or away from it
const open = (p, x, z, r, tall) => {
  const far = Math.hypot(x - p.x, z - p.z) || 1,
    dx = (x - p.x) / far,
    dz = (z - p.z) / far;
  let t = far;
  stamp++;
  for (let a = 0; a <= t; a += 16)
    for (const s of near(p.x + dx * a, p.z + dz * a)) {
      if (s.st === stamp) continue;
      s.st = stamp;
      const home = s.of ?? s;
      if (s.dead || s.mv || s.deck || (home.kind === 'h' && !home.firm)) continue;
      const foot = terrain(s.x, s.z);
      if (s.y1 <= foot + 3.6 || s.y0 >= foot + tall) continue;
      const px = p.x - s.x,
        pz = p.z - s.z;
      let lo = -Infinity,
        hi = t;
      for (const [o, d, w] of [
        [px * s.c - pz * s.s, dx * s.c - dz * s.s, s.w + r],
        [px * s.s + pz * s.c, dx * s.s + dz * s.c, s.d + r],
      ])
        if (Math.abs(d) < 1e-6) {
          if (Math.abs(o) >= w) hi = -Infinity;
        } else {
          lo = Math.max(lo, (-Math.sign(d) * w - o) / d);
          hi = Math.min(hi, (Math.sign(d) * w - o) / d);
        }
      if (lo <= hi && lo > 0) t = lo;
    }
  return t;
};

export { cast, deckAt, enter, ground, leave, near, open, terrain };
