// The cockpit frame around your view.
import * as T from 'three';
import { V } from './core.js';
import { scene } from './ink.js';
import { boxG, mesh } from './geometry.js';
import { mats } from './mechs.js';

// the same three.js cockpit rides with the camera
const cock = new T.Group();
{
  const c = (a, b, w, h, mt = mats.frame) => {
    const o = mesh(boxG, mt, null, 0, null, cock);
    const A = V(...a),
      B = V(...b);
    o.position.copy(A).lerp(B, 0.5);
    o.lookAt(B);
    o.scale.set(w, h, A.distanceTo(B));
    return o;
  };
  for (const s of [-1, 1]) {
    c([s * 2.25, -1.25, -1.7], [s * 1.42, 1.35, -1.9], 0.17, 0.2);
    c([s * 1.42, 1.3, -1.9], [s * 2.6, 1.1, -0.9], 0.1, 0.12);
    c([s * 2.05, -0.92, -1.72], [s * 0.75, -1.09, -1.95], 0.12, 0.22);
    c([s * 1.95, -1.02, -1.5], [s * 1, -1.16, -1.5], 0.1, 0.07, mats.mine);
  }
  c([-1.5, 1.2, -1.9], [1.5, 1.2, -1.9], 0.14, 0.12);
  c([-0.9, -1.1, -1.95], [0.9, -1.1, -1.95], 0.2, 0.2);
  for (let i = 0; i < 5; i++) {
    const o = mesh(
      new T.CylinderGeometry(0.045, 0.045, 0.05, 10),
      i % 2 ? mats.pink : mats.mineL,
      [-0.4 + i * 0.2, -0.98, -1.82],
      0,
      null,
      cock,
    );
    o.rotation.x = 0.4;
  }
}
scene.add(cock);

export { cock };
