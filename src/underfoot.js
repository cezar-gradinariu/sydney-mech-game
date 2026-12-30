// Where a mech meets the ground: the prints its feet leave, the dark under them when nothing throws a shadow, and its
// reflection in puddles. The puddles themselves are in ink.js.
import * as T from 'three';
import { V } from './core.js';
import { PRINT, PUDDLE } from './balance.js';
import { MAP } from './maps.js';
import { stony, terrain } from './geography.js';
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
// where the feet of one side are: one, or three
const feet = l =>
  l.six ? l.six.map(q => q.sh.localToWorld(at.set(0, ...q.b)).clone()) : [l.an.getWorldPosition(at).clone()];
// a foot has come down
const print = (m, l) => {
  for (const { x, z } of feet(l)) {
    // it takes soft ground, and not the paving of the city
    if (m.p.y < PRINT.dry || (MAP.city && stony(x, z))) continue;
    if (!lie(m, x, z, 0.16, PRINT.size * m.K.sc * (l.six ? 0.5 : 1))) continue;
    prints.lay(o.matrix, o.position.y > U.uSnow.value ? SNOW : EARTH);
  }
};
// dark under every foot, the smaller the higher it is lifted. Only while nothing throws a shadow
const underfoot = () => {
  let n = 0;
  if (!game.shaded && S.mode !== 'bay')
    for (const m of mechs) {
      if (!m.alive || m.air || m.pose || m.K.fixed || m.p.y < -0.6) continue;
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
          .filter(m => m.alive && m.p.y > -0.6)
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

export { darks, print, prints, reflect, underfoot };
