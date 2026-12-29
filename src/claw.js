// How a claw moves while it waits and through every blow. The moves came with the model. Which blow it is, melee.js says.
import * as T from 'three';
import { V, clamp } from './core.js';
import { MELEE } from './balance.js';
import { model } from './model.js';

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
// after pose() in mechs.js has turned the torso
const clawPose = (m, dt) => {
  const { bones, body } = m.claw,
    J = model(m.kind).joints,
    { moves, wait } = J.claw,
    A = m.arms.LA,
    b = m.blow,
    M = b && moves[b.move],
    u = b ? b.t / b.long : 0,
    // it eases from one move into the next
    k = dt ? 1 - Math.exp(-dt * MELEE.ease) : 1;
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
  const k = Math.sin(Math.PI * clamp(b.t / b.long, 0, 1)) ** 0.5;
  m.arms.LA.g.position.addScaledVector(at.fromArray(MELEE.view), k);
};

export { clawPose, inView };
