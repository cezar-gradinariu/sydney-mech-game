// Broken ground: banks of earth along the trenches, wire, tank traps, bunkers, and what is left of a church. The mines
// are in mines.js, because they can be used up.
import * as T from 'three';
import { V, rnd } from './core.js';
import { FRONT } from './balance.js';
import { MAP } from './maps.js';
import { H, sd } from './geography.js';
import { C, ink } from './ink.js';
import { beams, block, boxG, inst, solid } from './geometry.js';
import { mDark, mStone } from './city.js';

const away = (x, z, [a, b], r) => Math.hypot(x - a, z - b) > r;
const digIn = () => {
  const banks = [],
    floors = [],
    bags = [],
    wire = [],
    [from, to] = FRONT.wide,
    clear = (x, z) =>
      sd(x, z) > 16 &&
      away(x, z, MAP.start, 60) &&
      away(x, z, MAP.fort, 175) &&
      away(x, z, MAP.huts, 130) &&
      Math.hypot(x + 50, z - 100) < MAP.edge;
  for (const [line, side] of FRONT.lines) {
    let n = 0;
    for (let x = from; x < to; x += 31, n++) {
      // zigzag, with a way through every so often
      const z = line + (n % 2 ? 9 : -9) + Math.sin(x * 0.006) * 34,
        ry = n % 2 ? 0.22 : -0.22;
      if (!clear(x, z)) continue;
      const y = H(x, z);
      if (n % 5 !== 2) {
        // low enough to step over, high enough to keep a shot off your legs
        banks.push([x, y + 0.9, z, 29, 4.4, 9, ry]);
        solid(x, z, 28, 6, ry, y - 3, y + 2.9);
        const zz = z + side * 8;
        floors.push([x, H(x, zz) - 0.1, zz, 29, 1, 5, ry]);
        for (let i = -3; i <= 3; i++)
          bags.push([
            x + i * 3.9 * Math.cos(ry),
            y + 3.3,
            z - i * 3.9 * Math.sin(ry),
            1.9,
            0.6,
            1.1,
            ry + (rnd() - 0.5) * 0.4,
          ]);
      }
      // wire on the side they expect somebody from
      const w = z - side * 24;
      if (n % 5 === 2 || !clear(x, w)) continue;
      let last = null;
      for (let i = 0; i < 5; i++) {
        const X = x - 14 + i * 7,
          Z = w + (rnd() - 0.5) * 3,
          g = H(X, Z),
          top = V(X, g + 2.1, Z);
        wire.push([V(X - 1.1, g, Z - 0.9), V(X + 1.1, g + 2.4, Z + 0.9), 0.17]);
        wire.push([V(X + 1.1, g, Z - 0.9), V(X - 1.1, g + 2.4, Z + 0.9), 0.17]);
        if (last) {
          wire.push([last, top, 0.09]);
          wire.push([last.clone().setY(last.y - 1.2), top, 0.09]);
          wire.push([last, top.clone().setY(top.y - 1.2), 0.09]);
        }
        last = top;
      }
    }
  }
  const bank = new T.BoxGeometry(1, 1, 1),
    p = bank.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * 0.9, p.getY(i), p.getZ(i) * 0.3);
  bank.computeVertexNormals();
  inst(bank, ink({ c: C('#7a5f42'), id: 0.55, lo: 0.3, hi: 0.85, ink: 0.35 }), banks);
  inst(boxG, ink({ c: C('#3b2f25'), id: 0.4, lo: 0.6, hi: 0.95, ink: 0.3 }), floors);
  inst(new T.SphereGeometry(1, 8, 6), ink({ c: C('#b3a075'), id: 0.7, lo: 0.25, hi: 0.8, ink: 0.35 }), bags);
  // tank traps in twos and threes, between the lines
  for (let i = 0; i < 46; i++) {
    const x = from + rnd() * (to - from),
      z = 330 + Math.floor(rnd() * 3) * 180 + rnd() * 16 - 260;
    if (!clear(x, z)) continue;
    for (let k = 0; k < 2 + (i % 2); k++) {
      const X = x + k * 8,
        Z = z + (k % 2) * 5,
        g = H(X, Z) + 1.7,
        a = rnd() * 3;
      for (const [u, v, w] of [
        [1, 1, 0.2],
        [-1, 1, 0.5],
        [0.1, 0.5, -1.3],
      ]) {
        const c = V(u * Math.cos(a) - w * Math.sin(a), v, u * Math.sin(a) + w * Math.cos(a)).multiplyScalar(
          2.1,
        );
        wire.push([V(X, g, Z).sub(c), V(X, g, Z).add(c), 0.55]);
      }
    }
  }
  beams(mDark, wire);
  // bunkers behind the enemy's lines
  for (const [x, z] of [
    [-560, 372],
    [-160, 384],
    [310, 372],
    [-280, -10],
    [160, 0],
    [590, -6],
  ]) {
    if (!clear(x, z)) continue;
    const y = H(x, z);
    block(mStone, x, y - 3, z, 24, 9, 16);
    block(mStone, x, y + 6, z, 28, 2.4, 20, 0, false);
    // the slit looks at you
    block(mDark, x, y + 3, z + 8, 16, 1.3, 0.5, 0, false);
  }
  // the church by the village, or a corner of it
  const [hx, hz] = MAP.huts,
    y = H(hx, hz);
  for (const [dx, dz, w, h, d] of [
    [-5, 0, 2, 33, 12],
    [0, -5, 12, 25, 2],
    [5, -1.5, 2, 17, 9],
    [2.5, 5, 5, 9, 2],
    [-14, -5, 16, 7, 2],
    [-20, 6, 9, 4, 2],
  ])
    block(mStone, hx + dx, y - 2, hz + dz, w, h, d, 0, false);
  solid(hx, hz, 12, 12, 0, y - 2, y + 26);
};

export { digIn };
