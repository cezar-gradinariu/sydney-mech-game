// Finds the armour under a shoulder mount, so that it stands on the mech and doesn't hang over it.
import { V } from './core.js';
import { SEAT } from './balance.js';

const found = new WeakMap(),
  A = V(0, 0, 0),
  B = V(0, 0, 0),
  D = V(0, 0, 0);
// how high the torso reaches at each of these spots, or -Infinity beside it
const heights = (torso, spots, but) => {
  const tops = spots.map(() => -Infinity);
  torso.updateMatrixWorld(true);
  const back = torso.matrixWorld.clone().invert(),
    look = o => {
      if (!o.visible || o === but) return;
      const P = o.isMesh && o.geometry.attributes.position;
      if (P) {
        const M = back.clone().multiply(o.matrixWorld),
          I = o.geometry.index,
          at = (v, i) => v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(M);
        for (let i = 0; i < (I ?? P).count; i += 3) {
          at(A, i);
          at(B, i + 1);
          at(D, i + 2);
          const area = (B.z - D.z) * (A.x - D.x) + (D.x - B.x) * (A.z - D.z);
          if (Math.abs(area) < 1e-9) continue;
          spots.forEach(([x, z], n) => {
            const u = ((B.z - D.z) * (x - D.x) + (D.x - B.x) * (z - D.z)) / area,
              v = ((D.z - A.z) * (x - D.x) + (A.x - D.x) * (z - D.z)) / area;
            if (u >= 0 && v >= 0 && u + v <= 1)
              tops[n] = Math.max(tops[n], u * A.y + v * B.y + (1 - u - v) * D.y);
          });
        }
      }
      o.children.forEach(look);
    };
  look(torso);
  return tops;
};
// puts mount `g`, whose foot is `foot` below its middle, down on the armour of `torso`. Says from where to where its plate
// has to reach, or nothing if there is no armour under it. X: the chassis, since every mech of a kind has the same
const seat = (X, torso, g, foot) => {
  const { x, z } = g.position,
    k = g.scale.y,
    known = found.get(X) ?? new Map(),
    id = `${x.toFixed(2)} ${z.toFixed(2)}`;
  found.set(X, known);
  if (!known.has(id)) {
    const spots = [[x, z]];
    for (let i = 0; i < 8; i++)
      spots.push([x + Math.cos(i * 0.7854) * SEAT.wide, z + Math.sin(i * 0.7854) * SEAT.wide]);
    known.set(
      id,
      heights(torso, spots, g).sort((p, q) => q - p),
    );
  }
  // an aerial or a rim under one edge doesn't lift it, and past the edge of a shoulder there is nothing to stand on
  const l = known.get(id),
    top = l[SEAT.over];
  if (!(top > -Infinity)) return null;
  g.position.y = top + foot * k;
  const low = l.filter(y => y > top - SEAT.deep).pop();
  return [foot - 0.1, foot + (top - low) / k + SEAT.sunk];
};

export { seat };
