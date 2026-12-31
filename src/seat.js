// Finds the armour under a shoulder mount and behind a gun on an arm, so that they sit on the mech and don't hang in the air.
import { V } from './core.js';
import { GRIP, NEST, SEAT } from './balance.js';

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
// sinks the well of a Missile storm into the armour near mount `g`, where it sticks out least and no armour comes up
// through its tubes. `size`: how big the storm is on its mount. Says from where to where its plate has to reach, like `seat`
const nest = (X, torso, g, size) => {
  const { x, z } = g.position,
    { aside, along, step, half, open, plate, slide, back, clash } = NEST,
    k = g.scale.y,
    u = size * k,
    known = found.get(X) ?? new Map(),
    id = `nest ${x.toFixed(2)} ${z.toFixed(2)}`;
  found.set(X, known);
  if (!known.has(id)) {
    const [nx, nz] = [aside + half[0] * u, along + half[1] * u].map(n => Math.ceil(n / step)),
      spots = [];
    for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) spots.push([x + i * step, z + j * step]);
    const tops = heights(torso, spots, g).map((y, n) => ({ y, x: spots[n][0], z: spots[n][1] }));
    let best = null,
      least = Infinity;
    for (let dx = -aside; dx <= aside + 1e-6; dx += step)
      for (let dz = -along; dz <= along + 1e-6; dz += step) {
        const within = ([a, b]) =>
            tops
              .filter(q => Math.abs(q.x - x - dx) <= a * u && Math.abs(q.z - z - dz) <= b * u)
              .map(q => q.y),
          // an aerial may stick out of it
          top = within(open).sort((p, q) => q - p)[1],
          all = within(half);
        if (!(top > -Infinity)) continue;
        const ax = Math.abs(x + dx) - half[0] * u,
          az = Math.max(0, Math.abs(z + dz - X.back[1]) - half[1] * u),
          close = Math.max(0, -ax) + Math.max(0, back - Math.hypot(Math.max(0, ax), az));
        // beside the shoulder there is only air
        const low = all.map(y => Math.max(y, top - SEAT.deep)),
          cost =
            top - low.reduce((p, q) => p + q, 0) / low.length + Math.hypot(dx, dz) * slide + close * clash;
        if (cost < least)
          [best, least] = [{ dx, dz, top, low: Math.min(...all.filter(y => y > top - SEAT.deep)) }, cost];
      }
    known.set(id, best);
  }
  const l = known.get(id);
  if (!l) return null;
  g.position.x += l.dx;
  g.position.z += l.dz;
  g.position.y = l.top + (1 - plate * size) * k;
  return [1, (g.position.y - l.low) / k + SEAT.sunk];
};

// every triangle of `arm`, as seen from group `e`, without what is in `but`
const faces = (arm, e, but) => {
  const l = [];
  arm.updateMatrixWorld(true);
  const back = e.matrixWorld.clone().invert(),
    look = o => {
      if (!o.visible || o === but) return;
      const P = o.isMesh && o.geometry.attributes.position;
      if (P) {
        const M = back.clone().multiply(o.matrixWorld),
          I = o.geometry.index;
        for (let i = 0; i < (I ?? P).count; i++)
          l.push(
            V(0, 0, 0)
              .fromBufferAttribute(P, I ? I.getX(i) : i)
              .applyMatrix4(M),
          );
      }
      o.children.forEach(look);
    };
  look(arm);
  return l;
};
// where a line along the gun goes through them
const cuts = (l, x, y) => {
  const out = [];
  for (let i = 0; i < l.length; i += 3) {
    const [a, b, c] = [l[i], l[i + 1], l[i + 2]],
      area = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / area,
      v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / area;
    if (u >= 0 && v >= 0 && u + v <= 1) out.push(u * a.z + v * b.z + (1 - u - v) * c.z);
  }
  return out;
};
// moves gun `g` on forearm `e` until its back end sits in the armour of `arm`: straight back if there is any behind it, or
// also aside to the nearest there is. `end`: that back end, as a box [[x, y, z], [x, y, z]]
const grip = (X, id, arm, e, g, end) => {
  const known = found.get(X) ?? new Map();
  found.set(X, known);
  if (!known.has(id)) {
    const l = faces(arm, e, g),
      [[x0, y0], [x1, y1, z1]] = end,
      back = g.position.z + z1,
      // nine lines through its back end
      lines = (dx, dy) =>
        [-0.35, 0, 0.35].flatMap(i =>
          [-0.35, 0, 0.35].map(j =>
            cuts(
              l,
              g.position.x + dx + (x0 + x1) / 2 + i * (x1 - x0),
              g.position.y + dy + (y0 + y1) / 2 + j * (y1 - y0),
            ),
          ),
        );
    let best = [0, 0, 0],
      least = Infinity;
    if (lines(0, 0).filter(q => q.some(z => z > back - GRIP.bite && z < back)).length < GRIP.least)
      for (let dx = -GRIP.wide; dx <= GRIP.wide; dx += GRIP.step)
        for (let dy = -GRIP.wide; dy <= GRIP.wide; dy += GRIP.step) {
          const fronts = lines(dx, dy)
            .filter(q => q.length)
            .map(q => Math.min(...q))
            .sort((a, b) => a - b);
          // most of it has to have armour behind it
          if (fronts.length < 5) continue;
          const z = fronts[1] - back + GRIP.sunk,
            cost = Math.hypot(dx, dy) + Math.abs(z) * GRIP.slide;
          if (cost < least) [best, least] = [[dx, dy, z], cost];
        }
    known.set(id, best);
  }
  const [x, y, z] = known.get(id);
  g.position.x += x;
  g.position.y += y;
  g.position.z += z;
};

export { grip, nest, seat };
