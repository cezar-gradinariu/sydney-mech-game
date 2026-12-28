// The opal caves under Coober Pedy: a roof over everything, holes that let the sun in, columns of opal that a heavy gun
// brings down with part of the roof, a town that nearly everybody has left, and what happened there. The numbers are
// OPAL in balance.js. The floor, the walls and the roof are in maps.js.
import * as T from 'three';
import { R1, V, clamp, rnd } from './core.js';
import { OPAL } from './balance.js';
import { MAP } from './maps.js';
import { G, H, roof, sd, terrain } from './geography.js';
import { C, TINT, ink, scene } from './ink.js';
import { mesh, solid, solids } from './geometry.js';
import { boom, emit, fling, smoke, sparks } from './effects.js';
import { hurt } from './damage.js';
import { S, game, mechs, note } from './state.js';
import { say } from './radio.js';
import { snd } from './sound.js';
import {
  box,
  boxes3,
  crates,
  heap,
  lamps,
  lattice,
  paint,
  pipes,
  plot,
  raise,
  steel,
  wall,
} from './yards.js';

const on = MAP.id === 'opal',
  { sin, cos, hypot, atan2 } = Math;
if (on) {
  for (const [x, z] of OPAL.pub) plot(x, z + 20, 80, 90);
  plot(...OPAL.church, 60, 70);
  plot(...OPAL.drill, 60, 50);
  for (const [x, z, r] of OPAL.holes) plot(x, z, r * 1.5, r * 1.5);
  for (const { at } of OPAL.tales) plot(...at, 30, 30);
}
const STONE = ['#d8b088', '#c99a70', '#e4c6a0', '#b98560'].map(C),
  WOOD = C('#7a6048'),
  TIN = C('#a7a59c'),
  DARK = C('#3d3a40'),
  CREAM = C('#ece0c8'),
  BLUE = C('#5d8fb4'),
  LIT = C('#ffcf7a');

/* ---------- overhead ---------- */
const buildRoof = () => {
  const m = ink({ mode: 6, c: C(TINT.ground), id: 0.42, lo: 0.6, hi: 0.9, ink: 0.3, two: 1 }),
    n = G.n,
    hole = i => {
      const x = G.x0 + ((i % n) / (n - 1)) * G.w,
        z = G.z0 + (((i / n) | 0) / (n - 1)) * G.h;
      return OPAL.holes.some(([a, b, r]) => hypot(a - x, b - z) < r);
    },
    g = new T.PlaneGeometry(G.w, G.h, n - 1, n - 1);
  g.rotateX(-Math.PI / 2);
  g.translate(G.x0 + G.w / 2, 0, G.z0 + G.h / 2);
  const p = g.attributes.position,
    ix = [],
    old = g.index.array;
  for (let i = 0; i < p.count; i++) p.setY(i, G.lo[i]);
  // no roof where there is a hole, nor over solid rock
  for (let i = 0; i < old.length; i += 3) {
    const t = [old[i], old[i + 1], old[i + 2]];
    if (t.every(hole) || t.every(k => G.hi[k] > G.lo[k] + 25)) continue;
    ix.push(t[0], t[2], t[1]);
  }
  g.setIndex(ix);
  g.computeVertexNormals();
  mesh(g, m);
  // the way up through the rock, and light falling down it
  const shaft = ink({ c: C('#fff2cf'), id: 0.2, lo: 0, hi: 0.1, ink: 0, glow: 1, shaft: 1, two: 1 });
  for (const [x, z, r] of OPAL.holes) {
    const y = roof(x + r * 1.05, z);
    mesh(new T.CylinderGeometry(r * 1.06, r * 1.13, 90, 40, 6, true), m, [x, y + 38, z]);
    const h = y + 10 - H(x, z);
    mesh(new T.CylinderGeometry(r * 0.9, r * 1.02, h, 30, 1, true), shaft, [x, H(x, z) + h / 2, z]);
  }
  // what drips makes teeth
  const teeth = [];
  for (let i = 0; i < 4000 && teeth.length < OPAL.teeth; i++) {
    const x = -50 + R(MAP.edge),
      z = 100 + R(MAP.edge),
      top = roof(x, z),
      room = top - terrain(x, z);
    if (room < 34 || top > 900 || sd(x, z) < 0 || OPAL.holes.some(([a, b, r]) => hypot(a - x, b - z) < r + 8))
      continue;
    const l = Math.min(room * 0.42, 5 + rnd() ** 2 * 22);
    teeth.push([x, top - l / 2 + 2, z, l * 0.16 + 0.5, -l, l * 0.16 + 0.5, rnd() * 6]);
  }
  boxes3(
    ink({ mode: 6, c: C(TINT.rock), id: 0.6, lo: 0.4, hi: 0.9, ink: 0.4, two: 1 }),
    teeth,
    new T.ConeGeometry(1, 1, 7),
  );
};
const R = r => (rnd() * 2 - 1) * r;

/* ---------- columns ---------- */
const columns = [];
const mOpal = ink({ c: C('#cfe0ee'), id: 0.5, lo: 0.2, hi: 0.7, ink: 0.35, flat: 1, opal: 1 });
// an uneven column of facets, fatter at both ends
const columnG = () => {
  const g = new T.CylinderGeometry(1, 1.15, 1, 8, 9),
    p = g.attributes.position,
    a = rnd() * 9;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = 0.78 + 1.5 * y * y + 0.13 * sin(y * 17 + a) * cos(atan2(z, x) * 3 + a);
    p.setXYZ(i, x * k, y, z * k);
  }
  return g;
};
const column = (x, z, r) => {
  const y = H(x, z),
    top = roof(x, z),
    o = mesh(columnG(), mOpal, [x, (y + top) / 2, z], rnd() * 6, [r, top - y + 6, r]),
    stump = mesh(new T.CylinderGeometry(0.7, 1.25, 1, 8, 2), mOpal, [x, y + 2, z], rnd() * 6, [r, 6, r]);
  stump.visible = false;
  solid(x, z, r * 1.7, r * 1.7, 0.4, y - 3, top + 5);
  const c = { x, z, r, y, top, o, stump, s: solids.at(-1), hp: OPAL.column.hp * (r / 9), was: 0, down: 0 };
  c.was = c.hp;
  c.s.opal = true;
  c.s.hit = (d, by) => {
    if (c.down || (c.hp -= d) > 0) return;
    c.down = 1e-3;
    c.o.visible = false;
    c.stump.visible = true;
    c.s.y1 = y + 3.4;
    c.s.opal = false;
    for (let h = 4; h < top - y; h += 11) {
      const p = V(x, y + h, z);
      fling(p, 14, 13, 0.9, GEMS, 0.7);
      emit(smoke, x + R1() * r, y + h, z + R1() * r, 6, 2, 3.4, 2.4, 2.4);
    }
    snd.crunch({ x, z, y });
    snd.boom({ x, y, z }, 1.4);
    if (hypot(x - game.pos.x, z - game.pos.z) < 160) note('The roof is coming down');
    if (by === game.me)
      say(
        'ctl',
        'That was holding the roof up, lad. Worthless, mind. But it was holding the roof up.',
        1,
        'column',
        200,
      );
  };
  columns.push(c);
};
const GEMS = ['#5d9fe0', '#e8eef2', '#f0923c', '#8d78d8'].map(C);
// a moment later, the roof
const columnStep = dt => {
  for (const c of columns) {
    if (!c.down) continue;
    const was = c.down;
    c.down += dt;
    const Q = OPAL.column;
    if (c.down < Q.late + 1.5 && Math.random() < dt * 26) {
      const a = Math.random() * 6.283,
        q = Math.sqrt(Math.random()) * Q.reach;
      emit(smoke, c.x + cos(a) * q, c.top - 3, c.z + sin(a) * q, 1, -16, 2, 1.8, 2);
    }
    if (was >= Q.late || c.down < Q.late) continue;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283,
        p = V(c.x + cos(a) * Q.reach * 0.55, c.y + 1, c.z + sin(a) * Q.reach * 0.55);
      fling(p, 9, 8, 1.1, STONE, 0);
      for (let k = 0; k < 3; k++) emit(smoke, p.x + R1() * 7, p.y + 2, p.z + R1() * 7, 10, 5, 4, 3, 3);
    }
    boom(V(c.x, c.y + 2, c.z), 1.4);
    snd.boom({ x: c.x, y: c.y, z: c.z }, 2);
    game.shake = Math.max(game.shake, clamp(1.4 - hypot(c.x - game.pos.x, c.z - game.pos.z) / 120, 0, 1));
    for (const m of mechs) {
      const d = hypot(m.p.x - c.x, m.p.z - c.z);
      if (!m.alive || d > Q.reach) continue;
      for (const s of ['HD', 'LT', 'RT', 'LA', 'RA', 'CT'])
        if (s in m.hp) hurt(m, s, Q.dmg * (1 - (d / Q.reach) * 0.5) * (s === 'HD' ? 0.4 : 1));
      m.v *= 0.3;
    }
  }
};
const mendColumns = () => {
  for (const c of columns) {
    c.hp = c.was;
    c.down = 0;
    c.o.visible = true;
    c.stump.visible = false;
    c.s.y1 = c.top + 5;
    c.s.opal = true;
  }
};
// which way a laser goes on from a column, or nothing if it doesn't
const bounce = (s, at, d) => {
  if (!s?.opal) return null;
  const n = V(at.x - s.x, 0, at.z - s.z).normalize();
  return d
    .clone()
    .addScaledVector(n, -2 * d.dot(n))
    .normalize();
};

/* ---------- what people left ---------- */
// a front cut straight into the rock, or standing in the open: nobody down here needs a roof of their own
const pub = () => {
  const [[x, z]] = OPAL.pub,
    y = H(x, z);
  wall(x, y, z, 46, 13, 22, STONE[2]);
  box(x, y + 13, z, 48, 1, 24, WOOD);
  box(x, y + 7.4, z + 14, 48, 0.6, 8, TIN);
  for (let i = -22; i <= 22; i += 11) box(x + i, y, z + 17.4, 0.6, 7.4, 0.6, WOOD);
  box(x, y, z + 11.3, 5, 6, 0.6, DARK);
  for (const i of [-17, -9, 9, 17]) lamps.push([x + i, y + 4, z + 11.3, 5, 3, 0.5, 0, LIT]);
  // the sign, and what is written under it
  box(x, y + 14, z + 9, 44, 8, 1, DARK);
  for (let i = -20; i <= 20; i += 4) lamps.push([x + i, y + 22.8, z + 9.4, 0.9, 0.9, 0.9, 0, LIT]);
  const s = 'WORTHLESS';
  [...s].forEach((c, i) => letter(c, x - 18 + i * 4.5, y + 18, z + 9.9));
  // barrels and tables
  for (let i = 0; i < 7; i++) {
    const a = x - 20 + i * 6.4,
      b = z + 24 + (i % 2) * 5;
    pipes.push([V(a, y, b), V(a, y + 2.4, b), 1.2, WOOD]);
  }
};
// strokes on a square of four by six, enough for one word
const STROKES = {
  W: [0, 6, 1, 0, 1, 0, 2, 4, 2, 4, 3, 0, 3, 0, 4, 6],
  O: [0, 0, 4, 0, 4, 0, 4, 6, 4, 6, 0, 6, 0, 6, 0, 0],
  R: [0, 0, 0, 6, 0, 6, 4, 6, 4, 6, 4, 3, 4, 3, 0, 3, 1, 3, 4, 0],
  T: [2, 0, 2, 6, 0, 6, 4, 6],
  H: [0, 0, 0, 6, 4, 0, 4, 6, 0, 3, 4, 3],
  L: [0, 6, 0, 0, 0, 0, 4, 0],
  E: [4, 0, 0, 0, 0, 0, 0, 6, 0, 6, 4, 6, 0, 3, 3, 3],
  S: [0, 0, 4, 0, 4, 0, 4, 3, 4, 3, 0, 3, 0, 3, 0, 6, 0, 6, 4, 6],
};
const letter = (c, x, y, z) => {
  const l = STROKES[c];
  for (let i = 0; i < l.length; i += 4) {
    const [a, b, p, q] = l.slice(i, i + 4),
      w = hypot(p - a, q - b);
    lamps.push([
      x + ((a + p) / 2 - 2) * 0.72,
      y + ((b + q) / 2 - 3) * 0.85,
      z,
      hypot((p - a) * 0.72, (q - b) * 0.85) + 0.5,
      0.62,
      0.4,
      0,
      LIT,
      0,
      w ? atan2((q - b) * 0.85, (p - a) * 0.72) : 0,
    ]);
  }
};
// cut out of the stone as the first ones were, with coloured windows
const church = () => {
  const [x, z] = OPAL.church,
    y = H(x, z);
  wall(x, y, z, 26, 17, 40, STONE[1]);
  box(x, y + 17, z, 20, 5, 40, STONE[1]);
  box(x, y + 22, z, 11, 4, 40, STONE[1]);
  for (const s of [-1, 1]) {
    wall(x + s * 11, y, z + 21, 6, 26, 6, STONE[2]);
    for (let i = 0; i < 4; i++) {
      box(x + s * 13.6, y, z - 15 + i * 10, 2.4, 14, 3, STONE[0]);
      lamps.push([x + s * 13.2, y + 8, z - 10 + i * 10, 0.5, 7, 3, 0, LIT]);
    }
  }
  box(x, y, z + 20.4, 7, 9, 0.8, DARK);
  steel.push(
    [V(x, y + 26, z + 20), V(x, y + 35, z + 20), 0.8],
    [V(x - 3, y + 32, z + 20), V(x + 3, y + 32, z + 20), 0.8],
  );
  for (let i = 0; i < 5; i++) box(x - 9 + i * 4.5, y, z + 32 + (i % 2) * 3, 1, 2.4, 0.5, STONE[i % 4]);
};
// a drill on legs over a hole nobody finished, with pale heaps of what came out
const drill = () => {
  const [x, z] = OPAL.drill,
    y = H(x, z);
  for (const [i, j] of [
    [-6, -6],
    [6, -6],
    [6, 6],
    [-6, 6],
  ]) {
    paint.push([V(x + i, y - 1, z + j), V(x + i * 0.2, y + 25, z + j * 0.2), 0.8]);
    solid(x + i, z + j, 1.4, 1.4, 0, y - 2, y + 12);
  }
  lattice(paint, V(x, y + 4, z), V(x, y + 27, z), 2);
  pipes.push([V(x, y, z), V(x, y + 22, z), 1, TIN]);
  box(x + 14, y, z, 9, 6, 6, BLUE);
  solid(x + 14, z, 9, 6, 0, y - 2, y + 6);
  crates(x - 20, z + 8, 0.4, 2);
};
// the board outside the buyer's, with the price going down
const board = ([x, z]) => {
  const y = H(x, z);
  for (const s of [-5, 5]) box(x + s, y, z, 0.7, 11, 0.7, WOOD);
  box(x, y + 4, z, 12, 7, 0.6, DARK);
  [7, 4, 2, 0.7].forEach((w, i) => box(x - 4.6 + w / 2, y + 9.4 - i * 1.5, z + 0.5, w, 0.5, 0.2, CREAM));
  lamps.push([x, y + 11.4, z + 0.6, 6, 0.5, 0.6, 0, LIT]);
  solid(x, z, 12, 1.4, 0, y - 2, y + 11);
};
// small ones in the walls and on the floor, a few of them big enough to hide behind
const crystals = () => {
  const l = [];
  for (let i = 0; i < 6000 && l.length < OPAL.crystals; i++) {
    const x = -50 + R(MAP.edge),
      z = 100 + R(MAP.edge),
      y = terrain(x, z);
    if (sd(x, z) < 3 || roof(x, z) - y < 24 || hypot(x - MAP.start[0], z - MAP.start[1]) < 60) continue;
    if (hypot(x - MAP.fort[0], z - MAP.fort[1]) < 140 || hypot(x - MAP.huts[0], z - MAP.huts[1]) < 120)
      continue;
    const s = 1 + rnd() ** 3 * 5,
      n = 3 + ((rnd() * 4) | 0);
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.283,
        t = s * (0.6 + rnd() * 1.1);
      l.push([
        x + cos(a) * s * 0.8,
        y + t * 0.8,
        z + sin(a) * s * 0.8,
        s * 0.34,
        t * 2.2,
        s * 0.34,
        a,
        null,
        sin(a) * 0.5,
        cos(a) * 0.5,
      ]);
    }
    if (s > 2.6) solid(x, z, s * 1.8, s * 1.8, 0, y - 2, y + s * 2.2);
  }
  boxes3(mOpal, l, new T.CylinderGeometry(0.35, 1, 1, 6));
};
// a round hole in the wall, with the edge still sharp
const tunnels = () => {
  const m = ink({ c: C('#15131c'), id: 0.95, lo: 0.95, hi: 1, ink: 0.4, two: 1 });
  const rim = ink({ mode: 6, c: C(TINT.ground), id: 0.6, lo: 0.4, hi: 0.9, ink: 0.4 });
  for (const [tx, tz] of OPAL.tunnels) {
    // it faces the middle of the cave, where the floor meets the wall
    const a = atan2(-50 - tx, 100 - tz);
    let [x, z] = [tx + sin(a) * 90, tz + cos(a) * 90];
    for (let i = 0; i < 90 && terrain(x, z) < MAP.level + 13; i++) {
      x -= sin(a) * 2;
      z -= cos(a) * 2;
    }
    const y = Math.min(H(x + sin(a) * 26, z + cos(a) * 26), MAP.level + 8);
    mesh(
      new T.CylinderGeometry(13, 13, 40, 26, 1, true).rotateX(Math.PI / 2),
      m,
      [x + sin(a) * -8, y + 8, z + cos(a) * -8],
      a,
    );
    mesh(new T.CircleGeometry(12.8, 26), m, [x + sin(a) * 12, y + 8, z + cos(a) * 12], a);
    // what it pushed aside
    mesh(new T.TorusGeometry(14.5, 3.4, 7, 22), rim, [x + sin(a) * 11.5, y + 8, z + cos(a) * 11.5], a);
    for (let i = 0; i < 4; i++)
      heap(x + sin(a) * (22 + i * 5) + R(13), z + cos(a) * (22 + i * 5) + R(13), 2 + rnd() * 2);
  }
};

/* ---------- echoes: opal sends a radar's own pulse back to it ---------- */
const echoes = [];
let wait = 12;
const echoStep = dt => {
  for (let i = echoes.length - 1; i >= 0; i--) if ((echoes[i].t -= dt) <= 0) echoes.splice(i, 1);
  if (S.mode !== 'play') return void (echoes.length = 0);
  if ((wait -= dt) > 0) return;
  const Q = OPAL.echo;
  wait = Q.every[0] + Math.random() * (Q.every[1] - Q.every[0]);
  const a = Math.random() * 6.283,
    r = 90 + Math.random() * 170,
    n = 1 + ((Math.random() * 2.4) | 0),
    kinds = ['dingo', 'goanna', 'magpie', 'kookaburra'];
  for (let i = 0; i < n; i++)
    echoes.push({
      t: Q.stay,
      m: {
        kind: kinds[(Math.random() * 4) | 0],
        K: {},
        p: { x: game.pos.x + sin(a) * r + i * 24, z: game.pos.z + cos(a) * r + (i % 2) * 20 },
      },
    });
  if (S.echoed) return;
  S.echoed = true;
  note('An echo. Opal plays tricks on your map');
};

/* ---------- what happened ---------- */
let told = [];
const taleStep = dt => {
  for (const t of told) t.t -= dt;
  if (told[0]?.t <= 0) {
    note(told.shift().s);
    game.noteTime = 4.6;
  }
  if (S.mode !== 'play') return void (told = []);
  OPAL.tales.forEach(({ at, says }, i) => {
    if (S.tales.includes(i) || hypot(at[0] - game.pos.x, at[1] - game.pos.z) > OPAL.near) return;
    S.tales.push(i);
    told.push(...says.map((s, k) => ({ s, t: k * 5 })));
    const n = S.tales.length;
    if (i === OPAL.tales.length - 1)
      say('ctl', "Somebody's digging down there again, lad. And it isn't for opal.", 2, 'digging', 1, 14);
    else if (n === 1)
      say(
        'ctl',
        "There was a whole town down there. Have a look round, if nobody's shooting at you.",
        1,
        'town',
        1,
        14,
      );
  });
};

/* ---------- all of it ---------- */
const buildOpal = () => {
  buildRoof();
  for (const [x, z, r] of OPAL.columns) column(x, z, r);
  pub();
  church();
  drill();
  tunnels();
  board(OPAL.tales[1].at);
  // the first shaft: a ladder, a bucket and a lamp still burning
  {
    const [x, z] = OPAL.tales[0].at,
      y = H(x, z);
    for (const s of [-1.4, 1.4]) steel.push([V(x + s, y, z), V(x + s, y + 44, z - 5), 0.3]);
    for (let i = 1; i < 26; i++)
      steel.push([V(x - 1.4, y + i * 1.7, z - i * 0.19), V(x + 1.4, y + i * 1.7, z - i * 0.19), 0.2]);
    pipes.push([V(x + 5, y, z + 3), V(x + 5, y + 2.4, z + 3), 1.3, TIN]);
    lamps.push([x + 5, y + 3, z + 3, 0.8, 1, 0.8, 0, LIT]);
  }
  // lamps on strings between the houses
  const [hx, hz] = MAP.huts;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283,
      p = V(hx + cos(a) * 88, 0, hz + sin(a) * 88);
    if (roof(p.x, p.z) - terrain(p.x, p.z) < 22) continue;
    p.y = H(p.x, p.z);
    steel.push([p.clone(), p.clone().setY(p.y + 13), 0.4]);
    lamps.push([p.x, p.y + 13, p.z, 1.7, 1.9, 1.7, 0, LIT]);
  }
  for (const [x, z, r] of OPAL.heaps) {
    const y = H(x, z);
    mesh(
      new T.ConeGeometry(r, r * 0.62, 14, 2),
      ink({ c: STONE[2], id: 0.35, lo: 0.2, hi: 0.7, ink: 0.3, flat: 1 }),
      [x, y + r * 0.29, z],
    );
    solid(x, z, r * 1.1, r * 1.1, 0, y - 2, y + r * 0.4);
  }
  crystals();
  raise();
};
let was = 0;
const opalStep = dt => {
  if (!on) return;
  if (S.time < was || S.mode === 'menu') {
    if (columns.some(c => c.down || c.hp !== c.was)) mendColumns();
  }
  was = S.time;
  columnStep(dt);
  echoStep(dt);
  taleStep(dt);
  // specks of dust in the light
  for (const [x, z, r] of OPAL.holes)
    if (hypot(x - game.pos.x, z - game.pos.z) < 260 && Math.random() < dt * 3)
      emit(
        sparks,
        x + R1() * r * 0.8,
        H(x, z) + 4 + Math.random() * 40,
        z + R1() * r * 0.8,
        0.4,
        -0.4,
        0.09,
        3,
        0,
        0,
      );
};
// drawn on the map: rows of x, z, width, depth, and a colour
const opalMap = () =>
  !on
    ? []
    : [
        ...OPAL.holes.map(([x, z, r]) => [x, z, r * 1.6, r * 1.6, '#fbf0c4']),
        ...OPAL.columns.map(([x, z, r]) => [x, z, r * 2, r * 2, '#4d86bd']),
        [...OPAL.pub[0], 46, 22, '#8d8a86'],
        [...OPAL.church, 26, 40, '#8d8a86'],
      ];

export { bounce, buildOpal, columns, echoes, opalMap, opalStep };
