// Things that stand in a fight because of the story: a water tank, wrecked boats, camps, a desk, and Tallwood's hall.
// Some of them can be shot to pieces, and what is left of them stays. The numbers are PROPS in balance.js.
import * as T from 'three';
import { V, dice, R1 } from './core.js';
import { PROPS } from './balance.js';
import { MAP } from './maps.js';
import { S, foes, game, note, ours } from './state.js';
import { C, ink, scene, waveH } from './ink.js';
import { terrain } from './geography.js';
import { boxG, mesh, solid, solids, surf } from './geometry.js';
import { leave } from './collision.js';
import { tg } from './mechs.js';
import { STEEL, blaze, boom, emit, fling, smoke, soot, spray } from './effects.js';
import { clearTrees } from './trees.js';
import { snd } from './sound.js';
import { target } from './guard.js';
import { mission } from './missions.js';
import { moment } from './rivals.js';
import { openGround } from './search.js';
import { hall } from './hall.js';

const flat = (c, more = {}) => ink({ c: C(c), id: 0.7, lo: 0.3, hi: 0.85, ink: 0.38, two: 1, ...more }),
  mWood = flat('#8a6a48'),
  mPale = flat('#d8c9a6'),
  mHull = flat('#5d8f94'),
  mRust = flat('#8e6a50'),
  mIron = flat('#4a4742'),
  mTin = flat('#a7a59c'),
  mCloth = flat('#c9b98f'),
  mDark = flat('#2f2b28'),
  mRoof = flat('#7d5a48'),
  mPaper = flat('#f4efe2', { id: 0.4, lo: 0.1, hi: 0.5, ink: 0.25 }),
  mLamp = ink({ c: C('#ffe9a8'), id: 0.2, lo: 0.95, hi: 1, ink: 0.02, glow: 1, hot: 0.8 }),
  mSkin = flat('#b98a68', { hot: 0.8 }),
  mSuit = flat('#5f7185', { hot: 0.8 }),
  mHair = flat('#1f1d22'),
  tube = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);

/* ---------- what can be shot ---------- */
// `k` is something with a hull. Whoever the enemy is told to go for is `k.aim`. hits: whose shots count
const keep = (g, x, z, { w, d, h, hp, yaw = 0, hits = by => !by || !ours(by), fall }) => {
  const y = terrain(x, z);
  solid(x, z, w, d, yaw, y - 2, y + h);
  const s = solids.at(-1),
    k = { g, s, x, z, h, hp, full: hp, dead: false };
  Object.assign(s, { h });
  s.hit = (dmg, by) => {
    if (k.dead || S.mode !== 'play' || !hits(by)) return;
    k.hp -= dmg;
    if (k.hp > 0) return;
    k.dead = s.dead = true;
    leave(s);
    game.physics?.drop(s);
    fall(k, by);
  };
  k.aim = Object.assign(target(k, s, x, y + h * 0.55, z), { wide: Math.max(w, d) / 2 });
  return k;
};
// something very heavy has come down, or up, near it
const quake = (x, z, what) => {
  for (const k of keeps) if (!k.dead) k.quake?.(Math.hypot(k.x - x, k.z - z), what);
};
const lift = k => {
  const i = solids.indexOf(k.s);
  if (i < 0) return;
  if (!k.dead) leave(k.s);
  game.physics?.drop(k.s);
  k.s.dead = true;
  solids.splice(i, 1);
};
const crash = (k, big = 2.4) => {
  const p = V(k.x, terrain(k.x, k.z) + k.h * 0.5, k.z);
  boom(p, big);
  fling(p, 24, 16, 0.5, STEEL, 0.3);
  snd.boom(p, 1.3);
  for (let i = 0; i < 14; i++)
    emit(smoke, p.x + R1() * k.h * 0.4, p.y, p.z + R1() * k.h * 0.4, 8, 3, 3, 2.4, 2.6);
};
// everything put down for this fight
let all = [];
const put = (x, z, yaw = 0) => {
  const g = new T.Group();
  g.position.set(x, terrain(x, z), z);
  g.rotation.y = yaw;
  scene.add(g);
  all.push(g);
  return g;
};
let keeps = [];

/* ---------- the tank on the slip ---------- */
let tank = null;
const buildTank = () => {
  const [sx, sz] = MAP.start,
    [x, z] = openGround(sx + PROPS.tank.at[0], sz + PROPS.tank.at[1]),
    g = put(x, z);
  clearTrees(x, z, 16);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      mesh(tg(0.9, 13, 0.9), mWood, [a * 3.4, 6.5, b * 3.4], 0, null, g);
      mesh(boxG, mWood, [a * 3.4, 5, 0], 0, [0.4, 0.5, 7], g);
      mesh(boxG, mWood, [0, 8, b * 3.4], 0, [7, 0.5, 0.4], g);
    }
  mesh(boxG, mWood, [0, 13, 0], 0, [9.6, 0.8, 9.6], g);
  const top = new T.Group();
  g.add(top);
  mesh(tube(4.5, 4.5, 8, 18), mPale, [0, 17.4, 0], 0, null, top);
  for (const y of [14.4, 17.4, 20.4]) mesh(tube(4.62, 4.62, 0.4, 18), mIron, [0, y, 0], 0, null, top);
  mesh(new T.ConeGeometry(5.1, 2.4, 18), mTin, [0, 22.6, 0], 0, null, top);
  mesh(tube(0.35, 0.35, 13, 8), mIron, [2, 6.5, 0], 0, null, g);
  tank = keep(g, x, z, {
    w: 9,
    d: 9,
    h: 23,
    hp: PROPS.tank.hp,
    fall: k => {
      // the water goes first
      for (let i = 0; i < 60; i++)
        emit(spray, x + R1() * 5, k.aim.hs[0].w.y + 6 + R1() * 3, z + R1() * 5, 12, 3, 1.4, 2);
      top.rotation.set(0.5, 0, 1.2);
      top.position.set(-13, -9.5, 4);
      g.rotation.z = 0.12;
      crash(k);
      note('The water tank is down');
      moment('tank');
    },
  });
  keeps.push(tank);
};
// the last wave has come for it, and not for you, until you make it think again
const startTank = () => {
  if (!tank) buildTank();
  for (const m of foes()) m.ai.prey = () => [tank.aim];
};

/* ---------- places to search ---------- */
const person = (g, x, y, z, coat, sitting) => {
  const m = flat(coat, { hot: 0.8 }),
    h = sitting ? 1.1 : 1.6;
  mesh(tube(0.34, 0.5, h, 8), m, [x, y + h / 2, z], 0, null, g);
  if (sitting) mesh(boxG, mDark, [x, y + 0.2, z - 0.5], 0, [0.7, 0.4, 1], g);
  mesh(new T.IcosahedronGeometry(0.34, 1), mSkin, [x, y + h + 0.32, z], 0, null, g);
};
// a boat on its side, as big as a small house
const wreck = g => {
  g.updateMatrixWorld();
  const boat = new T.Group();
  boat.rotation.set(0.1, 0.4, 0.42);
  boat.position.y = 0.6;
  g.add(boat);
  // a hull, wide in the middle and high at the bow
  mesh(
    surf(12, 8, (i, j) => {
      const a = (j - 0.5) * Math.PI,
        w = Math.sin(Math.min(1, i * 1.5) * 1.57) * 4.2;
      return V(Math.sin(a) * w, 4.2 - Math.cos(a) * 4.2 + (1 - i) ** 3 * 2.6, (i - 0.5) * 22);
    }),
    mHull,
    [0, 0, 0],
    0,
    null,
    boat,
  );
  mesh(boxG, mPale, [0, 4.3, 1], 0, [7.4, 0.4, 17], boat);
  mesh(tg(5, 4.4, 5.4, 0.9, 0.9), mPale, [0, 6.6, 5], 0, null, boat);
  mesh(boxG, mDark, [0, 7.4, 2.3], 0, [3.8, 1.3, 0.3], boat);
  mesh(tube(0.2, 0.3, 13, 7), mWood, [0, 10, -3], 0, null, boat);
  for (const [x, z, a] of [
    [9, -6, 0.3],
    [11, 2, 1],
    [-10, 5, 0.7],
    [7, 9, 0.2],
  ]) {
    // on the ground, however it slopes
    const p = g.localToWorld(V(x, 0, z));
    mesh(boxG, mWood, [x, terrain(p.x, p.z) - p.y + 0.8, z], a, [2.4, 1.8, 2], g);
  }
};
const camp = g => {
  for (const [x, z, a] of [
    [-6, 3, 0.5],
    [6, 5, -0.6],
  ]) {
    const t = mesh(
      new T.CylinderGeometry(2.6, 2.6, 6, 3).rotateX(Math.PI / 2),
      mCloth,
      [x, 1.1, z],
      a,
      null,
      g,
    );
    t.scale.set(1, 1, 1);
  }
  for (let i = 0; i < 9; i++)
    mesh(boxG, mTin, [Math.cos(i * 0.7) * 1.7, 0.3, Math.sin(i * 0.7) * 1.7 - 3], i, [0.9, 0.7, 0.7], g);
  mesh(tube(0.3, 0.3, 2.6, 6).rotateZ(1.4), mDark, [0, 0.4, -3], 0.4, null, g);
  // a table, and paper all over it
  mesh(boxG, mWood, [1, 1.7, 1], 0.2, [3, 0.2, 1.8], g);
  for (const s of [-1.2, 1.2]) mesh(boxG, mWood, [1 + s, 0.8, 1], 0.2, [0.2, 1.6, 1.5], g);
  for (let i = 0; i < 6; i++)
    mesh(boxG, mPaper, [i * 0.45 - 0.2, 1.86, 1 + R1() * 0.5], dice() * 3, [0.6, 0.06, 0.8], g);
};
const hut = g => {
  mesh(boxG, mWood, [0, 3, 0], 0, [11, 6, 8], g);
  mesh(
    new T.CylinderGeometry(5.6, 5.6, 12.4, 3).rotateZ(Math.PI / 2).rotateX(Math.PI / 2 + 0.523),
    mRoof,
    [0, 7.2, 0],
    0,
    [1, 0.62, 1],
    g,
  );
  mesh(boxG, mTin, [3.4, 9, 1], 0, [1.4, 5, 1.4], g);
  mesh(boxG, mDark, [-1.6, 2.1, -4.05], 0, [2, 4.2, 0.2], g);
  mesh(boxG, mLamp, [2.6, 3.3, -4.1], 0, [2, 1.6, 0.2], g);
  mesh(boxG, mWood, [-1.6, 0.3, -5], 0, [3.4, 0.6, 1.8], g);
  person(g, -1.6, 0.6, -5, '#7a5a48', true);
};
const desk = g => {
  mesh(boxG, mWood, [0, 1.6, 0], 0, [6, 0.4, 3], g);
  for (const s of [-2.4, 2.4]) mesh(boxG, mWood, [s, 0.8, 0], 0, [1, 1.6, 2.6], g);
  for (let i = 0; i < 9; i++)
    mesh(boxG, mPaper, [R1() * 2.4, 1.86 + i * 0.03, R1()], dice() * 3, [0.8, 0.05, 1.1], g);
  mesh(tube(0.12, 0.3, 1.6, 7), mIron, [2, 2.6, 0.6], 0, null, g);
  mesh(new T.SphereGeometry(0.45, 10, 8), mLamp, [2, 3.5, 0.4], 0, null, g);
  for (let i = 0; i < 5; i++) mesh(boxG, mTin, [6 + i * 1.7, 1.9, 2 + (i % 2)], 0.1 * i, [1.5, 3.8, 1.5], g);
  person(g, -0.8, 0, 2.2, '#5a6a74', true);
  person(g, 1.6, 0, -2.6, '#7a4a3a');
};
const LOOK = { wreck: [wreck, 9, 18, 9], camp: [camp, 0], hut: [hut, 12, 9, 10], desk: [desk, 0] };
let chimney = null;
// one of them, a few steps from the flag
const prop = (kind, [x, z]) => {
  const [make, w, d, h] = LOOK[kind],
    a = Math.atan2(x - game.pos.x, z - game.pos.z),
    X = x + Math.sin(a) * 9,
    Z = z + Math.cos(a) * 9,
    g = put(X, Z, a);
  clearTrees(X, Z, 18);
  make(g);
  if (kind === 'hut') {
    g.updateMatrixWorld();
    chimney = g.localToWorld(V(3.4, 12, 1));
  }
  if (!w) return;
  solid(X, Z, w, d, a, g.position.y - 2, g.position.y + h);
  keeps.push({ s: solids.at(-1), dead: false });
};
// Sunny, small: slick hair, dark glasses, a good suit, and a tin on both knees. Sits at the edge, facing +z
const fixer = () => {
  const g = new T.Group(),
    m = (geo, mat, p, turn = [0, 0, 0], size) => mesh(geo, mat, p, 0, size ?? null, g).rotation.set(...turn);
  // on the crate's lid
  g.position.set(0, 3.8, 1.5);
  m(tg(0.86, 1.15, 0.5, 1.12, 1.05), mSuit, [0, 0.62, 0]);
  m(boxG, mPaper, [0, 0.95, 0.27], [0.06, 0, 0], [0.2, 0.42, 0.06]);
  m(tube(0.12, 0.14, 0.2, 8), mSkin, [0, 1.26, 0.02]);
  m(new T.SphereGeometry(0.27, 14, 10), mSkin, [0, 1.56, 0.04], [0, 0, 0], [0.88, 1.14, 1]);
  m(
    new T.SphereGeometry(0.285, 14, 8, 0, 6.3, 0, 1.75),
    mHair,
    [0, 1.6, -0.03],
    [-0.65, 0, 0],
    [0.94, 1.08, 1.05],
  );
  m(boxG, mHair, [0, 1.6, 0.3], [0, 0, 0], [0.42, 0.09, 0.06]);
  m(boxG, mHair, [0, 1.43, 0.31], [0, 0, 0], [0.17, 0.03, 0.04]);
  m(boxG, mHair, [0, 1.29, 0.27], [0, 0, 0], [0.07, 0.11, 0.05]);
  for (const s of [-1, 1]) {
    // thighs along the lid, shins down the side
    m(tube(0.17, 0.15, 0.85, 8), mSuit, [s * 0.22, 0.17, 0.42], [1.57, 0, 0]);
    m(tube(0.15, 0.12, 0.85, 8), mSuit, [s * 0.22, -0.25, 0.84]);
    m(boxG, s < 0 ? mPaper : mHair, [s * 0.22, -0.71, 0.93], [0, 0, 0], [0.18, 0.14, 0.4]);
    m(tube(0.13, 0.11, 0.62, 8), mSuit, [s * 0.56, 0.85, 0.04], [-0.12, 0, s * 0.16]);
    m(tube(0.11, 0.09, 0.58, 8), mSuit, [s * 0.49, 0.53, 0.3], [1.35, 0, s * 0.35]);
    m(new T.SphereGeometry(0.1, 8, 6), mSkin, [s * 0.38, 0.47, 0.6]);
  }
  m(boxG, mTin, [0, 0.5, 0.6], [0, 0, 0], [0.62, 0.34, 0.46]);
  m(boxG, mRust, [0, 0.68, 0.6], [0, 0, 0], [0.66, 0.06, 0.5]);
  return g;
};
// whoever is waiting to be found, on what they sit on, for a film
let met = null;
const castaway = () => met?.parent ?? null;
// and on top of a mech, holding on. Gives back what to take off again
const seat = m => {
  const g = fixer(),
    k = m.K.sc,
    hd = m.hs[0].w,
    look = new T.Raycaster(),
    down = V(0, -1, 0);
  m.root.updateMatrixWorld(true);
  // the highest place near the middle that is flat enough to sit on
  let best = null;
  for (const u of [0, 1.4, -1.4, 2.6, -2.6])
    for (const v of [0, 1.2, 2.4]) {
      const p = m.torso.localToWorld(V(u, 0, v));
      look.set(V(p.x, hd.y + 14 * k, p.z), down);
      const h = look.intersectObject(m.torso, true).find(h => h.object.visible);
      if (!h || h.point.y < hd.y - 3 * k) continue;
      const flat = h.face ? Math.abs(h.face.normal.clone().transformDirection(h.object.matrixWorld).y) : 0,
        s = flat * 3 - Math.abs(u) * 0.3 - v * 0.2;
      if (!best || s > best.s) best = { s, p: h.point.clone() };
    }
  const p = best?.p ?? hd.clone().add(V(0, 2.4 * k, 0));
  m.torso.worldToLocal(p);
  g.position.copy(p);
  g.position.y -= 0.02;
  // facing the way it walks, and the size of a person whatever the size of the mech
  g.rotation.y = Math.PI;
  const s = m.torso.getWorldScale(V(1, 1, 1));
  g.scale.set(1 / s.x, 1 / s.y, 1 / s.z);
  m.torso.add(g);
  return g;
};
// the last dry crate, with somebody in a good suit on it
const crate = ([x, z]) => {
  const a = Math.atan2(x - game.pos.x, z - game.pos.z) + 0.9,
    X = x + Math.sin(a) * 17,
    Z = z + Math.cos(a) * 17,
    g = put(X, Z, a);
  mesh(boxG, mWood, [0, 1.9, 0], 0, [4.6, 3.8, 4.2], g);
  for (const y of [0.7, 3.1]) mesh(boxG, mPale, [0, y, 0], 0, [4.8, 0.5, 4.4], g);
  met = new T.Group();
  met.add(fixer());
  g.add(met);
  const k = keep(g, X, Z, {
    w: 4.6,
    d: 4.2,
    h: 6,
    hp: PROPS.crate,
    fall: q => {
      g.visible = false;
      crash(q, 1.4);
      S.failed = true;
      S.fin = 3;
      note('The crate is gone, and whoever sat on it is swimming');
    },
  });
  keeps.push(k);
  return k;
};

/* ---------- Tallwood's hall ---------- */
const burnHall = () => {
  hall.dead = true;
  hall.fire = 60;
  hall.g.scale.y = 0.34;
  boom(V(hall.x, hall.y + 6, hall.z), 5);
  fling(V(hall.x, hall.y + 6, hall.z), 40, 20, 0.7, STEEL, 0.6);
  snd.boom(hall, 1.6);
};
// something for whoever has come to pull it down, and what it takes. hit: what else happens when it is hit
const guardHall = hp => {
  Object.assign(hall, { hp, full: hp });
  hall.on = d => {
    if (hall.dead || (hall.hp -= d) > 0) return;
    burnHall();
  };
  return (hall.aim ??= Object.assign(target(hall, hall.s, hall.x, hall.y + 6, hall.z), { wide: 14 }));
};
const mendHall = () => {
  if (!hall) return;
  Object.assign(hall, { dead: false, fire: 0, on: null, hp: 1, full: 1 });
  hall.g.scale.y = 1;
  hall.lamp.visible = true;
};

/* ---------- little boats ---------- */
// lights coming in from the heads, in anything that floats
let boats = null;
const startBoats = () => {
  const { n, from, to } = PROPS.boats,
    hull = tg(2.6, 1.3, 7, 0.9, 1),
    fleet = Array.from({ length: n }, (_, i) => ({
      x: from[0] + R1() * 150 + i * 9,
      z: from[1] + R1() * 130,
      to: [to[0] + R1() * 120, to[1] + R1() * 90],
      v: 11 + dice() * 5,
      ph: dice() * 6,
    }));
  const put = (geo, mat) => {
    const I = new T.InstancedMesh(geo, mat, n);
    I.frustumCulled = false;
    scene.add(I);
    all.push(I);
    return I;
  };
  boats = {
    fleet,
    I: [
      put(hull, mWood),
      put(boxG.clone().scale(1.7, 1.5, 2).translate(0, 1.3, 1), mPale),
      put(new T.SphereGeometry(0.5, 8, 6).translate(0, 3.4, -1), mLamp),
    ],
  };
};
const O = new T.Object3D();
const boatStep = dt => {
  boats.fleet.forEach((b, i) => {
    const dx = b.to[0] - b.x,
      dz = b.to[1] - b.z,
      d = Math.hypot(dx, dz);
    if (d > 6) {
      b.x += (dx / d) * b.v * dt;
      b.z += (dz / d) * b.v * dt;
      b.yaw = Math.atan2(-dx, -dz);
    }
    O.position.set(b.x, 0.3 + waveH(b.x, b.z, game.time) * 0.5, b.z);
    O.rotation.set(0, b.yaw ?? 0, Math.sin(game.time * 1.3 + b.ph) * 0.07);
    O.updateMatrix();
    for (const I of boats.I) I.setMatrixAt(i, O.matrix);
  });
  for (const I of boats.I) I.instanceMatrix.needsUpdate = true;
};

/* ---------- the gate of the slip ---------- */
// one mech stands in it, and waits for you
const buildGate = () => {
  const [sx, sz] = MAP.start,
    [x, z] = openGround(sx + PROPS.gate[0], sz + PROPS.gate[1]),
    a = Math.atan2(x - sx, z - sz),
    g = put(x, z, a);
  clearTrees(x, z, 26);
  for (const s of [-1, 1]) {
    mesh(boxG, mRust, [s * 15, 9, 0], 0, [3, 20, 3], g);
    mesh(new T.SphereGeometry(0.9, 10, 8), mLamp, [s * 15, 20.2, 0], 0, null, g);
    for (let i = 0; i < 4; i++) mesh(boxG, mTin, [s * (22 + i * 8), 3, 0], 0, [7.4, 7, 0.6], g);
    for (const [u, w] of [
      [15, 3],
      [34, 32],
    ]) {
      const X = x + Math.cos(a) * s * u,
        Z = z - Math.sin(a) * s * u,
        y = terrain(X, Z);
      solid(X, Z, w, 3, a, y - 2, y + (u === 15 ? 19 : 7));
      keeps.push({ s: solids.at(-1), dead: false });
    }
  }
  mesh(boxG, mRust, [0, 21.6, 0], 0, [35, 2.4, 1.6], g);
  mesh(boxG, mPaper, [0, 21.6, -1], 0, [15, 1.7, 0.3], g);
  return [x, z, Math.atan2(x - sx, z - sz)];
};

/* ---------- all of it ---------- */
const propStep = dt => {
  const M = mission();
  if (M.tank && !tank) buildTank();
  if (boats) boatStep(dt);
  if (chimney && dice() < dt * 7) emit(smoke, chimney.x, chimney.y, chimney.z, 0.6, 5, 1.3, 3.4, 2);
  if (hall?.fire > 0) {
    hall.fire -= dt;
    if (dice() < dt * 22)
      emit(blaze, hall.x + R1() * 8, hall.y + 3 + dice() * 3, hall.z + R1() * 14, 2, 8, 3, 1.1, 2);
    if (dice() < dt * 9) emit(soot, hall.x + R1() * 8, hall.y + 8, hall.z + R1() * 14, 2, 9, 3, 4, 2);
  }
  for (const k of keeps)
    if (k.full && !k.dead && k.hp < k.full * 0.6 && dice() < dt * 5)
      emit(soot, k.x + R1() * 3, terrain(k.x, k.z) + k.h, k.z + R1() * 3, 1, 5, 1.2, 2.4, 1.6);
};
const clearProps = () => {
  for (const g of all) scene.remove(g);
  for (const k of keeps) lift(k);
  all = [];
  keeps = [];
  tank = boats = chimney = met = null;
  mendHall();
};
// how the tank is doing, for the list of things to do
const tankAims = () =>
  tank && S.wave >= mission().tank
    ? [['Keep the water tank standing', tank.dead ? 'lost' : 'keep', 'also']]
    : [];

export {
  buildGate,
  castaway,
  guardHall,
  clearProps,
  crash,
  crate,
  keep,
  keeps,
  person,
  prop,
  propStep,
  quake,
  put,
  seat,
  startBoats,
  startTank,
  tankAims,
};
