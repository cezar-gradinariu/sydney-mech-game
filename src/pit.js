// The Pilbara: a mine with trucks that drive themselves, a crusher, belts, an ore train that isn't going anywhere, and
// a wall of the pit that is blown up now and then. The numbers are PIT in balance.js, and the pit and the gorge
// themselves are in maps.js.
import * as T from 'three';
import { R1, V, clamp, lerp, rnd, wrap } from './core.js';
import { PIT } from './balance.js';
import { MAP, haul } from './maps.js';
import { H, sd, terrain } from './geography.js';
import { C, TINT, ink, scene } from './ink.js';
import { boxG, mesh, solid, solids } from './geometry.js';
import { enter, leave } from './collision.js';
import { STEEL, boom, emit, fire, fling, smoke } from './effects.js';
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
  over,
  paint,
  panes,
  pipes,
  plot,
  raise,
  steel,
  stripes,
  track,
  wagon,
  wall,
} from './yards.js';

const on = MAP.id === 'pit',
  { sin, cos, hypot, atan2 } = Math,
  [cx, cz] = PIT.at;
// how far out from the middle of the pit, where 1 is the rim
const out = (x, z) => hypot((x - cx) / PIT.wide[0], (z - cz) / PIT.wide[1]);
if (on) {
  for (let i = 1; i < haul.length; i++) {
    const [[a, b], [c, d]] = [haul[i - 1], haul[i]];
    plot((a + c) / 2, (b + d) / 2, Math.abs(a - c) + 34, Math.abs(b - d) + 34);
  }
  plot(-290, -385, 150, 120);
  plot(-370, -385, 380, 34);
  plot(PIT.rail, 100, 40, MAP.edge * 2.4);
  plot(...PIT.hut.at, 60, 60);
  // no trees in the pit, and no rocks but its own
  plot(cx, cz, PIT.wide[0] * 1.7, PIT.wide[1] * 1.7);
  plot(150, 480, 150, 50);
}
const RED = C('#8a3a26'),
  GOLD = C('#c08a35'),
  SHED = C('#c9b79a'),
  DARK = C('#4b4038'),
  GLASS = C('#54707a');

/* ---------- what stands about ---------- */
// where the trucks tip: a pit with a mouth, a tower of machinery on it, and belts to the heaps
const crusher = () => {
  const [x, z] = [-292, -385],
    y = H(x, z);
  wall(x, y, z, 40, 26, 46, RED);
  box(x, y + 26, z, 30, 16, 34, SHED);
  box(x, y + 42, z, 32, 1.4, 36, DARK);
  box(x + 24, y, z, 10, 5, 40, DARK);
  stripes.push([x + 29.5, y + 3.4, z, 1.4, 1.6, 40]);
  solid(x + 24, z, 10, 40, 0, y - 3, y + 5);
  for (const v of [-19, 19]) {
    paint.push([V(x + 20, y, z + v), V(x + 20, y + 40, z + v), 1.6]);
    paint.push([V(x - 21, y, z + v), V(x - 21, y + 44, z + v), 1.6]);
    paint.push([V(x - 21, y, z + v), V(x + 20, y + 26, z + v), 0.8]);
  }
  for (const h of [31, 37]) panes.push([x, y + h, z, 30.6, 2.6, 26, 0, GLASS]);
  lamps.push([x + 21, y + 27, z - 12, 1.2, 1.4, 4], [x + 21, y + 27, z + 12, 1.2, 1.4, 4]);
};
// a belt in a girder on legs, high enough to walk under for most of the way
const belt = (x0, z0, h0, x1, z1, h1) => {
  const a = V(x0, H(x0, z0) + h0, z0),
    b = V(x1, H(x1, z1) + h1, z1),
    n = Math.round(a.distanceTo(b) / 42),
    way = atan2(b.x - a.x, b.z - a.z),
    long = hypot(b.x - a.x, b.z - a.z);
  lattice(paint, a, b, 5, 9);
  for (const s of [-1, 1]) {
    const o = V(cos(way) * s * 1.6, 2.4, -sin(way) * s * 1.6);
    steel.push([a.clone().add(o), b.clone().add(o), 0.9]);
  }
  for (let i = 0; i <= n; i++) {
    const p = a.clone().lerp(b, i / n),
      g = H(p.x, p.z);
    if (p.y - g > 5)
      for (const s of [-1, 1]) {
        const q = V(p.x + cos(way) * s * 5, g - 1, p.z - sin(way) * s * 5);
        steel.push([q, p.clone().add({ x: 0, y: -2, z: 0 }), 1]);
      }
    if (i === n) continue;
    const m = a.clone().lerp(b, (i + 0.5) / n);
    over(m.x, m.z, 6, long / n, way, m.y - 3, m.y + 3);
  }
};
// it loads the trucks: tracks, a house, and a bucket you could park a mech in
const shovel = (x, z, a) => {
  const y = H(x, z),
    P = (u, h, v) => V(x + cos(a) * u - sin(a) * v, y + h, z + sin(a) * u + cos(a) * v),
    put = (u, h, v, w, t, d, c, tip = 0) => {
      const p = P(u, h, v);
      box(p.x, p.y, p.z, w, t, d, c, -a, 0, tip);
    };
  for (const v of [-7, 7]) put(0, 0, v, 18, 4, 4.4, DARK);
  put(0, 3, 0, 9, 2, 9, DARK);
  put(-4, 5, 0, 20, 11, 14, GOLD);
  put(-4, 16, 0, 20.6, 0.8, 14.6, RED);
  put(5, 12, 6, 6, 6, 5, SHED);
  const w = P(8, 15, 6);
  panes.push([w.x, w.y, w.z, 0.8, 3, 4.6, -a, GLASS]);
  lattice(paint, P(5, 6, 0), P(27, 30, 0), 4);
  lattice(paint, P(11, 13, 0), P(33, 8, 0), 2.6);
  steel.push(
    [P(-6, 24, 0), P(27, 30, 0), 0.4],
    [P(-10, 16, 0), P(-6, 24, 0), 1],
    [P(27, 30, 0), P(35, 10, 0), 0.4],
  );
  put(36, 3, 0, 9, 8, 11, DARK, 0.2);
  for (const v of [-4, -1.4, 1.4, 4]) put(40.5, 3, v, 3, 1.2, 1, SHED, -0.3);
  solid(x, z, 22, 18, -a, y - 3, y + 16);
  const q = P(36, 0, 0);
  solid(q.x, q.z, 9, 11, -a, y - 3, y + 11);
};
// where everybody eats, a cricket net, and the water tank
const camp = () => {
  const y = H(150, 480);
  wall(150, y, 480, 56, 8, 18, SHED);
  box(150, y + 8, 480, 58, 0.8, 20, RED);
  box(150, y + 5.4, 468, 56, 0.5, 6, RED);
  for (let i = -26; i <= 26; i += 13) box(150 + i, y, 465.4, 0.4, 5.4, 0.4, DARK);
  for (const i of [-18, -6, 6, 18]) panes.push([150 + i, y + 3.6, 470.8, 6, 2.8, 0.4, 0, GLASS]);
  pipes.push([V(196, y - 1, 480), V(196, y + 15, 480), 7, SHED]);
  solid(196, 480, 12, 12, 0, y - 3, y + 15);
  crates(105, 484, 0.2, 2);
};

/* ---------- the hut that steers them all ---------- */
let hut = null,
  aerial = null;
const buildHut = () => {
  const [x, z] = PIT.hut.at,
    y = H(x, z),
    g = (hut = new T.Group()),
    put = (c, u, h, v, w, t, d) =>
      mesh(
        boxG,
        ink({ mode: 7, local: 1, c, id: 0.6, lo: 0.3, hi: 0.85, ink: 0.4 }),
        [u, h + t / 2, v],
        0,
        [w, t, d],
        g,
      );
  g.position.set(x, y, z);
  scene.add(g);
  for (const u of [-5, 5]) for (const v of [-4, 4]) put(DARK, u, -1, v, 1, 8, 1);
  put(SHED, 0, 7, 0, 14, 7, 11);
  put(RED, 0, 14, 0, 15, 0.8, 12);
  mesh(boxG, ink({ c: GLASS, id: 0.95, lo: 0.4, hi: 0.85, ink: 0.3 }), [0, 10.8, 0], 0, [14.4, 2.6, 11.4], g);
  put(DARK, 4, 14.8, 0, 0.5, 13, 0.5);
  aerial = mesh(
    boxG,
    ink({ c: C('#ffb45a'), id: 0.2, lo: 0.95, hi: 1, ink: 0.02, glow: 1, hot: 0.8 }),
    [4, 28, 0],
    0,
    [1, 1, 1],
    g,
  );
  solid(x, z, 14, 11, 0, y - 3, y + 15);
  solids.at(-1).hit = (d, by) => {
    if (S.hut >= PIT.hut.hp) return;
    S.hut += d;
    if (S.hut < PIT.hut.hp) return;
    S.wild = Math.random() < 0.5 ? 1 : 0;
    boom(V(x, y + 9, z), 2);
    fling(V(x, y + 9, z), 30, 16, 0.6, STEEL, 0.4);
    snd.boom({ x, y, z }, 1);
    note(
      S.wild
        ? 'Nobody steers the trucks now. They have gone wild'
        : 'Nobody steers the trucks now. They have stopped',
    );
    if (by === game.me)
      say(
        'ctl',
        S.wild
          ? "You've shot the hut that steers the trucks. They're loose, lad. Mind yersel."
          : "You've shot the hut that steers the trucks. They've stopped. So has somebody's bonus.",
        2,
        'hut',
        1,
      );
  };
};

/* ---------- trucks ---------- */
const trucks = [];
// up on the left and back down on the left, round and round
const loop = (() => {
  if (!on) return null;
  const side = s =>
      haul.map(([x, z], i) => {
        const [a, b] = haul[Math.max(0, i - 1)],
          [c, d] = haul[Math.min(haul.length - 1, i + 1)],
          n = hypot(c - a, d - b);
        return V(x + ((d - b) / n) * s, 0, z - ((c - a) / n) * s);
      }),
    c = new T.CatmullRomCurve3([...side(9), ...side(-9).reverse()], true, 'centripetal'),
    n = Math.round(c.getLength() / 4);
  c.arcLengthDivisions = n * 4;
  c.updateArcLengths();
  return c.getSpacedPoints(n).slice(0, n);
})();
const at = s => {
  const n = loop.length,
    u = (((s / 4) % n) + n) % n,
    i = u | 0;
  return loop[i].clone().lerp(loop[(i + 1) % n], u - i);
};
const L = on ? loop.length * 4 : 0,
  // the two places they stop: under the shovel, and at the crusher
  STOPS = [0, L / 2 - 14];
const wheelG = new T.CylinderGeometry(3.4, 3.4, 3, 18).rotateZ(Math.PI / 2);
const buildTruck = i => {
  const g = new T.Group(),
    plate = c => ink({ mode: 7, local: 1, c, id: 0.6, lo: 0.3, hi: 0.86, ink: 0.42 }),
    put = (c, x, y, z, w, h, d, par = g) => mesh(boxG, plate(c), [x, y + h / 2, z], 0, [w, h, d], par),
    tyre = ink({ c: C('#2b2826'), id: 0.95, lo: 0.6, hi: 0.95, ink: 0.4 });
  // it drives towards -z
  put(DARK, 0, 3, 0, 6, 2.4, 20);
  for (const [x, z] of [
    [-5, -6.4],
    [5, -6.4],
    [-5, 5.6],
    [5, 5.6],
  ])
    mesh(wheelG, tyre, [x, 3.4, z], 0, null, g);
  put(GOLD, 0, 5.4, -8.2, 13, 3.6, 5);
  put(GOLD, 0, 3, -10.4, 8, 4, 1.2);
  put(SHED, -3.6, 9, -7.6, 4, 3.6, 3.6);
  mesh(
    boxG,
    ink({ c: GLASS, id: 0.95, lo: 0.4, hi: 0.85, ink: 0.3 }),
    [-3.6, 11.4, -7.6],
    0,
    [4.2, 1.4, 3.8],
    g,
  );
  const tray = new T.Group();
  tray.position.set(0, 7, 7);
  g.add(tray);
  put(GOLD, 0, 0, -6, 11.4, 1, 15, tray);
  for (const s of [-1, 1]) put(GOLD, s * 6, 0, -6, 0.9, 5.4, 15, tray);
  put(GOLD, 0, 0, -13.6, 12.6, 5.8, 1, tray);
  put(GOLD, 0, 5.4, -15.6, 12.6, 0.8, 5, tray);
  const load = mesh(
    new T.IcosahedronGeometry(1, 1),
    ink({ c: C(TINT.mud), id: 0.8, lo: 0.4, hi: 0.9, ink: 0.4, flat: 1 }),
    [0, 3, -5.6],
    0,
    [5.2, 4, 6.6],
    tray,
  );
  scene.add(g);
  solid(-7000 - i * 40, 0, 13, 21, 0, 0, 14);
  trucks.push({
    g,
    tray,
    load,
    s: solids.at(-1),
    u: (i / PIT.trucks.n) * L + 60,
    v: 0,
    wait: 0,
    full: i / PIT.trucks.n < 0.5,
    off: 0,
  });
};
const drive = (t, i, dt) => {
  const Q = PIT.trucks,
    broken = S.hut >= PIT.hut.hp,
    ahead = trucks[(i + 1) % trucks.length],
    gap = (((ahead.u - t.u) % L) + L) % L || L;
  let want = broken ? (S.wild ? Q.wild : 0) : Q.v;
  if (!broken) {
    if ((t.wait -= dt) > 0) want = 0;
    if (gap < 46) want = 0;
  }
  t.v = lerp(t.v, want, 1 - Math.exp(-dt * (want > t.v ? 0.8 : 1.8)));
  if (t.v < 0.02) t.v = 0;
  const was = ((t.u % L) + L) % L;
  t.u += t.v * dt;
  if (!broken)
    STOPS.forEach((s, k) => {
      const now = was + t.v * dt;
      if (!((was < s && now >= s) || (now >= L && s === 0))) return;
      t.wait = Q.wait;
      t.v = 0;
      t.full = !k;
      if (k) t.tip = Q.wait;
    });
  t.tip = Math.max(0, (t.tip || 0) - dt);
  // nobody at the wheel: it wanders over the road
  t.off = lerp(t.off, broken && S.wild ? sin(game.time * 0.9 + i * 2) * 13 : 0, 1 - Math.exp(-dt));
  const p = at(t.u),
    q = at(t.u + 9),
    way = atan2(-(q.x - p.x), -(q.z - p.z)),
    x = p.x + cos(way) * t.off,
    z = p.z - sin(way) * t.off,
    y = terrain(x, z),
    nose = terrain(x - sin(way) * 9, z - cos(way) * 9),
    tail = terrain(x + sin(way) * 9, z + cos(way) * 9);
  t.way = t.way == null ? way : t.way + clamp(wrap(way - t.way), -dt * 1.4, dt * 1.4);
  t.g.position.set(x, (nose + tail) / 2 + 0.1, z);
  t.g.rotation.set(atan2(nose - tail, 18), t.way, 0, 'YXZ');
  t.tray.rotation.x = sin(clamp(t.tip / Q.wait, 0, 1) * Math.PI) * 0.85;
  t.load.visible = t.full || t.tip > Q.wait * 0.6;
  leave(t.s);
  Object.assign(t.s, { x, z, c: cos(t.way), s: sin(t.way), y0: y - 3, y1: y + 13 });
  enter(t.s);
  if (t.v > 3 && Math.random() < dt * 7)
    emit(smoke, x + sin(t.way) * 11 + R1() * 4, y + 1, z + cos(t.way) * 11 + R1() * 4, 3, 2, 2.4, 1.8, 1.4);
  if (t.v < 3) return;
  // whoever is in front of it
  for (const m of mechs) {
    if (!m.alive || m.still || m.drone || m.hornet || m.boss) continue;
    const dx = m.p.x - x,
      dz = m.p.z - z,
      on = -dx * sin(t.way) - dz * cos(t.way),
      by = dx * cos(t.way) - dz * sin(t.way);
    if (on < 6 || on > 16 || Math.abs(by) > 9.5 || m.p.y > y + 8) continue;
    const s = by < 0 ? -1 : 1;
    m.p.x += cos(t.way) * s * 6;
    m.p.z -= sin(t.way) * s * 6;
    m.v *= 0.3;
    if (m.hitBy > game.time) continue;
    m.hitBy = game.time + 2;
    for (const l of ['LL', 'RL']) hurt(m, l, Q.ram * (t.v / Q.v) ** 0.5);
    snd.boom(m.p, 0.8);
    if (m !== game.me) continue;
    game.shake = 1;
    note('Hit by a truck');
  }
};

/* ---------- blasting ---------- */
const next = () => PIT.blast.every[0] + Math.random() * (PIT.blast.every[1] - PIT.blast.every[0]);
const blast = { t: 0, at: null, n: 0 },
  loose = [];
const rockM = ink({ c: C(TINT.rock), id: 0.8, lo: 0.4, hi: 0.9, ink: 0.4, flat: 1 });
const blastStep = dt => {
  const Q = PIT.blast;
  if (S.mode !== 'play') {
    blast.at = null;
    blast.t = next();
    return;
  }
  blast.t -= dt;
  if (!blast.at) {
    if (blast.t > Q.warn) return;
    // somewhere on the steps, but not over the road
    for (let i = 0; i < 40 && !blast.at; i++) {
      const a = Math.random() * 6.283,
        q = 0.55 + Math.random() * 0.35,
        x = cx + cos(a) * PIT.wide[0] * q,
        z = cz + sin(a) * PIT.wide[1] * q;
      if (haul.every(([b, c]) => hypot(b - x, c - z) > 75)) blast.at = [x, z, a];
    }
    if (!blast.at) return void (blast.t = next());
    snd.horn();
    if (out(game.pos.x, game.pos.z) < 1.25) {
      note('Blast siren. Marked on your map. Keep well away');
      say(
        'ctl',
        "That's the blast siren. They're about to blow a bit of the pit up. Don't be on it.",
        1,
        'siren',
        240,
      );
    }
    return;
  }
  const [x, z, a] = blast.at;
  if (Math.random() < dt * 6) emit(fire, x + R1() * 20, terrain(x, z) + 2, z + R1() * 20, 1, 3, 0.7, 0.5, 1);
  if (blast.t > 0) return;
  blast.at = null;
  blast.t = next();
  for (let i = -3; i <= 3; i++) {
    const X = x - sin(a) * i * 11,
      Z = z + cos(a) * i * 11;
    boom(V(X, terrain(X, Z) + 2, Z), 2.4);
    for (let k = 0; k < 5; k++) emit(smoke, X + R1() * 8, terrain(X, Z) + 4, Z + R1() * 8, 9, 13, 5, 3.4, 3);
  }
  snd.boom({ x, y: terrain(x, z), z }, 2.4);
  game.shake = Math.max(game.shake, clamp(1.4 - hypot(x - game.pos.x, z - game.pos.z) / 260, 0, 1));
  for (const m of mechs) {
    const d = hypot(m.p.x - x, m.p.z - z);
    if (!m.alive || m.boss || d > Q.reach) continue;
    for (const s of ['LL', 'RL', 'CT']) hurt(m, s, Q.dmg * (1 - (d / Q.reach) * 0.5));
  }
  // what came down stays there, until there is too much of it
  for (let i = 0; i < 3; i++) {
    const r = loose[blast.n++ % loose.length],
      X = x - cos(a) * (16 + Math.random() * 20) - sin(a) * (i - 1) * 24,
      Z = z - sin(a) * (16 + Math.random() * 20) + cos(a) * (i - 1) * 24,
      y = terrain(X, Z);
    if (mechs.some(m => m.alive && hypot(m.p.x - X, m.p.z - Z) < 16)) continue;
    r.o.position.set(X, y + r.size * 0.3, Z);
    r.o.visible = true;
    leave(r.s);
    Object.assign(r.s, { x: X, z: Z, y0: y - 3, y1: y + r.size });
    enter(r.s);
  }
};

/* ---------- all of it ---------- */
const buildPit = () => {
  crusher();
  belt(-312, -400, 34, -440, -262, 44);
  belt(-312, -372, 34, -428, -470, 48);
  belt(-300, -404, 34, -250, -540, 46);
  belt(-446, -300, 22, PIT.rail + 6, -330, 30);
  camp();
  shovel(cx - 112, cz + 86, 0.1);
  shovel(cx + 90, cz - 40, -1.2);
  // the ore train. It is two kilometres long and has been waiting for a signal since Tuesday
  for (const x of [PIT.rail, PIT.rail - 14]) track(x, -4000, 4000);
  for (let i = 0; i < 46; i++) {
    const z = -900 + i * 19;
    // gaps to get through, and nothing over the gorge
    if (i % 11 > 8 || sd(PIT.rail, z) < 30) continue;
    wagon(PIT.rail, z, i < 2 ? 'loco' : 'open');
  }
  // a tower over the loader, lights round the pit, tyres and scrap
  const y = H(PIT.rail, -330);
  for (const u of [-9, 9])
    for (const v of [-9, 9])
      paint.push([V(PIT.rail + u, y - 1, -330 + v), V(PIT.rail + u * 0.7, y + 30, -330 + v * 0.7), 1.4]);
  box(PIT.rail, y + 26, -330, 16, 10, 16, RED);
  over(PIT.rail, -330, 16, 16, 0, y + 26, y + 36);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283 + 0.2,
      x = cx + cos(a) * PIT.wide[0] * 1.1,
      z = cz + sin(a) * PIT.wide[1] * 1.12;
    if (haul.some(([b, c]) => hypot(b - x, c - z) < 60)) continue;
    const g = H(x, z);
    lattice(steel, V(x, g - 1, z), V(x, g + 24, z), 2.4);
    box(x, g + 23, z, 8, 2.6, 1, DARK, -a + 1.57);
    lamps.push([x - cos(a) * 0.7, g + 24.3, z - sin(a) * 0.7, 7, 1.8, 0.4, -a + 1.57]);
    solid(x, z, 3, 3, 0, g - 3, g + 24);
  }
  for (const [x, z, r] of [
    [-200, -250, 6],
    [-20, -120, 5],
    [330, 470, 5],
    [cx + 150, cz + 60, 6],
  ])
    heap(x, z, r);
  crates(-190, -210, 0.5, 4);
  crates(-150, -130, 1.8, 3);
  // what the last blasts brought down, along the foot of each step
  const rubble = [];
  for (let i = 0; i < 400 && rubble.length < PIT.rubble; i++) {
    const a = rnd() * 6.283,
      q = 0.4 + ((rnd() * 4) | 0) * 0.145 + rnd() * 0.05,
      x = cx + cos(a) * PIT.wide[0] * q,
      z = cz + sin(a) * PIT.wide[1] * q,
      s = 4 + rnd() ** 2 * 8;
    if (haul.some(([b, c]) => hypot(b - x, c - z) < 46)) continue;
    const y = H(x, z);
    rubble.push([x, y + s * 0.3, z, s, s * 0.85, s * 0.9, rnd() * 3]);
    solid(x, z, s * 1.6, s * 1.5, 0, y - 3, y + s * 1.1);
  }
  boxes3(rockM, rubble, new T.IcosahedronGeometry(1, 1));
  buildHut();
  raise();
  for (let i = 0; i < PIT.trucks.n; i++) buildTruck(i);
  for (let i = 0; i < PIT.blast.rocks; i++) {
    const size = 7 + rnd() * 6;
    solid(-7000 - i * 40, 200, size * 1.5, size * 1.5, 0, 0, size);
    const o = mesh(new T.IcosahedronGeometry(1, 1), rockM, [0, 0, 0], rnd() * 6, [
      size * 0.9,
      size * 0.8,
      size,
    ]);
    o.visible = false;
    loose.push({ o, size, s: solids.at(-1) });
  }
};
let was = 0;
const pitStep = dt => {
  if (!on) return;
  const gone = S.hut >= PIT.hut.hp;
  hut.rotation.z = gone ? 0.5 : 0;
  hut.position.y = H(...PIT.hut.at) - (gone ? 6 : 0);
  aerial.visible = !gone && game.time % 1.6 < 0.8;
  trucks.forEach((t, i) => drive(t, i, dt));
  // last game's rocks are cleared away
  if (S.time < was)
    for (const r of loose) {
      r.o.visible = false;
      leave(r.s);
      r.s.x = -7000;
      enter(r.s);
    }
  was = S.time;
  blastStep(dt);
};
// how fast a mech cools at the bottom, against how fast it does at the top
const oven = m => {
  if (!on || out(m.p.x, m.p.z) > 1) return 1;
  const { level } = MAP,
    deep = clamp((level - 8 - m.p.y) / (level - 8 - PIT.floor), 0, 1);
  if (deep > 0.8 && m === game.me && !m.baked) note('It is an oven down here');
  m.baked = deep > 0.8;
  return lerp(1, PIT.oven, deep);
};
// drawn on the map: rows of x, z, width, depth, and a colour
const pitMap = () =>
  !on
    ? []
    : [
        [PIT.rail - 7, 100, 18, MAP.edge * 2.2, '#5b4636'],
        [-292, -385, 42, 48, '#4a4a46'],
        [...PIT.hut.at, 20, 20, '#4a4a46'],
        [150, 480, 56, 18, '#8d8a86'],
      ];
// what moves on it: the trucks, and where the next blast will be
const pitMarks = (mc, X, Y, k) => {
  if (!on) return;
  mc.fillStyle = '#8a5a1c';
  for (const t of trucks) {
    mc.save();
    mc.translate(X(t.g.position.x), Y(t.g.position.z));
    mc.rotate(-t.way);
    mc.fillRect(-4, -6, 8, 12);
    mc.restore();
  }
  if (!blast.at || game.time % 0.6 > 0.35) return;
  mc.strokeStyle = '#cf4d76';
  mc.lineWidth = 2.5;
  mc.beginPath();
  mc.arc(X(blast.at[0]), Y(blast.at[1]), Math.max(7, PIT.blast.reach * k), 0, 7);
  mc.stroke();
};

export { blast, buildPit, oven, pitMap, pitMarks, pitStep, trucks };
