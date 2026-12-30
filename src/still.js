// Things of the enemy's that don't walk: trucks, lamps, great guns, and what those guns are there to guard. They answer to the same names as a mech, so your guns, your
// squad, the map and the panel all work on them.
import * as T from 'three';
import { V } from './core.js';
import { SEC } from './balance.js';
import { mechs } from './state.js';
import { C, ink, scene } from './ink.js';
import { mesh } from './geometry.js';
import { mats, tg } from './mechs.js';

const mCover = ink({ c: C('#a08a5c'), id: 0.5, lo: 0.3, hi: 0.85, ink: 0.35, hot: 0.2 }),
  mTyre = ink({ c: C('#262626'), id: 0.95, lo: 0.6, hi: 0.95, ink: 0.4, hot: 0.4 }),
  // these give light, and are put out one by one
  lit = () => ink({ c: C('#ffe9a8'), id: 0.2, lo: 0.95, hi: 1, ink: 0.02, glow: 1, hot: 0.8 });
const thing = (kind, name, t, hp, hs) => {
  const root = new T.Group(),
    hip = new T.Group(),
    torso = new T.Group();
  scene.add(root);
  root.add(hip);
  hip.add(torso);
  const m = {
    kind,
    still: true,
    K: { name, t, sc: 0.8, spd: 0, turn: 0, fixed: true, slots: [] },
    fit: { n: '', range: 0, role: 'fixed' },
    root,
    hip,
    torso,
    p: V(0, 0, 0),
    g: 0,
    yaw: 0,
    ty: 0,
    pitch: 0,
    v: 0,
    vy: 0,
    air: false,
    ph: 0,
    fuel: 0,
    heat: 0,
    cd: { RA: 0, LA: 0, LT: 0, RT: 0, fl: 0, ams: 0 },
    cm: 'none',
    sl: {},
    pods: {},
    wg: {},
    hp: {},
    max: {},
    legs: [],
    arms: {},
    ai: { see: false, mem: 0, foe: null },
    alive: true,
    disc: new T.Object3D(),
  };
  for (const s of SEC) m.hp[s] = m.max[s] = hp;
  m.hs = hs.map(([x, y, z, r]) => ({ sec: 'CT', n: torso, o: V(x, y, z), r, w: V(0, 0, 0) }));
  m.pose = () => {
    root.position.copy(m.p);
    root.rotation.set(m.tilt || 0, m.yaw, 0, 'YXZ');
    root.updateMatrixWorld(true);
    for (const h of m.hs) h.n.localToWorld(h.w.copy(h.o));
  };
  mechs.push(m);
  return m;
};
const wheel = new T.CylinderGeometry(1.15, 1.15, 0.9, 12).rotateZ(Math.PI / 2);
// tanker: with water on its back, in a drum
const truck = (hp, tanker) => {
  const m = thing('truck', tanker ? 'Tanker' : 'Truck', 12, hp, [
    [0, 3.4, -4.6, 2.9],
    [0, 3.8, 0.5, 3.1],
    [0, 3.8, 5, 2.9],
  ]);
  const { torso } = m;
  mesh(tg(3.8, 0.7, 14, 1, 1), mats.frame, [0, 1.7, 0], 0, null, torso);
  mesh(tg(4, 3.4, 3.4, 0.9, 0.75, 0.3), mats.foe, [0, 3.6, -5], 0, null, torso);
  mesh(tg(3.4, 1.2, 0.3, 0.95), mats.frame, [0, 4.3, -6.5], 0, null, torso);
  if (tanker) {
    mesh(
      new T.CylinderGeometry(2.2, 2.2, 9.4, 16).rotateX(Math.PI / 2),
      mSteel,
      [0, 4.6, 2.2],
      0,
      null,
      torso,
    );
    for (const z of [-1.6, 2.2, 6])
      mesh(
        new T.CylinderGeometry(2.3, 2.3, 0.4, 16).rotateX(Math.PI / 2),
        mats.frame,
        [0, 4.6, z],
        0,
        null,
        torso,
      );
  } else mesh(tg(4.4, 4.4, 9, 0.8, 0.98), mCover, [0, 4.2, 2.2], 0, null, torso);
  mesh(tg(4.5, 0.7, 9.1, 1, 1), mats.pink, [0, 2.4, 2.2], 0, null, torso);
  for (const z of [-4.8, 1.2, 4.6])
    for (const x of [-1.9, 1.9]) mesh(wheel, mTyre, [x, 1.15, z], 0, null, torso);
  return m;
};
const lamp = hp => {
  const m = thing('lamp', 'Lamp', 6, hp, [
    [0, 2.6, 0, 3.2],
    [0, 10, 0, 1.6],
    [0, 17, 0, 3.4],
  ]);
  const { torso } = m,
    bulb = lit();
  mesh(tg(6, 4, 4.4, 0.92, 0.92), mats.foe, [0, 2, 0], 0, null, torso);
  mesh(tg(6.1, 0.8, 4.5, 1, 1), mats.pink, [0, 1.2, 0], 0, null, torso);
  mesh(new T.CylinderGeometry(0.35, 0.6, 13, 8), mats.frame, [0, 10, 0], 0, null, torso);
  mesh(tg(8, 0.6, 0.6), mats.frame, [0, 16, 0], 0, null, torso);
  for (const x of [-3, -1, 1, 3]) mesh(new T.SphereGeometry(1.05, 12, 9), bulb, [x, 17, 0], 0, null, torso);
  m.bulb = bulb;
  return m;
};

const mSteel = ink({ c: C('#4a4f49'), id: 0.8, lo: 0.35, hi: 0.9, ink: 0.42, hot: 0.4 }),
  mBags = ink({ c: C('#a8966c'), id: 0.7, lo: 0.25, hi: 0.8, ink: 0.35 }),
  mConcrete = ink({ c: C('#9a9385'), id: 0.75, lo: 0.3, hi: 0.8, ink: 0.35 }),
  mBone = ink({ c: C('#efe9dc'), id: 0.4, lo: 0.1, hi: 0.5, ink: 0.3 });
const tube = (a, b, l) => new T.CylinderGeometry(b, a, l, 16).rotateX(-Math.PI / 2);
// as big as a house, with teeth. The barrel is most of it, and kicks back when it fires
const howitzer = hp => {
  const tilt = 0.86,
    at = l => [0, 10 + Math.sin(tilt) * l, 2 - Math.cos(tilt) * l],
    m = thing('howitzer', 'Howitzer', 40, hp, [
      [0, 4, 0, 7],
      [0, 9, 2, 6],
      [0, 4, 10, 4.5],
      [...at(9), 3.6],
      [...at(18), 3.2],
      [...at(27), 3],
    ]);
  m.K.sc = 1.6;
  m.wide = 7;
  const { torso, root } = m;
  mesh(new T.CylinderGeometry(9.5, 10.5, 1.8, 20), mSteel, [0, 0.9, 0], 0, null, torso);
  // trails, dug in behind it
  for (const x of [-1, 1]) {
    mesh(tg(2.4, 2.2, 21, 0.8, 0.95), mSteel, [x * 7, 1.9, 12], x * 0.32, null, torso);
    mesh(tg(5, 4.4, 1.2, 0.8, 1), mSteel, [x * 10.4, 1.6, 21.5], x * 0.32, null, torso);
    // cheeks that carry the barrel
    mesh(tg(2.4, 12, 11, 0.9, 0.45), mats.foe, [x * 4.6, 7.4, 2], 0, null, torso);
    mesh(tg(2.5, 1.1, 8.6, 1, 0.9), mats.pink, [x * 4.65, 4.2, 2], 0, null, torso);
    // the shield, in two halves
    const s = mesh(tg(9.6, 11, 1.1, 0.72, 1), mats.foe, [x * 7.6, 7.2, -5.4], x * -0.28, null, torso);
    s.rotation.x = 0.2;
    const eye = mesh(tg(4.4, 0.8, 0.5), mats.pink, [x * 7.4, 9.4, -6.6], x * -0.28, null, torso);
    eye.rotation.z = x * 0.36;
  }
  const tooth = new T.ConeGeometry(0.95, 3, 5);
  for (let i = -4; i <= 4; i++) {
    const z = -7.2 + Math.abs(i) * 0.35;
    mesh(tooth, mBone, [i * 2.5, 6, z], 0, null, torso).rotation.x = Math.PI;
    if (i !== 4) mesh(tooth, mBone, [i * 2.5 + 1.25, 2.9, z], 0, null, torso);
  }
  const cradle = new T.Group(),
    barrel = new T.Group();
  cradle.position.set(0, 10, 2);
  cradle.rotation.x = tilt;
  torso.add(cradle);
  cradle.add(barrel);
  mesh(tg(5.6, 5, 9, 0.9, 1), mats.foe, [0, 0, 1], 0, null, cradle);
  for (const x of [-1.7, 1.7]) mesh(tube(0.7, 0.7, 13), mSteel, [x, 2.6, -5], 0, null, cradle);
  mesh(tube(2.5, 1.9, 17), mSteel, [0, 0, -9], 0, null, barrel);
  mesh(tube(1.75, 1.45, 15), mSteel, [0, 0, -24], 0, null, barrel);
  for (const z of [-14, -16.5, -19]) mesh(tube(2.15, 2.05, 0.9), mats.pink, [0, 0, z], 0, null, barrel);
  // muzzle brake
  mesh(tg(5.4, 3.6, 4.6), mSteel, [0, 0, -31], 0, null, barrel);
  mesh(tg(5.6, 1, 1), mats.pink, [0, 0, -31.6], 0, null, barrel);
  mesh(tube(1.3, 1.3, 0.4), mTyre, [0, 0, -33.4], 0, null, barrel);
  m.muzzle = new T.Object3D();
  m.muzzle.position.z = -35;
  barrel.add(m.muzzle);
  // a ring of sandbags that doesn't turn with it
  const ring = new T.Group(),
    bag = new T.SphereGeometry(1, 8, 6);
  root.add(ring);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * 6.283,
      r = 17.5;
    // the way in, behind
    if (Math.abs(a - 1.57) < 0.34) continue;
    for (const [h, o] of [
      [0.5, 0],
      [1.6, 0.09],
    ])
      mesh(bag, mBags, [Math.cos(a + o) * r, h, Math.sin(a + o) * r], -a - o, [1.1, 0.75, 1.9], ring);
  }
  const pose = m.pose,
    base = m.yaw;
  m.pose = () => {
    pose();
    ring.rotation.y = base - m.yaw;
    // back at once, and slowly out again
    barrel.position.z = 6 * (m.kick ?? 0) ** 2;
    torso.position.z = 0.8 * (m.kick ?? 0) ** 4;
  };
  return m;
};
// what talks to the guns
const mast = hp => {
  const m = thing('mast', 'Radio mast', 14, hp, [
    [0, 3, 0, 5],
    [0, 12, 0, 3],
    [0, 21, 0, 2.6],
    [0, 30, 0, 3.4],
  ]);
  const { torso } = m;
  mesh(tg(9, 5, 7, 0.95, 0.95), mats.foe, [0, 2.5, 5], 0, null, torso);
  mesh(tg(9.2, 0.8, 7.2), mats.pink, [0, 1.6, 5], 0, null, torso);
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const leg = mesh(tg(0.7, 34, 0.7), mSteel, [x * 1.9, 17, z * 1.9], 0, null, torso);
    leg.rotation.set(-z * 0.065, 0, x * 0.065);
  }
  for (let y = 4; y < 32; y += 4) {
    const w = 6.4 - y * 0.14;
    mesh(tg(w, 0.4, 0.4), mSteel, [0, y, -w / 2.4], 0, null, torso).rotation.z = y % 8 ? 0.5 : -0.5;
    mesh(tg(0.4, 0.4, w), mSteel, [w / 2.4, y, 0], 0, null, torso).rotation.x = y % 8 ? 0.5 : -0.5;
    mesh(tg(w, 0.35, 0.35), mSteel, [0, y, w / 2.4], 0, null, torso);
  }
  for (const [x, y, r] of [
    [2.6, 28, 0.3],
    [-2.6, 24, -0.6],
  ]) {
    const dish = mesh(new T.ConeGeometry(3, 1.6, 16, 1, true), mBone, [x, y, -1.6], r, null, torso);
    dish.rotation.x = Math.PI / 2;
  }
  mesh(new T.SphereGeometry(0.9, 10, 8), mats.pink, [0, 35, 0], 0, null, torso);
  return m;
};
// shells, stacked by somebody in a hurry
const dump = hp => {
  const m = thing('dump', 'Ammunition dump', 30, hp, [
    [-6, 3, 0, 5],
    [0, 4, 0, 5.4],
    [6, 3, 0, 5],
  ]);
  const { torso } = m,
    round = new T.CylinderGeometry(0.8, 0.8, 4.4, 10),
    nose = new T.ConeGeometry(0.8, 1.8, 10);
  for (const [x, y, z, w, h, d] of [
    [-7.5, 1.6, -2, 6, 3.2, 5],
    [-6.5, 4.6, -1.6, 5, 2.8, 4.4],
    [7.4, 1.6, 2, 6, 3.2, 5],
    [6.6, 4.6, 1.8, 4.6, 2.8, 4.2],
    [0.4, 1.7, 4.6, 7, 3.4, 4],
  ]) {
    mesh(tg(w, h, d), mats.foe, [x, y, z], x * 0.02, null, torso);
    mesh(tg(w + 0.1, 0.6, d + 0.1), mats.pink, [x, y, z], x * 0.02, null, torso);
  }
  for (let i = 0; i < 9; i++) {
    const x = -3.6 + (i % 5) * 1.8,
      z = i > 4 ? -1.2 : -3;
    mesh(round, mSteel, [x, 2.2, z], 0, null, torso);
    mesh(nose, mats.pink, [x, 5.3, z], 0, null, torso);
  }
  // a net on poles
  mesh(tg(24, 0.5, 15, 0.86, 0.8), mCover, [0, 9.6, 0.5], 0, null, torso);
  for (const x of [-10.5, 10.5])
    for (const z of [-5.5, 6.5]) mesh(tg(0.4, 9.6, 0.4), mTyre, [x, 4.8, z], 0, null, torso);
  return m;
};
// where somebody with a map decides what the guns are for
const post = hp => {
  const m = thing('post', 'Command post', 60, hp, [
    [-5.5, 4, 0, 6],
    [5.5, 4, 0, 6],
    [0, 7, 1, 5.5],
  ]);
  m.K.sc = 1.1;
  const { torso } = m;
  mesh(tg(24, 6, 17, 0.92, 0.9), mConcrete, [0, 3, 0], 0, null, torso);
  mesh(tg(26, 1.7, 19, 0.97, 0.96), mConcrete, [0, 6.8, 0], 0, null, torso);
  mesh(tg(12, 3, 10, 0.9, 0.9), mConcrete, [0, 9, 1.5], 0, null, torso);
  mesh(tg(17, 1.2, 0.6), mTyre, [0, 4.4, -8.2], 0, null, torso);
  mesh(tg(24.6, 0.7, 17.6), mats.pink, [0, 1.6, 0], 0, null, torso);
  for (const [x, h] of [
    [-4, 12],
    [3.6, 9],
  ])
    mesh(tg(0.35, h, 0.35), mTyre, [x, 10 + h / 2, 3], 0, null, torso);
  mesh(tg(4.4, 2.6, 0.2), mats.pink, [-1.7, 20.4, 3], 0, null, torso);
  return m;
};

const bogie = (par, z) => {
  mesh(tg(3.8, 1.2, 4.4, 1, 1), mats.frame, [0, 1.5, z], 0, null, par);
  for (const o of [-1.4, 1.4])
    for (const x of [-1.7, 1.7]) mesh(wheel, mTyre, [x, 1.15, z + o], 0, null, par);
};
// an engine in plate from end to end, with a plough in front
const engine = hp => {
  const m = thing('engine', 'Train engine', 120, hp, [
    [0, 4.6, -6.4, 3.7],
    [0, 4.6, -1.4, 3.7],
    [0, 4.6, 3.6, 3.7],
    [0, 4.4, 7.6, 3.2],
  ]);
  m.K.sc = 1;
  const { torso } = m;
  for (const z of [-5.4, 5.4]) bogie(torso, z);
  mesh(tg(4.8, 0.9, 18), mats.frame, [0, 2.6, 0], 0, null, torso);
  mesh(tg(4.8, 4.8, 13.4, 0.72, 0.97), mats.foe, [0, 5.4, 1.8], 0, null, torso);
  mesh(tg(5, 0.7, 13.6), mats.pink, [0, 3.6, 1.8], 0, null, torso);
  // the nose, leaning back, with a slit to see out of
  mesh(tg(5, 5.8, 4.6, 0.8, 0.5), mats.foe, [0, 5.4, -6.4], 0, null, torso);
  mesh(tg(3.7, 0.6, 0.6), mTyre, [0, 7.3, -7.6], 0, null, torso);
  for (const x of [-1, 1]) {
    const blade = mesh(tg(3.4, 2.6, 0.7, 1, 1), mSteel, [x * 1.4, 1.9, -9.6], x * -0.6, null, torso);
    blade.rotation.x = -0.25;
    mesh(new T.CylinderGeometry(0.75, 0.9, 1.6, 12), mTyre, [x * 1.1, 8.4, 1], 0, null, torso);
    for (const z of [-1.6, 2, 5.6]) mesh(tg(0.5, 3.2, 2.8), mSteel, [x * 2.5, 5, z], 0, null, torso);
  }
  mesh(tg(2.4, 0.5, 8), mSteel, [0, 8, 3], 0, null, torso);
  return m;
};
// what it pulls. flat: with a mount on it for a gun
const van = (hp, flat) => {
  const m = thing('van', flat ? 'Gun wagon' : 'Troop wagon', 40, hp, [
    [0, flat ? 3 : 4.4, -5.6, 3.3],
    [0, flat ? 3 : 4.6, 0, 3.5],
    [0, flat ? 3 : 4.4, 5.6, 3.3],
  ]);
  m.K.sc = 1;
  const { torso } = m;
  for (const z of [-5.6, 5.6]) bogie(torso, z);
  mesh(tg(4.6, 0.9, 17.4), mats.frame, [0, 2.6, 0], 0, null, torso);
  if (flat) {
    mesh(tg(4.8, 1.6, 17.2, 1, 1), mats.foe, [0, 3.7, 0], 0, null, torso);
    mesh(tg(4.9, 0.5, 17.3), mats.pink, [0, 3.2, 0], 0, null, torso);
    for (const z of [-7, 7]) mesh(tg(4.6, 1.8, 1, 0.9), mSteel, [0, 5, z], 0, null, torso);
  } else {
    mesh(tg(4.7, 5, 16.8, 0.84, 0.98), mats.foe, [0, 5.4, 0], 0, null, torso);
    mesh(tg(4.9, 0.6, 17), mats.pink, [0, 3.6, 0], 0, null, torso);
    for (const x of [-2.3, 2.3]) mesh(tg(0.4, 4, 5), mSteel, [x, 5.2, 0], 0, null, torso);
  }
  m.top = 4.5;
  return m;
};

// a lamp that hangs on something else: only a place to hit
const bulb = (hp, at) => {
  const m = thing('lamp', 'Lamp', 6, hp, [[0, 0, 0, 2.7]]);
  m.p.copy(at);
  m.g = m.p.y;
  m.pose();
  return m;
};
// a gauge: a post with marks on it. The post itself is made in weir.js
const gauge = hp =>
  thing('mast', 'Gauge', 4, hp, [
    [0, 3, 0, 1.6],
    [0, 9, 0, 1.6],
    [0, 14, 0, 1.6],
  ]);

export { bulb, gauge, dump, engine, howitzer, lamp, mast, post, truck, van };
