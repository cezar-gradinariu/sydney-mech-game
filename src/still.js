// Things of the enemy's that don't fight: trucks and lamps. They answer to the same names as a mech, so your guns, your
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
const truck = hp => {
  const m = thing('truck', 'Truck', 12, hp, [
    [0, 3.4, -4.6, 2.9],
    [0, 3.8, 0.5, 3.1],
    [0, 3.8, 5, 2.9],
  ]);
  const { torso } = m;
  mesh(tg(3.8, 0.7, 14, 1, 1), mats.frame, [0, 1.7, 0], 0, null, torso);
  mesh(tg(4, 3.4, 3.4, 0.9, 0.75, 0.3), mats.foe, [0, 3.6, -5], 0, null, torso);
  mesh(tg(3.4, 1.2, 0.3, 0.95), mats.frame, [0, 4.3, -6.5], 0, null, torso);
  mesh(tg(4.4, 4.4, 9, 0.8, 0.98), mCover, [0, 4.2, 2.2], 0, null, torso);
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

export { lamp, truck };
