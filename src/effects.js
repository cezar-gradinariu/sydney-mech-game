// Smoke, sparks, splashes and ink blots.
import * as T from 'three';
import { R1 } from './core.js';
import { game } from './state.js';
import { sd } from './geography.js';
import { C, FLAME, OCHRE, PINK, SUN, ink, scene } from './ink.js';
import { boxG } from './geometry.js';

/* ---------- ink, smoke, sparks ---------- */
const O = new T.Object3D();
O.rotation.order = 'YXZ';
const pool = (n, g, m) => {
  const I = new T.InstancedMesh(g, m, n);
  I.frustumCulled = false;
  I.k = 0;
  I.p = Array.from({ length: n }, () => ({ l: 0 }));
  scene.add(I);
  return I;
};
const puffG = new T.IcosahedronGeometry(1, 1);
{
  const p = puffG.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = 1 + 0.16 * Math.sin(x * 6 + z * 4) * Math.cos(y * 5);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  puffG.computeVertexNormals();
}
const smoke = pool(260, puffG, ink({ c: C('#8c8c8c'), id: 0.2, lo: 0.04, hi: 0.5, ink: 0.1, hot: 0.12 })),
  // what missiles leave behind them
  trail = pool(1200, puffG, ink({ c: SUN, lo: 0.55, hi: 1, ink: 0.12, soft: 1, wisp: 1, hot: 0.2 })),
  blots = pool(
    170,
    new T.IcosahedronGeometry(1, 0),
    ink({ c: C('#1a1a1a'), id: 0.9, lo: 0.8, hi: 1, ink: 0.4, flat: 1 }),
  ),
  soot = pool(150, puffG, ink({ c: C('#3b3b3b'), id: 0.3, lo: 0.35, hi: 0.8, ink: 0.3 })),
  oil = pool(90, new T.IcosahedronGeometry(1, 0), ink({ c: C('#141414'), lo: 0.9, hi: 1, ink: 0.4 })),
  spray = pool(240, puffG, ink({ c: C('#a9bccb'), id: 0.15, lo: 0.05, hi: 0.5, ink: 0.06 })),
  fire = pool(90, puffG, ink({ c: FLAME, lo: 0.65, hi: 0.95, ink: 0.05, soft: 1, hot: 1 })),
  // burning trees have flames of their own, so they never use up the ones for guns
  blaze = pool(220, puffG, ink({ c: FLAME, lo: 0.6, hi: 0.95, ink: 0.1, soft: 1, hot: 1 })),
  wood = pool(
    110,
    new T.BoxGeometry(0.35, 2.6, 0.3),
    ink({ c: OCHRE, id: 0.7, lo: 0.5, hi: 0.9, ink: 0.35 }),
  );
// returns the particle, for the few places that steer one
const emit = (I, x, y, z, v, up, s, l, gr = 0, g = 0) =>
  Object.assign(I.p[I.k++ % I.p.length], {
    x,
    y,
    z,
    vx: R1() * v,
    vy: R1() * v * 0.5 + up,
    vz: R1() * v,
    s: s * (0.6 + Math.random() * 0.8),
    l: l * (0.7 + Math.random() * 0.6),
    L: l,
    gr,
    g,
    r: Math.random() * 6,
  });
const run = (I, dt) => {
  I.p.forEach((q, i) => {
    if (q.l > 0) {
      q.l -= dt;
      q.vy -= q.g * dt;
      const f = Math.exp(-dt * (q.g ? 0.2 : 1.6));
      q.vx *= f;
      q.vz *= f;
      if (!q.g) q.vy *= f;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      q.s += q.gr * dt;
    }
    O.position.set(q.x || 0, q.l > 0 ? q.y : -99, q.z || 0);
    O.rotation.set(q.r || 0, (q.r || 0) + (q.g ? q.l * 3 : 0), 0);
    O.scale.setScalar(q.l > 0 ? q.s * Math.min(1, (q.l / q.L) * 2.5) : 0);
    O.updateMatrix();
    I.setMatrixAt(i, O.matrix);
  });
  I.instanceMatrix.needsUpdate = true;
};
const boom = (p, k) => {
  game.physics?.kick(p, 9 * k, 9 * k);
  for (let i = 0; i < 5 * k; i++)
    emit(fire, p.x + R1() * k, p.y + R1() * k, p.z + R1() * k, 9 * k, 3, 0.9 * k, 0.4, 3);
  for (let i = 0; i < 7 * k; i++) emit(blots, p.x, p.y, p.z, 15 + k * 5, 10 + k * 3, 0.32 * k, 1.4, 0, 30);
  for (let i = 0; i < 3 * k; i++)
    emit(smoke, p.x + R1() * k, p.y, p.z + R1() * k, 4 * k, 4, 1.1 * k, 1.9, 1.4);
  if (inWater(p)) geyser(p.x, p.z, k);
};
const inWater = p => p.y < 4 && sd(p.x, p.z) < 0;
// an explosion in the water: a tall column, and a ring of spray running outwards
const geyser = (x, z, k) => {
  for (let i = 0; i < 11 * k; i++) {
    const u = i / (11 * k);
    emit(
      spray,
      x + R1() * 1.6 * k,
      0.5,
      z + R1() * 1.6 * k,
      2.6 * k,
      (19 + 26 * u) * Math.sqrt(k),
      1.1 * k,
      1.9,
      0.5,
      21,
    );
  }
  const n = Math.round(12 * Math.min(k, 2));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      q = emit(spray, x + Math.cos(a) * 2, 0.6, z + Math.sin(a) * 2, 0, 5, 0.7 * k, 1, 0.8, 14);
    q.vx = Math.cos(a) * 19 * Math.sqrt(k);
    q.vz = Math.sin(a) * 19 * Math.sqrt(k);
  }
};
const chip = p => {
  for (let i = 0; i < 4; i++) emit(blots, p.x, p.y, p.z, 9, 6, 0.22, 0.8, 0, 28);
  emit(smoke, p.x, p.y, p.z, 2, 2, 0.8, 0.9, 1.5);
  emit(fire, p.x, p.y, p.z, 3, 1, 0.7, 0.2, 2);
};
const splash = (x, z, k) => {
  for (let i = 0; i < 4 * k; i++)
    emit(smoke, x + R1() * k * 1.5, 0.4, z + R1() * k * 1.5, 4 * k, 6 + 3 * k, 0.34 * k, 0.8, 0.4, 20);
};
const pinkS = ink({ c: C('#d9487a'), lo: 0.9, hi: 1, ink: 0, soft: 1, hot: 1 }),
  shotI = new T.InstancedMesh(boxG, ink({ c: C('#1a1a1a'), lo: 0.9, hi: 1, ink: 0.3, soft: 1, hot: 1 }), 90),
  beamI = new T.InstancedMesh(boxG, pinkS, 16),
  flareI = new T.InstancedMesh(puffG, ink({ c: FLAME, lo: 0.8, hi: 1, ink: 0, soft: 1, hot: 1 }), 64),
  mslI = new T.InstancedMesh(
    new T.ConeGeometry(0.45, 2.6, 6).rotateX(-Math.PI / 2),
    ink({ c: PINK, id: 0.55, lo: 0.6, hi: 0.95, ink: 0.12, hot: 1 }),
    90,
  );
for (const I of [shotI, beamI, flareI, mslI]) {
  I.frustumCulled = false;
  scene.add(I);
}

export {
  trail,
  O,
  beamI,
  blaze,
  blots,
  boom,
  chip,
  emit,
  fire,
  flareI,
  geyser,
  inWater,
  mslI,
  oil,
  run,
  shotI,
  smoke,
  soot,
  splash,
  spray,
  wood,
};
