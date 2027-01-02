// Where a mech meets the ground: the prints its feet leave, the dark under them when nothing throws a shadow, and its
// reflection in puddles. The puddles themselves are in ink.js.
import * as T from 'three';
import { V, clamp, lerp } from './core.js';
import { emit, spray } from './effects.js';
import { PRINT, PUDDLE } from './balance.js';
import { MAP } from './maps.js';
import { overSea, stony, terrain } from './geography.js';
import { C, R, TINT, U, cam, ink, rt, scene } from './ink.js';
import { bed } from './litter.js';
import { S, game, mechs } from './state.js';

// flat pieces with corners, side by side: middle x and z, and half as wide and long as each is
const flat = l => {
  const p = [];
  for (const [x, z, a, b, n = 6] of l)
    for (let i = 0; i < n; i++) {
      const at = k => {
        const t = ((k + 0.5) / n) * Math.PI * 2;
        return [x + Math.sin(t) * a, 0, z + Math.cos(t) * b];
      };
      p.push(x, 0, z, ...at(i), ...at(i + 1));
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      p.map((_, i) => +(i % 3 === 1)),
      3,
    ),
  );
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  return g;
};
// a pad and three toes, with the toes to the front
const printG = flat([
    [0, 0.3, 0.6, 0.55],
    [-0.52, -0.6, 0.19, 0.5],
    [0, -0.8, 0.2, 0.55],
    [0.52, -0.6, 0.19, 0.5],
  ]),
  prints = bed(PRINT.most, printG, ink({ vc: 1, id: 0.3, lo: 0.7, hi: 0.8, ink: 0.3, trod: 1 })),
  EARTH = C(TINT.ground).lerp(C('#4a3a3c'), 0.62),
  SNOW = C('#9fb0c8'),
  darks = new T.InstancedMesh(
    flat([
      [0, 0, 1, 1.15, 7],
      [0.5, 0.55, 0.55, 0.5, 5],
      [-0.6, -0.45, 0.5, 0.55, 5],
    ]),
    ink({ c: C('#1d2233'), id: 0.3, lo: 0.9, hi: 0.95, ink: 0.2, trod: 1 }),
    PRINT.darks,
  );
darks.frustumCulled = false;
darks.small = true;
darks.count = 0;
scene.add(darks);

const o = new T.Object3D(),
  up = V(0, 1, 0),
  UP = V(0, 1, 0),
  turn = new T.Quaternion(),
  at = V(0, 0, 0);
// flat on the ground there, or on whatever else it stands on
const lie = (m, x, z, over, size) => {
  const y = terrain(x, z),
    on = Math.abs(y - m.p.y) < PRINT.off;
  if (on) up.set(terrain(x - 1, z) - terrain(x + 1, z), 2, terrain(x, z - 1) - terrain(x, z + 1)).normalize();
  else up.copy(UP);
  o.position.set(x, on ? y : m.p.y, z).addScaledVector(up, over);
  o.quaternion.setFromUnitVectors(UP, up).multiply(turn.setFromAxisAngle(UP, m.yaw));
  o.scale.setScalar(size);
  o.updateMatrix();
  return on;
};
/* ---------- feet in puddles ---------- */
// the noise that says where water stands, as ink.js has it
const fr = v => v - Math.floor(v),
  h2 = (x, y) => {
    x = fr(x * 0.1031);
    y = fr(y * 0.103);
    const d = x * (y + 33.33) + y * (x + 33.33);
    return fr((x + y + 2 * d) * (x + d));
  },
  sn = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      f = x - i,
      g = y - j,
      s = t => t * t * t * (t * (t * 6 - 15) + 10),
      way = (a, b) => {
        const t = 6.2832 * h2(i + a + 17, j + b + 17);
        return Math.cos(t) * (f - a) + Math.sin(t) * (g - b);
      };
    return clamp(
      0.5 + 0.95 * lerp(lerp(way(0, 0), way(1, 0), s(f)), lerp(way(0, 1), way(1, 1), s(f)), s(g)),
      0,
      1,
    );
  },
  sfb = (x, y) => {
    let v = 0;
    for (const [by, k, on] of [
      [0.6, 1, 0],
      [0.27, 2.1, 7],
      [0.13, 2.05, 3],
    ]) {
      [x, y] = [(0.8 * x - 0.6 * y) * k + on, (0.6 * x + 0.8 * y) * k + on];
      v += sn(x, y) * by;
    }
    return v;
  };
// whether water stands there
const pooled = (x, z) =>
  U.uWet.value > 0.05 &&
  terrain(x, z) > 0 &&
  Math.hypot(terrain(x - 1, z) - terrain(x + 1, z), terrain(x, z - 1) - terrain(x, z + 1)) < 0.35 &&
  sfb(x * 0.045 + 3, z * 0.045 + 3) > U.uEdge.value;
let next = 0;
// a foot comes down in a puddle: the water jumps, leaves the print bare for a moment and runs back in
const slosh = (m, l) => {
  let any = false;
  if (Math.abs(terrain(m.p.x, m.p.z) - m.p.y) > PRINT.off) return any;
  for (const { x, z } of feet(l)) {
    if (!pooled(x, z)) continue;
    any = true;
    const r = PUDDLE.hole * m.K.sc * (l.six ? 0.5 : 1),
      y = terrain(x, z);
    U.uStep.value[next++ % PUDDLE.steps].set(x, z, game.time, r);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.random() * 0.4,
        v = 4 + Math.random() * 4,
        q = emit(
          spray,
          x + Math.cos(a) * r * 0.7,
          y + 0.2,
          z + Math.sin(a) * r * 0.7,
          0.6,
          6 + Math.random() * 9 * m.K.sc,
          0.42 * m.K.sc,
          0.9,
          0.2,
          20,
        );
      q.vx += Math.cos(a) * v;
      q.vz += Math.sin(a) * v;
    }
  }
  return any;
};
// where the feet of one side are: one, or three
const feet = l =>
  l.six ? l.six.map(q => q.sh.localToWorld(at.set(0, ...q.b)).clone()) : [l.an.getWorldPosition(at).clone()];
// a foot has come down
const print = (m, l) => {
  for (const { x, z } of feet(l)) {
    // it takes soft ground, and not the paving of the city
    if (overSea(m.p) < PRINT.dry || (MAP.city && stony(x, z))) continue;
    if (!lie(m, x, z, 0.16, PRINT.size * m.K.sc * (l.six ? 0.5 : 1))) continue;
    prints.lay(o.matrix, o.position.y > U.uSnow.value ? SNOW : EARTH);
  }
};
// dark under every foot, the smaller the higher it is lifted. Only while nothing throws a shadow
const underfoot = () => {
  let n = 0;
  if (!game.shaded && S.mode !== 'bay')
    for (const m of mechs) {
      if (!m.alive || m.air || m.pose || m.K.fixed || overSea(m.p) < -0.6) continue;
      if (m === game.me && S.cock && S.mode === 'play') continue;
      for (const l of m.legs)
        for (const { x, y, z } of feet(l)) {
          if (n >= PRINT.darks) break;
          const high = Math.max(0, y - m.p.y - (l.six ? 0.2 : 1.6) * m.K.sc);
          lie(m, x, z, 0.24, PRINT.dark * m.K.sc * (l.six ? 0.45 : 1) * Math.max(0.35, 1 - high * 0.3));
          darks.setMatrixAt(n++, o.matrix);
        }
    }
  darks.count = n;
  darks.instanceMatrix.needsUpdate = true;
};

/* ---------- reflections ---------- */
// the mechs nearby, drawn upside down below the ground they stand on, as one flat shape. A puddle shows what is there
const pool = new T.WebGLRenderTarget(2, 2, { depthBuffer: false }),
  eye = new T.Camera(),
  flip = new T.Matrix4(),
  pond = new T.Scene(),
  black = new T.Color(0),
  was = new T.Color();
pond.overrideMaterial = new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide, depthTest: false });
pond.matrixWorldAutoUpdate = eye.matrixWorldAutoUpdate = false;
U.uPond.value = pool.texture;
const reflect = () => {
  const wet = U.uWet.value > 0.05 && !U.uView.value && S.mode !== 'bay',
    near = wet
      ? mechs
          .filter(m => m.alive && overSea(m.p) > -0.6)
          .map(m => [m, m.p.distanceTo(cam.position)])
          .filter(([, d]) => d < PUDDLE.far)
          .sort((a, b) => a[1] - b[1])
          .slice(0, PUDDLE.most)
      : [];
  U.uPondR.value.set(rt.width, rt.height, +!!near.length);
  if (!near.length) return;
  const w = rt.width >> 1,
    h = rt.height >> 1;
  if (pool.width !== w || pool.height !== h) pool.setSize(w, h);
  const { autoClear } = R,
    alpha = R.getClearAlpha();
  R.getClearColor(was);
  R.setRenderTarget(pool);
  R.setClearColor(black, 1);
  R.clear();
  R.autoClear = false;
  eye.projectionMatrix.copy(cam.projectionMatrix);
  eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  eye.matrixWorld.copy(cam.matrixWorld);
  for (const [m] of near) {
    // drawn where it is in the scene, without being taken out of it
    pond.children = [m.root];
    flip.makeScale(1, -1, 1).setPosition(0, 2 * (m.g ?? m.p.y), 0);
    eye.matrixWorldInverse.copy(cam.matrixWorldInverse).multiply(flip);
    R.render(pond, eye);
  }
  pond.children = [];
  R.autoClear = autoClear;
  R.setClearColor(was, alpha);
  R.setRenderTarget(null);
};

export { darks, pooled, print, prints, reflect, slosh, underfoot };
