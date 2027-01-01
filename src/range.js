// Holsworthy: an army range in the bush south-west of Sydney. A cleared lane with a board at every distance, a control
// tower, tin sheds, a repair shed, a water tank, a spotter's hut, and a village of empty walls to fight through. Where
// things stand is RANGE in balance.js, and the lie of the land in maps.js.
import { V, rnd } from './core.js';
import { PRACTICE, RANGE } from './balance.js';
import { MAP } from './maps.js';
import { H } from './geography.js';
import { C } from './ink.js';
import { solid } from './geometry.js';
import { box, crates, floors, lamps, over, panes, pipes, plot, raise, steel, wall } from './yards.js';

const on = MAP.id === 'range',
  [vx, vz] = PRACTICE.village.mid;
if (on) {
  const { lane, camp } = RANGE;
  // nothing grows where somebody shoots, and the grass round the sheds is kept short
  plot(0, (lane.from + lane.to) / 2, lane.wide * 2, lane.from - lane.to);
  for (const q of camp) plot(...q);
  plot(vx, vz, 240, 240);
}
const TIN = C('#a9aaa2'),
  OLIVE = C('#7c8260'),
  CREAM = C('#e4d8b8'),
  WOOD = C('#7a6248'),
  DARK = C('#3a3d3c'),
  BOARD = C('#efe6cc'),
  BAGS = C('#b7a47a'),
  GLASS = C('#54707a'),
  CONCRETE = ['#b9b2a2', '#a9a293', '#c6bfae', '#9e988b'].map(C);

// figures as on an old clock radio: which of the seven strokes each has
const STROKES = {
    0: 'abcdef',
    1: 'bc',
    2: 'abged',
    3: 'abgcd',
    4: 'fgbc',
    5: 'afgcd',
    6: 'afgedc',
    7: 'abc',
    8: 'abcdefg',
    9: 'abcdfg',
  },
  PART = {
    a: [0, 2, 1],
    g: [0, 1, 1],
    d: [0, 0, 1],
    f: [-0.5, 1.5, 0],
    b: [0.5, 1.5, 0],
    e: [-0.5, 0.5, 0],
    c: [0.5, 0.5, 0],
  };
// a board beside the lane that says how far it is
const board = d => {
  const x = -RANGE.lane.wide + 6,
    z = PRACTICE.line - d,
    y = H(x, z),
    text = String(d),
    w = text.length * 4.4 + 3;
  for (const s of [-1, 1]) steel.push([V(x + (s * w) / 2.4, y - 1, z), V(x + (s * w) / 2.4, y + 6, z), 0.5]);
  box(x, y + 4.4, z, w, 9.4, 0.5, BOARD);
  [...text].forEach((n, i) => {
    const X = x + (i - (text.length - 1) / 2) * 4.4;
    for (const s of STROKES[n]) {
      const [a, b, flat] = PART[s];
      box(
        X + a * 2.7,
        y + 5.6 + b * 3.2 - (flat ? 0.35 : 1.5),
        z + 0.35,
        flat ? 2.9 : 0.7,
        flat ? 0.7 : 3,
        0.3,
        DARK,
      );
    }
  });
};
// legs, a cabin with glass all round, and a sock that shows the wind
const tower = ([x, z]) => {
  const y = H(x, z),
    P = (u, h, v) => V(x + u, y + h, z + v);
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    steel.push([P(a * 5.5, -1, b * 5.5), P(a * 4.6, 20, b * 4.6), 0.9]);
    for (const h of [3, 11]) {
      const q = 5.4 - h * 0.04;
      steel.push([P(a * q, h, b * q), P(-b * q, h + 7, a * q), 0.35]);
    }
  }
  box(x, y + 20, z, 14, 0.8, 14, WOOD);
  box(x, y + 20.8, z, 11, 2.4, 11, CREAM);
  box(x, y + 23.2, z, 10.4, 3.2, 10.4, GLASS);
  for (const a of [-5.2, 5.2]) for (const b of [-5.2, 5.2]) box(x + a, y + 23.2, z + b, 0.7, 3.2, 0.7, CREAM);
  box(x, y + 26.4, z, 13, 0.9, 13, TIN);
  lamps.push([x, y + 26.2, z - 6, 4, 0.4, 0.5]);
  steel.push([P(5, 27, 5), P(5, 38, 5), 0.3]);
  pipes.push(
    [P(5, 37, 5), P(10, 36, 6.5), 1.7, BOARD],
    [P(6.6, 36.7, 5.5), P(8.2, 36.3, 6), 1.8, C('#c98f3a')],
  );
  solid(x, z, 12, 12, 0, y - 2, y + 27);
};
// curved tin on a slab, a door at each end
const shed = ([x, z, turn = 0]) => {
  const y = H(x, z),
    [w, d] = turn ? [12, 26] : [26, 12];
  wall(x, y, z, w, 5.5, d, OLIVE);
  for (let i = 0; i < 4; i++)
    box(
      x,
      y + 5.5 + i * 0.9,
      z,
      turn ? w + 1.4 - i * 3 : w + 1.4,
      0.95,
      turn ? d + 1.4 : d + 1.4 - i * 3,
      TIN,
    );
  for (const s of [-1, 1]) {
    const [a, b] = turn ? [0, (s * d) / 2] : [(s * w) / 2, 0];
    box(x + a, y, z + b, turn ? 4.4 : 0.5, 4.2, turn ? 0.5 : 4.4, DARK);
    for (const o of [-7, 0, 7])
      panes.push(
        turn
          ? [x + (s * w) / 2, y + 3.4, z + o, 0.4, 1.7, 2.6, 0, GLASS]
          : [x + o, y + 3.4, z + (s * d) / 2, 2.6, 1.7, 0.4, 0, GLASS],
      );
  }
};
// open at the front, tall enough for a mech, with a beam to lift by
const repairs = ([x, z]) => {
  const y = H(x, z),
    [w, d, h] = [44, 26, 22];
  floors.push([x, y + 0.05, z, w + 6, 0.3, d + 8]);
  wall(x, y, z + d / 2, w, h, 1.2, TIN);
  for (const s of [-1, 1]) wall(x + (s * w) / 2, y, z + 4, 1.2, h, d - 8, TIN);
  over(x, z, w + 2, d + 2, 0, y + h, y + h + 1.2);
  box(x, y + h, z, w + 2, 1.2, d + 2, OLIVE);
  for (const s of [-1, 0, 1]) {
    steel.push([V(x + (s * w) / 2, y - 1, z - d / 2), V(x + (s * w) / 2, y + h, z - d / 2), 1]);
    solid(x + (s * w) / 2, z - d / 2, 1.4, 1.4, 0, y - 1, y + h);
  }
  steel.push(
    [V(x - w / 2, y + h - 3, z), V(x + w / 2, y + h - 3, z), 1.1],
    [V(x - 9, y + h - 3, z), V(x - 9, y + 9, z), 0.25],
  );
  lamps.push([x - 12, y + h - 0.6, z - 6, 5, 0.4, 0.9], [x + 12, y + h - 0.6, z - 6, 5, 0.4, 0.9]);
  crates(x + w / 2 + 9, z + 4, 0, 3);
};
const tank = ([x, z]) => {
  const y = H(x, z);
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    steel.push(
      [V(x + a * 4, y - 1, z + b * 4), V(x + a * 3, y + 13, z + b * 3), 0.7],
      [V(x + a * 3.8, y + 2, z + b * 3.8), V(x - b * 3.2, y + 11, z + a * 3.2), 0.3],
    );
  pipes.push([V(x, y + 13, z), V(x, y + 20, z), 10, TIN], [V(x, y + 20, z), V(x, y + 21, z), 10.6, OLIVE]);
  solid(x, z, 10, 10, 0, y - 2, y + 21);
};
// dug in beside the lane, with a slit to look through
const spotter = ([x, z]) => {
  const y = H(x, z);
  wall(x, y, z, 9, 3.6, 7, CONCRETE[1]);
  box(x, y + 3.6, z, 10.5, 0.9, 8.5, CONCRETE[3]);
  panes.push([x - 4.6, y + 2.5, z, 0.3, 0.8, 5, 0, DARK]);
  for (let i = 0; i < 14; i++)
    box(
      x - 7 + (i % 2) * 0.3,
      y + ((i / 7) | 0) * 1.1,
      z - 6 + (i % 7) * 2 + ((i / 7) | 0),
      2,
      1.1,
      2.1,
      BAGS,
      0.1 * (i % 3),
    );
  steel.push([V(x + 3, y + 4, z), V(x + 3, y + 13, z), 0.25]);
};
// the bank the shots end in
const sleepers = () => {
  const z = RANGE.lane.to + 40;
  for (let x = -RANGE.lane.wide + 10; x <= RANGE.lane.wide - 10; x += 10) {
    const y = H(x, z);
    for (let i = 0; i < 3; i++) box(x, y + i * 1.6, z + i * 0.8, 9.6, 1.5, 1.4, WOOD);
  }
};
// a house with nothing in it: four walls, gaps where the doors and windows were, and no roof
const ruin = ([u, v, w, d, h, gap]) => {
  const x = vx + u,
    z = vz + v,
    y = H(x, z),
    c = CONCRETE[(rnd() * 4) | 0],
    part = (a, b, l, tall, turn) => wall(x + a, y, z + b, turn ? 1.6 : l, tall, turn ? l : 1.6, c);
  // the side with the way in, wide enough for a mech
  const way = (l, o, turn, open) => {
    if (!open) {
      // in two heights, as it was left
      const k = l * 0.58;
      part(turn ? o : (k - l) / 2, turn ? (k - l) / 2 : o, k, h, turn);
      part(turn ? o : k / 2, turn ? k / 2 : o, l - k, h * 0.62, turn);
      return;
    }
    const s = (l - 15) / 2;
    for (const e of [-1, 1]) part(turn ? o : (e * (l - s)) / 2, turn ? (e * (l - s)) / 2 : o, s, h, turn);
  };
  way(w, -d / 2, 0, gap.includes('n'));
  way(w, d / 2, 0, gap.includes('s'));
  way(d, -w / 2, 1, gap.includes('w'));
  way(d, w / 2, 1, gap.includes('e'));
};
const buildRange = () => {
  const { boards, towers, sheds, repair, tanks, huts, ruins, lane } = RANGE;
  boards.forEach(board);
  towers.forEach(tower);
  sheds.forEach(shed);
  repair.forEach(repairs);
  tanks.forEach(tank);
  huts.forEach(spotter);
  ruins.forEach(ruin);
  sleepers();
  // the firing line, and posts down both sides of the lane
  floors.push([0, H(0, PRACTICE.line) + 0.06, PRACTICE.line, lane.wide * 1.7, 0.3, 14]);
  for (let z = PRACTICE.line - 30; z > lane.to + 40; z -= 32)
    for (const s of [-1, 1]) {
      const x = s * (lane.wide - 2),
        y = H(x, z);
      box(x, y - 0.5, z, 0.6, 3.4, 0.6, BOARD);
    }
  raise(true);
};
// drawn on the map: x, z, width, depth and a colour
const rangeMap = () =>
  !on
    ? []
    : [
        [
          0,
          (RANGE.lane.from + RANGE.lane.to) / 2,
          RANGE.lane.wide * 2,
          RANGE.lane.from - RANGE.lane.to,
          '#cbbf98',
        ],
        ...RANGE.boards.map(d => [0, PRACTICE.line - d, RANGE.lane.wide * 2, 3, '#8d8672']),
        ...RANGE.ruins.map(([u, v, w, d]) => [vx + u, vz + v, w, d, '#a49d8d']),
        ...RANGE.sheds.map(([x, z, t]) => [x, z, t ? 12 : 26, t ? 26 : 12, '#7c8260']),
        ...RANGE.repair.map(([x, z]) => [x, z, 44, 26, '#7c8260']),
      ];

export { buildRange, rangeMap };
