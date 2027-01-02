// Cockatoo Island as it is, lying in the sea of the page, to be turned by hand. Its outline, docks, cliff,
// tunnels and cranes are from OpenStreetMap (© OpenStreetMap contributors, ODbL), in metres from the middle of the island,
// east and north. The island is drawn at about half its size. What stands on it is in proportion to the mechs: the airship
// is as long as it is in a fight, and a mech can walk into the workshop.
import * as T from 'three';
import { AIRSHIP, ISLE } from './balance.js';
import { V, clamp } from './core.js';
import { ink, C } from './ink.js';
import { build } from './airship.js';
import { bare, clear, quick, room, stand } from './pictures.js';
import { ROOMS, at, scaffold } from './slip.js';

const {
  COAST,
  CLIFF,
  K,
  TOP,
  CLIFFTOP,
  GRASS,
  PLOT,
  UP,
  QUAD,
  SIDES,
  MAIN,
  DOGLEG,
  CRANES,
  RAIL,
  MAST,
  TREES,
  PAGE,
  STRIP,
  TILT,
  FRONT,
  LOTS,
  WEEDS,
  FUN,
} = ISLE;
const slab = (pts, low, high) => {
  const f = new T.Shape();
  pts.forEach(([x, z], i) => f[i ? 'lineTo' : 'moveTo'](-x * K, z * K));
  // drawn upright, then laid on its back
  return new T.ExtrudeGeometry(f, { depth: high - low, bevelEnabled: false })
    .rotateX(Math.PI / 2)
    .translate(0, high, 0);
};
const inkOf = (c, id) => ink({ c: C(c), id, lo: 0.25, hi: 0.75, ink: 0.3, flat: 1 });
let extra = null;
// the place on the cliff nearest to a point, and the turn that faces out of it
const face = ([x, z]) => {
  let best = null;
  CLIFF.forEach(([x1, z1], i) => {
    const [x2, z2] = CLIFF[(i + 1) % CLIFF.length],
      k = clamp(((x - x1) * (x2 - x1) + (z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2), 0, 1),
      [px, pz] = [x1 + (x2 - x1) * k, z1 + (z2 - z1) * k],
      d = Math.hypot(px - x, pz - z);
    if (!best || d < best.d) {
      let [nx, nz] = [z2 - z1, x1 - x2];
      if (nx * (px + 40) + nz * (pz - 10) < 0) [nx, nz] = [-nx, -nz];
      best = { d, x: px, z: pz, turn: Math.atan2(nx, -nz) };
    }
  });
  return best;
};
const arch = (w, h, d) => {
  const f = new T.Shape();
  f.moveTo(-w / 2, 0);
  f.lineTo(-w / 2, h - w / 2);
  f.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
  f.lineTo(w / 2, 0);
  return new T.ExtrudeGeometry(f, { depth: d, bevelEnabled: false, curveSegments: 8 });
};
// a way into the cliff. n: nothing but a hole, or how far the laboratory in it is built
const mouth = (q, n, lab, back) => {
  const { M } = q,
    { lamp } = extra;
  if (!lab || !n) {
    q.put(arch(8.6, 8, 1), M.quay, 0, 0, -0.9);
    q.put(arch(6.6, 6.8, 0.4), M.dark, 0, 0, -1.2);
    if (lab) {
      // boarded up, until somebody has a use for it
      for (const [y, t] of [
        [1.4, 0.06],
        [3.2, -0.09],
        [4.9, 0.05],
      ])
        q.box(M.wood, 0, y, -1.6, 8, 0.8, 0.4).rotation.z = t;
      q.box(M.tin, 6.6, 0, -2.2, 2.6, 2.2, 2.2);
    }
    return;
  }
  if (back) n = 1;
  // a front of concrete, steel doors pushed aside, light inside, and rails for what is wheeled in
  q.box(M.wall, 0, 0, -0.6, n > 1 ? 30 : 19, 9.4, 2.6);
  q.put(arch(8, 7.6, 0.4), M.dark, 0, 0, -2.3);
  q.put(arch(5.4, 6, 0.4), lamp, 0, 0, -2.5);
  q.box(M.dark, 0, 0, -2.9, 0.5, 6, 0.3);
  for (const s of [-1, 1]) {
    q.box(M.tin, s * 6, 0, -2.5, 3.4, 7, 0.6);
    q.box(M.dark, s * 1.6, 0, -6, 0.4, 0.3, 9);
  }
  q.box(M.green, 0, 8, -2.3, 11, 0.9, 0.8);
  if (n > 1)
    for (const s of [-1, 1]) {
      q.box(M.dark, s * 11.4, 2.6, -1.9, 3.6, 2.6, 0.4);
      q.box(lamp, s * 11.4, 3, -2.1, 2.8, 1.8, 0.3);
    }
  if (back) return;
  // what shows of it up on the cliff: glass over the rooms below, and a flue
  for (const [x, z] of n > 1
    ? [
        [-9, 9],
        [0, 11],
        [9, 9],
      ]
    : [[0, 9]]) {
    // not over the way in, where the academy stands
    const X = x + 30;
    q.put(new T.CylinderGeometry(4.2, 4.2, 1, 16), M.quay, X, 10.4, z);
    q.put(new T.SphereGeometry(3.7, 14, 7, 0, 6.3, 0, 1.571), M.glass, X, 10.8, z);
    for (const r of [0, 1.05, 2.1])
      q.put(new T.TorusGeometry(3.75, 0.16, 4, 16, Math.PI), M.green, X, 10.8, z, r);
  }
  q.pole(M.tin, n > 1 ? 45 : 36.5, 10, 7, 7, 0.7);
};
// one side of the yard, its front towards you. n: a tent, timber or sandstone. joins: whether the sides round its two
// corners are of stone too
const side = (q, k, n, joins) => {
  const { M } = q,
    Q = QUAD,
    across = k === 'hall' || k === 'back',
    cross = (x, y, z, s, tilt = 0, turn = 0) => {
      const o = new T.Group(),
        u = at(o);
      o.position.set(-x, y, z);
      o.rotation.set(tilt, turn, 0, 'YXZ');
      q.put(new T.BufferGeometry(), M.dark, 0, 0, 0).add(o);
      u.box(M.wall, 0, -s * 0.7, 0, s * 1.4, s * 1.4, 0.3);
      u.box(M.green, 0, -s * 0.5, -0.25, s * 0.32, s, 0.3);
      u.box(M.green, 0, -s * 0.16, -0.25, s, s * 0.32, 0.3);
    };
  if (!n) {
    q.roof(M.cloth, 0, 0, 0, 12, 7, 11, true);
    q.roof(M.dark, 0, 0, -5.5, 4, 4.6, 0.3, true);
    if (k === 'ward') cross(0, 9, -5, 3.4);
    return;
  }
  const fine = n > 1,
    { side: deep, wall, k: part } = fine ? { ...Q, k: 1 } : Q.timber,
    full = across ? Q.wide : Q.deep - 2 * Q.side,
    long = across ? full * part : fine ? full : full * 0.8,
    stuff = fine ? M.stone : M.wood,
    pane = (x, z, turn = 0) => q.box(M.dark, x, wall * 0.3, z, 1.7, wall * 0.45, 0.4, turn);
  q.box(stuff, 0, 0, 0, long, wall, deep);
  // the roofs of the stone ones run into those round the corner
  const [a, b] = across || !fine ? [1, 1] : joins.map(j => (j ? deep / 2 : 1));
  q.roof(M.roof, (b - a) / 2, wall, 0, long + a + b, Q.roof * (fine ? 1 : 0.9), deep + 1.6);
  const many = Math.round(long / 4.4);
  for (let i = 0; i < many; i++) {
    const x = ((i + 0.5) / many - 0.5) * long;
    // the door, or the tower, is in the middle
    if (Math.abs(x) > (k === 'hall' && fine ? 4.4 : 1.6)) pane(x, -deep / 2);
    // and towards the yard, where no other side stands against it
    if (!across || !fine || Math.abs(x) < full / 2 - Q.side - 1) pane(x, deep / 2);
  }
  for (const s of [-1, 1]) for (const z of [-deep / 4, deep / 4]) pane((s * long) / 2, z, Math.PI / 2);
  if (many % 2 === 0 || k === 'hall') q.box(M.dark, 0, 0, -deep / 2, 2.4, wall * 0.68, 0.5);
  // a cross on both slopes of the roof, to be seen from the airship
  if (k === 'ward')
    for (const s of [-1, 1])
      cross(0, wall + Q.roof * 0.5 + 0.2, s * deep * 0.29, 4.6, 1.05, s > 0 ? Math.PI : 0);
  if (k === 'hall' && fine) {
    // a clock tower over the way in
    const z = -deep / 2 + 2.4;
    q.box(M.stone, 0, 0, z, 7, 15, 7);
    q.box(M.wall, 0, 14.4, z, 7.9, 0.9, 7.9);
    q.put(new T.ConeGeometry(5.8, 6, 4).rotateY(Math.PI / 4), M.roof, 0, 18.3, z);
    for (const s of [-1, 1]) {
      q.put(new T.CylinderGeometry(2.2, 2.2, 0.4, 18).rotateX(Math.PI / 2), M.wall, 0, 11.4, z + s * 3.6);
      q.box(M.dark, 0, 11.3, z + s * 3.9, 0.45, 1.7, 0.3);
      q.box(M.dark, -0.55 * s, 11.2, z + s * 3.9, 1.3, 0.45, 0.3);
    }
    q.box(M.dark, 0, 0, z - 3.6, 3.2, 5.4, 0.4);
  }
};
// a crane on a pedestal, its arm up
const crane = (q, turn) => {
  const { M } = q;
  for (const [x, z] of [
    [-2, -2],
    [2, -2],
    [2, 2],
    [-2, 2],
  ])
    q.pole(M.green, x, 0, z, 8, 0.35);
  q.box(M.green, 0, 8, 0, 5.4, 0.8, 5.4);
  const o = new T.Group(),
    u = at(o);
  o.position.y = 8.8;
  o.rotation.y = turn;
  q.put(new T.BufferGeometry(), M.dark, 0, 0, 0).add(o);
  u.box(M.wall, 0, 0, 0.6, 3.2, 3.4, 4.6);
  u.box(M.dark, 0, 1.4, -1.8, 2.2, 1.3, 0.3);
  const arm = u.box(M.green, 0, 0, 0, 0.9, 19, 0.9);
  arm.position.set(0, 9.6, -6.6);
  arm.rotation.x = -0.72;
  u.pole(M.dark, 0, 5, -12.9, 11.6, 0.12);
  u.box(M.dark, 0, 4, -12.9, 1, 1.2, 1);
};
// the mast the airship is moored to: four legs that lean together, a landing, and the cup its nose sits in
const mast = q => {
  const { M } = q,
    h = MAST.high;
  q.box(M.quay, 0, 0, 0, 11, 0.8, 11);
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const a = V(-x * 4, 0.8, z * 4),
      b = V(-x * 1.1, h - 4, z * 1.1),
      leg = q.put(new T.CylinderGeometry(0.4, 0.5, a.distanceTo(b), 6), M.tin, 0, 0, 0);
    leg.position.copy(a).lerp(b, 0.5);
    leg.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  }
  for (let y = 5; y < h - 6; y += 5) {
    const w = 8 - (5.8 * y) / (h - 4);
    for (const s of [-1, 1]) {
      q.box(M.tin, 0, y, (s * w) / 2, w, 0.45, 0.45);
      q.box(M.tin, (s * w) / 2, y, 0, 0.45, 0.45, w);
    }
  }
  q.box(M.wall, 0, h - 4.4, 0, 6, 0.6, 6);
  q.box(M.wall, 0, h - 3.8, 0, 2.6, 2.4, 2.6);
  q.put(new T.CylinderGeometry(1.9, 0.9, 2, 12), M.green, 0, h - 0.8, 0);
  q.box(M.wall, 7.5, 0, -3, 5, 3.6, 4.4);
  q.box(M.roof, 7.5, 3.6, -3, 5.8, 0.5, 5.2);
  q.box(M.dark, 7.5, 0, -5.3, 1.5, 2.6, 0.3);
};
// whether a point is in a shape
const inside = (pts, x, z) => {
  let yes = false;
  pts.forEach(([x1, z1], i) => {
    const [x2, z2] = pts.at(i - 1);
    if (z1 > z !== z2 > z && x < ((x2 - x1) * (z - z1)) / (z2 - z1) + x1) yes = !yes;
  });
  return yes;
};
// the lot a point is on, and the shape of the ground nearest to the lot numbered n: the coast, cut halfway to every other
const lotAt = (x, z) =>
    LOTS.reduce((a, l) => (Math.hypot(l[1] - x, l[2] - z) < Math.hypot(a[1] - x, a[2] - z) ? l : a))[0],
  plotOf = n => {
    const [, x, z] = LOTS[n];
    return LOTS.reduce((pts, [, X, Z], i) => {
      if (i === n) return pts;
      const far = ([a, b]) => (a - (x + X) / 2) * (X - x) + (b - (z + Z) / 2) * (Z - z),
        l = [];
      pts.forEach((p, i) => {
        const q = pts.at(i - 1),
          [a, b] = [far(q), far(p)];
        if (a > 0 !== b > 0) l.push([0, 1].map(k => q[k] + ((p[k] - q[k]) * a) / (a - b)));
        if (b <= 0) l.push(p);
      });
      return l;
    }, COAST);
  };
// what isn't ours: grey ground, and weeds as high as a door
const waste = (g, q, own) => {
  const { dust, weed } = extra;
  LOTS.forEach(([k], n) => {
    if (k && !own.includes(k)) q.put(slab(plotOf(n), TOP, TOP + 0.4), dust, 0, 0, 0);
  });
  const up = !own.includes('cliff');
  if (up) q.put(slab(CLIFF, CLIFFTOP, CLIFFTOP + 0.15), dust, 0, 0, 0);
  for (let X = -290, i = 0; X < 300; X += WEEDS)
    for (let Z = -230; Z < 230; Z += WEEDS, i++) {
      // the same ones every time, and never in rows
      const a = Math.sin(i * 12.9898) * 43758.5453,
        r = a - Math.floor(a),
        [x, z] = [X + (r - 0.5) * WEEDS * 1.4, Z + (((r * 7) % 1) - 0.5) * WEEDS * 1.4],
        high = inside(CLIFF, x, z);
      if (r < 0.3 || (high ? !up : !inside(COAST, x, z) || ['', ...own].includes(lotAt(x, z)))) continue;
      // a tuft of long grass, or now and then a whole bush
      const y = high ? CLIFFTOP : TOP,
        s = 1 + r * 0.9;
      if (i % 5 === 0) {
        q.put(new T.IcosahedronGeometry(1.7 * s, 0), weed, x * K, y + s, z * K, r * 6).scale.y = 0.8;
        continue;
      }
      for (const [a, b, h] of [
        [0, 0, 3.4],
        [-0.8, 0.3, 2.3],
        [0.8, -0.2, 2.6],
      ])
        q.put(
          new T.ConeGeometry(0.55 * s, h * s, 4),
          weed,
          x * K + a * s,
          y + (h * s) / 2,
          z * K + b * s,
        ).rotation.z = a * 0.35;
    }
};
// where pilots go on a day off
const leisure = {
  rods: (q, lamp) => {
    const { M } = q;
    for (const [x, h] of [
      [-6, 7],
      [-1, 8],
      [5, 7.5],
    ]) {
      q.box(M.wood, x, 1.4, -1.8, 1.6, 1.3, 1.6);
      q.box(x ? M.green : M.cloth, x, 2.7, -1.8, 1.2, 1.7, 0.9);
      q.put(new T.SphereGeometry(0.55, 8, 6), M.wall, x, 4.9, -1.8);
      const rod = q.pole(M.dark, x, 3, -4, h, 0.13);
      rod.rotation.x = 0.8;
    }
    q.put(new T.CylinderGeometry(0.8, 0.6, 1.2, 8), lamp, 2, 2, -1.8);
  },
  boats: q => {
    const { M } = q;
    for (const [x, z, turn] of [
      [-18, 6, 0.4],
      [0, 14, -0.3],
      [17, 4, 0.9],
    ]) {
      const o = new T.Group(),
        u = at(o);
      o.position.set(-x, 0, z);
      o.rotation.y = turn;
      q.put(new T.BufferGeometry(), M.dark, 0, 0, 0).add(o);
      u.put(new T.SphereGeometry(2, 10, 6, 0, 6.3, 1.57, 1.57), M.wood, 0, 1.5, 0).scale.set(2.4, 0.9, 0.9);
      u.pole(M.dark, 0, 1, 0, 11, 0.18);
      const f = new T.Shape();
      for (const [i, [a, b]] of [
        [0.4, 2.6],
        [4.4, 2.8],
        [0.4, 11.4],
      ].entries())
        f[i ? 'lineTo' : 'moveTo'](a, b);
      u.put(new T.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: false }), M.wall, 0, 0, 0);
      const jib = new T.Shape();
      for (const [i, [a, b]] of [
        [-0.4, 2.8],
        [-3.8, 2.8],
        [-0.4, 9.6],
      ].entries())
        jib[i ? 'lineTo' : 'moveTo'](a, b);
      u.put(new T.ExtrudeGeometry(jib, { depth: 0.2, bevelEnabled: false }), M.cloth, 0, 0, 0);
    }
  },
  swim: (q, lamp) => {
    const { M } = q;
    // a float to lie on, a rope round the deep end, and whoever is in
    q.box(M.wood, 0, 0.4, 0, 9, 0.9, 7);
    q.box(M.wall, 1, 1.3, 0.5, 5, 0.5, 1.4, 0.3);
    for (let i = 0; i < 13; i++) {
      const a = -1.2 + (i / 12) * 3.6;
      q.put(new T.SphereGeometry(0.85, 8, 6), i % 2 ? M.wall : lamp, Math.cos(a) * 21, 0.5, Math.sin(a) * 17);
    }
    for (const [x, z] of [
      [9, 5],
      [12, -3],
      [4, 9],
    ]) {
      q.put(new T.SphereGeometry(0.9, 8, 6), M.wood, x, 0.9, z);
      q.box(M.wood, x + 1.5, 0.5, z, 2, 0.5, 0.5, 0.6);
    }
  },
};
let M0 = null;
const drop = () => {
  if (!M0) return;
  if (M0.m) clear(M0.m);
  M0.g.traverse(o => o.isMesh && o.geometry.dispose());
  M0 = null;
};
// the whole island, kept until something on it changes
const model = ({ rooms, job, first, own, fun, fleet }) => {
  const key = JSON.stringify([rooms, job, first, own, fun, fleet]);
  if (M0?.key === key) return M0;
  drop();
  const g = new T.Group(),
    q = at(g),
    { M } = q,
    box = {};
  extra ??= {
    cliff: inkOf('#c79a62', 0.3),
    lawn: inkOf('#a8b070', 0.25),
    yard: inkOf('#cabfa6', 0.6),
    lamp: inkOf('#ffe9ae', 0.15),
    dust: inkOf('#a9a698', 0.5),
    weed: inkOf('#7c8a66', 0.45),
  };
  q.put(slab(COAST, 0, TOP - 0.5), M.rock, 0, 0, 0);
  q.put(slab(COAST, TOP - 0.5, TOP), extra.yard, 0, 0, 0);
  q.put(slab(GRASS, TOP, TOP + 0.3), extra.lawn, 0, 0, 0);
  q.put(slab(CLIFF, TOP, CLIFFTOP - 0.5), extra.cliff, 0, 0, 0);
  q.put(slab(CLIFF, CLIFFTOP - 0.5, CLIFFTOP), M.grass, 0, 0, 0);
  waste(g, q, own);
  // on the cliff or below it
  const on = (x, z) => (inside(CLIFF, x, z) ? CLIFFTOP : TOP);
  for (const [X, Z, s] of TREES) {
    const [x, z, y] = [X * K, Z * K, on(X, Z)];
    q.pole(M.wood, x, y, z, 6 * s, 0.4);
    for (const [a, b, r] of [
      [0, 7, 3.2],
      [-2.6, 5.6, 2.4],
      [2.5, 6, 2.6],
    ])
      q.put(new T.IcosahedronGeometry(r * s, 1), M.leaf, x + a * s, y + b * s, z).scale.y = 0.7;
  }
  // the chimney of the powerhouse, and the two jetties
  q.put(new T.CylinderGeometry(1.2, 1.9, 27, 10), M.cloth, -248 * K, TOP + 13.5, -62 * K);
  q.box(M.wood, 88 * K, 1, 212 * K, 6, 1.4, 22);
  q.box(M.wood, 124 * K, 1, 217 * K, 20, 1.4, 7);
  const sub = (X, Z, y, turn, s = 1) => {
    const o = new T.Group();
    o.position.set(-X * K, y, Z * K);
    o.rotation.y = turn;
    o.scale.setScalar(s);
    g.add(o);
    return o;
  };
  for (const k of fun) leisure[k]?.(at(sub(...FUN[k], 0, 0)), extra.lamp);
  for (const [X, Z, turn] of CRANES) crane(at(sub(X, Z, TOP, 0)), turn);
  mast(at(sub(...MAST.at, TOP, 0)));
  const hole = (p, n, lab, back) => {
    const f = face(p),
      o = sub(f.x, f.z, TOP, f.turn);
    mouth(at(o), n, lab, back);
    return o;
  };
  for (const p of DOGLEG) hole(p, 0);
  // the slip, and the gantry over it
  const [rx, rz] = RAIL.map(n => n * K);
  q.box(M.quay, rx, 0.5, rz - 34, 15, 1.4, 28).rotation.x = -0.16;
  for (const s of [-1, 1]) {
    q.box(M.dark, rx + s * 3.4, 1.9, rz - 34, 0.5, 0.6, 28).rotation.x = -0.16;
    q.box(M.dark, rx + s * 3.4, TOP, rz - 8, 0.5, 0.4, 25);
    q.box(M.green, rx + s * 10.5, TOP, rz + 3, 1.4, 21, 1.8);
    q.box(M.green, rx + s * 10.5, TOP, rz - 4, 0.9, 21, 0.9).rotation.x = 0.13;
  }
  q.box(M.green, rx, TOP + 20.4, rz + 2, 25, 1.8, 2.4);
  q.box(M.dark, rx + 5, TOP + 18.4, rz + 2, 3, 2, 3);
  // the yard, and what stands round it
  const Q = QUAD,
    yard = sub(...Q.at, CLIFFTOP, Q.turn),
    y = at(yard),
    of = k => rooms[SIDES[k][0]],
    done = Object.keys(SIDES).every(k => of(k) > 1);
  for (const [w, d] of [
    [2.6, Q.deep - 20],
    [Q.wide - 20, 2.6],
  ])
    y.box(M.quay, 0, 0, 0, w, 0.25, d);
  if (done) {
    y.pole(M.wood, 0, 0, 0, 5, 0.4);
    for (const [a, b, r] of [
      [0, 6, 3],
      [-2.2, 4.9, 2.2],
      [2.1, 5.2, 2.3],
    ])
      y.put(new T.IcosahedronGeometry(r, 1), M.leaf, a, b, 0).scale.y = 0.7;
  }
  for (const k in SIDES) {
    const [who, way] = SIDES[k],
      o = new T.Group(),
      deep = of(k) ? Q.side : Q.side + 4;
    if (way === 1 || way === -1) o.position.x = -way * (Q.wide - deep) * 0.5;
    else o.position.z = (way - 1) * (Q.deep - deep) * 0.5;
    // the tents all open to the front
    o.rotation.y = of(k) ? (way * Math.PI) / 2 : 0;
    yard.add(o);
    side(
      at(o),
      k,
      of(k),
      (way > 0 ? ['hall', 'back'] : ['back', 'hall']).map(n => of(n) > 1),
    );
    if (who === job) scaffold(at(o), of(k) ? 30 : 16);
    g.updateMatrixWorld(true);
    box[k] = new T.Box3().setFromObject(o);
  }
  for (const k in rooms) {
    if (SIDES[k]) continue;
    let o;
    if (k === 'lab') {
      o = hole(MAIN[0], rooms.lab, true);
      if (k === job) scaffold(at(o), 16);
    } else {
      const [X, Z, s, turn, wide] = PLOT[k];
      o = sub(X, Z, UP.includes(k) ? CLIFFTOP : TOP, turn, s);
      ROOMS[k](at(o), rooms[k]);
      if (k === job) scaffold(at(o), wide);
    }
    g.updateMatrixWorld(true);
    box[k] = new T.Box3().setFromObject(o);
  }
  // the other end of the tunnel is its back door
  const end = hole(MAIN[1], rooms.lab ?? 0, rooms.lab > 0, true);
  g.updateMatrixWorld(true);
  const rear = new T.Box3().setFromObject(end);
  if (rooms.lab === undefined) hole(MAIN[0], 0);
  const { g: ship } = build(fleet);
  ship.rotation.y = 1.38;
  g.add(ship);
  let m = null;
  if (first) {
    m = stand(first);
    m.disc.visible = false;
    m.root.position.set(-rx, TOP, rz - 3);
    m.root.rotation.y = 0.3;
    room.remove(m.disc);
    g.add(m.root);
  }
  return (M0 = { key, g, ship, m, box, rear, out: face(MAIN[1]).turn });
};
const eye = new T.PerspectiveCamera(13, 1, 10, 9000),
  FAR = 1100;
// the one it is being drawn on
let sheet = PAGE;
// look: how far it is turned, and how steeply you look down on it
const aim = (o, { yaw, tilt }) => {
  const [W, H] = sheet.size,
    [l, t, r, b] = sheet.isle,
    ahead = V(Math.sin(yaw) * Math.cos(tilt), -Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)),
    right = V(-Math.cos(yaw), 0, Math.sin(yaw)),
    up = right.clone().cross(ahead),
    // round its own middle, which stays where it is. What is nearer looks larger
    mid = V(-3 * K, 0, -10 * K),
    xs = COAST.map(([x, z]) => V(-x * K, 0, z * K).sub(mid)),
    near = xs.map(v => FAR / (FAR + v.dot(ahead))),
    half = Math.max(...xs.map((v, i) => Math.abs(v.dot(right)) * near[i])),
    c = xs.map((v, i) => v.dot(up) * near[i]),
    [x0, x1] = [-half, half],
    // the cliff and what is on it stand out above the coast
    [y0, y1] = [Math.min(...c), Math.max(...c) + 9 * Math.cos(tilt)],
    k = Math.min((r - l) / (x1 - x0), (b - t) / (y1 - y0), sheet.near),
    to = mid
      .clone()
      .addScaledVector(right, (x0 + x1) / 2 - ((l + r) / 2 - W / 2) / k)
      .addScaledVector(up, (y0 + y1) / 2 + ((t + b) / 2 - H / 2) / k);
  eye.aspect = W / H;
  eye.fov = (2 * Math.atan(H / k / 2 / FAR) * 180) / Math.PI;
  eye.position.copy(to).addScaledVector(ahead, -FAR);
  eye.up.copy(up);
  eye.lookAt(to);
  eye.updateProjectionMatrix();
  eye.updateMatrixWorld();
  // the airship stays at the back whichever way the island is turned, and turns with it
  o.ship.position
    .copy(to)
    .addScaledVector(right, (sheet.ship[0] - W / 2) / k)
    .addScaledVector(up, (H / 2 - sheet.ship[1]) / k)
    .addScaledVector(ahead, 180);
  // its nose in the cup, as long as the mast is at the back
  const off = Math.abs(Math.atan2(Math.sin(yaw - FRONT.yaw), Math.cos(yaw - FRONT.yaw))),
    free = clamp((off - MAST.hold) / (MAST.free - MAST.hold), 0, 1),
    nose = V(0, 0, -AIRSHIP.nose * AIRSHIP.size).applyEuler(o.ship.rotation),
    tied = V(-MAST.at[0] * K, TOP + MAST.high, MAST.at[1] * K).sub(nose);
  o.ship.position.lerp(tied, 1 - free * free * (3 - 2 * free));
  return k;
};
const flat = v => (
  (v = v.project(eye)),
  [((v.x + 1) / 2) * sheet.size[0], ((1 - v.y) / 2) * sheet.size[1], v.z]
);
let small = null;
// what: the rooms, as far as they are built, the one being built, and the mech on the rails. c: the canvas to draw on.
// fine: as sharp as the screen, for when it stands still. Gives where everything is, in the units of `on`, which is PAGE or STRIP
const isle = (c, what, look, fine, on = PAGE) => {
  sheet = on;
  const o = model(what),
    k = aim(o, look),
    [W, H] = sheet.size,
    n = fine ? 2 : 1,
    [w, h] = [W * n, H * n],
    spots = {};
  let top;
  o.ship.visible = on === PAGE;
  room.add(o.g);
  try {
    if (fine) {
      top = { c: bare(w, h, eye, 1.6), w, h, y: 0 };
    } else {
      const q = quick(w, h, eye, 0.9);
      top = { ...q, y: q.c.height - q.h };
    }
  } finally {
    room.remove(o.g);
  }
  // the shallows, as round the country: soft, so a small sheet will do
  small ??= document.createElement('canvas');
  if (small.height !== H / 2) [small.width, small.height] = [W / 2, H / 2];
  const s = small.getContext('2d'),
    tilt = Math.max(0.35, Math.sin(look.tilt)),
    u = (k * tilt) / 2,
    line = COAST.map(([X, Z]) => flat(V(-X * K, 0, Z * K)));
  s.clearRect(0, 0, W, H);
  s.lineJoin = 'round';
  for (const [col, wide, soft] of [
    ['#2c88a8', 46, 12],
    ['#50aebb', 17, 5],
    ['#93d0cb', 6, 1.5],
  ]) {
    s.filter = `blur(${soft * u}px)`;
    s.strokeStyle = s.fillStyle = col;
    s.lineWidth = wide * u;
    s.beginPath();
    line.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x / 2, y / 2));
    s.closePath();
    s.stroke();
    s.fill();
  }
  s.filter = 'none';
  if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
  const x = c.getContext('2d');
  x.clearRect(0, 0, w, h);
  x.drawImage(small, 0, 0, w, h);
  x.drawImage(top.c, 0, top.y, top.w, top.h, 0, 0, w, h);
  const corners = (b, give) => {
    const l = [];
    for (const X of [b.min.x, b.max.x])
      for (const Y of [b.min.y, b.max.y]) for (const Z of [b.min.z, b.max.z]) l.push(flat(V(X, Y, Z)));
    const pick = i => l.map(p => p[i]);
    return [
      Math.min(...pick(0)),
      Math.min(...pick(1)),
      Math.max(...pick(0)),
      Math.max(...pick(1)),
      Math.min(...pick(2)),
    ];
  };
  for (const k in o.box) spots[k] = corners(o.box[k]);
  // what is written on the sides of the yard goes above all of it, so that you can see into it
  const over = Math.min(...Object.keys(SIDES).map(k => spots[k][1]));
  const mid = (spots.ward[0] + spots.ward[2] + spots.bunks[0] + spots.bunks[2]) / 4;
  for (const k in SIDES) spots[k].push({ over, out: ((spots[k][0] + spots[k][2]) / 2 - mid) * 0.32 });
  // in the strip the workshop's name lies on its roof, under the chimney, and leaves the radio room's its place
  if (on === STRIP) spots.shop.push({ over: spots.shop[1] + (spots.shop[3] - spots.shop[1]) * 0.5 });
  // the laboratory is pointed out at the end of the tunnel you can see
  const behind = Math.cos(look.yaw - o.out) > 0.25;
  if (spots.lab && behind) spots.lab = corners(o.rear);
  // and that on the tunnel stands on the quay beside it
  const way = flat(V(...(p => [-p.x * K, TOP, p.z * K])(face(MAIN[behind ? 1 : 0]))));
  spots.lab?.push({ beside: way });
  o.ship.updateMatrixWorld(true);
  spots.ship = corners(new T.Box3().setFromObject(o.ship));
  return spots;
};

export { FRONT, PAGE, STRIP, TILT, drop, isle };
