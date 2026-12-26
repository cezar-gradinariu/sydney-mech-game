// What explosions leave in the ground: a bowl with a rim, burnt earth round it, and smoke for a while.
import * as T from 'three';
import { R1, V, clamp } from './core.js';
import { BLAST } from './balance.js';
import { sd } from './geography.js';
import { C, ink, scene } from './ink.js';
import { deckAt, terrain } from './collision.js';
import { O, earth, emit, fire, soot } from './effects.js';

const craters = [];
// a ring of thrown-up earth: the floor is burnt and the rim is bare. Its skirt runs into the ground
const bowlG = (() => {
  const round = 22,
    // distance from the middle, height, and how much of the earth's colour is left
    line = [
      [0, 0.03, 0.12],
      [0.35, 0.035, 0.17],
      [0.62, 0.07, 0.36],
      [0.84, 0.2, 0.85],
      [1, 0.23, 1.08],
      [1.22, 0.1, 0.92],
      [1.6, -0.12, 0.8],
    ],
    p = [],
    c = [],
    ix = [];
  line.forEach(([r, h, k], j) => {
    for (let i = 0; i < round; i++) {
      const a = (i / round) * 6.283,
        // lumpy, and more so towards the rim
        w = 1 + (Math.sin(a * 5 + j) * 0.5 + Math.sin(a * 9 + j * 2.3) * 0.5) * 0.1 * r;
      p.push(Math.cos(a) * r * w, h * (0.8 + 0.35 * Math.sin(a * 7 + j) * r), Math.sin(a) * r * w);
      c.push(k, k, k);
      if (j) {
        const q = (j - 1) * round,
          n = (i + 1) % round;
        ix.push(q + i, q + n, q + round + i, q + n, q + round + n, q + round + i);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
})();
const layer = (g, m) => {
  const I = new T.InstancedMesh(g, m, BLAST.craters);
  I.frustumCulled = false;
  I.count = 0;
  scene.add(I);
  return I;
};
const bowlI = layer(bowlG, ink({ c: C('#ffffff'), vc: 1, id: 0.35, lo: 0.75, hi: 1, ink: 0.4 })),
  burntI = layer(
    new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
    ink({ c: C('#2b221d'), lo: 0.8, hi: 0.95, ink: 0.3, soft: 1, scorch: 1 }),
  );
let stale = false;
const up = V(0, 1, 0),
  n = V(0, 0, 0);
// r 0 is only a burn, `burnt` metres across. A hit in an old crater makes that one bigger
const dig = (x, z, r, burnt = r * 2.5) => {
  if (sd(x, z) < 3 || deckAt(x, z) != null) return;
  const old = r && craters.find(c => c.r && Math.hypot(c.x - x, c.z - z) < Math.max(c.r, r) * 0.8);
  stale = true;
  if (old) {
    old.r = Math.min(BLAST.widest, Math.hypot(old.r, r * 0.6));
    old.burnt = Math.max(old.burnt, old.r * 2.5);
    old.t = 0;
    return;
  }
  if (craters.length >= BLAST.craters) craters.shift();
  const e = 1.5 + r;
  n.set(terrain(x - e, z) - terrain(x + e, z), 2 * e, terrain(x, z - e) - terrain(x, z + e)).normalize();
  const c = { x, y: terrain(x, z), z, r, burnt, a: Math.random() * 6.283, n: n.clone(), t: 0 };
  c.c = r
    ? earth(x, z)
        .clone()
        .multiplyScalar(1 + R1() * 0.12)
    : null;
  craters.push(c);
};
const lay = (I, i, c, r, lift, tall) => {
  O.position.set(c.x, c.y, c.z).addScaledVector(c.n, lift);
  O.quaternion.setFromUnitVectors(up, c.n).multiply(turn.setFromAxisAngle(up, c.a));
  O.scale.set(r, tall, r);
  O.updateMatrix();
  I.setMatrixAt(i, O.matrix);
};
const turn = new T.Quaternion();
const craterStep = dt => {
  for (const c of craters) {
    if ((c.t += dt) > BLAST.smoulder || !c.r) continue;
    const k = 1 - c.t / BLAST.smoulder,
      s = clamp(c.r * 0.3, 0.3, 1.3);
    if (Math.random() < dt * 3.2 * k)
      emit(soot, c.x + R1() * c.r * 0.4, c.y + 0.6, c.z + R1() * c.r * 0.4, 0.7, 4, s * 0.6, 2.8, 0.7);
    if (k > 0.55 && Math.random() < dt * 7 * k)
      emit(fire, c.x + R1() * c.r * 0.5, c.y + 0.3, c.z + R1() * c.r * 0.5, 0.4, 2, s * 0.5, 0.45, -0.3);
  }
  if (!stale) return;
  stale = false;
  let b = 0;
  craters.forEach((c, i) => {
    lay(burntI, i, c, c.burnt, 0.22, 1);
    if (!c.r) return;
    lay(bowlI, b, c, c.r, 0.1, c.r);
    bowlI.setColorAt(b++, c.c);
  });
  burntI.count = craters.length;
  bowlI.count = b;
  burntI.instanceMatrix.needsUpdate = bowlI.instanceMatrix.needsUpdate = true;
  if (bowlI.instanceColor) bowlI.instanceColor.needsUpdate = true;
};
const fillIn = () => {
  craters.length = 0;
  stale = true;
};

export { craterStep, craters, dig, fillIn };
