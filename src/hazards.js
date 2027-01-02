// What a fight does to bridges and fuel tanks, and what they do back.
import { R1, V, clamp, dice } from './core.js';
import { BLAST, FRONT, FUEL, SPAN } from './balance.js';
import { craters, dig } from './craters.js';
import { game, mechs, note } from './state.js';
import { MAP } from './maps.js';
import { G, drowned, terrain } from './geography.js';
import { enter, leave, near } from './collision.js';
import { STEEL, boom, emit, fire, fling, smoke, soot, splash } from './effects.js';
import { hitSolid } from './demolition.js';
import { blastLamps } from './streets.js';
import { blastTrees } from './trees.js';
import { hurt } from './damage.js';
import { snd } from './sound.js';
import { mineStep, relay, setOff } from './mines.js';
import { hush, shellStep } from './shells.js';
import { onSpan, showTank, spans, tanks } from './works.js';
import { collapseStep, lostRoad, raise } from './collapse.js';

/* ---------- bridges ---------- */
// what is on its way down. half: metres from its middle within which it hits somebody. hit: who it has hit already. rest:
// how far above the ground its middle ends up. big: it throws up water along its whole length
const dropping = [];
const tumble = (o, { spin, half = 23, hit = new Set(), rest = 0.6, big = 0 }) =>
  dropping.push({ o, half, hit, rest, big, r: spin, v: 0 });
const riders = k =>
  mechs.filter(m => {
    if (!m.alive || m.air) return false;
    const q = onSpan(m.p.x, m.p.z);
    return q?.k === k && Math.abs(m.p.y - q.y) < 3;
  });
const drop = (k, by) => {
  if (k.dead) return;
  const on = riders(k);
  k.dead = true;
  k.hp = 0;
  for (const s of k.solids) {
    s.dead = true;
    leave(s);
  }
  tumble(k.o, { spin: R1() * 0.25, half: k.b.half, hit: new Set(on) });
  const { x, y, z } = k.o.position,
    deep = y - Math.max(0, terrain(x, z));
  for (const m of on) {
    m.air = true;
    m.vy = -2;
    for (const s of ['LL', 'RL'])
      hurt(m, s, clamp(deep * SPAN.fall, SPAN.least, SPAN.worst), by, false, 'bridge');
    if (m === game.me) note('The bridge gives way');
  }
  for (let i = 0; i < 12; i++) emit(smoke, x + R1() * 12, y + R1() * 3, z + R1() * 12, 7, 1, 2, 1.8, 2.4);
  fling(k.o.position, 14, 9, 0.5, STEEL);
  snd.boom(k.o.position, 1);
  snd.crack(k.o.position);
  lostRoad(k, by);
};
const strike = (k, d, by) => {
  if (!k.dead && (k.hp -= d) <= 0) (k.fall ?? drop)(k, by);
};
const spanStep = dt => {
  collapseStep(dt);
  for (const b of spans) {
    if (!b.limit) continue;
    // too much on any one section, for too long
    let worst = null;
    for (const m of mechs) {
      if (!m.alive || m.air) continue;
      const q = onSpan(m.p.x, m.p.z);
      if (q?.k.b !== b || !q.k.hp || Math.abs(m.p.y - q.y) > 3) continue;
      const t = riders(q.k).reduce((n, o) => n + o.K.t, 0);
      if (t > b.limit) worst = q.k;
    }
    if (worst) {
      if (!b.strain) {
        snd.creak(worst.o.position);
        if (riders(worst).includes(game.me)) note('The bridge is cracking');
      }
      b.strain += dt;
      if (dice() < dt * 14)
        emit(
          smoke,
          worst.o.position.x + R1() * 7,
          worst.o.position.y - 1,
          worst.o.position.z + R1() * 7,
          1,
          -3,
          0.5,
          1,
          0.8,
        );
      if (b.strain > SPAN.hold) {
        b.strain = 0;
        drop(worst);
      }
    } else b.strain = Math.max(0, b.strain - dt);
    // fair warning
    const { me } = game,
      far = Math.hypot(me.p.x - b.at[0], me.p.z - b.at[1]) - (b.secs.at(-1).s1 - b.secs[0].s0) / 2;
    if (far > 60) b.told = false;
    else if (!b.told && far < 30 && b.secs.some(k => k.hp > 0)) {
      b.told = true;
      note(
        me.K.t > b.limit
          ? `The bridge holds ${b.limit} t. You weigh ${me.K.t} t`
          : `The bridge holds ${b.limit} t. You can cross`,
      );
    }
  }
  for (let i = dropping.length - 1; i >= 0; i--) {
    const f = dropping[i],
      { o } = f,
      { x, z } = o.position,
      bed = terrain(x, z) + f.rest,
      wet = drowned(x, z);
    f.v += 30 * MAP.grav * dt;
    const was = o.position.y;
    o.position.y -= f.v * dt;
    o.rotateX(f.r * dt);
    o.rotateZ(f.r * 0.6 * dt);
    if (wet && !f.wet && o.position.y <= Math.max(G.sea, bed) + 0.5) {
      f.wet = true;
      f.v *= 0.35;
      splash(x, z, 5);
      if (f.big) for (let q = 0; q < 6; q++) splash(x + R1() * 24, z + R1() * 24, 4);
      snd.deep(o.position);
    }
    // whoever is underneath
    for (const m of mechs)
      if (
        m.alive &&
        !f.hit.has(m) &&
        Math.hypot(m.p.x - x, m.p.z - z) < f.half + 4 &&
        o.position.y < m.p.y + 14 * m.K.sc &&
        was > m.p.y
      ) {
        f.hit.add(m);
        for (const s of ['CT', 'LT', 'RT']) hurt(m, s, SPAN.crush, null, false, 'bridge');
        if (m === game.me) note('The bridge came down on you');
      }
    if (o.position.y > bed) continue;
    o.position.y = bed;
    if (!wet)
      for (let q = 0; q < 8; q++) emit(smoke, x + R1() * 9, bed + 1, z + R1() * 9, 12, 2, 2, 1.8, 2.6);
    dropping.splice(i, 1);
  }
};

/* ---------- blasts ---------- */
// what a big one does to everybody and everything near it, whoever set it off. D: reach, dmg, heat, walls and trees, as
// in FUEL. True if you were in it
const shock = (t, D, by, skip) => {
  let mine = false;
  for (const m of mechs) {
    const d = Math.hypot(m.p.x - t.x, m.p.z - t.z) - 3 * m.K.sc;
    if (!m.alive || d > D.reach) continue;
    const k = 1 - Math.max(0, d) / D.reach;
    for (const q of m.still ? ['CT'] : ['LL', 'RL', 'LT', 'RT', 'CT'])
      hurt(m, q, D.dmg * k * (q === 'CT' ? 0.7 : 1), by, false, D.how ?? 'fuel');
    m.v *= 0.4;
    if (m !== game.me) continue;
    m.heat = Math.min(99, m.heat + D.heat * k);
    mine = true;
  }
  blastLamps(V(t.x, t.y ?? terrain(t.x, t.z), t.z));
  blastTrees(V(t.x, (t.y ?? terrain(t.x, t.z)) + 2, t.z), D.trees, 'missile');
  for (const o of [...near(t.x, t.z)]) {
    const d = Math.hypot(o.x - t.x, o.z - t.z);
    if (o !== skip && !o.dead && d < D.reach)
      hitSolid(o, D.walls * (1 - d / D.reach), V(o.x - t.x, 0, o.z - t.z), by);
  }
  setOff(t, D.reach * 0.5, by);
  return mine;
};
/* ---------- fuel ---------- */
const lit = [];
// one goes up a moment after another, so a group rolls rather than bangs
const light = (s, by) => {
  if (s.dead) return;
  s.dead = true;
  lit.push({ s, by, t: 0.04 + (lit.length ? FUEL.chain * (0.6 + dice() * 0.8) : 0) });
};
const blow = (s, by) => {
  const t = tanks[s.ref],
    p = V(t.x, t.y + 2, t.z);
  showTank(s.ref, false);
  leave(s);
  boom(p, FUEL.size);
  boom(V(t.x, t.y + 9, t.z), FUEL.size * 0.5);
  for (let i = 0; i < 16; i++) {
    const a = dice() * 6.283,
      q = emit(fire, t.x, t.y + 3, t.z, 2, 16 + dice() * 14, 1.5, 1.1, 3);
    q.vx = Math.cos(a) * 14;
    q.vz = Math.sin(a) * 14;
    if (i % 2) emit(soot, t.x + R1() * 5, t.y + 6, t.z + R1() * 5, 4, 13, 2.4, 4, 2.4);
  }
  fling(p, 22, 24, 0.6, STEEL, 0.5);
  snd.boom(p, 1.7);
  game.shake = Math.max(game.shake, clamp(1.2 - p.distanceTo(game.pos) / 150, 0, 1));
  if (shock(t, FUEL, by, s)) note('Fuel tank. Keep clear of them');
};
const fuelStep = dt => {
  for (let i = lit.length - 1; i >= 0; i--)
    if ((lit[i].t -= dt) <= 0) {
      const [{ s, by }] = lit.splice(i, 1);
      blow(s, by);
    }
};

const hazardStep = dt => {
  spanStep(dt);
  fuelStep(dt);
  mineStep(dt);
  shellStep(dt);
};
// broken ground was broken before you came. The same holes each time, and none of them smoking
const scar = () => {
  if (MAP.id !== 'front') return;
  const [from, to] = FRONT.wide;
  for (let i = 0; i < FRONT.scars; i++) {
    const k = (i * 0.618) % 1,
      x = from + k * (to - from),
      z = -260 + ((i * 0.377) % 1) * 1130;
    if (Math.hypot(x - MAP.start[0], z - MAP.start[1]) < 50) continue;
    dig(x, z, 3.5 + ((i * 7) % 6));
  }
  for (const c of craters) c.t = BLAST.smoulder;
};
// everything as it was, for a new game
const rebuild = () => {
  dropping.length = lit.length = 0;
  relay();
  scar();
  hush();
  for (const b of spans) {
    b.strain = 0;
    b.told = false;
    for (const k of b.secs) {
      k.hp = k.full;
      if (!k.dead) continue;
      k.dead = false;
      k.o.position.copy(k.home[0]);
      k.o.quaternion.copy(k.home[1]);
      for (const s of k.solids) {
        s.dead = false;
        enter(s);
      }
    }
  }
  raise();
  tanks.forEach((t, i) => {
    t.s.hp = FUEL.hp;
    if (!t.s.dead) return;
    t.s.dead = false;
    enter(t.s);
    showTank(i, true);
  });
};

export { drop, hazardStep, light as igniteFuel, rebuild, shock, strike, tumble };
