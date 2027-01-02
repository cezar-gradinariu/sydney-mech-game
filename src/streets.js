// Sydney's lights by night: which blocks have power, a lamp for every stretch of street, and the lights on the bridge.
// The street grid says where each lamp stands, so the final picture can work out by itself where their light falls: see
// ink.js. The numbers are STREET in balance.js.
import * as T from 'three';
import { clamp } from './core.js';
import { ROAD, STREET } from './balance.js';
import { MAP } from './maps.js';
import { S, game, note } from './state.js';
import { BL, G, onB, sd, terrain } from './geography.js';
import { archAt } from './harbourbridge.js';
import { C, U, ink, lampT, powerT, scene } from './ink.js';
import { boxG, inst, solids, weld } from './geometry.js';
import { toRoad } from './roads.js';
import { deckAt, near } from './collision.js';
import { STEEL, emit, fling, sparks } from './effects.js';
import { weather } from './weather.js';
import { snd } from './sound.js';

const { width: W, height: ROWS } = lampT.image,
  // the same chance every game, so that you can learn where it is dark
  luck = (a, b) => {
    const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return x - Math.floor(x);
  },
  dark = (x, z) => luck(Math.floor(x / STREET.block), Math.floor(z / STREET.block)) < STREET.out;

/* ---------- power ---------- */
// a picture of the city from above. Red: whether there is power. Green: how high its lights go, for the water to show.
// Blue: how many of its windows are lit
const P = powerT.image.data,
  N = powerT.image.width,
  dx = G.w / N,
  dz = G.h / N;
let whole = null;
const over = (x, z, r, f) => {
  const i0 = Math.max(0, Math.floor((x - r - G.x0) / dx)),
    i1 = Math.min(N - 1, Math.floor((x + r - G.x0) / dx)),
    j0 = Math.max(0, Math.floor((z - r - G.z0) / dz)),
    j1 = Math.min(N - 1, Math.floor((z + r - G.z0) / dz));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) f((j * N + i) * 4, G.x0 + (i + 0.5) * dx, G.z0 + (j + 0.5) * dz);
  powerT.needsUpdate = true;
};
// everything under a building, with a little to spare
const under = (s, f) =>
  over(s.x, s.z, Math.hypot(s.w, s.d) + dx, (k, x, z) => {
    const a = x - s.x,
      b = z - s.z;
    if (Math.abs(a * s.c - b * s.s) < s.w + dx * 0.7 && Math.abs(a * s.s + b * s.c) < s.d + dz * 0.7) f(k);
  });

/* ---------- lamps ---------- */
const lamps = [],
  // by row and column of the picture the light is drawn from
  at = new Map(),
  L = lampT.image.data,
  [CA, SA] = [Math.cos(ROAD.askew), Math.sin(ROAD.askew)],
  // in the directions of the streets, and back
  along = (x, z) => [x * CA + z * SA, z * CA - x * SA],
  back = (u, v) => [u * CA - v * SA, u * SA + v * CA],
  id = (row, j) => row * W + j + W / 2;
const show = l => {
  const k = id(l.row, l.j) * 4;
  L[k] = l.on ? 255 : 0;
  L[k + 1] = clamp((l.y - STREET.low) / STREET.range, 0, 1) * 255;
  lampT.needsUpdate = true;
};
if (MAP.city) {
  for (let f = 0; f < 2; f++) {
    const half = ROWS / 4;
    for (let k = -half; k < half; k++)
      for (let j = -W / 2; j < W / 2; j++) {
        const side = (k + j) & 1 ? 1 : -1,
          put = off => {
            const p = [k * ROAD.grid[f] + off, (j + 0.5) * STREET.apart[f]];
            return back(...(f ? [p[1], p[0]] : p));
          },
          [x, z] = put(side * STREET.kerb);
        if (toRoad(...put(0)) > 1.5 || sd(x, z) < 6 || deckAt(x, z) != null) continue;
        if (near(x, z).some(s => !s.deck && Math.hypot(s.x - x, s.z - z) < Math.min(s.w, s.d) + 1)) continue;
        const [hx, hz] = put(side * STREET.in),
          l = {
            x,
            z,
            hx,
            hz,
            y: terrain(x, z),
            row: k + half + f * half * 2,
            j,
            a: Math.atan2(hx - x, hz - z),
          };
        // a few are simply broken
        l.lit = !dark(x, z) && luck(x, z) > STREET.broken;
        at.set(id(l.row, j), l);
        lamps.push(l);
      }
  }
  // the streets first, then the buildings on them
  for (const l of lamps)
    if (l.lit)
      over(l.x, l.z, 8, k => {
        P[k + 1] = Math.max(P[k + 1], 9);
        P[k + 2] = 110;
      });
  for (let k = 0; k < P.length; k += 4) P[k] = 255;
  solids.forEach((s, i) => {
    if (s.kind !== 't' && s.kind !== 'h' && !(s.y1 > 200)) return;
    const on = s.kind == null || !dark(s.x, s.z) || luck(s.x, s.z) < STREET.own,
      tall = s.kind !== 'h',
      share = 0.3 + luck(i, 7) * 0.7;
    under(s, k => {
      P[k] = on ? 255 : 0;
      P[k + 1] = on ? clamp((s.y1 / STREET.top) * 255, 0, 255) * (tall ? 1 : 0.8) : 0;
      P[k + 2] = share * 255;
    });
  });
  // the bridge lies on the water too
  for (let s = 0; s <= BL; s += 6)
    over(...onB(s, 0), 8, k => {
      P[k + 1] = Math.max(P[k + 1], (70 / STREET.top) * 255);
      // only a few lamps, so only a few strokes
      P[k + 2] = 50;
    });
  whole = P.slice();
}
// the post, its arm and the lantern, drawn only near you. The light in them is drawn from anywhere
const mPost = ink({ c: C('#ffffff'), vc: 1, id: 0.85, lo: 0.4, hi: 0.9, ink: 0.35 }),
  mBulb = ink({ c: C('#ffdf9a'), id: 0.3, lo: 0.3, hi: 0.7, ink: 0.2, bulb: 1 }),
  IRON = C('#39424a'),
  reach = STREET.kerb - STREET.in,
  some = MAP.city && lamps.length,
  posts =
    some &&
    inst(
      weld([
        [new T.CylinderGeometry(0.1, 0.17, STREET.tall, 6), IRON, [0, STREET.tall / 2, 0]],
        [boxG, IRON, [0, STREET.tall - 0.1, reach / 2], [0, 0, 0], [0.14, 0.14, reach]],
        [boxG, IRON, [0, STREET.tall, reach], [0, 0, 0], [0.8, 0.2, 1.35]],
      ]),
      mPost,
      lamps.map(() => [0, 0, 0, 1, 1, 1]),
    ),
  bulbs =
    some &&
    inst(
      boxG,
      mBulb,
      lamps.map(() => [0, 0, 0, 1, 1, 1]),
    ),
  O = new T.Object3D();
O.rotation.order = 'YXZ';
if (some) posts.small = bulbs.small = true;
let seen = null;
const paintBulbs = () => {
  let n = 0;
  for (const l of lamps) {
    if (!l.on) continue;
    O.position.set(l.hx, l.y + STREET.tall - 0.34, l.hz);
    O.rotation.set(0, l.a, 0);
    O.scale.set(0.62, 0.5, 1.15);
    O.updateMatrix();
    bulbs.setMatrixAt(n++, O.matrix);
  }
  bulbs.count = n;
  bulbs.instanceMatrix.needsUpdate = true;
};
// before every picture
const showStreets = eye => {
  if (!some) return;
  if (seen && Math.hypot(seen[0] - eye.x, seen[1] - eye.z) < STREET.step) return;
  seen = [eye.x, eye.z];
  let n = 0;
  for (const l of lamps) {
    if (l.taken || Math.hypot(l.x - eye.x, l.z - eye.z) > STREET.near) continue;
    O.position.set(l.x, l.y - 0.1, l.z);
    // one that is down lies where it fell
    O.rotation.set(l.down ? Math.PI / 2 - 0.03 : 0, l.down ? l.fell : l.a, 0);
    O.scale.setScalar(1);
    O.updateMatrix();
    posts.setMatrixAt(n++, O.matrix);
  }
  posts.count = n;
  posts.instanceMatrix.needsUpdate = true;
};
const out = l => {
  if (!l.on) return;
  l.on = false;
  show(l);
  paintBulbs();
};
// `way`: which way it falls, if it does
const smash = (l, way) => {
  if (l.on) {
    const v = { x: l.hx, y: l.y + STREET.tall, z: l.hz };
    if (weather.night > 0.5) for (let i = 0; i < 9; i++) emit(sparks, v.x, v.y, v.z, 7, 4, 0.16, 0.5, 0, 20);
    fling(v, 4, 6, 0.16, STEEL);
    snd.glass(v);
  }
  out(l);
  if (way == null || l.down) return;
  l.down = true;
  l.fell = way;
  seen = null;
};
// the lamps within `r` metres of a place
const round = (x, z, r) => {
  const l = [];
  for (let f = 0; f < 2; f++) {
    const p = along(x, z),
      [a, b] = f ? [p[1], p[0]] : p,
      half = ROWS / 4,
      by = STREET.apart[f],
      k0 = Math.round((a - r) / ROAD.grid[f]),
      k1 = Math.round((a + r) / ROAD.grid[f]);
    for (let k = k0; k <= k1; k++)
      for (let j = Math.floor((b - r) / by); j <= Math.floor((b + r) / by); j++) {
        if (k < -half || k >= half || j < -W / 2 || j >= W / 2) continue;
        const q = at.get(id(k + half + f * half * 2, j));
        if (q && Math.min(Math.hypot(q.x - x, q.z - z), Math.hypot(q.hx - x, q.hz - z)) < r) l.push(q);
      }
  }
  return l;
};
// out of the ground, for a club
const pullLamp = l => {
    smash(l, 0);
    l.taken = true;
  },
  lampsNear = (x, z, r) => (some ? round(x, z, r + STREET.kerb) : []);
// an explosion
const blastLamps = p => {
  if (!some) return;
  for (const l of round(p.x, p.z, STREET.blast))
    if (Math.abs(p.y - l.y) < STREET.tall + STREET.blast) smash(l, Math.atan2(l.x - p.x, l.z - p.z));
};
// a mech walks through them, and never notices
const treadLamps = (x, z, r) => {
  if (!some) return;
  for (const l of round(x, z, r + STREET.kerb))
    if (!l.down && Math.hypot(l.x - x, l.z - z) < r) smash(l, Math.atan2(l.x - x, l.z - z));
};
// a shot that goes through a lantern puts it out, and flies on
const snuff = (o, d, len) => {
  if (!some || o.y > 140) return;
  for (let s = 0; s <= len; s += 12) {
    const y = o.y + d.y * s;
    if (y > 90) continue;
    for (const l of round(o.x + d.x * s, o.z + d.z * s, 14)) {
      if (!l.on) continue;
      const a = l.hx - o.x,
        b = l.y + STREET.tall - o.y,
        c = l.hz - o.z,
        u = clamp(a * d.x + b * d.y + c * d.z, 0, len);
      if (Math.hypot(a - d.x * u, b - d.y * u, c - d.z * u) < STREET.bulb) smash(l);
    }
  }
};
// a building goes dark, and so do the lamps beside one that comes down
const blackout = (s, falls) => {
  if (!some || (s.out && !falls)) return;
  s.out = true;
  under(s, k => (P[k] = P[k + 1] = 0));
  if (falls && s.kind === 't')
    for (const l of round(s.x, s.z, Math.hypot(s.w, s.d) + STREET.kerb))
      smash(l, Math.atan2(l.x - s.x, l.z - s.z));
};

/* ---------- the bridge ---------- */
const deck = [],
  arch = [];
if (MAP.city) {
  for (let s = -400; s <= BL + 360; s += STREET.bridge)
    for (const o of [-22.8, 22.8]) deck.push([...onB(s, o)]);
  const n = 28;
  for (let i = 0; i <= n; i++)
    for (const o of [-15, 15]) {
      const t = (i / n) * 2 - 1,
        [x, z] = onB((i / n) * BL, o);
      arch.push([x, 64 + 70 * (1 - Math.abs(t) ** 2.1) + 3.4, z, (i / n) * BL]);
    }
}
const row = l =>
    inst(
      boxG,
      mBulb,
      l.map(() => [0, 0, 0, 1, 1, 1]),
    ),
  deckI = MAP.city && row(deck),
  archI = MAP.city && row(arch);
if (MAP.city) deckI.small = archI.small = true;
// those on a span that is gone went with it
let look = 0;
const deckStep = dt => {
  if (!MAP.city || (look -= dt) > 0) return;
  look = 0.7;
  let n = 0;
  for (const [x, z] of deck) {
    const y = deckAt(x, z);
    if (y == null) continue;
    // on the railing
    O.position.set(x, y + 2, z);
    O.rotation.set(0, 0, 0);
    O.scale.set(1.5, 1.3, 1.5);
    O.updateMatrix();
    deckI.setMatrixAt(n++, O.matrix);
  }
  deckI.count = n;
  n = 0;
  for (const [x, y, z, s] of arch) {
    if (!archAt(s)) continue;
    O.position.set(x, y, z);
    O.scale.setScalar(2.6);
    O.updateMatrix();
    archI.setMatrixAt(n++, O.matrix);
  }
  archI.count = n;
  deckI.instanceMatrix.needsUpdate = archI.instanceMatrix.needsUpdate = true;
};

/* ---------- what it means in a fight ---------- */
// how much lamplight falls on somebody who stands there, from 0 to 1. The same sum as in the picture
const lampAt = (x, z, y) => {
  if (!some) return 0;
  let k = 0;
  for (const l of round(x, z, STREET.pool)) {
    if (!l.on || (y != null && Math.abs(y - l.y) > STREET.tall)) continue;
    k = Math.max(k, 1 - Math.hypot(l.hx - x, l.hz - z) / STREET.pool);
  }
  return clamp(k * STREET.sharp, 0, 1);
};
// how much further off somebody is seen for standing in it
const shown = m => 1 + STREET.seen * weather.night * (weather.night > 0.5 ? lampAt(m.p.x, m.p.z, m.p.y) : 0);
let told = false;
const streetStep = dt => {
  deckStep(dt);
  if (told || S.mode !== 'play' || weather.night < 0.5 || lampAt(game.pos.x, game.pos.z, game.me.p.y) < 0.6)
    return;
  told = true;
  note('Under a street lamp, they see you from further away');
};
// everything works again, but for what stands in ruins
const mendStreets = () => {
  if (!some) return;
  told = false;
  P.set(whole);
  for (const s of solids) {
    if (s.kind === 'r' && s.out) under(s, k => (P[k] = P[k + 1] = 0));
    else s.out = false;
  }
  powerT.needsUpdate = true;
  for (const l of lamps) {
    l.on = l.lit;
    l.down = l.taken = false;
    show(l);
  }
  seen = null;
  paintBulbs();
};
mendStreets();
U.uStreet.value = +!!some;

export {
  blackout,
  blastLamps,
  lampAt,
  lamps,
  lampsNear,
  mendStreets,
  pullLamp,
  showStreets,
  shown,
  snuff,
  streetStep,
  treadLamps,
};
