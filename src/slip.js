// The rooms of Headquarters, each as far as it is built, for the island in isle.js. And the morning sky behind a mech on
// the pages.
import * as T from 'three';
import { C, ink } from './ink.js';
import { mesh } from './geometry.js';
import { tg } from './mechs.js';

const flat = (c, id, lo = 0.3, hi = 0.8, i = 0.3) => ink({ c: C(c), id, lo, hi, ink: i, flat: 1 });
let inks = null;
const colours = () =>
  (inks ??= {
    sea: flat('#3f86a0', 0.1, 0.1, 0.4, 0.1),
    crest: flat('#d5e6df', 0.1, 0, 0.2, 0.05),
    rock: flat('#d0a368', 0.34, 0.25, 0.75, 0.35),
    quay: flat('#bdb29c', 0.62, 0.2, 0.7, 0.3),
    grass: flat('#6b9a4a', 0.27, 0.2, 0.7, 0.25),
    leaf: flat('#4f8442', 0.75, 0.25, 0.75, 0.35),
    wall: flat('#ecdcb6', 0.44, 0.1, 0.6, 0.25),
    wood: flat('#a8794e', 0.56, 0.25, 0.8, 0.35),
    tin: flat('#8fa5a8', 0.7, 0.2, 0.75, 0.3),
    roof: flat('#5f7f92', 0.82, 0.25, 0.8, 0.35),
    cloth: flat('#d8cfb8', 0.5, 0.2, 0.75, 0.3),
    dark: flat('#33363a', 0.95, 0.5, 0.95, 0.4),
    glass: flat('#cfe2dc', 0.2, 0.05, 0.4, 0.1),
    stone: flat('#dca75c', 0.44),
    green: flat('#4c7657', 0.38, 0.4, 0.85, 0.3),
  });
// x runs from left to right as you look at it, y is up, and z away from you
const at = g => {
  const M = colours();
  return {
    M,
    put: (geo, m, x, y, z, turn = 0) => mesh(geo, m, [-x, y, z], turn, null, g),
    // from the ground up
    box: (m, x, y, z, w, h, d, turn = 0) => mesh(tg(w, h, d), m, [-x, y + h / 2, z], turn, null, g),
    // a ridge along x, or away from you
    roof: (m, x, y, z, w, h, d, deep) =>
      mesh(tg(w, h, d, deep ? 0.04 : 1, deep ? 1 : 0.04), m, [-x, y + h / 2, z], 0, null, g),
    pole: (m, x, y, z, h, r = 0.25) =>
      mesh(new T.CylinderGeometry(r, r, h, 6), m, [-x, y + h / 2, z], 0, null, g),
  };
};
// windows and doors on the wall that faces you
const panes = (q, n, x, y, z, w, size = [1.5, 1.9]) => {
  for (let i = 0; i < n; i++)
    q.box(q.M.dark, x - w / 2 + (w * (i + 0.5)) / n, y, z - 0.05, size[0], size[1], 0.3);
};
const crates = (q, x, n) => {
  for (let i = 0; i < n; i++)
    q.box(
      i % 3 ? q.M.wood : q.M.green,
      x + (i % 3) * 2.9,
      i > 2 ? 2.6 : 0,
      -9 + (i % 2),
      2.6,
      2.6,
      2.6,
      i * 0.13,
    );
};
// every room at nothing, one and two steps built, standing at 0,0 on the quay
const ROOMS = {
  shop: (q, n) => {
    const { M } = q;
    if (!n) {
      for (const x of [-7, 0, 7]) for (const z of [-3, 5]) q.pole(M.wood, x, 0, z, 7, 0.4);
      return void q.box(M.tin, 0, 7, 1, 17, 0.6, 11);
    }
    const w = n > 1 ? 24 : 18;
    q.box(M.wall, 0, 0, 2, w, 8, 12);
    // a roof like the teeth of a saw
    for (let i = 0; i < w / 6; i++) q.put(tg(6, 3.4, 12, 0.06, 1), M.roof, -w / 2 + 3 + i * 6, 9.7, 2);
    q.box(M.dark, -2, 0, -4.1, 7, 6.4, 0.4);
    panes(q, 3, w / 2 - 4, 3.6, -4.1, 7);
    if (n > 1) {
      q.pole(M.quay, w / 2 - 2, 8, 6, 13, 1);
      q.box(M.green, -2, 6.8, -4.6, 9, 0.8, 0.6);
    }
  },
  hall: (q, n) => {
    const { M } = q;
    if (!n) return void q.roof(M.cloth, 0, 0, 0, 9, 5.6, 8, true);
    // timber at first, and sandstone with a clock tower in the end
    const fine = n > 1;
    q.box(fine ? M.stone : M.wood, 0, 0, 1, 14, 5.6, 9);
    q.roof(M.roof, 0, 5.6, 1, 15.6, 4.4, 10.4);
    q.box(M.dark, 0, 0, -3.6, 2.4, 3.8, 0.4);
    for (const x of [-4.6, 4.6]) panes(q, 2, x, 1.8, -3.6, 4.4);
    if (fine) {
      q.box(M.stone, 0, 0, -1, 4.6, 12, 5);
      q.box(M.wall, 0, 11.5, -1, 5.2, 0.6, 5.6);
      q.put(new T.ConeGeometry(3.8, 4.4, 4).rotateY(Math.PI / 4), M.roof, 0, 14.3, -1);
      q.put(new T.CylinderGeometry(1.6, 1.6, 0.4, 18).rotateX(Math.PI / 2), M.wall, 0, 9.3, -3.6);
      q.box(M.dark, 0, 9.2, -3.9, 0.3, 1.2, 0.2);
      q.box(M.dark, 0.4, 9.15, -3.9, 0.9, 0.3, 0.2);
      q.box(M.dark, 0, 0, -3.7, 2.4, 3.8, 0.4);
    }
  },
  bunks: (q, n) => {
    const { M } = q;
    if (!n) {
      for (const x of [-4, 3]) q.roof(M.cloth, x, 0, 0, 5.4, 4, 7, true);
      return;
    }
    for (const x of n > 1 ? [-5, 6] : [0]) {
      q.box(M.wall, x, 0, 1, 9.6, 8.4, 8);
      q.roof(M.roof, x, 8.4, 1, 11, 3.4, 9.6);
      for (const y of [1.2, 5.2]) panes(q, 3, x, y, -3.1, 9);
      q.box(M.wood, x, 4.1, -4, 10.4, 0.5, 2.2);
      for (const o of [-4.8, 0, 4.8]) q.pole(M.wood, x + o, 0, -4.8, 8.2, 0.22);
    }
  },
  ward: (q, n) => {
    const { M } = q,
      w = n > 1 ? 15 : 9;
    if (!n) {
      q.box(M.tin, 0, 0, 0, 7, 3.8, 5);
      q.box(M.tin, 0, 3.8, 0, 7.8, 0.5, 6);
      return void q.box(M.dark, 0, 0, -2.6, 1.8, 2.8, 0.3);
    }
    q.box(M.cloth, 0, 0, 1, w, 5, 8);
    q.roof(M.green, 0, 5, 1, w + 1.4, 3, 9.4);
    q.box(M.dark, 0, 0, -3.1, 2, 3.2, 0.3);
    for (const x of [-1, 1]) panes(q, n, (x * (w + 2)) / 4, 1.6, -3.1, w / 2 - 1.6);
    if (n > 1) {
      q.box(M.wall, 0, 5, -3.4, 4, 4, 0.5);
      q.box(M.green, 0, 5.6, -3.8, 0.9, 2.8, 0.3);
      q.box(M.green, 0, 6.55, -3.8, 2.8, 0.9, 0.3);
    }
  },
  radio: (q, n) => {
    const { M } = q,
      h = [9, 17, 24][n];
    q.box(n ? M.wall : M.tin, 0, 0, 0, 6, 3.6, 5);
    q.box(M.dark, 1, 0, -2.6, 1.6, 2.7, 0.3);
    q.box(M.roof, 0, 3.6, 0, 6.8, 0.5, 5.8);
    if (!n) return void q.pole(M.dark, -2, 3.6, 0, h - 3.6, 0.22);
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const o = q.box(M.dark, x * 1.1, 4, z * 1.1, 0.4, h - 4, 0.4);
      o.rotation.set(-z * -0.035, 0, x * -0.035);
    }
    for (let y = 6; y < h; y += 2.4) q.box(M.dark, 0, y, -0.7, 2.6, 0.32, 0.32);
    q.pole(M.dark, 0, h, 0, 3, 0.16);
    if (n > 1)
      for (const [x, y] of [
        [1.8, 19],
        [-1.8, 15],
      ]) {
        const o = q.put(new T.ConeGeometry(2.3, 1.3, 14, 1), M.wall, x, y, -1.6);
        o.rotation.x = Math.PI / 2;
      }
  },
  lab: (q, n) => {
    const { M } = q;
    if (!n) {
      q.box(M.tin, 0, 0, 0, 7, 4, 6);
      return void panes(q, 2, 0, 1.4, -3.1, 6);
    }
    q.box(M.wall, 0, 0, 0, n > 1 ? 15 : 9, 4, 8);
    for (const x of n > 1 ? [-3.6, 3.6] : [0]) {
      q.put(new T.SphereGeometry(3.7, 14, 7, 0, 6.3, 0, 1.571), M.glass, x, 4, 0);
      for (const r of [0, 1.05, 2.1])
        q.put(new T.TorusGeometry(3.75, 0.16, 4, 16, Math.PI), M.green, x, 4, 0, r);
    }
    panes(q, 3, 0, 1.3, -4.1, 8);
  },
  store: (q, n) => {
    const { M } = q;
    crates(q, -5, n ? 6 : 3);
    if (!n) {
      for (const x of [-5.4, 5.4]) for (const z of [-2, 4]) q.pole(M.wood, x, 0, z, 5, 0.3);
      return void q.box(M.cloth, 0, 5, 1, 12, 0.5, 7);
    }
    for (const x of n > 1 ? [-6.4, 6.4] : [0]) {
      const o = q.put(new T.CylinderGeometry(6, 6, 12, 18, 1, false, 0, Math.PI), M.tin, x, 2.6, 2);
      o.rotation.set(Math.PI / 2, -Math.PI / 2, 0, 'YXZ');
      o.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      q.box(M.tin, x, 0, 2, 12, 2.7, 12);
      q.box(M.dark, x, 0, -4.2, 5.6, 5.4, 0.4);
    }
  },
};
// what goes up round a room while the builders are at it
const scaffold = (q, w) => {
  const { M } = q;
  for (let x = -w / 2; x <= w / 2 + 0.1; x += w / 4) q.pole(M.wood, x, 0, -6.6, 11, 0.2);
  for (const y of [3.4, 6.8, 10.2]) q.box(M.wood, 0, y, -6.6, w + 1, 0.35, 1.3);
};
// what is behind a single mech: a morning sky, the red sun low behind it, and bare ground
const skies = {};
const dawn = (w, h) => {
  const key = `${w}x${h}`;
  if (skies[key]) return skies[key];
  const one = (skies[key] = document.createElement('canvas'));
  one.width = w;
  one.height = h;
  const x = one.getContext('2d'),
    line = h * 0.7,
    g = x.createLinearGradient(0, 0, 0, line);
  for (const [k, q] of [
    [0, '#8fb4c2'],
    [0.45, '#c9d3c4'],
    [0.75, '#f2e2c0'],
    [1, '#f0c48c'],
  ])
    g.addColorStop(k, q);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#d8452f';
  x.beginPath();
  x.arc(w * 0.76, h * 0.34, h * 0.17, 0, 7);
  x.fill();
  x.fillStyle = '#8fa9ae';
  x.beginPath();
  x.moveTo(0, line);
  for (let i = 0; i <= 40; i++)
    x.lineTo((i / 40) * w, line - h * (0.07 + 0.05 * Math.sin(i * 0.33 + 1) + 0.02 * Math.sin(i * 0.9)));
  x.lineTo(w, line);
  x.fill();
  x.fillStyle = '#d9c296';
  x.fillRect(0, line, w, h);
  return one;
};

export { ROOMS, at, dawn, scaffold };
