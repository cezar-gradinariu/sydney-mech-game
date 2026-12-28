// Puts a mech together out of the parts of its 3D model (model.js), in the way mechs.js asks for.
import * as T from 'three';
import { V } from './core.js';
import { cyl, mats } from './mechs.js';
import { model } from './model.js';
import { gunOn, rackOn } from './weapon-models.js';

const LR = s => (s < 0 ? 'L' : 'R');
// one leg, from the hip down. The thigh and the shin stay parallel, see `fold` in mechs.js. The model has the left one
const limb =
  (kind, skin, knee, { all, joints } = model(kind)) =>
  (put, hip, s) => {
    const lean = new T.Group(),
      [h, kn, sh, an] = Array.from({ length: 4 }, () => new T.Group()),
      flip = s > 0;
    lean.position.set(-s * joints.hip[0], 0, 0);
    lean.rotation.z = s * joints.lean;
    hip.add(lean);
    lean.add(h);
    h.add(kn);
    kn.add(sh);
    sh.add(an);
    kn.position.set(...joints.knee);
    sh.position.set(...joints.shin);
    an.position.set(...joints.foot);
    all(put, 'thigh', h, [0, 0, 0], skin, flip);
    all(put, 'knee', kn, [0, 0, 0], { ...skin, plate: knee }, flip);
    all(put, 'shin', sh, [0, 0, 0], skin, flip);
    all(put, 'foot', an, [0, 0, 0], { ...skin, plate: knee }, flip);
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
        lean: joints.lean,
        sole: joints.sole,
      },
    };
  };
/* a, b, mark, mast: paints, as names in `mats`: the main one, the second, and those of its markings and of what stands on
   its back. own: the weapons each arm of the model shows, and `tubes` those it launches from its left arm. Any other gun is
   bolted on in their place. back: height and depth of the
   countermeasures, if they don't fit behind the cockpit */
const frame = (kind, { a, b, mark, mast = b, own, tubes = [], back }) => {
  const M = model(kind),
    { all, box, has, joints, part } = M,
    foe = a === 'foe',
    skin = { plate: a, drum: foe ? 'foeL' : a === 'mineL' ? 'mineG' : 'mineL', dark: 'frame' },
    skin2 = { ...skin, plate: b },
    // everything in one colour but what is dark
    one = c => ({ plate: c, drum: c, dark: 'frame' }),
    rest = (paints, but) => ({ ...paints, [but]: undefined }),
    [low, high] = box.lid,
    // the middle of the cockpit, and where the plates over it are measured from
    eye = [0, (low[1] + high[1]) / 2, low[2] + (high[2] - low[2]) * 0.4],
    roof = [0, eye[1] + 0.57, eye[2] + 0.4],
    at = [0, 0, joints.arm[2]],
    // both elbows, from the shoulder as mechs.js places it
    has2 = s => has(`fore${LR(s)}`).length > 0,
    front = s => joints[`front${LR(s)}`] ?? joints[`front${LR(-s)}`],
    does = (s, w) => own[LR(s)].includes(w) || (s < 0 && tubes.includes(w)),
    pad = s => has(`pad${LR(s)}`)[0];
  return {
    whole: true,
    a,
    b,
    waist: joints.torso,
    armY: joints.arm[1],
    shell: [() => part('core.plate', [0, 1.7, 0]), 1.7, 0],
    nose: [() => part('prow.plate', [0, 1.3, -2.4]), 1.3, -2.4],
    glass: [eye[1], eye[2]],
    visor: () => part('eye.dark', eye),
    visorPaint: 'frame',
    brow: () => part('lid.plate', roof),
    mast: has('mast').includes('plate') && (() => part('mast.plate')),
    mastPaint: mast,
    side: s => part(`flank${LR(s)}.plate`, [s * 2.15 * ((-joints.arm[0] - 0.5) / 3.35), 1.9, 0.1]),
    flank: (put, g, s) => {
      all(put, `flank${LR(s)}`, g, [0, 0, 0], rest(skin, 'plate'));
      for (const o of all(put, `jets${LR(s)}`, g, [0, 0, 0], skin)) {
        o.userData.comp = 'jets';
        o.userData.ex = V(-s * 0.6, -1, 4);
      }
    },
    pad: s => part(`pad${LR(s)}.${pad(s)}`, [s * 0.35, 0.55, -joints.arm[2]]),
    leg: 1,
    arm: 1,
    back: back ?? [Math.max(box.core[1][1], high[1]) + 0.45, Math.min(box.core[1][2] - 0.6, 2.3)],
    pod: [Math.max(box.flankL[1][1], box.flankR[1][1]) + 0.6, 0.5, 0.75],
    hips: (put, hip, m) => {
      all(put, 'hips', hip, [0, 0, 0], skin);
      // each piece of the tail hangs from the one before
      m.tail = joints.tail.map((p, i) => {
        const g = new T.Group();
        g.position.set(...p);
        all(put, `tail${i + 1}`, g, [0, 0, 0], one(i % 2 ? b : a));
        return g;
      });
      m.tail.forEach((g, i) => (i ? m.tail[i - 1] : hip).add(g));
      if (m.tail[0]) {
        m.tail[0].userData.comp = 'hips';
        m.tail[0].userData.ex = V(0, 0, 0);
      }
    },
    trim: add => {
      for (const [n, paints, comp, ex] of [
        ['core', rest(skin, 'plate'), 'core', [0, 0.4, 4]],
        ['prow', rest(skin2, 'plate'), 'core', [0, 0.4, -4.4]],
        ['lid', rest(skin, 'plate'), 'cockpit', [0, 5.6, -3]],
        ['mast', rest(one(mast), 'plate'), 'aerial', [0, 5.6, 1.6]],
      ])
        for (const k of has(n)) if (paints[k]) add(part(`${n}.${k}`), paints[k], [0, 0, 0], comp, ex);
    },
    // the rest of the shoulder, a gun on it, and the upper arm
    shoulder: (put, g, s) => {
      all(put, `pad${LR(s)}`, g, at, rest(skin, pad(s)));
      all(put, `mark${LR(s)}`, g, at, one(mark));
      all(put, `top${LR(s)}`, g, at, skin2);
      all(put, `arm${LR(s)}`, g, at, skin2);
    },
    fore: (put, e, s, w) => {
      const [x, y, z] = joints[`elbow${LR(s)}`];
      e.position.set(x, y, z + joints.arm[2]);
      // an arm that is all launcher gets the other forearm when it has to carry a gun
      if (has2(s)) all(put, `fore${LR(s)}`, e, [0, 0, 0], skin);
      else if (!does(s, w)) all(put, `fore${LR(-s)}`, e, [0, 0, 0], skin, true);
    },
    // says where shots leave
    gun: (put, g, w, sec, m) => {
      const s = sec === 'RA' ? 1 : -1,
        S = LR(s),
        [x, y] = joints[`muzzle${S}`];
      if (does(s, w)) {
        all(put, `gun${S}`, g, [0, 0, 0], skin2);
        if (joints[`turn${S}`]) {
          const q = new T.Group();
          q.position.set(...joints[`turn${S}`]);
          g.add(q);
          all(put, `turn${S}`, q, [0, 0, 0], skin);
          m.rotors.push({ g: q, sec, v: 0 });
        }
        return s < 0 && tubes.includes(w) ? joints.tubesL : joints[`muzzle${S}`];
      }
      // an empty arm ends where the model's does without its gun
      if (w === 'none') return [0, 0, front(s)];
      const z = front(s) + 1.7;
      g.position.set(has2(s) ? x : 0, has2(s) ? y : 0, z);
      if (w === 'missile' || w === 'swarm')
        return [g.position.x, g.position.y, z + rackOn(g, w, mats[a], mats[b])];
      return null;
    },
    // what goes on a shoulder. The model has places for lasers in its flanks, and some have launchers up there. `to` is
    // for what only the bay shows
    chest: (put, to, w, s, g) => {
      const launch = joints.rack && /missile|swarm/.test(w),
        lamp = joints.lamp && /laser/.test(w);
      if (!launch && !lamp) return null;
      const [x, y, z] = launch ? joints.rack : joints.lamp;
      g.scale.setScalar(1);
      g.position.set(-s * x, y, z);
      if (lamp && to) {
        const r = w === 'laser' ? 0.3 : 0.2;
        put(cyl(r + 0.08, 0.3), foe ? 'foeL' : 'mineL', [0, 0, 0], to);
        put(cyl(r, 0.12), 'glass', [0, 0, -0.16], to);
      }
      return [0, 0, -0.4];
    },
    limb: limb(kind, skin, b, M),
  };
};

export { frame, limb };
