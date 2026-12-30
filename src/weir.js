// The weir at Menindee: piers, steel gates between them, a walkway over the top that a mech can cross on, the wheels
// that work the gates, and the gauges along the river. The numbers are RIVER in balance.js, and the lie of the land is
// in maps.js. Whether there is a river is settled before any of this is built: `MAP.dry`.
import * as T from 'three';
import { V, rnd } from './core.js';
import { RIVER } from './balance.js';
import { MAP, darling, mid } from './maps.js';
import { H, terrain } from './geography.js';
import { C, ink, scene } from './ink.js';
import { beams, block, boxG, mesh, solid } from './geometry.js';
import { span } from './works.js';

const mConc = ink({ mode: 1, local: 1, c: C('#b3a68e'), id: 0.8, lo: 0.3, hi: 0.78, ink: 0.35 }),
  mGate = ink({ c: C('#5f7078'), id: 0.7, lo: 0.3, hi: 0.86, ink: 0.4 }),
  mIron = ink({ c: C('#3f3a36'), id: 0.95, lo: 0.5, hi: 0.9, ink: 0.4 }),
  mWood = ink({ c: C('#8a6a48'), id: 0.8, lo: 0.35, hi: 0.85, ink: 0.42, two: 1 }),
  mBoard = ink({ c: C('#f2ead8'), id: 0.5, lo: 0.1, hi: 0.5, ink: 0.3, two: 1 }),
  mLamp = ink({ c: C('#ffe9a8'), id: 0.2, lo: 0.95, hi: 1, ink: 0.02, glow: 1, hot: 0.8 }),
  mTin = ink({ c: C('#a7a59c'), id: 0.6, lo: 0.25, hi: 0.8, ink: 0.35 });

/* ---------- gauges ---------- */
// where the edge of the bed is on one side of the river: 1 is the town's
const edge = (x, side) => {
  let z = mid(x);
  while (darling(x, z) < -9) z += side;
  return z;
};
const GAUGES = MAP.river ? RIVER.gauges.map(([x, side]) => [x, edge(x, side), side]) : [];
// a post as high as the river is deep, marked every metre. It stands where the bank goes down, and the top of it is
// level with the land
const post = (par, high) => {
  mesh(boxG, mWood, [0, high / 2, 0], 0, [1.5, high, 1], par);
  mesh(boxG, mBoard, [0, high / 2 + 0.6, -0.62], 0, [1.1, high - 1.4, 0.2], par);
  for (let y = 1; y < high - 0.4; y++)
    mesh(
      boxG,
      mIron,
      [y % 5 ? 0.24 : 0, y + 0.3, -0.76],
      0,
      [y % 5 ? 0.5 : 1, y % 5 ? 0.16 : 0.34, 0.1],
      par,
    );
  mesh(boxG, mIron, [0, high + 0.5, 0], 0, [2.2, 0.5, 1.9], par);
  mesh(new T.SphereGeometry(0.55, 10, 8), mLamp, [0, high + 1.3, 0], 0, null, par);
};
const top = (x, z) => H(x, z + 90 * Math.sign(z - mid(x)));
const standing = [];
const gauge = (x, z) => {
  const g = new T.Group(),
    y = terrain(x, z);
  g.position.set(x, y, z);
  post(g, top(x, z) - y + 1.5);
  scene.add(g);
  standing.push(g);
  solid(x, z, 1.6, 1.6, 0, y - 1, y + 14);
};
// away with those the player is sent to read, which have to be things of their own while that lasts
const showGauges = on => standing.slice(0, GAUGES.length).forEach(g => (g.visible = on));

/* ---------- building it ---------- */
const buildWeir = () => {
  const x = RIVER.weir,
    c = mid(x),
    north = edge(x, -1),
    south = edge(x, 1),
    { deck, gates } = RIVER,
    // the first and last pier stand in the banks
    from = north - 22,
    to = south + 22,
    each = (to - from) / gates,
    low = -9,
    rods = [];
  for (let i = 0; i <= gates; i++) {
    const z = from + i * each;
    block(mConc, x, low, z, 17, deck - low - 1.6, 3.4);
    // a nose against the current
    mesh(new T.CylinderGeometry(1.7, 1.7, deck - low - 4, 10), mConc, [x - 8.5, (deck + low) / 2 - 1, z]);
    if (i === gates) continue;
    const g = z + each / 2,
      up = MAP.dry && RIVER.open.includes(i),
      sill = Math.min(terrain(x, g), 0) - 1,
      high = 13.4 - sill;
    // one that stands open hangs under the walkway
    mesh(boxG, mGate, [x - 3, up ? deck + 3.4 : sill + high / 2, g], 0, [0.9, up ? 8 : high, each - 3.6]);
    for (let k = 1; k < 5; k++)
      mesh(boxG, mIron, [x - 3.7, up ? deck - 0.6 + k * 1.6 : sill + (high * k) / 5, g], 0, [
        0.5,
        0.5,
        each - 3.8,
      ]);
    if (!up) solid(x - 3, g, 2.4, each - 3, 0, sill - 2, 13.4);
    // the frame and the wheel that lift it
    for (const s of [-1, 1])
      rods.push([
        V(x - 3, deck, g + s * (each / 2 - 2.6)),
        V(x - 3, deck + 8.4, g + s * (each / 2 - 2.6)),
        0.7,
      ]);
    rods.push([V(x - 3, deck + 8.2, g - each / 2 + 2.4), V(x - 3, deck + 8.2, g + each / 2 - 2.4), 0.9]);
    const w = mesh(new T.TorusGeometry(1.7, 0.22, 6, 18), mIron, [x - 0.8, deck + 3.4, g], Math.PI / 2);
    for (const a of [0, 1.05, 2.1]) mesh(boxG, mIron, [0, 0, 0], 0, [3.2, 0.2, 0.2], w).rotation.z = a;
    rods.push([V(x - 0.8, deck, g), V(x - 0.8, deck + 3.4, g), 0.5]);
  }
  beams(mIron, rods);
  // the way over, with a ramp at each end
  const ramp = 34,
    y = z => H(x, z);
  span({
    at: [x + 3, c],
    dir: [0, 1],
    wide: 12,
    thick: 1.6,
    mat: mWood,
    secs: [
      [from - c - ramp, from - c, y(from - ramp) - 0.7, deck],
      [from - c, to - c, deck, deck],
      [to - c, to - c + ramp, deck, y(to + ramp) - 0.7],
    ],
  });
  const rail = [];
  for (let z = from; z <= to; z += 7) rail.push([V(x + 8.6, deck, z), V(x + 8.6, deck + 2.6, z), 0.3]);
  rail.push([V(x + 8.6, deck + 2.5, from), V(x + 8.6, deck + 2.5, to), 0.3]);
  beams(mWood, rail);
  // the gatekeeper's hut, a tank on a stand and a boat that has been there for a while
  const hx = x + 34,
    hz = to + 30,
    g = H(hx, hz);
  block(mWood, hx, g - 1, hz, 9, 6, 7);
  mesh(
    new T.CylinderGeometry(4.2, 6.4, 2.6, 4).rotateY(Math.PI / 4),
    mTin,
    [hx, g + 6.2, hz],
    0,
    [1.05, 1, 0.85],
  );
  mesh(boxG, mLamp, [hx, g + 3.4, hz - 3.6], 0, [1.6, 1.4, 0.2]);
  const bx = x + 150,
    bz = edge(bx, 1) + (MAP.dry ? -14 : 16),
    boat = new T.Group();
  boat.position.set(bx, H(bx, bz) + 0.9, bz);
  boat.rotation.set(0.05, 0.5, 0.24);
  mesh(
    new T.CylinderGeometry(1.9, 1.2, 9, 8, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI),
    mBoard,
    [0, 0.6, 0],
    0,
    null,
    boat,
  );
  mesh(boxG, mWood, [0, 0.7, 0], 0, [3.6, 0.3, 1], boat);
  scene.add(boat);
  for (const [a, b] of GAUGES) gauge(a, b);
  gauge(RIVER.post, edge(RIVER.post, -1));
  if (!MAP.dry) return;
  // what the river leaves behind: logs, all lying the way it went
  for (let i = 0; i < 46; i++) {
    const a = -1250 + rnd() * 2500,
      b = mid(a) + (rnd() - 0.5) * RIVER.half * 1.3;
    if (Math.abs(a - x) < 40 || darling(a, b) > -8) continue;
    const l = mesh(new T.CylinderGeometry(0.5, 0.9, 7 + rnd() * 9, 7).rotateZ(Math.PI / 2), mWood, [
      a,
      terrain(a, b) + 0.5,
      b,
    ]);
    l.rotation.y = rnd() * 0.7 - 0.35;
  }
};
// the weir on the map
const weirMap = () => {
  if (!MAP.river) return [];
  const x = RIVER.weir,
    a = edge(x, -1) - 22,
    b = edge(x, 1) + 22;
  return [[x, (a + b) / 2, 20, b - a, '#6d655a']];
};

export { GAUGES, buildWeir, edge, post, showGauges, top, weirMap };
