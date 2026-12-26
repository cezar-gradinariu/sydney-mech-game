// The mech bays: four big dark places, each with gantries, a crane, robot arms, a crew and everything they do.
// All are the same size, so a bigger mech fills more of it.
import * as T from 'three';
import { R1, V, clamp, lerp, mdev } from './core.js';
import { ARC, C, FLAME, RUST, SIGNAL, SUN, U, ink as wash } from './ink.js';
import { boxG, mesh } from './geometry.js';
import { shop } from './sound.js';

const hall = new T.Group(),
  ink = o => wash({ hold: 1, ...o }),
  // lamps and sparks shine whatever the dark
  glow = c => wash({ c, lo: 1, hi: 1, ink: 0, soft: 1 });
// LOCAL patterns are painted on the thing itself, so they move with it
const M = {
    wall: ink({ mode: 7, c: C('#6d6e70'), lo: 0.5, hi: 0.8, ink: 0.16, id: 0.03 }),
    floor: ink({ mode: 9, c: C('#8d8b87'), lo: 0.3, hi: 0.5, ink: 0.1, id: 0.02 }),
    steel: ink({ mode: 7, c: C('#6f6d6a'), lo: 0.5, hi: 0.85, ink: 0.25, id: 0.12 }),
    rust: ink({ c: RUST, lo: 0.6, hi: 0.95, ink: 0.3, id: 0.2 }),
    dark: ink({ c: C('#2c2b2a'), lo: 0.7, hi: 0.95, ink: 0.3, id: 0.3 }),
    yellow: ink({ c: SUN, lo: 0.75, hi: 1, ink: 0.18, id: 0.5 }),
    red: ink({ c: SIGNAL, lo: 0.75, hi: 1, ink: 0.15, id: 0.6 }),
    pale: ink({ c: C('#dedcd6'), lo: 0.3, hi: 0.6, ink: 0.08, id: 0.7 }),
    skin: ink({ c: C('#b58a6a'), lo: 0.6, hi: 0.9, ink: 0.15, id: 0.8 }),
    stripe: ink({ mode: 8, c: SUN, lo: 0.8, hi: 1, ink: 0.1, id: 0.55 }),
    stripeOn: ink({ mode: 8, local: 1, c: SUN, lo: 0.8, hi: 1, ink: 0.1, id: 0.55 }),
    arm: ink({ mode: 7, local: 1, c: C('#c58a2c'), lo: 0.7, hi: 1, ink: 0.25, id: 0.4, flat: 1 }),
    conc: ink({ mode: 1, c: C('#8a867e'), lo: 0.35, hi: 0.7, ink: 0.18, id: 0.05 }),
    lamp: glow(C('#ffe9a8')),
    amber: glow(FLAME),
    arc: glow(ARC),
    vest: ink({ c: FLAME, lo: 0.8, hi: 1, ink: 0.15, id: 0.35 }),
  },
  cylG = new T.CylinderGeometry(1, 1, 1, 14),
  ballG = new T.SphereGeometry(1, 10, 8);
const pick = a => a[(Math.random() * a.length) | 0],
  between = (a, b) => a + Math.random() * (b - a);

/* ---------- the room. Boxes of one material are drawn together ---------- */
const heap = new Map();
const box = (m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => {
  if (!heap.has(m)) heap.set(m, []);
  heap.get(m).push([x, y, z, w, h, d, rx, ry, rz]);
};
// a bar from one point to another
const bar = (m, a, b, w) => {
  const o = new T.Object3D();
  o.position.copy(a);
  o.lookAt(b);
  box(
    m,
    (a.x + b.x) / 2,
    (a.y + b.y) / 2,
    (a.z + b.z) / 2,
    w,
    w,
    a.distanceTo(b),
    o.rotation.x,
    o.rotation.y,
    o.rotation.z,
  );
};
// what is being built: the bay itself, or one of the places it can be in
let into = hall;
const tin = (g, m, x, y, z, sx, sy, sz, par = into) => mesh(g, m, [x, y, z], 0, [sx, sy, sz], par);
const BACK = 25,
  SIDE = 28,
  HIGH = 38,
  // where the hold ends, and how far apart its frames stand
  END = 170,
  BAY = 18;
mesh(new T.PlaneGeometry(160, 260).rotateX(-Math.PI / 2), M.floor, [0, -0.04, 60], 0, null, hall);
/* a height post, banded every metre and heavier every five, so that you can read off a mech's size */
for (let y = 0; y < 20; y++) box(y % 2 ? M.dark : M.pale, 11.2, y + 0.5, 9.4, 0.5, 1, 0.5);
for (let y = 5; y <= 20; y += 5) box(M.red, 11.2, y, 9.3, 1.5, 0.22, 0.6);

/* ---------- signs ---------- */
// letters as seven bars, like a stencil
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc' };
const digit = (m, n, x, y, z, k, par) => {
  // x runs right to left, because the wall is seen from the front
  const at = {
    a: [0, 2, 1],
    g: [0, 1, 1],
    d: [0, 0, 1],
    b: [-0.5, 1.5],
    c: [-0.5, 0.5],
    e: [0.5, 0.5],
    f: [0.5, 1.5],
  };
  for (const c of SEG[n]) {
    const [u, v, flat] = at[c];
    tin(boxG, m, x + u * k, y + v * k, z, (flat ? 0.78 : 0.2) * k, (flat ? 0.2 : 0.8) * k, 0.12, par);
  }
};
for (const x of [3.4, 6.9]) box(M.dark, x, 20.8, BACK - 9.6, 0.1, 11.6, 0.1);
box(M.dark, 5.15, 13.9, BACK - 9.6, 4.6, 4, 0.1);
const numbers = [1, 2, 3, 4].map(n => {
  const g = new T.Group();
  digit(M.yellow, 0, 6.2, 12.6, BACK - 9.7, 1.25, g);
  digit(M.yellow, n, 4.1, 12.6, BACK - 9.7, 1.25, g);
  hall.add(g);
  return g;
});
const tri = new T.CylinderGeometry(1, 1, 0.12, 3).rotateX(Math.PI / 2).rotateZ(Math.PI);
const warn = (x, y, z, k) => {
  mesh(tri, M.dark, [x, y, z], 0, [k * 1.22, k * 1.22, 1], into);
  mesh(tri, M.yellow, [x, y, z - 0.08], 0, [k, k, 1], into);
  tin(boxG, M.dark, x, y + 0.12 * k, z - 0.18, 0.16 * k, 0.55 * k, 0.06);
  tin(boxG, M.dark, x, y - 0.32 * k, z - 0.18, 0.16 * k, 0.15 * k, 0.06);
};
// draws the boxes so far
const flush = () => {
  for (const [m, list] of heap) {
    const I = new T.InstancedMesh(boxG, m, list.length),
      o = new T.Object3D();
    list.forEach(([x, y, z, w, h, d, rx, ry, rz], i) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      o.scale.set(w, h, d);
      o.updateMatrix();
      I.setMatrixAt(i, o.matrix);
    });
    I.frustumCulled = false;
    into.add(I);
  }
  heap.clear();
};
const group = f => {
  const was = into,
    g = (into = new T.Group());
  hall.add(g);
  f();
  flush();
  into = was;
  g.visible = false;
  return g;
};
const LONG = END - 12,
  MID = (END + 12) / 2;
/* another mech asleep in its cradle, only a shape in the gloom */
const sleeper = (x, z, k, y0 = 0) => {
  const b = (m, dx, y, dz, w, h, d, rz = 0) =>
    box(m, x + dx * k, y0 + y * k, z + dz * k, w * k, h * k, d * k, 0, 0, rz);
  for (const s of [-1, 1]) {
    b(M.dark, s * 1.9, 0.5, -0.6, 2, 1, 3.4);
    b(M.steel, s * 1.9, 2.9, 0, 1.5, 4, 1.7);
    b(M.steel, s * 1.6, 6, 0, 1.7, 3, 2);
    b(M.steel, s * 4.1, 11.6, 0, 2.4, 2.6, 2.8);
    b(M.dark, s * 4.3, 8.6, -0.5, 1.5, 4.4, 1.7);
    b(M.steel, s * 4.3, 6.8, -1.6, 1.2, 1.2, 4.4);
    // the arms of the cradle
    b(M.stripe, s * 6.4, 9.6, 0.4, 2, 0.5, 0.7);
    b(M.dark, s * 7.4, 7.5, 0.8, 0.8, 15, 0.9);
  }
  b(M.dark, 0, 7.6, 0, 3.4, 1.2, 1.9);
  b(M.steel, 0, 10.4, 0, 5.2, 4.2, 3.4);
  b(M.steel, 0, 13.2, -0.4, 1.7, 1.4, 1.9);
  b(M.dark, 0, 15, 0.8, 15.6, 0.7, 0.9);
};
// lamps down both sides. Their light on the floor is worked out in ink.js
const rows = pole => {
  for (const s of [-1, 1])
    for (let z = 42; z < END; z += BAY) {
      box(M.dark, s * 17, 27.4, z, 2.4, 0.5, 1.6);
      if (pole) box(M.dark, s * 17, 27.4 + pole / 2, z, 0.12, pole, 0.12);
      box(M.lamp, s * 17, 27.05, z, 1.9, 0.25, 1.2);
    }
};
/* a railing along x or z, posts and two rails */
const rail = (x0, z0, x1, z1, y) => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2));
  for (let i = 0; i <= n; i++)
    box(M.yellow, lerp(x0, x1, i / n), y + 0.55, lerp(z0, z1, i / n), 0.09, 1.1, 0.09);
  for (const h of [0.6, 1.1]) bar(M.yellow, V(x0, y + h, z0), V(x1, y + h, z1), 0.1);
};
const WALK = 11;
const stairs = (x0, y0, x1, y1, z) => {
  const n = Math.round((y1 - y0) / 0.36);
  for (let i = 0; i < n; i++)
    box(M.steel, lerp(x0, x1, (i + 0.5) / n), lerp(y0, y1, (i + 0.5) / n), z, 0.42, 0.1, 1.7);
  for (const s of [-0.9, 0.9]) {
    bar(M.rust, V(x0, y0 - 0.1, z + s), V(x1, y1 - 0.1, z + s), 0.28);
    bar(M.yellow, V(x0, y0 + 1.1, z + s), V(x1, y1 + 1.1, z + s), 0.1);
    for (let i = 0; i <= 6; i++)
      box(M.yellow, lerp(x0, x1, i / 6), lerp(y0, y1, i / 6) + 0.55, z + s, 0.08, 1.1, 0.08);
  }
};
/* the catwalk along the back, and the stairs up to it */
const bridge = () => {
  box(M.steel, 0, WALK - 0.2, BACK - 3, SIDE * 2, 0.35, 3.4);
  box(M.stripe, 0, WALK - 0.2, BACK - 4.75, SIDE * 2, 0.45, 0.12);
  rail(-SIDE, BACK - 4.7, SIDE, BACK - 4.7, WALK);
  for (let x = -24; x <= 24; x += 12)
    for (const z of [1.4, 4.6]) box(M.dark, x, (HIGH + WALK) / 2, BACK - z, 0.14, HIGH - WALK, 0.14);
  stairs(-3, 0, -10, 5.5, BACK - 6.2);
  box(M.steel, -11.4, 5.4, BACK - 6.2, 2.8, 0.3, 2.2);
  stairs(-12.8, 5.5, -19.8, WALK, BACK - 6.2);
  for (const s of [-1.2, 1.2]) box(M.steel, -11.4 + s, 2.7, BACK - 6.2, 0.25, 5.4, 0.25);
};
/* a gantry each side, with floors a person can stand on: 0 steel posts, 1 a concrete pier, 2 a braced tower */
const gantry = kind => {
  for (const s of [-1, 1]) {
    if (kind === 1) box(M.conc, s * 17.9, 10, 12.4, 5, 20, 4.4);
    else
      for (const x of [15, 20])
        for (const z of [9, 14])
          box(kind ? M.red : M.steel, s * x, 10, z, kind ? 0.3 : 0.5, 20, kind ? 0.3 : 0.5);
    for (const y of [5, 10, 15, 20]) {
      box(M.steel, s * 17.5, y, 11.5, 5.8, 0.3, 5.8);
      box(M.stripe, s * 14.55, y, 11.5, 0.12, 0.5, 5.8);
      rail(s * 14.7, 8.7, s * 14.7, 14.3, y + 0.15);
      rail(s * 14.7, 8.7, s * 20.3, 8.7, y + 0.15);
      if (kind !== 1) bar(M.rust, V(s * 15, y - 5, 9), V(s * 20, y, 9), 0.16);
      if (kind === 2) {
        bar(M.steel, V(s * 20, y - 5, 9), V(s * 15, y, 9), 0.16);
        bar(M.steel, V(s * 15, y - 5, 9), V(s * 15, y, 14), 0.16);
        bar(M.steel, V(s * 15, y - 5, 14), V(s * 15, y, 9), 0.16);
      }
    }
    // its ladder
    for (let y = 0.4; y < 20; y += 0.5) box(M.yellow, s * 16.6, y, 8.6, 0.9, 0.08, 0.08);
    for (const k of [-0.45, 0.45]) box(M.yellow, s * 16.6 + k, 10, 8.6, 0.1, 20, 0.1);
  }
};

/* ---------- the places. Each has its own light: the colour of its lamps, and of the haze at the far end ---------- */
// the hold of a transport ship: straight sides, a sloping shoulder and a flat top
const ship = () => {
  for (const s of [-1, 1]) {
    box(M.wall, s * (SIDE + 0.5), 13, MID, 1, 26, LONG);
    box(M.wall, s * 22.3, 32.3, MID + 4, 1, 17, LONG - 8, 0, 0, s * 0.74);
  }
  box(M.wall, 0, HIGH + 0.5, MID + 4, 34, 1, LONG - 8);
  box(M.wall, 0, HIGH / 2, END, SIDE * 2, HIGH, 1);
  // the great frames, one behind another, each a beam with flanges
  for (let z = 24; z < END; z += BAY) {
    for (const s of [-1, 1]) {
      box(M.steel, s * (SIDE - 1.3), 13, z, 2.6, 26, 1.6);
      box(M.dark, s * (SIDE - 2.7), 13, z, 0.35, 26, 2.6);
      box(M.steel, s * 21.4, 31.4, z, 2.6, 16.5, 1.6, 0, 0, s * 0.74);
      box(M.dark, s * 20.4, 30.5, z, 0.35, 15.6, 2.6, 0, 0, s * 0.74);
      // its foot, bolted down
      box(M.stripe, s * (SIDE - 1.8), 0.9, z, 4, 1.8, 3);
      // knees between frame and hull
      box(M.steel, s * (SIDE - 2.6), 23.4, z, 4.4, 2.2, 1.2, 0, 0, s * 0.5);
    }
    box(M.steel, 0, HIGH - 1.2, z, 31, 2.4, 1.6);
    box(M.dark, 0, HIGH - 2.6, z, 31, 0.35, 2.6);
  }
  // what runs the length of the ship: girders, pipes, cable trays and two galleries
  for (const s of [-1, 1]) {
    for (const x of [5, 13]) box(M.steel, s * x, HIGH - 1.4, MID + 8, 0.7, 1.6, LONG - 16);
    for (const [y, w] of [
      [16.2, 0.9],
      [17.6, 0.5],
      [18.4, 0.5],
      [6.4, 0.7],
    ])
      box(y > 17 ? M.dark : M.steel, s * (SIDE - 0.7), y, MID, w, w, LONG);
    for (const y of [10.8, 21.6]) {
      box(M.steel, s * (SIDE - 4), y, MID + 8, 3.2, 0.35, LONG - 16);
      box(M.dark, s * (SIDE - 5.6), y + 1.1, MID + 8, 0.12, 0.12, LONG - 16);
      box(M.dark, s * (SIDE - 5.6), y + 0.6, MID + 8, 0.09, 0.09, LONG - 16);
      for (let z = 30; z < 110; z += 3) box(M.dark, s * (SIDE - 5.6), y + 0.55, z, 0.1, 1.1, 0.1);
    }
    // hatches the forklift comes and goes by
    box(M.dark, s * (SIDE - 0.05), 2.6, 18.4, 0.3, 5.2, 6);
    for (const z of [15, 21.8]) box(M.stripe, s * (SIDE - 0.2), 2.7, z, 0.5, 5.4, 0.7);
    box(M.stripe, s * (SIDE - 0.2), 5.6, 18.4, 0.5, 0.7, 7.5);
    // a small lamp on each frame
    for (let z = 42; z < END; z += BAY) box(M.amber, s * (SIDE - 3), 8.4, z - 1.4, 0.3, 0.55, 0.3);
  }
  // the blast door that closes the far end, a line of light where its halves meet
  for (const s of [-1, 1]) {
    box(M.steel, s * 8, 13, END - 1.2, 15.4, 26, 1.4);
    for (const y of [5, 13, 21]) box(M.dark, s * 8, y, END - 2.2, 15.4, 1, 0.8);
    box(M.stripe, s * 16.4, 13, END - 1.8, 1.4, 27, 1.6);
  }
  box(M.lamp, 0, 13, END - 1.6, 0.45, 26, 0.5);
  // cargo lashed down in blocks along the sides
  for (const [x, z, n] of [
    [-19, 62, 2],
    [19, 62, 1],
    [-19, 98, 1],
    [19, 98, 3],
    [-19, 116, 3],
    [19, 134, 2],
  ])
    for (let i = 0; i < n; i++) {
      box(i % 2 ? M.rust : M.steel, x, 1.7 + i * 3.3, z, 6, 3.2, 11);
      for (const k of [-4, 0, 4]) box(M.dark, x, 1.7 + i * 3.3, z + k, 6.2, 3.3, 0.25);
    }
  rows(8);
  sleeper(-19, 46, 1);
  sleeper(19, 46, 1.25);
  sleeper(19, 80, 1);
  sleeper(-19, 80, 1.3);
  bridge();
  gantry(0);
  warn(17.5, 6.9, 8.5, 0.7);
  warn(-17.5, 11.9, 8.5, 0.7);
};
// a bunker under a mountain: a concrete vault, fuel tanks in the alcoves, and a round door at the end
const bunker = () => {
  const arch = [
    [29, 0],
    [28.6, 12],
    [25, 22.5],
    [17, 31.5],
    [7, 36.5],
    [0, 37.5],
  ];
  // slabs across from one corner of the vault to the next
  const vault = (m, z, d, thick, k) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const [x0, y0] = arch[i],
          [x1, y1] = arch[i + 1],
          l = Math.hypot(x1 - x0, y1 - y0);
        box(
          m,
          (s * k * (x0 + x1)) / 2,
          (k * (y0 + y1)) / 2,
          z,
          l + 0.6,
          thick,
          d,
          0,
          0,
          Math.atan2(y1 - y0, s * (x1 - x0)),
        );
      }
  };
  vault(M.conc, MID + 5, LONG - 4, 1, 1.02);
  for (let z = 24; z < END; z += BAY) {
    vault(M.conc, z, 3, 1.8, 0.97);
    vault(M.dark, z, 0.5, 2.2, 0.965);
    for (const s of [-1, 1]) box(M.stripe, s * 27, 1, z, 3, 2, 3.4);
  }
  // ducts overhead, cables down the walls
  for (const s of [-1, 1]) {
    tin(cylG, M.steel, s * 8, 32, MID + 6, 1.5, LONG - 8, 1.5).rotation.x = Math.PI / 2;
    for (const y of [13, 13.8, 14.6]) box(M.dark, s * 26.8, y, MID, 0.4, 0.4, LONG);
    for (const z of [51, 87, 123]) {
      tin(cylG, z === 87 ? M.pale : M.steel, s * 21.5, 5.2, z, 4, 13, 4).rotation.x = Math.PI / 2;
      for (const d of [-4.5, 4.5]) {
        box(M.dark, s * 21.5, 1.2, z + d, 6.5, 2.4, 1);
        tin(cylG, M.rust, s * 21.5, 5.2, z + d, 4.15, 0.7, 4.15).rotation.x = Math.PI / 2;
      }
      box(M.red, s * 17.6, 5.2, z - 5, 0.4, 1.4, 1.4);
    }
    for (let z = 33; z < END; z += BAY) box(M.amber, s * 26.4, 9.5, z, 0.4, 0.5, 1.2);
  }
  rows(6);
  // the door
  box(M.conc, 0, 19, END, 60, 40, 1);
  tin(cylG, M.stripe, 0, 15, END - 1, 15.4, 1, 15.4).rotation.x = Math.PI / 2;
  tin(cylG, M.steel, 0, 15, END - 1.6, 14, 1, 14).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) box(M.dark, 0, 15, END - 2.6, 25, 1.3, 0.8, 0, 0, (i * Math.PI) / 4);
  tin(cylG, M.lamp, 0, 15, END - 3.2, 1.6, 0.4, 1.6).rotation.x = Math.PI / 2;
  sleeper(-19, 69, 1.2);
  sleeper(19, 105, 1.1);
  bridge();
  gantry(1);
  warn(17.5, 6.9, 8.5, 0.7);
};
// a floating dock at night: high walls, no roof, and a ship on the blocks
const dock = () => {
  for (const s of [-1, 1]) {
    box(M.wall, s * (SIDE + 2.5), 12, MID, 5, 24, LONG);
    box(M.steel, s * (SIDE + 1.5), 24.3, MID, 8, 0.6, LONG);
    box(M.stripe, s * (SIDE - 2.6), 24.3, MID, 0.3, 0.7, LONG);
    for (let z = 24; z < END; z += BAY / 2) box(M.steel, s * (SIDE - 0.6), 12, z, 1.4, 24, 1);
    for (const y of [7, 16]) box(M.dark, s * (SIDE - 0.5), y, MID, 1.2, 0.5, LONG);
    for (let z = 28; z < 130; z += 3) box(M.dark, s * (SIDE - 2.6), 25.3, z, 0.12, 1.6, 0.12);
    box(M.dark, s * (SIDE - 2.6), 26, MID, 0.12, 0.12, LONG);
    // lamps on arms from the top of the wall
    for (let z = 42; z < END; z += BAY) {
      box(M.dark, s * 26, 27, z, 0.5, 6, 0.5);
      box(M.dark, s * 21.5, 29.4, z, 9.5, 0.35, 0.35);
      box(M.dark, s * 17, 28.4, z, 0.15, 2, 0.15);
    }
    // cranes on the quay
    for (const [z, h] of [
      [70, 58],
      [128, 70],
    ]) {
      const x = s * 38;
      for (const a of [-2, 2]) for (const b of [-2, 2]) box(M.dark, x + a, h / 2, z + b, 0.6, h, 0.6);
      for (let y = 4; y < h; y += 5) {
        bar(M.dark, V(x - 2, y - 4, z - 2), V(x + 2, y, z - 2), 0.3);
        box(M.dark, x, y, z - 2, 4, 0.3, 0.3);
      }
      bar(M.dark, V(x + s * 12, h - 2, z), V(x - s * 30, h + 5, z), 1.2);
      bar(M.dark, V(x, h + 10, z), V(x - s * 28, h + 5, z), 0.25);
      box(M.dark, x, h + 5, z, 1, 11, 1);
      box(M.amber, x, h + 10.8, z, 0.7, 0.7, 0.7);
      box(M.dark, x - s * 22, h - 8, z, 0.15, 24, 0.15);
    }
    // the ship: a bow that widens as it goes back, red below the waterline
    box(M.wall, s * 7.5, 19, 100, 1, 26, 62, 0, s * 0.245, s * -0.12);
    box(M.rust, s * 5.6, 4.5, 100, 1, 9, 60, 0, s * 0.19, s * -0.2);
    box(M.stripe, s * 9.4, 31.6, 100, 0.8, 1, 62, 0, s * 0.245, 0);
  }
  rows(0);
  box(M.dark, 0, 18, 70, 1.4, 28, 1.6, -0.12);
  tin(ballG, M.rust, 0, 4, 68, 2.6, 2.8, 5);
  for (let z = 74; z < 130; z += 8) box(M.dark, 0, 0.8, z, 5, 1.6, 2.6);
  // her bridge, with someone still up
  box(M.pale, 0, 38, 140, 26, 14, 10);
  box(M.pale, 0, 48, 142, 18, 6, 8);
  for (let x = -10; x <= 10; x += 2.5) box(x % 5 ? M.dark : M.lamp, x, 41, 134.8, 1.5, 1.2, 0.3);
  for (let x = -7; x <= 7; x += 2) box(M.lamp, x, 48.5, 137.8, 1.5, 1.3, 0.3);
  // the far shore
  for (let i = 0; i < 40; i++)
    box(i % 5 ? M.lamp : M.amber, -70 + i * 3.6, 27 + ((i * 7) % 5) * 1.7, END + 30, 0.5, 0.4, 0.4);
  for (const x of [-26, 26]) box(M.steel, x, 13, 15.5, 1.6, 26, 1.6);
  gantry(2);
  warn(-17.5, 11.9, 8.5, 0.7);
};
// the company's racks: mechs asleep on two floors, as far as you can see
const racks = () => {
  for (const s of [-1, 1]) {
    box(M.wall, s * (SIDE + 0.5), HIGH / 2, MID, 1, HIGH, LONG);
    box(M.steel, s * 20.4, 17.4, MID + 9, 15.4, 0.9, LONG - 18);
    box(M.stripe, s * 12.6, 17.4, MID + 9, 0.3, 1.1, LONG - 18);
    for (let z = 32; z < END; z += BAY) {
      box(M.steel, s * 12.8, HIGH / 2, z, 1.2, HIGH, 1.6);
      box(M.stripe, s * 12.8, 1.4, z, 1.5, 2.8, 1.9);
      box(M.dark, s * 20.4, 16.2, z, 15, 1.4, 0.8);
      box(M.dark, s * 20.4, HIGH - 1, z, 15, 1.6, 0.8);
      box(M.lamp, s * 12.1, 14.6, z, 0.2, 1.6, 0.5);
    }
    for (let i = 0; i < 6; i++) {
      sleeper(s * 20.4, 43 + i * BAY, 0.95 + ((i * 3) % 4) * 0.05);
      sleeper(s * 20.4, 43 + i * BAY, 0.95 + ((i * 5) % 4) * 0.05, 17.9);
    }
  }
  rows(9);
  box(M.wall, 0, HIGH + 0.5, MID + 4, SIDE * 2, 1, LONG - 8);
  for (let z = 32; z < END; z += BAY) box(M.steel, 0, HIGH - 1, z, 26, 1.8, 1.4);
  // the lift at the end, lit floor by floor
  box(M.wall, 0, HIGH / 2, END, SIDE * 2, HIGH, 1);
  for (let y = 4; y < HIGH; y += 6) box(M.lamp, 0, y, END - 1, 13, 0.5, 0.5);
  for (const s of [-1, 1]) box(M.stripe, s * 7.6, HIGH / 2, END - 1.2, 1.2, HIGH, 1);
  bridge();
  gantry(0);
  warn(-17.5, 11.9, 8.5, 0.7);
};
const PLACES = [
  { build: ship, lamp: '#fff7e6', haze: '#5c6169' },
  { build: bunker, lamp: '#ffe2b8', haze: '#5e564a' },
  { build: dock, lamp: '#dcebff', haze: '#4a525e', open: true },
  { build: racks, lamp: '#f2fbf6', haze: '#7f8483' },
];

/* ---------- on the floor ---------- */
// the rails a mech rides in on, and the pit edge around the turntable
for (const z of [-2.6, 2.6]) box(M.dark, 0, 0.05, z, 120, 0.14, 0.35);
const ringOf = (m, r0, r1, y, par) =>
  mesh(new T.RingGeometry(r0, r1, 56).rotateX(-Math.PI / 2), m, [0, y, 0], 0, null, par);
ringOf(M.stripe, 8.6, 9.6, 0.14, hall);
const table = new T.Group();
hall.add(table);
ringOf(M.dark, 0, 8.6, 0.1, table);
ringOf(M.steel, 7.4, 8.2, 0.13, table);
for (let i = 0; i < 6; i++) mesh(boxG, M.steel, [0, 0.13, 0], i * 0.524, [14.6, 0.04, 0.3], table);
/* ---------- what lies about: one of these at a time ---------- */
const CLUTTER = [
  () => {
    // drums, crates, a tool chest, gas bottles, and a spare leg and barrel on trestles: mech parts are big next to people
    for (const [x, z, m] of [
      [8.2, 17, M.red],
      [9.6, 17.6, M.rust],
      [8.9, 15.9, M.rust],
      [-22, 12, M.red],
      [-23.3, 12.8, M.steel],
      [12.6, -3.4, M.rust],
    ])
      tin(cylG, m, x, 0.62, z, 0.45, 1.24, 0.45);
    for (const [x, y, z, w, a] of [
      [2, 0.8, 19.5, 1.6, 0.2],
      [3.9, 0.7, 19.8, 1.4, -0.1],
      [2.6, 2.2, 19.5, 1.2, 0.4],
      [-13.4, 0.75, -4, 1.5, 0.5],
      [22, 1, 15, 2, 0.1],
    ])
      box(M.rust, x, y, z, w, w, w, 0, a, 0);
    box(M.red, -9.6, 0.75, 13.5, 2, 1.5, 0.9);
    for (const y of [0.4, 0.75, 1.1]) box(M.dark, -9.6, y, 13, 1.7, 0.06, 0.06);
    for (const x of [-26, -25.2, -24.4]) {
      tin(cylG, x === -25.2 ? M.pale : M.steel, x, 1, 18, 0.32, 2, 0.32);
      tin(ballG, M.dark, x, 2.05, 18, 0.2, 0.2, 0.2);
    }
    for (const x of [6, 13]) box(M.rust, x, 0.7, 21, 0.3, 1.4, 2);
    box(M.steel, 9.5, 2.1, 21, 6.5, 1.5, 1.4, 0, 0, 0.03);
    box(M.dark, 14, 2.3, 21, 3, 0.7, 0.7);
  },
  () => {
    // missiles in racks, shells on pallets
    for (const y of [0.9, 2, 3.1])
      for (let i = 0; i < 3; i++) {
        tin(cylG, M.pale, 7.4, y, 18.2 + i * 0.9, 0.34, 5, 0.34).rotation.z = Math.PI / 2;
        tin(cylG, M.red, 4.7, y, 18.2 + i * 0.9, 0.34, 0.7, 0.34).rotation.z = Math.PI / 2;
      }
    for (const x of [5.4, 9.4]) box(M.dark, x, 1.9, 19, 0.25, 3.8, 3.2);
    for (const [x, z] of [
      [-10.5, 13.4],
      [-22.6, 13],
      [12.8, -3.6],
    ]) {
      box(M.rust, x, 0.15, z, 2.4, 0.3, 2);
      for (let i = 0; i < 6; i++)
        tin(
          cylG,
          i % 4 ? M.steel : M.yellow,
          x - 0.7 + (i % 3) * 0.7,
          1,
          z - 0.4 + ((i / 3) | 0) * 0.8,
          0.27,
          1.4,
          0.27,
        );
    }
    box(M.steel, 22, 1.1, 15.5, 3, 2.2, 2);
    box(M.steel, -13.6, 0.8, -4.2, 1.6, 1.6, 2.4, 0, 0.4, 0);
  },
  () => {
    // an engine on a stand, an arm on the bench, cable drums
    box(M.dark, 7, 0.5, 19.6, 4.6, 1, 3);
    tin(cylG, M.steel, 7, 2.6, 19.6, 1.5, 3.8, 1.5).rotation.z = Math.PI / 2;
    for (const x of [5.6, 7, 8.4]) tin(cylG, M.rust, x, 2.6, 19.6, 1.7, 0.35, 1.7).rotation.z = Math.PI / 2;
    for (const [x, z] of [
      [-10.4, 13.6],
      [-22.4, 13.4],
      [12.8, -3.2],
    ]) {
      tin(cylG, M.dark, x, 1, z, 0.75, 1, 0.75).rotation.x = Math.PI / 2;
      for (const d of [-0.55, 0.55]) tin(cylG, M.yellow, x, 1, z + d, 1, 0.12, 1).rotation.x = Math.PI / 2;
    }
    for (const x of [20.6, 24]) box(M.rust, x, 0.7, 16, 0.3, 1.4, 1.6);
    box(M.steel, 22.3, 2, 16, 4.6, 1.2, 1.2);
    box(M.red, -13.6, 0.7, -4, 1.8, 1.4, 0.9, 0, 0.3, 0);
  },
];

/* ---------- lights ---------- */
const lamps = [];
for (const [x, z] of [
  [-20, 17],
  [-7, 17],
  [7, 17],
  [20, 17],
]) {
  box(M.dark, x, 31, z, 0.1, 9, 0.1);
  mesh(
    new T.CylinderGeometry(0.4, 1.7, 1.1, 14, 1, true),
    ink({ two: 1, c: C('#2c2b2a'), lo: 0.6, hi: 0.95, id: 0.3 }),
    [x, 26.2, z],
    0,
    null,
    hall,
  );
  lamps.push(tin(ballG, M.lamp, x, 25.8, z, 0.95, 0.45, 0.95));
}
// turning beacons, which wake when something heavy moves
const beacons = [
  [-14.8, 20.9, 9],
  [14.8, 20.9, 9],
  [24, 28.4, 15.5],
  [-24, 28.4, 15.5],
].map(([x, y, z]) => {
  tin(cylG, M.dark, x, y - 0.4, z, 0.4, 0.3, 0.4);
  const g = new T.Group();
  g.position.set(x, y, z);
  hall.add(g);
  tin(ballG, M.amber, 0, 0, 0, 0.42, 0.5, 0.42, g);
  const w = tin(boxG, M.lamp, 0, 0, 0, 2.6, 0.14, 0.14, g);
  return { g, w };
});
flush();

/* ---------- chains and the travelling crane ---------- */
const link = new T.TorusGeometry(0.2, 0.065, 5, 8).scale(0.8, 1.35, 1);
const chain = (n, par) => {
  const I = new T.InstancedMesh(link, M.dark, n),
    o = new T.Object3D();
  for (let i = 0; i < n; i++) {
    o.position.y = -0.4 * i - 0.2;
    o.rotation.y = i % 2 ? Math.PI / 2 : 0;
    o.updateMatrix();
    I.setMatrixAt(i, o.matrix);
  }
  I.frustumCulled = false;
  par.add(I);
  return I;
};
const hook = par => {
  const g = new T.Group();
  mesh(boxG, M.stripeOn, [0, -0.35, 0], 0, [0.8, 0.9, 0.5], g);
  mesh(new T.TorusGeometry(0.42, 0.13, 6, 12, 4.4).rotateZ(-2.6), M.dark, [0, -1.25, 0], 0, null, g);
  par.add(g);
  return g;
};
// loose ones, swinging a little
const loose = [
  [-12.4, 27, 13, 24],
  [12.8, 27, 12, 34],
  [-8.6, 28, 18, 40],
  [9.6, 28, 19, 18],
].map(([x, y, z, n], i) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  hall.add(g);
  chain(n, g);
  hook(g).position.y = -0.4 * n;
  return { g, a: i * 1.7 };
});
const crane = { x: -9, to: -9, len: 5, want: 5, wait: 3, cargo: 0 };
{
  mesh(boxG, M.stripeOn, [0, 26.6, 15.5], 0, [SIDE * 2, 1.5, 0.9], hall);
  mesh(boxG, M.steel, [0, 27.6, 15.5], 0, [SIDE * 2, 0.4, 1.4], hall);
  crane.g = new T.Group();
  crane.g.position.set(crane.x, 25.6, 15.5);
  hall.add(crane.g);
  mesh(boxG, M.arm, [0, 0.2, 0], 0, [3.2, 1.1, 2.2], crane.g);
  crane.links = [-0.5, 0.5].map(x => {
    const g = new T.Group();
    g.position.x = x;
    crane.g.add(g);
    return chain(50, g);
  });
  crane.hook = hook(crane.g);
  // what it might be carrying: nothing, an engine block, a slab of armour, a gun barrel
  const load = f => {
    const g = new T.Group();
    g.position.y = -1.9;
    f(g);
    crane.hook.add(g);
    return g;
  };
  crane.loads = [
    load(() => {}),
    load(g => {
      mesh(boxG, M.rust, [0, -1.1, 0], 0, [2.6, 1.9, 1.7], g);
      for (const x of [-0.8, 0, 0.8]) mesh(cylG, M.steel, [x, 0.1, 0], 0, [0.28, 0.7, 0.28], g);
    }),
    load(g => {
      mesh(boxG, M.steel, [0, -1.7, 0], 0.3, [3.4, 3.2, 0.4], g);
      mesh(boxG, M.stripeOn, [0, -3.2, 0], 0.3, [3.5, 0.4, 0.45], g);
    }),
    load(g => {
      mesh(cylG, M.dark, [0, -0.6, 0], 0, [0.4, 6, 0.4], g).rotation.z = 1.52;
      mesh(boxG, M.steel, [2, -0.6, 0], 0, [1.8, 1.1, 1.1], g);
    }),
  ];
}
const craneStep = (dt, t) => {
  const c = crane,
    gone = Math.abs(c.to - c.x) + Math.abs(c.want - c.len);
  if (gone > 0.05) {
    // up first, then along, then down
    const lift = Math.abs(c.to - c.x) > 0.3 ? Math.min(c.len, 5) : c.want;
    c.len += clamp(lift - c.len, -dt * 2.4, dt * 2.4);
    if (Math.abs(lift - c.len) < 0.1) c.x += clamp(c.to - c.x, -dt * 3, dt * 3);
    c.still = false;
  } else if (!c.still) {
    c.still = true;
    c.wait = between(4, 10);
    shop.far('clank');
    // it picks something up, or leaves it, only at the bottom
    if (c.len > 14) c.cargo = c.cargo ? 0 : 1 + ((Math.random() * 3) | 0);
  } else if ((c.wait -= dt) < 0) {
    const low = c.len < 14;
    c.to = low ? pick([-9.5, -7.5, 8, 10, 12]) : c.x;
    c.want = low ? between(18, 20.5) : between(4, 8);
    if (!low) c.to = pick([-13, -10, 8, 12]);
    if (Math.random() < 0.5) shop.far('chain');
    else shop.far('motor', clamp((Math.abs(c.to - c.x) + Math.abs(c.want - c.len)) / 3, 1.5, 6));
  }
  c.g.position.x = c.x;
  for (const l of c.links) l.count = Math.ceil(c.len / 0.4);
  c.hook.position.y = -c.len;
  c.hook.rotation.z = Math.sin(t * 1.3) * (c.still ? 0.015 : 0.05);
  c.loads.forEach((l, i) => (l.visible = i === c.cargo));
};

/* ---------- sparks, and the flash they come from ---------- */
const N = 150,
  sparks = Array.from({ length: N }, () => ({ p: V(0, -9, 0), v: V(0, 0, 0), t: 0 })),
  spray = [M.amber, M.arc].map(m => {
    const I = new T.InstancedMesh(boxG, m, N / 2);
    I.frustumCulled = false;
    hall.add(I);
    return I;
  }),
  one = new T.Object3D(),
  ahead = V(0, 0, 0);
let turnOf = 0;
const spark = (p, n) => {
  for (let i = 0; i < n; i++) {
    const s = sparks[(turnOf = (turnOf + 1) % N)];
    s.p.copy(p);
    s.v.set(R1() * 4, 1 + Math.random() * 5, R1() * 4 - 1.5);
    s.t = between(0.4, 1.1);
  }
};
const sparkStep = dt => {
  sparks.forEach((s, i) => {
    if (s.t > 0) {
      s.t -= dt;
      s.v.y -= 13 * dt;
      s.p.addScaledVector(s.v, dt);
      if (s.p.y < 0.15) {
        s.p.y = 0.15;
        s.v.multiplyScalar(0.4);
        s.v.y = Math.abs(s.v.y);
      }
    }
    one.position.copy(s.p);
    one.lookAt(ahead.copy(s.p).add(s.v));
    s.t > 0 ? one.scale.set(0.07, 0.07, 0.12 + s.v.length() * 0.05) : one.scale.setScalar(0.0001);
    one.updateMatrix();
    spray[i % 2].setMatrixAt(i >> 1, one.matrix);
  });
  for (const I of spray) I.instanceMatrix.needsUpdate = true;
};

/* ---------- robot arms: two bones and a torch, reaching for the mech ---------- */
const UP = 6.6,
  FORE = 6.2;
// how tall the mech on the turntable is, and how far along the rails it stands
let tall = 13,
  busy = false;
const robot = (x, z, s) => {
  const base = new T.Group(),
    upper = new T.Group(),
    fore = new T.Group();
  base.position.set(x, 1.6, z);
  hall.add(base);
  tin(cylG, M.stripeOn, x, 0.5, z, 1.5, 1, 1.5);
  mesh(cylG, M.dark, [0, -0.3, 0], 0, [1.05, 1.3, 1.05], base);
  base.add(upper);
  mesh(cylG, M.arm, [0, 0, 0], 0, [0.85, 1.7, 0.85], upper).rotation.z = Math.PI / 2;
  mesh(boxG, M.arm, [0, 0, UP / 2], 0, [0.95, 1.15, UP], upper);
  mesh(cylG, M.steel, [0.7, 0.35, UP * 0.45], 0, [0.16, UP * 0.7, 0.16], upper).rotation.x = Math.PI / 2;
  upper.add(fore);
  fore.position.z = UP;
  mesh(cylG, M.dark, [0, 0, 0], 0, [0.62, 1.4, 0.62], fore).rotation.z = Math.PI / 2;
  mesh(boxG, M.arm, [0, 0, FORE * 0.42], 0, [0.65, 0.75, FORE * 0.72], fore);
  mesh(cylG, M.dark, [0, 0, FORE * 0.84], 0, [0.32, 0.9, 0.32], fore).rotation.x = Math.PI / 2;
  mesh(cylG, M.steel, [0, 0, FORE * 0.95], 0, [0.12, 0.9, 0.12], fore).rotation.x = Math.PI / 2;
  const flash = tin(ballG, M.arc, 0, 0, 0, 0.5, 0.5, 0.5);
  flash.visible = false;
  const rest = V(x - s * 2, 9, z + 1);
  return {
    base,
    upper,
    fore,
    flash,
    s,
    at: rest.clone(),
    to: rest.clone(),
    rest,
    wait: between(0.5, 3),
    weld: 0,
  };
};
const robots = [robot(12.4, 5.6, 1), robot(-12.4, 5.6, -1), robot(-9, 11.5, -1)];
const dir = V(0, 0, 0);
const robotStep = (r, dt) => {
  r.at.lerp(r.to, 1 - Math.exp(-dt * 2.6));
  if (r.weld > 0) {
    r.weld -= dt;
    // it creeps along the seam
    r.to.y += dt * 0.35;
    if (Math.random() < dt * 34) spark(r.at, 2);
    r.flash.visible = Math.random() < 0.75;
    r.flash.scale.setScalar(between(0.25, 0.75));
  } else {
    r.flash.visible = false;
    if ((r.wait -= dt) < 0) {
      if (busy || r.near) {
        r.near = false;
        r.to.copy(r.rest);
        r.to.y += R1() * 2;
        r.wait = between(1, 5);
      } else {
        r.to.set(r.s * (tall * between(0.27, 0.4) + 0.7), tall * between(0.2, 0.72), between(0.6, 2.6));
        r.near = true;
        r.wait = 9;
        r.go = 1.5;
        shop.far('servo');
      }
    }
    if (r.near && r.go > 0 && (r.go -= dt) <= 0 && !busy) {
      r.weld = between(1.4, 3.4);
      r.wait = 0.4;
      shop.far('weld', r.weld);
    }
  }
  r.flash.position.copy(r.at);
  // two bones to one point
  dir.copy(r.at).sub(r.base.position);
  const flat = Math.hypot(dir.x, dir.z),
    d = clamp(dir.length(), 1.5, UP + FORE - 0.05),
    a = Math.acos(clamp((UP * UP + d * d - FORE * FORE) / (2 * UP * d), -1, 1)),
    b = Math.acos(clamp((UP * UP + FORE * FORE - d * d) / (2 * UP * FORE), -1, 1));
  r.base.rotation.y = Math.atan2(dir.x, dir.z);
  r.upper.rotation.x = -(Math.atan2(dir.y, flat) + a);
  r.fore.rotation.x = Math.PI - b;
};

/* ---------- the crew, 1.8 metres tall ---------- */
const person = vest => {
  const g = new T.Group(),
    limb = (x, y, m, h) => {
      const j = new T.Group();
      j.position.set(x, y, 0);
      mesh(boxG, m, [0, -h / 2, 0], 0, [0.19, h, 0.22], j);
      g.add(j);
      return j;
    };
  const legs = [limb(-0.13, 0.86, M.dark, 0.86), limb(0.13, 0.86, M.dark, 0.86)],
    arms = [limb(-0.33, 1.42, vest, 0.62), limb(0.33, 1.42, vest, 0.62)];
  mesh(boxG, vest, [0, 1.15, 0], 0, [0.48, 0.62, 0.3], g);
  mesh(boxG, M.pale, [0, 1.12, 0], 0, [0.5, 0.09, 0.32], g);
  mesh(ballG, M.skin, [0, 1.6, 0], 0, [0.14, 0.17, 0.15], g);
  mesh(ballG, pick([M.yellow, M.pale, M.red]), [0, 1.7, 0], 0, [0.2, 0.13, 0.22], g);
  hall.add(g);
  return { g, legs, arms, ph: Math.random() * 6 };
};
// where each may walk: a height, and a box on the floor
const FLOOR = [0, -14, 14, 9.5, 17],
  FRONT = [0, -13, 13, -8.5, -6.2],
  AISLE = [WALK, -21, 21, BACK - 3.6, BACK - 2.4];
const crew = [
  FLOOR,
  FLOOR,
  FLOOR,
  FRONT,
  AISLE,
  AISLE,
  [5.15, 15.4, 19, 9.6, 13.4],
  [10.15, -19, -15.4, 9.6, 13.4],
  [15.15, 15.4, 19, 9.6, 13.4],
].map((zone, i) => {
  const w = person(i % 3 ? M.vest : M.yellow);
  return Object.assign(w, {
    zone,
    high: zone === AISLE,
    x: between(zone[1], zone[2]),
    z: between(zone[3], zone[4]),
    wait: Math.random() * 4,
    act: 0,
    yaw: Math.PI,
  });
});
// two of them work at the mech's feet, whatever its size
for (const s of [-1, 1])
  crew.push(Object.assign(person(M.vest), { foot: s, act: 1, yaw: s > 0 ? -1.9 : 1.9, wait: 2 }));
const crewStep = (w, dt, t) => {
  if (w.foot) {
    const keep = busy ? 10.6 : tall * 0.24 + 1.7;
    w.x = lerp(w.x ?? w.foot * keep, w.foot * keep, 1 - Math.exp(-dt * 2));
    w.z = -2.2;
    w.g.position.set(w.x, 0.12, w.z);
    if ((w.wait -= dt) < 0) {
      w.act = busy ? 0 : pick([1, 2, 3]);
      w.wait = between(2, 6);
      if (w.act === 1) shop.far('wrench');
      if (w.act === 2) shop.far('hammer');
    }
  } else {
    if (w.goal) {
      const dx = w.goal[0] - w.x,
        dz = w.goal[1] - w.z,
        d = Math.hypot(dx, dz);
      if (d < 0.2) {
        w.goal = null;
        w.act = pick([0, 0, 1, 3]);
        w.wait = between(1.5, 7);
      } else {
        w.x += (dx / d) * dt * 1.3;
        w.z += (dz / d) * dt * 1.3;
        w.yaw = Math.atan2(dx, dz);
      }
    } else if ((w.wait -= dt) < 0) w.goal = [between(w.zone[1], w.zone[2]), between(w.zone[3], w.zone[4])];
    w.g.position.set(w.x, w.zone[0], w.z);
  }
  w.g.rotation.y = w.yaw;
  const a = t * 7.5 + w.ph,
    swing = w.goal ? Math.sin(a) * 0.55 : 0;
  w.legs[0].rotation.x = swing;
  w.legs[1].rotation.x = -swing;
  // 1 works with both hands, 2 swings a hammer, 3 points and waves things along
  const act = w.goal ? 0 : w.act;
  w.arms[0].rotation.x =
    act === 1 ? -1.3 + Math.sin(a * 2) * 0.12 : act === 3 ? -2.5 + Math.sin(a) * 0.4 : -swing;
  w.arms[1].rotation.x =
    act === 1 ? -1.4 - Math.sin(a * 2) * 0.12 : act === 2 ? -1.6 + Math.abs(Math.sin(a * 0.6)) * 1.3 : swing;
};

/* ---------- the forklift ---------- */
const lift = { g: new T.Group(), x: 40, way: -1, wait: 5 };
{
  const g = lift.g;
  mesh(boxG, M.arm, [-0.3, 0.95, 0], 0, [2.4, 1, 1.4], g);
  mesh(boxG, M.dark, [-1.4, 1.2, 0], 0, [0.6, 1.2, 1.3], g);
  for (const x of [-1, 0.6])
    for (const z of [-0.55, 0.55]) mesh(boxG, M.dark, [x, 2.1, z], 0, [0.1, 1.6, 0.1], g);
  mesh(boxG, M.stripeOn, [-0.2, 2.95, 0], 0, [1.9, 0.12, 1.4], g);
  for (const x of [-1.1, 0.7])
    for (const z of [-0.7, 0.7])
      mesh(cylG, M.dark, [x, 0.42, z], 0, [0.42, 0.3, 0.42], g).rotation.x = Math.PI / 2;
  for (const z of [-0.4, 0.4]) {
    mesh(boxG, M.steel, [1.2, 1.7, z], 0, [0.16, 3.2, 0.14], g);
    mesh(boxG, M.steel, [2, 0.6, z], 0, [1.6, 0.1, 0.16], g);
  }
  lift.box = mesh(boxG, M.rust, [2.1, 1.35, 0], 0, [1.4, 1.4, 1.5], g);
  g.position.z = 18.4;
  hall.add(g);
}
const liftStep = dt => {
  if (lift.wait > 0) {
    if ((lift.wait -= dt) <= 0) {
      lift.box.visible = Math.random() < 0.7;
      if (lift.way > 0) shop.far('beep');
    }
  } else {
    lift.x += lift.way * dt * 4.5;
    if (Math.abs(lift.x) > 37) {
      lift.x = Math.sign(lift.x) * 37;
      lift.way = -Math.sign(lift.x);
      lift.wait = between(6, 16);
    }
  }
  lift.g.position.x = lift.x;
  // it always faces the same way, so it backs out, beeping
  lift.g.rotation.y = Math.PI;
};

/* ---------- moving house: the lights go down, and come up somewhere else ---------- */
let place = -1,
  clutter = -1,
  dim = 1,
  leaving = false;
const LAMP = M.lamp.uniforms.uCol.value.clone();
const other = (n, not) => {
  const i = (Math.random() * (not < 0 ? n : n - 1)) | 0;
  return not >= 0 && i >= not ? i + 1 : i;
};
const settleIn = n => {
  if (place >= 0) PLACES[place].g.visible = false;
  if (clutter >= 0) CLUTTER[clutter].g.visible = false;
  place = n;
  clutter = other(CLUTTER.length, clutter);
  const P = PLACES[place];
  // built the first time you see it
  P.g ??= group(P.build);
  P.g.userData.place = place;
  CLUTTER[clutter].g ??= group(CLUTTER[clutter]);
  P.g.visible = CLUTTER[clutter].g.visible = true;
  // sometimes the other way round
  P.g.scale.x = Math.random() < 0.5 ? 1 : -1;
  CLUTTER[clutter].g.scale.x = Math.random() < 0.5 ? 1 : -1;
  U.uLamp.value.set(P.lamp);
  U.uHaze.value.set(P.haze);
  numbers.forEach((q, i) => (q.visible = i === place));
  // no catwalk without a roof to hang it from: those two walk the floor
  for (const w of crew)
    if (w.high) {
      w.zone = P.open ? FLOOR : AISLE;
      w.x = between(w.zone[1], w.zone[2]);
      w.z = between(w.zone[3], w.zone[4]);
      w.goal = null;
    }
};
const moveHouse = () => (leaving = true);
const houseStep = dt => {
  if (place < 0) settleIn(0);
  if (leaving) {
    dim -= dt * 2.2;
    if (dim <= 0 || !dt) {
      leaving = false;
      dim = dt ? 0 : 1;
      settleIn(other(PLACES.length, place));
    }
  } else dim = Math.min(1, dim + dt * 1.6);
  const k = dim * dim * (3 - 2 * dim);
  U.uDim.value = k;
  M.lamp.uniforms.uCol.value.copy(LAMP).multiplyScalar(0.08 + 0.92 * k);
};

/* ---------- all of it, once a frame ---------- */
let noise = 6,
  arc = 0;
const workshop = (dt, t, { yaw, height, moving }) => {
  // someone who asks for less movement gets a workshop on its break
  if (mdev) dt = 0;
  houseStep(dt);
  tall = height;
  busy = moving;
  table.rotation.y = yaw;
  const awake = moving || !crane.still;
  for (const b of beacons) {
    b.g.rotation.y = t * 5;
    b.w.visible = awake;
  }
  // one lamp has a loose wire
  lamps[1].visible = Math.sin(t * 0.7) < 0.9 || Math.random() < 0.6;
  for (const l of loose) l.g.rotation.z = Math.sin(t * 0.8 + l.a) * 0.03;
  if (dt || !robots.set) {
    robots.set = true;
    craneStep(dt, t);
    liftStep(dt);
    sparkStep(dt);
    for (const r of robots) robotStep(r, dt);
    // the arc lights the hold around it. It swells and fades, and never strobes
    const w = robots.find(r => r.weld > 0);
    if (w) U.uArc.value.set(w.at.x, w.at.y, w.at.z, 0);
    arc += ((w ? 0.75 + 0.25 * Math.sin(t * 9) : 0) - arc) * (1 - Math.exp(-dt * 7));
    U.uArc.value.w = arc;
    for (const w of crew) crewStep(w, dt, t);
  }
  if ((noise -= dt) < 0) {
    noise = between(5, 25);
    shop.far(pick(['door', 'groan', 'air', 'pa', 'door', 'groan', 'air', 'clank', 'pa']));
  }
};

// beyond the hull: nothing
const sky = mesh(new T.SphereGeometry(230, 16, 12), glow(C('#0c0d10')), [0, 0, 0], 0, null, hall);
sky.material.side = T.BackSide;

export { hall, moveHouse, workshop };
