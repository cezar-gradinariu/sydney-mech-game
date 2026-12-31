// The Shearwater, the company's airship: it hangs over you as a job begins and then leaves, and comes to fetch you when
// you call a fight off. It is only there to be looked at: nothing can hit it, and it stops no shots.
import * as T from 'three';
import { V, clamp, lerp, sm } from './core.js';
import { AIRSHIP } from './balance.js';
import { game } from './state.js';
import { C, ink, scene } from './ink.js';
import { mesh } from './geometry.js';
import { terrain } from './geography.js';
import { MAP } from './maps.js';

let A = null,
  body = null,
  props = [],
  line = null;
const FL = (c, id, lo = 0.35, hi = 0.85, i = 0.3) => ink({ c: C(c), id, lo, hi, ink: i, flat: 1 });
// the whole of it, with its two propellers and the lines you are hoisted up by. Also for the picture of the slip
const build = () => {
  const cloth = ink({ c: C('#d8cfb8'), id: 0.21, lo: 0.2, hi: 0.8, ink: 0.3 }),
    patch = FL('#b9a884', 0.31),
    green = FL('#4c7657', 0.5),
    dark = FL('#2b2b2b', 0.95, 0.6, 0.95),
    wood = FL('#8a7358', 0.6),
    g = new T.Group(),
    props = [],
    line = new T.Group(),
    add = (geo, m, at, turn) => {
      const o = mesh(geo, m, at, 0, null, g);
      if (turn) o.rotation.set(...turn);
      return o;
    };
  // the bag, fuller in front
  const bag = new T.SphereGeometry(1, 28, 18),
    p = bag.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i),
      k = 1 - 0.28 * Math.max(0, z);
    p.setXYZ(i, p.getX(i) * 11.5 * k, p.getY(i) * 10.5 * k, z * 42);
  }
  bag.computeVertexNormals();
  add(bag, cloth, [0, 0, 0]);
  // hoops, and a green band round the middle
  for (const [z, w, m] of [
    [-24, 0.5, dark],
    [-9, 3.4, green],
    [6, 0.5, dark],
    [22, 0.5, dark],
  ]) {
    const k = Math.sqrt(1 - (z / 42) ** 2) * (1 - 0.28 * Math.max(0, z / 42)) * 1.012;
    add(new T.CylinderGeometry(1, 1, w, 28, 1, true).rotateX(Math.PI / 2).scale(11.5 * k, 10.5 * k, 1), m, [
      0,
      0,
      z,
    ]);
  }
  // patches
  for (const [a, z, s] of [
    [0.5, -17, 3.2],
    [2.5, 1, 2.6],
    [0.2, 13, 2.2],
    [2.9, -28, 2.4],
  ]) {
    const k = Math.sqrt(1 - (z / 42) ** 2) * (1 - 0.28 * Math.max(0, z / 42));
    add(
      new T.BoxGeometry(0.4, s, s * 1.3),
      patch,
      [Math.cos(a) * 11.4 * k, Math.sin(a) * 10.4 * k, z],
      [0, 0, a],
    );
  }
  // the tail
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    add(
      new T.BoxGeometry(0.5, 11, 10),
      i % 2 ? green : wood,
      [Math.cos(a) * 8.5, Math.sin(a) * 8.5, 35],
      [0, 0, a + Math.PI / 2],
    );
  }
  // the cabin, its windows and the cradle under it
  add(new T.BoxGeometry(5.5, 4, 22), wood, [0, -12.4, -6]);
  add(new T.BoxGeometry(5.8, 1.3, 19), dark, [0, -11.9, -6]);
  add(new T.BoxGeometry(4.4, 2.8, 3), wood, [0, -12.2, -18.2]);
  add(new T.BoxGeometry(9, 0.7, 13), dark, [0, -15, -4]);
  for (const s of [-1, 1]) {
    add(new T.BoxGeometry(0.4, 4, 0.4), dark, [s * 3, -9.6, -13]);
    add(new T.BoxGeometry(0.4, 4, 0.4), dark, [s * 3, -9.6, 3]);
    // an engine on an arm at each side
    add(new T.BoxGeometry(7, 0.5, 1), dark, [s * 7, -10.5, 6]);
    add(new T.CylinderGeometry(1.4, 1, 5, 10).rotateX(Math.PI / 2), green, [s * 11, -10.5, 6]);
    const prop = new T.Group();
    for (let i = 0; i < 2; i++)
      mesh(new T.BoxGeometry(0.5, 7.5, 0.2), dark, [0, 0, 0], 0, null, prop).rotation.z = (i * Math.PI) / 2;
    prop.position.set(s * 11, -10.5, 9);
    g.add(prop);
    props.push(prop);
  }
  for (const [x, z] of [
    [-3, -9],
    [3, -9],
    [-3, 1],
    [3, 1],
  ])
    mesh(new T.BoxGeometry(0.22, 1, 0.22).translate(0, -0.5, 0), dark, [x, 0, z], 0, null, line);
  line.position.y = -15;
  g.add(line);
  return { g, props, line };
};
// made the first time it is wanted
const make = () => {
  const a = build();
  ({ props, line } = a);
  return a.g;
};
const put = (x, y, z, yaw) => {
  body ??= make();
  if (!body.parent) scene.add(body);
  body.position.set(x, y, z);
  body.rotation.set(0, yaw, 0);
};
// over the start, a little in front of you, pointing the way you look
const dropOff = () => {
  const { p, yaw } = game.me,
    // through a hole in the roof there is only room right overhead
    off = MAP.under ? 0 : 70,
    x = p.x - Math.sin(yaw) * off,
    z = p.z - Math.cos(yaw) * off;
  A = { what: 'leave', t: 0, x, z, y: Math.max(terrain(x, z), p.y) + AIRSHIP.high, yaw, v: 0, down: 1 };
  put(x, A.y, z, yaw);
};
// to the flag, from the side you are on, so that you see it come
const fetch = ([x, z]) => {
  const { p } = game.me,
    y = Math.max(terrain(x, z), 0) + AIRSHIP.high;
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
  } else {
    const k = sm(0, 1, clamp(A.t / AIRSHIP.come, 0, 1));
    A.down = clamp((A.t - AIRSHIP.come) / 3, 0, 1);
    put(lerp(A.from.x, A.to.x, k), lerp(A.from.y, A.to.y, k) + sway, lerp(A.from.z, A.to.z, k), A.yaw);
  }
  // the lines, down to the ground or wound in
  line.visible = A.down > 0.02;
  line.scale.y = Math.max(
    0.01,
    A.down * (body.position.y - 15 - terrain(body.position.x, body.position.z) - 6),
  );
};
const clearAirship = () => {
  if (body?.parent) scene.remove(body);
  A = null;
};
const airship = () => A && { ...A, at: body.position };

export { airship, airshipStep, build, clearAirship, dropOff, fetch };
