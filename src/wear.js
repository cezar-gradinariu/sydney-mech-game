// How a damaged mech looks: oil, then smoke, then fire, each from the part that was hit. Hot mechs steam.
import * as T from 'three';
import { R1 } from './core.js';
import { S, game } from './state.js';
import { WEAR } from './balance.js';
import { sd } from './geography.js';
import { C, ink, scene, waveH } from './ink.js';
import { O, emit, fire, oil, smoke, soot } from './effects.js';
import { bed } from './litter.js';

// stains on the ground, and slicks that ride on the water
const stains = [];
const stainG = new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2),
  stainM = ink({ c: C('#1c1c1c'), lo: 0.75, hi: 0.85, ink: 0.3, soft: 1 }),
  stainI = new T.InstancedMesh(stainG, stainM, WEAR.stains),
  // on land they stay for good, once they have spread
  dry = bed(WEAR.dry, stainG, stainM);
stainI.frustumCulled = false;
scene.add(stainI);

const drip = (m, h) => {
  const x = h.w.x + R1() * 0.8 * m.K.sc,
    z = h.w.z + R1() * 0.8 * m.K.sc;
  emit(oil, x, h.w.y - 0.5, z, 1.2, 0, 0.3 * m.K.sc, 1.1, 0, 30);
  if (Math.random() > WEAR.stain) return;
  const wet = sd(x, z) < 0 && m.p.y < 0;
  if (stains.length >= WEAR.stains) stains.shift();
  stains.push({
    x: x + R1(),
    y: m.g ?? m.p.y,
    z: z + R1(),
    wet,
    r: (0.6 + Math.random() * 0.8) * m.K.sc * (wet ? 1.7 : 1),
    a: Math.random() * 6,
    l: WEAR.life,
  });
};
const wear = (m, dt) => {
  // from the cockpit this would only be in the way
  const inside = m === game.me && S.cock && S.mode === 'play';
  const seen = new Set();
  for (const h of m.hs) {
    if (seen.has(h.sec)) continue;
    seen.add(h.sec);
    const left = m.hp[h.sec] / m.max[h.sec];
    if (left < WEAR.oil && !m.air && Math.random() < (WEAR.oil - left) * WEAR.drips * dt) drip(m, h);
    // a lost arm takes its smoke with it, so the stump smokes from the shoulder
    if (inside) continue;
    if (left < WEAR.smoke && Math.random() < (WEAR.smoke - left) * WEAR.puffs * dt)
      emit(left < WEAR.fire ? soot : smoke, h.w.x, h.w.y + 1, h.w.z, 1.6, 6, 0.55 * m.K.sc, 1.7, 1.3);
    if (left < WEAR.fire && Math.random() < WEAR.flames * dt)
      emit(fire, h.w.x + R1() * 0.7, h.w.y + 0.6, h.w.z + R1() * 0.7, 1, 4, 0.6 * m.K.sc, 0.35, -0.6);
  }
  if (!inside && (m.heat > WEAR.steam || m.off > 0) && Math.random() < WEAR.steamPuffs * dt)
    emit(
      smoke,
      m.p.x + Math.sin(m.ty) * 2.6 * m.K.sc,
      m.p.y + 10.5 * m.K.sc,
      m.p.z + Math.cos(m.ty) * 2.6 * m.K.sc,
      1.5,
      9,
      0.4 * m.K.sc,
      1,
      2.4,
    );
};
const stainStep = dt => {
  for (let i = stains.length - 1; i >= 0; i--) {
    const s = stains[i];
    s.l -= dt;
    if (!s.wet && WEAR.life - s.l > 0.6) {
      O.position.set(s.x, s.y + 0.32, s.z);
      O.rotation.set(0, s.a, 0);
      O.scale.set(s.r * 1.25, 1, s.r);
      O.updateMatrix();
      dry.lay(O.matrix);
      stains.splice(i, 1);
    } else if (s.l < 0) stains.splice(i, 1);
  }
  stains.forEach((s, i) => {
    const age = WEAR.life - s.l,
      // it spreads as it lands, and dries up at the end
      r = s.r * Math.min(1, 0.3 + age * 1.2) * Math.min(1, s.l / 4);
    O.position.set(s.x, s.wet ? waveH(s.x, s.z, game.time) + 0.3 : s.y + 0.32, s.z);
    O.rotation.set(0, s.a, 0);
    O.scale.set(r * 1.25, 1, r);
    O.updateMatrix();
    stainI.setMatrixAt(i, O.matrix);
  });
  stainI.count = stains.length;
  stainI.instanceMatrix.needsUpdate = true;
};

export { dry, stainStep, stains, wear };
