// How a claw moves while it waits and through every blow. The moves came with the model. Which blow it is, melee.js says.
import * as T from 'three';
import { V, clamp } from './core.js';
import { MELEE } from './balance.js';
import { model } from './model.js';
import { game } from './state.js';

const at = V(0, 0, 0),
  spot = V(0, 0, 0),
  q1 = new T.Quaternion(),
  q2 = new T.Quaternion(),
  turned = new T.Quaternion(),
  STILL = new T.Quaternion();
// one moment of a move, `u` from 0 to 1
const moment = (l, u) => {
  const k = clamp(u, 0, 1) * (l.length - 1),
    i = Math.min(k | 0, l.length - 2);
  return [l[i], l[i + 1], k - i];
};
const turn = (l, u) => {
  const [a, b, k] = moment(l, u);
  return turned.fromArray(a).slerp(q1.fromArray(b), k);
};
// what the body does when there is no blow, for a claw that came with such moves: the move, and how far into it
const carriage = (m, moves, dt) => {
  const c = m.claw,
    { brace, air, land } = MELEE.body,
    goes = (move, t) => (moves[move] && t < moves[move].time ? [moves[move], t / moves[move].time] : []);
  if (m.air) {
    c.down = 0;
    c.shot = null;
    return moves[air] ? goes(air, game.time % moves[air].time) : [];
  }
  c.down = (c.down ?? 1e3) + dt;
  const l = goes(land, c.down);
  if (l[0]) return l;
  // it stops bracing as soon as it walks. For a moment it only slides back from the shot
  const walks = m.v > brace.slow || (m.v < -brace.slow && c.shot > brace.from + brace.slide);
  if (c.shot == null || walks) {
    c.shot = null;
    return [];
  }
  c.shot += dt;
  return goes(brace.move, c.shot);
};
// it has fired the gun on its other arm
const braced = (m, D) => {
  const { cd, from, slow } = MELEE.body.brace;
  if (D.cd >= cd && !m.air && Math.abs(m.v) < slow) m.claw.shot = from;
};
// how far into the move of a throw it is, from 0 to 1 (`H` is `m.hook`, see grapple.js). It holds still while the hook flies, and leans back as it hauls
const strain = H => {
  const { at: thrown, taut, home } = H.G.pose;
  if (H.state === 'wind') return (H.t / H.G.at) * thrown;
  if (H.state === 'out') return thrown + (taut - thrown) * clamp(H.t * 4, 0, 1);
  if (H.state === 'back') return 1;
  return taut + (home - taut) * clamp(1 - (H.best - MELEE.reach) / Math.max(1, H.from - MELEE.reach), 0, 1);
};
// after pose() in mechs.js has turned the torso
const clawPose = (m, dt) => {
  const { bones, body } = m.claw,
    J = model(m.kind).joints,
    { moves, wait } = J.claw,
    A = m.arms.LA,
    b = m.blow,
    [M, u] = b
      ? [moves[b.move], b.hook ? strain(m.hook) : b.t / b.long]
      : m.alive
        ? carriage(m, moves, dt)
        : [],
    // it eases from one move into the next
    k = dt ? 1 - Math.exp(-dt * MELEE.ease) : 1;
  // the hips go down with it, and pose() bends the legs. Landing has a crouch of its own there
  let sink = 0;
  if (M?.sink && M !== moves[MELEE.body.air] && M !== moves[MELEE.body.land]) {
    const [a, c, f] = moment(M.sink, u);
    sink = (a + (c - a) * f) * (b ? 1 : MELEE.body.brace.sink);
  }
  m.claw.sink += (sink - m.claw.sink) * k;
  body.slerp(M ? turn(M.body, u) : STILL, k);
  // pose() has set the other two, and this one is left over from the last picture
  m.torso.rotation.x = 0;
  m.torso.quaternion.multiply(body);
  if (A.off) return;
  // the plates on the shoulder go with the arm, round the same joint
  m.claw.guard.slerp(M ? turn(M.guard, u) : turned.fromArray(wait), k);
  A.g.quaternion.copy(m.claw.guard);
  spot.set(0, 0, J.arm[2]);
  A.g.position.copy(A.home).add(spot).sub(at.copy(spot).applyQuaternion(A.g.quaternion));
  for (const n in bones) {
    const { n: g, rest, pos, q } = bones[n];
    q.slerp(M?.[n] ? turn(M[n], u) : rest, k);
    g.quaternion.copy(q);
    // the moves know the arm from the chest, and here the shoulder holds it
    if (n === 'arm_L') g.quaternion.premultiply(q2.copy(m.claw.guard).invert());
    if (n !== 'piston_L') continue;
    if (M) {
      const [a, c, f] = moment(M.out, u);
      at.fromArray(a).lerp(spot.fromArray(c), f);
    }
    g.position.lerp(M ? at : pos, k);
  }
};

// from the cockpit the dashboard would hide it all, so during a blow the whole arm is held higher and further forward
const inView = m => {
  const b = m.blow;
  if (!b || m.arms.LA.off) return;
  const k = b.hook ? 1 : Math.sin(Math.PI * clamp(b.t / b.long, 0, 1)) ** 0.5;
  m.arms.LA.g.position.addScaledVector(at.fromArray(MELEE.view), k);
};

export { braced, clawPose, inView };
