// Smoke, sparks, splashes and ink blots.
import * as T from 'three';
import { J1 as R1 } from './core.js';
import { game } from './state.js';
import { G, drowned, overSea, sd } from './geography.js';
import { C, OCHRE, PINK, SUN, TINT, U, ink, scene } from './ink.js';
import { MAP } from './maps.js';
import { BLAST, FLAME, SILT } from './balance.js';
import { stir } from './silt.js';
import { boxG } from './geometry.js';
import { terrain } from './collision.js';
import { dig } from './craters.js';
import { bed } from './litter.js';

/* ---------- ink, smoke, sparks ---------- */
const O = new T.Object3D();
O.rotation.order = 'YXZ';
// o: streak draws each one along its way, and lies is the bed it stays in once it has fallen to the ground
const pool = (n, g, m, o = {}) => {
  const I = new T.InstancedMesh(g.clone(), m, n);
  I.frustumCulled = false;
  I.k = 0;
  I.count = 0;
  I.p = Array.from({ length: n }, () => ({ l: 0 }));
  I.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  I.age = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  I.geometry.setAttribute('age', I.age);
  scene.add(I);
  return Object.assign(I, o);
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
const shardG = new T.TetrahedronGeometry(1, 0),
  smoke = pool(900, puffG, ink({ c: C('#a8a29a'), lo: 0.55, hi: 1, ink: 0.2, soft: 1, puff: 1, hot: 0.12 })),
  // what missiles leave behind them
  trail = pool(1200, puffG, ink({ c: SUN, lo: 0.55, hi: 1, ink: 0.12, soft: 1, wisp: 1, hot: 0.2 })),
  blots = pool(
    170,
    new T.IcosahedronGeometry(1, 0),
    ink({ c: C('#1a1a1a'), id: 0.9, lo: 0.8, hi: 1, ink: 0.4, flat: 1 }),
  ),
  soot = pool(700, puffG, ink({ c: C('#4a4340'), lo: 0.8, hi: 1, ink: 0.35, soft: 1, puff: 1, hot: 0.3 })),
  oil = pool(90, new T.IcosahedronGeometry(1, 0), ink({ c: C('#141414'), lo: 0.9, hi: 1, ink: 0.4 })),
  spray = pool(900, puffG, ink({ c: C('#e4f2f6'), lo: 0.3, hi: 0.9, ink: 0.1, soft: 1, puff: 1 })),
  fire = pool(1100, puffG, ink({ burn: 1, hot: 1 })),
  sparks = pool(900, boxG, ink({ burn: 1, spark: 1, hot: 1 }), { streak: 1 }),
  // burning trees have flames of their own, so they never use up the ones for guns
  blaze = pool(220, puffG, ink({ burn: 1, hot: 1 })),
  // earth, stone, scrap and splinters: thrown up, then left lying about for good
  phone = matchMedia('(pointer:coarse)').matches,
  few = n => (phone ? Math.round(n / 4) : n),
  clodM = ink({ c: C('#ffffff'), id: 0.6, lo: 0.6, hi: 1, ink: 0.45, flat: 1 }),
  clods = pool(BLAST.bits, shardG, clodM, { lies: bed(few(BLAST.litter), shardG, clodM) }),
  woodG = new T.BoxGeometry(0.35, 2.6, 0.3),
  woodM = ink({ c: OCHRE, id: 0.7, lo: 0.5, hi: 0.9, ink: 0.35 }),
  wood = pool(110, woodG, woodM, { lies: bed(few(BLAST.splinters), woodG, woodM), flat: 1 });
Object.assign(sparks.material, {
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.ZeroFactor,
  blendEquationAlpha: T.MaxEquation,
});
sparks.renderOrder = 2;
const WHITE = C('#ffffff');
// returns the particle, for the few places that steer or colour one
const emit = (I, x, y, z, v, up, s, l, gr = 0, g = 0) => {
  const life = l * (0.7 + Math.random() * 0.6);
  return Object.assign(I.p[I.k++ % I.p.length], {
    x,
    y,
    z,
    vx: R1() * v,
    vy: R1() * v * 0.5 + up,
    vz: R1() * v,
    s: s * (0.6 + Math.random() * 0.8),
    l: life,
    L: life,
    gr,
    g,
    r: Math.random() * 6,
    c: WHITE,
    lit: 0,
    still: false,
  });
};
const run = (I, dt) => {
  let n = 0;
  for (const q of I.p) {
    if (!(q.l > 0) || (q.l -= dt) <= 0) continue;
    if (!q.still) {
      q.vy -= q.g * MAP.grav * dt;
      const f = Math.exp(-dt * (q.g ? 0.2 : 1.6));
      q.vx *= f;
      q.vz *= f;
      if (!q.g) q.vy *= f;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      q.s += q.gr * dt;
      if (I.lies) {
        // burning scraps draw a line of smoke behind them
        if (q.lit > 0 && (q.lit -= dt) > 0 && Math.random() < dt * 26)
          emit(soot, q.x, q.y, q.z, 0.6, 1, q.s * 1.1, 1.1, 1);
        if (q.vy < 0 && q.y < 200) settle(q);
      }
    }
    if (q.still) {
      O.position.set(q.x, q.y, q.z);
      O.rotation.set(I.flat ? Math.PI / 2 : q.r, q.r, 0);
      O.scale.setScalar(q.s);
      O.updateMatrix();
      I.lies.lay(O.matrix, q.c);
      // where it lies is written down, and its place in the air is free again
      q.l = 0;
      continue;
    }
    const u = 1 - q.l / q.L;
    O.position.set(q.x, q.y, q.z);
    if (I.streak) {
      O.lookAt(q.x + q.vx, q.y + q.vy, q.z + q.vz);
      const v = Math.hypot(q.vx, q.vy, q.vz);
      O.scale.set(q.s * (1 - u * 0.6), q.s * (1 - u * 0.6), Math.max(q.s, v * 0.045 * (1 - u * 0.5)));
    } else {
      O.rotation.set(q.r, q.r + (q.g ? q.l * 3 : 0), 0);
      O.scale.setScalar(q.s * Math.min(1, (q.l / q.L) * (I.lies ? 14 : 2.5)));
    }
    O.updateMatrix();
    I.setMatrixAt(n, O.matrix);
    I.instanceColor.setXYZ(n, q.c.r, q.c.g, q.c.b);
    I.age.setXY(n++, u, q.r);
  }
  I.count = n;
  I.visible = n > 0;
  I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = I.age.needsUpdate = n > 0;
};
// a bit that reaches the ground bounces once or twice, then lies there. In water it sinks
const settle = q => {
  const wet = drowned(q.x, q.z),
    y = wet ? G.sea - 1 : terrain(q.x, q.z);
  if (q.y > y + q.s * 0.3) return;
  if (wet) {
    q.l = 0;
    return;
  }
  q.y = y + q.s * 0.25;
  q.vx *= 0.45;
  q.vz *= 0.45;
  if (q.vy < -7) q.vy *= -0.3;
  else q.still = true;
};

/* ---------- explosions ---------- */
const EARTH = C(TINT.dirt),
  MUD = C(TINT.mud),
  SNOW = C('#e8eef4'),
  DUST = C(TINT.ground).lerp(C('#d8c8ae'), 0.35),
  STEEL = ['#3d4147', '#6c7178', '#23262a', '#8a4b2c'].map(C),
  STONE = ['#9a8f80', '#77716a', '#b7a78e'].map(C);
// the colour of the ground at a place
const earth = (x, z) => {
  const y = terrain(x, z);
  if (MAP.snow && y > MAP.snow) return SNOW;
  return sd(x, z) < 12 ? MUD : EARTH;
};
const shade = (c, k = 0.2) => c.clone().multiplyScalar(1 + R1() * k);
// fewer pieces on a device that is struggling
const many = n => Math.max(1, Math.round(n * (game.smooth ? 1 : BLAST.rough)));
// on the ground and dry, so the earth flies
const grounded = (p, r) => !drowned(p.x, p.z) && Math.abs(p.y - terrain(p.x, p.z)) < r;
// pieces thrown from a place: how many, how fast, how big
const fling = (p, n, v, s, cols, lit = 0) => {
  for (let i = many(n); i--;) {
    const q = emit(clods, p.x, p.y + 0.5, p.z, v, v * 0.75, s * (0.5 + Math.random()), BLAST.lie, 0, 30);
    q.c = shade(cols[(Math.random() * cols.length) | 0]);
    if (Math.random() < lit) q.lit = 1.6;
  }
};
const boom = (p, k) => {
  game.physics?.kick(p, 9 * k, 9 * k);
  const { x, y, z } = p,
    low = grounded(p, 2.5 + k),
    wet = inWater(p),
    r = Math.sqrt(k);
  if (k * 1.1 > U.uBlast.value.w) U.uBlast.value.set(x, y + 3, z, Math.min(1.6, k * 1.1));
  // the flash, then a ball of small flames that cool on their way out
  emit(fire, x, y, z, 0, 0, 1.5 * k, 0.13, 26 * r);
  for (let i = many(26 * k); i--;) {
    const a = Math.random() * 6.283,
      e = low ? Math.random() * 1.2 : R1() * 1.4,
      v = (6 + Math.random() * 17) * r,
      q = emit(
        fire,
        x + R1() * k * 0.7,
        y + R1() * k * 0.7,
        z + R1() * k * 0.7,
        0,
        0,
        0.62 * r,
        0.62,
        2.2 * r,
      );
    q.vx = Math.cos(a) * Math.cos(e) * v;
    q.vz = Math.sin(a) * Math.cos(e) * v;
    q.vy = Math.sin(e) * v + 3;
  }
  for (let i = many(26 * k); i--;) emit(sparks, x, y, z, 34 * r, 15 * r, 0.1 + 0.04 * r, 0.9, 0, 32);
  // black smoke boils up after it, and hangs about
  for (let i = many((wet ? 3 : 13) * k); i--;) {
    const q = emit(
      soot,
      x + R1() * k,
      y + R1() * k * 0.6,
      z + R1() * k,
      5 * r,
      3 + Math.random() * 7 * r,
      0.8 * r,
      2.6,
      1.3 * r,
    );
    q.c = shade(WHITE, 0.35);
  }
  if (wet) return geyser(x, z, k);
  if (!low) return fling(p, 5 * k, 15 * r, 0.24 * r, STEEL, 0.25);
  // a skirt of dust along the ground, a jet of earth, and clods that rain down
  const c = earth(x, z),
    pale = c.clone().lerp(DUST, 0.6);
  for (let i = 0, n = many(13 * r); i < n; i++) {
    const a = (i / n) * 6.283 + R1() * 0.2,
      v = (13 + Math.random() * 9) * r,
      q = emit(smoke, x + Math.cos(a) * k, y + 0.5, z + Math.sin(a) * k, 0, 1.2, 0.8 * r, 1.7, 2.1 * r);
    q.vx = Math.cos(a) * v;
    q.vz = Math.sin(a) * v;
    q.c = shade(pale);
  }
  for (let i = many(16 * k); i--;) {
    const q = emit(
      smoke,
      x + R1() * k * 0.5,
      y,
      z + R1() * k * 0.5,
      5 * r,
      (11 + Math.random() * 14) * r,
      0.42 * r,
      1.3,
      1.1 * r,
      24,
    );
    q.c = shade(c);
  }
  fling(p, 15 * k, 15 * r, 0.26 * r, [c, c, pale], 0.06);
  dig(x, z, BLAST.crater * r);
};
const inWater = p => overSea(p) < 4 && drowned(p.x, p.z);
// an explosion in the water: a tall column, and a ring of spray running outwards
const geyser = (x, z, k) => {
  const r = Math.sqrt(k),
    n = many(34 * k),
    [wide, silt, foam] = SILT.blast;
  stir(x, z, wide * r, silt * Math.min(1, k), foam);
  for (let i = 0; i < n; i++) {
    // the middle goes highest, and breaks up into drops
    const u = i / n,
      w = (1.3 - u) * 1.7 * k;
    emit(
      spray,
      x + R1() * w,
      G.sea + 0.5,
      z + R1() * w,
      3.4 * r,
      (13 + 34 * u) * r,
      (0.75 - 0.4 * u) * r,
      2,
      0.7,
      23,
    );
  }
  const m = many(26 * Math.min(k, 2));
  for (let i = 0; i < m; i++) {
    const a = (i / m) * 6.283 + R1() * 0.1,
      v = (15 + Math.random() * 8) * r,
      q = emit(
        spray,
        x + Math.cos(a) * 2,
        0.6,
        z + Math.sin(a) * 2,
        0,
        4 + Math.random() * 4,
        0.42 * r,
        1,
        1,
        14,
      );
    q.vx = Math.cos(a) * v;
    q.vz = Math.sin(a) * v;
  }
};
// a shell or a beam strikes something: sparks, and a little of whatever it hit
const chip = p => {
  const low = grounded(p, 1.2),
    c = low ? earth(p.x, p.z) : null;
  for (let i = many(7); i--;) emit(sparks, p.x, p.y, p.z, 20, 8, 0.08, 0.45, 0, 30);
  for (let i = many(4); i--;) emit(fire, p.x, p.y, p.z, 5, 2, 0.38, 0.24, 1.5);
  fling(p, 4, 9, 0.15, low ? [c] : STONE.concat(STEEL));
  for (let i = many(3); i--;)
    emit(smoke, p.x, p.y, p.z, 3, 3, 0.45, 1, 1.4).c = low ? shade(c) : shade(WHITE);
};
const splash = (x, z, k) => {
  for (let i = 0; i < 4 * k; i++)
    emit(
      spray,
      x + R1() * k * 1.5,
      G.sea + 0.4,
      z + R1() * k * 1.5,
      4 * k,
      6 + 3 * k,
      0.34 * k,
      0.8,
      0.4,
      20,
    );
};
const pinkS = ink({ c: C('#ff3d6e'), lo: 0.95, hi: 1, ink: 0, soft: 1, glow: 1, hot: 1 }),
  shotI = new T.InstancedMesh(
    boxG,
    ink({ c: C('#ffb43c'), lo: 0.95, hi: 1, ink: 0, soft: 1, glow: 1, hot: 1 }),
    90,
  ),
  beamI = new T.InstancedMesh(boxG, pinkS, 16),
  flareI = new T.InstancedMesh(
    puffG,
    ink({ c: C('#ffb84a'), lo: 0.9, hi: 1, ink: 0, soft: 1, glow: 1, hot: 1 }),
    64,
  ),
  mslI = new T.InstancedMesh(
    new T.ConeGeometry(0.45, 2.6, 6).rotateX(-Math.PI / 2),
    ink({ c: PINK, id: 0.55, lo: 0.6, hi: 0.95, ink: 0.12, hot: 1 }),
    90,
  );
for (const I of [shotI, beamI, flareI, mslI]) {
  I.frustumCulled = false;
  scene.add(I);
}

// one puff of a flame, `far` metres from the nozzle
const puff = (p, d, far) => {
  const s = FLAME.size + far * FLAME.swell,
    off = () => (Math.random() - 0.5) * s * FLAME.ragged,
    q = emit(fire, p.x + off(), p.y + off(), p.z + off(), 2 + far * 0.1, 1 + far * 0.08, s, 0.16, 2);
  // white at the nozzle, and red further out, as it cools
  q.L = q.l / (1 - Math.min(0.75, far * FLAME.cools));
  // it goes on the way it came
  q.vx += d.x * 26;
  q.vy += d.y * 26;
  q.vz += d.z * 26;
};
export {
  puff,
  STEEL,
  clods,
  earth,
  fling,
  sparks,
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
