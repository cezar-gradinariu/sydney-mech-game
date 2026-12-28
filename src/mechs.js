// Builds every mech, and animates the walk.
import * as T from 'three';
import { R1, V, clamp, wrap } from './core.js';
import { game } from './state.js';
import { ARMOUR, ENGINE, KIND, PILOT, PLATE, PLATING, ROTOR, SEC, TURRET, WP } from './balance.js';
import { C, ink, own, scene } from './ink.js';
import { CHASSIS, trim } from './chassis.js';
import { mesh } from './geometry.js';
import { emit, smoke, splash } from './effects.js';
import { snd } from './sound.js';
import { counterOn, gunOn, rackOn } from './weapon-models.js';

/* ---------- building a mech: original machines, named for the locals ---------- */
const FL = (c, id, lo = 0.5, hi = 0.92, i = 0.34) => ink({ c: C(c), id, lo, hi, ink: i, flat: 1, mech: 1 });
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
// the main paint of a mech
const paint = k =>
  CHASSIS[k]
    ? mats[CHASSIS[k].a]
    : { wagtail: mats.mineL, bunyip: mats.mineD }[k] || (KIND[k].mine ? mats.mine : mats.foe);
// a mech that can hide has paint of its own, which can take on the colours of the land
const ownPaint = m => {
  const had = new Map();
  m.uHide = { value: 0 };
  m.root.traverse(o => {
    if (!o.isMesh) return;
    if (!had.has(o.material)) had.set(o.material, own(o.material, { uHide: m.uHide }));
    o.material = had.get(o.material);
  });
};
// `lo` is what's fitted, `ar` the armour steps chosen for each section, and `inside` the engine, plating and extras
const mk = (kind, lo = KIND[kind].def || KIND[kind].fits[0], bay, ar, inside) => {
  const K = KIND[kind],
    { eng, pl, mod } = inside || { eng: K.eng, pl: 'none', mod: lo.kit || K.mod || {} },
    wag = kind === 'wagtail',
    bun = kind === 'bunyip',
    // the later mechs say how they're built, the first ones are drawn here
    X = CHASSIS[kind],
    a = X ? mats[X.a] : paint(kind),
    b = X ? mats[X.b] : wag ? mats.mine : bun ? mats.mineG : K.mine ? mats.mineL : mats.foeL,
    f = mats.frame,
    pk = mats.pink,
    W = K.w,
    // a shape is told as the numbers for a tapered box, or as a function that makes it
    cast = (q, s) => (typeof q === 'function' ? q(s) : tg(...q)),
    // how long the legs are
    L = K.leg || 1;
  const root = new T.Group(),
    hip = new T.Group(),
    torso = new T.Group();
  root.scale.setScalar(K.sc);
  root.add(hip);
  hip.add(torso);
  torso.position.y = X?.waist ?? 1.5;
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
    cd: { RA: 0, LA: 0, LT: 0, RT: 0, fl: 0, ams: 0 },
    cm: (K.mine ? lo.CM : lo.cm || K.cm) || 'none',
    // what is in each mount. `fit` is how an enemy wants to use it
    sl: Object.fromEntries(['RA', 'LA', 'LT', 'RT'].map(k => [k, lo[k] || 'none'])),
    fit: K.mine ? null : lo,
    // your actuators are added in hangar.js
    act: K.mine ? null : PILOT.nimble,
    engine: K.mine ? ENGINE[eng] : null,
    mod,
    pods: {},
    wg: {},
    hp: {},
    max: {},
    legs: [],
    arms: {},
    alive: true,
    hs: [],
  };
  for (const s of SEC)
    m.hp[s] = m.max[s] = ARMOUR[s] * K.hp * (1 + (ar?.[s] || 0) * PLATE.step) * PLATING[pl].k;
  const put = (g, c, at, to, turn) => {
    const o = mesh(g, mats[c], at, 0, null, to);
    if (turn) o.rotation.set(...turn);
    return o;
  };
  if (X?.hips) X.hips(put, hip);
  else {
    mesh(tg(3.2 * W, 1.7, 2.4, 0.8, 0.9), f, [0, 0, 0], 0, null, hip);
    mesh(new T.CylinderGeometry(1.1, 1.3, 1.2, 10), f, [0, 1.1, 0], 0, null, hip);
  }
  for (const s of [-1, 1]) {
    if (X?.limb) {
      m.legs.push({ ...X.limb(put, hip, s), s, key: s < 0 ? 'LL' : 'RL', down: true });
      continue;
    }
    const h = new T.Group(),
      kn = new T.Group(),
      an = new T.Group();
    h.position.set(s * 1.95 * W, -0.1, 0);
    kn.position.y = -3.5 * L;
    an.position.y = -3.6 * L;
    hip.add(h);
    h.add(kn);
    kn.add(an);
    if (X?.legs) {
      X.legs(put, { h, kn, an }, s, L);
      const l = { s, h, kn, an, key: s < 0 ? 'LL' : 'RL', down: true };
      l.rams = rig(X.rams(L), l, s * 0.2);
      m.legs.push(l);
      continue;
    }
    mesh(new T.SphereGeometry(0.95, 10, 8), f, null, 0, null, h);
    mesh(tg(1.5, 3.1 * L, 1.9, 1.15, 1.1), a, [s * 0.15, -1.8 * L, -0.05], 0, null, h);
    mesh(tg(1.7, 1.3 * L, 0.5, 0.8), b, [s * 0.15, -1.6 * L, -1.15], 0, null, h);
    mesh(new T.CylinderGeometry(0.75, 0.75, 1.7, 10).rotateZ(Math.PI / 2), f, null, 0, null, kn);
    mesh(tg(1.35, 3.1 * L, 1.7, 1.25, 1.25), b, [0, -1.9 * L, 0], 0, null, kn);
    mesh(tg(1.55, 2.3 * L, 0.7, 0.7), a, [0, -1.55 * L, -1], 0, null, kn);
    mesh(cyl(0.17, 2.4 * L), f, [s * 0.5, -1.7 * L, 1.1], 0, null, kn).rotation.x = Math.PI / 2;
    mesh(tg(2, 0.75, 3.1, 0.75, 0.7, 0.2), f, [0, -0.32, -0.25], 0, null, an);
    for (const q of [-0.6, 0.6]) mesh(tg(0.75, 0.6, 1.5, 0.7, 0.5, 0.3), a, [q, -0.4, -2.1], 0, null, an);
    mesh(tg(0.9, 0.5, 1, 0.7), a, [0, -0.42, 1.6], 0, null, an);
    if (wag || X) h.scale.x = X ? X.leg : 0.62;
    m.legs.push({ s, h, kn, an, key: s < 0 ? 'LL' : 'RL', down: true });
  }
  // torso: nose, flanks, collar, vents
  const T1 = torso;
  const hump = kind === 'cassowary',
    liz = kind === 'goanna',
    mag = kind === 'magpie',
    // the windscreen
    [gy, gz] = X ? X.glass : [2.75, wag ? -2.9 : liz ? -2.7 : -1.75];
  mesh(
    X
      ? cast(X.shell[0])
      : wag
        ? tg(1.9, 2.1, 6.2, 0.7, 0.62, 0.2)
        : tg(2.7 * W, 3.1, liz ? 5 : 3.7, 0.85, 0.8, 0.1),
    a,
    X ? [0, X.shell[1], X.shell[2]] : [0, wag ? 1.9 : 1.7, wag ? -0.9 : -0.1],
    0,
    null,
    T1,
  );
  mesh(
    X ? cast(X.nose[0]) : wag ? tg(1.2, 1.1, 2.2, 0.6, 0.3, 0.6) : tg(2.1 * W, 1.7, 1.7, 0.7, 0.55, 0.35),
    b,
    X ? [0, X.nose[1], X.nose[2]] : [0, wag ? 1.45 : 1.35, wag ? -4.6 : liz ? -3.1 : -2.3],
    0,
    null,
    T1,
  );
  mesh(
    X?.visor ? X.visor() : tg(1.5 * W, 1, 1.6, 0.62, 0.6, 0.4),
    mats[X?.visorPaint ?? 'glass'],
    [0, gy, gz],
    0,
    null,
    T1,
  );
  mesh(
    X?.brow ? X.brow() : tg(1.8 * W, 0.25, 1.9, 0.9, 0.9),
    X?.brow ? a : f,
    [0, gy + 0.57, X ? gz + 0.4 : wag ? -2.2 : liz ? -2.3 : -1.35],
    0,
    null,
    T1,
  );
  const side = {};
  for (const s of [-1, 1]) {
    const g = new T.Group();
    T1.add(g);
    side[s] = g;
    mesh(
      X ? cast(X.side, s) : wag ? tg(0.95, 1.5, 3, 0.8, 0.7, 0.3) : tg(1.9 * W, 2.8, 3.3, 0.8, 0.75, 0.15),
      K.mine ? b : a,
      [s * 2.15 * W, 1.9, 0.1],
      0,
      null,
      g,
    );
    if (X?.flank) {
      X.flank(put, g, s);
      continue;
    }
    mesh(tg(1.1, 0.35, 1.3), f, [s * 2.15 * W, 1.9, -1.75], 0, null, g);
    mesh(tg(1.1, 0.35, 1.3), f, [s * 2.15 * W, 1.2, -1.75], 0, null, g);
    mesh(tg(1.2, 2.2, 1), f, [s * 1.1, 1.9, 2.2], 0, null, g);
    mesh(cyl(0.42, 0.9, 0.55), f, [s * 1.1, 0.8, 2.6], 0, null, g).rotation.x = 0.9;
  }
  if (X?.mast) mesh(X.mast(), a, null, 0, null, T1);
  else mesh(cyl(0.09, 3.4), f, [1.1 * W, 4.6, 1.4], 0, null, T1).rotation.x = Math.PI / 2;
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
  if (kind === 'dingo') {
    for (const q of [-1, 1])
      mesh(tg(0.5, 1.5, 0.7, 0.2, 0.3), pk, [q * 0.85, 3.9, -0.6], 0, null, T1).rotation.z = -q * 0.18;
    mesh(tg(0.5, 0.5, 2.6, 0.5, 0.3, 0.6), pk, [0, 2.2, 3.1], 0, null, T1).rotation.x = 0.5;
  }
  if (kind === 'kookaburra') {
    // a heavy bill, and a flat crest
    mesh(tg(0.95, 0.8, 3, 0.7, 0.4, -0.5), pk, [0, 2.1, -3.7], 0, null, T1);
    mesh(tg(1.7, 0.35, 3, 0.8, 0.8), f, [0, 3.75, -0.4], 0, null, T1);
  }
  if (kind === 'frogmouth') {
    // a mouth as wide as its head, under a heavy brow with a tuft on it
    mesh(tg(3.1, 0.55, 2.4, 0.75, 0.6, -0.4), pk, [0, 1.75, -2.9], 0, null, T1);
    mesh(tg(2.9, 0.4, 2, 0.8, 0.7, -0.3), f, [0, 1.25, -2.7], 0, null, T1);
    mesh(tg(3.6, 0.6, 2.2, 0.8, 0.6, -0.3), b, [0, 3.7, -0.9], 0, null, T1);
    for (const q of [-1, 1]) {
      mesh(tg(0.3, 0.9, 0.9, 0.3, 0.4), f, [q * 0.7, 4.2, -1.3], 0, null, T1).rotation.z = -q * 0.4;
      // folded wings, dappled like bark
      for (let i = 0; i < 3; i++)
        mesh(
          tg(0.35, 2.4 - i * 0.4, 1.1, 1, 0.5, 0.3),
          i % 2 ? b : f,
          [q * (2.5 - i * 0.35), 1.7, 1.9 + i * 0.7],
          0,
          null,
          T1,
        );
    }
  }
  if (kind === 'echidna')
    for (let i = 0; i < 11; i++) {
      const t = mesh(
        new T.ConeGeometry(0.24, 2.3, 5),
        i % 3 ? f : pk,
        [((i % 4) - 1.5) * 1.15, 3.7, 0.2 + ((i / 4) | 0) * 1],
        0,
        null,
        T1,
      );
      t.rotation.x = 0.5 + ((i / 4) | 0) * 0.3;
      t.rotation.z = -((i % 4) - 1.5) * 0.25;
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
  if (X) trim(X, mats, T1);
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
  const armGun = (e, w, sec, mz) => {
    const g = new T.Group();
    e.add(g);
    m.wg[sec] = g;
    // some come with a gun of their own, and say where its shots leave
    const own = X?.gun?.(put, g, WP[w].of ?? w, sec, m);
    if (own) return mz.position.set(...own);
    const z = gunOn(g, w, a, b, bay);
    if (X?.twin && (WP[w].of ?? w) === 'cannon') double(g, X.twin);
    mz.position.set(g.position.x, g.position.y + 0.1, g.position.z + z);
  };
  const podOn = (s, par, w, sec) => {
    const g = new T.Group();
    g.position.set(s * 2.3 * W, (WP[w].of ?? w) === 'swarm' ? 4.4 : 4.1, 0.1);
    if (X?.pod) {
      g.position.y = X.pod[0];
      g.position.z = X.pod[1];
      g.scale.setScalar(X.pod[2]);
    }
    par.add(g);
    const mz = new T.Object3D(),
      // some have a place of their own for it
      own = X?.chest?.(put, g, WP[w].of ?? w, s);
    if (own) mz.position.set(...own);
    else mz.position.z = rackOn(g, w, a, b, bay);
    g.add(mz);
    m.pods[sec] = { g, mz };
  };
  if (K.mine) {
    for (const [s, q] of [
      [-1, 'LT'],
      [1, 'RT'],
    ])
      if (lo[q]) podOn(s, side[s], lo[q], q);
      // no mount there, only a cover
      else if (!X?.flank)
        mesh(tg(1.6 * W, 1, 1.8, 0.7), b, [s * 2.15 * W, X ? 3.4 : 3.7, 0], 0, null, side[s]);
  } else if (lo.LT) podOn(-1, side[-1], lo.LT, 'LT');
  m.side = side;
  // what's in the head: long eyes either side of the glass, a box of brains behind, a dish on top
  const hz = X ? gz + 0.25 : wag ? -2.5 : liz ? -2.5 : -1.5,
    head = (m.headg = new T.Group());
  T1.add(head);
  if (mod.HD?.optics)
    for (const q of [-1, 1]) {
      mesh(cyl(0.26, 1.7, 0.2), f, [q * 0.95 * W, 3.05, hz - 0.5], 0, null, head);
      mesh(cyl(0.2, 0.1), mats.glass, [q * 0.95 * W, 3.05, hz - 1.4], 0, null, head);
    }
  if (mod.HD?.computer) mesh(tg(1.1, 0.5, 0.8, 0.8, 0.8), b, [0, 3.65, hz + 0.6], 0, null, head);
  if (mod.HD?.scanner) {
    mesh(new T.CylinderGeometry(0.08, 0.08, 0.9, 6), f, [-0.5, 3.9, hz], 0, null, head);
    mesh(new T.CylinderGeometry(0.62, 0.2, 0.3, 12), b, [-0.5, 4.4, hz], 0, null, head).rotation.x = -1;
  }
  // a mast on the shoulder that jams, and drones folded up in a rack
  for (const [q, s] of [
    ['LT', -1],
    ['RT', 1],
  ]) {
    const at = [s * 2.15 * W, X ? 3.9 : 4.3];
    if (mod[q]?.jammer || mod[q]?.hush) {
      mesh(new T.CylinderGeometry(0.1, 0.16, 2, 6), f, [at[0], at[1] + 0.6, 0.4], 0, null, side[s]);
      for (let i = 0; i < 3; i++)
        mesh(
          tg(1.5 - i * 0.35, 0.12, 0.5),
          mod[q].hush ? mats.mineL : b,
          [at[0], at[1] + 0.5 + i * 0.5, 0.4],
          0,
          null,
          side[s],
        );
    }
    if (mod[q]?.drone) {
      mesh(tg(1.5, 0.5, 2.2, 0.9, 0.9), f, [at[0], at[1], 0.1], 0, null, side[s]);
      for (const z of [-0.5, 0.6])
        mesh(tg(1.1, 0.35, 0.8, 0.7, 0.7), b, [at[0], at[1] + 0.4, z], 0, null, side[s]);
    }
  }
  // heat sinks show as rows of fins
  const fins = (n, par, x, y, z) => {
    for (let i = 0; i < (n || 0) * 2; i++) mesh(tg(1.1, 0.09, 0.6), f, [x, y + i * 0.22, z], 0, null, par);
  };
  for (const s of [-1, 1]) {
    fins(mod[s < 0 ? 'LT' : 'RT']?.sink, side[s], s * 2.15 * W, 1.1, 1.85);
    const l = m.legs.find(q => q.s === s);
    if (l.sh) fins(mod[l.key]?.sink, l.sh, 0, -1.6, 0.3);
    else fins(mod[l.key]?.sink, l.kn, 0, -2.6, 1);
  }
  m.backg = new T.Group();
  T1.add(m.backg);
  fins(mod.CT?.sink, m.backg, 0, 2.2, X ? X.back[1] + 0.4 : wag ? 2.2 : 1.9);
  // countermeasures ride on the back, clear of the vents
  m.cmg = new T.Group();
  if (X) m.cmg.position.set(0, ...X.back);
  else m.cmg.position.set(0, wag ? 3.3 : bun ? 5.4 : 3.7, wag ? 1.4 : bun ? 2.6 : 2.1);
  T1.add(m.cmg);
  m.cmz = new T.Object3D();
  m.cmz.position.set(0, 1.2, 0);
  m.cmg.add(m.cmz);
  counterOn(m.cmg, m.cm, a, bay);
  for (const s of [-1, 1]) {
    const g = new T.Group();
    g.position.set(s * (3.35 * W + 0.5), 2.6, 0);
    T1.add(g);
    if (!X?.fore) mesh(new T.SphereGeometry(0.95, 10, 8), f, null, 0, null, g);
    mesh(
      X
        ? cast(X.pad, s)
        : bun
          ? tg(2.9, 2.3, 3.4, 0.7, 0.75)
          : wag
            ? tg(1.1, 1.1, 2.1, 0.7, 0.7, 0.3)
            : tg(1.9, 1.7, 2.3, 0.75, 0.8),
      X ? a : wag ? b : bun ? a : K.mine ? mats.mine : pk,
      [s * 0.35, 0.55, 0],
      0,
      null,
      g,
    );
    const reach = X?.reach || 0;
    if (!X?.fore) mesh(tg(1.1, 2 + reach, 1.3), f, [s * 0.35, -1.2 - reach / 2, 0], 0, null, g);
    X?.shoulder?.(put, g, s);
    const e = new T.Group();
    e.position.set(s * 0.35, -2 - reach, 0);
    g.add(e);
    const w = m.sl[s < 0 ? 'LA' : 'RA'];
    if (X?.fore) X.fore(put, e, s, WP[w].of ?? w);
    else mesh(tg(1.6, 1.5, 3.3, 0.85, 0.9), b, [0, 0, -0.9], 0, null, e);
    const mz = new T.Object3D();
    e.add(mz);
    if (wag || X) e.scale.setScalar(X ? X.arm : 0.8);
    fins(mod[s < 0 ? 'LA' : 'RA']?.sink, e, 0, 0.8, 0.3);
    armGun(e, w, s < 0 ? 'LA' : 'RA', mz);
    m.arms[s < 0 ? 'LA' : 'RA'] = { g, e, mz, home: g.position.clone() };
  }
  const H1 = (sec, n, x, y, z, r) => m.hs.push({ sec, n, o: V(x, y, z), r: r * K.sc, w: V(0, 0, 0) });
  H1('CT', torso, 0, 1.8, -0.6, 2.1);
  H1('LT', torso, -2.5 * W, 2.4, 0, 1.8);
  H1('RT', torso, 2.5 * W, 2.4, 0, 1.8);
  H1('LA', m.arms.LA.g, 0, -1.4, -1, 1.6);
  H1('RA', m.arms.RA.g, 0, -1.4, -1, 1.6);
  for (const l of m.legs) {
    if (l.sh) {
      H1(l.key, l.h, 0, -1, -0.6, 1.4);
      H1(l.key, l.sh, 0, -1.2, -0.8, 1.4);
      continue;
    }
    H1(l.key, l.h, 0, -1.8 * L, 0, 1.4);
    H1(l.key, l.kn, 0, -1.9 * L, 0, 1.4);
  }
  // the cockpit. It sits in front of the core, so a shot has to come from ahead or above. Only yours has its own armour
  H1(K.mine ? 'HD' : 'CT', torso, 0, gy + 0.2, wag ? -3.3 : gz - 0.5, 0.95);
  m.hs.at(-1).head = true;
  if (K.camo && !bay) ownPaint(m);
  m.disc = mesh(discG, discM, null, 0, [5 * K.sc, 1, 4.4 * K.sc]);
  return m;
};
// a gun that can't walk. It answers to the same names as a mech, so everything that works on one works on it
const mkTurret = type => {
  const D = TURRET[type],
    root = new T.Group(),
    hip = new T.Group(),
    torso = new T.Group(),
    a = mats.foe,
    b = mats.foeL,
    f = mats.frame;
  scene.add(root);
  root.add(hip);
  hip.add(torso);
  const m = {
    kind: type,
    K: { name: D.name, t: 60, sc: 0.9, spd: 0, turn: 0, fixed: true },
    fit: { n: '', range: 400, role: 'fixed' },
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
    sl: { RA: D.RA || 'none', LA: D.LA || 'none', LT: D.LT || 'none', RT: 'none' },
    pods: {},
    wg: {},
    hp: {},
    max: {},
    legs: [],
    arms: {},
    alive: true,
    hs: [],
  };
  for (const s of SEC) m.hp[s] = m.max[s] = D.armour;
  mesh(new T.CylinderGeometry(2.6, 3.2, 1.6, 10), f, [0, 0.8, 0], 0, null, hip);
  torso.position.y = 1.6;
  mesh(tg(4.2, 2.6, 4.6, 0.75, 0.8), a, [0, 1.3, 0.2], 0, null, torso);
  mesh(tg(2.2, 0.5, 2.2, 0.8, 0.8), mats.pink, [0, 2.8, 0.4], 0, null, torso);
  for (const [k, s] of [
    ['LA', -1],
    ['RA', 1],
  ]) {
    if (m.sl[k] === 'none') continue;
    const e = new T.Group(),
      x = m.sl.LA === 'none' ? 0 : s * 1.3;
    e.position.set(x, 1.2, -1);
    torso.add(e);
    const mz = new T.Object3D();
    mz.position.set(0, 0.1, gunOn(e, m.sl[k], a, b));
    e.add(mz);
    m.arms[k] = { g: e, e, mz, home: e.position.clone() };
  }
  if (D.LT) {
    const g = new T.Group(),
      mz = new T.Object3D();
    g.position.set(0, 3.6, 0);
    torso.add(g);
    mz.position.z = rackOn(g, D.LT, a, b);
    g.add(mz);
    m.pods.LT = { g, mz };
  }
  m.hs.push({ sec: 'CT', n: torso, o: V(0, 1.6, 0), r: 2.7, w: V(0, 0, 0) });
  m.disc = new T.Object3D();
  return m;
};
const free = m => {
  scene.remove(m.root, m.disc);
  m.gone = true;
};
// a second barrel under the first, and both moved so that shots still leave from the middle
const double = (g, gap) => {
  for (const o of g.children.filter(q => q.position.z < -3)) {
    const low = new T.Mesh(o.geometry, o.material);
    low.position.copy(o.position);
    low.position.y -= gap / 2;
    o.position.y += gap / 2;
    // in the bay it flies out with the first
    if (o.userData.ex) Object.assign(low.userData, o.userData, { ex: o.userData.ex.clone() });
    g.add(low);
  }
};
/* ---------- rams: a barrel on one bone and a rod on the next, each always pointing at the other's end ---------- */
const BORE = 0.62;
const rig = (list, l, x) =>
  list.map(([p, [ay, az], c, [by, bz], barrel, rod, r]) => {
    const A = new T.Group(),
      B = new T.Group();
    A.position.set(x, ay, az);
    B.position.set(x, by, bz);
    l[p].add(A);
    l[c].add(B);
    // both point along their own -z
    mesh(cyl(r, barrel), mats.mineG, [0, 0, -barrel / 2], 0, null, A);
    mesh(cyl(r * 1.25, 0.18), mats.frame, [0, 0, -barrel + 0.09], 0, null, A);
    mesh(new T.BoxGeometry(r * 3.4, r * 2, r * 2), mats.frame, null, 0, null, A);
    mesh(cyl(r * BORE, rod), mats.mineL, [0, 0, -rod / 2], 0, null, B);
    mesh(new T.BoxGeometry(r * 3.4, r * 1.7, r * 1.7), mats.frame, null, 0, null, B);
    return { A, B, bone: l[c], barrel, rod, now: 0 };
  });
// everything about a leg turns round x alone, so an angle in that plane is all it takes
const pushRams = l => {
  for (const q of l.rams) {
    const a = q.bone.rotation.x,
      s = Math.sin(a),
      c = Math.cos(a),
      y = q.bone.position.y + q.B.position.y * c - q.B.position.z * s - q.A.position.y,
      z = q.bone.position.z + q.B.position.y * s + q.B.position.z * c - q.A.position.z,
      turn = Math.atan2(y, -z);
    q.now = Math.hypot(y, z);
    q.A.rotation.x = turn;
    q.B.rotation.x = turn + Math.PI - a;
  }
};
// a bird's leg, in three: the thigh and the shin swing forward side by side, as one long bone in two halves, and the
// piece between them swings back. `bend` has the length of both and which way they point at rest, and `sole` is how much
// further the ankle is off the ground than on other legs
const fold = (l, f, up) => {
  const { long, short, rest, back, lean, sole } = l.bend,
    d = Math.max(1, up - sole) / Math.cos(lean),
    D = clamp(Math.hypot(f, d), long - short + 0.02, long + short - 0.02),
    to = Math.atan2(f, d),
    a = to + Math.acos(clamp((long * long + D * D - short * short) / (2 * long * D), -1, 1)) - rest,
    b = to - Math.acos(clamp((short * short + D * D - long * long) / (2 * short * D), -1, 1)) - back;
  l.h.rotation.x = a;
  l.kn.rotation.x = b - a;
  l.sh.rotation.x = a - b;
  l.an.rotation.x = -a;
};
// two-bone leg solver; feet plant and push
const legIK = (l, fwdz, up, knee, k = 1) => {
  if (l.bend) return fold(l, fwdz, up);
  const f = fwdz,
    d = Math.max(1, up),
    L1 = 3.5 * k,
    L2 = 3.6 * k,
    D = Math.min(Math.hypot(f, d), L1 + L2 - 0.02),
    a = Math.atan2(f, d),
    c1 = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)),
    c2 = Math.acos(clamp((L2 * L2 + D * D - L1 * L1) / (2 * L2 * D), -1, 1)),
    th = a + knee * c1,
    sh = a - knee * c2;
  l.h.rotation.x = th;
  l.kn.rotation.x = sh - th;
  l.an.rotation.x = -sh;
  if (l.rams) pushRams(l);
};
const pose = (m, dt) => {
  // giants bring their own
  if (m.pose) return m.pose(m, dt);
  const K = m.K,
    sc = K.sc;
  m.root.position.copy(m.p);
  m.root.rotation.y = m.yaw;
  if (K.fixed) {
    m.torso.rotation.y = wrap(m.ty - m.yaw);
    for (const k in m.arms) m.arms[k].e.rotation.x = m.pitch;
    m.root.updateMatrixWorld(true);
    for (const h of m.hs) h.n.localToWorld(h.w.copy(h.o));
    return;
  }
  const L = K.leg || 1,
    S1 = 2.5 * L,
    mv = clamp(Math.abs(m.v) / 6, 0, 1);
  m.ph += (m.v / sc / S1) * dt + (mv < 0.05 && Math.abs(m.turning || 0) > 0.1 ? dt * 4 : 0);
  const stp = Math.max(mv, Math.abs(m.turning || 0) * 0.35);
  const bob = Math.abs(Math.sin(m.ph)) * 0.35 * stp,
    crouch = m.air ? 0.5 : m.land || 0;
  m.land = Math.max(0, (m.land || 0) - dt * 4);
  // some stand with their knees bent, and their feet ahead of them
  // and some can't fold their legs any shorter than this
  const hh = Math.max(K.low || 0, 7.15 * L - (K.squat || 0) - bob - crouch * 1.3);
  m.hip.position.y = hh;
  for (const l of m.legs) {
    const q = m.ph + (l.s > 0 ? Math.PI : 0),
      z = Math.cos(q) * S1 * stp * 0.9,
      lift = Math.max(0, -Math.sin(q)) * 1.9 * stp;
    const dead = m.hp[l.key] <= 0;
    legIK(
      l,
      (m.air ? -0.6 : z) + (K.fore || 0),
      hh - 0.9 - (m.air ? -0.2 : lift * (dead ? 0.25 : 1)),
      K.knee,
      L,
    );
    const dn = Math.sin(q) > 0;
    if (dn && !l.down && !m.air && stp > 0.3) foot(m, l);
    l.down = dn;
  }
  m.torso.rotation.y = wrap(m.ty - m.yaw);
  m.torso.rotation.z = Math.sin(m.ph) * 0.025 * stp;
  for (const k in m.arms) m.arms[k].e.rotation.x = m.pitch;
  // barrels that turn: up to speed at once with every shot, and slowly to a stop
  if (m.rotor) {
    const q = m.rotor;
    q.v = m.cd[q.sec] > 0 ? 1 : Math.max(0, q.v - dt * ROTOR.slow);
    q.g.rotation.z += q.v * ROTOR.spin * dt;
  }
  const wet = m.p.y < -0.6;
  // where shadows show where it stands, only for one in the air, to see where it will land
  m.disc.visible = !wet && m.alive && (!!m.air || !game.shaded);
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

export { FL, cyl, free, mats, mk, mkTurret, paint, pose, tg };
