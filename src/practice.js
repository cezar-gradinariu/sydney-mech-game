// Practice at Holsworthy: shooting at old mechs at set distances, two drills against Nan's clock, and a mock fight against
// your own spare mechs. Nothing that happens here is carried home: how it gets on the board and what it is worth to the
// campaign is in holsworthy.js, the place itself in range.js, and the numbers are PRACTICE in balance.js.
import { dice } from './core.js';
import { PRACTICE } from './balance.js';
import { S, game, mechs, note } from './state.js';
import { terrain } from './geography.js';
import { free } from './mechs.js';
import { send } from './waves.js';
import { say } from './radio.js';

const sum = o => Object.values(o).reduce((a, b) => a + b, 0),
  left = m => Math.min(sum(m.hp) / sum(m.max), m.hp.CT / m.max.CT),
  pct = n => `${Math.max(0, Math.round(n * 100))}%`,
  secs = n => `${n.toFixed(1)} s`;
let Q = null;
const clearPractice = () => (Q = S.practised = null);

/* ---------- targets ---------- */
// an old mech with its engine out, standing where it was put
const put = (x, z, armour, k = PRACTICE.old[(dice() * PRACTICE.old.length) | 0]) => {
  const m = send(k, x, z, armour);
  m.at = [x, z, m.yaw];
  hold(m);
  return m;
};
const hold = m => {
  const [x, z, yaw] = m.at;
  m.p.set(x, terrain(x, z), z);
  Object.assign(m, { v: 0, yaw, ty: yaw, off: 1e9, leave: true });
  m.ai.calm = 1e9;
};
// taken off the field, before it comes to rest as a wreck
const away = m => {
  const i = mechs.indexOf(m);
  if (i < 0) return;
  if (S.tgt === m) S.tgt = null;
  free(m);
  mechs.splice(i, 1);
};

/* ---------- the range ---------- */
const shootStep = dt => {
  const P = PRACTICE.shoot;
  if (!Q) {
    Q = { marks: P.at.map(([d, x]) => ({ d, x, m: null, t: 0, took: null, back: 0 })) };
    say('ctl', 'Range is clear. Nothing out there shoots back. Take your time, lad.', 2, 'range', 5, 8);
  }
  for (const q of Q.marks) {
    if (!q.m) {
      if ((q.back -= dt) <= 0) q.m = put(q.x, PRACTICE.line - q.d, P.armour);
      continue;
    }
    if (q.m.alive) {
      hold(q.m);
      q.m.track = 9;
      if (left(q.m) < 1) q.t += dt;
      continue;
    }
    if (!q.fell) {
      q.fell = P.back;
      q.took = q.t;
      note(`${q.d} m: down ${secs(q.t)} after the first hit`);
    } else if ((q.fell -= dt) <= 0) {
      away(q.m);
      Object.assign(q, { m: null, t: 0, fell: 0, back: 0 });
    }
  }
};
const shootAims = () =>
  (Q?.marks ?? []).map(q => [
    `${q.d} m: ${q.m?.alive ? `${pct(left(q.m))} armour` : 'down'}${q.took == null ? '' : `, last time in ${secs(q.took)}`}`,
    q.took == null ? 'keep' : 'done',
  ]);
const shootWords = () => [
  'The range',
  `${(Q?.marks ?? []).filter(q => q.took != null).length} of ${PRACTICE.shoot.at.length} distances done`,
];

/* ---------- Nan's clock ---------- */
// one after another on the range, or all of them at once in the village
const COURSE = {
  drill: n => {
    const [near, far] = PRACTICE.drill.at;
    return [
      (dice() - 0.5) * PRACTICE.drill.wide,
      // near and far by turns, so that no one gun does for all of them
      PRACTICE.line - (near + ((far - near) * ((n * 2) % 5)) / 4),
    ];
  },
  village: n => {
    const [x, z] = PRACTICE.village.spots[n],
      [cx, cz] = PRACTICE.village.mid;
    return [cx + x, cz + z];
  },
};
const drillStep = (dt, kind) => {
  const P = PRACTICE[kind],
    spot = COURSE[kind];
  if (!Q) {
    Q = { kind, t: 0, down: 0, wait: P.ready, l: [], over: 0 };
    if (kind === 'village') Q.l = P.spots.map((_, i) => put(...spot(i), P.armour));
    say('ctl', 'Nan has her watch out. On your marks.', 2, 'drill', 5, 6);
  }
  if (Q.wait > 0) {
    const n = Math.ceil(Q.wait);
    if ((Q.wait -= dt) <= 0) note('Go!');
    else if (Math.ceil(Q.wait) !== n) note(`Nan starts the clock in ${n - 1}`);
    Q.l.forEach(hold);
    return;
  }
  if (Q.over) return;
  Q.t += dt;
  if (kind === 'drill' && !Q.l.some(m => m.alive) && Q.l.length < P.n) {
    const m = put(...spot(Q.l.length), P.armour);
    Q.l.push(m);
  }
  for (const m of Q.l) {
    if (!m.alive) continue;
    hold(m);
    // on the open range they can't be missed. In the village you have to look
    if (kind === 'drill') m.track = 9;
  }
  const down = Q.l.filter(m => !m.alive).length;
  if (down !== Q.down) {
    Q.down = down;
    if (down < P.n) note(`${down} of ${P.n}, ${secs(Q.t)}`);
  }
  if (down >= P.n || Q.t > P.most) {
    Q.over = 1;
    S.failed = down < P.n;
    note(S.failed ? 'Time’s up' : `All ${P.n} in ${secs(Q.t)}`);
    tell();
    S.fin = PRACTICE.watch;
  }
};
const drillWords = kind => [
  Q?.wait > 0 ? 'Get ready' : `${Q?.down ?? 0} of ${PRACTICE[kind].n} down`,
  `${secs(Q?.t ?? 0)}. Nan’s time is ${PRACTICE[kind].par} s`,
];
const drillAims = kind => [
  [
    `Knock down ${PRACTICE[kind].n} targets: ${Q?.down ?? 0}`,
    Q?.down >= PRACTICE[kind].n ? 'done' : Q?.over ? 'lost' : 'now',
  ],
  [
    `Beat Nan’s ${PRACTICE[kind].par} s`,
    Q?.t > PRACTICE[kind].par ? 'lost' : Q?.over ? 'done' : 'keep',
    'also',
  ],
];
const drillTale = () => `${Q?.down ?? 0} down in ${secs(Q?.t ?? 0)}.`;

/* ---------- a mock fight ---------- */
// whoever has had enough powers down and stands there
const out = m => {
  m.beat = true;
  Object.assign(m, { off: 1e9, v: 0 });
  if (m.ai) Object.assign(m.ai, { calm: 1e9 });
  if (!m.ally && m !== game.me) m.leave = true;
  note(m === game.me ? 'You’re out' : `${m.pilot ?? m.K.name} is out`);
};
const mockStep = () => {
  const P = PRACTICE.mock;
  if (!Q) {
    const a = game.me.yaw;
    Q = { over: 0, l: [] };
    (game.plan?.mock ?? []).forEach((q, i, all) => {
      const s = (i - (all.length - 1) / 2) * P.apart,
        m = q.put(
          game.pos.x - Math.sin(a) * P.far + Math.cos(a) * s,
          game.pos.z - Math.cos(a) * P.far - Math.sin(a) * s,
        );
      m.ai.skill = P.skill;
      Q.l.push(m);
    });
    say(
      'ctl',
      'Half charges, lads. Anybody knocked down to a third is out. Be nice to the paint.',
      2,
      'mock',
      5,
      8,
    );
  }
  if (Q.over) return;
  for (const m of [game.me, ...mechs.filter(m => m.ally), ...Q.l])
    if (m.alive && !m.beat && left(m) < P.out) out(m);
  const won = Q.l.every(m => !m.alive || m.beat),
    lost = game.me.beat;
  if (!won && !lost) return;
  Q.over = 1;
  S.failed = !won;
  tell();
  S.fin = PRACTICE.watch;
};
const mockLeft = () => (Q?.l ?? []).filter(m => m.alive && !m.beat).length;
const mockWords = () => ['Mock fight', `${mockLeft()} still in it`];
const mockAims = () => [
  [`Put them all out: ${mockLeft()} left`, Q && !mockLeft() ? 'done' : 'now'],
  ['Stay in it yourself', game.me.beat ? 'lost' : 'keep'],
];

// what it came to, for the campaign
const tell = () => {
  S.practised = { t: Q?.t, down: Q?.down, marks: Q?.marks?.map(({ d, took }) => [d, took]) };
};
// there is no need to wait for an airship
const goHome = () => {
  S.failed = !Q?.marks;
  tell();
  S.fin = 0.05;
};

export {
  clearPractice,
  drillAims,
  drillStep,
  drillTale,
  drillWords,
  goHome,
  mockAims,
  mockStep,
  mockWords,
  shootAims,
  shootStep,
  shootWords,
};
