// The shapes of your ten later mechs, and of the four that factions sell. The Wagtail, the Currawong and the Bunyip are drawn in mechs.js with the enemies.
import * as T from 'three';
import { V } from './core.js';
import { KIND } from './balance.js';
import { mesh } from './geometry.js';
import { cyl, mats, tg } from './mechs.js';
import { rackOn } from './weapon-models.js';
import { has, joints, part } from './model.js';

/* a, b: main and second paint, as names in `mats`. Boxes are [width, height, depth, taper x, taper z, slide], as `tg`
   takes them, and forward is -z.
   shell, nose: with the height and depth they sit at. glass: height and depth of the windscreen. side: flanks.
   pad: shoulder armour. leg, arm: how thick they are. back: where heat sinks and countermeasures sit
   trim: everything else. add(shape, paint, [x, y, z], component in the bay, which way it flies, turned by) */
const ball = (r, y = 1, z = 1) => new T.SphereGeometry(r, 12, 9).scale(1, y, z),
  disc = (r, d) => new T.CylinderGeometry(r, r, d, 14).rotateX(Math.PI / 2);
// flat plates between rings of points, each ring the same number of them, with an end at the first and the last. Every
// plate has its own shade, so an edge stays an edge
const skin = rings => {
  const p = [],
    mid = l => l.reduce((a, q) => a.map((v, i) => v + q[i] / l.length), [0, 0, 0]),
    tri = (...l) => l.forEach(q => p.push(...q)),
    n = rings[0].length;
  for (let r = 1; r < rings.length; r++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [rings[r - 1][i], rings[r - 1][(i + 1) % n], rings[r][(i + 1) % n], rings[r][i]];
      tri(a, b, c);
      tri(a, c, d);
    }
  for (const [l, way] of [
    [rings[0], -1],
    [rings.at(-1), 1],
  ])
    for (let i = 0; i < n; i++) {
      const a = l[i],
        b = l[(i + 1) % n];
      way > 0 ? tri(mid(l), a, b) : tri(mid(l), b, a);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
};
// a flat plate between two copies of the same outline, whichever way round they are given
const slab = (a, b) => {
  const [p, q, r, o] = [...a.slice(0, 3), b[0]].map(l => V(...l)),
    out = q.sub(p).cross(r.sub(p)).dot(o.sub(p)) > 0;
  return skin(out ? [a, b] : [a.toReversed(), b.toReversed()]);
};
// a hull along z, front first. Each cut is [z, bottom, top, half width there, half width at the top, bevel]
const hull = cuts =>
  skin(
    cuts
      .map(([z, lo, hi, w, t = w, c = 0.3]) => {
        const m = lo + (hi - lo) * 0.45;
        return [
          [t - c, hi, z],
          [-t + c, hi, z],
          [-t, hi - c * 0.7, z],
          [-w, m, z],
          [-w + c, lo, z],
          [w - c, lo, z],
          [w, m, z],
          [t, hi - c * 0.7, z],
        ];
      })
      .reverse()
      .map(l => l.reverse()),
  );
// a block with bevelled corners: as wide, high and deep as told, narrower at the top and bottom by `t` and `b`
const plate = (w, h, d, c = 0.25, t = 1, b = 1, sl = 0) =>
  skin(
    [
      [-h / 2, b],
      [h / 2, t],
    ].map(([y, k]) => {
      const x = (w / 2) * k,
        z = (d / 2) * k,
        s = y > 0 ? sl : 0;
      return [
        [x - c, y, z + s],
        [x, y, z - c + s],
        [x, y, -z + c + s],
        [x - c, y, -z + s],
        [-x + c, y, -z + s],
        [-x, y, -z + c + s],
        [-x, y, z - c + s],
        [-x + c, y, z + s],
      ];
    }),
  );
// a drum across the leg, and a rod between two points in the same plane
const drum = (r, l) => new T.CylinderGeometry(r, r, l, 12).rotateZ(Math.PI / 2);
const both = f => [-1, 1].forEach(f);
// for the Palm Cockatoo: where its eyes are, how far out its flanks sit, how far its legs lean out, where
// its lamps are, the letter of a side,
// and every paint of one part, each a mesh
const EYE = [0, joints.head[1] - 0.2, joints.head[2] - 1.9],
  SIDE = 2.15 * KIND.cockatoo.w,
  LEAN = 0.12,
  LAMP = [2.21, 1.02, -2.58],
  LR = s => (s < 0 ? 'L' : 'R'),
  less = (a, b) => a.map((n, i) => n - b[i]),
  all = (put, name, to, at, paints, flip) =>
    has(name).flatMap(k =>
      paints[k] ? [put(part(`${name}.${k}`, [0, 0, 0], flip), paints[k], at, to)] : [],
    );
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
  // a barrel with a blade on the front
  wombat: {
    a: 'mineG',
    b: 'mineD',
    shell: [[4.1, 3.3, 4.5, 0.75, 0.75, 0], 1.7, 0.2],
    nose: [[3, 1.8, 1.5, 0.8, 0.6, 0.3], 1.5, -2.7],
    glass: [2.85, -1.9],
    side: [2.3, 2.9, 3.8, 0.7, 0.7, 0],
    pad: [2.7, 1.7, 3.1, 0.65, 0.7],
    leg: 1.3,
    arm: 1.12,
    back: [3.9, 2.1],
    trim: add => {
      add(ball(1.9, 0.62, 0.8), 'mineG', [0, 3, 1.1], 'rump', [0, 6, 2.6]);
      add(tg(4.6, 1.3, 0.45, 0.9, 0.7), 'mineL', [0, 0.35, -3.2], 'blade', [0, -0.8, -5], [0.25, 0, 0]);
      both(s => {
        add(tg(0.4, 1, 1.4), 'frame', [s * 1.5, 0.5, -2.5], 'blade', [s * 0.8, -0.6, -3.6]);
        add(tg(0.8, 0.6, 0.6, 0.5, 0.6), 'mineD', [s * 1.35, 3.6, -0.9], 'ears', [s * 1.4, 5, -0.6]);
      });
    },
  },
  // a huge bill, and shoulders built for racks
  // a palm cockatoo: the one that comes as a 3D model, see model.js. The crest is its aerials. Everything here says which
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
        m.rotor = { g: q, sec, v: 0 };
        return [x, y - 0.24, z - 4.45];
      }
      if (w === 'missile' && s < 0) {
        all(put, 'pod', g, [0, 0, 0], { plate: 'mineD', dark: 'frame' });
        return [-1.6, -0.75, -1.2];
      }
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
    // a laser is the lamp low on the flank, and needs no turret
    chest: (put, g, w, s) => {
      if (w !== 'laser' && w !== 'llaser') return null;
      const r = w === 'laser' ? 0.3 : 0.2;
      g.scale.setScalar(1);
      g.position.set(s * LAMP[0], LAMP[1], LAMP[2]);
      put(cyl(r + 0.08, 0.3), 'mineL', [0, 0, 0], g);
      put(cyl(r, 0.12), 'glass', [0, 0, -0.16], g);
      return [0, 0, -0.4];
    },
    limb: (put, hip, s) => {
      const lean = new T.Group(),
        [h, kn, sh, an] = Array.from({ length: 4 }, () => new T.Group()),
        flip = s > 0,
        skin = { plate: 'mineD', drum: 'mineL', dark: 'frame' };
      lean.position.set(-s * joints.hip[0], 0, 0);
      lean.rotation.z = s * LEAN;
      hip.add(lean);
      lean.add(h);
      h.add(kn);
      kn.add(sh);
      sh.add(an);
      kn.position.set(...joints.knee);
      sh.position.set(...joints.shin);
      an.position.set(...joints.foot);
      all(put, 'thigh', h, [0, 0, 0], skin, flip);
      all(put, 'knee', kn, [0, 0, 0], { ...skin, plate: 'mineG' }, flip);
      all(put, 'shin', sh, [0, 0, 0], skin, flip);
      all(put, 'foot', an, [0, 0, 0], { ...skin, plate: 'mineG' }, flip);
      const y = -joints.knee[1] - joints.foot[1],
        z = -joints.knee[2] - joints.foot[2];
      return {
        h,
        kn,
        sh,
        an,
        bend: {
          long: Math.hypot(y, z),
          rest: Math.atan2(z, y),
          short: Math.hypot(joints.shin[1], joints.shin[2]),
          back: Math.atan2(-joints.shin[2], -joints.shin[1]),
          lean: LEAN,
          sole: 0.38,
        },
      };
    },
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
  // a great white: a fin that is a radar, and a notched prow for ramming. Drawn as plates, on legs of its own that bend
  // backwards and are pushed by rams
  greatwhite: {
    a: 'mineG',
    b: 'mineL',
    // hunched: highest behind the shoulders, and one straight slope from there down to the prow
    shell: [
      () =>
        hull([
          [-2.7, 0.7, 3.2, 1.6, 1.15, 0.35],
          [-1.2, 0.15, 3.9, 1.9, 1.4, 0.4],
          [0.9, 0.2, 4.7, 1.95, 1.5, 0.4],
          [2.1, 0.8, 4.4, 1.7, 1.3, 0.4],
          [3, 1.6, 3.4, 1.2, 0.95, 0.3],
        ]),
      0,
      0,
    ],
    // the prow: low, blunt and closed. No eyes and no mouth, only plates that step over one another
    nose: [
      () =>
        hull([
          [-5.25, 1.15, 1.72, 0.55, 0.42, 0.1],
          [-4.4, 1.05, 2.12, 1.02, 0.74, 0.2],
          [-2.4, 0.95, 3.1, 1.56, 1.12, 0.3],
        ]),
      0,
      0,
    ],
    glass: [2.35, -3.9],
    // what sees is a dark slot under the edge of the shield, all the way round
    visor: () =>
      hull([
        [-1.3, -0.72, -0.44, 0.48, 0.48, 0.05],
        [-0.5, -0.32, 0.03, 0.8, 0.8, 0.05],
        [1.5, 0.62, 0.98, 1.16, 1.16, 0.05],
      ]),
    visorPaint: 'frame',
    // the shield lies over the whole prow, flat, and hangs past its front
    brow: () =>
      hull([
        [-2.0, -1.08, -0.92, 0.62, 0.5, 0.04],
        [-0.9, -0.62, -0.38, 0.98, 0.84, 0.06],
        [1.3, 0.36, 0.62, 1.32, 1.14, 0.08],
      ]),
    side: () =>
      hull([
        [-2.9, -1.35, 0.25, 0.8, 0.66, 0.2],
        [-2.3, -1.65, 0.85, 1.12, 0.85, 0.3],
        [0.9, -1.35, 1.95, 1.15, 0.9, 0.3],
        [2.4, -0.45, 1.5, 0.85, 0.65, 0.25],
      ]),
    pad: () =>
      hull([
        [-1.6, -0.5, 0.7, 1.05, 0.85, 0.12],
        [-1, -0.7, 1.15, 1.35, 1, 0.18],
        [0.95, -0.7, 1.2, 1.35, 1, 0.18],
        [1.5, -0.4, 0.75, 1.05, 0.85, 0.12],
      ]),
    leg: 1,
    arm: 1.12,
    // how much lower the elbow is than on the others
    reach: 0.95,
    back: [4.4, 2.3],
    // a rack sits low, behind the flank
    pod: [3.75, 0.9, 0.82],
    // the autocannon has two barrels here, one over the other
    twin: 0.82,
    trim: add => {
      // the fin, swept back, with a sharp front edge. Its tip is painted
      const ring = (y, a, b, w) => [
          [0, y, a],
          [-w, y, a + (b - a) * 0.4],
          [-w * 0.6, y, b],
          [w * 0.6, y, b],
          [w, y, a + (b - a) * 0.4],
        ],
        at = k => ring(4.3 + 3.9 * k, -1.1 + 3.4 * k, 2 + 1.5 * k, 0.4 - 0.22 * k);
      add(skin([at(0), at(0.74)]), 'mineG', [0, 0, 0], 'dorsal', [0, 6.4, 1.2]);
      add(skin([at(0.78), at(1)]), 'mineD', [0, 0, 0], 'dorsal', [0, 7.4, 1.6]);
      add(plate(1, 0.5, 3.4, 0.2, 0.8), 'frame', [0, 4.45, 0.5], 'dorsal', [0, 5.2, 0.8]);
      // the lower prow is set back under the upper one, so the seam between them is a line of shadow
      add(
        hull([
          [-4.85, 0.8, 1.3, 0.5, 0.5, 0.12],
          [-4.1, 0.42, 1.4, 0.92, 0.92, 0.2],
          [-2.3, 0.2, 1.5, 1.42, 1.42, 0.3],
        ]),
        'mineL',
        [0, 0, 0],
        'chin',
        [0, -1.8, -5.6],
      );
      // a sensor box let into the blunt end: a slot in a frame
      add(plate(0.74, 0.3, 0.12, 0.04), 'frame', [0, 1.45, -5.26], 'prow', [0, 0.6, -6.4]);
      add(tg(0.5, 0.07, 0.06), 'mineL', [0, 1.45, -5.33], 'prow', [0, 0.6, -6.8]);
      both(s => {
        // three plates along the seam, each stepping up from the last
        const wide = z =>
          (z < -4.4 ? 0.55 + ((z + 5.25) / 0.85) * 0.47 : 1.02 + ((z + 4.4) / 2) * 0.54) + 0.02;
        [
          [-5.1, -4.45, 1.32, 1.14],
          [-4.4, -3.55, 1.2, 0.96],
          [-3.5, -2.45, 1.04, 0.74],
        ].forEach(([z0, z1, y0, y1]) => {
          const at = (z, y, o) => [s * (wide(z) + o), y, z],
            l = o => [at(z0, 1.62, o), at(z1, 1.62 + (z1 - z0) * 0.12, o), at(z1, y1, o), at(z0, y0, o)];
          add(slab(l(-0.12), l(0.07)), 'mineG', [0, 0, 0], 'prow', [s * 1.4, 0.4, -5.2]);
        });
        // louvres in the front of each flank, behind a frame, and more on top
        add(tg(1.4, 1.35, 0.14, 0.9), 'frame', [s * 2.75, 1.32, -2.84], 'gills', [s * 3.4, 0.2, -4]);
        for (let i = 0; i < 4; i++)
          add(
            tg(1.45 - i * 0.05, 0.13, 0.5),
            i % 2 ? 'mineL' : 'mineG',
            [s * 2.75, 0.84 + i * 0.32, -2.96],
            'gills',
            [s * 3.4, 0.2 + i * 0.3, -4.4],
            [0.6, 0, s * 0.22],
          );
        add(tg(1.15, 0.14, 1.9), 'frame', [s * 2.75, 3.5, 0], 'gills', [s * 3.4, 3.6, 0.6], [-0.34, 0, 0]);
        for (let i = 0; i < 4; i++)
          add(
            tg(1.1, 0.1, 0.32),
            'mineL',
            [s * 2.75, 3.4 + i * 0.15, -0.6 + i * 0.44],
            'gills',
            [s * 3.4, 4 + i * 0.2, 0.6],
            [0.5, 0, 0],
          );
        // the belly plates under the flanks
        add(plate(1.5, 0.55, 3, 0.25, 1, 0.7), 'mineL', [s * 1.2, 0.05, -0.8], 'core', [s * 0.6, -1.4, -2]);
      });
    },
    // the outer plate of each shoulder hangs clear of the arm
    shoulder: (put, g, s) => {
      put(plate(0.34, 1.7, 2.1, 0.12, 0.95, 0.6), 'mineL', [s * 1.6, -0.2, 0], g, [0, 0, s * 0.16]);
      put(plate(0.5, 0.2, 1.5, 0.08), 'mineD', [s * 0.35, 1.8, 0], g);
      put(plate(1.45, 1.5, 1.6, 0.25, 0.85), 'mineG', [s * 0.35, -1.55, 0], g);
      put(drum(0.6, 1.95), 'frame', [s * 0.35, -2.75, 0], g);
      put(drum(0.3, 2.2), 'mineL', [s * 0.35, -2.75, 0], g);
    },
    legs: (put, { h, kn, an }, s, L) => {
      const x = s * 0.2;
      // hip: a drum, with a big plate over it that swings with the leg
      put(drum(0.95, 2.1), 'frame', [x, 0, 0], h);
      put(plate(2.5, 1.8, 2.9, 0.4, 0.75, 1), 'mineG', [x + s * 0.12, -0.05, -0.15], h);
      put(plate(0.25, 1, 1.4, 0.1), 'mineD', [x + s * 1.42, -0.1, -0.15], h);
      // thigh, in a frame and a sleeve, short enough to leave the knee room
      put(plate(1.1, 2.9 * L, 1.3, 0.2), 'frame', [x, -1.8 * L, 0], h);
      put(plate(2.2, 1.75 * L, 2.3, 0.35, 1.05, 0.85), 'mineL', [x, -1.85 * L, -0.12], h);
      // knee: the plate in front hangs from the thigh
      put(drum(0.72, 2.5), 'frame', [x, 0, 0], kn);
      put(drum(0.4, 2.75), 'mineL', [x, 0, 0], kn);
      put(plate(2.3, 1.7, 0.8, 0.26, 0.85, 0.75), 'mineG', [x, -3.1 * L, -1.3], h, [-0.12, 0, 0]);
      put(plate(1.2, 0.3, 0.2, 0.06), 'mineD', [x, -2.75 * L, -1.72], h, [-0.12, 0, 0]);
      // shin
      put(plate(1, 3 * L, 1.1, 0.2), 'frame', [x, -1.9 * L, 0], kn);
      put(plate(2.1, 2.1 * L, 2.1, 0.35, 0.8, 1.05), 'mineG', [x, -1.85 * L, -0.12], kn);
      put(plate(1.2, 1.5 * L, 0.3, 0.1, 0.9), 'mineL', [x, -1.8 * L, -1.2], kn);
      // ankle, and a foot with three toes in front and two behind
      put(drum(0.55, 2.25), 'frame', [x, 0, 0], an);
      put(drum(0.3, 2.45), 'mineL', [x, 0, 0], an);
      put(plate(2.1, 0.75, 2.1, 0.35, 0.6), 'mineL', [x, -0.32, -0.15], an);
      for (const q of [-1, 0, 1]) {
        put(
          plate(1.08, 0.74, 1.25, 0.16, 0.8, 1, 0.1),
          'mineG',
          [x + q * 1, -0.45, -1.4 + Math.abs(q) * 0.25],
          an,
          [0, -q * 0.3, 0],
        );
        put(
          plate(0.98, 0.5, 0.4, 0.1, 0.85, 1, 0.08),
          'mineG',
          [x + q * 1.21, -0.56, -2.08 + Math.abs(q) * 0.33],
          an,
          [0, -q * 0.3, 0],
        );
      }
      for (const q of [-1, 1])
        put(plate(0.85, 0.6, 1.3, 0.15, 0.7, 1, -0.12), 'mineG', [x + q * 0.62, -0.52, 1.2], an, [
          0,
          q * 0.35,
          0,
        ]);
    },
    // rams, as [parent, where it is held, child, where its rod ends, length of the barrel and of the rod, radius]
    rams: L => [
      ['h', [-1.15 * L, 1.15], 'kn', [-1.25 * L, 1.15], 2.4, 2.4, 0.25],
      ['kn', [-1.45 * L, 1.2], 'an', [-0.1, 1.25], 1.18, 1.18, 0.19],
    ],
  },
  // striped, long in the jaw, with a stiff tail
  thylacine: {
    a: 'mineL',
    b: 'mineG',
    shell: [[2.4, 2.4, 4.8, 0.75, 0.8, 0.1], 1.75, 0],
    nose: [[1.5, 1.4, 2.8, 0.6, 0.4, 0.2], 1.6, -3.5],
    glass: [2.65, -2.1],
    side: [1.4, 2, 3.3, 0.75, 0.7, 0.2],
    pad: [1.5, 1.3, 2.3, 0.6, 0.65, 0.2],
    leg: 0.9,
    arm: 0.9,
    back: [3.4, 1.4],
    trim: add => {
      add(tg(1, 0.35, 2.4, 0.7, 0.7), 'mineG', [0, 0.85, -4], 'jaw', [0, -1, -5.4], [0.12, 0, 0]);
      both(s =>
        add(
          tg(0.7, 1.2, 0.35, 0.5, 0.7),
          'mineG',
          [s * 0.8, 3.6, -1.2],
          'ears',
          [s * 1.2, 5.4, 0],
          [0, 0, -s * 0.2],
        ),
      );
      // the stripes, over its back
      for (let i = 0; i < 5; i++)
        add(tg(2.1 - i * 0.12, 0.16, 0.34, 0.9, 1), 'mineD', [0, 2.98, 0.1 + i * 0.52], 'stripes', [
          0,
          5.4,
          1 + i * 0.7,
        ]);
      add(tg(0.6, 0.6, 3.8, 0.6, 0.4), 'mineL', [0, 1.7, 4], 'tail', [0, 0.4, 5], [-0.12, 0, 0]);
    },
  },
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
