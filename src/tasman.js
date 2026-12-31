// The Tasman coast: cliffs of dolerite over a cold sea, with columns standing on the land and in the water, and a coal
// mine nobody has worked for years: a winding tower, an engine house without a roof, black heaps, and a tramway out to
// the edge. The numbers are TASMAN in balance.js, and the lie of the land is in maps.js.
import * as T from 'three';
import { V, rnd } from './core.js';
import { TASMAN } from './balance.js';
import { MAP } from './maps.js';
import { H, sd, terrain } from './geography.js';
import { C, ink, scene } from './ink.js';
import { mesh, solid } from './geometry.js';
import { game, note } from './state.js';
import {
  box,
  boxes3,
  floors,
  lamps,
  lattice,
  panes,
  pipes,
  plot,
  raise,
  steel,
  track,
  wall,
} from './yards.js';

const on = MAP.id === 'tasman';
if (on) {
  const { tower, tram, barracks, columns, light } = TASMAN;
  plot(tower[0] + 10, tower[1], 130, 90);
  plot(tram[0], (tram[1] + tram[2]) / 2, 12, tram[2] - tram[1] + 40);
  plot(...barracks, 80, 60);
  plot(...light, 60, 60);
  for (const [x, z, r] of columns) plot(x, z, r * 2, r * 2);
}

const SAND = ['#cdae7c', '#bf9d6c', '#d8bd8e', '#b39262'].map(C),
  BRICK = ['#8d5a44', '#9a664c', '#7e4f3e'].map(C),
  STONE = ['#666d70', '#565d61', '#767c7c', '#4c5458'].map(C),
  WHITE = C('#efe9da'),
  BAND = C('#a4532b'),
  TIN = C('#8b9190'),
  WOOD = C('#6d5a48'),
  COAL = C('#2f2d2c'),
  DARK = C('#3a3f42'),
  any = l => l[(rnd() * l.length) | 0];

/* ---------- columns ---------- */
// dolerite cools into pillars with six sides, packed together, each broken off where it likes
const pillars = [];
// `foot`: how high the ground is under them, or nothing to ask. r: how wide the whole clump is. tall: the highest
const clump = (x, z, r, tall, foot) => {
  const s = 5.4;
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      const a = (i + (j % 2) / 2) * s,
        b = j * s * 0.87,
        d = Math.hypot(a, b) / r;
      if (d > 1) continue;
      const [px, pz] = [x + a, z + b],
        y = foot ?? H(px, pz),
        // highest in the middle, and in steps
        h = tall * (1 - d * 0.62) * (0.72 + rnd() * 0.38);
      pillars.push([px, y + h / 2 - 3, pz, s * 0.59, h + 6, s * 0.59, 0.52, any(STONE)]);
      if (foot === undefined) solid(px, pz, s, s, 0, y - 3, y + h);
    }
};

// and all along the edge, so that the cliffs are made of them: from the sea up to a few metres below the grass
const brink = () => {
  const { gap, rows } = TASMAN.brink,
    R = MAP.edge * 1.15,
    put = (x, z, low) => {
      if (Math.hypot(x + 50, z - 100) > R) return;
      const top = low + rnd() * low * 0.7,
        h = MAP.level - top + 9;
      pillars.push([x, h / 2 - 9, z, 4.4, h, 4.4, rnd(), any(STONE)]);
    };
  for (const [out, low] of rows) {
    for (let x = -50 - R; x < TASMAN.east + 60; x += gap) {
      let z = TASMAN.south + 130;
      while (z > 420 && sd(x, z) < out) z -= 2;
      if (z > 420) put(x, z, low);
    }
    for (let z = 100 - R; z < TASMAN.south + 60; z += gap) {
      let x = TASMAN.east + 130;
      while (x > 620 && sd(x, z) < out) x -= 2;
      if (x > 620) put(x, z, low);
    }
  }
};

/* ---------- the mine ---------- */
const works = () => {
  const [x, z] = TASMAN.tower,
    y = H(x, z),
    P = (a, h, b) => V(x + a, y + h, z + b);
  // the winding tower: four legs, two long ones that lean against the pull, and the wheels on top
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    lattice(steel, P(a * 6, -1, b * 6), P(a * 3.4, 34, b * 3.4), 1.3, 3);
  for (const b of [-1, 1]) lattice(steel, P(26, -1, b * 6), P(3, 33, b * 3), 1.5, 3.4);
  for (const h of [12, 23, 34])
    for (const [a, b, c, d] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
    ]) {
      const q = 6 - (2.6 * h) / 34;
      steel.push([P(a * q, h, b * q), P(c * q, h, d * q), 0.7]);
    }
  box(x, y + 34, z, 10, 0.8, 10, WOOD);
  for (const b of [-1.6, 1.6]) {
    const wheel = mesh(
      new T.TorusGeometry(3.6, 0.35, 6, 22),
      ink({ c: DARK, id: 0.9, lo: 0.4, hi: 0.9, ink: 0.4 }),
      [x, y + 39, z + b],
    );
    for (let i = 0; i < 3; i++)
      steel.push([
        wheel.position.clone().add(V(Math.cos(i * 1.047) * 3.5, Math.sin(i * 1.047) * 3.5, 0)),
        wheel.position.clone().sub(V(Math.cos(i * 1.047) * 3.5, Math.sin(i * 1.047) * 3.5, 0)),
        0.22,
      ]);
    // the rope, still on its drum
    steel.push([P(1, 42.4, b), P(48, 7, b), 0.12]);
  }
  solid(x, z, 14, 14, 0, y - 3, y + 36);
  solid(x + 24, z, 5, 15, 0, y - 3, y + 8);
  // the engine house: brick, tall windows, and the sky for a roof
  const ex = x + 56,
    side = (a, b, w, d, l) =>
      l.forEach((h, i) => {
        const o = (i - (l.length - 1) / 2) * 6;
        wall(ex + a + (w ? o : 0), y, z + b + (w ? 0 : o), w || 1.8, h, d || 1.8, any(BRICK));
      });
  side(0, -10, 6, 0, [15, 16, 13, 9]);
  side(0, 10, 6, 0, [16, 11, 14, 16]);
  side(-12, 0, 0, 6, [13, 6, 13]);
  side(12, 0, 0, 6, [15, 18, 16]);
  for (const a of [-9, -3, 3, 9]) panes.push([ex + a, y + 6.5, z + 10.95, 2.2, 6, 0.3, 0, DARK]);
  // a chimney with a white collar
  const cx = ex + 24,
    cy = H(cx, z - 6);
  box(cx, cy, z - 6, 8, 6, 8, any(SAND));
  for (let i = 0; i < 5; i++)
    pipes.push([V(cx, cy + 5 + i * 8, z - 6), V(cx, cy + 13.1 + i * 8, z - 6), 2.9 - i * 0.24, BRICK[i % 3]]);
  pipes.push([V(cx, cy + 44, z - 6), V(cx, cy + 46.4, z - 6), 2.3, WHITE]);
  solid(cx, z - 6, 8, 8, 0, cy - 3, cy + 46);
  // two boilers that were on their way out when the money stopped
  for (const b of [24, 32])
    pipes.push([
      V(ex - 14, H(ex, z + b) + 2.4, z + b),
      V(ex + 8, H(ex, z + b) + 2.4, z + b),
      2.7,
      any(BRICK),
    ]);
  solid(ex - 3, z + 28, 22, 14, 0, y - 3, y + 5);
};
// sandstone, built by people who weren't asked, and left to the weather
const barracks = () => {
  const [x, z] = TASMAN.barracks,
    row = (u, v, turn, l) =>
      l.forEach((h, i) => {
        const o = (i - (l.length - 1) / 2) * 5,
          a = x + u + (turn ? 0 : o),
          b = z + v + (turn ? o : 0);
        if (h) wall(a, H(a, b) - 1, b, turn ? 1.8 : 5, h, turn ? 5 : 1.8, any(SAND));
      });
  row(0, -11, 0, [11, 12, 7, 0, 9, 12, 12, 9, 4]);
  row(0, 11, 0, [12, 12, 10, 8, 0, 5, 9, 12, 12]);
  row(-22, 0, 1, [12, 14, 0, 11]);
  row(22, 0, 1, [9, 0, 10, 12]);
  row(-7, 0, 1, [10, 5, 0, 9]);
  row(8, 0, 1, [0, 8, 11, 7]);
};
// from the tower to the edge, where the coal went down a chute into ships
const tramway = () => {
  const [x, from, to] = TASMAN.tram;
  track(x, from, to);
  let z = to;
  while (sd(x, z) > 5 && z < to + 200) z += 2;
  const y = H(x, z - 14),
    out = z + 26;
  for (const s of [-1, 1]) {
    lattice(steel, V(x + s * 5, y - 0.5, z - 18), V(x + s * 5, y + 1.5, out), 2, 3.4);
    lattice(steel, V(x + s * 5, y - 32, z + 3), V(x + s * 5, y + 0.6, out - 3), 1.6, 3);
    for (const e of [z - 14, out - 4]) steel.push([V(x + s * 5, y, e), V(x + s * 4, y + 14, e), 0.8]);
  }
  floors.push([x, y + 0.9, z + 4, 9, 0.6, 46]);
  box(x, y + 14, z + 4, 11, 1, 38, TIN);
  box(x, y + 1.2, out - 6, 7, 8, 7, WOOD);
  pipes.push([V(x, y + 3, out), V(x, y - 15, out + 16), 1.5, TIN]);
  solid(x, z - 14, 11, 4, 0, y - 3, y + 15);
  // the skips, where they stopped
  for (const [i, tip] of [
    [0, 0],
    [1, 0],
    [2, 0],
    [5, 0.5],
    [9, 0],
    [10, 0],
  ]) {
    const a = from + 30 + i * 9,
      g = H(x, a),
      o = tip ? 6 : 0;
    box(x + o, g + 1.1, a, 3.6, 2.6, 5.4, any(BRICK), tip, 0, tip);
    if (!tip) box(x, g + 3.5, a, 3, 0.7, 4.6, COAL);
    solid(x + o, a, 4.4, 6, tip, g - 2, g + 4);
  }
};
const lighthouse = () => {
  const [x, z] = TASMAN.light,
    y = H(x, z);
  wall(x + 18, y, z + 6, 13, 6, 9, WHITE);
  box(x + 18, y + 6, z + 6, 14, 0.8, 10, BAND);
  box(x, y, z, 15, 1.6, 15, any(SAND));
  for (let i = 0; i < 4; i++)
    pipes.push([V(x, y + 1.5 + i * 8, z), V(x, y + 9.6 + i * 8, z), 5 - i * 0.5, i === 2 ? BAND : WHITE]);
  pipes.push(
    [V(x, y + 33.4, z), V(x, y + 34.5, z), 4.6, DARK],
    [V(x, y + 38.6, z), V(x, y + 40.4, z), 3, DARK],
  );
  lamps.push([x, y + 36.5, z, 3.6, 4, 3.6]);
  solid(x, z, 10, 10, 0, y - 3, y + 41);
};

/* ---------- all of it ---------- */
const buildTasman = () => {
  works();
  barracks();
  tramway();
  lighthouse();
  for (const [x, z, r, h] of TASMAN.columns) clump(x, z, r, h);
  brink();
  // out in the water, as high as the land they were part of
  for (const [x, z, r, h] of TASMAN.stacks) clump(x, z, r, h, -9);
  raise();
  const stone = ink({ c: C('#ffffff'), id: 0.78, lo: 0.3, hi: 0.86, ink: 0.4, flat: 1 });
  boxes3(stone, pillars, new T.CylinderGeometry(1, 1, 1, 6));
  // foam round the feet of the stacks
  const foam = ink({ c: C('#e6ece4'), id: 0.1, lo: 0, hi: 0.2, ink: 0.05 });
  for (const [x, z, r] of TASMAN.stacks)
    mesh(new T.RingGeometry(r + 1, r + 5, 22).rotateX(-Math.PI / 2), foam, [x, 0.35, z], 0, null, scene);
};
// the wind off the sea: how much faster than usual a mech cools near the edge
const seaWind = m => {
  if (!on || !m.alive) return 1;
  const d = sd(m.p.x, m.p.z),
    by = d > 0 && d < TASMAN.wind.near && m.p.y < terrain(m.p.x, m.p.z) + 20;
  if (by && m === game.me && !m.windy) note('Cold wind off the sea');
  // not told again for a step to one side
  if (m === game.me) m.windy = by || (m.windy && d < TASMAN.wind.near + 40);
  return by ? TASMAN.wind.cool : 1;
};
// drawn on the map: rows of x, z, width, depth, and a colour
const tasmanMap = () => {
  if (!on) return [];
  const { tower, tram, barracks, columns, light } = TASMAN;
  return [
    [tram[0], (tram[1] + tram[2]) / 2, 3, tram[2] - tram[1], '#5b4636'],
    [...tower, 16, 16, '#4a4038'],
    [tower[0] + 56, tower[1], 28, 24, '#8d5a44'],
    [...barracks, 46, 24, '#b89868'],
    [...light, 14, 14, '#efe9da'],
    ...columns.map(([x, z, r]) => [x, z, r * 1.6, r * 1.6, '#565d61']),
  ];
};

export { buildTasman, seaWind, tasmanMap };
