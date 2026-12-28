// The shapes of the giants, and how they move: a walking fortress, a gunship, a digger, a tunneller and a crocodile. What they do is in bosses.js.
import * as T from 'three';
import { V, clamp, lerp, wrap } from './core.js';
import { game } from './state.js';
import { BOSS } from './balance.js';
import { C, TINT, ink, scene } from './ink.js';
import { mesh, surf } from './geometry.js';
import { terrain } from './collision.js';
import { FL, cyl, mats, tg } from './mechs.js';
import { emit, smoke, splash } from './effects.js';
import { snd } from './sound.js';

const hide = FL('#7a5238', 0.62, 0.42, 0.9, 0.34),
  belly = FL('#b48a5e', 0.42, 0.3, 0.8, 0.28),
  fur = FL('#5b4a55', 0.62, 0.45, 0.92, 0.36),
  chest = FL('#a8643c', 0.45, 0.35, 0.85, 0.3),
  skin = ink({ c: C('#4a3b48'), id: 0.55, lo: 0.4, hi: 0.9, ink: 0.3, two: 1, hot: 0.7 }),
  hull = FL('#c08a35', 0.5, 0.35, 0.86, 0.34),
  ore = FL('#7a4a38', 0.6, 0.4, 0.9, 0.36),
  gold = FL('#b8934a', 0.45, 0.32, 0.84, 0.32),
  pale = FL('#9aa0a6', 0.5, 0.35, 0.86, 0.3),
  soil = ink({ c: C(TINT.ground), id: 0.8, lo: 0.4, hi: 0.9, ink: 0.4, flat: 1 }),
  scale = FL('#5f6444', 0.75, 0.42, 0.92, 0.42),
  gut = FL('#b8a87a', 0.4, 0.3, 0.85, 0.3),
  throat = ink({ c: C('#d9705a'), id: 0.5, lo: 0.4, hi: 0.9, ink: 0.3, hot: 0.9 }),
  amber = ink({ c: C('#ffc24a'), id: 0.2, lo: 0.95, hi: 1, ink: 0.1, glow: 1, hot: 0.8 }),
  vat = ink({ c: C('#7f78ea'), id: 0.3, lo: 0.8, hi: 1, ink: 0.15, glow: 1, hot: 0.5 }),
  tooth = FL('#d8d2c4', 0.3, 0.1, 0.6, 0.3),
  hot = ink({ c: C('#ff8a2a'), id: 0.2, lo: 0.95, hi: 1, ink: 0, glow: 1, hot: 1 }),
  discG = new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2),
  discM = ink({ c: C('#1c1c1c'), lo: 0.55, hi: 0.6, ink: 0.2, soft: 1 });
const spike = (r, h) => new T.ConeGeometry(r, h, 5);

// answers to the same names as a mech, so everything that works on one works on it. `at` holds each part's shape,
// which is what comes off when it breaks
const frame = kind => {
  const K = BOSS[kind],
    root = new T.Group(),
    hip = new T.Group(),
    torso = new T.Group();
  scene.add(root);
  root.add(hip);
  hip.add(torso);
  const m = {
    kind,
    boss: K,
    K,
    root,
    hip,
    torso,
    at: {},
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
    cd: { fl: 0, ams: 0 },
    cm: 'none',
    sl: {},
    fit: { n: '', range: K.range, role: 'giant' },
    pods: {},
    wg: {},
    hp: {},
    max: {},
    legs: [],
    arms: {},
    alive: true,
    hs: [],
  };
  for (const s in K.parts) m.hp[s] = m.max[s] = K.parts[s].hp;
  for (const s in K.guns) {
    m.cd[s] = 2 + Math.random() * 3;
    m.sl[s] = K.guns[s].w;
  }
  m.disc = mesh(discG, discM, null);
  return m;
};
const ball = (m, sec, n, x, y, z, r, head = false) =>
  m.hs.push({ sec, n, o: V(x, y, z), r, w: V(0, 0, 0), head });
const muzzle = (m, sec, par, x, y, z) => {
  const mz = new T.Object3D();
  mz.position.set(x, y, z);
  par.add(mz);
  m.pods[sec] = { g: par, mz };
};
const group = (par, x, y, z) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  par.add(g);
  return g;
};

/* ---------- the Thorny Devil: a low, wide lizard on six legs, all spikes and guns ---------- */
const HIP = 15,
  LEGS = [
    ['L1', -1, -10.5],
    ['L2', -1, 0.5],
    ['L3', -1, 11],
    ['R1', 1, -10.5],
    ['R2', 1, 0.5],
    ['R3', 1, 11],
  ];
const devil = () => {
  const m = frame('devil'),
    B = m.hip,
    f = mats.frame,
    pk = mats.pink;
  // hull: belly, back and flanks
  mesh(tg(13, 4, 29, 1.1, 1.05), belly, [0, -2.6, 0], 0, null, B);
  mesh(tg(16, 6.5, 31, 0.62, 0.8), hide, [0, 2.2, 0], 0, null, B);
  mesh(tg(9.5, 2.4, 20, 0.7, 0.8), belly, [0, 6.2, 1], 0, null, B);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) mesh(tg(0.5, 1.5, 5), f, [s * 7.9, 0.6, -10.5 + i * 7], 0, null, B);
  // the head: a blunt wedge with two horns and a row of bridge windows
  const h = group(B, 0, 0.6, -16.5);
  mesh(tg(9, 5, 8, 0.7, 0.55, 0.8), hide, [0, 0, -2], 0, null, h);
  mesh(tg(7.4, 1.6, 5.5, 0.9, 0.7), belly, [0, -2.7, -2.6], 0, null, h);
  mesh(tg(5.6, 1, 0.8, 0.9, 0.8), mats.glass, [0, 1.5, -4.9], 0, null, h);
  for (const s of [-1, 1]) {
    mesh(spike(1.1, 5.4), pk, [s * 2.7, 4.2, -0.6], 0, null, h).rotation.set(-0.35, 0, -s * 0.35);
    mesh(spike(0.6, 2.6), f, [s * 4.6, 0.5, -3], 0, null, h).rotation.set(0, 0, -s * 1.4);
  }
  // rows of thorns along the back and sides, each a little different
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 1]) {
      const z = -12 + i * 3.2;
      mesh(spike(0.75, 2.8 + (i % 3) * 0.7), i % 2 ? f : pk, [s * 5.9, 5.4, z], 0, null, B).rotation.z =
        -s * 0.6;
      if (i % 2) mesh(spike(0.6, 2.4), f, [s * 8.1, 1.8, z], 0, null, B).rotation.z = -s * 1.3;
    }
  // the tail
  for (let i = 0; i < 4; i++)
    mesh(
      tg(5.4 - i * 1.2, 3.6 - i * 0.7, 4.4, 0.8, 0.95),
      i % 2 ? belly : hide,
      [0, 0.4 - i * 0.5, 17 + i * 3.8],
      0,
      null,
      B,
    );
  // the vents: two glowing slots high at the back, its weak spot
  m.vent = group(B, 0, 4.6, 13.8);
  mesh(tg(7.6, 3.6, 2.4, 0.85, 0.8), f, null, 0, null, m.vent);
  for (const y of [-0.8, 0.5]) mesh(tg(6, 0.7, 0.5), hot, [0, y, 1.25], 0, null, m.vent);
  // legs: a thigh up and out to the knee, a shin down to a clawed foot
  for (const [key, s, z] of LEGS) {
    const l = group(B, s * 7, -1.5, z),
      th = group(l, 0, 0, 0),
      kn = group(th, s * 7.5, 4.6, 0);
    mesh(new T.SphereGeometry(2.1, 10, 8), f, null, 0, null, l);
    const t = mesh(tg(9.6, 3.2, 3.4, 0.9, 0.8), hide, [s * 3.9, 2.4, 0], 0, null, th);
    t.rotation.z = s * 0.55;
    mesh(new T.CylinderGeometry(1.7, 1.7, 3.9, 10).rotateX(Math.PI / 2), f, null, 0, null, kn);
    mesh(tg(3, 15, 3.2, 1.05, 1.05), belly, [s * 1.5, -8, 0], 0, null, kn).rotation.z = s * 0.12;
    mesh(tg(3.4, 8, 1, 0.8, 0.8), hide, [s * 1.4, -5.6, -1.8], 0, null, kn).rotation.z = s * 0.12;
    mesh(spike(0.8, 3), pk, [s * 1.6, 1.4, 0], 0, null, kn).rotation.z = -s * 0.9;
    mesh(tg(4.6, 1.6, 5.4, 0.7, 0.7), f, [s * 2.4, -15.6, -0.4], 0, null, kn);
    for (const q of [-1.3, 0, 1.3])
      mesh(tg(1, 1, 2.4, 0.6, 0.4), hide, [s * 2.4 + q, -16, -3.6], 0, null, kn);
    m.at[key] = l;
    m.legs.push({
      key,
      s,
      z,
      l,
      th,
      kn,
      down: true,
      ph: ((s > 0 ? 1 : 0) + Math.round((z + 11) / 11)) * Math.PI,
    });
    ball(m, key, th, s * 5, 3.4, 0, 2.5);
    ball(m, key, kn, s * 1.4, -5, 0, 2.4);
    ball(m, key, kn, s * 2, -11.5, 0, 2.4);
  }
  // the rail gun, in a turret that turns with the torso
  m.torso.position.set(0, 7.6, -5);
  const g = (m.at.GUN = group(m.torso, 0, 0, 0));
  mesh(new T.CylinderGeometry(3.6, 4.2, 1.6, 12), f, [0, 0.4, 0], 0, null, g);
  mesh(tg(6.4, 3.8, 7.4, 0.72, 0.78), hide, [0, 2.7, 0.8], 0, null, g);
  m.gun = group(g, 0, 3, -2.6);
  for (const s of [-1, 1]) mesh(tg(0.9, 1.5, 17), f, [s * 1, 0, -8], 0, null, m.gun);
  for (let i = 0; i < 6; i++) mesh(tg(1.3, 0.9, 0.8), pk, [0, 0, -2.2 - i * 2.5], 0, null, m.gun);
  mesh(tg(4, 2.8, 4, 0.9, 0.9), belly, [0, 0, 0.6], 0, null, m.gun);
  muzzle(m, 'GUN', m.gun, 0, 0, -17.5);
  ball(m, 'GUN', g, 0, 3, 0, 3.6);
  ball(m, 'GUN', m.gun, 0, 0, -8, 1.7);
  // the missiles, in a box on the hips
  const r = (m.at.RACK = group(B, 0, 8.4, 8));
  mesh(tg(7.4, 4.4, 5.6, 0.92, 0.9), hide, [0, 1, 0], 0, null, r);
  mesh(tg(6.8, 3.8, 0.4), f, [0, 1, -2.8], 0, null, r);
  for (let i = 0; i < 15; i++)
    mesh(cyl(0.48, 0.4), pk, [((i % 5) - 2) * 1.25, 1 + (((i / 5) | 0) - 1) * 1.15, -3.1], 0, null, r);
  muzzle(m, 'RACK', r, 0, 1.4, -3.6);
  ball(m, 'RACK', r, 0, 1, 0, 3.4);
  // twin guns on each side
  for (const [k, s] of [
    ['GL', -1],
    ['GR', 1],
  ]) {
    const q = (m.at[k] = group(B, s * 7.2, 4.6, -5.5));
    mesh(new T.SphereGeometry(2.3, 12, 8), belly, null, 0, null, q);
    const u = group(q, 0, 0.2, 0);
    mesh(tg(2.8, 2.2, 2.6, 0.8, 0.8), hide, [0, 0.2, 0], 0, null, u);
    for (const y of [-0.6, 0.6]) {
      mesh(cyl(0.42, 6), f, [y, 0.2, -4], 0, null, u);
      mesh(cyl(0.6, 0.9), pk, [y, 0.2, -6.8], 0, null, u);
    }
    q.userData.turn = u;
    muzzle(m, k, u, 0, 0.2, -7.4);
    ball(m, k, q, 0, 0, -0.6, 2.7);
  }
  ball(m, 'CT', B, 0, 1.4, -7, 6.4);
  ball(m, 'CT', B, 0, 1.4, 4, 6.4);
  ball(m, 'CT', B, 0, 0.8, -18.5, 3.6);
  ball(m, 'CT', m.vent, 0, 0, 1, 2.6, true);
  // pilots aim at the first of these, so the middle of the hull goes there
  m.hs.unshift(
    m.hs.splice(
      m.hs.findIndex(q => q.sec === 'CT'),
      1,
    )[0],
  );
  m.disc.scale.set(13, 1, 21);
  return m;
};
const devilPose = (m, dt) => {
  const live = m.legs.filter(l => m.hp[l.key] > 0),
    lean = live.reduce((a, l) => a + l.s, 0),
    S1 = 5.5;
  m.ph += ((m.v / S1) * dt + Math.abs(m.turning || 0) * dt * 1.2) * 1.1;
  const stp = clamp(Math.abs(m.v) / 3 + Math.abs(m.turning || 0) * 0.6, 0, 1);
  // down on its belly when it can't stand, up on its hind legs before it stamps
  m.sink = lerp(m.sink || 0, m.down ? 1 : 0, 1 - Math.exp(-dt * 3));
  const rear = m.rear || 0;
  m.hip.position.y = HIP - m.sink * 9.6 + Math.sin(m.ph * 2) * 0.3 * stp + rear * 2;
  m.hip.rotation.x = lerp(m.hip.rotation.x, rear * 0.3, 1 - Math.exp(-dt * 14));
  m.hip.rotation.z = lerp(m.hip.rotation.z, clamp(lean * 0.05, -0.16, 0.16) * (m.down ? 1.3 : 1), dt * 2);
  for (const l of m.legs) {
    if (m.hp[l.key] <= 0) continue;
    const q = m.ph + l.ph,
      up = Math.max(0, -Math.sin(q)) * stp;
    l.l.rotation.y = Math.cos(q) * 0.24 * stp * l.s + (l.z < -5 ? 0.24 : l.z > 5 ? -0.24 : 0) * l.s;
    l.th.rotation.z = l.s * (up * 0.2 + m.sink * 0.3);
    l.kn.rotation.z = l.s * (up * 0.14 + m.sink * 0.42);
    const dn = Math.sin(q) > 0;
    if (dn && !l.down && stp > 0.3) {
      l.kn.getWorldPosition(spot);
      for (let i = 0; i < 4; i++) emit(smoke, spot.x, m.p.y + 0.5, spot.z, 8, 2, 1.8, 1.1, 2);
      const d = spot.distanceTo(game.pos);
      game.shake = Math.max(game.shake, 0.4 * clamp(1 - d / 130, 0, 1));
      snd.step(m, d * 0.5);
    }
    l.down = dn;
  }
  m.torso.rotation.y = wrap(m.ty - m.yaw);
  m.gun.rotation.x = m.pitch;
};

/* ---------- the Flying Fox: a gunship with leather wings and an engine in each ---------- */
const fox = () => {
  const m = frame('fox'),
    B = m.torso,
    f = mats.frame,
    pk = mats.pink;
  mesh(tg(5, 5, 14, 0.75, 0.85), fur, [0, 0.4, 0], 0, null, B);
  mesh(tg(3.8, 2, 11, 1.1, 1.05), chest, [0, -2.4, -0.4], 0, null, B);
  mesh(tg(4.6, 1.6, 6, 0.6, 0.6), chest, [0, 3.3, -2.6], 0, null, B);
  // the head: a snout, tall ears and a windscreen
  mesh(tg(4, 3.6, 4.4, 0.75, 0.7), fur, [0, 0.6, -8.8], 0, null, B);
  mesh(tg(1.9, 1.7, 3.4, 0.7, 0.6, 0.4), chest, [0, -0.2, -12], 0, null, B);
  mesh(tg(3, 1.1, 1.6, 0.7, 0.6, 0.3), mats.glass, [0, 2.2, -9.7], 0, null, B);
  for (const s of [-1, 1])
    mesh(tg(1.2, 3.2, 0.7, 0.2, 0.5), pk, [s * 1.4, 3.6, -8], 0, null, B).rotation.z = -s * 0.25;
  // the tail: a boom with a small fan
  mesh(tg(2, 2, 8, 0.6, 0.9), fur, [0, 0.8, 10.5], 0, null, B);
  mesh(tg(0.5, 4, 3, 0.7, 0.6, 0.8), pk, [0, 2.6, 13.4], 0, null, B);
  m.wings = [];
  for (const [k, p, s] of [
    ['EL', 'PL', -1],
    ['ER', 'PR', 1],
  ]) {
    const w = (m.at[k] = group(B, s * 2.2, 1.6, 0));
    // skin stretched between long fingers, scalloped at the back
    mesh(
      surf(12, 4, (u, v) => {
        const back = 6.5 - 2.2 * u - Math.abs(Math.sin(u * Math.PI * 3)) * 2.6;
        return V(s * u * 19, Math.sin(u * 2.6) * 2.2, lerp(-4.6 + u * u * 5, back, v));
      }),
      skin,
      null,
      0,
      null,
      w,
    );
    for (const [x, z, a] of [
      [6.3, 4.4, 0.35],
      [12.7, 3, 0.2],
      [18.6, 1.6, 0.05],
    ]) {
      const b = mesh(cyl(0.22, 1), f, null, 0, null, w);
      const to = V(s * x, Math.sin((x / 19) * 2.6) * 2.2, z);
      b.position.copy(to).multiplyScalar(0.5);
      b.position.z -= 1.6;
      b.lookAt(w.localToWorld(to.clone()));
      b.scale.z = to.length() + 2 + a;
    }
    const e = group(w, s * 8.6, 1.4, 0);
    mesh(new T.CylinderGeometry(3.6, 3.2, 2.6, 16, 1, true), skin, null, 0, null, e);
    mesh(new T.TorusGeometry(3.6, 0.4, 6, 18).rotateX(Math.PI / 2), f, [0, 1.3, 0], 0, null, e);
    mesh(new T.CylinderGeometry(0.8, 1, 2.4, 10), pk, null, 0, null, e);
    const fan = group(e, 0, 0.5, 0);
    for (let i = 0; i < 3; i++) mesh(tg(6.6, 0.15, 0.8), f, null, (i * Math.PI) / 3, null, fan);
    m.wings.push({ key: k, s, w, e, fan });
    ball(m, k, e, 0, 0, 0, 3.6);
    // missiles under the wing, close in
    const q = (m.at[p] = group(B, s * 4.2, -1.6, 0.6));
    mesh(tg(2.6, 2.2, 5, 0.9, 0.85), chest, null, 0, null, q);
    for (let i = 0; i < 6; i++)
      mesh(cyl(0.34, 0.4), pk, [((i % 3) - 1) * 0.78, i > 2 ? 0.45 : -0.45, -2.6], 0, null, q);
    muzzle(m, p, q, 0, 0, -3.2);
    ball(m, p, q, 0, 0, -0.3, 2);
  }
  const g = (m.at.GUN = group(B, 0, -3.4, -6.4));
  mesh(new T.SphereGeometry(1.5, 10, 8), f, null, 0, null, g);
  m.gun = group(g, 0, -0.5, 0);
  for (const s of [-0.5, 0.5]) mesh(cyl(0.3, 5.4), f, [s, 0, -3], 0, null, m.gun);
  mesh(cyl(1, 0.6), pk, [0, 0, -4.8], 0, null, m.gun);
  muzzle(m, 'GUN', m.gun, 0, 0, -6);
  ball(m, 'GUN', g, 0, -0.4, -1.6, 2);
  ball(m, 'CT', B, 0, 0.6, 3.4, 3.4);
  ball(m, 'CT', B, 0, 0.4, -3, 3.4);
  ball(m, 'CT', B, 0, 1.6, -9.6, 1.9, true);
  m.hs.unshift(
    m.hs.splice(
      m.hs.findIndex(q => q.sec === 'CT'),
      1,
    )[0],
  );
  return m;
};
const foxPose = (m, dt) => {
  const gone = m.wings.filter(w => m.hp[w.key] <= 0);
  m.torso.rotation.y = wrap(m.ty - m.yaw);
  // it banks into turns, noses down when it is fast, and hangs from the engine it has left
  const tilt = gone.length === 1 ? gone[0].s * 0.3 : 0,
    k = 1 - Math.exp(-dt * 3);
  m.hip.rotation.z = lerp(m.hip.rotation.z, m.fell ? 0.35 : (m.bank || 0) * 0.5 - tilt, k);
  m.hip.rotation.x = lerp(m.hip.rotation.x, m.fell ? -0.12 : -clamp(m.v / 36, 0, 1) * 0.16, k);
  m.hip.position.y = 0;
  for (const w of m.wings) {
    if (m.hp[w.key] > 0 && !m.fell) w.fan.rotation.y += dt * 26;
    w.w.rotation.z = w.s * (Math.sin(game.time * 2.2) * 0.05 + (m.fell ? -0.25 : 0.06));
  }
  m.gun.rotation.x = m.pitch;
  m.disc.scale.set(17, 1, 8);
};

/* ---------- the Bilby: a digger that walks. A wheel of buckets on a long snout, two tall ears, and four great feet ---------- */
const bilby = () => {
  const m = frame('bilby'),
    B = m.hip,
    U = m.torso,
    f = mats.frame,
    pk = mats.pink,
    // a girder: two rods above, two below, and what holds them apart
    girder = (par, a, b, w) => {
      const n = Math.round(a.distanceTo(b) / 4),
        rod = (p, q, r) => {
          const o = mesh(cyl(r, 1), f, null, 0, null, par);
          o.position.copy(p).lerp(q, 0.5);
          o.scale.z = p.distanceTo(q);
          // cylinders lie along z, and lookAt wants world places
          o.quaternion.setFromUnitVectors(V(0, 0, 1), q.clone().sub(p).normalize());
        },
        at = (k, x, y) =>
          a
            .clone()
            .lerp(b, k)
            .add(V(x, y, 0));
      for (const x of [-w, w]) for (const y of [-w, w]) rod(at(0, x, y), at(1, x, y), 0.32);
      for (let i = 0; i < n; i++)
        for (const x of [-w, w]) {
          rod(at(i / n, x, -w), at((i + 1) / n, x, w), 0.18);
          rod(at(i / n, x, w), at(i / n, -x, w), 0.18);
        }
    };
  // what the feet carry
  mesh(tg(15, 3.4, 19, 0.9, 0.9), f, [0, -3, 0], 0, null, B);
  mesh(new T.CylinderGeometry(7.4, 8, 2, 24), ore, [0, -0.6, 0], 0, null, B);
  // feet: a leg out and down to a plate as big as a room
  for (const [key, s, z] of [
    ['L1', -1, -8],
    ['L2', -1, 8],
    ['R1', 1, -8],
    ['R2', 1, 8],
  ]) {
    const l = group(B, s * 7.5, -3, z),
      kn = group(l, s * 6.5, 0, 0);
    mesh(tg(9, 3.2, 4, 0.9, 0.8), hull, [s * 3, 0.2, 0], 0, null, l);
    mesh(new T.CylinderGeometry(1.7, 1.7, 8, 12), f, [0, -3, 0], 0, null, kn);
    mesh(new T.CylinderGeometry(2.5, 2.5, 3.6, 12), hull, [0, 0, 0], 0, null, kn);
    mesh(tg(8.6, 2.2, 10.6, 0.8, 0.85), hull, [0, -6.8, 0], 0, null, kn);
    mesh(tg(8.8, 0.7, 10.8, 1, 1), pk, [0, -7.6, 0], 0, null, kn);
    for (const q of [-4, 0, 4]) mesh(tg(9.2, 0.6, 1, 1, 1), f, [0, -8, q], 0, null, kn);
    m.at[key] = l;
    m.legs.push({ key, s, z, l, kn, down: true, ph: s * z > 0 ? Math.PI : 0 });
    ball(m, key, l, s * 4, 0, 0, 2.8);
    ball(m, key, kn, 0, -5.4, 0, 4.3);
  }
  // guns on the corners of the frame
  for (const [k, s] of [
    ['GL', -1],
    ['GR', 1],
  ]) {
    const q = (m.at[k] = group(B, s * 8, 0.6, 0));
    mesh(new T.SphereGeometry(2.2, 12, 8), hull, null, 0, null, q);
    const u = group(q, 0, 0.2, 0);
    mesh(tg(2.8, 2.2, 2.6, 0.8, 0.8), hull, [0, 0.2, 0], 0, null, u);
    for (const y of [-0.6, 0.6]) {
      mesh(cyl(0.42, 6), f, [y, 0.2, -4], 0, null, u);
      mesh(cyl(0.6, 0.9), pk, [y, 0.2, -6.8], 0, null, u);
    }
    q.userData.turn = u;
    muzzle(m, k, u, 0, 0.2, -7.4);
    ball(m, k, q, 0, 0, -0.6, 2.7);
  }
  // the house that turns, with a cab in front and motors behind
  U.position.set(0, 1, 0);
  mesh(tg(12, 7.5, 17, 0.86, 0.9), hull, [0, 3.8, 1.5], 0, null, U);
  mesh(tg(12.4, 1, 17.4, 1, 1), pk, [0, 1, 1.5], 0, null, U);
  mesh(tg(9, 3, 10, 0.8, 0.8), ore, [0, 9, 2.5], 0, null, U);
  mesh(tg(4.4, 3.6, 4, 0.85, 0.8), hull, [3.6, 9.4, -6], 0, null, U);
  mesh(tg(4.1, 1.5, 0.4, 0.95), mats.glass, [3.6, 9.8, -7.8], 0, null, U);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) mesh(tg(0.5, 4, 2), f, [s * 5.9, 3.6, -3.5 + i * 3.6], 0, null, U);
  // the ears: two tall scoops for air
  for (const s of [-1, 1]) {
    const e = group(U, s * 3, 10, 4.5);
    e.rotation.set(0.3, 0, -s * 0.24);
    mesh(tg(3.4, 11, 1.6, 0.35, 0.6), hull, [0, 5.4, 0], 0, null, e);
    mesh(tg(2.2, 8.4, 0.5, 0.35, 0.6), pk, [0, 5.2, -0.9], 0, null, e);
  }
  // motors, glowing: its weak spot
  m.vent = group(U, 0, 4.4, 10.4);
  mesh(tg(7.6, 4.4, 2, 0.9, 0.85), f, null, 0, null, m.vent);
  for (const y of [-1.1, 0, 1.1]) mesh(tg(6, 0.6, 0.5), hot, [0, y, 1.1], 0, null, m.vent);
  // the snout, and the wheel at the end of it
  m.boom = group(U, 0, 6.4, -6);
  const w = (m.at.WHEEL = group(m.boom, 0, 0, 0));
  girder(w, V(0, 0, 0), V(0, -4.2, -20), 1.7);
  mesh(tg(2, 0.5, 21), ore, [0, -1.4, -10], 0, null, w).rotation.x = -0.2;
  const hub = group(w, 0, -4.8, -23.5);
  mesh(tg(5.4, 3, 6, 0.8, 0.8), hull, [0, 0.4, 3.4], 0, null, hub);
  m.wheel = group(hub, 0, 0, 0);
  mesh(new T.CylinderGeometry(5.6, 5.6, 2.4, 28).rotateZ(Math.PI / 2), ore, null, 0, null, m.wheel);
  mesh(new T.CylinderGeometry(2, 2, 4.4, 14).rotateZ(Math.PI / 2), f, null, 0, null, m.wheel);
  mesh(new T.TorusGeometry(5.7, 0.5, 6, 28).rotateY(Math.PI / 2), pk, null, 0, null, m.wheel);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283,
      b = group(m.wheel, 0, Math.cos(a) * 6.6, Math.sin(a) * 6.6);
    b.rotation.x = a;
    mesh(tg(3.2, 2.4, 2.4, 0.9, 0.7), f, null, 0, null, b);
    for (const x of [-1, 0, 1]) mesh(new T.ConeGeometry(0.36, 1.5, 5), tooth, [x, 1.6, 0.9], 0, null, b);
  }
  ball(m, 'WHEEL', hub, 0, 0, 0, 6.6);
  ball(m, 'WHEEL', w, 0, -2, -10, 2.4);
  // the tail: a belt that used to load trains, and now throws what is on it
  const t = (m.at.SLING = group(U, 0, 8, 11));
  girder(t, V(0, 0, 0), V(0, 5, 15), 1.4);
  mesh(tg(3, 0.6, 17), ore, [0, 3.2, 7.6], 0, null, t).rotation.x = -0.32;
  mesh(tg(5, 4, 5, 0.8, 0.8), hull, [0, 5.4, 15.5], 0, null, t);
  mesh(new T.CylinderGeometry(1.6, 1.6, 4.4, 14).rotateZ(Math.PI / 2), pk, [0, 7.4, 16], 0, null, t);
  ball(m, 'SLING', t, 0, 5, 14.5, 3.4);
  ball(m, 'SLING', t, 0, 2.6, 7, 2.2);
  // cables from a mast to both ends
  mesh(new T.CylinderGeometry(0.5, 0.8, 15, 8), f, [0, 16, -1], 0, null, U);
  ball(m, 'CT', U, 0, 4, 0, 6.6);
  ball(m, 'CT', U, 0, 4, 7, 5.6);
  ball(m, 'CT', B, 0, -2.4, 0, 6);
  ball(m, 'CT', m.vent, 0, 0, 1, 2.8, true);
  m.hs.unshift(
    m.hs.splice(
      m.hs.findIndex(q => q.sec === 'CT'),
      1,
    )[0],
  );
  m.spin = 1;
  m.disc.scale.set(18, 1, 20);
  return m;
};
const bilbyPose = (m, dt) => {
  m.ph += ((m.v / 7) * dt + Math.abs(m.turning || 0) * dt) * 1.1;
  const stp = clamp(Math.abs(m.v) / 3 + Math.abs(m.turning || 0) * 0.6, 0, 1),
    lean = m.legs.reduce((a, l) => a + (m.hp[l.key] > 0 ? l.s : 0), 0);
  m.sink = lerp(m.sink || 0, m.down ? 1 : 0, 1 - Math.exp(-dt * 3));
  m.hip.position.y = 11.4 - m.sink * 5.4 + Math.sin(m.ph * 2) * 0.35 * stp;
  m.hip.rotation.z = lerp(m.hip.rotation.z, clamp(lean * 0.06, -0.14, 0.14), dt * 2);
  for (const l of m.legs) {
    if (m.hp[l.key] <= 0) continue;
    const q = m.ph + l.ph;
    // up, along, and down flat
    l.kn.position.y = Math.max(0, -Math.sin(q)) * 3 * stp + m.sink * 5;
    l.kn.position.z = Math.cos(q) * 2.6 * stp;
    const dn = Math.sin(q) > 0;
    if (dn && !l.down && stp > 0.3) {
      l.kn.getWorldPosition(spot);
      for (let i = 0; i < 6; i++) emit(smoke, spot.x, m.p.y + 0.5, spot.z, 11, 2, 2.2, 1.2, 2);
      const d = spot.distanceTo(game.pos);
      game.shake = Math.max(game.shake, 0.45 * clamp(1 - d / 140, 0, 1));
      snd.step(m, d * 0.45);
    }
    l.down = dn;
  }
  m.torso.rotation.y = wrap(m.ty - m.yaw);
  m.boom.rotation.x = Math.sin(game.time * 0.7) * 0.05 - m.sink * 0.06;
  if (m.alive && m.hp.WHEEL > 0) m.wheel.rotation.x -= dt * 2.6 * m.spin;
};

/* ---------- the Blind Mole: a tunneller on two tracks. A great drill for a nose, two claws, a gold back, and no eyes ---------- */
const mole = () => {
  const m = frame('mole'),
    B = m.hip,
    U = m.torso,
    f = mats.frame,
    pk = mats.pink;
  // body: low, round and long, in plates that slide over each other as it turns under the ground
  mesh(tg(13, 5, 25, 0.95, 0.95), f, [0, -1.6, 1], 0, null, B);
  for (let i = 0; i < 6; i++) {
    const w = 8.6 - Math.abs(i - 1.6) * 0.62;
    mesh(
      new T.CylinderGeometry(w, w * 0.94, 5.4, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2),
      i % 2 ? gold : pale,
      [0, 0, -8 + i * 4.6],
      0,
      null,
      B,
    );
    mesh(new T.TorusGeometry(w + 0.1, 0.28, 5, 18, Math.PI), i ? f : pk, [0, 0, -10.6 + i * 4.6], 0, null, B);
  }
  // where eyes would be there are plates, bolted on
  for (const s of [-1, 1]) {
    const e = group(B, s * 5, 5.2, -11.4);
    e.rotation.set(0.5, -s * 0.6, 0);
    mesh(new T.CylinderGeometry(1.5, 1.5, 0.5, 10).rotateX(Math.PI / 2), skin, null, 0, null, e);
    mesh(tg(3.2, 0.5, 0.4), pk, [0, 0, -0.3], 0, null, e);
  }
  // the tracks at the back
  for (const [key, s] of [
    ['L2', -1],
    ['R2', 1],
  ]) {
    const l = (m.at[key] = group(B, s * 8.6, -3.4, 7));
    mesh(tg(4.6, 5.4, 17, 1, 0.74), f, null, 0, null, l);
    mesh(tg(4.8, 1, 13), gold, [0, 3, 0], 0, null, l);
    for (let i = 0; i < 9; i++) mesh(tg(5.2, 0.7, 0.8), skin, [0, -2.7, -7 + i * 1.75], 0, null, l);
    for (let i = 0; i < 4; i++)
      mesh(
        new T.CylinderGeometry(1.5, 1.5, 4.9, 12).rotateZ(Math.PI / 2),
        pale,
        [0, -0.6, -5.2 + i * 3.5],
        0,
        null,
        l,
      );
    m.legs.push({ key, s, l });
    ball(m, key, l, 0, 0, -4, 3.6);
    ball(m, key, l, 0, 0, 4, 3.6);
  }
  // the claws in front: a short arm, and a hand like a shovel
  for (const [key, s] of [
    ['L1', -1],
    ['R1', 1],
  ]) {
    const l = (m.at[key] = group(B, s * 7.4, -1, -7)),
      kn = group(l, s * 4.6, -0.6, -2);
    mesh(tg(6, 4, 4.6, 0.8, 0.8), gold, [s * 2, 0, 0], 0, null, l);
    mesh(new T.SphereGeometry(2.7, 12, 8), f, null, 0, null, kn);
    mesh(tg(5.4, 1.7, 6.4, 0.9, 0.8), pale, [0, -0.6, -4], 0, null, kn);
    for (let i = 0; i < 4; i++) {
      const c = mesh(
        new T.ConeGeometry(0.75, 5.6, 6).rotateX(-Math.PI / 2),
        tooth,
        [(i - 1.5) * 1.5, -1, -9],
        0,
        null,
        kn,
      );
      c.rotation.x = -0.25;
    }
    mesh(tg(5.6, 0.6, 1), pk, [0, 0.5, -6], 0, null, kn);
    m.legs.push({ key, s, l, kn, down: true });
    ball(m, key, kn, 0, -0.4, -4, 3.8);
    ball(m, key, l, s * 1.4, 0, 0, 2.6);
  }
  // the drill
  const w = (m.at.WHEEL = group(B, 0, 0.4, -12));
  mesh(new T.CylinderGeometry(6.8, 7.4, 3, 24).rotateX(-Math.PI / 2), f, null, 0, null, w);
  mesh(new T.TorusGeometry(7, 0.45, 6, 28), pk, [0, 0, -1.6], 0, null, w);
  m.wheel = group(w, 0, 0, -6);
  mesh(new T.ConeGeometry(6.2, 15, 20).rotateX(-Math.PI / 2), pale, [0, 0, -2.6], 0, null, m.wheel);
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 12; i++) {
      const u = i / 12,
        r = 6.3 * (1 - u) + 0.3,
        a = k * 2.094 + u * 5.4,
        t = mesh(new T.ConeGeometry(0.75 - u * 0.35, 2.4 - u, 5), i % 3 ? tooth : f, null, 0, null, m.wheel);
      t.position.set(Math.cos(a) * r, Math.sin(a) * r, 4.6 - u * 14.6);
      t.rotation.z = a - Math.PI / 2;
    }
  ball(m, 'WHEEL', w, 0, 0, -4.4, 6);
  ball(m, 'WHEEL', w, 0, 0, -11, 3.4);
  // guns on the shoulders
  for (const [k, s] of [
    ['GL', -1],
    ['GR', 1],
  ]) {
    const q = (m.at[k] = group(B, s * 7.8, 3.6, -1)),
      u = group(q, 0, 0.2, 0);
    mesh(new T.SphereGeometry(2, 12, 8), gold, null, 0, null, q);
    mesh(tg(2.6, 2.1, 2.8, 0.8, 0.8), f, [0, 0.3, 0], 0, null, u);
    for (const y of [-0.6, 0.6]) {
      mesh(cyl(0.4, 5.4), f, [y, 0.3, -3.6], 0, null, u);
      mesh(cyl(0.58, 0.9), pk, [y, 0.3, -6.2], 0, null, u);
    }
    q.userData.turn = u;
    muzzle(m, k, u, 0, 0.3, -6.8);
    ball(m, k, q, 0, 0, -0.5, 2.6);
  }
  // missiles in a turret on its back
  U.position.set(0, 8, 1);
  const r = (m.at.RACK = group(U, 0, 0.6, 0));
  mesh(new T.CylinderGeometry(3.4, 4, 1.6, 18), f, [0, -0.6, 0], 0, null, r);
  mesh(tg(6.4, 3.4, 5.4, 0.92, 0.9), gold, [0, 1.8, 0], 0, null, r);
  for (let i = 0; i < 8; i++)
    mesh(cyl(0.5, 0.5), pk, [((i % 4) - 1.5) * 1.35, i > 3 ? 2.6 : 1.2, -2.8], 0, null, r);
  muzzle(m, 'RACK', r, 0, 1.8, -3.4);
  ball(m, 'RACK', r, 0, 1.6, 0, 3.2);
  // the fan at the back that cools it: its weak spot
  m.vent = group(B, 0, 1.4, 17);
  mesh(new T.CylinderGeometry(4.4, 5, 2.4, 20).rotateX(Math.PI / 2), f, null, 0, null, m.vent);
  mesh(new T.CircleGeometry(3.7, 20), hot, [0, 0, 1.25], 0, null, m.vent);
  m.fan = group(m.vent, 0, 0, 1.5);
  for (let i = 0; i < 3; i++) mesh(tg(7, 0.9, 0.2), f, null, 0, null, m.fan).rotation.z = (i * Math.PI) / 3;
  ball(m, 'CT', B, 0, 1.4, 0, 6.8);
  ball(m, 'CT', B, 0, 1, 9, 5.8);
  ball(m, 'CT', m.vent, 0, 0, 1, 3.2, true);
  m.hs.unshift(
    m.hs.splice(
      m.hs.findIndex(q => q.sec === 'CT'),
      1,
    )[0],
  );
  // what you see of it while it digs: the floor, lifting
  m.mound = group(m.root, 0, 0, 0);
  mesh(new T.SphereGeometry(13, 14, 5, 0, 6.283, 0, 1.2).scale(1, 0.36, 1.25), soil, null, 0, null, m.mound);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    mesh(
      new T.IcosahedronGeometry(1.4 + (i % 3) * 0.7, 0),
      soil,
      [Math.cos(a) * 9, 2.4, Math.sin(a) * 10],
      i,
      null,
      m.mound,
    );
  }
  m.mound.visible = false;
  m.spin = 1;
  m.dive = 0;
  m.disc.scale.set(16, 1, 19);
  return m;
};
const molePose = (m, dt) => {
  m.ph += ((m.v / 6) * dt + Math.abs(m.turning || 0) * dt) * 1.2;
  const stp = clamp(Math.abs(m.v) / 3 + Math.abs(m.turning || 0) * 0.6, 0, 1),
    lean = m.legs.reduce((a, l) => a + (m.hp[l.key] > 0 ? l.s : 0), 0),
    under = m.dive > 0.95;
  m.sink = lerp(m.sink || 0, m.down ? 1 : 0, 1 - Math.exp(-dt * 3));
  m.hip.position.y = 6.6 - m.sink * 1.8 + Math.sin(m.ph * 2) * 0.25 * stp;
  // nose down on the way in, nose up on the way out
  m.hip.rotation.x = lerp(
    m.hip.rotation.x,
    m.dig === 'in' ? -0.62 : m.dig === 'out' ? 0.7 : 0,
    1 - Math.exp(-dt * 5),
  );
  m.hip.rotation.z = lerp(m.hip.rotation.z, clamp(lean * 0.05, -0.12, 0.12), dt * 2);
  for (const l of m.legs) {
    if (m.hp[l.key] <= 0 || !l.kn) continue;
    const q = m.ph + (l.s > 0 ? Math.PI : 0),
      dn = Math.sin(q) > 0,
      dig = m.dig === 'in' ? Math.sin(game.time * 14 + l.s) * 0.5 : 0;
    l.kn.rotation.x = Math.max(0, -Math.sin(q)) * 0.5 * stp + dig;
    l.kn.position.z = -2 + Math.cos(q) * 2.4 * stp;
    if (dn && !l.down && stp > 0.3 && !under) {
      l.kn.getWorldPosition(spot);
      for (let i = 0; i < 4; i++) emit(smoke, spot.x, m.p.y + 0.5, spot.z, 9, 2, 2, 1.1, 2);
      const d = spot.distanceTo(game.pos);
      game.shake = Math.max(game.shake, 0.3 * clamp(1 - d / 120, 0, 1));
      snd.step(m, d * 0.5);
    }
    l.down = dn;
  }
  m.torso.rotation.y = wrap(m.ty - m.yaw);
  if (m.alive) m.fan.rotation.z += dt * 9;
  if (m.alive && m.hp.WHEEL > 0) m.wheel.rotation.z -= dt * (m.dig ? 11 : 4) * m.spin;
  // it is under the ground, so what lifts has to be put back on top of it
  m.hip.visible = !under;
  m.mound.visible = m.dive > 0.4;
  if (m.mound.visible) {
    m.mound.position.y = terrain(m.p.x, m.p.z) - m.p.y - 1.4 + Math.sin(game.time * 23) * 0.25;
    m.mound.rotation.y += Math.sin(game.time * 17) * 0.02;
  }
};

/* ---------- the Landlord: a very old crocodile. Hide, teeth and temper, with plates and a mortar somebody bolted on ---------- */
const croc = () => {
  const m = frame('croc'),
    B = m.hip,
    f = mats.frame,
    pk = mats.pink,
    ellipse = (x, y, z) => new T.SphereGeometry(1, 18, 11).scale(x, y, z);
  mesh(ellipse(6.4, 4.1, 14), scale, [0, 0, 0], 0, null, B);
  mesh(ellipse(5.7, 3, 13), gut, [0, -1.7, 0], 0, null, B);
  // two rows of scutes down its back
  for (let i = 0; i < 13; i++)
    for (const s of [-1, 1])
      mesh(
        new T.ConeGeometry(0.8, 2.1, 4),
        scale,
        [s * 1.7, 3.9 - (i - 6) ** 2 * 0.05, -11 + i * 1.9],
        0.8,
        null,
        B,
      );
  // legs: out to the side, and down
  for (const [key, s, z] of [
    ['L1', -1, -7.5],
    ['L2', -1, 8],
    ['R1', 1, -7.5],
    ['R2', 1, 8],
  ]) {
    const l = (m.at[key] = group(B, s * 5, -1, z)),
      kn = group(l, s * 5.4, 0, 0);
    mesh(ellipse(3.8, 1.8, 2.2), scale, [s * 2.4, 0, 0], 0, null, l);
    mesh(new T.CylinderGeometry(1.5, 1.2, 5, 10), scale, [0, -2.4, 0], 0, null, kn);
    mesh(tg(4.4, 1.2, 5, 0.9, 0.8), scale, [0, -4.8, -1], 0, null, kn);
    for (const x of [-1.4, 0, 1.4])
      mesh(new T.ConeGeometry(0.4, 1.7, 5).rotateX(-1.57), tooth, [x, -5, -4.1], 0, null, kn);
    m.legs.push({ key, s, z, l, kn, down: true, ph: s * z > 0 ? Math.PI : 0 });
    ball(m, key, l, s * 3, 0, 0, 2.7);
    ball(m, key, kn, 0, -3, 0, 2.5);
  }
  // the head, and jaws that open
  const h = (m.at.WHEEL = group(B, 0, 0.6, -13));
  mesh(ellipse(4.6, 2.9, 5), scale, [0, 0.2, -1.6], 0, null, h);
  m.top = group(h, 0, 0.4, -4);
  mesh(
    new T.CylinderGeometry(2, 4, 13, 10).rotateX(-Math.PI / 2).scale(1, 0.46, 1),
    scale,
    [0, 0.4, -6],
    0,
    null,
    m.top,
  );
  mesh(ellipse(2.3, 1.2, 1.9), scale, [0, 0.7, -12.4], 0, null, m.top);
  m.jaw = group(h, 0, -1, -3.4);
  mesh(
    new T.CylinderGeometry(1.8, 3.7, 13, 10).rotateX(-Math.PI / 2).scale(1, 0.3, 1),
    gut,
    [0, -0.3, -6.2],
    0,
    null,
    m.jaw,
  );
  // a steel jaw, on one side. Somebody has been in there before you
  mesh(tg(0.7, 1.6, 9, 0.9, 0.8), f, [3, -0.3, -5.6], 0, null, m.jaw).rotation.y = 0.14;
  mesh(tg(0.8, 0.4, 7), pk, [3.2, 0.5, -5.6], 0, null, m.jaw).rotation.y = 0.14;
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 1]) {
      const z = -1.5 - i * 1.3,
        w = 3.3 - i * 0.18;
      mesh(new T.ConeGeometry(0.34, 1.5 + (i % 3) * 0.4, 5), tooth, [s * w, 1, z], 0, null, m.jaw);
      mesh(
        new T.ConeGeometry(0.34, 1.6 + ((i + 1) % 3) * 0.4, 5).rotateX(Math.PI),
        tooth,
        [s * (w + 0.1), -0.9, z - 0.7],
        0,
        null,
        m.top,
      );
    }
  for (const s of [-1, 1]) {
    mesh(ellipse(1.2, 1.2, 1.4), scale, [s * 2.3, 2.9, -2.6], 0, null, h);
    mesh(ellipse(0.62, 0.62, 0.62), amber, [s * 2.6, 3.2, -3.5], 0, null, h);
  }
  // down its throat is its weak spot, and it only shows when it opens its mouth
  m.vent = group(h, 0, 0, -5);
  mesh(ellipse(2.4, 1, 4), throat, null, 0, null, m.vent);
  // what grinds: the middle of the jaws
  m.wheel = group(h, 0, 0, -9);
  ball(m, 'WHEEL', h, 0, 0.6, -2, 4.4);
  ball(m, 'WHEEL', m.top, 0, 0.6, -6.4, 3.2);
  ball(m, 'WHEEL', m.top, 0, 0.6, -11, 2.4);
  // the tail, in pieces, each on the end of the last
  m.tail = [];
  let par = B;
  for (let i = 0; i < 7; i++) {
    const t = group(par, 0, i ? 0 : 0.2, i ? 4.4 : 11.5),
      w = 4.4 - i * 0.55;
    mesh(
      new T.CylinderGeometry(w * 0.86, w, 4.8, 12).rotateX(-Math.PI / 2).scale(0.85, 0.82, 1),
      scale,
      [0, 0, 2.2],
      0,
      null,
      t,
    );
    for (const z of [0.8, 3])
      for (const s of i < 4 ? [-1, 1] : [0])
        mesh(new T.ConeGeometry(0.55, 2.4, 4), scale, [s * w * 0.4, w * 0.8 + 0.5, z], 0.8, null, t);
    if (!i) m.at.TAIL = t;
    m.tail.push(t);
    par = t;
    if (i % 2) ball(m, 'TAIL', t, 0, 0, 2, w + 0.5);
  }
  // plates, riveted on each side
  for (const [k, s] of [
    ['PL', -1],
    ['PR', 1],
  ]) {
    const q = (m.at[k] = group(B, s * 5.6, 1.6, 0));
    q.rotation.z = -s * 0.75;
    for (let i = 0; i < 3; i++) {
      mesh(tg(1, 5, 5.6, 1, 0.94), f, [0, 0, -6 + i * 6], 0, null, q);
      mesh(tg(1.2, 0.6, 5.6), pk, [0, 2.2, -6 + i * 6], 0, null, q);
      for (const y of [-1.6, 1.2])
        mesh(ellipse(0.35, 0.35, 0.35), pale, [s * 0.6, y, -4.2 + i * 6], 0, null, q);
    }
    ball(m, k, q, 0, 0, -4.5, 3.4);
    ball(m, k, q, 0, 0, 4.5, 3.4);
  }
  // the mortar: three glass barrels from the laboratory
  const t = (m.at.SLING = group(B, 0, 4.4, 3.6));
  mesh(new T.CylinderGeometry(3, 3.4, 1.6, 14), f, null, 0, null, t);
  for (const x of [-1.7, 0, 1.7]) {
    const b = group(t, x, 2.6, x ? 0 : -0.8);
    b.rotation.x = -0.4;
    mesh(new T.CylinderGeometry(0.85, 0.85, 4.6, 12), vat, null, 0, null, b);
    for (const y of [-2, 0, 2]) mesh(new T.CylinderGeometry(1, 1, 0.5, 12), f, [0, y, 0], 0, null, b);
  }
  mesh(new T.TorusGeometry(3.3, 0.35, 6, 20).rotateX(1.57), pk, [0, 0.7, 0], 0, null, t);
  ball(m, 'SLING', t, 0, 2, 0, 3.1);
  ball(m, 'CT', B, 0, 0, -5, 5.6);
  ball(m, 'CT', B, 0, 0, 2, 5.8);
  ball(m, 'CT', B, 0, 0, 8.5, 5);
  ball(m, 'CT', m.vent, 0, 0, -1.4, 0.1, true);
  m.throat = m.hs.at(-1);
  m.hs.unshift(
    m.hs.splice(
      m.hs.findIndex(q => q.sec === 'CT'),
      1,
    )[0],
  );
  m.gape = 0;
  m.disc.scale.set(12, 1, 24);
  return m;
};
const crocPose = (m, dt) => {
  m.ph += ((m.v / 6) * dt + Math.abs(m.turning || 0) * dt) * 1.2;
  const stp = clamp(Math.abs(m.v) / 3 + Math.abs(m.turning || 0) * 0.6, 0, 1),
    wet = m.p.y < -3,
    lean = m.legs.reduce((a, l) => a + (m.hp[l.key] > 0 ? l.s : 0), 0),
    k = 1 - Math.exp(-dt * 7),
    rush = m.lunge != null;
  m.sink = lerp(m.sink || 0, m.down ? 1 : 0, 1 - Math.exp(-dt * 3));
  // in deep water only its eyes and back are above it
  m.low = lerp(m.low || 0, wet && !rush ? 1 : 0, 1 - Math.exp(-dt * 2));
  m.hip.position.y = 7 - m.sink * 3 - m.low * 1.6 + Math.sin(m.ph * 2) * 0.25 * stp;
  m.hip.rotation.y = Math.sin(m.ph) * 0.07 * stp;
  m.hip.rotation.x = lerp(m.hip.rotation.x, rush && m.lunge > m.boss.lunge.warn ? 0.1 : 0, k);
  m.hip.rotation.z = lerp(m.hip.rotation.z, clamp(lean * 0.05, -0.14, 0.14), dt * 2);
  // it opens its mouth before it rushes, and gasps once it is down
  m.gape = lerp(
    m.gape,
    rush ? 1 : m.down ? 0.55 + 0.25 * Math.sin(game.time * 3) : m.cd.chew > 0 && m.near ? 0.5 : 0.08,
    k,
  );
  m.top.rotation.x = m.gape * 0.5;
  m.jaw.rotation.x = -m.gape * 0.42;
  m.throat.r = m.gape > 0.45 ? 3 : 0.1;
  for (const l of m.legs) {
    if (m.hp[l.key] <= 0) continue;
    const q = m.ph + l.ph,
      dn = Math.sin(q) > 0;
    l.kn.position.y = Math.max(0, -Math.sin(q)) * 2.2 * stp + m.sink * 2.6;
    l.kn.position.z = Math.cos(q) * 2.6 * stp;
    if (dn && !l.down && stp > 0.3) {
      l.kn.getWorldPosition(spot);
      if (wet) splash(spot.x, spot.z, 1.2);
      else for (let i = 0; i < 4; i++) emit(smoke, spot.x, m.p.y + 0.5, spot.z, 9, 2, 2, 1.1, 2);
      const d = spot.distanceTo(game.pos);
      game.shake = Math.max(game.shake, 0.3 * clamp(1 - d / 120, 0, 1));
      snd.step(m, d * 0.5);
    }
    l.down = dn;
  }
  // the tail follows, and swings when it is angry
  const swing = m.stamp != null ? m.stamp / m.boss.stomp.warn : 0;
  if (m.hp.TAIL > 0 && m.alive)
    m.tail.forEach(
      (t, i) =>
        (t.rotation.y = Math.sin(game.time * (wet ? 2.6 : 1.3) - i * 0.6) * (wet ? 0.17 : 0.1) + swing * 0.3),
    );
};
const POSE = { devil: devilPose, fox: foxPose, bilby: bilbyPose, mole: molePose, croc: crocPose };
const poseGiant = (m, dt) => {
  m.root.position.copy(m.p);
  m.root.rotation.y = m.yaw;
  POSE[m.kind](m, dt);
  m.g = Math.max(terrain(m.p.x, m.p.z), 0);
  m.disc.position.set(m.p.x, m.g + 0.35, m.p.z);
  m.disc.rotation.y = m.yaw;
  m.disc.visible =
    m.alive && (m.kind === 'fox' || !game.shaded) && (m.kind === 'fox' || m.p.y > -1) && !(m.dive > 0.2);
  m.root.updateMatrixWorld(true);
  for (const h of m.hs) h.n.localToWorld(h.w.copy(h.o));
};
const spot = V(0, 0, 0);
const GIANT = { devil, fox, bilby, mole, croc };

export { GIANT, hot, poseGiant };
