// The shape of each weapon and its parts.
import * as T from 'three';
import { V } from './core.js';
import { WP } from './balance.js';
import { mesh } from './geometry.js';
import { cyl, mats, tg } from './mechs.js';
import { model } from './model.js';

/* ---------- weapon models: every piece knows its name and which way it goes when exploded ---------- */
const GP = (q, g, m, x, y, z, part, ex) => {
  const o = mesh(g, m, [x, y, z], 0, null, q);
  o.userData.part = part;
  o.userData.ex = V(...ex);
  return o;
};
// the Litho-Strike: how big it is, where its lug sits on an arm, and for each part of it a name and which way it goes
// when exploded
const LITHO_SIZE = 1.9,
  LITHO_AT = [0, -0.85, -2.4],
  LITHO_PARTS = {
    body: ['Capacitor bank', [0, 0, 0.9]],
    rings: ['Charge rings', [0, 0, 1.7]],
    bolt: ['Breech bolt', [0, 0, 0.35]],
    sight: ['Sight', [0, 0.8, 0]],
    loader: ['Loader', [0, -0.9, 0.9]],
    drum: ['Magazine', [-1.1, 0, 0.9]],
    rounds: ['Spare slugs', [-2, 0, 0.9]],
    vent1: ['Vents', [0, 0.9, 0.9]],
    vent2: ['Vents', [0, 0.9, 0.9]],
    vent3: ['Vents', [0, 0.9, 0.9]],
    slug: ['Heavy slug', [0, 0, -0.5]],
    barrel: ['Rail collar', [0, 0, -0.6]],
    top: ['Rails', [0, 0.9, -1.2]],
    bottom: ['Rails', [0, -0.9, -1.2]],
    ...Object.fromEntries(
      [1, 2, 3, 4, 5, 6].map(n => [`coil${n}`, ['Magnet coils', [0, 0, -0.9 - n * 0.16]]]),
    ),
  };
const gunOn = (q, gun, a, b, bay) => {
  const w = WP[gun]?.of ?? gun;
  const f = mats.frame,
    pk = mats.pink,
    G = (...r) => GP(q, ...r);
  switch (w) {
    case 'cannon':
      G(cyl(0.36, 4.2), f, 0, 0.1, -3.8, 'Barrel', [0, 0, -2.6]);
      G(cyl(0.52, 0.9), f, 0, 0.1, -5.6, 'Muzzle brake', [0, 0, -4.6]);
      G(tg(0.8, 1.2, 1.4), a, 0, -1.1, -0.8, 'Ammunition box', [0, -2.2, 0]);
      if (bay) {
        G(tg(0.95, 0.95, 1.6), mats.mineG, 0, 0.1, -1.3, 'Breech', [0, 0, -0.6]);
        G(cyl(0.2, 1.7), pk, 0, 0.5, -1.6, 'Recoil spring', [0, 1.9, -0.6]);
        for (let i = 0; i < 4; i++)
          G(cyl(0.13, 0.8, 0.09), mats.mineL, -0.27 + i * 0.18, -1.1, -0.8, 'Shells', [
            (-0.27 + i * 0.18) * 2.4,
            -4,
            0,
          ]);
      }
      return -6.2;
    case 'flak':
      for (const [x, y] of [
        [-0.42, 0.5],
        [0.42, 0.5],
        [-0.42, -0.34],
        [0.42, -0.34],
      ]) {
        const sy = y - 0.08;
        G(cyl(0.4, 2), f, x, y, -3.3, 'Barrels', [x * 2.2, sy * 2.2, -1.8]);
        G(cyl(0.47, 0.35), pk, x, y, -4.2, 'Choke rings', [x * 2.2, sy * 2.2, -3.8]);
        if (bay) G(cyl(0.24, 0.9), mats.mineL, x, y, -2.7, 'Loaded shells', [x * 2.2, sy * 2.2, 1]);
      }
      G(tg(2.1, 1.9, 0.7), a, 0, 0.08, -2.6, 'Breech block', [0, 0, -0.4]);
      G(
        new T.CylinderGeometry(0.95, 0.95, 1.5, 12).rotateZ(Math.PI / 2),
        f,
        0,
        -1.2,
        -0.5,
        'Shell drum',
        [0, -2, 0],
      );
      if (bay)
        for (let i = 0; i < 6; i++) {
          const t = i * 1.047;
          G(
            new T.CylinderGeometry(0.18, 0.18, 1.2, 8).rotateZ(Math.PI / 2),
            pk,
            0,
            -1.2 + Math.sin(t) * 0.6,
            -0.5 + Math.cos(t) * 0.6,
            'Pellet shells',
            [0, -4.3, 0],
          );
        }
      return -4.6;
    case 'laser':
      for (const x of [-0.36, 0.36]) {
        G(cyl(0.3, 2.4), f, x, 0.1, -3.4, 'Beam tubes', [x * 2.6, 0, -1.6]);
        if (bay) G(cyl(0.15, 2.1), pk, x, 0.1, -3.3, 'Crystal rods', [x * 1.2, 2, -1.2]);
      }
      G(tg(1.5, 0.45, 0.5), pk, 0, 0.1, -4.4, 'Focusing lens', [0, 0, -4]);
      if (bay) {
        G(cyl(0.62, 0.9), mats.mineG, 0, 0.1, -1.9, 'Capacitor', [0, 0, -0.5]);
        for (let i = 0; i < 4; i++)
          G(tg(1.5, 0.09, 1.2), mats.mineL, 0, -0.45 - i * 0.16, -2, 'Cooling fins', [
            0,
            -1.6 - i * 0.35,
            -0.4,
          ]);
      }
      return -4.9;
    case 'llaser':
      G(cyl(0.24, 2.6), f, 0, 0.1, -3.3, 'Beam tube', [0, 0, -1.6]);
      G(cyl(0.36, 0.4), pk, 0, 0.1, -4.5, 'Focusing lens', [0, 0, -3.6]);
      if (bay) {
        G(cyl(0.12, 2.2), pk, 0, 0.1, -3.2, 'Crystal rod', [0, 1.7, -1.2]);
        G(cyl(0.42, 0.7), mats.mineG, 0, 0.1, -1.8, 'Power cell', [0, 0, -0.4]);
        for (let i = 0; i < 3; i++)
          G(tg(0.9, 0.08, 0.8), mats.mineL, 0, -0.35 - i * 0.14, -1.9, 'Cooling fins', [
            0,
            -1.3 - i * 0.3,
            -0.3,
          ]);
      }
      return -4.8;
    case 'mg':
      for (let i = 0; i < 5; i++) {
        const x = Math.cos(i * 1.257),
          y = Math.sin(i * 1.257);
        G(cyl(0.13, 2.6), f, x * 0.33, 0.1 + y * 0.33, -3.5, 'Barrels', [x * 0.7, y * 0.7, -1.8]);
      }
      G(cyl(0.5, 0.35), f, 0, 0.1, -3, 'Barrel collar', [0, 0, -0.7]);
      G(cyl(0.5, 0.25), pk, 0, 0.1, -4.5, 'Muzzle ring', [0, 0, -3.6]);
      G(new T.CylinderGeometry(0.6, 0.6, 1, 12), a, 0, -0.95, -0.6, 'Ammunition drum', [0, -1.9, 0]);
      if (bay) {
        G(cyl(0.34, 0.9), mats.mineG, 0, 0.1, -1.9, 'Motor', [0, 0, 0.2]);
        for (let i = 0; i < 9; i++)
          G(cyl(0.07, 0.5, 0.04), pk, -0.4 + i * 0.1, -0.95, -0.6, 'Belt', [(-0.4 + i * 0.1) * 2.5, -3.4, 0]);
      }
      return -4.9;
    case 'rail':
      for (const y of [-0.32, 0.52]) G(tg(0.62, 0.4, 7), f, 0, y, -5, 'Rails', [0, (y - 0.1) * 3.6, -1.6]);
      for (let i = 0; i < 5; i++)
        G(tg(0.42, 0.5, 0.35), pk, 0, 0.1, -3 - i * 1.15, 'Magnet coils', [0, 0, -1 - i * 0.55]);
      G(tg(1.9, 1.8, 2), a, 0, 0.1, 0.9, 'Capacitor housing', [0, 0, 2.8]);
      if (bay) {
        for (const x of [-0.5, 0, 0.5]) G(cyl(0.22, 1.6), pk, x, 0.1, 0.9, 'Capacitors', [x * 1.4, 2, 2.4]);
        G(cyl(0.17, 1.5, 0.05), mats.mineL, 0, 0.1, -1.7, 'Slug', [0, 0, 0.6]);
      }
      return -8.7;
    case 'litho': {
      // the Litho-Strike comes as a 3D model, which moves and glows. See litho.js
      const D = model(bay ? 'litho-bay' : 'litho'),
        paints = {
          plate: a,
          steel: b,
          coil: mats.coil,
          dark: f,
          mark: pk,
          lens: mats.glass,
        },
        by = {},
        g = new T.Group();
      g.position.set(...LITHO_AT);
      g.scale.setScalar(LITHO_SIZE);
      q.add(g);
      for (const part in D.joints.at) {
        const [name, ex] = LITHO_PARTS[part],
          o = (by[part] = new T.Group());
        o.position.set(...D.joints.at[part]);
        o.userData.home = o.position.clone();
        o.userData.to = new T.Quaternion();
        g.add(o);
        D.all((geo, m) => GP(o, geo, m, 0, 0, 0, name, ex), part, o, null, paints);
      }
      const coils = [1, 2, 3, 4, 5, 6].map(n => by[`coil${n}`]);
      g.userData.litho = {
        coils: coils.map(o => o.children),
        // the coils ride on the barrel
        barrel: by.barrel,
        slug: by.slug,
        vents: [by.vent1, by.vent2, by.vent3],
      };
      for (const o of coils) by.barrel.attach(o);
      return LITHO_AT[2] + D.joints.muzzle[2] * LITHO_SIZE;
    }
    default:
      G(tg(1.1, 1, 0.9, 0.8), f, 0, 0, -2.8, 'Knuckle', [0, 0, -0.8]);
      for (const x of [-0.35, 0.35]) G(tg(0.3, 0.4, 1.1, 0.7), f, x, -0.1, -3.6, 'Fingers', [x * 1.6, 0, -2]);
      return -3.8;
  }
};
// finds the gun among what was just put on a mech, so that it can move
const rig = (m, sl, g) =>
  g.traverse(o => {
    if (o.userData.litho) (m.lithos ??= {})[sl] = o.userData.litho;
  });
// shoulder mounts: racks sit straight on the plate, guns get a small turret
const rackOn = (g, gun, a, b, bay) => {
  const w = WP[gun]?.of ?? gun;
  const f = mats.frame,
    pk = mats.pink,
    G = (...r) => GP(g, ...r);
  if (w === 'none') return -2;
  if (w === 'missile' || w === 'swarm') {
    const big = w === 'swarm',
      n = big ? 4 : 3,
      h = big ? 3 : 2,
      X = big ? 2.9 : 2.3,
      Yh = big ? 2.5 : 1.9;
    G(tg(X, Yh, 3, 0.95, 0.9), a, 0, 0, 0, 'Armoured housing', [0, 0, 2.6]);
    G(tg(X - 0.3, Yh - 0.3, 0.2), f, 0, 0, -1.6, 'Tube face', [0, 0, -1.4]);
    for (let i = 0; i < n * h; i++) {
      const x = ((i % n) - (n - 1) / 2) * 0.62,
        y = (((i / n) | 0) - (h - 1) / 2) * 0.72;
      G(cyl(0.24, 0.3), pk, x, y, -1.7, 'Tube caps', [x * 0.9, y * 0.9, -3]);
      if (bay) {
        G(cyl(0.17, 1.9), mats.mineL, x, y, -0.3, 'Missiles', [x * 0.5, y * 0.5, -0.2]);
        G(cyl(0.17, 0.5, 0.02), pk, x, y, -1.45, 'Warheads', [x * 0.5, y * 0.5, -0.5]);
      }
    }
    if (bay) G(tg(0.7, 0.5, 0.9), mats.mineG, 0, Yh / 2 - 0.3, 0.7, 'Seeker computer', [0, 2.1, 1.6]);
    return -2;
  }
  if (w === 'hornet') {
    // a flat box with six hatches on top
    G(tg(2.6, 1.3, 3.2, 0.94, 0.94), a, 0, -0.2, 0, 'Drone box', [0, 0, 2.2]);
    for (let i = 0; i < 6; i++) {
      const x = ((i % 2) - 0.5) * 1.15,
        z = (((i / 2) | 0) - 1) * 0.95;
      G(tg(0.98, 0.14, 0.78, 0.9, 0.9), i % 2 ? b : f, x, 0.52, z, 'Hatches', [x * 0.8, 2.6, z * 0.5]);
      G(tg(0.3, 0.1, 0.3), pk, x, 0.63, z, 'Hatches', [x * 0.8, 2.6, z * 0.5]);
      if (bay) {
        G(tg(0.4, 0.25, 0.7, 0.6, 0.6), mats.mineD, x, 0.2, z, 'Drones', [x * 0.5, 1.3, z * 0.3]);
        G(tg(0.8, 0.04, 0.12), pk, x, 0.36, z, 'Drones', [x * 0.5, 1.3, z * 0.3]);
      }
    }
    if (bay) G(tg(0.2, 0.2, 2.6), mats.mineL, 0, -0.1, 0, 'Charging rail', [0, 0, 0]);
    return -0.6;
  }
  G(new T.CylinderGeometry(0.75, 0.95, 0.7, 10), f, 0, -0.65, 0.3, 'Turret ring', [0, -1.2, 0]);
  const q = new T.Group();
  q.scale.setScalar(0.82);
  q.position.set(0, 0.2, 0.9);
  g.add(q);
  GP(q, tg(1.5, 1.4, 2.6, 0.8, 0.85), a, 0, 0.05, -0.9, 'Turret housing', [0, 1.8, 1.6]);
  return gunOn(q, w, a, b, bay) * 0.82 + 0.9;
};

// the countermeasure mount: a rack of flares, a small laser turret, or one of each
const counterOn = (g, kind, a, bay) => {
  const f = mats.frame,
    G = (...r) => GP(g, ...r),
    both = kind === 'both';
  if (kind === 'flare' || both) {
    const x = both ? -0.75 : 0;
    G(tg(1.5, 0.9, 1.3, 0.9, 0.9), a, x, 0, 0, 'Flare rack', [both ? -1.6 : 0, 0, 1.4]);
    for (let i = 0; i < 6; i++) {
      const u = x + ((i % 3) - 1) * 0.42,
        w = i > 2 ? 0.28 : -0.28;
      G(new T.CylinderGeometry(0.15, 0.15, 0.4, 8), mats.flare, u, 0.5, w, 'Flares', [
        both ? -1.6 : 0,
        2.2,
        1.4 + w,
      ]);
    }
  }
  if (kind === 'ams' || both) {
    const x = both ? 0.75 : 0,
      o = both ? 1.6 : 0;
    G(new T.CylinderGeometry(0.5, 0.65, 0.6, 10), f, x, -0.1, 0, 'Turret base', [o, -0.4, 1.6]);
    G(new T.SphereGeometry(0.52, 10, 8), a, x, 0.55, 0, 'Tracking head', [o, 1.4, 1.6]);
    G(cyl(0.13, 1.3), f, x, 0.62, -0.85, 'Beam barrel', [o, 1.4, -0.6]);
    G(cyl(0.19, 0.2), mats.pink, x, 0.62, -1.5, 'Beam lens', [o, 1.4, -2]);
    if (bay) G(tg(0.6, 0.4, 0.6), mats.mineG, x, 0.1, 0.75, 'Radar', [o, 0.6, 3.4]);
  }
};

export { counterOn, GP, gunOn, rackOn, rig };
