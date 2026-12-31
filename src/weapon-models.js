// The shape of each weapon and its parts.
import * as T from 'three';
import { V } from './core.js';
import { MENDER, WP } from './balance.js';
import { mesh } from './geometry.js';
import { cyl, mats, tg } from './mechs.js';
import { model, play } from './model.js';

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
// the same for the other guns that come as 3D models. on: what each part rides on, if not the gun itself
const HEAVY = {
  // the box of the repair drones, on a shoulder. It stands on the underside of its mount
  hornet: {
    size: 1.15,
    at: [0, -0.85, 0],
    on: {},
    parts: {
      body: ['Drone box', [0, 0, 0]],
      cross: ['Drone box', [0, 1, 0]],
      door: ['Service door', [0, 0, 1.6]],
      ...Object.fromEntries(
        [1, 2, 3, 4].map(n => [`lid${n}`, ['Hatches', [n % 2 ? -1.6 : 1.6, 1.8, n < 3 ? -0.5 : 0.5]]]),
      ),
    },
  },
  rail: {
    size: 2.1,
    at: [0, -0.945, -1.6],
    on: {
      top: 'barrel',
      bottom: 'barrel',
      frame: 'barrel',
      coil1: 'barrel',
      coil2: 'barrel',
      coil3: 'barrel',
    },
    parts: {
      body: ['Capacitor housing', [0, 0, 0.9]],
      barrel: ['Rail collar', [0, 0, -0.4]],
      top: ['Rails', [0, 0.9, -1]],
      bottom: ['Rails', [0, -0.9, -1]],
      frame: ['Muzzle frame', [0, 0, -2.2]],
      ...Object.fromEntries([1, 2, 3].map(n => [`coil${n}`, ['Magnet coils', [0, 0, -0.5 - n * 0.3]]])),
      cable: ['Power cable', [1, 0.2, 0.9]],
      hatch: ['Breech hatch', [0, 0, 2.6]],
      slug: ['Slug', [0, 0, 1.8]],
      caps: ['Capacitors', [0, 0.9, 1.8]],
      vent1: ['Vents', [0, 0.9, 0.9]],
      vent2: ['Vents', [0, 0.9, 0.9]],
      vent3: ['Vents', [0, 0.9, 0.9]],
    },
  },
  rotary: {
    size: 1.3,
    at: [0, -0.65, -2.4],
    on: { rotor: 'barrel', six: 'rotor', hoops: 'rotor', shroud: 'rotor' },
    parts: {
      body: ['Motor housing', [0, 0, 0.9]],
      barrel: ['Barrel bearing', [0, 0, -0.5]],
      rotor: ['Spindle', [0, 0, 0.3]],
      six: ['Six barrels', [0, 0, -1.6]],
      hoops: ['Barrel clamps', [0, 0, -2.2]],
      shroud: ['Muzzle shroud', [0, 0, -2.8]],
      sight: ['Gun sight', [0, 0.9, 0]],
      cover: ['Feed cover', [0, 1.4, 0.4]],
      sprocket: ['Feed sprocket', [0.4, 1, 0.4]],
      belt: ['Shell belt', [1, 0.5, 0.4]],
      box: ['Shell box', [1.2, -0.9, 0.4]],
      vent1: ['Vents', [0, 0.9, 0.9]],
      vent2: ['Vents', [0, 0.9, 0.9]],
      vent3: ['Vents', [0, 0.9, 0.9]],
    },
  },
  burst: {
    size: 1.3,
    at: [0, -0.58, -2.4],
    on: { brake: 'barrel', round: 'mag' },
    parts: {
      body: ['Receiver', [0, 0, 0.9]],
      barrel: ['Flak barrel', [0, 0, -1.4]],
      brake: ['Flak brake', [0, 0, -2.4]],
      sight: ['Gun sight', [0, 0.9, 0]],
      port: ['Loading door', [1, 0, 0.4]],
      bolt: ['Bolt', [0, 0.6, 1.8]],
      shell: ['Flak shell', [0, 0.6, -0.2]],
      case: ['Spent case', [1.6, 0, 0.4]],
      mag: ['Shell magazine', [0, -1.2, 0.4]],
      round: ['Flak shell', [0, -0.6, 0.4]],
      vent1: ['Vents', [0, 0.9, 0.9]],
      vent2: ['Vents', [0, 0.9, 0.9]],
      vent3: ['Vents', [0, 0.9, 0.9]],
    },
  },
  llaser: {
    size: 1.35,
    at: [0, -0.44, -3],
    on: { lens1: 'barrel' },
    parts: {
      body: ['Laser housing', [0, 0, 0.6]],
      barrel: ['Beam tube', [0, 0, -0.9]],
      lens1: ['Focusing lens', [0, 0, -1.8]],
      cell: ['Power cell', [0, 0, 1.6]],
      crystal: ['Crystal rod', [0, 1.4, 0.6]],
      vent1: ['Cooling fins', [0, 0.9, 0.6]],
      vent2: ['Cooling fins', [0, 0.9, 0.6]],
      vent3: ['Cooling fins', [0, 0.9, 0.6]],
    },
  },
  laser: {
    size: 1.45,
    at: [0, -0.55, -2.9],
    on: { lens1: 'barrel' },
    parts: {
      body: ['Laser housing', [0, 0, 0.6]],
      barrel: ['Beam tube', [0, 0, -0.9]],
      lens1: ['Focusing lens', [0, 0, -1.8]],
      cell1: ['Power cells', [-0.4, 0, 1.6]],
      cell2: ['Power cells', [0.4, 0, 1.6]],
      crystal1: ['Crystal rods', [-0.4, 1.5, 0.6]],
      crystal2: ['Crystal rods', [0.4, 1.5, 0.6]],
      ...Object.fromEntries([1, 2, 3, 4, 5].map(n => [`vent${n}`, ['Cooling fins', [0, 0.9, 0.6]]])),
    },
  },
  micron: {
    size: 0.9,
    at: [0, -0.43, -2],
    on: { ram: 'barrel', ring: 'barrel', head: 'barrel', lens1: 'barrel' },
    parts: {
      body: ['Pulse chamber', [0, 0, 0.9]],
      barrel: ['Beam tube', [0, 0, -0.8]],
      ram: ['Recoil ram', [0, -1, -0.8]],
      ring: ['Focus ring', [0, 0, -1.7]],
      head: ['Lens hood', [0, 0, -2.3]],
      lens1: ['Precision lens', [0, 0, -3.3]],
      core: ['Crystal core', [0, 1.3, 0.9]],
      sight: ['Gun sight', [0, 0.9, 0]],
      vent1: ['Vents', [0, 0.9, 0.9]],
      vent2: ['Vents', [0, 0.9, 0.9]],
      vent3: ['Vents', [0, 0.9, 0.9]],
    },
  },
  typhoon: {
    size: 1.2,
    at: [0, -0.75, -1.8],
    on: { spare1: 'rack', spare2: 'rack', spare3: 'rack' },
    parts: {
      body: ['Launcher housing', [0, 0, 0.7]],
      sight: ['Aiming lenses', [1, 0, 0]],
      hatch: ['Reload hatch', [1.1, 0, 0.7]],
      rack: ['Loading tray', [1.9, 0, 0.7]],
      door1: ['Blast doors', [0, 1.1, -1.4]],
      door2: ['Blast doors', [0, 1.1, -1.4]],
      door3: ['Blast doors', [0, 1.1, -1.4]],
      vent1: ['Exhaust louvres', [0, 0, 1.7]],
      vent2: ['Exhaust louvres', [0, 0, 1.7]],
      vent3: ['Exhaust louvres', [0, 0, 1.7]],
      ...Object.fromEntries([1, 2, 3].map(n => [`spare${n}`, ['Rockets', [1.9, 0, 0.7]]])),
      ...Object.fromEntries(
        Array.from({ length: 12 }, (_, i) => [`rocket${i + 1}`, ['Rockets', [0, 0, -2.4]]]),
      ),
    },
  },
  furnace: {
    size: 1.15,
    at: [0, -0.92, -2],
    on: {
      nozzle: 'barrel',
      liner: 'barrel',
      prong1: 'barrel',
      prong2: 'barrel',
      prong3: 'barrel',
      vent1: 'cover',
      vent2: 'cover',
      vent3: 'cover',
      vent4: 'cover',
    },
    parts: {
      body: ['Burner housing', [0, 0, 0.4]],
      barrel: ['Heat shield', [0, 0, -0.9]],
      nozzle: ['Flame nozzle', [0, 0, -1.8]],
      liner: ['Flame nozzle', [0, 0, -1.8]],
      needle: ['Fuel gauge', [0.9, 0, 0.2]],
      hose: ['Fuel hose', [1, 0.3, 1]],
      cover: ['Vent cover', [0, 1.2, 0.4]],
      pump: ['Fuel pump', [0, 0.6, 0.4]],
      valves: ['Fuel valves', [0, 0, 1.1]],
      tank1: ['Fuel tanks', [0.3, 0, 1.8]],
      tank2: ['Fuel tanks', [-0.3, 0, 1.8]],
      ...Object.fromEntries([1, 2, 3].map(n => [`prong${n}`, ['Igniters', [0, 0, -2.4]]])),
      ...Object.fromEntries([1, 2, 3, 4].map(n => [`vent${n}`, ['Vents', [0, 1.6, 0.4]]])),
    },
  },
  // the plain guns, from the Keyblock to the Cloudburst
  cannon: {
    size: 1.35,
    at: [0, -0.51, -2.85],
    on: {},
    parts: {
      body: ['Receiver', [0, 0, 0.6]],
      barrel: ['Barrel', [0, 0, -1.6]],
      spring: ['Recoil spring', [0, 0, -0.7]],
      breech: ['Breech', [0, 0, 1.6]],
      case: ['Spent case', [1.6, 0, 0.4]],
      ...Object.fromEntries([1, 2, 3, 4].map(n => [`row${n}`, ['Shells', [0, 0.6 + n * 0.3, 0.6]]])),
    },
  },
  mg: {
    size: 1.5,
    at: [0, -0.425, -2.57],
    on: { lid: 'drum', shells: 'drum' },
    parts: {
      body: ['Receiver', [0, 0, 0.4]],
      barrel1: ['Barrels', [-0.25, 0, -1.4]],
      barrel2: ['Barrels', [0.25, 0, -1.4]],
      drum: ['Ammunition drum', [0, 0.7, 0.4]],
      shells: ['Shells', [0, 1.1, 0.4]],
      lid: ['Drum lid', [0, 1.6, 0.4]],
      bolt: ['Bolt', [0, 0, 1.2]],
      case: ['Spent case', [1.2, 0, 0.4]],
    },
  },
  flak: {
    size: 1.45,
    at: [0, -0.7, -2.8],
    on: { barrel: 'break', shells: 'break' },
    parts: {
      body: ['Receiver', [0, 0, 0.7]],
      break: ['Barrel block', [0, 0, -0.5]],
      barrel: ['Barrels', [0, 0, -1.7]],
      shells: ['Pellet shells', [0, 0, 0]],
      latch: ['Latch', [0, 1.1, 0.3]],
      rams: ['Recoil cylinders', [0, 0, 1.6]],
    },
  },
  missile: {
    size: 1.35,
    at: [0, -1, 0],
    on: {
      flap1: 'pods',
      flap2: 'pods',
      lens: 'eye',
      ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`rocket${i + 1}`, 'pods'])),
    },
    parts: {
      body: ['Turntable', [0, -0.6, 0]],
      pods: ['Launch pods', [0, 0, 0]],
      flap1: ['Exhaust flaps', [0, 0, 1]],
      flap2: ['Exhaust flaps', [0, 0, 1]],
      eye: ['Seeker eye', [0, 1.1, 0]],
      lens: ['Seeker eye', [0, 1.1, -0.5]],
      ...Object.fromEntries(
        Array.from({ length: 10 }, (_, i) => [`rocket${i + 1}`, ['Missiles', [0, 0, -1.8]]]),
      ),
    },
  },
  swarm: {
    size: 1.4,
    at: [0, -1, 0],
    on: { rod1: 'sleeve1', rod2: 'sleeve2' },
    parts: {
      body: ['Armoured well', [0, 0, 0]],
      lid: ['Launch lid', [0, 1.8, 0.6]],
      ...Object.fromEntries(
        [1, 2].flatMap(n =>
          ['sleeve', 'rod'].map(p => [`${p}${n}`, ['Lid rams', [n === 1 ? -0.7 : 0.7, 1, 0]]]),
        ),
      ),
      ...Object.fromEntries(
        Array.from({ length: 18 }, (_, i) => [`rocket${i + 1}`, ['Missiles', [0, 1.1, 0]]]),
      ),
    },
  },
  dual: {
    size: 1.3,
    at: [0, -0.68, -2.4],
    on: { ram: 'barrel', head: 'barrel', lens1: 'barrel', lens2: 'barrel' },
    parts: {
      body: ['Pulse chamber', [0, 0, 0.9]],
      barrel: ['Beam tube', [0, 0, -0.8]],
      ram: ['Recoil ram', [0, -1, -0.8]],
      head: ['Lens hood', [0, 0, -1.8]],
      lens1: ['Twin lenses', [0, 0.3, -2.8]],
      lens2: ['Twin lenses', [0, -0.3, -2.8]],
      core: ['Crystal core', [0, 1.3, 0.9]],
      sight: ['Gun sight', [0, 0.9, 0]],
      vent1: ['Vents', [0, 0.9, 0.9]],
      vent2: ['Vents', [0, 0.9, 0.9]],
      vent3: ['Vents', [0, 0.9, 0.9]],
    },
  },
};
// what stands on a shoulder by itself, and not in a turret
const RACKS = ['missile', 'swarm'],
  stands = gun => gun === 'hornet' || RACKS.includes(WP[gun]?.of ?? gun);
// the others are 3D models too, and in a mirror on a left arm, so that belts and doors are on the outside. See heavies.js
const mould = (q, w, a, b, bay, left) => {
  const { size, at, on, parts } = HEAVY[w],
    D = model(bay ? `${w}-bay` : w),
    paints = {
      plate: a,
      steel: mats.mineG,
      // the noses of missiles are pink on an enemy, and green on yours
      coil: RACKS.includes(w) ? mats.pink : mats.coil,
      dark: mats.frame,
      mark: mats.pink,
      lens: mats.glass,
    },
    by = {},
    g = new T.Group();
  g.position.set(...at);
  g.scale.setScalar(size);
  q.add(g);
  for (const part in D.joints.at) {
    const [name, [x, y, z]] = parts[part],
      o = (by[part] = new T.Group());
    o.position.set(...D.joints.at[part]);
    if (left) o.position.x *= -1;
    g.add(o);
    // doors and tanks in the second colour of the mech, so that they can be told from the housing
    const own = /^(door|tank|lid)/.test(part) ? { ...paints, plate: b, steel: b } : paints;
    D.all((geo, m) => GP(o, geo, m, 0, 0, 0, name, [left ? -x : x, y, z]), part, o, null, own, left);
  }
  for (const part in on) if (by[part]) by[on[part]]?.attach(by[part]);
  for (const part in by)
    Object.assign(by[part].userData, {
      home: by[part].position.clone(),
      to: new T.Quaternion(),
      by: new T.Quaternion(),
    });
  // only the glass of a lens glows, not what holds it
  for (const o of [...(by.lens1?.children ?? []), ...(by.lens2?.children ?? [])])
    o.userData.lens = o.material === mats.glass;
  // nor what clamps a coil
  for (const n of [1, 2, 3])
    for (const o of by[`coil${n}`]?.children ?? []) o.userData.coil = o.material === mats.coil;
  // the empty case is only there while it flies out
  if (by.case) by.case.visible = false;
  for (const n of [1, 2, 3]) if (by[`spare${n}`]) by[`spare${n}`].visible = false;
  // nobody sees the missiles of a storm while its lid is shut
  if (w === 'swarm' && !bay) for (const part in by) if (part.startsWith('rocket')) by[part].visible = false;
  g.userData.moulds = { w, by, left, bay, g };
  return g.userData.moulds;
};
// one repair drone. Its rings carry the rotors, and its arm has three pieces. put: how a piece of it is made
const FOLDING = { rotorL: 'ringL', rotorR: 'ringR', arm2: 'arm1', nozzle: 'arm2' };
const mender = (paints, put) => {
  const D = model('mender'),
    g = new T.Group(),
    by = {};
  for (const part in D.joints.at) {
    const o = (by[part] = new T.Group());
    o.position.set(...D.joints.at[part]);
    g.add(o);
    D.all(put, part, o, null, paints);
  }
  for (const part in FOLDING) by[FOLDING[part]].attach(by[part]);
  for (const part in by)
    Object.assign(by[part].userData, {
      home: by[part].position.clone(),
      to: new T.Quaternion(),
      by: new T.Quaternion(),
    });
  return { g, by };
};
// the paint of one, on your side and on the other
const menderPaint = foe => ({
  plate: foe ? mats.foeL : mats.mine,
  steel: mats.mineG,
  dark: mats.frame,
  coil: mats.coil,
  mark: foe ? mats.pink : mats.lens,
  lens: foe ? mats.glass : mats.pane,
});
const gunOn = (q, gun, a, b, bay, left) => {
  const w = WP[gun]?.of ?? gun;
  const f = mats.frame,
    pk = mats.pink,
    G = (...r) => GP(q, ...r);
  switch (w) {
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
    case 'cannon':
    case 'mg':
    case 'flak':
    case 'rail':
    case 'rotary':
    case 'burst':
    case 'laser':
    case 'llaser':
    case 'micron':
    case 'dual':
    case 'furnace':
    case 'typhoon': {
      const { size, at } = HEAVY[w];
      mould(q, w, a, b, bay, left);
      return at[2] + model(w).joints.muzzle[2] * size;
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
    if (o.userData.moulds) (m.moulds ??= {})[sl] = o.userData.moulds;
  });
// the back end of a gun, where an arm holds it, as a box, or nothing for one without a model of its own. The bay's models
// have more in them, so it is measured on the one for fights
const heels = {},
  heel = (gun, left) => {
    const w = WP[gun]?.of ?? gun;
    if (!HEAVY[w]) return null;
    if (!heels[w]) {
      const { size, at } = HEAVY[w],
        { joints, all } = model(w),
        l = [];
      for (const part in joints.at)
        all(
          geo => {
            const P = geo.attributes.position;
            for (let i = 0; i < P.count; i++)
              l.push(
                [P.getX(i), P.getY(i), P.getZ(i)].map((v, k) => at[k] + (v + joints.at[part][k]) * size),
              );
            return new T.Object3D();
          },
          part,
          null,
          null,
          { plate: 1, steel: 1, coil: 1, dark: 1, mark: 1, lens: 1 },
        );
      const z = Math.max(...l.map(p => p[2])),
        end = l.filter(p => p[2] > z - 0.08);
      heels[w] = [Math.min, Math.max].map(f => [0, 1, 2].map(k => f(...end.map(p => p[k]))));
    }
    const [lo, hi] = heels[w];
    return left
      ? [
          [-hi[0], lo[1], lo[2]],
          [-lo[0], hi[1], hi[2]],
        ]
      : [lo, hi];
  };
// shoulder mounts: racks sit straight on the plate, guns get a small turret
const rackOn = (g, gun, a, b, bay) => {
  const w = WP[gun]?.of ?? gun;
  const f = mats.frame,
    pk = mats.pink,
    G = (...r) => GP(g, ...r);
  if (w === 'none') return -2;
  if (w === 'missile' || w === 'swarm') {
    const { size, at } = HEAVY[w];
    mould(g, w, a, b, bay);
    return at[2] + model(w).joints.muzzle[2] * size;
  }
  if (w === 'hornet') {
    const M = mould(g, w, a, b, bay);
    // in the bay the drones lie in it, folded. The nests are marked on their floor
    if (bay)
      M.stowed = model(w).joints.nests.map(([x, y, z]) => {
        const { g: d, by } = mender(menderPaint(), (geo, m, at, to) => {
            const o = mesh(geo, m, at, 0, null, to);
            o.userData.part = 'Welding drones';
            return o;
          }),
          home = new T.Group();
        home.position.set(x, y + MENDER.sits, z);
        home.userData.part = 'Welding drones';
        home.userData.ex = V(x, 1.6, z * 0.6);
        home.add(d);
        M.g.add(home);
        play({ by }, model('mender').joints.moves.Unfold, 0);
        return d;
      });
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

// what fills the gap under a mount where the armour slopes away. down: from where to where, in metres below the mount
const footOn = (g, gun, down) => {
  if (!down) return;
  const [from, to] = down;
  if ((WP[gun]?.of ?? gun) === 'swarm') {
    // its well goes down into the shoulder by itself, unless that falls away steeply
    const { size } = HEAVY.swarm,
      deep = 1 + 0.4 * size,
      h = to - deep;
    if (h > 0)
      GP(g, tg(1.7 * size, h, 1.2 * size), mats.frame, 0, -deep - h / 2, 0, 'Mounting plate', [0, -1.2, 0]);
    return;
  }
  const h = to - from,
    small = gun === 'ams',
    shape = new T.CylinderGeometry(small ? 0.62 : 0.92, small ? 0.7 : 0.98, h, 10);
  GP(g, shape, mats.frame, 0, -from - h / 2, small || stands(gun) ? 0 : 0.3, 'Mounting plate', [0, -1.2, 0]);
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

export { counterOn, footOn, GP, gunOn, HEAVY, heel, mender, menderPaint, rackOn, rig };
