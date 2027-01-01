// How every mech is put together. All of them came as 3D models: frames.js builds most, and the Palm Cockatoo is here.
import * as T from 'three';
import { V } from './core.js';
import { KIND } from './balance.js';
import { mesh } from './geometry.js';
import { cyl, mats } from './mechs.js';
import { rackOn } from './weapon-models.js';
import { frame, limb } from './frames.js';
import { model } from './model.js';

/* a, b: main and second paint, as names in `mats`. Forward is -z.
   shell, nose: with the height and depth they sit at. glass: height and depth of the windscreen. side: flanks.
   pad: shoulder armour. back: where heat sinks and countermeasures sit
   trim: everything else. add(shape, paint, [x, y, z], component in the bay, which way it flies, turned by) */
// for the Palm Cockatoo: where its eyes are, how far out its flanks sit, where its lamps are, and the letter of a side
const { all, joints, part } = model('cockatoo'),
  EYE = [0, joints.head[1] - 0.2, joints.head[2] - 1.9],
  SIDE = 2.15 * KIND.cockatoo.w,
  LAMP = [2.21, 1.02, -2.58],
  LR = s => (s < 0 ? 'L' : 'R'),
  less = (a, b) => a.map((n, i) => n - b[i]);
const CHASSIS = {
  // low and wide, with a shield of a back
  wombat: frame('wombat', {
    a: 'mineG',
    b: 'mineD',
    mark: 'mineL',
    own: { R: ['cannon', 'flak'], L: ['cannon', 'laser', 'llaser'] },
    back: [5.15, 1.9],
  }),
  // spikes all over its back and shoulders, in the lightest paint. Its left arm is a claw, see melee.js
  echidna2: frame('echidna2', {
    a: 'mineD',
    b: 'mineG',
    mark: 'mineL',
    mast: 'mineL',
    own: { R: ['cannon', 'mg', 'flak'], L: [] },
  }),
  // a palm cockatoo, built from its model by itself. The crest is its aerials. Everything here says which
  // part goes where, and it stands on legs of its own, in three pieces like a bird's
  cockatoo: {
    a: 'mineD',
    b: 'mineG',
    waist: joints.torso,
    shell: [() => part('core.plate', [0, 1.7, 0]), 1.7, 0],
    nose: [() => part('prow.plate', [0, 1.3, -2.4]), 1.3, -2.4],
    glass: [EYE[1], EYE[2]],
    visor: () => part('head.dark', less(EYE, joints.head)),
    visorPaint: 'frame',
    armY: joints.arm[1],
    brow: () => part('head.plate', less([0, EYE[1] + 0.57, EYE[2] + 0.4], joints.head)),
    mast: () => part('crest.plate', less([0, 0, 0], joints.head)),
    side: s => part(`flank${LR(s)}.plate`, [s * SIDE, 1.9, 0.1]),
    flank: (put, g, s) => {
      all(put, `flank${LR(s)}`, g, [0, 0, 0], { drum: 'mineL', dark: 'frame' });
      for (const o of all(put, `jets${LR(s)}`, g, [0, 0, 0], { drum: 'mineL', dark: 'frame' })) {
        o.userData.comp = 'jets';
        o.userData.ex = V(-s * 0.6, -1, 4);
      }
    },
    pad: s => part(`pad${LR(s)}.plate`, [s * 0.35, 0.55, -joints.arm[2]]),
    back: [3.4, 2.5],
    pod: [4.3, 0.5, 0.75],
    hips: (put, hip) => all(put, 'hips', hip, [0, 0, 0], { plate: 'mineD', drum: 'mineL', dark: 'frame' }),
    trim: add => {
      add(part('core.drum'), 'mineL', [0, 0, 0], 'core', [0, 3, 0.6]);
      add(part('crest.drum', less([0, 0, 0], joints.head)), 'mineL', [0, 0, 0], 'aerial', [0, 5.6, 1.6]);
      add(part('core.dark'), 'frame', [0, 0, 0], 'core', [0, 0.4, 4]);
      add(part('prow.dark'), 'frame', [0, 0, 0], 'core', [0, 0.4, -4.4]);
    },
    // the upper arm, and what stands on the shoulder: a dish on the right, a spotlight on the left
    shoulder: (put, g, s) => {
      const at = [0, 0, joints.arm[2]];
      all(put, `arm${LR(s)}`, g, at, { plate: 'mineG' });
      for (const o of all(put, `top${LR(s)}`, g, at, { plate: 'mineG', drum: 'mineL', dark: 'frame' })) {
        o.userData.comp = 'dish';
        o.userData.ex = V(0, 2.6, 0);
      }
    },
    fore: (put, e, s, w) => {
      const own = s < 0 && /missile|swarm/.test(w),
        [x, y, z] = joints[`elbow${LR(s)}`];
      e.position.set(x, y, z + joints.arm[2]);
      // with a rack on it the left arm ends at the elbow. For a gun it gets the same forearm as the right
      all(
        put,
        own ? 'elbow' : 'fore',
        e,
        [0, 0, 0],
        { plate: 'mineD', drum: 'mineL', dark: 'frame' },
        s < 0 && !own,
      );
    },
    // the six barrels of the autocannon, and the ten tubes of the missiles, are the model's own. Anything else is bolted
    // on in their place. Says where shots leave, for its own
    gun: (put, g, w, sec, m) => {
      const s = sec === 'RA' ? 1 : -1,
        skin = { plate: 'mineD', drum: 'mineL', dark: 'frame' },
        [x, y, z] = joints.barrels;
      if (w === 'cannon' && s > 0) {
        all(put, 'cannon', g, [0, 0, 0], skin);
        const q = new T.Group();
        q.position.set(x, y, z);
        q.rotation.x = -0.054;
        g.add(q);
        all(put, 'barrels', q, [0, 0, 0], skin);
        m.rotors.push({ g: q, sec, v: 0 });
        return [x, y - 0.24, z - 4.45];
      }
      if (w === 'missile' && s < 0) {
        all(put, 'pod', g, [0, 0, 0], { plate: 'mineD', dark: 'frame' });
        return [-1.6, -0.75, -1.2];
      }
      if (w === 'none') return [0, 0, -2];
      if (w === 'missile' || w === 'swarm') {
        const mz = [s * 1.35, -0.75, 0.2],
          rack = new T.Group();
        rack.position.set(...mz);
        rack.scale.setScalar(0.78);
        g.add(rack);
        const out = rackOn(rack, w, mats.mineD, mats.mineG);
        return [mz[0], mz[1], mz[2] + out * 0.78];
      }
      g.position.set(s * x, y, 0);
    },
    // a laser is the lamp low on the flank, and needs no turret. Its lens shows only in the bay
    chest: (put, to, w, s, g) => {
      if (w !== 'laser' && w !== 'llaser') return null;
      const r = w === 'laser' ? 0.3 : 0.2;
      g.scale.setScalar(1);
      g.position.set(s * LAMP[0], LAMP[1], LAMP[2]);
      if (to) {
        put(cyl(r + 0.08, 0.3), 'mineL', [0, 0, 0], to);
        put(cyl(r, 0.12), 'glass', [0, 0, -0.16], to);
      }
      return [0, 0, -0.4];
    },
    limb: limb('cockatoo', { plate: 'mineD', drum: 'mineL', dark: 'frame' }, 'mineG'),
  },
  // a fin that is a radar, and a notched prow for ramming
  greatwhite: frame('greatwhite', {
    a: 'mineG',
    b: 'mineL',
    mark: 'mineD',
    own: { R: ['cannon'], L: ['laser', 'llaser'] },
    tubes: ['missile', 'swarm'],
    // ahead of the fin
    back: [4.5, -0.6],
  }),
  // hoops over its back, where the stripes would be
  thylacine: frame('thylacine', {
    a: 'mineL',
    b: 'mineG',
    mark: 'mineD',
    mast: 'mineD',
    own: { R: ['mg', 'cannon'], L: ['laser', 'llaser'] },
    back: [4.2, 2],
  }),
  lorikeet: frame('lorikeet', {
    a: 'mineL',
    b: 'mine',
    mark: 'mineD',
    mast: 'mineD',
    own: { R: ['llaser', 'laser'], L: ['llaser', 'laser'] },
    back: [3.75, 1.9],
  }),
  stingray: frame('stingray', {
    a: 'mineG',
    b: 'mineG',
    mark: 'mineL',
    mast: 'mineL',
    own: { R: ['mg'], L: ['mg'] },
  }),
  wallaby: frame('wallaby', {
    a: 'mine',
    b: 'mineL',
    mark: 'mineD',
    own: { R: ['mg', 'cannon'], L: ['llaser', 'laser', 'mg'] },
  }),
  cockatosaurus: frame('cockatosaurus', {
    a: 'mineL',
    b: 'mineD',
    mark: 'mineG',
    mast: 'mineD',
    own: { R: ['mg'], L: [] },
    tubes: ['missile', 'swarm'],
  }),
  kangaroo: frame('kangaroo', {
    a: 'mineD',
    b: 'mine',
    mark: 'mineL',
    steel: 'mineG',
    own: { R: ['cannon'], L: ['mg'] },
  }),
  // the second squad, all built from one kit
  wren: frame('wren', {
    a: 'mine',
    b: 'mineL',
    mark: 'mineG',
    mast: 'mineL',
    own: { R: ['mg', 'llaser'], L: ['llaser', 'laser'] },
  }),
  bilby: frame('bilby', {
    a: 'mineL',
    b: 'mineG',
    mark: 'mineD',
    mast: 'mineG',
    own: { R: ['llaser', 'laser', 'mg'], L: ['llaser', 'laser'] },
  }),
  gecko: frame('gecko', {
    a: 'mine',
    b: 'mineD',
    mark: 'mineL',
    own: { R: ['cannon', 'flak', 'laser'], L: ['llaser', 'laser', 'mg'] },
  }),
  quoll: frame('quoll', {
    a: 'mineD',
    b: 'mine',
    mark: 'mineL',
    own: { R: ['laser', 'llaser', 'cannon'], L: [] },
    tubes: ['missile', 'swarm'],
  }),
  possum: frame('possum', {
    a: 'mineG',
    b: 'mineD',
    mark: 'mineL',
    own: { R: ['mg', 'cannon', 'llaser'], L: ['llaser', 'laser', 'mg'] },
  }),
  brolga: frame('brolga', {
    a: 'mineL',
    b: 'mineG',
    mark: 'mineD',
    mast: 'mineD',
    own: { R: ['rail', 'cannon', 'laser'], L: ['llaser', 'laser'] },
    tubes: ['missile', 'swarm'],
  }),
  frilled: frame('frilled', {
    a: 'mine',
    b: 'mineL',
    mark: 'mineD',
    mast: 'mineL',
    own: { R: ['cannon', 'mg'], L: ['laser', 'llaser'] },
  }),
  pelican: frame('pelican', {
    a: 'mineL',
    b: 'mineD',
    mark: 'mineG',
    own: { R: ['laser', 'cannon', 'rail'], L: ['mg', 'llaser', 'laser'] },
  }),
  saltie: frame('saltie', {
    a: 'mineD',
    b: 'mineG',
    mark: 'mineL',
    own: { R: ['rail', 'cannon'], L: [] },
  }),
  // round, on two legs, with a row of eyes and two fangs. Its left arm is a claw with a grapple in it, see grapple.js
  wolfspider: frame('wolfspider', {
    a: 'mineG',
    b: 'mine',
    mark: 'mineL',
    mast: 'mineD',
    own: { R: ['cannon', 'flak', 'rail'], L: [] },
  }),
  tassie: frame('tassie', {
    a: 'mineG',
    b: 'mineD',
    mark: 'mineL',
    own: { R: ['cannon', 'mg'], L: ['flak', 'cannon', 'mg'] },
  }),
  redbelly: frame('redbelly', {
    a: 'mineD',
    b: 'mineL',
    mark: 'mineG',
    own: { R: ['mg', 'cannon'], L: ['llaser', 'laser'] },
  }),
  // a drill on one arm, and a gun in a claw on the other
  python: frame('python', {
    a: 'mineL',
    b: 'mineG',
    mark: 'mineD',
    own: { R: ['laser', 'cannon', 'rail'], L: ['laser', 'llaser', 'mg'] },
  }),
  // on six legs, with its guns on trunnions
  funnelweb: frame('funnelweb', {
    a: 'mineD',
    b: 'mineG',
    mark: 'mineL',
    own: { R: [], L: ['laser', 'llaser', 'cannon'] },
    tubes: ['missile', 'swarm'],
  }),
};
// the raiders' own, with pink marks, and each again in your paint for when you have put one together
const RAIDERS = {
  magpie: {
    ours: ['mineL', 'mineD', 'mineG'],
    back: [4.35, 1.4],
    own: { R: ['mg', 'flak', 'laser'], L: ['laser', 'mg'] },
    tubes: ['missile', 'swarm'],
  },
  goanna: {
    ours: ['mineG', 'mine', 'mineD'],
    own: { R: ['cannon', 'laser'], L: ['cannon', 'laser'] },
    tubes: ['missile', 'swarm'],
  },
  kookaburra: {
    ours: ['mineL', 'mineG', 'mineD'],
    back: [5.4, 1.4],
    own: { R: ['rail', 'laser'], L: ['llaser', 'laser'] },
  },
  koala: {
    ours: ['mineG', 'mineL', 'mineD'],
    back: [5.6, 1.6],
    own: { R: ['flak', 'cannon'], L: ['flak', 'laser', 'llaser'] },
  },
  redback: {
    ours: ['mineD', 'mineG', 'mineL'],
    back: [4.55, 1.8],
    mast: true,
    own: { R: ['mg'], L: ['llaser'] },
    tubes: ['missile', 'swarm'],
  },
  dingo: {
    ours: ['mine', 'mineL', 'mineD'],
    back: [4, 0.5],
    own: { R: ['mg', 'llaser'], L: ['llaser', 'mg'] },
  },
  cassowary: {
    ours: ['mineD', 'mine', 'mineL'],
    back: [5.2, 1.8],
    mast: true,
    own: { R: ['cannon'], L: ['laser', 'llaser'] },
  },
};
for (const [k, { ours, mast, ...more }] of Object.entries(RAIDERS))
  for (const [name, [a, b, mark]] of [
    [k, ['foe', 'foeL', 'pink']],
    [k + '2', ours],
  ])
    CHASSIS[name] = frame(k, { a, b, mark, ...(mast && { mast: mark }), ...more });
// the ones they have stolen
const STOLEN = {
  geckoR: { own: { R: ['cannon', 'flak', 'laser'], L: ['llaser', 'laser', 'mg'] } },
  wolfspiderR: { own: { R: ['cannon', 'flak', 'rail'], L: [] } },
  kangarooR: { rim: 'pink', own: { R: ['cannon'], L: ['mg'] } },
  pelicanR: { own: { R: ['laser', 'cannon', 'rail'], L: ['mg', 'llaser', 'laser'] } },
  greatwhiteR: {
    own: { R: ['cannon'], L: ['laser', 'llaser'] },
    tubes: ['missile', 'swarm'],
    back: [4.5, -0.6],
  },
};
for (const [k, more] of Object.entries(STOLEN))
  CHASSIS[k] = frame(KIND[k].as, { a: 'foe', b: 'foeL', mark: 'pink', ...more });
// the scorpion is put together in scorpion.js, and only its paints are asked for here
CHASSIS.blackrock = { a: 'rock', b: 'mineG', waist: 0 };
CHASSIS.blackrockR = { a: 'foe', b: 'foeL', waist: 0 };
// bolts a mech's own trimmings to its torso, each knowing its name and where it goes when exploded
const trim = (X, mats, torso) =>
  X.trim((g, paint, at, comp, ex, turn) => {
    const o = mesh(g, mats[paint], at, 0, null, torso);
    if (turn) o.rotation.set(...turn);
    o.userData.comp = comp;
    o.userData.ex = V(...ex);
    return o;
  });

export { CHASSIS, trim };
