// Small helpers used everywhere.
import * as T from 'three';

const $ = i => document.getElementById(i);
/* ---------- helpers ---------- */
let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  sm = (a, b, v) => {
    v = clamp((v - a) / (b - a), 0, 1);
    return v * v * (3 - 2 * v);
  };
const V = (x, y, z) => new T.Vector3(x, y, z);
const R1 = () => Math.random() * 2 - 1;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const mdev = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cap = s => s[0].toUpperCase() + s.slice(1);
const tmp = V(0, 0, 0);
/* ---------- Rapier moves the pieces, three-pinata cuts them ---------- */
const CDN = 'https://cdn.jsdelivr.net/npm/';

export { $, CDN, R1, V, cap, clamp, lerp, mdev, rnd, sm, tmp, wrap };
