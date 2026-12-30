// Birds, boats, cars, people and kangaroos. They go about their day until the first shot, then get away from it
// and don't come back until the next game.
import * as T from 'three';
import { R1, V, clamp, lerp, rnd, dice } from './core.js';
import { MAP } from './maps.js';
import { BL, H, onB, sd } from './geography.js';
import { LIFE, ROAD } from './balance.js';
import { roads } from './roads.js';
import { S, game } from './state.js';
import { C, ink, scene, waveH } from './ink.js';
import { boxG, weld } from './geometry.js';
import { boats, ferries } from './landmarks.js';
import { deckAt, near } from './collision.js';
import { emit, smoke } from './effects.js';
import { snd } from './sound.js';

const O = new T.Object3D();
O.rotation.order = 'YXZ';
// the first shot: when it was, and where
const noise = { at: null, x: 0, z: 0 };
const small = matchMedia('(pointer:coarse)').matches ? 0.5 : 1;
// several shapes that share one set of positions, such as a car's body and cabin
const crowd = (shapes, n) =>
  shapes.map(([g, m]) => {
    const I = new T.InstancedMesh(g, m, Math.max(1, n));
    I.frustumCulled = false;
    I.count = n;
    scene.add(I);
    return I;
  });
const show = (Is, i, x, y, z, ry, sx, sy, sz, rx = 0, rz = 0) => {
  O.position.set(x, y, z);
  O.rotation.set(rx, ry, rz);
  O.scale.set(sx, sy, sz);
  O.updateMatrix();
  for (const I of Is) I.setMatrixAt(i, O.matrix);
};
const done = Is => Is.forEach(I => (I.instanceMatrix.needsUpdate = true));
const open = (x, z, r = 7) =>
  sd(x, z) > 8 && !near(x, z).some(s => !s.deck && Math.hypot(s.x - x, s.z - z) < Math.hypot(s.w, s.d) + r);
// how long after the shot it is noticed here
const notice = (x, z) => Math.hypot(x - noise.x, z - noise.z) / 340 + 0.15 + dice() * 0.7;
const since = () => (noise.at == null ? -1 : game.time - noise.at);

/* ---------- birds ---------- */
const birds = [],
  flocks = [];
const wingG = new T.BufferGeometry();
wingG.setAttribute(
  'position',
  // two wings and a body, facing -z
  new T.Float32BufferAttribute(
    [
      0, 0, -0.5, -2.1, 1, 0.2, 0, 0, 0.55, 0, 0, -0.5, 0, 0, 0.55, 2.1, 1, 0.2, 0, 0.12, -1.1, -0.25, 0, 0.9,
      0.25, 0, 0.9,
    ],
    3,
  ),
);
wingG.computeVertexNormals();
for (let i = 0; i < LIFE.flocks; i++) {
  // some always near where you start, so you see them go
  const a = rnd() * 6.283,
    r = i < 4 ? 60 + i * 28 : 250 + rnd() * 650,
    x = MAP.start[0] + Math.cos(a) * r,
    z = MAP.start[1] + Math.sin(a) * r,
    f = { x, z, y: Math.max(H(x, z), 0) + 20 + rnd() * 14, a: rnd() * 6 };
  flocks.push(f);
  for (let k = 0; k < LIFE.flock; k++)
    birds.push({
      f,
      r: 7 + rnd() * 13,
      a: rnd() * 6.283,
      h: rnd() * 7,
      w: 0.35 + rnd() * 0.25,
      b: rnd() * 6,
    });
}
const birdI = crowd(
  [[wingG, ink({ c: C('#2b2b2b'), id: 0.8, lo: 0.7, hi: 1, ink: 0.3, two: 1, hot: 0.4 })]],
  birds.length,
);
const birdStep = () => {
  const t = since();
  for (const f of flocks)
    if (t >= 0 && f.off == null) f.off = notice(f.x, f.z);
    else if (t > f.off && !f.cried) {
      f.cried = true;
      snd.squawk(f);
    }
  birds.forEach((b, i) => {
    const f = b.f,
      u = t >= 0 && f.off != null ? t - f.off - b.h * 0.06 : -1;
    b.a0 = b.a + game.time * b.w;
    let x = f.x + Math.cos(b.a0) * b.r,
      z = f.z + Math.sin(b.a0) * b.r,
      y = f.y + b.h + Math.sin(game.time * 0.7 + b.b) * 1.5,
      ry = -b.a0 + Math.PI,
      flap = Math.sin(game.time * 7 + b.b) * 0.5 + 0.35,
      k = 1;
    if (u > 0) {
      b.from ??= [x, y, z, Math.atan2(x - noise.x, z - noise.z) + R1() * 0.5];
      const [px, py, pz, go] = b.from,
        d = u * u < 9 ? u * u * 3.4 : 10.2 * u * 2 - 30.6;
      x = px + Math.sin(go) * d;
      z = pz + Math.cos(go) * d;
      y = py + Math.min(u * 9, 30 + u * 3);
      ry = go + Math.PI;
      flap = Math.sin(game.time * 21 + b.b);
      k = clamp((LIFE.birdsGone - u) / 2, 0, 1);
    }
    show(birdI, i, x, y, z, ry, 0.95 * k, flap * 0.95 * k, 0.95 * k);
  });
  done(birdI);
};

/* ---------- cars ---------- */
const cars = [];
const bridge = [];
if (MAP.city) for (let s = -380; s <= BL + 360; s += 20) bridge.push(s);
for (let i = 0; i < LIFE.cars[MAP.id] * small && roads.length; i++) {
  const over = bridge.length && i % 4 === 0,
    lane = i % 8 ? 9 : -9,
    p = over ? bridge.map(s => onB(s, lane)) : roads[(rnd() * roads.length) | 0];
  cars.push({
    p,
    over,
    // they keep left
    side: over ? 0 : -ROAD.lane,
    u0: rnd() * (p.length - 1),
    w0: rnd() < 0.5 ? 1 : -1,
    v0: 8 + rnd() * 5,
  });
}
const box = (w, h, d, y, z = 0) => new T.BoxGeometry(w, h, d).translate(0, y, z);
const WHITE = C('#ffffff');
const carI = crowd(
  [
    [box(2, 0.9, 4.6, 0.95), ink({ c: C('#ffffff'), id: 0.6, lo: 0.4, hi: 0.85, ink: 0.3, hot: 0.35 })],
    [
      box(1.7, 0.75, 2.3, 1.75, 0.2),
      ink({ c: C('#2c2c2c'), id: 0.95, lo: 0.6, hi: 0.95, ink: 0.35, hot: 0.2 }),
    ],
    // its headlights, which come on at night
    [
      weld([
        [boxG, WHITE, [-0.66, 1, -2.32], [0, 0, 0], [0.5, 0.36, 0.12]],
        [boxG, WHITE, [0.66, 1, -2.32], [0, 0, 0], [0.5, 0.36, 0.12]],
      ]),
      ink({ c: C('#fff1c4'), id: 0.5, lo: 0.2, hi: 0.6, ink: 0.2, bulb: 1 }),
    ],
  ],
  cars.length,
);
{
  const paint = ['#b8372e', '#e9e9e6', '#2f5f96', '#3c4046', '#d9a02e', '#8fa6b2', '#3f7a5a'].map(C);
  cars.forEach((_, i) => carI[0].setColorAt(i, paint[i % paint.length]));
}
const along = (p, u) => {
  const n = p.length - 1,
    j = clamp(Math.floor(u), 0, n - 1),
    f = clamp(u, 0, n) - j;
  return [lerp(p[j][0], p[j + 1][0], f), lerp(p[j][1], p[j + 1][1], f)];
};
const carStep = dt => {
  const t = since();
  cars.forEach((c, i) => {
    const n = c.p.length - 1;
    if (t >= 0 && c.off == null) c.off = notice(...c.p[Math.round(c.u)]);
    const fled = t >= 0 && t > c.off;
    if (fled && !c.fled) {
      c.fled = true;
      // whichever end of the road is further from the noise
      const d = p => Math.hypot(p[0] - noise.x, p[1] - noise.z);
      c.way = d(c.p[n]) > d(c.p[0]) ? 1 : -1;
    }
    c.v = lerp(c.v, fled ? LIFE.carFlee : c.v0, 1 - Math.exp(-dt * 0.9));
    const seg = c.over ? 20 : ROAD.step;
    c.u += (c.way * c.v * dt) / seg;
    if (c.u < 0 || c.u > n) {
      c.u = clamp(c.u, 0, n);
      if (c.fled) c.k = Math.max(0, c.k - dt * 3);
      else c.way *= -1;
    }
    const j = Math.min(n - 1, Math.floor(c.u)),
      f = c.u - j,
      [ax, az] = c.p[j],
      [bx, bz] = c.p[j + 1],
      // it turns gently from one stretch into the next
      [px, pz] = along(c.p, c.u - 0.5),
      [qx, qz] = along(c.p, c.u + 0.5),
      ry = Math.atan2(-(qx - px) * c.way, -(qz - pz) * c.way),
      x = lerp(ax, bx, f) + Math.cos(ry) * c.side,
      z = lerp(az, bz, f) - Math.sin(ry) * c.side,
      deck = deckAt(x, z),
      y = c.over ? (deck ?? -300) : Math.max(deck ?? -300, H(x, z)),
      // lean with the road
      up =
        c.over || deck != null ? 0 : Math.atan2(H(x - Math.sin(ry) * 2.5, z - Math.cos(ry) * 2.5) - y, 2.5);
    c.x = x;
    c.z = z;
    // the bridge ahead is gone
    if (!c.over && deck == null && sd(x, z) <= 0) c.k = 0;
    show(carI, i, x, y - 0.1, z, ry, c.k, c.k, c.k, up);
    if (!MAP.city && deck == null && c.k > 0.5 && dice() < dt * c.v * 0.25)
      emit(smoke, x, y + 0.4, z, 1.5, 1, 0.5, 1.4, 1.4);
  });
  done(carI);
};

/* ---------- people on foot, and kangaroos ---------- */
const walkers = [];
const scatter = (n, centres, r, roo) => {
  for (let i = 0, tries = 0; i < n * small && tries < 4000; tries++) {
    const [cx, cz] = centres[(rnd() * centres.length) | 0],
      a = rnd() * 6.283,
      d = Math.sqrt(rnd()) * r,
      x = cx + Math.cos(a) * d,
      z = cz + Math.sin(a) * d;
    if (!open(x, z, 1)) continue;
    walkers.push({
      x0: x,
      z0: z,
      roo,
      a: rnd() * 6.283,
      b: rnd() * 6,
      s: roo ? 1.5 + rnd() * 0.5 : 1.1 + rnd() * 0.2,
    });
    i++;
  }
};
if (MAP.city)
  scatter(
    LIFE.people.sydney,
    [
      [0, 175],
      [60, 330],
      [-130, 440],
      [-490, 110],
      [150, 420],
      [-40, 520],
    ],
    70,
  );
else {
  scatter(LIFE.people[MAP.id], [MAP.huts], 75);
  scatter(
    LIFE.roos[MAP.id],
    [MAP.start, [MAP.start[0] + 120, MAP.start[1] - 80], [MAP.start[0] - 140, MAP.start[1] + 60]],
    110,
    true,
  );
}
const people = walkers.filter(w => !w.roo),
  roos = walkers.filter(w => w.roo);
const manI = crowd(
    [
      [
        new T.CylinderGeometry(0.22, 0.34, 1.45, 6).translate(0, 0.72, 0),
        ink({ c: C('#ffffff'), id: 0.7, lo: 0.6, hi: 0.95, ink: 0.3, hot: 0.7 }),
      ],
      [
        new T.IcosahedronGeometry(0.24, 1).translate(0, 1.7, 0),
        ink({ c: C('#3a3a3a'), id: 0.9, lo: 0.6, hi: 0.95, ink: 0.2, hot: 0.8 }),
      ],
    ],
    people.length,
  ),
  // up north they are cassowaries: black, with a blue neck and a horn on the head
  cass = ['jungle', 'gondwana'].includes(MAP.id),
  mCass = c => ink({ c: C(c), id: 0.75, lo: 0.55, hi: 0.95, ink: 0.3, hot: 0.75 }),
  mRoo = ink({ c: C('#94714b'), id: 0.7, lo: 0.55, hi: 0.95, ink: 0.3, hot: 0.75 }),
  rooI = crowd(
    cass
      ? [
          [
            new T.IcosahedronGeometry(0.46, 1).scale(0.85, 0.9, 1.35).translate(0, 1.15, 0.1),
            mCass('#26242a'),
          ],
          [
            new T.CylinderGeometry(0.09, 0.16, 0.95, 5).rotateX(-0.2).translate(0, 1.75, -0.5),
            mCass('#3a6fae'),
          ],
          [new T.ConeGeometry(0.12, 0.42, 5).rotateX(-1.57).translate(0, 2.2, -0.82), mCass('#3b3a34')],
          [new T.ConeGeometry(0.1, 0.34, 4).translate(0, 2.42, -0.58), mCass('#b08a4e')],
          [new T.CylinderGeometry(0.05, 0.07, 0.95, 4).translate(-0.17, 0.45, 0.1), mCass('#7d7668')],
          [new T.CylinderGeometry(0.05, 0.07, 0.95, 4).translate(0.17, 0.45, 0.1), mCass('#7d7668')],
        ]
      : [
          [
            new T.IcosahedronGeometry(0.42, 1).scale(0.8, 1.5, 0.9).rotateX(-0.45).translate(0, 0.85, 0),
            mRoo,
          ],
          [new T.CylinderGeometry(0.12, 0.2, 0.75, 5).rotateX(-0.35).translate(0, 1.5, -0.42), mRoo],
          [new T.IcosahedronGeometry(0.2, 1).scale(0.8, 0.9, 1.5).translate(0, 1.92, -0.62), mRoo],
          [new T.CylinderGeometry(0.05, 0.16, 1.4, 5).rotateX(1.78).translate(0, 0.42, 0.85), mRoo],
          [new T.ConeGeometry(0.08, 0.34, 4).translate(-0.1, 2.2, -0.52), mRoo],
          [new T.ConeGeometry(0.08, 0.34, 4).translate(0.1, 2.2, -0.52), mRoo],
          [boxG.clone().scale(0.42, 0.12, 0.75).translate(0, 0.08, -0.05), mRoo],
        ],
    roos.length,
  );
const CLOTHES = ['#c8463c', '#2f5f96', '#f0ede6', '#3c4046', '#d9a02e', '#4c8a62', '#8a6fae'].map(C);
people.forEach((_, i) => manI[0].setColorAt(i, CLOTHES[i % CLOTHES.length]));
const walkStep = dt => {
  const t = since();
  for (const [list, Is] of [
    [people, manI],
    [roos, rooI],
  ]) {
    list.forEach((w, i) => {
      if (w.k <= 0) return;
      if (t >= 0 && w.off == null) w.off = notice(w.x, w.z);
      const run = t >= 0 && t > w.off,
        far = Math.hypot(w.x - noise.x, w.z - noise.z);
      if (run && !w.run) {
        w.run = true;
        w.go = Math.atan2(w.x - noise.x, w.z - noise.z) + R1() * 0.5;
      }
      const v = run
        ? LIFE.run[w.roo ? 1 : 0]
        : w.roo
          ? 0
          : 1.1 * Math.max(0, Math.sin(game.time * 0.3 + w.b));
      if (!run) w.go = w.a + game.time * 0.12;
      // never into the water or a wall
      for (let q = 0; q < 6 && v; q++) {
        const x = w.x + Math.sin(w.go) * v * 0.6,
          z = w.z + Math.cos(w.go) * v * 0.6;
        if (sd(x, z) > 4 && (run || Math.hypot(x - w.x0, z - w.z0) < 14)) break;
        w.go += 1.1;
      }
      w.x += Math.sin(w.go) * v * dt;
      w.z += Math.cos(w.go) * v * dt;
      // indoors, or lost in the distance
      if (run && t - w.off > LIFE.hide && far > 60) w.k = Math.max(0, w.k - dt * 1.5);
      const hop = run ? Math.abs(Math.sin(game.time * (w.roo ? 6 : 9) + w.b)) * (w.roo ? 1.5 : 0.18) : 0,
        s = w.s * w.k;
      show(Is, i, w.x, H(w.x, w.z) + hop, w.z, w.go + Math.PI, s, s, s, run ? (w.roo ? -0.2 : -0.22) : 0);
    });
    done(Is);
  }
};

/* ---------- boats ---------- */
const sailStep = dt => {
  const t = since();
  for (const f of ferries) {
    // on a mission of its own: see convoy.js
    if (f.held) continue;
    f.u ??= f.o;
    f.v ??= 9;
    if (t >= 0 && f.off == null) {
      f.c.getPointAt(f.u % 1, O.position);
      f.off = notice(O.position.x, O.position.z);
      // make for the point on its route that is furthest from the noise, the shorter way round
      let best = 0;
      for (let k = 0; k < 60; k++) {
        f.c.getPointAt(k / 60, O.position);
        const d = Math.hypot(O.position.x - noise.x, O.position.z - noise.z);
        if (d > best) {
          best = d;
          f.to = k / 60;
        }
      }
      const a = (((f.to - f.u) % 1) + 1) % 1;
      f.way = a < 0.5 ? 1 : -1;
      f.left = Math.min(a, 1 - a) * f.L;
    }
    const flee = t >= 0 && t > f.off;
    // it slows as it gets there, then waits
    f.v = lerp(f.v, flee ? Math.min(LIFE.ferryFlee, Math.max(0, f.left * 0.2)) : 9, 1 - Math.exp(-dt * 0.6));
    const way = flee ? f.way : 1;
    f.u = (((f.u + (way * f.v * dt) / f.L) % 1) + 1) % 1;
    if (flee) f.left -= f.v * dt;
    f.c.getPointAt(f.u, O.position);
    const { x, z } = O.position;
    f.g.position.set(x, waveH(x, z, game.time) * 0.3, z);
    f.c.getTangentAt(f.u, O.position);
    const want = Math.atan2(-O.position.x * way, -O.position.z * way);
    f.ry =
      f.ry == null
        ? want
        : f.ry + Math.atan2(Math.sin(want - f.ry), Math.cos(want - f.ry)) * (1 - Math.exp(-dt * 1.4));
    f.g.rotation.y = f.ry;
  }
  for (const b of boats) {
    const a = b.a + game.time * 0.02;
    let x = b.x + Math.cos(a) * 45,
      z = b.z + Math.sin(a) * 45,
      ry = -a + Math.PI;
    if (t >= 0) {
      b.off ??= notice(x, z);
      if (t > b.off) {
        b.at ??= [x, z, Math.atan2(x - noise.x, z - noise.z)];
        // away from the noise, following the shore where there is one
        for (const turn of [0, 0.7, -0.7, 1.4, -1.4]) {
          const g = b.at[2] + turn,
            nx = b.at[0] + Math.sin(g) * LIFE.sailFlee * dt,
            nz = b.at[1] + Math.cos(g) * LIFE.sailFlee * dt;
          if (sd(b.at[0] + Math.sin(g) * 30, b.at[1] + Math.cos(g) * 30) > -20 || Math.hypot(nx, nz) > 2600)
            continue;
          b.at[0] = nx;
          b.at[1] = nz;
          b.head = g;
          break;
        }
        [x, z] = b.at;
        ry = (b.head ?? b.at[2]) + Math.PI;
      }
    }
    b.g.position.set(x, waveH(x, z, game.time) * 0.6, z);
    b.g.rotation.set(0, ry, 0.16 + Math.sin(game.time + b.a) * 0.05);
  }
};

const startle = p => {
  if (noise.at != null || S.mode !== 'play') return;
  Object.assign(noise, { at: game.time, x: p.x, z: p.z });
};
const calm = () => {
  noise.at = null;
  for (const f of flocks) f.off = f.cried = null;
  for (const b of birds) b.from = null;
  for (const c of cars) Object.assign(c, { u: c.u0, way: c.w0, v: c.v0, k: 1, off: null, fled: false });
  for (const w of walkers) Object.assign(w, { x: w.x0, z: w.z0, k: 1, off: null, run: false, go: w.a });
  for (const f of ferries) Object.assign(f, { off: null, u: f.o, v: 9, ry: null });
  for (const b of boats) b.off = b.at = b.head = null;
};
calm();
const lifeStep = dt => {
  birdStep();
  carStep(dt);
  walkStep(dt);
  sailStep(dt);
};

export { birds, calm, cars, flocks, lifeStep, noise, startle, walkers };
