// The belt of ammunition between a mech's hip and its gun. It hangs in a loop, and follows wherever the two of them go.
import * as T from 'three';
import { V } from './core.js';
import { model } from './model.js';

const PARTS = 24,
  pts = Array.from({ length: PARTS + 1 }, () => V(0, 0, 0)),
  [a, b, c1, c2, x, y, z, p, q] = Array.from({ length: 9 }, () => V(0, 0, 0)),
  mat = new T.Matrix4(),
  back = new T.Matrix4();
// a curve from one end to the other that sags so much, and how long it is
const hang = sag => {
  c1.copy(x);
  c1.y -= sag;
  c2.copy(y);
  c2.y -= sag * 0.9;
  let long = 0;
  pts.forEach((v, i) => {
    const t = i / PARTS,
      s = 1 - t;
    v.set(0, 0, 0)
      .addScaledVector(a, s * s * s)
      .addScaledVector(c1, 3 * t * s * s)
      .addScaledVector(c2, 3 * t * t * s)
      .addScaledVector(b, t * t * t);
    if (i) long += v.distanceTo(pts[i - 1]);
  });
  return long;
};
// links of one shape in one mesh, held by the hips. `gun` is what it runs to
const beltOn = (m, geo, paint, gun) => {
  const J = model(m.kind).joints.belt,
    o = new T.InstancedMesh(geo, paint, J.links);
  o.frustumCulled = false;
  // nobody knows where it hangs until the mech has been posed
  o.count = 0;
  o.userData.belt = true;
  m.hip.add(o);
  m.belt = { o, gun, J };
};
// after the arm is where it will be
const beltPose = m => {
  const { o, gun, J } = m.belt;
  if (!m.alive || m.arms.RA.off) {
    // what is left of the arm takes it along
    o.count = 0;
    o.visible = false;
    return;
  }
  o.count = J.links;
  m.hip.updateWorldMatrix(true, false);
  gun.updateWorldMatrix(true, false);
  back.copy(m.hip.matrixWorld).invert().multiply(gun.matrixWorld);
  a.fromArray(J.from);
  b.fromArray(J.to).applyMatrix4(back);
  // which way it leaves both ends
  x.fromArray(J.out).multiplyScalar(0.45).add(a);
  y.fromArray(J.back).transformDirection(back).multiplyScalar(0.15).add(b);
  // as much slack as makes it as long as it is
  let lo = 0,
    hi = J.long * 2,
    long = 0;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    long = hang(mid);
    if (long < J.long) lo = mid;
    else hi = mid;
  }
  // its links lie flat across the line between the two ends
  const n = J.links,
    side = c1.set(b.z - a.z, 0, a.x - b.x);
  if (side.length() < 0.05) side.set(1, 0, 0);
  side.normalize();
  p.copy(a);
  for (let i = 1, k = 1, run = 0; i <= n; i++) {
    const want = (long * i) / n;
    let d = pts[k].distanceTo(pts[k - 1]);
    while (k < PARTS && run + d < want) {
      run += d;
      k++;
      d = pts[k].distanceTo(pts[k - 1]);
    }
    q.copy(pts[k - 1]).lerp(pts[k], Math.min(1, (want - run) / d));
    z.subVectors(q, p).normalize();
    x.copy(side).addScaledVector(z, -side.dot(z)).normalize();
    y.crossVectors(z, x);
    mat.makeBasis(x, y, z).setPosition(c2.addVectors(p, q).multiplyScalar(0.5));
    o.setMatrixAt(i - 1, mat);
    p.copy(q);
  }
  o.instanceMatrix.needsUpdate = true;
};

export { beltOn, beltPose };
