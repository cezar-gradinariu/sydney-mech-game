// The far north in the wet season: a laboratory that the jungle is taking back, what drifts out of it, two crocodiles
// in the river, bats, a waterfall and sudden rain. The numbers are WET in balance.js. The rivers and hills are in maps.js.
// Gondwana has the same tanks, spores, bats and rain, with numbers of its own in GROVE.
import * as T from 'three';
import { R1, V, clamp, dice, lerp, rnd, wrap } from './core.js';
import { GROVE, WET } from './balance.js';
import { MAP } from './maps.js';
import { H, sd, terrain } from './geography.js';
import { C, TINT, ink, scene } from './ink.js';
import { boxG, mesh, solid, solids } from './geometry.js';
import { enter, leave } from './collision.js';
import { boom, emit, fling, smoke, splash } from './effects.js';
import { hurt } from './damage.js';
import { S, game, mechs, note } from './state.js';
import { WANT, weather as sky } from './weather.js';
import { say } from './radio.js';
import { snd } from './sound.js';
import { box, boxes3, crates, lamps, lattice, panes, pipes, plot, raise, steel, wall } from './yards.js';

const on = MAP.id === 'jungle',
  grove = MAP.id === 'gondwana',
  // the numbers both jungles have
  OWN = grove ? GROVE : WET,
  { sin, cos, hypot, atan2 } = Math;
if (on) {
  plot(...WET.lab, 210, 170);
  for (const [x, z] of WET.traps) plot(x, z, 30, 30);
}
const WHITEWASH = C('#e6e4da'),
  MOSS = C('#7d9468'),
  RUSTY = C('#a5653c'),
  DARK = C('#34373a'),
  GLASS = C('#5a7884'),
  VINE = C('#4f7a3a'),
  LIT = C('#ffcf7a'),
  // what is in the tanks
  GLOW = ['#4fa8f0', '#8a6ae0', '#5f86ee'].map(C);
const any = l => l[(rnd() * l.length) | 0];

/* ---------- the laboratory ---------- */
const tanks = [],
  clouds = [];
const buildTank = ([x, z], i) => {
  const y = H(x, z),
    c = GLOW[i % 3],
    g = new T.Group(),
    glow = ink({ c, id: 0.3, lo: 0.75, hi: 1, ink: 0.12, glow: 1, hot: 0.5 }),
    rib = ink({ mode: 7, local: 1, c: DARK, id: 0.7, lo: 0.4, hi: 0.9, ink: 0.4 });
  g.position.set(x, y, z);
  scene.add(g);
  const full = new T.Group();
  g.add(full);
  mesh(new T.CylinderGeometry(5.6, 5.6, 17, 22), glow, [0, 11, 0], 0, null, full);
  // something in there, with too many legs
  const dim = ink({ c: C('#26324e'), id: 0.8, lo: 0.8, hi: 1, ink: 0.1, glow: 1 }),
    thing = new T.Group();
  thing.position.y = 11;
  full.add(thing);
  mesh(new T.SphereGeometry(1.7, 10, 8).scale(1, 1.5, 1), dim, [0, 1, 5], 0, null, thing);
  for (let k = 0; k < 5; k++) {
    const l = mesh(new T.CylinderGeometry(0.15, 0.45, 5, 5), dim, [(k - 2) * 0.9, -2.6, 5.2], 0, null, thing);
    l.rotation.z = (k - 2) * 0.22;
  }
  mesh(new T.CylinderGeometry(6.8, 7.4, 3, 22), rib, [0, 1, 0], 0, null, g);
  const lid = mesh(new T.CylinderGeometry(6.4, 6.4, 2, 22), rib, [0, 20, 0], 0, null, full);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.283;
    mesh(boxG, rib, [cos(a) * 5.9, 11, sin(a) * 5.9], -a, [0.6, 17, 0.9], full);
  }
  // the stump, once it is broken
  const shards = new T.Group();
  g.add(shards);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * 6.283;
    mesh(
      new T.ConeGeometry(1.2, 3 + (k % 3) * 1.6, 4),
      glow,
      [cos(a) * 5.2, 3.6, sin(a) * 5.2],
      a,
      null,
      shards,
    );
  }
  shards.visible = false;
  solid(x, z, 11, 11, 0, y - 3, y + 21);
  const t = { x, y, z, c, full, thing, shards, lid, s: solids.at(-1), hp: OWN.tank.hp, i };
  t.s.hit = (d, by) => {
    if (t.hp <= 0 || (t.hp -= d) > 0) return;
    full.visible = false;
    shards.visible = true;
    t.s.y1 = y + 4;
    const p = V(x, y + 9, z);
    boom(p, 1.6);
    fling(p, 34, 17, 0.8, GLOW, 0.8);
    snd.boom(p, 1);
    puff(x, z, OWN.spores.burst, OWN.spores.r * 1.35);
    const left = whole();
    note(left ? `A tank is broken. ${left} left` : 'The last tank is broken. The spores will stop');
    if (!left && on && by === game.me)
      say('ctl', "That's the last of the tanks. Whatever it was, lad, it's in the river now.", 2, 'tanks', 1);
  };
  tanks.push(t);
};
const whole = () => tanks.filter(t => t.hp > 0).length;
const vines = [];
// thick ropes that hang from an edge and lie over the roof
const vine = (a, b, n = 5, thick = 0.5) => {
  let p = a.clone();
  for (let i = 1; i <= n; i++) {
    const q = a.clone().lerp(b, i / n);
    q.x += (rnd() - 0.5) * 3;
    q.z += (rnd() - 0.5) * 3;
    vines.push([p, q, thick + rnd() * thick]);
    p = q;
  }
};
const buildLab = () => {
  const [x, z] = WET.lab,
    y = H(x, z);
  // the long white house, with one end fallen in, and a wing
  wall(x - 40, y, z - 34, 74, 15, 26, WHITEWASH);
  box(x - 40, y + 15, z - 34, 77, 1.2, 29, MOSS);
  wall(x + 16, y, z - 38, 30, 9, 22, WHITEWASH);
  box(x + 18, y + 6, z - 38, 34, 1, 24, MOSS, 0, 0, -0.3);
  wall(x - 66, y, z + 4, 24, 11, 44, WHITEWASH);
  box(x - 66, y + 11, z + 4, 27, 1.2, 47, MOSS);
  for (let i = 0; i < 9; i++) {
    const lit = i % 4 === 1;
    (lit ? lamps : panes).push([x - 72 + i * 8, y + 8, z - 20.8, 5, 4, 0.5, 0, lit ? LIT : GLASS]);
  }
  // the tower, where the last light is on
  wall(x - 84, y, z - 40, 15, 40, 15, WHITEWASH);
  box(x - 84, y + 40, z - 40, 19, 1.4, 19, MOSS);
  lamps.push([x - 84, y + 34, z - 32.3, 9, 4, 0.5, 0, LIT]);
  steel.push([V(x - 84, y + 41, z - 40), V(x - 84, y + 60, z - 40), 0.6]);
  // two glasshouses, broken, with trees coming out of the top
  for (const [u, v] of [
    [58, 30],
    [58, 62],
  ]) {
    const w = H(x + u, z + v);
    for (let i = 0; i <= 6; i++)
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI,
          b = ((k + 1) / 6) * Math.PI,
          X = x + u - 21 + i * 7;
        if (rnd() < 0.14) continue;
        steel.push([
          V(X, w + sin(a) * 12, z + v + cos(a) * 12),
          V(X, w + sin(b) * 12, z + v + cos(b) * 12),
          0.4,
        ]);
      }
    for (const a of [0.5, 1.57, 2.6])
      steel.push([
        V(x + u - 21, w + sin(a) * 12, z + v + cos(a) * 12),
        V(x + u + 21, w + sin(a) * 12, z + v + cos(a) * 12),
        0.35,
      ]);
    solid(x + u, z + v, 42, 22, 0, w - 3, w + 9);
  }
  // the fence, down in places, and a landing pad
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * 6.283,
      p = V(x + cos(a) * 112, 0, z + sin(a) * 88);
    p.y = H(p.x, p.z);
    if (rnd() < 0.3) continue;
    steel.push([p.clone(), p.clone().add(V(rnd() * 2 - 1, 9, rnd() * 2 - 1)), 0.5]);
  }
  box(x + 62, y + 0.2, z - 40, 34, 0.8, 34, WHITEWASH);
  // a dish that listens to nothing
  lattice(steel, V(x + 92, y, z + 2), V(x + 92, y + 22, z + 2), 3);
  crates(x - 20, z + 50, 0.3, 2);
  crates(x + 24, z - 12, 1.1, 2);
  pipes.push([V(x - 22, y + 2, z + 2), V(x + 30, y + 2, z + 2), 1.2, RUSTY]);
  WET.tanks.forEach(([u, v], i) => {
    pipes.push([V(x + u, y + 2, z + v), V(x + u, y + 2, z + 2), 0.9, RUSTY]);
    buildTank([x + u, z + v], i);
  });
  for (let i = 0; i < 26; i++) {
    const u = x - 76 + rnd() * 72;
    vine(V(u, y + 17, z - 40 + rnd() * 10), V(u + rnd() * 8 - 4, y + rnd() * 5, z - 19), 4);
  }
  for (let i = 0; i < 12; i++) {
    const a = rnd() * 6.283;
    vine(
      V(x - 84 + cos(a) * 8, y + 42, z - 40 + sin(a) * 8),
      V(x - 84 + cos(a) * 10, y + 4 + rnd() * 14, z - 40 + sin(a) * 10),
      7,
    );
  }
};
// where a hunter would set a camera, or a biologist a trap
const buildTraps = () => {
  for (const [x, z] of WET.traps) {
    const y = H(x, z);
    for (let i = 0; i < 5; i++)
      steel.push([V(x - 4 + i * 2, y, z - 3), V(x - 4 + i * 2, y + 6, z - 3), 0.25]);
    box(x, y + 6, z, 10, 0.5, 7, RUSTY);
    box(x + 7, y, z + 2, 3, 3.4, 3, WHITEWASH);
    lamps.push([x + 7, y + 3.7, z + 2, 0.8, 0.8, 0.8, 0, LIT]);
  }
};

/* ---------- what drifts out of it ---------- */
const puff = (x, z, t, r) => clouds.push({ x, z, r, t, a: dice() * 6.283 });
let next = 6;
const sporeStep = dt => {
  const Q = OWN.spores;
  if (S.mode !== 'play') return void ((clouds.length = 0), (next = 6));
  const live = tanks.filter(t => t.hp > 0);
  if ((next -= dt) <= 0) {
    next = lerp(...Q.every, dice());
    if (live.length && clouds.length < Q.most) {
      const t = live[(dice() * live.length) | 0];
      puff(t.x, t.z, Q.last, Q.r);
    }
  }
  for (let i = clouds.length - 1; i >= 0; i--) {
    const c = clouds[i];
    if ((c.t -= dt) <= 0) {
      clouds.splice(i, 1);
      continue;
    }
    // with the wind, more or less
    c.a += R1() * dt;
    c.x += (cos(0.6) + cos(c.a) * 0.7) * Q.v * dt;
    c.z += (sin(0.6) + sin(c.a) * 0.7) * Q.v * dt;
    if (hypot(c.x - game.pos.x, c.z - game.pos.z) < 700)
      for (let k = 0; k < 2; k++) {
        if (dice() > dt * 14) continue;
        const a = dice() * 6.283,
          r = Math.sqrt(dice()) * c.r,
          q = emit(
            smoke,
            c.x + cos(a) * r,
            Math.max(0, terrain(c.x, c.z)) + 2 + dice() * 12,
            c.z + sin(a) * r,
            1.4,
            0.5,
            2.6,
            3,
            1.4,
          );
        q.c = GLOW[(dice() * 3) | 0];
        q.lit = 1;
      }
    for (const m of mechs) {
      if (!m.alive || hypot(m.p.x - c.x, m.p.z - c.z) > c.r) continue;
      m.heat = Math.min(120, m.heat + Q.heat * dt);
      if (m !== game.me || m.spored > game.time) continue;
      m.spored = game.time + 8;
      note('Spores in your vents. Get out of the cloud');
    }
  }
};

/* ---------- crocodiles ---------- */
const hideM = ink({ c: C('#5d6146'), id: 0.75, lo: 0.4, hi: 0.9, ink: 0.42, hot: 0.35 }),
  paleM = ink({ c: C('#b9ab84'), id: 0.4, lo: 0.3, hi: 0.85, ink: 0.3, hot: 0.4 }),
  toothM = ink({ c: C('#efe9d8'), id: 0.2, lo: 0.1, hi: 0.6, ink: 0.3 }),
  eyeM = ink({ c: C('#ffc24a'), id: 0.2, lo: 0.95, hi: 1, ink: 0.1, glow: 1, hot: 0.8 });
// one unit is a metre on an animal twenty metres long. It swims towards -z
const buildCroc = (at, k) => {
  const g = new T.Group(),
    put = (geo, m, x, y, z, par = g) => mesh(geo, m, [x, y, z], 0, null, par),
    tail = [];
  g.scale.setScalar(k);
  scene.add(g);
  put(new T.SphereGeometry(1, 14, 8).scale(1.9, 1.05, 4.6), hideM, 0, 0, 0);
  put(new T.SphereGeometry(1, 12, 6).scale(1.6, 0.7, 4.2), paleM, 0, -0.5, 0);
  for (let i = 0; i < 7; i++)
    for (const s of [-1, 1])
      put(new T.ConeGeometry(0.22, 0.6, 4), hideM, s * 0.55, 1 - (i - 3) ** 2 * 0.03, -3 + i);
  // legs, folded back
  for (const [s, z] of [
    [-1, -2.4],
    [1, -2.4],
    [-1, 2.4],
    [1, 2.4],
  ])
    put(boxG.clone().scale(1.9, 0.5, 0.7), hideM, s * 2.1, -0.5, z).rotation.y = s * 0.6;
  // the head: a long flat snout, and a jaw under it that opens
  const head = new T.Group();
  head.position.set(0, 0.1, -4.2);
  g.add(head);
  put(new T.SphereGeometry(1, 10, 7).scale(1.35, 0.75, 1.5), hideM, 0, 0.1, -0.6, head);
  const top = new T.Group();
  head.add(top);
  put(
    new T.CylinderGeometry(0.62, 1.15, 4, 8).rotateX(-Math.PI / 2).scale(1, 0.5, 1),
    hideM,
    0,
    0.12,
    -3,
    top,
  );
  for (const s of [-1, 1]) {
    put(new T.SphereGeometry(0.34, 8, 6), hideM, s * 0.6, 0.72, -0.9, head);
    put(new T.SphereGeometry(0.2, 8, 6), eyeM, s * 0.66, 0.84, -1.12, head);
    put(new T.SphereGeometry(0.2, 6, 5), hideM, s * 0.28, 0.42, -4.7, top);
  }
  const jaw = new T.Group();
  jaw.position.set(0, -0.25, -0.6);
  head.add(jaw);
  put(
    new T.CylinderGeometry(0.55, 1.05, 4.2, 8).rotateX(-Math.PI / 2).scale(1, 0.32, 1),
    paleM,
    0,
    0,
    -2.4,
    jaw,
  );
  for (let i = 0; i < 7; i++)
    for (const s of [-1, 1]) {
      const z = -1 - i * 0.55,
        w = 0.98 - i * 0.075;
      put(new T.ConeGeometry(0.1, 0.42, 4), toothM, s * w, 0.3, z, jaw);
      put(new T.ConeGeometry(0.1, 0.42, 4).rotateX(Math.PI), toothM, s * w, -0.2, z - 0.8, top);
    }
  // a tail in pieces, each on the end of the last
  let par = g;
  for (let i = 0; i < 6; i++) {
    const t = new T.Group(),
      w = 1.35 - i * 0.2;
    t.position.set(0, 0, i ? 1.7 : 3.8);
    par.add(t);
    put(
      new T.CylinderGeometry(w, w * 0.84, 1.9, 8).rotateX(Math.PI / 2).scale(0.8, 0.8, 1),
      hideM,
      0,
      0,
      0.9,
      t,
    );
    for (const z of [0.4, 1.3]) put(new T.ConeGeometry(0.16, 0.7, 4), hideM, 0, w * 0.8 + 0.2, z, t);
    tail.push(t);
    par = t;
  }
  solid(-7000, 0, 3.4 * k, 11 * k, 0, 0, 1);
  const c = {
    g,
    head,
    top,
    jaw,
    tail,
    k,
    home: at,
    x: at[0],
    z: at[1],
    y: -1.35 * k,
    yaw: rnd() * 6,
    v: 0,
    s: solids.at(-1),
    hp: 0,
    full: WET.croc.hp * (k / 1.3),
    state: 'lurk',
    rest: 0,
    open: 0,
  };
  leave(c.s);
  c.hp = c.full;
  c.s.hit = d => {
    if (c.state === 'gone') return;
    c.hp -= d;
    c.sore = (c.sore || 0) + d;
    if (c.state === 'hold' && c.sore > WET.croc.letGo) drop(c, 'It let go');
    if (c.hp > 0) return;
    drop(c);
    c.state = 'gone';
    splash(c.x, c.z, 3);
    if (hypot(c.x - game.pos.x, c.z - game.pos.z) < 260) note('The crocodile has had enough');
  };
  crocs.push(c);
};
const crocs = [];
const drop = (c, say) => {
  if (c.prey === game.me && say) note(say);
  if (c.prey) c.prey.held = null;
  c.prey = null;
  c.state = 'rest';
  c.rest = WET.croc.rest;
  c.sore = 0;
};
const deep = (x, z) => sd(x, z) < WET.croc.shore;
// swims towards a point, and round what is not water
const swim = (c, x, z, v, dt) => {
  const want = atan2(-(x - c.x), -(z - c.z));
  let go = null;
  for (const o of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.6]) {
    const a = want + o;
    if (!deep(c.x - sin(a) * 9 * c.k, c.z - cos(a) * 9 * c.k)) continue;
    go = a;
    break;
  }
  c.v = lerp(c.v, go == null ? 0 : v, 1 - Math.exp(-dt * 2));
  if (go != null) c.yaw += clamp(wrap(go - c.yaw), -dt * 1.5, dt * 1.5);
  const X = c.x - sin(c.yaw) * c.v * dt,
    Z = c.z - cos(c.yaw) * c.v * dt;
  // on the way back from the bank it may be anywhere
  if (deep(X, Z) || !deep(c.x, c.z)) [c.x, c.z] = [X, Z];
};
const crocStep = (c, dt) => {
  const Q = WET.croc,
    // it goes for whoever is in the water, or standing next to it
    near = mechs
      .filter(
        m => m.alive && !m.air && !m.boss && !m.still && !m.K.fixed && !m.ship && sd(m.p.x, m.p.z) < Q.bank,
      )
      .map(m => [hypot(m.p.x - c.x, m.p.z - c.z), m])
      .filter(([d]) => d < Q.far)
      .sort((a, b) => a[0] - b[0])[0];
  let up = -1.35 * c.k,
    gape = 0;
  if (c.state === 'gone') {
    up = -6 * c.k;
    swim(c, ...c.home, 5, dt);
  } else if (c.state === 'hold') {
    const m = c.prey;
    c.t -= dt;
    if (!m.alive || c.t <= 0) drop(c, 'It let go');
    else {
      // backwards, into the deep part. Heavy mechs only move a little
      const pull = Q.pull * clamp((Q.heavy - m.K.t) / (Q.heavy - 20), 0.12, 1) * dt,
        a = c.yaw;
      m.v = 0;
      if (sd(m.p.x, m.p.z) > -14) {
        c.x += sin(a) * pull;
        c.z += cos(a) * pull;
      }
      m.p.x = c.x - sin(a) * 8.4 * c.k;
      m.p.z = c.z - cos(a) * 8.4 * c.k;
      m.p.y = Math.max(terrain(m.p.x, m.p.z), m.p.y - 9 * dt);
      gape = 0.2 + 0.12 * sin(game.time * 17);
      up = 0.4 * c.k;
      hurt(m, dice() < 0.5 ? 'LL' : 'RL', Q.chew * dt * (c.k / 1.3), null, false, 'croc');
      if (dice() < dt * 20) splash(m.p.x + R1() * 5, m.p.z + R1() * 5, 1.4);
      if (m === game.me) game.shake = Math.max(game.shake, 0.35);
    }
  } else if (c.state === 'lunge') {
    c.t += dt;
    gape = 0.75;
    up = 0.7 * c.k;
    const m = c.prey,
      a = atan2(-(m.p.x - c.x), -(m.p.z - c.z));
    c.yaw += clamp(wrap(a - c.yaw), -dt * 4, dt * 4);
    if (c.t > Q.warn) {
      c.x -= sin(c.yaw) * Q.dash * dt;
      c.z -= cos(c.yaw) * Q.dash * dt;
      const d = hypot(m.p.x - (c.x - sin(c.yaw) * 8 * c.k), m.p.z - (c.z - cos(c.yaw) * 8 * c.k));
      if (d < 4 + 2.6 * c.k && !m.air) {
        c.state = 'hold';
        c.t = Q.hold;
        c.sore = 0;
        m.held = c;
        for (const s of ['LL', 'RL']) hurt(m, s, Q.bite * (c.k / 1.3), null, false, 'croc');
        snd.crunch({ x: c.x, y: 0, z: c.z });
        splash(c.x, c.z, 4);
        if (m === game.me) {
          note('A crocodile has your leg. Shoot it');
          say('ctl', "It's got yer leg! Shoot it, lad, shoot it!", 3, 'croc', 60);
        }
      } else if (c.t > Q.warn + 1.1) drop(c);
    }
  } else {
    c.rest -= dt;
    if (near && c.rest <= 0) {
      const [d, m] = near;
      if (d < Q.lunge * c.k) {
        c.state = 'lunge';
        c.t = 0;
        c.prey = m;
        splash(c.x, c.z, 3);
        if (m === game.me) note('Something in the water');
      } else swim(c, m.p.x, m.p.z, Q.v, dt);
    } else {
      // up and down its own piece of the river
      const a = game.time * 0.05 + c.k * 9;
      swim(c, c.home[0] + cos(a) * 60, c.home[1] + sin(a) * 60, c.rest > 0 ? Q.v : 2.4, dt);
      if (c.rest > 0) up = -2.6 * c.k;
    }
    // all you see of it
    if (c.v > 1 && dice() < dt * c.v * 0.5)
      splash(c.x - sin(c.yaw) * 7 * c.k, c.z - cos(c.yaw) * 7 * c.k, 0.5);
  }
  c.y = lerp(c.y, up, 1 - Math.exp(-dt * (c.state === 'lunge' || c.state === 'hold' ? 7 : 1.4)));
  c.open = lerp(c.open, gape, 1 - Math.exp(-dt * 9));
  const floor = Math.max(terrain(c.x, c.z), -7) + 1.2 * c.k;
  c.g.position.set(c.x, sd(c.x, c.z) < 0 ? c.y : Math.max(c.y, floor), c.z);
  c.g.rotation.set(0, c.yaw, 0);
  c.top.rotation.x = c.open * 0.7;
  c.jaw.rotation.x = -c.open * 0.6;
  c.tail.forEach(
    (t, i) => (t.rotation.y = sin(game.time * (1.2 + c.v * 0.14) - i * 0.7) * (0.1 + c.v * 0.008)),
  );
  // it can only be hit while it shows
  const shows = c.state === 'lunge' || c.state === 'hold';
  if (c.in) leave(c.s);
  if ((c.in = shows)) {
    Object.assign(c.s, {
      x: c.x,
      z: c.z,
      c: cos(c.yaw),
      s: sin(c.yaw),
      y0: -9,
      y1: c.g.position.y + 1.4 * c.k,
    });
    enter(c.s);
  }
};
const mendJungle = () => {
  for (const c of crocs) {
    if (c.prey) c.prey.held = null;
    Object.assign(c, { x: c.home[0], z: c.home[1], hp: c.full, state: 'lurk', rest: 4, prey: null, sore: 0 });
  }
  for (const t of tanks) {
    t.hp = OWN.tank.hp;
    t.full.visible = true;
    t.shards.visible = false;
    t.s.y1 = t.y + 21;
  }
  for (const b of roosts) b.t = b.wait = 0;
};

/* ---------- bats ---------- */
const roosts = on || grove ? OWN.roosts.map(([x, z]) => ({ x, z, t: 0, wait: 0 })) : [];
let batI = null;
const buildBats = () => {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0, -0.5, -1.9, 0.5, -0.3, -0.7, 0, 0.6, 0, 0, -0.5, 0.7, 0, 0.6, 1.9, 0.5, -0.3, 0, 0.1, -0.8,
        -0.3, 0, 0.6, 0.3, 0, 0.6,
      ],
      3,
    ),
  );
  g.computeVertexNormals();
  batI = new T.InstancedMesh(
    g,
    ink({ c: C('#2a2228'), id: 0.9, lo: 0.7, hi: 1, ink: 0.3, two: 1, hot: 0.5 }),
    roosts.length * OWN.bats.n,
  );
  batI.frustumCulled = false;
  scene.add(batI);
};
const O = new T.Object3D();
const batStep = dt => {
  const Q = OWN.bats;
  let jam = false;
  roosts.forEach((b, r) => {
    const { me } = game,
      d = hypot(me.p.x - b.x, me.p.z - b.z);
    b.wait -= dt;
    if (
      b.t <= 0 &&
      b.wait <= 0 &&
      S.mode === 'play' &&
      d < (me.shown > 0 || Math.abs(me.v) > 8 ? Q.near : Q.near * 0.5)
    ) {
      b.t = Q.last;
      b.wait = Q.last + Q.rest;
      b.y = Math.max(0, terrain(b.x, b.z)) + 24;
      snd.squawk({ x: b.x, y: b.y, z: b.z });
      note('Bats. Your map is full of them');
    }
    if (b.t > 0) {
      b.t -= dt;
      jam ||= d < Q.far;
    }
    const u = b.t > 0 ? Q.last - b.t : -1;
    for (let i = 0; i < Q.n; i++) {
      const q = i * 2.399,
        a = q + (u > 0 ? u * (1.5 + (i % 5) * 0.2) : 0),
        // hanging in a tree, then round and up, and away
        out = u > 0 ? 9 + u * 6 + (i % 9) * 3 : 3 + (i % 4),
        y = u > 0 ? b.y + (i % 11) * 1.6 + u * 2 + sin(a * 3) * 3 : H(b.x, b.z) + 15 + (i % 7),
        k = u > 0 ? clamp(b.t, 0, 1) : b.wait > 0 ? 0 : 0.75;
      O.position.set(b.x + cos(a) * out, y, b.z + sin(a) * out);
      O.rotation.set(0, -a, 0);
      O.scale.set(k, k * (u > 0 ? sin(game.time * 24 + i) * 1.3 : 0.2), k);
      O.updateMatrix();
      batI.setMatrixAt(r * Q.n + i, O.matrix);
    }
  });
  batI.instanceMatrix.needsUpdate = true;
  S.bats = jam;
};

/* ---------- rain that comes from nowhere ---------- */
const rain = { t: 40, on: false };
const rainStep = dt => {
  if (S.mode !== 'play' || WANT.weather !== 'clear') return void Object.assign(rain, { t: 40, on: false });
  if ((rain.t -= dt) <= 0) {
    rain.on = !rain.on;
    rain.t = lerp(...(rain.on ? OWN.rain.last : OWN.rain.every), dice());
    sky.kind = rain.on ? 'rain' : 'clear';
    if (rain.on) note('Here comes the rain');
  }
  // it doesn't start slowly
  if (rain.on) sky.rain = lerp(sky.rain, 1, 1 - Math.exp(-dt * 0.8));
};

/* ---------- the falls ---------- */
const buildFalls = () => {
  const [x, z] = WET.falls.at,
    { lip, top, wide } = WET.falls,
    g = new T.PlaneGeometry(wide, 1, 12, 24),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = 0.5 - p.getY(i),
      v = p.getX(i),
      // over the lip, and then further and further out from the rock
      s = Math.max(0, u - 0.12) / 0.88;
    p.setXYZ(
      i,
      u < 0.12 ? lip - 16 + (u / 0.12) * 16 : lip + 54 * Math.sqrt(s),
      lerp(top, -1, s),
      z + v * (1 + s * 0.25),
    );
  }
  g.computeVertexNormals();
  mesh(g, ink({ c: C('#dcebf0'), id: 0.25, lo: 0.1, hi: 0.5, ink: 0.15, two: 1, fall: 1 }));
};
const fallsStep = dt => {
  const [x, z] = WET.falls.at;
  if (hypot(x - game.pos.x, z - game.pos.z) > 900 || dice() > dt * 22) return;
  const q = emit(
    smoke,
    x + 8 + dice() * 14,
    1 + dice() * 4,
    z + R1() * WET.falls.wide * 0.5,
    4,
    5,
    3.4,
    2.2,
    2.2,
  );
  q.c = C('#e8f1f4');
};

/* ---------- mangroves: roots like fingers, along the still water ---------- */
const roots = [];
const buildRoots = () => {
  for (let i = 0; i < 9000 && roots.length < WET.roots; i++) {
    const x = -50 + R1() * MAP.edge,
      z = 100 + R1() * MAP.edge,
      d = sd(x, z);
    if (d < -7 || d > 7 || z > WET.mangroves) continue;
    const y = Math.max(terrain(x, z), -3),
      a = rnd() * 6.283,
      l = 2.4 + rnd() * 2.6;
    roots.push([V(x, y + l * 1.5, z), V(x + cos(a) * l, y - 1, z + sin(a) * l), 0.3 + rnd() * 0.25]);
  }
};

// vines and roots are green and brown, not rust
const rods = (l, c) => {
  const o = new T.Object3D(),
    I = new T.InstancedMesh(
      new T.CylinderGeometry(1, 1, 1, 5).rotateX(Math.PI / 2),
      ink({ c, id: 0.7, lo: 0.3, hi: 0.9, ink: 0.4 }),
      l.length,
    );
  l.forEach(([a, b, r], i) => {
    o.position.copy(a).lerp(b, 0.5);
    o.lookAt(b);
    o.scale.set(r, r, a.distanceTo(b));
    o.updateMatrix();
    I.setMatrixAt(i, o.matrix);
  });
  I.frustumCulled = false;
  scene.add(I);
};
const buildJungle = () => {
  buildLab();
  buildTraps();
  WET.crocs.forEach(([x, z, k]) => buildCroc([x, z], k));
  buildBats();
  buildFalls();
  buildRoots();
  raise();
  rods(vines, VINE);
  rods(roots, C(TINT.mud));
};
let was = 0;
const jungleStep = dt => {
  if (!on && !grove) return;
  if (S.time < was) mendJungle();
  was = S.time;
  for (const c of crocs) crocStep(c, dt);
  sporeStep(dt);
  batStep(dt);
  rainStep(dt);
  if (on) fallsStep(dt);
  for (const t of tanks) t.thing.rotation.y = sin(game.time * 0.4 + t.i * 2) * 0.5;
};
// drawn on the map: rows of x, z, width, depth, and a colour
const jungleMap = () =>
  !on
    ? []
    : [
        [WET.lab[0] - 40, WET.lab[1] - 34, 74, 26, '#8d8a86'],
        [WET.lab[0] - 66, WET.lab[1] + 4, 24, 44, '#8d8a86'],
        [WET.lab[0] + 58, WET.lab[1] + 46, 42, 54, '#b9c4bc'],
        ...WET.tanks.map(([u, v]) => [WET.lab[0] + u, WET.lab[1] + v, 14, 14, '#6f86d8']),
      ];

export {
  GLOW,
  VINE,
  buildBats,
  buildJungle,
  buildTank,
  clouds,
  crocs,
  jungleMap,
  jungleStep,
  rain,
  rods,
  roosts,
  tanks,
  vine,
  vines,
  whole,
};
