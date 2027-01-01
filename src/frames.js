// Puts a mech together out of the parts of its 3D model (model.js), in the way mechs.js asks for.
import * as T from 'three';
import { V } from './core.js';
import { beltOn } from './belt.js';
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
// one leg of a machine with six, as `stride` in mechs.js moves it. The model has those on the left. `f` is in a group that
// points the way the thigh does at rest
const crawler = (kind, i, s, skin, knee, put, hip) => {
  const { all, joints } = model(kind),
    J = joints.legs[i],
    flip = s > 0,
    side = ([x, y, z]) => [flip ? -x : x, y, z],
    [c, rest, f, sh] = Array.from({ length: 4 }, () => new T.Group()),
    [x, y, z, w] = J.turn;
  hip.add(c);
  c.add(rest);
  rest.add(f);
  f.add(sh);
  c.position.set(...side(J.coxa));
  rest.position.set(...side(J.femur));
  rest.quaternion.set(x, flip ? -y : y, flip ? -z : z, w);
  sh.position.set(...side(J.shin));
  all(put, `coxa${i + 1}`, c, [0, 0, 0], { ...skin, plate: knee }, flip);
  all(put, `femur${i + 1}`, f, [0, 0, 0], skin, flip);
  all(put, `shin${i + 1}`, sh, [0, 0, 0], { ...skin, plate: knee }, flip);
  const foot = side(J.foot),
    back = rest.quaternion.clone().invert(),
    // from the hip to the foot, as the thigh sees it
    end = V(...foot)
      .sub(rest.position)
      .applyQuaternion(back);
  return {
    c,
    f,
    sh,
    foot,
    back,
    at: rest.position,
    a: [J.shin[1], J.shin[2]],
    b: [end.y - J.shin[1], end.z - J.shin[2]],
  };
};
// the three on one side
const trio = (kind, skin, knee) => (put, hip, s) => {
  const h = new T.Group();
  hip.add(h);
  const six = [0, 1, 2].map(i => crawler(kind, i, s, skin, knee, put, h));
  // the middle one stands for all three where only one is asked for
  return { h, six, sh: six[1].sh };
};
/* a, b, mark, mast: paints, as names in `mats`: the main one, the second, and those of its markings and of what stands on
   its back. own: the weapons each arm of the model shows, and `tubes` those it launches from the arm with tubes on it. Any other gun is
   bolted on in their place. back: height and depth of the
   countermeasures, if they don't fit behind the cockpit. rim: the paint of the shoulders' second colour, for a mech
   without markings */
const frame = (kind, { a, b, mark, mast = b, rim, own, tubes = [], back, steel = 'frame' }) => {
  const M = model(kind),
    { all, box, has, joints, part } = M,
    foe = a === 'foe',
    skin = {
      plate: a,
      drum: foe ? 'foeL' : a === 'mineL' ? 'mineG' : 'mineL',
      dark: 'frame',
      // joints, rams and guns, on a model that tells them from its gaps
      steel,
      lens: 'glass',
    },
    skin2 = { ...skin, plate: b },
    // everything in one colour but what is dark
    one = c => ({ plate: c, drum: c, dark: 'frame', steel }),
    rest = (paints, but) => ({ ...paints, [but]: undefined }),
    [low, high] = box.lid,
    // the middle of the cockpit, and where the plates over it are measured from
    eye = [0, (low[1] + high[1]) / 2, low[2] + (high[2] - low[2]) * 0.4],
    roof = [0, eye[1] + 0.57, eye[2] + 0.4],
    at = [0, 0, joints.arm[2]],
    // both elbows, from the shoulder as mechs.js places it
    has2 = s => has(`fore${LR(s)}`).length > 0,
    front = s => joints[`front${LR(s)}`] ?? joints[`front${LR(-s)}`],
    tubed = (s, w) => joints[`tubes${LR(s)}`] && tubes.includes(w),
    // an enemy with an arm to spare still has the gun on it
    does = (s, w) => own[LR(s)].includes(w) || tubed(s, w) || (foe && w === 'none'),
    // where a laser goes that the model has no place for: low on the front of the flank
    lamp = joints.lamp ?? [
      (box.flankL[0][0] + box.flankL[1][0]) / 2,
      box.flankL[0][1] * 0.6 + box.flankL[1][1] * 0.4,
      box.flankL[0][2],
    ],
    pad = s => has(`pad${LR(s)}`)[0],
    // an arm that is a claw, with every joint of the model's own
    clawed = s => joints.claw && s < 0;
  return {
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
        // eyes of glass, and fangs
        ['eye', { lens: 'glass' }, 'cockpit', [0, 0.4, -5.4]],
        ['fang', one(mark), 'core', [0, 0.4, -4.4]],
      ])
        for (const k of has(n)) if (paints[k]) add(part(`${n}.${k}`), paints[k], [0, 0, 0], comp, ex);
    },
    // the rest of the shoulder, a gun on it, and the upper arm
    shoulder: (put, g, s) => {
      all(put, `pad${LR(s)}`, g, at, rest({ ...skin, ...(rim && { drum: rim }) }, pad(s)));
      all(put, `mark${LR(s)}`, g, at, one(mark));
      all(put, `top${LR(s)}`, g, at, skin2);
      if (!clawed(s)) all(put, `arm${LR(s)}`, g, at, skin2);
    },
    fore: (put, e, s, w) => {
      // a claw aims from the shoulder
      if (clawed(s)) return void e.position.set(...at);
      const [x, y, z] = joints[`elbow${LR(s)}`];
      e.position.set(x, y, z + joints.arm[2]);
      // an arm that is all launcher gets the other forearm when it has to carry a gun
      if (has2(s)) all(put, `fore${LR(s)}`, e, [0, 0, 0], skin);
      else if (!does(s, w)) all(put, `fore${LR(-s)}`, e, [0, 0, 0], skin, true);
      // a gun that is bolted on takes the place of the fist
      if (w === 'none' || does(s, w) || (joints.shelf && /missile|swarm/.test(w))) {
        if (has(`hand${LR(s)}`).length) all(put, `hand${LR(s)}`, e, [0, 0, 0], skin);
        else if (!has2(s) && !does(s, w)) all(put, `hand${LR(-s)}`, e, [0, 0, 0], skin, true);
      }
    },
    // says where shots leave
    gun: (put, g, w, sec, m) => {
      const s = sec === 'RA' ? 1 : -1,
        S = LR(s);
      if (clawed(s)) {
        const bones = {},
          hand = V(0, 0, -1.2);
        for (const [n, [by, p, turn]] of Object.entries(joints.claw.bones)) {
          const q = new T.Group();
          q.position.set(...p);
          q.quaternion.set(...turn);
          (by ? bones[by].n : g).add(q);
          all(
            put,
            n,
            q,
            [0, 0, 0],
            /^(finger|thumb)/.test(n) ? one(mark) : n.startsWith('arm') ? skin2 : skin,
          );
          bones[n] = {
            n: q,
            by,
            pos: q.position.clone(),
            rest: q.quaternion.clone(),
            q: q.quaternion.clone(),
          };
        }
        for (let n = 'grip_L'; n; n = bones[n].by) hand.applyQuaternion(bones[n].rest).add(bones[n].pos);
        m.claw = {
          bones,
          body: new T.Quaternion(),
          sink: 0,
          guard: new T.Quaternion(...joints.claw.wait),
        };
        return hand.toArray();
      }
      const [x, y] = joints[`muzzle${S}`] ?? joints[`tubes${S}`];
      if (does(s, w)) {
        all(put, `gun${S}`, g, [0, 0, 0], skin2);
        if (joints.belt) beltOn(m, part('link.plate'), mats[b], g);
        // barrels, and the drill beside them
        for (const n of ['turn', 'spin'])
          if (joints[`${n}${S}`]) {
            const q = new T.Group();
            q.position.set(...joints[`${n}${S}`]);
            g.add(q);
            all(put, `${n}${S}`, q, [0, 0, 0], skin);
            m.rotors.push({ g: q, sec, v: 0 });
          }
        return (!tubed(s, w) && joints[`muzzle${S}`]) || joints[`tubes${S}`];
      }
      // an empty arm ends where the model's does without its gun
      if (w === 'none') return [0, 0, front(s)];
      const z = front(s) + 1.7;
      if (joints.shelf && /missile|swarm/.test(w)) {
        // it stands on top of the forearm
        const [x, y, z] = joints.shelf;
        g.position.set(-s * x, y, z);
        return [-s * x, y, z + rackOn(g, w, mats[a], mats[b])];
      }
      g.position.set(...(joints.mount?.[S] ?? (has2(s) ? [x, y] : [0, 0])), z);
      if (w === 'missile' || w === 'swarm')
        return [g.position.x, g.position.y, z + rackOn(g, w, mats[a], mats[b])];
      return null;
    },
    // what goes on a shoulder. The model has places for lasers in its flanks, and some have launchers up there.
    // `to` is for what only the bay shows
    chest: (put, to, w, s, g) => {
      const launch = /missile|swarm/.test(w);
      // a launcher stands on the shoulder, unless the model has one of its own
      if (launch ? !joints.rack : !/laser/.test(w)) return null;
      const [x, y, z] = launch ? joints.rack : lamp;
      g.position.set(-s * x, y, z);
      if (launch) return [0, 0, -0.4];
      g.scale.setScalar(1);
      if (to) {
        const r = w === 'laser' ? 0.3 : 0.2;
        put(cyl(r + 0.08, 0.3), foe ? 'foeL' : 'mineL', [0, 0, 0], to);
        put(cyl(r, 0.12), 'glass', [0, 0, -0.16], to);
      }
      return [0, 0, -0.4];
    },
    limb: (joints.legs ? trio : limb)(kind, skin, b, M),
  };
};

export { crawler, frame, limb };
