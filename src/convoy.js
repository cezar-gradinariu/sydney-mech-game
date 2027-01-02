// The escort mission: ferries that need you beside them, and the ambushes waiting on their way.
import * as T from 'three';
import { R1, V, clamp, lerp, dice } from './core.js';
import { CONVOY, SILT } from './balance.js';
import { stir } from './silt.js';
import { S, game, mechs, note, title } from './state.js';
import { G } from './geography.js';
import { bob } from './ink.js';
import { ferries } from './landmarks.js';
import { STEEL, boom, emit, fire, fling, soot, splash } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { send } from './waves.js';
import { muster, strength } from './squad.js';
import { moment } from './rivals.js';
import { mission } from './missions.js';

// where they go, and how far along it each of them is
let way = null,
  L = 0,
  fleet = [],
  next = 0,
  held = false;
const at = s => way.getPointAt(clamp(s / L, 0, 1)),
  heading = s => way.getTangentAt(clamp(s / L, 0, 1));
const afloat = () => fleet.filter(m => m.alive && !m.home),
  through = () => fleet.filter(m => m.home).length,
  // the one in front
  lead = () => afloat().sort((a, b) => b.s - a.s)[0];

// enough of a mech for shots, enemies and falling things. It has no guns and no legs, only a hull
const ship = (f, i, hull) => {
  const m = {
    ship: true,
    kind: 'ferry',
    K: { name: 'Ferry', t: 0, sc: 2.3, spd: 0, slots: [] },
    f,
    root: new T.Group(),
    disc: new T.Object3D(),
    p: V(0, 0, 0),
    s: CONVOY.lead - i * CONVOY.gap,
    yaw: 0,
    ty: 0,
    v: 0,
    vy: 0,
    air: false,
    heat: 0,
    cd: {},
    cm: 'none',
    sl: {},
    arms: {},
    pods: {},
    legs: [],
    hp: { CT: hull },
    max: { CT: hull },
    alive: true,
    hs: [0, 8, -8, 16, -16].map(o => ({ sec: 'CT', o, r: 6.5, w: V(0, 0, 0) })),
  };
  f.held = m;
  mechs.push(m);
  return m;
};
const sail = (m, dt) => {
  const p = at(m.s),
    d = heading(m.s);
  // past the end it carries on the way it was going
  if (m.s > L) p.addScaledVector(d, m.s - L);
  m.yaw = Math.atan2(-d.x, -d.z);
  m.p.set(p.x, Math.max(G.sea, bob(p.x, p.z, 0.3)), p.z);
  const { g } = m.f,
    went = Math.hypot(m.p.x - g.position.x, m.p.z - g.position.z),
    [r, silt, foam] = SILT.ship;
  // its wake
  if (went < 20) stir(p.x - d.x * 12, p.z - d.z * 12, r, silt * went, foam * went);
  g.position.copy(m.p);
  g.rotation.set(0, m.yaw, 0);
  if (!m.alive) {
    // over on its side, and down
    m.die += dt;
    const k = clamp(m.die / CONVOY.sink, 0, 1);
    g.rotation.set(0.25 * k, m.yaw, 0.9 * k * m.lean);
    g.position.y = m.p.y - 22 * k * k;
    if (k < 0.8 && dice() < dt * 8) {
      emit(soot, p.x + R1() * 8, 6, p.z + R1() * 8, 2, 9, 2.4, 3.6, 2);
      splash(p.x + R1() * 9, p.z + R1() * 9, 1.6);
    }
    if (k >= 1) g.visible = false;
    return;
  }
  for (const h of m.hs) h.w.set(p.x + d.x * h.o, m.p.y + 5, p.z + d.z * h.o);
  const hp = m.hp.CT / m.max.CT;
  if (hp < 0.7 && dice() < dt * 5 * (1.1 - hp))
    emit(soot, p.x + R1() * 5, 11, p.z + R1() * 5, 1.5, 7, 1.6, 3, 2);
  if (hp < 0.35 && dice() < dt * 9) emit(fire, p.x + R1() * 4, 11, p.z + R1() * 4, 1.5, 5, 1.2, 0.7, 2);
};
const hitShip = (m, d) => {
  const was = m.hp.CT;
  m.hp.CT = Math.max(0, was - d);
  const half = m.max.CT / 2;
  if (was > half && m.hp.CT <= half) {
    note('Ferry badly hit');
    say('ctl', 'One of the ferries is burning. Get them off it!', 2, 'burning', 20);
  }
  if (m.hp.CT > 0) return;
  m.alive = false;
  m.die = 0;
  m.lean = dice() < 0.5 ? 1 : -1;
  boom(V(m.p.x, 7, m.p.z), 3.4);
  fling(V(m.p.x, 7, m.p.z), 24, 17, 0.5, STEEL, 0.3);
  snd.boom(m.p, 1.4);
  note('Ferry lost');
  if (fleet.filter(q => q.alive).length >= CONVOY.need) say('ctl', "We've lost a ferry.", 3, 'ferry', 1);
};
const begin = () => {
  held = true;
  way = new T.CatmullRomCurve3(CONVOY.way.map(([x, z]) => V(x, 0, z)));
  L = way.getLength();
  // more of them come for a squad, so the hulls take more
  const hull = Math.round(CONVOY.hp * (1 + (strength() - 1) * CONVOY.each));
  fleet = ferries.map((f, i) => ship(f, i, hull));
  for (const m of fleet) sail(m, 0);
  moment('start');
  title('Escort', 'Get the ferries to the heads');
  snd.horn();
  say('ctl', 'Four ferries, full of families. See them safe tae the heads.', 2, 'convoy', 1, 12);
};
// a group waiting ahead, on both sides of the way
const ambush = (line, s) => {
  const { f, armour } = muster(line);
  f.forEach((k, i) => {
    const p = at(s + CONVOY.ahead + i * 14),
      d = heading(s + CONVOY.ahead),
      side = (i % 2 ? 1 : -1) * (CONVOY.wide + dice() * 40),
      m = send(k, p.x - d.z * side, p.z + d.x * side, armour);
    // every other one goes for the ferries, whatever you do
    if (i % 2 === 0) m.ai.prey = afloat;
  });
  snd.horn();
  note('Ambush ahead');
  say('ctl', "They're after the ferries! Get between them!", 2, 'ambush', 40);
};
const convoyStep = dt => {
  if (!held) begin();
  const first = lead();
  if (first) {
    const far = Math.min(...afloat().map(m => Math.hypot(m.p.x - game.pos.x, m.p.z - game.pos.z))),
      stop = far > CONVOY.wait;
    if (stop && !S.fin && game.noteTime <= 0) note('The ferries are waiting for you');
    let ahead = 1e9;
    for (const m of [...fleet].sort((a, b) => b.s - a.s)) {
      if (!m.alive) {
        sail(m, dt);
        continue;
      }
      // never into the back of the one in front
      const want = m.home ? CONVOY.speed * 1.6 : stop || ahead - m.s < CONVOY.gap * 0.7 ? 0 : CONVOY.speed;
      m.v = lerp(m.v, want, 1 - Math.exp(-dt * 0.7));
      m.s += m.v * dt;
      ahead = m.s;
      sail(m, dt);
      if (m.s >= L && !m.home) {
        // out of the fight, but still on the water
        m.home = true;
        const i = mechs.indexOf(m);
        if (i > 0) mechs.splice(i, 1);
        note('A ferry is through');
      }
    }
    const G = (mission().groups ?? CONVOY.groups)[next];
    if (G && first.s > L * CONVOY.when[next]) {
      next++;
      ambush(G, first.s);
    }
  } else for (const m of fleet) if (!m.alive || m.home) sail(m, dt);
  if (S.fin) return;
  if (fleet.filter(m => m.alive).length < CONVOY.need) {
    S.failed = true;
    S.fin = 3;
  } else if (!afloat().length) {
    S.won = true;
    S.fin = 2.6;
  }
};
const clearConvoy = () => {
  for (const m of fleet) {
    m.f.held = null;
    m.f.g.visible = true;
    m.f.g.rotation.set(0, 0, 0);
  }
  fleet = [];
  held = false;
  next = 0;
};
/* ---------- on the panel ---------- */
const convoyWords = left => {
  const m = lead();
  return [
    m
      ? `Ferries: ${afloat().length + through()} of 4, ${Math.max(0, Math.round((L - m.s) / 10) * 10)} m to go`
      : 'Ferries',
    left.length ? `${left.length} hostile${left.length > 1 ? 's' : ''} about` : 'Nobody about',
  ];
};
const convoyAims = () => {
  if (!fleet.length) return [];
  const n = through(),
    { need } = CONVOY,
    sunk = fleet.filter(m => !m.alive).length;
  return [
    [
      `Get ${need} ferries through: ${Math.min(n, need)} of ${need}`,
      n >= need ? 'done' : fleet.length - sunk < need ? 'lost' : 'now',
    ],
    [
      `Get all ${fleet.length} through: ${n} of ${fleet.length}`,
      sunk ? 'lost' : n === fleet.length ? 'done' : 'now',
      'also',
    ],
  ];
};
const convoyGoal = () => {
  const m = lead();
  return m && Math.hypot(m.p.x - game.pos.x, m.p.z - game.pos.z) > 90 ? [m.p.x, m.p.z] : null;
};
const convoyMap = (mc, X, Y, cx, cy) => {
  if (!way) return;
  mc.strokeStyle = '#4c765799';
  mc.lineWidth = 3;
  mc.setLineDash([9, 8]);
  mc.beginPath();
  for (let s = 0; s <= L; s += 40) {
    const p = at(s);
    mc[s ? 'lineTo' : 'moveTo'](X(p.x), Y(p.z));
  }
  mc.stroke();
  mc.setLineDash([]);
  for (const m of afloat()) {
    mc.save();
    mc.translate(cx(m.p.x), cy(m.p.z));
    mc.rotate(-m.yaw);
    mc.beginPath();
    mc.moveTo(0, -17);
    mc.lineTo(8, -5);
    mc.lineTo(8, 14);
    mc.lineTo(-8, 14);
    mc.lineTo(-8, -5);
    mc.closePath();
    mc.lineWidth = 5;
    mc.strokeStyle = '#e0d7bf';
    mc.stroke();
    mc.fillStyle = '#dfe7de';
    mc.fill();
    // how much of the hull is left, filling from the stern
    mc.clip();
    mc.fillStyle = '#4c7657';
    const k = m.hp.CT / m.max.CT;
    mc.fillRect(-9, 14 - 31 * k, 18, 31 * k);
    mc.restore();
  }
};
const convoyTale = () => {
  const n = through();
  return `${n ? `${n} of 4 ferries` : 'No ferry'} got through.`;
};

export {
  convoyAims,
  through as convoyThrough,
  clearConvoy,
  convoyGoal,
  convoyMap,
  convoyStep,
  convoyTale,
  convoyWords,
  hitShip,
};
