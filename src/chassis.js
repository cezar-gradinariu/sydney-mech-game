// The shapes of your later mechs, and of the four that factions sell. Those that came as 3D models are put together in frames.js, and the Wagtail, the Currawong and the Bunyip are drawn in mechs.js with the enemies.
import * as T from 'three';
import { V } from './core.js';
import { KIND } from './balance.js';
import { mesh } from './geometry.js';
import { cyl, mats, tg } from './mechs.js';
import { rackOn } from './weapon-models.js';
import { frame, limb } from './frames.js';
import { model } from './model.js';

/* a, b: main and second paint, as names in `mats`. Boxes are [width, height, depth, taper x, taper z, slide], as `tg`
   takes them, and forward is -z.
   shell, nose: with the height and depth they sit at. glass: height and depth of the windscreen. side: flanks.
   pad: shoulder armour. leg, arm: how thick they are. back: where heat sinks and countermeasures sit
   trim: everything else. add(shape, paint, [x, y, z], component in the bay, which way it flies, turned by) */
const ball = (r, y = 1, z = 1) => new T.SphereGeometry(r, 12, 9).scale(1, y, z),
  disc = (r, d) => new T.CylinderGeometry(r, r, d, 14).rotateX(Math.PI / 2);
const both = f => [-1, 1].forEach(f);
// for the Palm Cockatoo: where its eyes are, how far out its flanks sit, where its lamps are, and the letter of a side
const { all, joints, part } = model('cockatoo'),
  EYE = [0, joints.head[1] - 0.2, joints.head[2] - 1.9],
  SIDE = 2.15 * KIND.cockatoo.w,
  LAMP = [2.21, 1.02, -2.58],
  LR = s => (s < 0 ? 'L' : 'R'),
  less = (a, b) => a.map((n, i) => n - b[i]);
const CHASSIS = {
  // round, with round ears
  quokka: {
    a: 'mine',
    b: 'mineL',
    shell: [[2.5, 2.7, 3.3, 0.7, 0.65, 0.1], 1.7, 0],
    nose: [[1.7, 1.3, 1.5, 0.7, 0.6, 0.2], 1.35, -2.1],
    glass: [2.6, -1.35],
    side: [1.2, 1.9, 2.5, 0.75, 0.7, 0.1],
    pad: [1.3, 1.2, 1.8, 0.7, 0.7],
    leg: 0.78,
    arm: 0.72,
    back: [3.3, 1.5],
    trim: add => {
      both(s => {
        add(disc(0.72, 0.4), 'mine', [s * 0.95, 3.95, 0.1], 'ears', [s * 1.2, 5.4, 0.6], [0, 0, -s * 0.2]);
        add(
          disc(0.42, 0.46),
          'mineD',
          [s * 0.95, 3.95, 0.06],
          'ears',
          [s * 1.2, 5.4, -0.4],
          [0, 0, -s * 0.2],
        );
      });
      add(ball(0.3), 'frame', [0, 1.85, -2.85], 'snout', [0, 0.4, -5.4]);
      add(tg(0.45, 0.4, 2.6, 0.7, 0.6), 'mineD', [0, 0.7, 2.9], 'tail', [0, 0, 4.2], [-0.35, 0, 0]);
    },
  },
  // long, low and spotted
  quoll: {
    a: 'mineD',
    b: 'mine',
    shell: [[2.3, 2.3, 5, 0.75, 0.75, 0.2], 1.7, -0.3],
    nose: [[1.6, 1.3, 2.4, 0.65, 0.35, 0.3], 1.35, -3.5],
    glass: [2.5, -2.3],
    side: [1.4, 2, 3.4, 0.75, 0.65, 0.3],
    pad: [1.6, 1.2, 2.6, 0.6, 0.6, 0.4],
    leg: 0.88,
    arm: 0.88,
    back: [3.2, 1.7],
    trim: add => {
      both(s => {
        add(
          tg(0.6, 1.1, 0.4, 0.4, 0.6),
          'mineD',
          [s * 0.8, 3.5, -1.4],
          'ears',
          [s * 1.2, 5.2, 0],
          [0, 0, -s * 0.25],
        );
        for (const [y, z, r] of [
          [2.3, -1.2, 0.26],
          [1.7, -0.1, 0.32],
          [2.5, 0.8, 0.24],
          [1.5, 1.3, 0.22],
        ])
          add(
            new T.CylinderGeometry(r, r, 0.12, 9).rotateZ(Math.PI / 2),
            'mineL',
            [s * (1.19 - (y - 1.7) * 0.16), y, z],
            'spots',
            [s * 2.2, 2.6, 2],
          );
      });
      for (let i = 0; i < 3; i++)
        add(
          tg(0.75 - i * 0.12, 0.6 - i * 0.08, 1.7),
          i % 2 ? 'mineL' : 'mineD',
          [0, 1.3 + i * 0.42, 3.2 + i * 1.45],
          'tail',
          [0, 0.4 + i * 0.3, 3 + i],
          [-0.28, 0, 0],
        );
    },
  },
  // low and slim, with tall ears, a very long nose and aerials along its back
  bandicoot: {
    a: 'mineG',
    b: 'mineD',
    shell: [[2.1, 2.2, 4.2, 0.7, 0.75, 0.1], 1.7, -0.1],
    nose: [[1.3, 1.2, 3.2, 0.5, 0.3, 0.2], 1.25, -3.4],
    glass: [2.45, -1.9],
    side: [1.3, 1.9, 3, 0.7, 0.65, 0.2],
    pad: [1.3, 1, 2.3, 0.55, 0.6, 0.3],
    leg: 0.8,
    arm: 0.8,
    back: [3.1, 1.6],
    trim: add => {
      add(ball(0.24), 'frame', [0, 0.95, -5.1], 'snout', [0, 0.3, -6]);
      both(s => {
        add(
          tg(0.75, 2.4, 0.3, 0.45, 0.7),
          'mineD',
          [s * 0.75, 4, -0.7],
          'ears',
          [s * 1.2, 5.6, 0],
          [0.3, 0, -s * 0.22],
        );
        // the pale bars across its flanks
        for (let i = 0; i < 3; i++)
          add(
            tg(0.1, 1.5 - i * 0.2, 0.32, 1, 1, 0.3),
            'mineL',
            [s * (0.98 + i * 0.01), 1.75, 0.5 + i * 0.75],
            'bars',
            [s * 2.2, 2.4, 2],
            [0, 0, s * 0.16],
          );
        add(
          new T.CylinderGeometry(0.05, 0.09, 2.6, 6),
          'frame',
          [s * 0.5, 4.1, 1.5],
          'whips',
          [s * 1.4, 5, 2.6],
          [0.5, 0, -s * 0.25],
        );
      });
      add(tg(0.4, 0.4, 3.2, 0.6, 0.5), 'mineD', [0, 0.95, 3.4], 'tail', [0, 0, 4.4], [-0.2, 0, 0]);
    },
  },
  // tall and thin, with a long bill
  brolga: {
    a: 'mineL',
    b: 'mineG',
    shell: [[2, 3.4, 3.3, 0.7, 0.7, 0.1], 1.9, 0],
    nose: [[1.3, 1.5, 1.4, 0.7, 0.6, 0.3], 1.6, -2.1],
    glass: [3, -1.5],
    side: [1.1, 2.4, 2.7, 0.8, 0.7, 0.1],
    pad: [1.1, 1.5, 2.6, 0.6, 0.8, 0.2],
    leg: 0.6,
    arm: 0.82,
    back: [3.9, 1.6],
    trim: add => {
      add(tg(0.5, 0.45, 3.6, 0.7, 0.8), 'mineD', [0, 2.35, -3.8], 'bill', [0, 0.6, -5.6], [-0.06, 0, 0]);
      add(tg(1.3, 0.5, 1.7, 0.7, 0.7), 'mineD', [0, 3.75, -1], 'crest', [0, 6.6, -2]);
      both(s => {
        for (let i = 0; i < 3; i++)
          add(
            tg(0.14, 2.6 - i * 0.5, 0.8, 1, 0.5, 0.2),
            i % 2 ? 'mineG' : 'mineL',
            [s * (0.85 + i * 0.12), 1.5 - i * 0.1, 2.1 + i * 0.75],
            'fins',
            [s * 1.6, 0.6, 3.4 + i],
            [0.5, 0, s * 0.12],
          );
      });
    },
  },
  // low and wide, with a shield of a back
  wombat: frame('wombat', {
    a: 'mineG',
    b: 'mineD',
    mark: 'mineL',
    own: { R: ['cannon', 'flak'], L: ['cannon', 'laser', 'llaser'] },
    back: [5.15, 1.9],
  }),
  // a huge bill, and shoulders built for racks
  // a palm cockatoo: the one that comes as a 3D model, see model.js. The crest is its aerials. Everything here says which
  // part goes where, and it stands on legs of its own, in three pieces like a bird's
  cockatoo: {
    whole: true,
    a: 'mineD',
    b: 'mineG',
    waist: joints.torso,
    shell: [() => part('core.plate', [0, 1.7, 0]), 1.7, 0],
    nose: [() => part('prow.plate', [0, 1.3, -2.4]), 1.3, -2.4],
    glass: [EYE[1], EYE[2]],
    visor: () => part('head.dark', less(EYE, joints.head)),
    visorPaint: 'frame',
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
    leg: 1,
    arm: 1,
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
  pelican: {
    a: 'mineL',
    b: 'mineD',
    shell: [[3, 3.2, 3.9, 0.85, 0.8, 0.1], 1.7, 0],
    nose: [[1.9, 1.3, 1.6, 0.8, 0.7, 0.2], 1.9, -2.4],
    glass: [2.9, -1.75],
    side: [2.5, 2.6, 3.8, 0.9, 0.9, 0],
    pad: [1.7, 1.5, 2.6, 0.8, 0.7],
    leg: 1,
    arm: 0.9,
    back: [3.9, 2.2],
    trim: add => {
      add(tg(1, 0.35, 5, 0.8, 0.85), 'mineG', [0, 2.05, -4.6], 'bill', [0, 1, -5.6], [-0.05, 0, 0]);
      // the pouch hangs, so it tapers downwards
      add(
        tg(1, 1.3, 4, 0.6, 0.55, 0.5).rotateZ(Math.PI),
        'mine',
        [0, 1.25, -4.2],
        'bill',
        [0, -1, -5.6],
        [-0.05, 0, 0],
      );
      both(s =>
        add(
          tg(0.3, 1.5, 4.4, 1, 0.7, 0.4),
          'mineD',
          [s * 2.2, 3.35, 0.9],
          'fins',
          [s * 2, 4.4, 2.4],
          [0.12, 0, -s * 0.5],
        ),
      );
    },
  },
  // all jaw and scales
  saltie: {
    a: 'mineD',
    b: 'mineG',
    shell: [[3.7, 2.9, 5.6, 0.8, 0.8, 0], 1.7, 0.3],
    nose: [[2.6, 1.4, 2, 0.8, 0.7, 0.2], 1.9, -3.2],
    glass: [2.9, -2.3],
    side: [2.3, 2.7, 4.2, 0.75, 0.8, 0],
    pad: [2.9, 2, 3.6, 0.6, 0.7],
    leg: 1.32,
    arm: 1.15,
    back: [4.5, 2.7],
    trim: add => {
      add(tg(1.9, 0.75, 4.2, 0.75, 0.85), 'mineD', [0, 2.1, -5.6], 'jaw', [0, 1.6, -6], [-0.04, 0, 0]);
      add(tg(1.8, 0.5, 3.9, 0.9, 0.95), 'mineG', [0, 1.05, -5.3], 'jaw', [0, -1.6, -6], [0.1, 0, 0]);
      both(s => {
        for (let i = 0; i < 4; i++)
          add(
            new T.ConeGeometry(0.16, 0.6, 5),
            'mineL',
            [s * 0.75, 1.55, -4.2 - i * 0.9],
            'jaw',
            [s * 1.4, 0, -6],
            [Math.PI, 0, 0],
          );
        add(ball(0.42), 'mineG', [s * 0.85, 3.35, -2.9], 'crest', [s, 5.6, -3.6]);
        for (let i = 0; i < 4; i++)
          add(
            tg(0.45, 0.95 - i * 0.12, 0.9, 0.3, 0.4, 0.2),
            'mineG',
            [s * 0.75, 3.45 - i * 0.22, -0.6 + i * 1.05],
            'scutes',
            [s * 0.8, 4.6, 1 + i * 0.5],
          );
      });
      add(tg(1.5, 1.1, 3.2, 0.7, 0.8), 'mineD', [0, 0.9, 4], 'tail', [0, 0, 4], [-0.2, 0, 0]);
      add(tg(0.8, 0.7, 2.6, 0.6, 0.7), 'mineG', [0, 1.35, 6.5], 'tail', [0, 0.2, 5.4], [-0.1, 0, 0]);
    },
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
  // broad and low, with claws at its shoulders and a fan behind
  yabby: {
    a: 'mineD',
    b: 'mineL',
    shell: [[3.8, 2.4, 4.8, 0.8, 0.75, 0.1], 1.6, 0.1],
    nose: [[2.4, 1.3, 1.7, 0.7, 0.5, 0.2], 1.5, -2.9],
    glass: [2.35, -1.95],
    side: [2.1, 2.2, 3.7, 0.7, 0.75, 0],
    pad: [2.6, 1.9, 3.2, 0.7, 0.6, 0.3],
    leg: 1.2,
    arm: 1.25,
    back: [3.3, 2],
    trim: add => {
      both(s => {
        // a claw, open
        add(
          tg(1.2, 0.8, 2.7, 0.7, 0.8),
          'mineD',
          [s * 2.6, 1, -3.1],
          'claws',
          [s * 3.4, 0.4, -5.6],
          [0, s * 0.18, 0],
        );
        add(
          tg(0.5, 0.6, 2, 0.6, 0.5),
          'mineL',
          [s * 1.75, 0.95, -4.5],
          'claws',
          [s * 2, 0, -7],
          [0, -s * 0.3, 0],
        );
        add(
          tg(0.65, 0.7, 2.2, 0.6, 0.5),
          'mineL',
          [s * 3, 1.05, -5],
          'claws',
          [s * 4, 0.2, -7.4],
          [0, s * 0.3, 0],
        );
        add(
          new T.CylinderGeometry(0.04, 0.08, 4.4, 6),
          'frame',
          [s * 0.8, 3.1, -3.6],
          'feelers',
          [s * 1.6, 4.4, -5],
          [-0.95, 0, -s * 0.3],
        );
        add(ball(0.28), 'frame', [s * 0.75, 2.75, -2.7], 'eyes', [s, 4.6, -3.6]);
      });
      for (let i = 0; i < 3; i++)
        add(
          tg(2.6 - i * 0.4, 0.9 - i * 0.14, 1),
          i % 2 ? 'mineL' : 'mineD',
          [0, 1.5 - i * 0.24, 2.9 + i * 0.95],
          'tail',
          [0, 0.5, 4 + i],
          [-0.16, 0, 0],
        );
      add(tg(3, 0.2, 1.5, 0.6, 0.8), 'mineL', [0, 0.75, 5.7], 'tail', [0, 0, 7.4], [-0.2, 0, 0]);
    },
  },
  // long folded wings and a hooked bill
  albatross: {
    a: 'mineL',
    b: 'mineD',
    shell: [[2.7, 2.9, 4.4, 0.8, 0.75, 0.2], 1.8, 0],
    nose: [[1.7, 1.5, 1.7, 0.7, 0.6, 0.2], 1.9, -2.7],
    glass: [2.95, -1.8],
    side: [1.9, 2.4, 3.4, 0.8, 0.75, 0.1],
    pad: [1.5, 1.3, 2.7, 0.7, 0.7],
    leg: 0.86,
    arm: 0.88,
    back: [3.7, 1.8],
    trim: add => {
      add(tg(0.7, 0.6, 3.1, 0.75, 0.85), 'mineG', [0, 2.2, -4.2], 'bill', [0, 1, -5.8], [-0.05, 0, 0]);
      add(tg(0.5, 0.9, 0.5, 0.9, 0.7), 'mineG', [0, 1.7, -5.6], 'bill', [0, 0.4, -7.2]);
      both(s => {
        // in three parts, folded back along its sides
        for (let i = 0; i < 3; i++)
          add(
            tg(0.2, 1.3 - i * 0.25, 3.4 - i * 0.3, 1, 0.6, 0.2),
            i % 2 ? 'mineL' : 'mineD',
            [s * (1.75 + i * 0.3), 3.7 - i * 0.32, 1.7 + i * 1.5],
            'wings',
            [s * (3 + i), 4.4, 2.4 + i * 1.6],
            [0.16, s * 0.1, -s * 0.35],
          );
      });
      add(tg(1.4, 0.25, 1.8, 0.8, 0.7), 'mineD', [0, 1.7, 3.1], 'tail', [0, 0.6, 4.8], [-0.2, 0, 0]);
    },
  },
  // a very long lizard with radiators down its back
  perentie: {
    a: 'mineG',
    b: 'mine',
    shell: [[3.2, 2.9, 5.6, 0.8, 0.8, 0.1], 1.7, 0.2],
    nose: [[2, 1.4, 2.6, 0.7, 0.5, 0.2], 1.7, -3.6],
    glass: [2.85, -2.4],
    side: [2.1, 2.5, 4.2, 0.75, 0.75, 0],
    pad: [2.3, 1.6, 3.2, 0.65, 0.7],
    leg: 1.15,
    arm: 1.02,
    back: [4.6, 2.6],
    trim: add => {
      add(tg(1.4, 0.4, 2.6, 0.7, 0.7), 'mineL', [0, 0.95, -4], 'jaw', [0, -1.2, -5.6], [0.08, 0, 0]);
      both(s => {
        for (let i = 0; i < 5; i++)
          add(
            tg(0.12, 1.5 - Math.abs(i - 2) * 0.22, 0.75, 1, 0.7, 0.1),
            i % 2 ? 'mineL' : 'mineD',
            [s * 0.7, 3.7, -1 + i * 0.95],
            'radiators',
            [s * 1.6, 5.8, -0.6 + i],
            [0, 0, -s * 0.16],
          );
        for (const [y, z, r] of [
          [2.1, -0.9, 0.34],
          [1.5, 0.4, 0.3],
          [2.3, 1.5, 0.32],
        ])
          add(
            new T.CylinderGeometry(r, r, 0.12, 9).rotateZ(Math.PI / 2),
            'mineL',
            [s * (1.62 - (y - 1.7) * 0.2), y, z],
            'spots',
            [s * 2.8, 2.4, 1.6],
          );
      });
      for (let i = 0; i < 3; i++)
        add(
          tg(1.4 - i * 0.35, 1 - i * 0.22, 2.5, 0.8, 0.8),
          i % 2 ? 'mine' : 'mineG',
          [0, 1.05 - i * 0.12, 4.1 + i * 2.1],
          'tail',
          [0, 0, 4.6 + i * 1.4],
          [-0.08, 0, 0],
        );
    },
  },
  // seven more that came as 3D models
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
    own: { R: ['cannon'], L: ['mg'] },
  }),
  // two of the raiders' own. Their marks are pink
  dingo: frame('dingo', {
    a: 'foe',
    b: 'foeL',
    mark: 'pink',
    own: { R: ['mg', 'llaser'], L: ['llaser', 'mg'] },
  }),
  cassowary: frame('cassowary', {
    a: 'foe',
    b: 'foeL',
    mark: 'pink',
    mast: 'pink',
    own: { R: ['cannon'], L: ['laser', 'llaser'] },
  }),
};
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
