// The Black Rock: how its model is put together, and how it stands, walks, braces, fires and stings. Its moves came with
// the model. When it does what, spine.js says. It answers to the same names as every other mech, so whatever works on
// one works on it: its tail is the left torso, and the back of its hull the right one.
import * as T from 'three';
import { V, clamp, lerp, wrap } from './core.js';
import { SPINE, WP } from './balance.js';
import { game } from './state.js';
import { overSea } from './geography.js';
import { mesh } from './geometry.js';
import { HOT, foot, mats } from './mechs.js';
import { model } from './model.js';
import { counterOn, gunOn, rig } from './weapon-models.js';

const COILS = 10,
  // where its glass is, and the end of its sting
  EYES = [0, 0.9, -4.6],
  TIP = [0, 0.59, -2.29],
  // the top of its back, for flares and lasers against missiles
  BACK = [0, 1.5, 1],
  spot = V(0, 0, 0),
  tall = V(0, 0, 0),
  turned = new T.Quaternion(),
  q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  tilt = new T.Euler();

const scorpion = (m, lo, bay) => {
  const J = model('blackrock').joints,
    { all, has, box } = model('blackrock'),
    { K, hip, torso } = m,
    b = {},
    put = (g, paint, at, to) => mesh(g, paint, at, 0, null, to),
    ours = !!K.mine,
    SKIN = {
      plate: ours ? mats.rock : mats.foe,
      steel: ours ? mats.mineG : mats.foeL,
      muzzle: mats.mineL,
      claw: mats.foe,
      coil: mats.ring,
      dark: mats.frame,
      glass: mats.glass,
      mark: mats.pink,
    },
    tag = (o, comp, ex) => {
      o.userData.comp = comp;
      if (ex) o.userData.ex = V(...ex);
      return o;
    };
  m.hip.position.y = 0;
  for (const n in J.tree) {
    const [up, at, q] = J.tree[n],
      g = new T.Group();
    g.position.fromArray(at);
    g.quaternion.fromArray(q);
    b[n] = {
      n: g,
      at: g.position.clone(),
      q: g.quaternion.clone(),
      was: g.quaternion.clone(),
      from: g.position.clone(),
    };
    (b[up]?.n ?? hip).add(g);
  }
  // the arms hang on `torso`, which goes where the body goes. In the cockpit everything else is hidden
  torso.position.copy(b.body.at);
  const head = (m.headg = new T.Group());
  b.body.n.add(head);
  for (const n in J.tree) {
    // the model has the left half, and the right one is its mirror
    const flip = !has(n).length,
      name = flip ? n.replace('_R', '_L') : n;
    if (/^gun_/.test(n)) continue;
    b[n].skin = all(put, name, b[n].n, [0, 0, 0], SKIN, flip);
    if (n === 'body') for (const o of b[n].skin) if (o.material === SKIN.glass) head.add(o);
  }

  /* arms: each turns at the shoulder, and holds its gun on the outside of its claw */
  for (const [key, S, s] of [
    ['LA', 'L', -1],
    ['RA', 'R', 1],
  ]) {
    const g = new T.Group(),
      e = new T.Group(),
      gun = new T.Group(),
      mz = new T.Object3D(),
      w = m.sl[key];
    g.position.copy(b[`arm_${S}`].at);
    torso.add(g);
    g.add(e);
    e.add(b[`arm_${S}`].n);
    b[`gun_${S}`].n.add(gun, mz);
    m.wg[key] = gun;
    if (w !== 'none') mz.position.z = gunOn(gun, w, SKIN.plate, SKIN.steel, bay, s < 0);
    rig(m, key, gun);
    m.arms[key] = { g, e, mz, home: g.position.clone() };
    tag(g, key, [s * 3.5, 0.5, -2]);
    tag(gun, `w${key}`, [0, 0, -2]);
  }

  /* the rail runs through the hull, and the tail is the rest of it */
  const mouth = new T.Object3D(),
    sting = new T.Object3D(),
    tail = b.tail_1.n;
  mouth.position.fromArray(J.mouths.rail[0]);
  b.rail.n.add(mouth);
  sting.position.set(...TIP);
  b.sting.n.add(sting);
  m.pods.CT = { g: b.rail.n, mz: mouth };
  m.pods.LT = { g: tail, mz: sting };
  m.side = { '-1': tail, 1: b.abdomen.n };
  m.cd.CT = 0;
  tag(b.body.n, 'core');
  tag(head, 'cockpit', [0, 3, -1.5]);
  tag(b.rail.n, 'wCT', [0, 0, -4]);
  tag(b.abdomen.n, 'RT', [0, 0.4, 3]);
  tag(tail, 'LT', [0, 2, 2.5]);
  tag(b.sting.n, 'wLT', [0, 0, -2]);
  m.backg = new T.Group();
  b.body.n.add(m.backg);
  m.cmg = new T.Group();
  m.cmg.position.set(...BACK);
  b.abdomen.n.add(m.cmg);
  tag(m.cmg, 'wCM', [0, 2.5, 0]);
  m.cmz = new T.Object3D();
  m.cmz.position.set(0, 1, 0);
  m.cmg.add(m.cmz);
  if (m.cm === 'ams') counterOn(m.cmg, 'ams', SKIN.plate, bay);

  /* six legs, three to a side */
  for (const [key, S, s] of [
    ['LL', 'L', -1],
    ['RL', 'R', 1],
  ]) {
    const six = [1, 2, 3].map(i => {
      const at = k => b[`${k}_${S}${i}`].n;
      tag(at('coxa'), key, [s * 2, -0.4, 0]);
      return {
        c: at('coxa'),
        f: at('femur'),
        sh: at('foot'),
        // from the last joint to the ground
        b: [-0.6, 0],
        chain: ['coxa', 'femur', 'shin', 'tarsus', 'foot'].map(at),
      };
    });
    m.legs.push({ h: six[1].c, kn: six[1].f, sh: six[1].chain[2], an: six[1].sh, six, s, key, down: true });
  }

  const H = (sec, n, x, y, z, r) => m.hs.push({ sec, n: b[n].n, o: V(x, y, z), r, w: V(0, 0, 0) });
  H('CT', 'body', 0, 0.2, -1.2, 2.3);
  H('LT', 'tail_5', 0, 0, 0, 1.3);
  H('RT', 'abdomen', 0, 0, 2.4, 2.2);
  H('LA', 'claw_L', 0, 0, -1, 1.5);
  H('RA', 'claw_R', 0, 0, -1, 1.5);
  H('CT', 'body', 0, 0, -4.2, 2);
  H('RT', 'abdomen', 0, 0, 4.4, 1.7);
  for (const i of [2, 3, 7, 9, 10]) H('LT', `tail_${i}`, 0, 0, 0, 1.2);
  H('LT', 'sting', 0, 0, -0.6, 1);
  for (const S of ['L', 'R']) {
    H(`${S}A`, `arm_${S}`, 0, 0, -0.8, 1.2);
    for (const i of [1, 2, 3])
      for (const k of ['femur', 'shin', 'tarsus']) {
        const c = box[`${k}_L${i}`],
          mid = a => (c[0][a] + c[1][a]) / 2;
        H(`${S}L`, `${k}_${S}${i}`, mid(0) * (S === 'R' ? -1 : 1), mid(1), mid(2), 1.1);
      }
  }
  H(ours ? 'HD' : 'CT', 'body', ...EYES, 0.95);
  m.hs.at(-1).head = true;

  m.bones = b;
  // where the stumps are when something is gone, for the pictures of a campaign
  m.stumps = { LA: [-2.2, -0.5, -5], RA: [2.2, -0.5, -5], LT: [0, 1.2, 6], RT: [0, 1, 3] };
  // brace: 0 standing, 1 down on its legs. want: it means to be. does: a shot or a sting, as moves one after the other
  m.spine = { brace: 0, want: false, does: null, tail: Object.keys(b).filter(n => /^(tail|sting)/.test(n)) };
  m.pose = scorpionPose;
  m.fall = fall;
  return m;
};

// one moment of one joint in one move, `u` from 0 to 1. False if the move leaves it as it is
const moment = (M, n, u, to) => {
  const l = M[n];
  if (!l) return false;
  const k = clamp(u, 0, 1) * (l.length - 1),
    i = Math.min(k | 0, Math.max(0, l.length - 2)),
    next = l[i + 1] ?? l[i];
  if (l[0].length === 3) to.fromArray(l[i]).lerp(spot.fromArray(next), k - i);
  else to.fromArray(l[i]).slerp(q1.fromArray(next), k - i);
  return true;
};
// which move it is in, and how far
const which = (m, moving) => {
  const S = m.spine;
  if (!m.alive || S.fell != null) return ['Collapse', S.fell ?? 0];
  if (S.does) {
    let { t } = S.does;
    for (const [n, long] of S.does.moves) {
      if (t < long) return [n, t / long];
      t -= long;
    }
  }
  if (S.brace > 0) return S.want ? ['Brace', S.brace] : ['Unbrace', 1 - S.brace];
  if (moving) return ['Walk', (((m.ph / (Math.PI * 2)) % 1) + 1) % 1];
  return ['Idle', (game.time / 4) % 1];
};
const glow = (o, h) => {
  o.userData.cold ??= o.material;
  o.material = h > 0 ? HOT[Math.min(3, (h * 4) | 0)] : o.userData.cold;
};
// a shot runs down the tail into the hull, and the poison for a sting the other way
const coils = m => {
  const S = m.spine,
    c = m.wind?.CT,
    k = c?.k ?? 0,
    stings = S.does?.sting && !S.does.done,
    { t = 0, at = 1 } = S.does ?? {};
  for (let i = 1; i <= COILS; i++) {
    const on = stings ? i : COILS + 1 - i,
      full = stings ? t / at : k,
      h = full > 0 ? clamp(full * 1.7 - on * 0.07, 0, 1) : (c?.hot ?? 0) * (1 - i * 0.03);
    for (const o of m.bones[`tail_${i}`].skin) if ((o.userData.cold ?? o.material) === mats.ring) glow(o, h);
  }
  for (const o of m.bones.rail.skin)
    if ((o.userData.cold ?? o.material) === mats.mineL)
      glow(o, k > 0.75 ? (k - 0.75) * 4 : (c?.hot ?? 0) * 0.9);
};
const scorpionPose = (m, dt) => {
  const S = m.spine,
    b = m.bones,
    J = model('blackrock').joints.moves,
    turning = Math.abs(m.turning || 0) > 0.1,
    moving = Math.abs(m.v) > 0.3 || turning,
    ease = r => (dt ? 1 - Math.exp(-dt * r) : 1);
  m.root.position.copy(m.p);
  m.root.rotation.y = m.yaw;
  m.ph += ((m.v || (turning ? SPINE.pivot : 0)) / SPINE.stride) * Math.PI * 2 * dt;
  m.land = Math.max(0, (m.land || 0) - dt * 4);

  /* which move, and out of the last one into it */
  const [name, u] = which(m, moving);
  if (S.now !== name) {
    S.now = name;
    S.fade = dt ? 0 : 1;
    for (const n in b) {
      b[n].was.copy(b[n].n.quaternion);
      b[n].from.copy(b[n].n.position);
    }
  }
  S.fade = Math.min(1, S.fade + dt / SPINE.ease);
  const M = J[name];
  for (const n in b) {
    const B = b[n],
      // what has been shot off moves by itself
      off = n === 'tail_1' && m.pods.LT.off;
    if (off) continue;
    if (!moment(M, n, u, turned)) turned.copy(B.q);
    if (!moment(M, `${n}@`, u, tall)) tall.copy(B.at);
    // a bad leg is dragged along
    const side = /_(L|R)[123]$/.exec(n)?.[1];
    if (side && name === 'Walk' && m.hp[`${side}L`] <= 0) turned.slerp(B.q, 0.8);
    // the shoulder is where the arm is, so here only what the move adds
    if (/^arm_/.test(n)) tall.sub(B.at);
    B.n.quaternion.copy(B.was).slerp(turned, S.fade);
    B.n.position.copy(B.from).lerp(tall, S.fade);
  }

  /* what the moves don't know: where it aims, and what is missing */
  const free = m.alive && S.fell == null && !S.does?.sting,
    tw = wrap(m.ty - m.yaw);
  const lame = (m.hp.RL <= 0 ? 1 : 0) - (m.hp.LL <= 0 ? 1 : 0);
  S.list = lerp(S.list ?? 0, lame * -0.07, ease(3));
  b.body.n.quaternion.premultiply(q2.setFromEuler(tilt.set(0, 0, S.list)));
  b.body.n.position.y -= m.land * 0.8;
  S.aim = lerp(S.aim ?? 0, free ? 1 : 0, ease(8));
  for (const A of Object.values(m.arms)) {
    if (A.off) continue;
    A.g.rotation.y = tw * S.aim;
    A.e.rotation.x = m.pitch * S.aim;
  }
  S.bears = lerp(S.bears ?? 0, free && S.brace > 0.5 ? 1 : 0, ease(6));
  tilt.set(clamp(m.pitch, ...SPINE.up) * S.bears, clamp(tw, -SPINE.arc, SPINE.arc) * S.bears, 0, 'YXZ');
  b.rail.n.quaternion.multiply(q2.setFromEuler(tilt));
  tilt.order = 'XYZ';
  m.torso.position.copy(b.body.n.position);
  m.torso.quaternion.copy(b.body.n.quaternion);
  coils(m);

  /* its feet: three and three */
  if (name === 'Walk' && dt)
    for (const l of m.legs) {
      const on = l.s < 0 ? u < 0.5 : u >= 0.5;
      if (on && !l.down) foot(m, l);
      l.down = on;
    }
  m.disc.visible = m.alive && !!m.air && overSea(m.p) > -0.6;
  m.disc.position.set(m.p.x, (m.g ?? m.p.y) + 0.3, m.p.z);
  m.root.updateMatrixWorld(true);
  for (const h of m.hs) h.n.localToWorld(h.w.copy(h.o));
};
// it goes down on its belly, and its tail comes down after it
const fall = (m, dt) => {
  const S = m.spine;
  S.does = null;
  S.fell = Math.min(1, (S.fell ?? 0) + dt / model('blackrock').joints.moves.Collapse.time);
  scorpionPose(m, dt);
};

export { scorpion };
