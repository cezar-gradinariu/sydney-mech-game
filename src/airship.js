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
  const { long, wide, cabin } = AIRSHIP,
    deep = wide * 0.91,
    // how thick it is at z, of the thickest: fuller in front
    thick = z => Math.sqrt(Math.max(0, 1 - (z / long) ** 2)) * (1 - 0.28 * Math.max(0, z / long)),
    bag = new T.SphereGeometry(1, 32, 26),
    p = bag.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i),
      k = 1 - 0.28 * Math.max(0, z);
    p.setXYZ(i, p.getX(i) * wide * k, p.getY(i) * deep * k, z * long);
  }
  bag.computeVertexNormals();
  add(bag, cloth, [0, 0, 0]);
  // ridges from nose to tail, where the cloth lies over the frame
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) * Math.PI * 2) / 14,
      l = [];
    for (let n = 0; n <= 22; n++) {
      const z = -Math.cos((n / 22) * Math.PI) * long * 0.992,
        k = thick(z) * 1.004;
      l.push(V(Math.cos(a) * wide * k, Math.sin(a) * deep * k, z));
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(l), 44, 0.2, 4), dark, [0, 0, 0]);
  }
  // one green band round the middle, and a cap on the nose
  for (const [at, w] of [
    [-0.2, 5.5],
    [-0.955, 3],
  ]) {
    const z = at * long,
      [k0, k1] = [thick(z - w / 2) * 1.018, thick(z + w / 2) * 1.018];
    add(new T.CylinderGeometry(k1, k0, w, 32, 1, true).rotateX(Math.PI / 2).scale(wide, deep, 1), green, [
      0,
      0,
      z,
    ]);
  }
  // patches
  for (const [a, at, s] of [
    [0.5, -0.38, 4],
    [2.5, 0.02, 3.4],
    [0.2, 0.28, 3],
    [2.9, -0.64, 3.2],
    [0.35, 0.5, 2.6],
  ]) {
    const z = at * long,
      k = thick(z);
    add(
      new T.BoxGeometry(0.4, s, s * 1.3),
      patch,
      [Math.cos(a) * wide * 0.99 * k, Math.sin(a) * deep * 0.99 * k, z],
      [0, 0, a],
    );
  }
  // the tail
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    add(
      new T.BoxGeometry(0.6, 15, 18),
      i % 2 ? green : wood,
      [Math.cos(a) * wide * 0.72, Math.sin(a) * wide * 0.72, long * 0.83],
      [0, 0, a + Math.PI / 2],
    );
  }
  // the cabin, its windows, its nose and the cradle under it
  const y = -deep - 2.3,
    mid = -6;
  add(new T.BoxGeometry(7, 5.8, cabin), wood, [0, y, mid]);
  add(new T.BoxGeometry(7.3, 1.6, cabin - 4), dark, [0, y + 0.3, mid]);
  add(new T.BoxGeometry(5.4, 4.2, 4), wood, [0, y + 0.3, mid - cabin / 2 - 1.8]);
  add(new T.BoxGeometry(10, 0.7, cabin * 0.62), dark, [0, y - 3.5, mid + 2]);
  for (const s of [-1, 1]) {
    for (const o of [-0.36, 0, 0.36])
      add(new T.BoxGeometry(0.4, 4.4, 0.4), dark, [s * 3.4, y + 3, mid + o * cabin]);
    // two engines on arms at each side, one behind the other
    for (const z of [mid - cabin * 0.2, mid + cabin * 0.36]) {
      add(new T.BoxGeometry(8, 0.5, 1.2), dark, [s * 8, y + 2, z]);
      add(new T.CylinderGeometry(1.7, 1.1, 8, 10).rotateX(Math.PI / 2), green, [s * 12.6, y + 2, z]);
      const prop = new T.Group();
      for (let i = 0; i < 2; i++)
        mesh(new T.BoxGeometry(0.5, 8.4, 0.2), dark, [0, 0, 0], 0, null, prop).rotation.z = (i * Math.PI) / 2;
      prop.position.set(s * 12.6, y + 2, z + 4.6);
      g.add(prop);
      props.push(prop);
    }
  }
  for (const [x, z] of [
    [-3, -9],
    [3, -9],
    [-3, 1],
    [3, 1],
  ])
    mesh(new T.BoxGeometry(0.22, 1, 0.22).translate(0, -0.5, 0), dark, [x, 0, z], 0, null, line);
  line.position.y = y - 3.5;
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
    A.down * (body.position.y + line.position.y - terrain(body.position.x, body.position.z) - 6),
  );
};
const clearAirship = () => {
  if (body?.parent) scene.remove(body);
  A = null;
};
const airship = () => A && { ...A, at: body.position };

export { airship, airshipStep, build, clearAirship, dropOff, fetch, pass };
