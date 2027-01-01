// The Nullarbor: a road and a railway without a bend in them, a roadhouse, an old telegraph station half under the
// sand, something that fell from the sky, holes that breathe, a goods train, and whales below the cliffs. The numbers
// are PLAIN in balance.js, and the lie of the land is in maps.js.
import * as T from 'three';
import { V, rnd, sm, dice } from './core.js';
import { PLAIN } from './balance.js';
import { MAP } from './maps.js';
import { H, sd, terrain } from './geography.js';
import { C, ink, scene } from './ink.js';
import { boxG, mesh, solid, solids } from './geometry.js';
import { enter, leave } from './collision.js';
import { emit, smoke, spray } from './effects.js';
import { hurt } from './damage.js';
import { S, foes, game, mechs, note } from './state.js';
import { say } from './radio.js';
import { mission } from './missions.js';
import { snd } from './sound.js';
import {
  box,
  boxes3,
  heap,
  lamps,
  lattice,
  over,
  panes,
  pipes,
  plot,
  raise,
  steel,
  track,
  wall,
} from './yards.js';

const on = MAP.id === 'plain',
  // two tracks side by side, so that a train can come back
  LINES = [PLAIN.rail - 4, PLAIN.rail + 4];
if (on) {
  plot(-50, PLAIN.rail, MAP.edge * 2.6, 26);
  plot(-50, PLAIN.road, MAP.edge * 2.6, 44);
  // the track to the lookout
  plot(-300, PLAIN.road + 180, 60, 380);
  plot(415, PLAIN.road - 670, 90, 1360);
  plot(110, 470, 90, 70);
  plot(...PLAIN.junk, 90, 80);
  plot(...PLAIN.station, 70, 60);
  for (const [x, z] of PLAIN.blows) plot(x, z, 20, 20);
}

/* ---------- buildings ---------- */
const STONE = ['#d9c39c', '#cdb287', '#e2d0ac', '#c2a67c'].map(C),
  WHITE = C('#f2ece0'),
  CREAM = C('#e9dcc0'),
  TEAL = C('#5d8f94'),
  TIN = C('#a7a59c'),
  WOOD = C('#6d5a48'),
  CRUST = C('#c98f4a'),
  GOLD = C('#dba85c'),
  SAUCE = C('#a23c28'),
  BURNT = C('#3d3a38'),
  HULL = C('#cfcabd'),
  FOIL = C('#c9a356');
// fuel, a feed and a bed, and the only pie for four hours either way
const roadhouse = () => {
  const [x, z] = [110, 452],
    y = H(x, z);
  over(x, z, 44, 18, 0, y + 15, y + 16.6);
  box(x, y + 15, z, 44, 1.6, 18, WHITE);
  box(x, y + 15.3, z, 44.4, 0.8, 18.4, TEAL);
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      box(x + i * 17, y - 1, z + j * 6, 1, 16.2, 1, TIN);
      solid(x + i * 17, z + j * 6, 1, 1, 0, y - 2, y + 15);
    }
  for (const i of [-9, 0, 9]) {
    box(x + i, y, z, 1.6, 3.4, 1, TEAL);
    box(x + i, y + 2.2, z, 1.7, 0.8, 1.1, WHITE);
    lamps.push([x + i, y + 14.7, z, 3.4, 0.4, 1.2]);
  }
  // the shop, with a verandah, and rooms behind it
  wall(x, y, z + 27, 46, 8, 16, CREAM);
  box(x, y + 8, z + 27, 48, 0.8, 18, TIN);
  box(x, y + 5.4, z + 17, 46, 0.5, 5, TIN);
  for (let i = -20; i <= 20; i += 10) box(x + i, y, z + 14.8, 0.4, 5.4, 0.4, WOOD);
  for (const i of [-14, -5, 5, 14]) panes.push([x + i, y + 3.4, z + 18.9, 6, 2.6, 0.3, 0, C('#54707a')]);
  wall(x + 38, y, z + 27, 24, 6, 9, WHITE);
  box(x + 38, y + 6, z + 27, 25, 0.6, 11, TIN);
  // a tank stand
  for (const [i, j] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    steel.push([V(x - 34 + i * 4, y - 1, z + 30 + j * 4), V(x - 34 + i * 3, y + 17, z + 30 + j * 3), 0.6]);
  pipes.push([V(x - 34, y + 17, z + 30), V(x - 34, y + 25, z + 30), 5, TIN]);
  solid(x - 34, z + 30, 9, 9, 0, y - 2, y + 25);
  // The Big Pie, which people drive all day to see
  const [px, pz] = [x - 38, z + 4],
    g = H(px, pz),
    round = (r0, r1, h, at, c) => mesh(new T.CylinderGeometry(r1, r0, h, 30), pie(c), [px, g + at, pz]);
  wall(px, g, pz, 13, 4, 13, WHITE);
  round(7.6, 9.4, 5.4, 6.7, CRUST);
  round(10, 9.6, 1.3, 9.9, GOLD);
  mesh(new T.SphereGeometry(9, 28, 10, 0, 6.2832, 0, 1.5708), pie(GOLD), [px, g + 10.2, pz], 0, [1, 0.32, 1]);
  mesh(new T.SphereGeometry(4.6, 18, 10), pie(SAUCE), [px + 1, g + 13, pz - 0.6], 0.4, [1.2, 0.22, 0.9]);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.2832;
    box(px + Math.cos(a) * 9.8, g + 9.2, pz + Math.sin(a) * 9.8, 1.5, 1.4, 1.5, CRUST, -a);
  }
  solid(px, pz, 18, 18, 0, g - 2, g + 13);
};
const pie = c => ink({ c, id: 0.5, lo: 0.3, hi: 0.85, ink: 0.35 });
// poles all the way along the road, and the wire between them
const wires = () => {
  const z = PLAIN.road - 17;
  let last = null;
  for (let x = -50 - MAP.edge; x <= -50 + MAP.edge; x += 62) {
    const y = H(x, z),
      at = s => V(x, y + 10.6, z + s);
    steel.push([V(x, y - 1, z), V(x, y + 12, z), 0.5], [at(-2), at(2), 0.3]);
    if (last) for (const s of [-1.8, 1.8]) steel.push([last(s), at(s), 0.07]);
    last = at;
  }
};
// thick walls and no roof. The sand comes up to the window sills
const station = () => {
  const [x, z] = PLAIN.station,
    y = H(x, z) - 1.5,
    any = () => STONE[(rnd() * 4) | 0],
    // a wall in pieces, each as high as it was left
    row = (u, v, turn, l) =>
      l.forEach((h, i) => {
        const o = (i - (l.length - 1) / 2) * 5;
        if (h)
          wall(x + u + (turn ? 0 : o), y, z + v + (turn ? o : 0), turn ? 1.8 : 5, h, turn ? 5 : 1.8, any());
      });
  row(0, -9, 0, [9, 10, 6, 0, 7, 10, 10, 8]);
  row(0, 9, 0, [10, 10, 9, 9, 4, 0, 5, 9]);
  row(-19, 0, 1, [10, 11, 10]);
  row(19, 0, 1, [8, 5, 9]);
  row(-4, 0, 1, [9, 0, 8]);
  wall(x - 21, y, z, 3, 16, 4, any());
  wall(x + 12, y, z + 2, 3, 15, 4, any());
  for (const [a, b, h] of [
    [-26, -16, 1],
    [30, 6, 0.6],
    [24, 14, 1.4],
  ])
    for (let i = 0; i < 6; i++)
      box(x + a + rnd() * 5, H(x + a, z + b) - 0.4, z + b + rnd() * 5, 1.6, h + rnd(), 1.4, any(), rnd() * 3);
};
// a fuel tank as long as a train carriage, and what is left of a solar wing. Nobody has owned up to it
const junk = () => {
  const [x, z] = PLAIN.junk,
    y = H(x, z),
    way = V(0.86, 0.13, 0.5).normalize(),
    from = V(x, y + 3.6, z).addScaledVector(way, -17),
    at = s => from.clone().addScaledVector(way, s);
  pipes.push(
    [at(0), at(20), 6.4, HULL],
    [at(20), at(24), 6.7, BURNT],
    [at(24), at(33), 6.2, FOIL],
    [at(33), at(36), 4.2, BURNT],
  );
  for (const s of [3, 9, 15]) pipes.push([at(s), at(s + 0.7), 6.75, BURNT]);
  const m = at(17);
  solid(m.x, m.z, 38, 12, -Math.atan2(way.z, way.x), y - 4, y + 11);
  lattice(steel, V(x - 14, y, z + 18), V(x - 38, y + 9, z + 27), 3);
  for (let i = 0; i < 5; i++)
    box(x - 18 - i * 5, y + 0.6 + i * 1.7, z + 22 + i * 1.8, 4.6, 0.3, 11, C('#3f5a78'), 0.37, 0.16, 0.3);
  solid(x - 27, z + 24, 26, 9, -0.37, y - 3, y + 6);
  heap(x + 26, z - 22, 6);
  heap(x + 34, z + 20, 4);
};
const mHole = ink({ c: C('#1c1714'), id: 0.95, lo: 0.9, hi: 1, ink: 0.4 });
const blowhole = ([x, z]) => {
  const y = H(x, z);
  mesh(new T.CylinderGeometry(3, 3, 0.4, 16), mHole, [x, y + 0.1, z]);
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * 6.283 + rnd() * 0.2,
      r = 3.6 + rnd() * 1.6;
    box(
      x + Math.cos(a) * r,
      y - 0.6,
      z + Math.sin(a) * r,
      1.4 + rnd(),
      1 + rnd() * 0.9,
      1.3,
      STONE[i % 4],
      a,
    );
  }
};

/* ---------- the goods train ---------- */
const CAR = 19,
  cars = [],
  goods = { x: -1200, way: 1, wait: 0, told: 0, mode: false };
const PAINT = ['#5d7372', '#a5803f', '#8b5236', '#4f5f66', '#7a6a56'].map(C);
const carriage = i => {
  const g = new T.Group(),
    plate = c => ink({ mode: 7, local: 1, c, id: 0.65, lo: 0.3, hi: 0.86, ink: 0.4 }),
    put = (c, x, y, z, w, h, d) => mesh(boxG, plate(c), [x, y + h / 2, z], 0, [w, h, d], g),
    dark = C('#4b4038'),
    tall = i ? 8 : 9;
  put(dark, 0, 1.3, 0, 17.4, 0.8, 4.6);
  for (const u of [-6, 6]) put(dark, u, 0.7, 0, 4, 1.2, 3.8);
  if (i) {
    put(PAINT[i % 5], -4.3, 2.1, 0, 8.2, 5.4, 4.6);
    put(PAINT[(i * 3 + 1) % 5], 4.3, 2.1, 0, 8.2, i % 3 ? 5.4 : 3, 4.6);
  } else {
    put(PAINT[1], 0, 2.1, 0, 17, 4, 4.4);
    put(PAINT[1], 4, 6.1, 0, 5, 2.6, 4.4);
    put(C('#2f3a40'), 6.7, 6.7, 0, 0.3, 1.4, 4);
    put(dark, -3, 6.1, 0, 7, 1, 2.4);
  }
  g.visible = false;
  scene.add(g);
  solid(-6000 - i * 30, LINES[0], 18, 5, 0, 40, 40 + tall);
  cars.push({ g, s: solids.at(-1), tall });
};
const shunt = (c, x, z) => {
  const y = terrain(x, z) + 0.9;
  c.g.position.set(x, y, z);
  c.g.rotation.y = goods.way > 0 ? 0 : Math.PI;
  c.g.visible = true;
  leave(c.s);
  Object.assign(c.s, { x, z, y0: y - 3, y1: y + c.tall });
  enter(c.s);
};
const goodsStep = dt => {
  const { mode } = goods,
    // it doesn't run while there is a war on the line
    shut = !!mission().rails;
  if (shut !== mode) {
    goods.mode = shut;
    goods.x = -goods.way * 2600;
    for (const [i, c] of cars.entries()) shunt(c, shut ? -6000 - i * 30 : goods.x, LINES[0]);
  }
  if (shut) return;
  if ((goods.wait -= dt) > 0) return;
  goods.x += goods.way * PLAIN.goods * dt;
  const z = LINES[goods.way > 0 ? 1 : 0];
  cars.forEach((c, i) => shunt(c, goods.x - goods.way * i * CAR, z));
  if (goods.x * goods.way > 2600 + cars.length * CAR) {
    goods.way *= -1;
    goods.x = -goods.way * 2600;
    goods.wait = 25;
  }
  // it can't stop, and it isn't going to
  for (const m of mechs) runOver(m, goods.x + goods.way * 9, z, PLAIN.goods * goods.way);
  if (Math.abs(goods.x - game.pos.x) < 420 && game.time > goods.told) {
    goods.told = game.time + 70;
    snd.horn();
  }
};
// in front of a train: `x` is where its nose is, and `v` how fast it goes
const runOver = (m, x, z, v) => {
  if (!m.alive || m.still || m.drone || m.mender || Math.abs(v) < 3) return;
  if (Math.abs(m.p.z - z) > 5.5 || Math.abs(m.p.x - x) > 5 || m.p.y > terrain(x, z) + 7) return;
  m.p.z += (m.p.z < z ? -1 : 1) * 7;
  m.v *= 0.3;
  if (m.hitBy > game.time) return;
  m.hitBy = game.time + 2;
  for (const s of ['LL', 'RL']) hurt(m, s, PLAIN.ram, null, false, 'train');
  snd.boom(m.p, 0.8);
  if (m !== game.me) return;
  game.shake = 1;
  note('Hit by a train');
};

/* ---------- whales ---------- */
const whales = [];
const mWhale = ink({ c: C('#3a4650'), id: 0.75, lo: 0.4, hi: 0.95, ink: 0.4 }),
  mBarnacle = ink({ c: C('#d8d2c2'), id: 0.4, lo: 0.1, hi: 0.6, ink: 0.3 });
const whale = ([x, out], i) => {
  let z = PLAIN.cliff - 250;
  while (sd(x, z) > 0) z += 10;
  const g = new T.Group(),
    tail = new T.Group(),
    ball = new T.SphereGeometry(1, 20, 14);
  mesh(ball, mWhale, [0, 0, 0], 0, [3.6, 2.8, 8.6], g);
  mesh(ball, mWhale, [0, -0.2, -6.4], 0, [2.6, 2, 4.6], g);
  for (const [a, b, c] of [
    [0, 1.5, -9.4],
    [0.9, 1.6, -7.6],
    [-0.9, 1.6, -7.4],
    [1.8, 0.6, -8.4],
  ])
    mesh(ball, mBarnacle, [a, b, c], 0, [0.6, 0.35, 0.8], g);
  for (const s of [-1, 1])
    mesh(ball, mWhale, [s * 4, -1, -3], s * 0.5, [2.6, 0.35, 1.2], g).rotation.z = -s * 0.3;
  tail.position.z = 7;
  mesh(ball, mWhale, [0, 0, 3], 0, [1.1, 1.1, 5], tail);
  for (const s of [-1, 1]) mesh(ball, mWhale, [s * 2.4, 0, 8], s * -0.5, [3, 0.3, 1.3], tail);
  g.add(tail);
  scene.add(g);
  whales.push({ g, tail, x, z: z + out, at: i * 6.5, r: 45 + i * 12 });
};
const whaleStep = dt => {
  for (const w of whales) {
    const t = game.time * 0.028 + w.at,
      u = (game.time + w.at * 3) % 26,
      up = sm(0, 4, u) * (1 - sm(12, 17, u)),
      dive = sm(9, 14, u) * (1 - sm(18, 20, u));
    w.g.position.set(w.x + Math.cos(t) * w.r, -7.5 + up * 6.9, w.z + Math.sin(t) * w.r);
    w.g.rotation.set(-0.42 * dive, -t + Math.PI, 0, 'YXZ');
    w.tail.rotation.x = -0.95 * dive;
    // breath
    if (u > 4 && u < 5.6 && dice() < dt * 40) {
      const { x, z } = w.g.position,
        a = -t + Math.PI;
      emit(spray, x - Math.sin(a) * 7, 1.6, z - Math.cos(a) * 7, 1.6, 15, 1.1, 1.5, 2.2, 9);
    }
  }
};

/* ---------- all of it ---------- */
const buildPlain = () => {
  for (const z of LINES) track(z, -4000, 4000, 1);
  roadhouse();
  wires();
  station();
  junk();
  PLAIN.blows.forEach(blowhole);
  // white paint on the road: a broken line, and the marks of the airstrip that is part of it
  const marks = [];
  for (let x = -50 - MAP.edge; x < -50 + MAP.edge; x += 24)
    marks.push([x, H(x, PLAIN.road) + 0.14, PLAIN.road, 8, 0.1, 0.4]);
  for (const x of [-860, -520])
    for (let i = -4; i <= 4; i++)
      if (i) marks.push([x, H(x, PLAIN.road + i) + 0.15, PLAIN.road + i * 1.2, 24, 0.1, 0.6]);
  boxes3(ink({ c: WHITE, id: 0.2, lo: 0.1, hi: 0.4, ink: 0.1 }), marks);
  raise();
  for (let i = 0; i < PLAIN.cars; i++) carriage(i);
  PLAIN.whales.forEach(whale);
};
const plainStep = dt => {
  if (!on) return;
  goodsStep(dt);
  whaleStep(dt);
  // it is a long way between things out here
  if (S.mode === 'play' && S.time > PLAIN.bored && !S.spied && !foes().length) {
    S.spied = true;
    say(
      'ctl',
      'I spy with my little eye something beginning with N. Nothing. It was nothing, lad.',
      1,
      'spy',
      600,
    );
  }
  for (const [x, z] of PLAIN.blows)
    if (dice() < dt * 3 && Math.hypot(x - game.pos.x, z - game.pos.z) < 500)
      emit(smoke, x, H(x, z) + 0.6, z, 1, 7, 0.9, 1.6, 1.6);
};
// how much faster than usual a mech cools where it stands
const breeze = m => {
  if (!on || m.p.y > terrain(m.p.x, m.p.z) + 12) return 1;
  const by = PLAIN.blows.some(([x, z]) => Math.hypot(x - m.p.x, z - m.p.z) < PLAIN.reach);
  if (by && m === game.me && !m.blown) note('Cool air from below');
  m.blown = by;
  return by ? PLAIN.cool : 1;
};
// drawn on the map: rows of x, z, width, depth, and a colour
const plainMap = () =>
  !on
    ? []
    : [
        ...LINES.map(z => [-50, z, MAP.edge * 2.4, 3, '#5b4636']),
        [110, 470, 46, 34, '#8d8a86'],
        [...PLAIN.station, 40, 20, '#b8a27c'],
        [...PLAIN.junk, 34, 16, '#8d8a86'],
        ...PLAIN.blows.map(([x, z]) => [x, z, 11, 11, '#4b7f99']),
      ];

export { LINES, breeze, buildPlain, plainMap, plainStep, runOver };
