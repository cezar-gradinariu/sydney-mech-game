// Trees: where they stand, and how they splinter, fall and burn.
import * as T from 'three';
import { R1, V, rnd, dice } from './core.js';
import { MAP, darling, fb, inBed } from './maps.js';
import { G, H, mud, park, sd, stony } from './geography.js';
import { ROAD, SUBURB, TREES, WET } from './balance.js';
import { C, OCHRE, TINT, VIOLET, ink, scene } from './ink.js';
import { solids } from './geometry.js';
import { benches, models, nearB } from './city.js';
import { awayFrom } from './homes.js';
import './wild.js';
import { paved } from './yards.js';
import { byBridge } from './works.js';
import { toRoad } from './roads.js';
import { blaze, emit, smoke, soot, wood } from './effects.js';
import { mechs } from './state.js';
import { snd } from './sound.js';

// each tree: x, y, z, h (height of the trunk, 0 for a bush), r (trunk radius), parts, and how it is doing
const trees = [],
  // every ball of leaves, as x, y, z, size on each side, and turn
  leaves = [];
const CELL = 20,
  grid = new Map(),
  key = (x, z) => (Math.floor(x / CELL) + 900) * 4096 + Math.floor(z / CELL) + 900;
const near = (x, z) => grid.get(key(x, z)) || [];
const O = new T.Object3D();
const matrix = e => {
  O.position.set(e[0], e[1], e[2]);
  // turned, and tilted if it is a frond
  O.rotation.set(0, e[6] || 0, e[7] || 0);
  O.scale.set(e[3], e[4], e[5]);
  O.updateMatrix();
  return O.matrix;
};

/* ---------- planting ---------- */
const plant = (x, z, h, r, balls, col, a = 0) => {
  const y = H(x, z),
    t = {
      x,
      y,
      z,
      h,
      r,
      parts: balls.map(b => [x + b[0], y + b[1], z + b[2], b[3], b[4], b[5], b[6], b[7]]),
      col,
      a,
    };
  trees.push(t);
  leaves.push(...t.parts);
  const k = key(x, z);
  grid.has(k) ? grid.get(k).push(t) : grid.set(k, [t]);
};
const LEAF = TINT.leaves.map(C);
// low and round, resting on the ground
const bush = (x, z, col, s = 5 + rnd() * 6) => {
  const b = [];
  for (let k = 0; k < 2; k++) {
    const q = s * (k ? 0.7 : 1);
    b.push([
      k ? (rnd() * 8 - 4) * Math.min(1, s / 5) : 0,
      q * 0.75,
      k ? (rnd() * 8 - 4) * Math.min(1, s / 5) : 0,
      q,
      q * (0.8 + rnd() * 0.5),
      q,
      rnd() * 6,
    ]);
  }
  plant(x, z, 0, 0, b, col);
};
// where the leaves sit on a tree: how far out along its branches, which way, how high up and how big.
// The first is the crown, and the next four sit on the ends of the branches
const CROWN = [
  [0.12, 1, 1, 0.8],
  [0.95, 0.3, 0.8, 0.62],
  [0.85, 1.9, 0.88, 0.66],
  [1, 3.4, 0.76, 0.6],
  [0.8, 5, 0.9, 0.64],
  [0.5, 2.7, 1.04, 0.5],
  [0.55, 5.9, 0.7, 0.46],
];
// `s` is the reach of the branches, `flat` how squashed the leaves are
const crown = (x, z, h, r, s, n, flat, col) => {
  const a = rnd() * 6.283,
    b = CROWN.slice(0, n).map(([out, way, up, q]) => {
      const w = way + a + rnd() * 0.3,
        k = q * s * (0.88 + rnd() * 0.3);
      return [
        Math.cos(w) * out * s,
        h * (up + rnd() * 0.05),
        -Math.sin(w) * out * s,
        k,
        k * flat,
        k,
        rnd() * 6,
      ];
    });
  plant(x, z, h, r, b, col, a);
};
// tall, with leaves held high
// on broken ground there is hardly a leaf left
const gum = (x, z, h, col) =>
  MAP.id === 'front'
    ? crown(x, z, h, 0.3 + h * 0.035, h * 0.2, 1 + ((h * 7) & 1), 0.6, col)
    : crown(x, z, h, 0.28 + h * 0.035, h * 0.24 + 1, h > 12 ? 7 : 5, 0.7, col);
// broad and low, for parks and streets
const fig = (x, z, col, s) => crown(x, z, s * 1.25, 0.3 + s * 0.09, s * 0.82, 5, 0.85, col);
// a bare trunk that leans, and fronds in a ring at the top of it
const LEAN = 5;
const palm = (x, z, h, col) => {
  const a = rnd() * 6.283,
    r = 0.2 + h * 0.016,
    [X, Z] = [Math.cos(a) * r * LEAN, -Math.sin(a) * r * LEAN],
    b = [[X, h, Z, 0.8, 0.8, 0.8, 0]];
  // each frond arches: up and out from the trunk, and then down
  for (let i = 0; i < 7; i++) {
    const w = (i / 7) * 6.283 + rnd() * 0.4,
      l = 1.5 + h * 0.08 + rnd() * 0.4,
      at = (out, up, k, tilt) => [
        X + Math.cos(w) * l * out,
        h + up * l,
        Z - Math.sin(w) * l * out,
        l * k,
        0.3,
        0.7,
        w,
        tilt,
      ];
    b.push(at(0.62, 0.26, 0.72, 0.42), at(1.7, 0.2, 0.66, -0.5), at(2.4, -0.5, 0.52, -1.05));
  }
  plant(x, z, h, r, b, col, a);
  trees.at(-1).palm = true;
};
const stem = () => {
  const g = new T.CylinderGeometry(0.62, 1, 1, 7, 6, true).translate(0, 0.5, 0),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + p.getY(i) ** 2 * LEAN);
  g.computeVertexNormals();
  return g;
};
// a trunk and four branches, one unit tall and wide, so they reach the leaves at any size
const limbs = () => {
  const one = new T.CylinderGeometry(0.5, 1, 1, 6, 1, true).translate(0, 0.5, 0),
    all = [one];
  // branches reach about six times the width of the trunk
  for (const [out, way, up] of CROWN.slice(1, 5)) {
    const g = new T.CylinderGeometry(0.16, 0.42, 1, 4, 1, true).translate(0, 0.5, 0),
      p = g.attributes.position,
      from = up - 0.34;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i),
        o = t * out * 5.2;
      p.setXYZ(
        i,
        p.getX(i) + Math.cos(way) * o,
        from + t * 0.34 + p.getZ(i) * 0.02,
        p.getZ(i) - Math.sin(way) * o,
      );
    }
    g.computeVertexNormals();
    all.push(g);
  }
  // joined into one, so a tree's wood is a single instance
  const flat = all.map(g => g.toNonIndexed()),
    out = new T.BufferGeometry();
  for (const [n, size] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
  ])
    out.setAttribute(
      n,
      new T.Float32BufferAttribute(
        flat.flatMap(g => [...g.attributes[n].array]),
        size,
      ),
    );
  return out;
};
if (MAP.city) {
  const Q = SUBURB.trees,
    by = 60,
    walls = new Map(),
    yards = new Map(),
    // in every square it can matter to
    file = (l, x, z, q, r) => {
      for (let i = Math.floor((x - r) / by); i <= Math.floor((x + r) / by); i++)
        for (let j = Math.floor((z - r) / by); j <= Math.floor((z + r) / by); j++) {
          const k = `${i},${j}`;
          l.has(k) ? l.get(k).push(q) : l.set(k, [q]);
        }
    };
  for (const s of solids) if (!s.deck) file(walls, s.x, s.z, s, Math.hypot(s.w, s.d) + 14);
  for (const q of models) file(yards, q.x, q.z, q, 40);
  // metres to the nearest wall
  const wallAt = (x, z) =>
    Math.min(
      40,
      ...(walls.get(`${Math.floor(x / by)},${Math.floor(z / by)}`) ?? []).map(s => {
        const dx = x - s.x,
          dz = z - s.z;
        return Math.hypot(
          Math.max(0, Math.abs(dx * s.c - dz * s.s) - s.w),
          Math.max(0, Math.abs(dx * s.s + dz * s.c) - s.d),
        );
      }),
    );
  const add = (x, z, pk) => {
    if (toRoad(x, z) < ROAD.wide.sydney + 3 || benches.some(b => Math.hypot(b[0] - x, b[2] - z) < 5)) return;
    const s = Math.min(5 + rnd() * 6, sd(x, z) - 6, wallAt(x, z) / 0.8);
    if (s < 3) return;
    // pink blossom, some of it jacaranda, among the green
    fig(x, z, rnd() < pk ? (rnd() < 0.4 ? VIOLET : C('#eb86a6')) : LEAF[(rnd() * 3) | 0], s);
  };
  for (let i = 0; i < 30000 && trees.length < 2300; i++) {
    const x = -2300 + rnd() * 4900,
      z = -2400 + rnd() * 4300,
      g = park(x, z);
    if (sd(x, z) < 14 || (Math.abs(x) < 88 && z > -140 && z < 125)) continue;
    if (g > 0.5 ? rnd() < 0.55 + (x > 50 && x < 750 && z > 0 && z < 1300 ? 0.45 : 0) : false)
      if (nearB(x, z) > 40 && !solids.some(s => Math.abs(s.x - x) < 14 && Math.abs(s.z - z) < 14))
        add(x, z, 0.2);
  }
  // gardens and streets: a tree wherever there is room between the houses, and a hedge where there is less
  const garden = (i, j, near) => {
    const x = i + rnd() * near * 0.8,
      z = j + rnd() * near * 0.8,
      cell = `${Math.floor(x / by)},${Math.floor(z / by)}`,
      stone = stony(x, z);
    if (rnd() > (stone ? Q.paved : Q.share) || sd(x, z) < 5 || park(x, z) > 0.5) return;
    if ((Math.abs(x) < 88 && z > -140 && z < 125) || nearB(x, z) < 40) return;
    if (Math.hypot(x + 100, z + 250) > 2950 || Math.hypot(x - MAP.start[0], z - MAP.start[1]) < 30) return;
    // and to the nearest garden wall, pool or steps
    const wall = wallAt(x, z),
      yard = Math.min(40, ...(yards.get(cell) ?? []).map(q => awayFrom(q.n, q.x, q.z, q.a, x, z))),
      kerb = toRoad(x, z) - ROAD.wide.sydney,
      s = Math.min(Q.size[0] + rnd() * (Q.size[1] - Q.size[0]), wall / 0.8, yard * 4, sd(x, z) - 6);
    if (s >= Q.size[0] && kerb > 1.5)
      fig(x, z, rnd() < Q.bloom ? (rnd() < 0.7 ? VIOLET : C('#eb86a6')) : LEAF[(rnd() * 3) | 0], s);
    else if (!stone && sd(x, z) > 8 && yard > 0.4 && wall > Q.hedge[0] && kerb > 2)
      bush(x, z, LEAF[(rnd() * 3) | 0], Math.min(wall, Q.hedge[0] + rnd() * (Q.hedge[1] - Q.hedge[0])));
  };
  const [w0, e0, n0, s0] = SUBURB.old.at;
  for (let i = G.x0 + 100; i < G.x0 + G.w - 100; i += Q.apart)
    for (let j = G.z0 + 100; j < G.z0 + G.h - 300; j += Q.apart) garden(i, j, Q.apart);
  // the yards of The Rocks are small and full
  for (let i = w0; i < e0; i += Q.yard) for (let j = n0; j < s0; j += Q.yard) garden(i, j, Q.yard);
  // blossom behind the ferry terminal
  for (let i = 0; i < 16; i++) {
    add(-508, 90 + i * 14, 0.6);
  }
} else {
  const forest = MAP.id === 'forest',
    jungle = MAP.id === 'jungle',
    // what grows in the shade of the great trunks, which are in gondwana.js
    under = MAP.id === 'gondwana',
    dry = ['outback', 'plain', 'pit'].includes(MAP.id),
    // red gums stand along the river, and hardly anything stands anywhere else
    gums = MAP.id === 'menindee',
    warm = MAP.id === 'reef',
    // kept low by the wind
    windy = MAP.id === 'tasman',
    small = matchMedia('(pointer:coarse)').matches ? 0.45 : 1,
    reach = MAP.edge + 260,
    far = Math.hypot;
  const clear = (x, z, r) =>
    sd(x, z) > 9 &&
    !inBed(x, z) &&
    !byBridge(x, z, r) &&
    !paved(x, z, r / 2) &&
    toRoad(x, z) > ROAD.wide[MAP.id] + r / 3 &&
    far(x - MAP.start[0], z - MAP.start[1]) > 34 &&
    far(x - MAP.fort[0], z - MAP.fort[1]) > 125 &&
    !solids.some(s => far(s.x - x, s.z - z) < r + s.w);
  // steep ground and high snow stay bare
  const slope = (x, z) => Math.hypot(H(x + 8, z) - H(x - 8, z), H(x, z + 8) - H(x, z - 8)) / 16;
  for (let i = 0, n = 0; i < 60000 && n < MAP.trees * small; i++) {
    const a = rnd() * 6.283,
      // thickest where you fight
      r = rnd() ** (jungle ? 0.78 : 0.5) * reach,
      x = -50 + Math.cos(a) * r,
      z = 100 + Math.sin(a) * r,
      // stands and clearings
      thick = fb(x * 0.006 + 60, z * 0.006 + 8),
      bank = gums && darling(x, z) < 78;
    if (
      rnd() >
      (jungle || under
        ? (thick - 0.24) * 5
        : forest
          ? (thick - 0.4) * 6
          : dry
            ? (thick - 0.45) * 5
            : gums
              ? bank || (thick - 0.56) * 2
              : (thick - 0.36) * 4.5)
    )
      continue;
    if (!clear(x, z, 8) || slope(x, z) > (dry ? 0.3 : 0.75) || mud(x, z) > 0.8) continue;
    if (MAP.snow && H(x, z) > MAP.snow + 25) continue;
    if (jungle) {
      const c = LEAF[(rnd() * 3) | 0],
        d = sd(x, z),
        still = z < WET.mangroves;
      // wide trees keep their crowns off the river
      if (d < (still ? 13 : 16)) continue;
      // mangroves by the still water, then palms, and big trees behind them
      if (still && d < 90) fig(x, z, c, 5 + rnd() * 3);
      else if (rnd() < (d < 60 ? 0.35 : 0.16)) palm(x, z, 9 + rnd() * 9, c);
      else if (rnd() < 0.42) fig(x, z, c, 8 + rnd() * 6);
      else gum(x, z, 18 + rnd() * 16, c);
    } else if (under) {
      const c = LEAF[(rnd() * 3) | 0],
        k = rnd();
      if (sd(x, z) < 13) continue;
      // tree ferns, fan palms, and young trees waiting for a gap in the roof
      if (k < 0.42) palm(x, z, 5 + rnd() * 4, c);
      else if (k < 0.66) palm(x, z, 11 + rnd() * 8, c);
      else if (k < 0.8) fig(x, z, c, 5 + rnd() * 4);
      else gum(x, z, 17 + rnd() * 14, c);
    } else if (warm) {
      // palms along the shore, and jungle behind them
      const c = LEAF[(rnd() * 3) | 0],
        d = sd(x, z);
      if (d < 13) continue;
      if (rnd() < (d < 120 ? 0.9 : 0.2)) palm(x, z, 8 + rnd() * 8, c);
      else if (d < 22) continue;
      else if (rnd() < 0.4) fig(x, z, c, 6 + rnd() * 4);
      else gum(x, z, 12 + rnd() * 11, c);
    } else
      gum(
        x,
        z,
        forest
          ? 13 + rnd() * 15
          : bank
            ? 13 + rnd() * 9
            : dry || gums
              ? 4 + rnd() * 4
              : windy
                ? 5 + rnd() * 6
                : 7 + rnd() * 9,
        LEAF[(rnd() * 3) | 0],
      );
    n++;
  }
  for (let i = 0, n = 0; i < 20000 && n < MAP.scrub * small; i++) {
    const near = jungle || under ? rnd() ** 0.5 : 1,
      x = -50 + (rnd() * 2 - 1) * reach * near,
      z = 100 + (rnd() * 2 - 1) * reach * near;
    if (!clear(x, z, 5) || slope(x, z) > 0.4 || (MAP.snow && H(x, z) > MAP.snow)) continue;
    bush(
      x,
      z,
      (dry || gums) && rnd() < 0.6 ? OCHRE : LEAF[(rnd() * 3) | 0],
      (dry || gums ? 0.9 : jungle || under ? 2 + rnd() * 2 : 1.2) + rnd() * 1.6,
    );
    n++;
  }
}
// drawn in square blocks, so the ones behind you cost nothing
const stands = [],
  PLAIN = new T.IcosahedronGeometry(1.02, 0).scale(1, 0.8, 1);
// Sydney has so many that the leaves of those far away have fewer sides, and further still no trunks
const showTrees = at => {
  for (const { x, z, A, full, wood } of stands) {
    const d = Math.hypot(x - at.x, z - at.z),
      far = d > SUBURB.trees.plain;
    A.geometry = far ? PLAIN : full;
    for (const B of wood) B.visible = d < SUBURB.trees.plain * 1.6;
  }
};
{
  const ball = new T.IcosahedronGeometry(1, 1),
    p = ball.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = 1 + 0.22 * Math.sin(x * 5 + y * 3) * Math.cos(z * 6 + y);
    p.setXYZ(i, x * k, y * k * 0.8, z * k);
  }
  ball.computeVertexNormals();
  const trunk = limbs(),
    bare = stem(),
    mLeaf = ink({ c: C('#ffffff'), id: 0.35, lo: 0.42, hi: 0.95, ink: 0.38, leafy: 1 }),
    mBark = ink({ c: C('#ffffff'), id: 0.8, lo: 0.3, hi: 0.85, ink: 0.4 }),
    BARK = [C('#8c7a66'), C('#a08a6c'), C('#6f665c')],
    blocks = new Map(),
    size = 380;
  for (const t of trees) {
    const k = `${Math.floor(t.x / size)},${Math.floor(t.z / size)}`;
    blocks.has(k) ? blocks.get(k).push(t) : blocks.set(k, [t]);
  }
  for (const l of blocks.values()) {
    const parts = l.flatMap(t => t.parts.map(e => [t, e])),
      A = new T.InstancedMesh(ball, mLeaf, parts.length);
    parts.forEach(([t, e], i) => {
      A.setMatrixAt(i, matrix(e));
      A.setColorAt(i, t.col);
      e.I = A;
      e.i = i;
    });
    scene.add(A);
    const wood = [];
    if (MAP.city)
      stands.push({
        x: (Math.floor(l[0].x / size) + 0.5) * size,
        z: (Math.floor(l[0].z / size) + 0.5) * size,
        A,
        full: ball,
        wood,
      });
    for (const [g, tall] of [
      [trunk, l.filter(t => t.h && !t.palm)],
      [bare, l.filter(t => t.palm)],
    ]) {
      if (!tall.length) continue;
      const B = new T.InstancedMesh(g, mBark, tall.length);
      tall.forEach((t, i) => {
        t.trunk = Object.assign([t.x, t.y - 0.6, t.z, t.r, t.h, t.r, t.a], { I: B, i });
        B.setMatrixAt(i, matrix(t.trunk));
        B.setColorAt(i, BARK[i % 3]);
      });
      wood.push(B);
      scene.add(B);
    }
  }
}

/* ---------- falling ---------- */
const moving = [],
  burning = [];
const put = (e, m) => {
  e.I.setMatrixAt(e.i, m);
  e.I.instanceMatrix.needsUpdate = true;
};
const tint = (e, c) => {
  e.I.setColorAt(e.i, c);
  e.I.instanceColor.needsUpdate = true;
};
const gone = new T.Matrix4().makeScale(0, 0, 0),
  tip = new T.Matrix4(),
  spin = new T.Matrix4(),
  back = new T.Matrix4(),
  ax = V(0, 0, 0),
  up = V(0, 1, 0);
const chips = (t, y, n) => {
  for (let i = 0; i < n; i++)
    emit(wood, t.x + R1() * t.r, y + R1(), t.z + R1() * t.r, 9, 6, 0.5 + t.r * 0.4, 6, 0, 24);
};
// `dx, dz` is the way it is pushed
const fell = (t, dx, dz) => {
  if (t.down) return;
  t.down = true;
  const l = grid.get(key(t.x, t.z));
  if (!t.h) {
    // bushes are trodden flat
    for (const e of t.parts) put(e, matrix([e[0], e[1] - e[4] * 0.6, e[2], e[3], e[4] * 0.14, e[5], e[6]]));
    for (let q = 0; q < 3; q++) emit(smoke, t.x, t.y + 2, t.z, 6, 4, 0.6, 1, 0, 8);
    l.splice(l.indexOf(t), 1);
    return;
  }
  const d = Math.hypot(dx, dz) || 1;
  t.ax = V(dz / d, 0, -dx / d);
  t.dir = [dx / d, dz / d];
  t.ang = 0.03;
  t.turn = 0.12;
  // it breaks a little way up, and leaves a splintered stump
  t.cut = 1.2 + dice() * 2;
  chips(t, t.y + t.cut, 9);
  snd.crack(t);
  moving.push(t);
};
const fallen = dt => {
  for (let i = moving.length - 1; i >= 0; i--) {
    const t = moving[i],
      y = t.y + t.cut,
      // where the ground is along the way it falls, so it comes to rest on a slope
      far = t.h * 0.8,
      rest = Math.PI / 2 + Math.atan2(y - 0.6 - H(t.x + t.dir[0] * far, t.z + t.dir[1] * far), far);
    t.turn += dt * 1.5 * Math.sin(Math.min(t.ang + 0.15, 1.57));
    t.ang = Math.min(rest, t.ang + t.turn * dt);
    tip
      .makeTranslation(t.x, y, t.z)
      .multiply(spin.makeRotationAxis(t.ax, t.ang))
      .multiply(back.makeTranslation(-t.x, -y, -t.z));
    for (const e of t.parts) if (!t.bare) put(e, spin.copy(matrix(e)).premultiply(tip));
    const k = [t.x, y, t.z, t.r * 0.9, t.h - t.cut, t.r * 0.9, t.a];
    put(t.trunk, spin.copy(matrix(k)).premultiply(tip));
    if (t.ang >= rest) {
      moving.splice(i, 1);
      for (let n = 0; n < 5; n++) {
        const u = t.h * (0.3 + dice() * 0.7);
        emit(smoke, t.x + t.dir[0] * u, t.y + 1, t.z + t.dir[1] * u, 6, 3, 1.3, 1.4, 2);
      }
      snd.thump(t);
    }
  }
};
// out of the ground, root and all
const lift = t => {
    t.down = t.burnt = true;
    const l = grid.get(key(t.x, t.z));
    l.splice(l.indexOf(t), 1);
    for (const e of t.parts) put(e, gone);
    if (t.trunk) put(t.trunk, gone);
  },
  pullTree = t => {
    lift(t);
    snd.crack(t);
  };
// clears the ground for a building
const clearTrees = (x, z, r) => {
  for (const t of trees) {
    if (t.down || Math.hypot(t.x - x, t.z - z) > r) continue;
    lift(t);
  }
};
// the first standing trunk along a shot
let stamp = 0;
// skip: metres ahead in which none counts. 0 for what flies in short steps, or it would slip through between two of them
const inWay = (o, d, len, skip = 2) => {
  let t = len,
    hit = null;
  stamp++;
  for (let a = 0; a <= t + 8; a += 8) {
    const x = o.x + d.x * a,
      z = o.z + d.z * a;
    for (const q of near(x, z)) {
      if (!q.h || q.down || q.st === stamp) continue;
      q.st = stamp;
      const dx = q.x - o.x,
        dz = q.z - o.z,
        l = Math.hypot(d.x, d.z) || 1e-6,
        u = (dx * d.x + dz * d.z) / l,
        off = Math.abs(dx * d.z - dz * d.x) / l,
        s = u / l;
      if (u < skip || off > q.r + 0.25 || s > t) continue;
      const y = o.y + d.y * s - q.y;
      if (y < 0 || y > q.h * 0.95) continue;
      t = s;
      hit = q;
    }
  }
  return hit && { t, tree: hit };
};
// metres of leaves between two points, counted no further than `most`
const veil = (a, b, most) => {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    len = Math.hypot(dx, dy, dz),
    flat = Math.hypot(dx, dz) || 1e-6;
  let sum = 0;
  stamp++;
  for (let n = 0; n <= Math.ceil(len / CELL); n++) {
    const u = Math.min(1, (n * CELL) / len);
    for (let c = 0; c < 9; c++)
      for (const q of near(a.x + dx * u + ((c % 3) - 1) * CELL, a.z + dz * u + (((c / 3) | 0) - 1) * CELL)) {
        if (q.down || q.bare || q.st === stamp) continue;
        q.st = stamp;
        if (Math.abs((q.x - a.x) * dz - (q.z - a.z) * dx) / flat > 16) continue;
        // the length of the line inside each ball
        for (const e of q.parts) {
          const px = (a.x - e[0]) / e[3],
            py = (a.y - e[1]) / e[4],
            pz = (a.z - e[2]) / e[5],
            vx = dx / e[3],
            vy = dy / e[4],
            vz = dz / e[5],
            A = vx * vx + vy * vy + vz * vz,
            B = px * vx + py * vy + pz * vz,
            D = B * B - A * (px * px + py * py + pz * pz - 1);
          if (D <= 0) continue;
          const r = Math.sqrt(D);
          sum += Math.max(0, Math.min(1, (r - B) / A) - Math.max(0, (-r - B) / A)) * len;
          if (sum >= most) return most;
        }
      }
  }
  return sum;
};
// `how` is laser, shell, missile or rail
const hitTree = (t, dmg, dir, how) => {
  if (!t.h || t.down) return;
  t.hp = (t.hp ?? TREES.hp * (0.6 + t.r)) - dmg;
  chips(t, t.y + 3 + dice() * 3, 2);
  if (dice() < TREES.light[how] * Math.min(1, dmg / 6)) light(t);
  if (t.hp <= 0) fell(t, dir.x, dir.z);
};
// an explosion among trees
const blast = (p, dmg, how) => {
  for (const i of [-1, 0, 1])
    for (const j of [-1, 0, 1])
      for (const t of [...near(p.x + i * CELL, p.z + j * CELL)]) {
        const d = Math.hypot(t.x - p.x, t.z - p.z);
        if (d > TREES.blast || p.y > t.y + t.h + 6) continue;
        if (t.h) hitTree(t, dmg * (1 - d / TREES.blast), { x: t.x - p.x || 0.1, z: t.z - p.z }, how);
        else if (dice() < TREES.light[how]) light(t);
      }
};

/* ---------- fire ---------- */
const CHAR = C('#2a2623');
const light = t => {
  if (t.fire != null || t.burnt || burning.length >= TREES.most) return;
  t.fire = TREES.burn * (0.7 + dice() * 0.6);
  t.full = t.fire;
  burning.push(t);
  if (burning.length === 1) snd.kindle(t);
};
// `wet` slows fire down and puts it out sooner: 0 dry, 1 pouring
const fireStep = (dt, wet) => {
  fallen(dt);
  for (let i = burning.length - 1; i >= 0; i--) {
    const t = burning[i],
      up = t.down ? 0.15 : 1,
      k = 1 - t.fire / t.full;
    t.fire -= dt * (1 + wet * 2.5);
    const top = Math.max(3, t.h) * up,
      // a fallen tree burns along its length
      u = t.down && t.dir ? dice() * t.h : 0,
      x = t.x + (t.dir ? t.dir[0] * u : 0) + R1() * 2.2,
      z = t.z + (t.dir ? t.dir[1] * u : 0) + R1() * 2.2;
    if (dice() < dt * 14 * (1 - k * 0.6))
      emit(blaze, x, t.y + top * (0.35 + dice() * 0.75), z, 1.5, 7, 1.5 + t.r, 0.7, -0.7);
    if (dice() < dt * 3.5) emit(soot, x, t.y + top + 2, z, 2, 9, 1.4, 3.2, 1.6);
    if (k > 0.35 && !t.black) {
      t.black = true;
      for (const e of t.parts) tint(e, CHAR);
      if (t.trunk) tint(t.trunk, CHAR);
    }
    for (const m of mechs)
      if (m.alive && Math.hypot(m.p.x - t.x, m.p.z - t.z) < 9)
        m.heat = Math.min(99, m.heat + TREES.heat * dt);
    if (dice() < TREES.spread * (1 - wet) * 9 * dt) {
      const l = near(t.x + R1() * TREES.near, t.z + R1() * TREES.near);
      if (l.length) light(l[(dice() * l.length) | 0]);
    }
    if (t.fire > 0) continue;
    burning.splice(i, 1);
    t.fire = null;
    t.burnt = t.bare = true;
    // the leaves are gone, and a weakened trunk may come down by itself
    for (const e of t.parts) put(e, gone);
    if (t.h && !t.down && dice() < 0.4) fell(t, R1(), R1());
  }
};
export {
  blast as blastTrees,
  burning,
  clearTrees,
  fell,
  fireStep,
  hitTree,
  inWay,
  leaves,
  light,
  near as treesNear,
  pullTree,
  showTrees,
  trees,
  veil,
};
