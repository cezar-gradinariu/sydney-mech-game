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
/* ---------- chance ---------- */
// numbers from 0 to 1 that come out the same every time for the same seed
const dicer = seed => {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
// Whatever changes a fight is decided by these. A test names the seed, and then the same page played the same way gives
// the same fight again. What is only seen or heard may use Math.random, so that a sound more or less changes nothing:
// that is sound, voices, particles and the way rubble falls
const fair = dicer(window.__seed ?? Math.random() * 2 ** 32);
let dice = fair;
// a test can ask for its own luck, and give it back
const rig = (f = fair) => (dice = f);
const R1 = () => dice() * 2 - 1,
  // one of a list
  ri = a => a[(dice() * a.length) | 0],
  J1 = () => Math.random() * 2 - 1;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const mdev = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cap = s => s[0].toUpperCase() + s.slice(1);
const tmp = V(0, 0, 0);
/* ---------- Rapier moves the pieces, three-pinata cuts them ---------- */
const CDN = 'https://cdn.jsdelivr.net/npm/';

export { $, CDN, J1, R1, V, cap, clamp, dice, dicer, lerp, mdev, ri, rig, rnd, sm, tmp, wrap };
