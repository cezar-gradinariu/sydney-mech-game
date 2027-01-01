// The slip on Cockatoo Island, for the page of Headquarters: a small print of the yard with every room as far as it is
// built, the first of your mechs on the rails, and the airship overhead. It is built when it is wanted, drawn once by
// pictures.js, and taken apart again.
import * as T from 'three';
import { V } from './core.js';
import { SLIP } from './balance.js';
import { C, ink } from './ink.js';
import { mesh } from './geometry.js';
import { tg } from './mechs.js';
import { build } from './airship.js';
import { clear, room, shoot, stand } from './pictures.js';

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
// the sky of the harbour, the hills across the water and the bridge, wiped and carved as they are in the game
const sky = (w, h) => {
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    line = h * SLIP.shore,
    X = k => k * w,
    Y = k => line - k * h;
  c.width = w;
  c.height = h;
  const g = x.createLinearGradient(0, 0, 0, line);
  for (const [k, q] of [
    [0, '#6f9fb8'],
    [0.4, '#9dbdc4'],
    [0.68, '#f2e2c0'],
    [0.88, '#f3c98f'],
    [1, '#e8a878'],
  ])
    g.addColorStop(k, q);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#d8452f';
  x.beginPath();
  x.arc(X(0.11), Y(0.19), h * 0.1, 0, 7);
  x.fill();
  const hill = (col, top, k, o) => {
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(0, h);
    for (let i = 0; i <= 60; i++)
      x.lineTo(X(i / 60), Y(top * (0.55 + 0.3 * Math.sin(i * k + o) + 0.15 * Math.sin(i * k * 2.7 + o * 3))));
    x.lineTo(w, h);
    x.fill();
  };
  hill('#a3b8ba', 0.16, 0.19, 1);
  // the arch, its deck and its pylons
  x.strokeStyle = x.fillStyle = '#5d8596';
  x.lineWidth = h * 0.011;
  const [a, b, up] = [X(0.22), X(0.44), h * 0.26];
  for (const k of [1, 0.74]) {
    x.beginPath();
    x.moveTo(a, Y(0.06));
    x.quadraticCurveTo((a + b) / 2, Y(0.06) - up * 2 * k + h * 0.05, b, Y(0.06));
    x.stroke();
  }
  x.lineWidth = h * 0.006;
  for (let i = 1; i < 18; i++) {
    const k = i / 18,
      e = 4 * k * (1 - k) * (up - h * 0.025);
    x.beginPath();
    x.moveTo(a + (b - a) * k, Y(0.06) - e);
    x.lineTo(a + (b - a) * k, Y(0.075));
    x.stroke();
  }
  x.fillRect(X(0.17), Y(0.085), X(0.32), h * 0.014);
  for (const k of [a, b]) x.fillRect(k - h * 0.022, Y(0.15), h * 0.044, h * 0.15);
  hill('#5d8596', 0.09, 0.31, 4);
  x.fillStyle = '#7fb0b4';
  x.fillRect(0, line, w, h);
  return c;
};
// a plain one behind a single mech: the same sky, the red sun low behind it, and bare ground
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
const eye = new T.PerspectiveCamera(13, 1, 0.6, 9000);
let kept = [null, null];
// rooms: how far each is built, in the order they stand in. job: the one being built. first: the mech on the rails, as
// pictures.js wants it. Gives the picture, and where each room and the airship are on it, from 0 to 1
const slip = ({ rooms, job, first }, w, h) => {
  const key = JSON.stringify([rooms, job, first, w, h]);
  if (kept[0] === key) return kept[1];
  const g = new T.Group(),
    q = at(g),
    { M } = q,
    spots = {};
  room.add(g);
  // the water, with a few crests, the island and its quay
  q.put(new T.PlaneGeometry(1600, 900).rotateX(-Math.PI / 2), M.sea, 0, 0, 200);
  for (let i = 0; i < 46; i++)
    q.box(M.crest, ((i * 61) % 230) - 115, 0.02, -58 + ((i * 23) % 40), 4 + (i % 4) * 2, 0.12, 0.35);
  q.put(tg(212, 5, 60, 0.98, 0.9), M.rock, 6, 0.6, 14);
  q.box(M.quay, 0, 2, 2, 186, 1.2, 32);
  for (let i = 0; i < 24; i++) q.pole(M.wood, -92 + i * 8, 0, -14.6, 3.8, 0.5);
  // the hill behind, and gum trees on it
  for (const [x, z, r, y] of [
    [-62, 40, 34, 11],
    [18, 44, 52, 15],
    [74, 38, 30, 10],
  ]) {
    const o = q.put(new T.SphereGeometry(1, 20, 10), M.grass, x, 2, z);
    o.scale.set(r, y, 16);
  }
  for (const [x, y, z, s] of SLIP.trees) {
    q.pole(M.wood, x, y, z, 6 * s, 0.4);
    for (const [a, b, r] of [
      [0, 7, 3],
      [-2.4, 5.6, 2.2],
      [2.3, 6, 2.4],
    ])
      q.put(new T.IcosahedronGeometry(r * s, 1), M.leaf, x + a * s, y + b * s, z).scale.y = 0.7;
  }
  // the rails into the water, with a gantry over them
  const { rail } = SLIP,
    ramp = q.box(M.quay, rail, 0.7, -21, 15, 1.4, 20);
  ramp.rotation.x = -0.2;
  for (const s of [-1, 1]) {
    q.box(M.dark, rail + s * 3.4, 2.1, -21, 0.5, 0.6, 20).rotation.x = -0.2;
    q.box(M.green, rail + s * 10.5, 3.2, 3, 1.4, 21, 1.8);
    q.box(M.green, rail + s * 10.5, 3.2, -4, 0.9, 21, 0.9).rotation.x = 0.13;
  }
  q.box(M.green, rail, 23.6, 2, 25, 1.8, 2.4);
  q.box(M.dark, rail + 5, 21.6, 2, 3, 2, 3);
  q.pole(M.dark, rail + 5, 13.6, 2, 8, 0.14);
  const all = Object.keys(rooms);
  let m = null;
  try {
    for (const k of all) {
      const [x, z, wide] = SLIP.at[k],
        o = new T.Group();
      o.position.set(-x, z > 20 ? SLIP.hill : 3.2, z);
      g.add(o);
      ROOMS[k](at(o), rooms[k]);
      if (k === job) scaffold(at(o), wide);
      spots[k] = V(-x, (z > 20 ? SLIP.hill : 3.2) + 4, z);
    }
    const { g: ship } = build();
    ship.position.set(-SLIP.ship[0], SLIP.ship[1], SLIP.ship[2]);
    ship.rotation.y = SLIP.ship[3];
    ship.scale.setScalar(SLIP.ship[4]);
    g.add(ship);
    spots.ship = ship.position.clone();
    if (first) {
      m = stand(first);
      m.disc.visible = false;
      m.root.position.set(-rail, 3.2, -4);
      m.root.rotation.y = 0.35;
    }
    eye.aspect = w / h;
    eye.fov = SLIP.fov;
    eye.position.set(...SLIP.eye);
    eye.lookAt(...SLIP.to);
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld();
    const c = shoot(w, h, sky(w, h), eye);
    for (const k in spots) {
      const v = spots[k].project(eye);
      spots[k] = [(v.x + 1) / 2, (1 - v.y) / 2];
    }
    return (kept = [key, { c, spots }])[1];
  } finally {
    if (m) clear(m);
    room.remove(g);
    g.traverse(o => o.isMesh && o.geometry.dispose());
  }
};

export { ROOMS, at, dawn, scaffold, slip };
