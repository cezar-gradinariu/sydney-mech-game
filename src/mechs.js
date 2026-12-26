// Builds every mech, and animates the walk.
import * as T from 'three';
import { R1, V, clamp, wrap } from './core.js';
import { game } from './state.js';
import { ARMOUR, KIND, PLATE, SEC } from './balance.js';
import { C, ink, scene } from './ink.js';
import { mesh } from './geometry.js';
import { emit, smoke, splash } from './effects.js';
import { snd } from './sound.js';
import { counterOn, gunOn, rackOn } from './weapon-models.js';

/* ---------- building a mech: original machines, named for the locals ---------- */
const FL = (c, id, lo = 0.5, hi = 0.92, i = 0.34) => ink({ c: C(c), id, lo, hi, ink: i, flat: 1 });
const mats = {
  frame: FL('#2b2b2b', 0.95, 0.6, 0.95, 0.4),
  mine: FL('#6d8f76', 0.45, 0.45, 0.9, 0.3),
  mineD: FL('#486a53', 0.5, 0.5, 0.92, 0.36),
  mineG: FL('#7d7d7d', 0.3, 0.3, 0.8, 0.28),
  mineL: FL('#b9b9b9', 0.25, 0.18, 0.7, 0.2),
  foe: FL('#4b4b4b', 0.7, 0.45, 0.9, 0.35),
  foeL: FL('#8d8d8d', 0.4, 0.3, 0.8, 0.28),
  pink: FL('#df6189', 0.55, 0.65, 0.95, 0.15),
  flare: FL('#e2932f', 0.5, 0.65, 0.95, 0.15),
  glass: FL('#d9487a', 0.1, 0.75, 1, 0.05),
};
// machines show up in thermal sight, joints and barrels a little less
for (const k in mats) mats[k].uniforms.uHot.value = k === 'frame' ? 0.45 : 0.85;
// box with a tapered top, plus an optional forward slide of the top face
const tg = (w, h, d, tx = 1, tz = 1, sl = 0) => {
  const g = new T.BoxGeometry(w, h, d),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * tx, p.getY(i), p.getZ(i) * tz + sl);
  return g;
};
const cyl = (r, l, r2 = r) => new T.CylinderGeometry(r2, r, l, 9).rotateX(-Math.PI / 2);
const discG = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
  discM = ink({ c: C('#1c1c1c'), lo: 0.55, hi: 0.6, ink: 0.2, soft: 1 });
// `lo` is what's fitted, and `ar` the armour steps chosen for each section
const mk = (kind, lo = KIND[kind].def, bay, ar) => {
  const K = KIND[kind],
    wag = kind === 'wagtail',
    bun = kind === 'bunyip',
    a = wag ? mats.mineL : bun ? mats.mineD : K.mine ? mats.mine : mats.foe,
    b = wag ? mats.mine : bun ? mats.mineG : K.mine ? mats.mineL : mats.foeL,
    f = mats.frame,
    pk = mats.pink,
    W = K.w;
  const root = new T.Group(),
    hip = new T.Group(),
    torso = new T.Group();
  root.scale.setScalar(K.sc);
  root.add(hip);
  hip.add(torso);
  torso.position.y = 1.5;
  scene.add(root);
  const m = {
    kind,
    K,
    root,
    hip,
    torso,
    p: V(0, 0, 0),
    yaw: 0,
    ty: 0,
    pitch: 0,
    v: 0,
    vy: 0,
    air: false,
    ph: 0,
    fuel: 1,
    heat: 0,
    cd: { cannon: 0, flak: 0, laser: 0, missile: 0, RA: 0, LA: 0, LT: 0, RT: 0, fl: 0, ams: 0 },
    cm: (K.mine ? lo.CM : K.cm) || 'none',
    sl: K.mine ? { ...lo } : null,
    pods: {},
    wg: {},
    hp: {},
    max: {},
    legs: [],
    arms: {},
    alive: true,
    hs: [],
  };
  for (const s of SEC) m.hp[s] = m.max[s] = ARMOUR[s] * K.hp * (1 + (ar?.[s] || 0) * PLATE.step);
  mesh(tg(3.2 * W, 1.7, 2.4, 0.8, 0.9), f, [0, 0, 0], 0, null, hip);
  mesh(new T.CylinderGeometry(1.1, 1.3, 1.2, 10), f, [0, 1.1, 0], 0, null, hip);
  for (const s of [-1, 1]) {
    const h = new T.Group(),
      kn = new T.Group(),
      an = new T.Group();
    h.position.set(s * 1.95 * W, -0.1, 0);
    kn.position.y = -3.5;
    an.position.y = -3.6;
    hip.add(h);
    h.add(kn);
    kn.add(an);
    mesh(new T.SphereGeometry(0.95, 10, 8), f, null, 0, null, h);
    mesh(tg(1.5, 3.1, 1.9, 1.15, 1.1), a, [s * 0.15, -1.8, -0.05], 0, null, h);
    mesh(tg(1.7, 1.3, 0.5, 0.8), b, [s * 0.15, -1.6, -1.15], 0, null, h);
    mesh(new T.CylinderGeometry(0.75, 0.75, 1.7, 10).rotateZ(Math.PI / 2), f, null, 0, null, kn);
    mesh(tg(1.35, 3.1, 1.7, 1.25, 1.25), b, [0, -1.9, 0], 0, null, kn);
    mesh(tg(1.55, 2.3, 0.7, 0.7), a, [0, -1.55, -1], 0, null, kn);
    mesh(cyl(0.17, 2.4), f, [s * 0.5, -1.7, 1.1], 0, null, kn).rotation.x = Math.PI / 2;
    mesh(tg(2, 0.75, 3.1, 0.75, 0.7, 0.2), f, [0, -0.32, -0.25], 0, null, an);
    for (const q of [-0.6, 0.6]) mesh(tg(0.75, 0.6, 1.5, 0.7, 0.5, 0.3), a, [q, -0.4, -2.1], 0, null, an);
    mesh(tg(0.9, 0.5, 1, 0.7), a, [0, -0.42, 1.6], 0, null, an);
    if (wag) h.scale.x = 0.62;
    m.legs.push({ s, h, kn, an, key: s < 0 ? 'LL' : 'RL', down: true });
  }
  // torso: nose, flanks, collar, vents
  const T1 = torso;
  const hump = kind === 'cassowary',
    liz = kind === 'goanna',
    mag = kind === 'magpie';
  mesh(
    wag ? tg(1.9, 2.1, 6.2, 0.7, 0.62, 0.2) : tg(2.7 * W, 3.1, liz ? 5 : 3.7, 0.85, 0.8, 0.1),
    a,
    [0, wag ? 1.9 : 1.7, wag ? -0.9 : -0.1],
    0,
    null,
    T1,
  );
  mesh(
    wag ? tg(1.2, 1.1, 2.2, 0.6, 0.3, 0.6) : tg(2.1 * W, 1.7, 1.7, 0.7, 0.55, 0.35),
    b,
    [0, wag ? 1.45 : 1.35, wag ? -4.6 : liz ? -3.1 : -2.3],
    0,
    null,
    T1,
  );
  mesh(
    tg(1.5 * W, 1, 1.6, 0.62, 0.6, 0.4),
    mats.glass,
    [0, 2.75, wag ? -2.9 : liz ? -2.7 : -1.75],
    0,
    null,
    T1,
  );
  mesh(tg(1.8 * W, 0.25, 1.9, 0.9, 0.9), f, [0, 3.32, wag ? -2.2 : liz ? -2.3 : -1.35], 0, null, T1);
  const side = {};
  for (const s of [-1, 1]) {
    const g = new T.Group();
    T1.add(g);
    side[s] = g;
    mesh(
      wag ? tg(0.95, 1.5, 3, 0.8, 0.7, 0.3) : tg(1.9 * W, 2.8, 3.3, 0.8, 0.75, 0.15),
      K.mine ? b : a,
      [s * 2.15 * W, 1.9, 0.1],
      0,
      null,
      g,
    );
    mesh(tg(1.1, 0.35, 1.3), f, [s * 2.15 * W, 1.9, -1.75], 0, null, g);
    mesh(tg(1.1, 0.35, 1.3), f, [s * 2.15 * W, 1.2, -1.75], 0, null, g);
    mesh(tg(1.2, 2.2, 1), f, [s * 1.1, 1.9, 2.2], 0, null, g);
    mesh(cyl(0.42, 0.9, 0.55), f, [s * 1.1, 0.8, 2.6], 0, null, g).rotation.x = 0.9;
  }
  mesh(cyl(0.09, 3.4), f, [1.1 * W, 4.6, 1.4], 0, null, T1).rotation.x = Math.PI / 2;
  if (hump) {
    mesh(tg(0.55, 2.3, 3, 0.5, 0.4, 0.5), pk, [0, 4.4, -0.4], 0, null, T1);
  }
  if (mag) {
    mesh(tg(0.7, 0.6, 2.6, 0.5, 0.3, -0.6), pk, [0, 1.3, -3.6], 0, null, T1);
  }
  if (liz) {
    for (let i = 0; i < 4; i++)
      mesh(
        tg(0.35, 1.3 - i * 0.2, 0.8, 0.4, 0.4, 0.2),
        pk,
        [0, 3.8 - i * 0.12, -0.6 + i * 1.05],
        0,
        null,
        T1,
      );
  }
  if (wag) {
    for (let i = -1; i < 2; i++) {
      const q = mesh(tg(0.55, 0.16, 4.4, 1, 1), i ? b : f, [i * 0.75, 1.9, 4.2], 0, null, T1);
      q.rotation.y = i * 0.2;
      q.rotation.x = 0.22;
    }
    mesh(tg(0.55, 0.5, 2.4, 0.4, 0.3, -0.5), f, [0, 1.5, -5.7], 0, null, T1);
    for (const q of [-1, 1]) {
      const w = mesh(tg(0.18, 1.5, 1.7, 1, 0.4, 0.5), b, [q * 1.5, 4, 0.7], 0, null, T1);
      w.rotation.z = -q * 0.35;
    }
  }
  if (bun) {
    mesh(tg(5.6, 1.9, 3.8, 0.72, 0.7, 0.2), a, [0, 4.1, 1.1], 0, null, T1);
    mesh(tg(4.4, 1, 2.2, 0.8, 0.7), b, [0, 0.2, -1.5], 0, null, T1);
    for (let i = -2; i < 3; i++) mesh(tg(0.3, 1.25, 0.4), f, [i * 0.55, 1.1, -3.35], 0, null, T1);
    for (const q of [-1, 1]) {
      mesh(new T.CylinderGeometry(0.42, 0.5, 3, 9), f, [q * 1.5, 5.6, 2.4], 0, null, T1);
      const t = mesh(new T.ConeGeometry(0.3, 1.7, 7), mats.mineL, [q * 1.45, 1.5, -3.7], 0, null, T1);
      t.rotation.x = -1.9;
    }
  }
  // player weapons are bolted on by loadout; each returns where its shots leave
  const armGun = (e, w, sec) => {
    const g = new T.Group();
    e.add(g);
    m.wg[sec] = g;
    return gunOn(g, w, a, b, bay);
  };
  const podOn = (s, par, w, sec) => {
    const g = new T.Group();
    g.position.set(s * 2.3 * W, w === 'swarm' ? 4.4 : 4.1, 0.1);
    par.add(g);
    const mz = new T.Object3D();
    mz.position.z = rackOn(g, w, a, b, bay);
    g.add(mz);
    m.pods[sec] = { g, mz };
  };
  // missile pods
  const pod = (s, par) => {
    const g = new T.Group();
    g.position.set(s * 2.3 * W, 4.1, 0.1);
    par.add(g);
    mesh(tg(2.3, 1.9, 3, 0.95, 0.9), a, null, 0, null, g);
    mesh(tg(2, 1.6, 0.2), f, [0, 0, -1.6], 0, null, g);
    for (let i = 0; i < 6; i++)
      mesh(cyl(0.24, 0.3), pk, [((i % 3) - 1) * 0.62, i > 2 ? 0.38 : -0.38, -1.7], 0, null, g);
    return g;
  };
  if (liz || hump) m.pod = pod(-1, side[-1]);
  if (liz) pod(1, side[1]);
  if (K.mine) {
    podOn(-1, side[-1], lo.LT, 'LT');
    if (lo.RT) podOn(1, side[1], lo.RT, 'RT');
    else mesh(tg(1.6 * W, 1, 1.8, 0.7), b, [2.15 * W, 3.7, 0], 0, null, side[1]);
  }
  m.side = side;
  // countermeasures ride on the back, clear of the vents
  m.cmg = new T.Group();
  m.cmg.position.set(0, wag ? 3.3 : bun ? 5.4 : 3.7, wag ? 1.4 : bun ? 2.6 : 2.1);
  T1.add(m.cmg);
  m.cmz = new T.Object3D();
  m.cmz.position.set(0, 1.2, 0);
  m.cmg.add(m.cmz);
  counterOn(m.cmg, m.cm, a, bay);
  for (const s of [-1, 1]) {
    const g = new T.Group();
    g.position.set(s * (3.35 * W + 0.5), 2.6, 0);
    T1.add(g);
    mesh(new T.SphereGeometry(0.95, 10, 8), f, null, 0, null, g);
    mesh(
      bun
        ? tg(2.9, 2.3, 3.4, 0.7, 0.75)
        : wag
          ? tg(1.1, 1.1, 2.1, 0.7, 0.7, 0.3)
          : tg(1.9, 1.7, 2.3, 0.75, 0.8),
      wag ? b : bun ? a : K.mine ? mats.mine : pk,
      [s * 0.35, 0.55, 0],
      0,
      null,
      g,
    );
    mesh(tg(1.1, 2, 1.3), f, [s * 0.35, -1.2, 0], 0, null, g);
    const e = new T.Group();
    e.position.set(s * 0.35, -2, 0);
    g.add(e);
    const z = s > 0 && !mag ? -1 : -0.4;
    mesh(tg(1.6, 1.5, 3.3, 0.85, 0.9), b, [0, 0, -0.9], 0, null, e);
    const mz = new T.Object3D();
    e.add(mz);
    if (wag) e.scale.setScalar(0.8);
    if (K.mine) mz.position.set(0, 0.1, armGun(e, lo[s < 0 ? 'LA' : 'RA'], s < 0 ? 'LA' : 'RA'));
    else if (s > 0 && !mag && !liz) {
      const ac = new T.Group();
      e.add(ac);
      mesh(cyl(0.36, 4.2), f, [0, 0.1, -3.8], 0, null, ac);
      mesh(cyl(0.52, 0.9), f, [0, 0.1, -5.6], 0, null, ac);
      mesh(tg(0.8, 1.2, 1.4), a, [0, -1.1, -0.8], 0, null, ac);
      mz.position.set(0, 0.1, -6.2);
    } else {
      mesh(cyl(0.3, 2.4), f, [-0.36, 0.1, -3.4], 0, null, e);
      mesh(cyl(0.3, 2.4), f, [0.36, 0.1, -3.4], 0, null, e);
      mesh(tg(1.5, 0.45, 0.5), pk, [0, 0.1, -4.4], 0, null, e);
      mz.position.set(0, 0.1, -4.9);
    }
    m.arms[s < 0 ? 'LA' : 'RA'] = { g, e, mz, home: g.position.clone() };
  }
  const H1 = (sec, n, x, y, z, r) => m.hs.push({ sec, n, o: V(x, y, z), r: r * K.sc, w: V(0, 0, 0) });
  H1('CT', torso, 0, 1.8, -0.6, 2.1);
  H1('LT', torso, -2.5 * W, 2.4, 0, 1.8);
  H1('RT', torso, 2.5 * W, 2.4, 0, 1.8);
  H1('LA', m.arms.LA.g, 0, -1.4, -1, 1.6);
  H1('RA', m.arms.RA.g, 0, -1.4, -1, 1.6);
  for (const l of m.legs) {
    H1(l.key, l.h, 0, -1.8, 0, 1.4);
    H1(l.key, l.kn, 0, -1.9, 0, 1.4);
  }
  m.disc = mesh(discG, discM, null, 0, [5 * K.sc, 1, 4.4 * K.sc]);
  return m;
};
const free = m => {
  scene.remove(m.root, m.disc);
  m.gone = true;
};
// two-bone leg solver; feet plant and push
const legIK = (l, fwdz, up, knee) => {
  const f = fwdz,
    d = Math.max(1, up),
    L1 = 3.5,
    L2 = 3.6,
    D = Math.min(Math.hypot(f, d), L1 + L2 - 0.02),
    a = Math.atan2(f, d),
    c1 = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)),
    c2 = Math.acos(clamp((L2 * L2 + D * D - L1 * L1) / (2 * L2 * D), -1, 1)),
    th = a + knee * c1,
    sh = a - knee * c2;
  l.h.rotation.x = th;
  l.kn.rotation.x = sh - th;
  l.an.rotation.x = -sh;
};
const pose = (m, dt) => {
  const K = m.K,
    sc = K.sc;
  m.root.position.copy(m.p);
  m.root.rotation.y = m.yaw;
  const S1 = 2.5,
    mv = clamp(Math.abs(m.v) / 6, 0, 1);
  m.ph += (m.v / sc / S1) * dt + (mv < 0.05 && Math.abs(m.turning || 0) > 0.1 ? dt * 4 : 0);
  const stp = Math.max(mv, Math.abs(m.turning || 0) * 0.35);
  const bob = Math.abs(Math.sin(m.ph)) * 0.35 * stp,
    crouch = m.air ? 0.5 : m.land || 0;
  m.land = Math.max(0, (m.land || 0) - dt * 4);
  const hh = 7.15 - bob - crouch * 1.3;
  m.hip.position.y = hh;
  for (const l of m.legs) {
    const q = m.ph + (l.s > 0 ? Math.PI : 0),
      z = Math.cos(q) * S1 * stp * 0.9,
      lift = Math.max(0, -Math.sin(q)) * 1.9 * stp;
    const dead = m.hp[l.key] <= 0;
    legIK(l, m.air ? -0.6 : z, hh - 0.9 - (m.air ? -0.2 : lift * (dead ? 0.25 : 1)), K.knee);
    const dn = Math.sin(q) > 0;
    if (dn && !l.down && !m.air && stp > 0.3) foot(m, l);
    l.down = dn;
  }
  m.torso.rotation.y = wrap(m.ty - m.yaw);
  m.torso.rotation.z = Math.sin(m.ph) * 0.025 * stp;
  for (const k in m.arms) m.arms[k].e.rotation.x = m.pitch;
  const wet = m.p.y < -0.6;
  m.disc.visible = !wet && m.alive;
  m.disc.position.set(m.p.x, (m.g ?? m.p.y) + 0.3, m.p.z);
  m.disc.scale.setScalar(5 * sc * (m.air ? 0.7 : 1));
  m.root.updateMatrixWorld(true);
  for (const h of m.hs) h.n.localToWorld(h.w.copy(h.o));
};
const foot = (m, l) => {
  const s = l.s * 2 * m.K.sc,
    x = m.p.x + Math.cos(m.yaw) * s,
    z = m.p.z - Math.sin(m.yaw) * s;
  if (m.p.y < -0.6) splash(x, z, 1.1 * m.K.sc);
  else for (let i = 0; i < 2; i++) emit(smoke, x + R1(), m.p.y + 0.5, z + R1(), 5, 1, 0.8 * m.K.sc, 0.7, 1);
  const d = Math.hypot(m.p.x - game.pos.x, m.p.z - game.pos.z);
  if (m === game.me) game.shake = Math.max(game.shake, 0.13);
  snd.step(m, d);
};

export { FL, cyl, free, mats, mk, pose, tg };
