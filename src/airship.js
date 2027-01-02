// The Shearwater, the company's airship: it hangs over you as a job begins and then leaves, and comes to fetch you when
// you call a fight off. It is only there to be looked at: nothing can hit it, and it stops no shots. The model is
// tools/models/ships/shearwater.glb, and tools/ship.mjs makes the data.
import * as T from 'three';
import { V, clamp, lerp, sm } from './core.js';
import { AIRSHIP } from './balance.js';
import { game } from './state.js';
import { C, ink, scene } from './ink.js';
import { mesh } from './geometry.js';
import { terrain } from './geography.js';
import { MAP } from './maps.js';
import { outfit } from './home.js';
import DATA from './models/ships/shearwater.js';

let A = null,
  body = null,
  props = [],
  line = null,
  // what the one over the fight was made with
  made = '';
/* ---------- the model ---------- */
const FL = (c, id, lo = 0.35, hi = 0.85, more = {}) =>
  ink({ c: C(c), id, lo, hi, ink: 0.3, flat: 1, local: 1, ...more });
// an ink for each paint in the model. bag: the same cloth where it is round and not folded
let paints = null;
const inks = () =>
  (paints ??= {
    bag: ink({ c: C('#d8cfb8'), id: 0.21, lo: 0.2, hi: 0.8, ink: 0.3, local: 1 }),
    cloth: FL('#d8cfb8', 0.24, 0.2, 0.8),
    clothdark: FL('#b9a884', 0.31),
    // whatever was at hand went on the holes: canvas, sacking and somebody's overalls
    patch0: FL('#c07a35', 0.29, 0.05, 0.6),
    patch1: FL('#6d5138', 0.33, 0.05, 0.6),
    patch2: FL('#5f86a0', 0.27, 0.05, 0.6),
    green: FL('#4c7657', 0.5),
    wood: FL('#8a7358', 0.6),
    wooddark: FL('#5f4e3c', 0.68),
    steel: FL('#7d8580', 0.77),
    brass: FL('#a88a4a', 0.84),
    glass: FL('#9fb8a6', 0.42, 0.1, 0.5),
    lamp: FL('#f2d58a', 0.36, 0.3, 0.7, { bulb: 1 }),
    dark: FL('#2b2b2b', 0.95, 0.6, 0.95),
  });
let spots, tris;
// some parts as one shape for each paint. about: what they turn round, if they turn
const shapes = (names, about) => {
  if (!spots) {
    const bytes = Uint8Array.from(atob(DATA.data), c => c.charCodeAt(0));
    spots = new Int16Array(bytes.buffer, 0, DATA.spots);
    tris = new Uint16Array(bytes.buffer, DATA.spots * 2);
  }
  const k = AIRSHIP.size,
    l = {};
  for (const name of names) {
    const { at, first, runs } = DATA.parts[name],
      off = at.map((v, a) => v - (about?.[a] ?? 0));
    for (const [paint, from, n] of runs) {
      // the bag is round: its corners are shared, so its light goes smoothly from one panel to the next
      const round = name === 'bag' && paint === 'cloth',
        sewn = name.startsWith('patch_') && paint === 'clothdark',
        p = (l[round ? 'bag' : sewn ? `patch${name.slice(6) % 3}` : paint] ??= []);
      if (round) l.corners = Array.from(tris.subarray(from, from + n));
      const many = round ? Math.max(...l.corners) + 1 : n;
      for (let i = 0; i < many; i++) {
        const q = (first + (round ? i : tris[from + i])) * 3;
        for (let a = 0; a < 3; a++) p.push((spots[q + a] / 100 + off[a]) * k);
      }
    }
  }
  const { corners, ...rest } = l;
  return Object.entries(rest).map(([paint, p]) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
    if (paint === 'bag') g.setIndex(corners);
    g.computeVertexNormals();
    return [paint, g];
  });
};
const LATER = /^(up_|prop_|line_|patch_)/,
  // one rudder is a leftover from another ship. The last mending puts the right one on, which is its neighbour's mirrored
  ODD = 'rudder_4',
  RIGHT = 'rudder_3';
// the whole of it, with its propellers and the lines you are hoisted up by. Also for the island at Headquarters.
// ups: what has been built on it. mended: how many times the bag was seen to
const build = ({ ups, mended } = outfit()) => {
  const M = inks(),
    k = AIRSHIP.size,
    g = new T.Group(),
    props = [],
    line = new T.Group(),
    gone = AIRSHIP.mend.slice(0, mended).flat(),
    whole = mended >= AIRSHIP.mend.length,
    put = (names, to, about) => {
      for (const [paint, geo] of shapes(names, about)) mesh(geo, M[paint], [0, 0, 0], 0, null, to);
    };
  put(
    Object.keys(DATA.parts).filter(n =>
      n.startsWith('patch_')
        ? !gone.includes(+n.slice(6))
        : n.startsWith('up_')
          ? ups.includes(n.slice(3))
          : !LATER.test(n) && !(whole && n === ODD),
    ),
    g,
  );
  if (whole)
    for (const [paint, geo] of shapes([RIGHT])) {
      // a mirror turns every triangle inside out, so two of its corners change places
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map(j => [-p.getX(i + j), p.getY(i + j), p.getZ(i + j)]);
        [a, c, b].forEach((q, j) => p.setXYZ(i + j, ...q));
      }
      geo.computeVertexNormals();
      mesh(geo, M[paint], [0, 0, 0], 0, null, g);
    }
  for (const n of ['prop_L', 'prop_R', ...(ups.includes('engine') ? ['prop_L2', 'prop_R2'] : [])]) {
    const { at } = DATA.parts[n],
      prop = new T.Group();
    prop.position.set(...at.map(v => v * k));
    put([n], prop, at);
    g.add(prop);
    props.push(prop);
  }
  // the lines are a metre long in the model, and pulled out to what is needed
  const top = DATA.parts.line_1.at[1];
  put(['line_1', 'line_2', 'line_3', 'line_4'], line, [0, top, 0]);
  line.position.y = top * k;
  g.add(line);
  return { g, props, line };
};
const put = (x, y, z, yaw) => {
  // made the first time it is wanted, and again when something was built on it
  if (!body?.parent) {
    const now = JSON.stringify(outfit());
    if (now !== made) {
      body?.traverse(o => o.isMesh && o.geometry.dispose());
      ({ g: body, props, line } = build());
      made = now;
    }
    scene.add(body);
  }
  body.position.set(x, y, z);
  body.rotation.set(0, yaw, 0);
};
// over a cave it stays above the roof, as no hole is large enough for it, and only the lines come down
const high = () => AIRSHIP.high + (MAP.under ? AIRSHIP.over : 0);
// over the start, a little in front of you, pointing the way you look
const dropOff = () => {
  const { p, yaw } = game.me,
    // through a hole in the roof there is only room right overhead
    off = MAP.under ? 0 : 70,
    x = p.x - Math.sin(yaw) * off,
    z = p.z - Math.cos(yaw) * off;
  A = { what: 'leave', t: 0, x, z, y: Math.max(terrain(x, z), p.y) + high(), yaw, v: 0, down: 1 };
  put(x, A.y, z, yaw);
};
// over a place from behind you and on, without stopping. Says how many seconds until it is overhead
const pass = (x, z) => {
  const { yaw } = game.me,
    { off, v } = AIRSHIP.pass;
  A = {
    what: 'pass',
    t: 0,
    x: x + Math.sin(yaw) * off,
    z: z + Math.cos(yaw) * off,
    y: Math.max(terrain(x, z), 0) + high(),
    yaw,
    down: 0,
  };
  put(A.x, A.y, A.z, yaw);
  return off / v;
};
// to the flag, from the side you are on, so that you see it come
const fetch = ([x, z]) => {
  const { p } = game.me,
    y = Math.max(terrain(x, z), 0) + high();
  let a = Math.atan2(x - p.x, z - p.z) + 0.7;
  if (MAP.under) a = 0;
  A = {
    what: 'come',
    t: 0,
    from: MAP.under
      ? V(x, y + 240, z)
      : V(x + Math.sin(a) * AIRSHIP.from, y + 70, z + Math.cos(a) * AIRSHIP.from),
    to: V(x, y, z),
    yaw: a,
    down: 0,
  };
  put(A.from.x, A.from.y, A.from.z, a);
};
const airshipStep = dt => {
  if (!A) return;
  A.t += dt;
  const sway = Math.sin(A.t * 0.7) * AIRSHIP.sway;
  for (const q of props) q.rotation.z += dt * 17;
  if (A.what === 'leave') {
    const out = A.t - AIRSHIP.stay;
    A.down = clamp(1 - A.t / (AIRSHIP.stay * 0.8), 0, 1);
    if (out > 0) {
      A.v = Math.min(AIRSHIP.v, A.v + dt * 3.2);
      if (MAP.under) A.y += A.v * dt * 0.6;
      else {
        A.x -= Math.sin(A.yaw) * A.v * dt;
        A.z -= Math.cos(A.yaw) * A.v * dt;
      }
      A.y += AIRSHIP.rise * dt * clamp(out / 5, 0, 1) * 2;
      if (out > AIRSHIP.away) return clearAirship();
    }
    put(A.x, A.y + sway, A.z, A.yaw);
  } else if (A.what === 'pass') {
    const { off, v } = AIRSHIP.pass;
    A.x -= Math.sin(A.yaw) * v * dt;
    A.z -= Math.cos(A.yaw) * v * dt;
    if (A.t * v > off) A.y += AIRSHIP.rise * 2 * dt;
    if (A.t * v > off * 3) return clearAirship();
    put(A.x, A.y + sway, A.z, A.yaw);
  } else {
    const k = sm(0, 1, clamp(A.t / AIRSHIP.come, 0, 1));
    A.down = clamp((A.t - AIRSHIP.come) / 3, 0, 1);
    put(lerp(A.from.x, A.to.x, k), lerp(A.from.y, A.to.y, k) + sway, lerp(A.from.z, A.to.z, k), A.yaw);
  }
  // the lines, down to the ground or wound in
  line.visible = A.down > 0.02;
  line.scale.y = Math.max(
    0.01,
    (A.down * (body.position.y + line.position.y - terrain(body.position.x, body.position.z) - 6)) /
      AIRSHIP.size,
  );
};
const clearAirship = () => {
  if (body?.parent) scene.remove(body);
  A = null;
};
const airship = () => A && { ...A, at: body.position };

export { airship, airshipStep, build, clearAirship, dropOff, fetch, pass };
