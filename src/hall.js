// The hall at Tallwood, which stands at the end of the street in the tall timber whatever you have come to do there. One
// lamp hangs over its door, and the roof leaks. What happens to it in a fight is in props.js and raid.js.
import * as T from 'three';
import { V } from './core.js';
import { PROPS } from './balance.js';
import { MAP } from './maps.js';
import { ours } from './state.js';
import { terrain } from './geography.js';
import { C, ink, scene } from './ink.js';
import { boxG, mesh, solid, solids } from './geometry.js';

const flat = c => ink({ c: C(c), id: 0.7, lo: 0.3, hi: 0.85, ink: 0.38, two: 1 }),
  mWood = flat('#8a6a48'),
  mPale = flat('#d8c9a6'),
  mIron = flat('#4a4742'),
  mDark = flat('#2f2b28'),
  mWall = flat('#c8b48c'),
  mRoof = flat('#7d5a48'),
  mLamp = ink({ c: C('#ffe9a8'), id: 0.2, lo: 0.95, hi: 1, ink: 0.02, glow: 1, hot: 0.8 });
let hall = null;
const buildHall = () => {
  const [hx, hz] = MAP.huts,
    [dx, dz] = PROPS.hall.at,
    x = hx + dx,
    z = hz + dz,
    y = Math.max(...[-15, 15].flatMap(a => [-9, 9].map(b => terrain(x + b, z + a)))) - 0.4,
    g = new T.Group(),
    lampG = new T.Group();
  g.position.set(x, y, z);
  // the door looks down the street, to the west
  g.rotation.y = Math.PI / 2;
  scene.add(g);
  mesh(boxG, mWood, [0, -2.4, 0], 0, [32, 5, 20], g);
  mesh(boxG, mWall, [0, 5, 0], 0, [30, 10, 18], g);
  for (let i = -14; i <= 14; i += 4) {
    mesh(boxG, mWood, [i, 5, -9.1], 0, [0.6, 10, 0.4], g);
    mesh(boxG, mWood, [i, 5, 9.1], 0, [0.6, 10, 0.4], g);
  }
  // a roof of two slopes, and planks where it leaks
  for (const s of [-1, 1]) {
    const r = mesh(boxG, mRoof, [s * 8.4, 13.2, 0], 0, [19, 0.8, 21], g);
    r.rotation.z = s * -0.42;
  }
  const end = new T.Shape([new T.Vector2(-15, 0), new T.Vector2(15, 0), new T.Vector2(0, 6.8)]);
  for (const s of [-9, 9]) mesh(new T.ShapeGeometry(end), mWall, [0, 9.9, s], 0, null, g);
  for (const [a, b] of [
    [5, 4],
    [-7, -3],
    [9, -5],
  ]) {
    const p = mesh(boxG, mPale, [a, 17 - Math.abs(a) * 0.445, b], 0.3, [3, 0.4, 2.2], g);
    p.rotation.z = Math.sign(a) * -0.42;
  }
  mesh(boxG, mDark, [0, 3.2, -9.2], 0, [5, 6.4, 0.5], g);
  for (const i of [-10, -6, 6, 10]) mesh(boxG, mLamp, [i, 5.4, -9.25], 0, [2, 2.6, 0.3], g);
  mesh(boxG, mWood, [0, 0.2, -11], 0, [9, 0.6, 4], g);
  // the lamp
  g.add(lampG);
  mesh(boxG, mIron, [0, 9.6, -10.4], 0, [0.3, 0.3, 2.8], lampG);
  mesh(new T.SphereGeometry(1.05, 12, 9), mLamp, [0, 8.4, -11.6], 0, null, lampG);
  mesh(new T.ConeGeometry(1.5, 1, 12), mIron, [0, 9.6, -11.6], 0, null, lampG);
  solid(x, z, 18.4, 30.4, 0, y - 6, y + 15);
  const s = solids.at(-1);
  g.updateMatrixWorld(true);
  hall = {
    g,
    s,
    x,
    z,
    y,
    // where somebody stands who has come to the door
    door: [x - 24, z],
    bulb: g.localToWorld(V(0, 8.4, -11.6)),
    lamp: lampG,
    hp: 1,
    full: 1,
    dead: false,
  };
  Object.assign(s, { h: 15, hit: (d, by) => hall.on && !(by && ours(by)) && hall.on(d) });
};

export { buildHall, hall };
