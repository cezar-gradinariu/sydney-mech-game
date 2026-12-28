// Gondwana: trunks as wide as houses, a roof of leaves far above every mech, vines, fallen giants, and a biolab of
// concrete and stone that is big enough to fight in. The numbers are GROVE in balance.js, the land is in maps.js, and
// the ferns and young trees in the shade are planted in trees.js. Tanks, spores, bats and rain come from jungle.js.
import * as T from 'three';
import { V, lerp, rnd } from './core.js';
import { GROVE } from './balance.js';
import { MAP, fb } from './maps.js';
import { H, sd, terrain } from './geography.js';
import { C, TINT, ink, scene } from './ink.js';
import { solid, solids } from './geometry.js';
import { byBridge } from './works.js';
import { GLOW, VINE, buildBats, buildTank, rods, vine, vines } from './jungle.js';
import { box, boxes3, floors, lamps, over, panes, pipes, plot, raise, steel } from './yards.js';

const on = MAP.id === 'gondwana',
  { sin, cos, hypot, PI } = Math,
  [HX, HZ] = GROVE.hall;
if (on) plot(HX, HZ, 300, 270);
const CONCRETE = ['#c0baa0', '#b0ac92', '#c8c2a8', '#a2a28a'].map(C),
  STONE = ['#7c7a6c', '#6c6d62', '#8a8674', '#5f6258'].map(C),
  MOSS = ['#5d7c3e', '#4a6a38', '#74904a'].map(C),
  BARK = ['#6e5d4a', '#7f6e56', '#5c5346'].map(C),
  RUSTY = C('#8a5236'),
  DARK = C('#26302e'),
  GLASS = C('#4a6660'),
  LIT = C('#ffcf7a'),
  any = l => l[(rnd() * l.length) | 0];

/* ---------- drawing a great many of one thing ---------- */
// in square blocks, so the ones behind you cost nothing. Each is x, y, z, size three ways, turn, colour and tips
const strew = (geo, mat, list, small = false) => {
  const blocks = new Map(),
    o = new T.Object3D();
  o.rotation.order = 'YXZ';
  for (const e of list) {
    const k = `${Math.floor(e[0] / 320)},${Math.floor(e[2] / 320)}`;
    blocks.has(k) ? blocks.get(k).push(e) : blocks.set(k, [e]);
  }
  for (const l of blocks.values()) {
    const I = new T.InstancedMesh(geo, mat, l.length);
    l.forEach(([x, y, z, w, h, d, ry = 0, c, rx = 0, rz = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      o.scale.set(w, h, d);
      o.updateMatrix();
      I.setMatrixAt(i, o.matrix);
      if (c) I.setColorAt(i, c);
    });
    I.small = small;
    scene.add(I);
  }
};

/* ---------- the great trunks ---------- */
// one metre thick to each side and one tall. It has five fins at the foot, and some are wrapped in a strangler fig
const FINS = 5,
  AROUND = FINS * 4,
  RISE = [0, 0.02, 0.05, 0.09, 0.15, 0.26, 0.5, 0.8, 1];
const trunkG = fig => {
  const p = [],
    ix = [],
    ring = (at, r, u) => {
      for (let i = 0; i < at.n; i++) {
        const a = (i / at.n) * 2 * PI;
        p.push(...at.put(a, r, u));
      }
    };
  RISE.forEach((u, j) => {
    ring(
      {
        n: AROUND,
        put: (a, _, u) => {
          const fin = Math.max(0, cos((a * FINS) / 1)) ** 3,
            q = lerp(1, 0.66, u) + (u > 0.95 ? 0.16 : 0) + fin * 1.25 * Math.exp(-u * 17);
          return [cos(a) * q, u, sin(a) * q];
        },
      },
      1,
      u,
    );
    if (!j) return;
    for (let i = 0; i < AROUND; i++) {
      const a = (j - 1) * AROUND + i,
        b = (j - 1) * AROUND + ((i + 1) % AROUND);
      ix.push(a, a + AROUND, b, b, a + AROUND, b + AROUND);
    }
  });
  if (fig)
    // roots that ran down it and never let go
    for (let k = 0; k < 7; k++) {
      const a0 = (k / 7) * 2 * PI + (k % 2) * 0.3,
        way = k % 2 ? 1 : -1,
        first = p.length / 3,
        steps = 11;
      for (let j = 0; j <= steps; j++) {
        const u = j / steps,
          a = a0 + way * u * (1.5 + (k % 3) * 0.5) + sin(u * 9 + k) * 0.16,
          q = lerp(1.04, 0.7, u) + 1.1 * Math.exp(-u * 26),
          w = lerp(0.2, 0.09, u);
        // three corners each: two on the bark and one standing out
        for (const [da, out] of [
          [-w, 0],
          [0, w * 1.3],
          [w, 0],
        ])
          p.push(cos(a + da) * (q + out), u, sin(a + da) * (q + out));
        if (!j) continue;
        const b = first + (j - 1) * 3;
        for (const [m, n] of [
          [0, 1],
          [1, 2],
        ])
          ix.push(b + m, b + m + 3, b + n, b + n, b + m + 3, b + n + 3);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};
const lump = () => {
  const g = new T.IcosahedronGeometry(1, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
      k = 1 + 0.2 * sin(x * 5 + y * 3) * cos(z * 6 + y);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
};
// each: x, y and z of its foot, how thick and tall it is, which way it is turned, and whether a fig has hold of it
const trunks = [],
  tops = [],
  boughs = [],
  logs = [];
const grow = (x, z, r, h, y = H(x, z) - 0.6) => {
  const t = { x, y, z, r, h, a: rnd() * 6.283, fig: rnd() < 0.34 };
  trunks.push(t);
  solid(x, z, r * 2.1, r * 2.1, t.a, y - 3, y + h);
  // the roof: a great flat crown, and more leaves on the ends of its boughs
  const leaf = TINT.leaves.map(C),
    c = leaf[(rnd() * 3) | 0],
    top = y + h,
    wide = 16 + r * 2;
  tops.push([x, top + 5, z, wide, 7.5, wide, rnd() * 6, c]);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = t.a + ((i + rnd() * 0.5) / n) * 6.283,
      out = wide * (0.85 + rnd() * 0.4),
      Y = top - 3 + rnd() * 13,
      s = wide * (0.55 + rnd() * 0.3);
    tops.push([
      x + cos(a) * out,
      Y,
      z + sin(a) * out,
      s,
      s * 0.36,
      s,
      rnd() * 6,
      rnd() < 0.7 ? c : any(leaf),
    ]);
    boughs.push([
      V(x, top - 9 - rnd() * 6, z),
      V(x + cos(a) * out * 0.86, Y - 1, z + sin(a) * out * 0.86),
      r * 0.2,
    ]);
  }
  // ferns that live on it, far above the ground
  for (let i = 0; i < 2; i++) {
    const a = rnd() * 6.283,
      u = 0.28 + rnd() * 0.5,
      s = 1.6 + rnd() * 1.8;
    tops.push([
      x + cos(a) * r * lerp(1, 0.66, u),
      y + h * u,
      z + sin(a) * r * lerp(1, 0.66, u),
      s * 1.3,
      s * 0.7,
      s * 1.3,
      a,
      leaf[2],
    ]);
  }
  return t;
};
const plantTrunks = () => {
  const { gap, r, h } = GROVE.trunks,
    reach = MAP.edge + 170,
    far = (x, z, [a, b]) => hypot(x - a, z - b);
  for (let i = -reach; i < reach; i += gap)
    for (let j = -reach; j < reach; j += gap) {
      // near enough to a grid to be even, and never in rows
      const x = -50 + i + rnd() * gap * 0.8,
        z = 100 + j + rnd() * gap * 0.8,
        k = rnd(),
        thick = lerp(...r, k ** 1.7);
      if (
        hypot(x + 50, z - 100) > reach ||
        sd(x, z) < 6 + thick ||
        fb(x * 0.0075 + 70, z * 0.0075 + 9) < 0.36 ||
        (Math.abs(x - HX) < 158 && Math.abs(z - HZ) < 140) ||
        far(x, z, MAP.start) < 46 ||
        far(x, z, MAP.fort) < 158 ||
        far(x, z, MAP.huts) < 105 ||
        MAP.fuel.some(q => far(x, z, q) < 34) ||
        byBridge(x, z, 26)
      )
        continue;
      grow(x, z, thick, lerp(...h, rnd()) + thick * 2);
    }
};
// some have fallen. They are cover, and too thick to step over
const dropLogs = () => {
  for (let i = 0; i < 1500 && logs.length < GROVE.logs; i++) {
    const a = rnd() * 6.283,
      q = Math.sqrt(rnd()) * MAP.edge * 0.9,
      x = -50 + cos(a) * q,
      z = 100 + sin(a) * q,
      ry = rnd() * PI,
      l = 34 + rnd() * 26,
      r = 2.8 + rnd() * 1.5,
      at = u => [x + sin(ry) * u * l, z + cos(ry) * u * l],
      ys = [-0.5, -0.25, 0, 0.25, 0.5].map(u => H(...at(u)));
    if (
      [-0.5, 0, 0.5].some(u => sd(...at(u)) < 8) ||
      Math.max(...ys) - Math.min(...ys) > 3 ||
      hypot(x - MAP.start[0], z - MAP.start[1]) < 80 ||
      hypot(x - MAP.fort[0], z - MAP.fort[1]) < 190 ||
      hypot(x - MAP.huts[0], z - MAP.huts[1]) < 150 ||
      hypot(x - HX, z - HZ) < 230 ||
      byBridge(x, z, 40) ||
      solids.some(s => hypot(s.x - x, s.z - z) < l / 2 + hypot(s.w, s.d) + 1)
    )
      continue;
    const y = ys[2] + r * 0.7;
    logs.push([V(at(-0.5)[0], ys[0] + r * 0.7, at(-0.5)[1]), V(at(0.5)[0], ys[4] + r * 0.7, at(0.5)[1]), r]);
    solid(x, z, r * 1.8, l, ry, y - r - 3, y + r * 0.95);
    // moss, and what has begun to grow on it
    for (let k = 0; k < 5; k++) {
      const [X, Z] = at(rnd() - 0.5),
        s = 1.5 + rnd() * 1.6;
      tops.push([X, y + r * 0.9, Z, s * 1.4, s * 0.6, s * 1.4, rnd() * 6, any(TINT.leaves.map(C))]);
    }
  }
};
const hang = () => {
  const [down, across] = GROVE.lianas;
  // from the boughs, some of them all the way to the ground
  for (let i = 0; i < down; i++) {
    const t = any(trunks),
      a = rnd() * 6.283,
      q = t.r + 4 + rnd() * 15,
      x = t.x + cos(a) * q,
      z = t.z + sin(a) * q;
    if (Math.abs(x - HX) < 125 && Math.abs(z - HZ) < 100) continue;
    const y = Math.max(0, terrain(x, z));
    vine(
      V(x, t.y + t.h - 1, z),
      V(x + rnd() * 8 - 4, y + (rnd() < 0.4 ? 0 : 12 + rnd() * 20), z + rnd() * 8 - 4),
      5,
      0.2,
    );
  }
  // and slung from one trunk to the next, well over your head
  for (let i = 0, n = 0; i < across * 12 && n < across; i++) {
    const t = any(trunks),
      o = trunks[(rnd() * trunks.length) | 0],
      near = hypot(t.x - o.x, t.z - o.z) < 70 ? o : trunks[trunks.indexOf(t) + 1];
    if (!near || near === t || hypot(t.x - near.x, t.z - near.z) > 70) continue;
    const a = V(t.x, t.y + t.h * (0.5 + rnd() * 0.3), t.z),
      b = V(near.x, near.y + near.h * (0.5 + rnd() * 0.3), near.z),
      sag = 5 + rnd() * 9,
      w = 0.25 + rnd() * 0.35;
    let p = a;
    for (let k = 1; k <= 7; k++) {
      const u = k / 7,
        q = a.clone().lerp(b, u);
      q.y -= sag * 4 * u * (1 - u);
      vines.push([p, q, w]);
      p = q;
    }
    n++;
  }
};
const lilies = () => {
  const l = [];
  for (let i = 0; i < 20000 && l.length < GROVE.lilies; i++) {
    const [x0, z0, a, b] = any(GROVE.pools),
      x = x0 + (rnd() * 2 - 1) * a * 1.1,
      z = z0 + (rnd() * 2 - 1) * b * 1.1;
    if (sd(x, z) > -2 || fb(x * 0.04, z * 0.04) < 0.5) continue;
    const r = 0.8 + rnd() * 1.8;
    l.push([x, 0.14, z, r, 1, r, 0, any(MOSS)]);
  }
  strew(
    new T.CylinderGeometry(1, 1, 0.12, 9),
    ink({ c: C('#ffffff'), id: 0.4, lo: 0.4, hi: 0.9, ink: 0.3 }),
    l,
    true,
  );
};

/* ---------- the biolab ---------- */
// from its middle: u to the east, v to the south, and h up from its floor. Walls are concrete on a course of stone.
// The hall in the west has two floors, and the court in the east lost its roof long ago
const TALL = 48,
  THICK = 7,
  // the upper floor
  UP = 21,
  slabs = [],
  stones = [],
  caps = [],
  // what glows in the cells
  glows = [],
  // for the map: x, z, width, depth and a colour
  plan = [];
let Y = 0;
const slab = (u, v, w, d, h0, h1, c = any(CONCRETE)) => {
  slabs.push([HX + u, Y + (h0 + h1) / 2, HZ + v, w, h1 - h0, d, 0, c]);
  if (h0 > 1) over(HX + u, HZ + v, w, d, 0, Y + h0, Y + h1);
  else solid(HX + u, HZ + v, w, d, 0, Y - 3, Y + h1);
};
const moss = (u, v, w, d, h) => caps.push([HX + u, Y + h + 0.3, HZ + v, w + 1.2, 0.9, d + 1.2, 0, any(MOSS)]);
// a piece of wall from one point to another along x or z, with its stones, its ribs and its slits of glass
const rampart = (u0, v0, u1, v1, tall = TALL, ribs = 1) => {
  const long = u1 > u0,
    l = long ? u1 - u0 : v1 - v0,
    u = (u0 + u1) / 2,
    v = (v0 + v1) / 2;
  slab(u, v, long ? l : THICK, long ? THICK : l, 0, tall);
  plan.push([HX + u, HZ + v, long ? l : THICK, long ? THICK : l, '#7f7d74']);
  moss(u, v, long ? l : THICK, long ? THICK : l, tall);
  const put = (list, at, h, w, t, d, c) =>
    list.push([
      HX + (long ? u0 + at : u0),
      Y + h,
      HZ + (long ? v0 : v0 + at),
      long ? w : d,
      t,
      long ? d : w,
      0,
      c,
    ]);
  for (let row = 0; row < 3; row++) {
    const n = Math.max(1, Math.round(l / 9));
    for (let i = 0; i < n; i++)
      put(
        stones,
        ((i + 0.5) * l) / n,
        1.8 + row * 3.6,
        l / n - 0.35,
        3.3,
        THICK + 1.4 + rnd() * 1.5,
        any(STONE),
      );
  }
  if (!ribs) return;
  const n = Math.max(1, Math.round(l / 17));
  for (let i = 0; i <= n; i++)
    put(slabs, lerp(1.6, l - 1.6, i / n), tall / 2, 3, tall + 2, THICK + 4, any(CONCRETE));
  for (let i = 0; i < n; i++)
    for (const h of [27, 38])
      if (tall > h + 5)
        put(
          rnd() < 0.14 ? lamps : panes,
          ((i + 0.5) * l) / n,
          h,
          l / n - 7,
          2.6,
          THICK + 0.5,
          rnd() < 0.5 ? GLASS : DARK,
        );
};
const tower = (u, v, tall, broken) => {
  const w = 29;
  slab(u, v, w, w, 0, tall);
  plan.push([HX + u, HZ + v, w, w, '#6f6d66']);
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 3; i++)
      for (const [a, b, long] of [
        [(i - 1) * 10, w / 2, 1],
        [(i - 1) * 10, -w / 2, 1],
        [w / 2, (i - 1) * 10, 0],
        [-w / 2, (i - 1) * 10, 0],
      ])
        stones.push([
          HX + u + a,
          Y + 1.8 + row * 3.6,
          HZ + v + b,
          long ? 9.6 : 1.6 + rnd(),
          3.3,
          long ? 1.6 + rnd() : 9.6,
          0,
          any(STONE),
        ]);
  for (let h = 25; h < tall - 8; h += 11)
    slabs.push([HX + u, Y + h, HZ + v, w + 1.6, 1.4, w + 1.6, 0, any(CONCRETE)]);
  for (let h = 30; h < tall - 6; h += 11)
    for (const s of [-1, 1]) {
      panes.push([HX + u + s * 6, Y + h, HZ + v, 3, 5, w + 0.6, 0, DARK]);
      panes.push([HX + u, Y + h, HZ + v + s * 6, w + 0.6, 5, 3, 0, DARK]);
    }
  if (!broken) {
    slabs.push([HX + u, Y + tall + 1.5, HZ + v, w + 5, 3, w + 5, 0, any(CONCRETE)]);
    moss(u, v, w + 4, w + 4, tall + 3);
    return;
  }
  // its top came off, and lies beside it
  for (let i = 0; i < 9; i++)
    slabs.push([
      HX + u + (rnd() - 0.5) * 24,
      Y + tall + rnd() * 5,
      HZ + v + (rnd() - 0.5) * 24,
      5 + rnd() * 7,
      4 + rnd() * 9,
      5 + rnd() * 7,
      rnd() * 0.4,
      any(CONCRETE),
    ]);
};
// broken concrete, low enough to walk over, with its iron sticking out
const rubble = (u, v, r, n = 16) => {
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283,
      q = Math.sqrt(rnd()) * r,
      x = HX + u + cos(a) * q,
      z = HZ + v + sin(a) * q,
      s = 1.4 + rnd() * 3.4;
    slabs.push([
      x,
      Y + 0.6,
      z,
      s * 1.6,
      1 + rnd() * 1.4,
      s,
      rnd() * 3,
      any(CONCRETE),
      rnd() * 0.5 - 0.25,
      rnd() * 0.5 - 0.25,
    ]);
    if (rnd() < 0.4)
      steel.push([V(x, Y + 0.5, z), V(x + rnd() * 3 - 1.5, Y + 3 + rnd() * 3, z + rnd() * 3 - 1.5), 0.22]);
  }
};
const buildHall = () => {
  Y = H(HX, HZ);
  floors.push([HX, Y + 0.12, HZ, 252, 0.4, 200]);
  floors.push([HX, Y + 0.1, HZ + 128, 104, 0.4, 62]);
  // the south front, with its great door
  rampart(-114, 95, -26, 95);
  rampart(26, 95, 68, 95);
  rampart(100, 95, 114, 95, 26, 0);
  slab(0, 95, 52, THICK + 2, 31, TALL + 7);
  moss(0, 95, 52, THICK + 2, TALL + 7);
  // the porch: a slab as thick as a mech is wide, on two leaning piers
  slab(0, 118, 92, 40, 35, 41);
  moss(0, 118, 92, 40, 41);
  for (const s of [-1, 1]) {
    slab(s * 36, 126, 9, 15, 0, 35);
    plan.push([HX + s * 36, HZ + 126, 9, 15, '#6f6d66']);
    for (let row = 0; row < 3; row++)
      stones.push([HX + s * 36, Y + 1.8 + row * 3.6, HZ + 126, 11 + rnd(), 3.3, 17 + rnd(), 0, any(STONE)]);
    lamps.push([HX + s * 36, Y + 19, HZ + 133.8, 3, 1.2, 0.5, 0, LIT]);
  }
  // the back has a door into the court, the west one into the hall, and the east wall fell down
  rampart(-114, -95, 58, -95);
  rampart(98, -95, 114, -95);
  slab(78, -95, 42, THICK, 28, TALL);
  moss(78, -95, 42, THICK, TALL);
  rampart(-120, -90, -120, -18);
  rampart(-120, 24, -120, 90);
  slab(-120, 3, THICK, 44, 30, TALL);
  moss(-120, 3, THICK, 44, TALL);
  rampart(120, -90, 120, -44, 34);
  rampart(120, 4, 120, 90, 40);
  slab(120, -47, THICK, 8, 0, 21);
  slab(120, 8, THICK, 9, 0, 27);
  rubble(116, -20, 26, 34);
  rubble(84, 96, 18, 18);
  tower(-129, -104, 64);
  tower(129, -104, 58);
  tower(-129, 104, 74);
  tower(129, 104, 37, true);
  rubble(108, 128, 24, 22);
  // between hall and court: piers as thick as mechs, and a beam over them
  for (const v of [-76, -42, -9, 25, 59]) {
    slab(40, v, 9, 11, 0, 31);
    plan.push([HX + 40, HZ + v, 9, 11, '#7f7d74']);
  }
  slab(40, 0, 10, 183, 31, TALL);
  moss(40, 0, 10, 183, TALL);
  // columns down both sides of the nave, wider where they meet the roof
  for (const u of [-90, -20, 16])
    for (const v of [-32, 32]) {
      slab(u, v, 8, 8, 0, TALL);
      slabs.push([HX + u, Y + TALL - 4, HZ + v, 15, 5, 15, 0, any(CONCRETE)]);
      stones.push([HX + u, Y + 2, HZ + v, 10, 4, 10, 0, any(STONE)]);
      plan.push([HX + u, HZ + v, 8, 8, '#7f7d74']);
    }
  // the upper floor along the north wall, and wide stairs up to it. Each step is one that a mech can take
  const steps = UP / 3;
  slab(-13, -76, 98, 31, 0, UP);
  plan.push([HX - 13, HZ - 76, 98, 31, '#b3b0a4']);
  for (let i = 0; i < steps - 1; i++) {
    const w = 52 / (steps - 1);
    slab(-114 + (i + 0.5) * w, -76, w, 31, 0, 3 * (i + 1));
    plan.push([HX - 114 + (i + 0.5) * w, HZ - 76, w - 1.5, 31, '#c6c3b6']);
  }
  // across the nave to a smaller one in the south
  slab(-53, -3, 15, 116, UP - 3, UP);
  slab(-72, 73, 78, 36, 0, UP);
  plan.push([HX - 72, HZ + 73, 78, 36, '#b3b0a4'], [HX - 53, HZ - 3, 15, 116, '#c6c3b6']);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++)
      slabs.push([HX - 53 + s * 7, Y + UP + 0.9, HZ - 56 + i * 9.6, 0.9, 1.8, 6, 0, any(CONCRETE)]);
    for (const v of [-20, 20])
      steel.push([V(HX - 53 + s * 5, Y, HZ + v), V(HX - 53 + s * 5, Y + UP - 3, HZ + v), 1.6]);
  }
  // under both floors: cells with thick glass, and in some of them a light still burns
  for (let i = 0; i < 7; i++) {
    const c = i % 3 === 1;
    (c ? glows : panes).push([
      HX - 56 + i * 14,
      Y + 8,
      HZ - 60.4,
      10,
      11,
      0.6,
      0,
      c ? GLOW[i % 3] : i % 2 ? GLASS : DARK,
    ]);
    slabs.push([HX - 49 + i * 14, Y + 9, HZ - 60, 2.4, 18, 2.4, 0, any(CONCRETE)]);
  }
  for (let i = 0; i < 5; i++) {
    const c = i === 3;
    (c ? glows : panes).push([
      HX - 104 + i * 15,
      Y + 8,
      HZ + 54.8,
      10,
      11,
      0.6,
      0,
      c ? GLOW[1] : i % 2 ? GLASS : DARK,
    ]);
  }
  // the roof of the hall, in slabs, with holes where trees came through or it fell in
  const du = 160 / 7,
    dv = 180 / 7;
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) {
      const u = -120 + (i + 0.5) * du,
        v = -90 + (j + 0.5) * dv,
        grown = GROVE.inside.some(([a, b]) => Math.abs(a - u) < 15 && Math.abs(b - v) < 17);
      if (grown || rnd() < 0.13) continue;
      slab(u, v, du - 0.4, dv - 0.4, TALL, TALL + 3);
      if (rnd() < 0.7) moss(u, v, du - 3, dv - 3, TALL + 3);
    }
  for (let i = 0; i <= 7; i++)
    slabs.push([HX - 120 + i * du, Y + TALL - 1.6, HZ, 2.6, 3.4, 184, 0, any(CONCRETE)]);
  rubble(-34, 2, 22, 26);
  rubble(72, 20, 34, 30);
  // tanks, on a pipe that runs the length of the nave
  GROVE.tanks.forEach(([u, v], i) => {
    buildTank([HX + u, HZ + v], i);
    pipes.push([V(HX + u, Y + 1.6, HZ + v), V(HX + u, Y + 1.6, HZ + Math.sign(v || 1) * 56), 1, RUSTY]);
  });
  for (const [u, v, r] of GROVE.inside) grow(HX + u, HZ + v, r, 60 + rnd() * 10, Y - 0.6);
  // vines over every edge, inside and out
  const drape = (u, v, h, n = 4) => {
    const a = rnd() * 6.283;
    vine(V(HX + u, Y + h, HZ + v), V(HX + u + cos(a) * 3, Y + rnd() * h * 0.6, HZ + v + sin(a) * 3), n, 0.2);
  };
  for (let i = 0; i < 130; i++) {
    const s = rnd() < 0.5 ? -1 : 1,
      far = THICK / 2 + 2.6;
    if (rnd() < 0.6) drape(-112 + rnd() * 170, s * 95 + (rnd() < 0.6 ? s : -s) * far, TALL);
    else drape(s * 120 + s * far, -85 + rnd() * 60, s < 0 ? TALL : 34);
  }
  for (let i = 0; i < 46; i++) drape(-112 + rnd() * 146, rnd() * 170 - 85, TALL, 5);
  for (const [u, v, h] of [
    [-129, -104, 64],
    [129, -104, 58],
    [-129, 104, 74],
  ])
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 6.283,
        q = 17 / Math.max(Math.abs(cos(a)), Math.abs(sin(a)));
      drape(u + cos(a) * q, v + sin(a) * q, h + 3, 6);
    }
};

// the doors, and which way is out of each
const DOORS = [
    [0, 95, 0, 1],
    [78, -95, 0, -1],
    [-120, 3, -1, 0],
    [120, -20, 1, 0],
  ],
  within = (u, v) => Math.abs(u) < 117 && Math.abs(v) < 92;
// pilots who can't see anybody know where the doors and the stairs are. Where to walk first, on the way to x, z.
// `high`: how high up the one they are after is
const byDoor = (m, x, z, high) => {
  if (!on) return [x, z];
  const [u, v] = [m.p.x - HX, m.p.z - HZ],
    [a, b] = [x - HX, z - HZ],
    inside = within(u, v),
    go = (p, q) => [HX + p, HZ + q];
  if (inside !== within(a, b)) {
    const [p, q, ox, oz] = DOORS.reduce((l, r) =>
      hypot(l[0] - u, l[1] - v) + hypot(l[0] - a, l[1] - b) <=
      hypot(r[0] - u, r[1] - v) + hypot(r[0] - a, r[1] - b)
        ? l
        : r,
    );
    if (hypot(p - u, q - v) > 60) return go(p + ox * 20, q + oz * 20);
    // through the middle of it, and well past
    const past =
      ((u - p) * ox + (v - q) * oz) * (inside ? -1 : 1) < 14 && Math.abs((u - p) * oz + (v - q) * ox) < 12;
    return past ? go(p + (inside ? 30 : -30) * ox, q + (inside ? 30 : -30) * oz) : go(p, q);
  }
  // up the stairs, if that is where the other one is
  if (inside && high > Y + UP - 4 && m.p.y < Y + UP - 4) {
    if (v < -60 && u < -56) return go(-40, -76);
    return u > -100 || v > -40 ? go(-108, -48) : go(-108, -78);
  }
  return [x, z];
};

const buildGrove = () => {
  buildHall();
  plantTrunks();
  dropLogs();
  hang();
  lilies();
  buildBats();
  raise();
  const white = C('#ffffff');
  boxes3(ink({ mode: 1, c: white, id: 0.7, lo: 0.3, hi: 0.84, ink: 0.4 }), slabs);
  boxes3(ink({ c: white, id: 0.8, lo: 0.3, hi: 0.82, ink: 0.45 }), stones);
  boxes3(ink({ c: white, id: 0.4, lo: 0.4, hi: 0.9, ink: 0.35 }), caps);
  boxes3(ink({ c: white, id: 0.3, lo: 0.75, hi: 1, ink: 0.12, glow: 1, hot: 0.5 }), glows);
  const bark = ink({ c: white, id: 0.85, lo: 0.3, hi: 0.85, ink: 0.42, two: 1 }),
    row = t => [t.x, t.y, t.z, t.r, t.h, t.r, -t.a, BARK[((t.r * 97) % 3) | 0]];
  strew(trunkG(false), bark, trunks.filter(t => !t.fig).map(row));
  strew(trunkG(true), bark, trunks.filter(t => t.fig).map(row));
  strew(lump(), ink({ c: white, id: 0.35, lo: 0.42, hi: 0.95, ink: 0.38, leafy: 1 }), tops);
  rods(boughs, BARK[2]);
  rods(logs, BARK[1]);
  rods(vines, VINE);
};
const groveMap = () =>
  !on
    ? []
    : [
        ...trunks.map(t => [t.x, t.z, t.r * 2, t.r * 2, '#6b5a48']),
        ...plan,
        ...GROVE.tanks.map(([u, v]) => [HX + u, HZ + v, 13, 13, '#6f86d8']),
      ];

export { buildGrove, byDoor, groveMap, logs, trunks };
