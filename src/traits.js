// What is special about a mech and about whoever drives it: a good thing and a bad one each, and what they have been
// through since. The lists are in balance.js, and say what the names there mean. Everything else asks `share` how much of
// the usual something is for a mech just now, or `total` for what is added up.
import { SUMS, MECH_QUIRK, KIND, QUIRKS, WP, YOU } from './balance.js';
import { wrap } from './core.js';
import { MAP } from './maps.js';
import { overSea } from './geography.js';
import { S, game, mechs, ours } from './state.js';

// what lies around, and the weather. loop.js says what these are: this file is loaded before any of them
const world = {};
const gap = (a, b) => Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z);
// kept for a moment: these look round a mech, and are asked for in every frame
const lately = (m, k, every, f) => {
  const q = ((m.lately ??= {})[k] ??= { t: -1, v: false });
  if (game.time >= q.t || game.time < q.t - every) Object.assign(q, { t: game.time + every, v: f() });
  return q.v;
};
const armour = m => {
  let a = 0,
    b = 0;
  for (const s in m.max) {
    a += Math.max(0, m.hp[s]);
    b += m.max[s];
  }
  return b ? a / b : 1;
};
// how far round to the side of it somebody stands: 0 in front, and half a turn behind
const round = (m, o) => Math.abs(wrap(Math.atan2(m.p.x - o.p.x, m.p.z - o.p.z) - m.yaw));
const leg = c => c.sec?.[1] === 'L';
// m: whose it is. c: what is known about the moment: `o` the other one, `sec` what was hit, `w` the gun. n: the number
// behind the colon
const WHEN = {
  run: m => Math.abs(m.v) > m.K.spd * YOU.running,
  still: m => Math.abs(m.v) < 1 && !m.air,
  moving: m => Math.abs(m.v) > 2 || m.air,
  straight: m => m.v > 1 && Math.abs(m.turning ?? 0) < 0.1,
  air: m => !!m.air,
  uphill: m => m.rise > 0.12,
  wading: m => overSea(m.p) < -2,
  low: (m, c, n) => armour(m) < n,
  leg: (m, c) => leg(c),
  head: (m, c) => c.sec === 'HD',
  torso: (m, c) => c.sec === 'LT' || c.sec === 'RT',
  front: (m, c) => !!c.o && round(m, c.o) < 0.9,
  side: (m, c) => !!c.o && Math.abs(round(m, c.o) - Math.PI / 2) < 0.67,
  back: (m, c) => !!c.o && round(m, c.o) > 2.24,
  landed: (m, c, n) => game.time - (m.down ?? -99) < n,
  leglanded: (m, c, n) => leg(c) && game.time - (m.down ?? -99) < n,
  near: (m, c, n) => !!c.o && gap(m, c.o) < n,
  far: (m, c, n) => !!c.o && gap(m, c.o) > n,
  gun: (m, c, n, l) => l.includes(c.w) || l.includes(WP[c.w]?.of),
  flyer: (m, c) => !!c.o && (!!c.o.drone || c.o.kind === 'fox'),
  giant: (m, c) => !!c.o?.boss,
  marked: (m, c) => !!c.o && (c.o === S.order?.tgt || c.o === S.tgt),
  grudge: (m, c) => !!m.grudge && c.o?.rival?.id === m.grudge,
  first: m => !m.fired1,
  unseen: (m, c) => !!c.o && !c.o.boss && !(c.o.ai?.mem > 0 && c.o.ai.foe === m),
  jamming: m => !!m.jamOn,
  early: (m, c, n) => S.time < n,
  shocked: m => m.shock > game.time,
  startled: m => m.startled > game.time,
  alone: (m, c, n) => !mechs.some(o => o !== m && o.alive && ours(o) === ours(m) && gap(o, m) < n),
  full: () => mechs.filter(o => o.ally).length >= 4,
  mate: (m, c, n) => mechs.some(o => o.alive && o.pilot && o.pilot === m.chum && gap(o, m) < n),
  rough: () => world.weather.rain > 0.3 || world.weather.murk > 0.3,
  rain: () => world.weather.rain > 0.3,
  night: () => world.weather.night > 0.5,
  desert: () => !!MAP.dust && !MAP.under,
  glare: () =>
    !!MAP.dust &&
    !MAP.under &&
    world.weather.night < 0.3 &&
    world.weather.murk < 0.3 &&
    world.weather.rain < 0.3,
  dug: () => !!MAP.under || MAP.id === 'pit',
  high: m =>
    lately(m, 'high', 1, () => {
      const at = [0, 1.57, 3.14, 4.71].map(a =>
        world.terrain(m.p.x + Math.sin(a) * 150, m.p.z + Math.cos(a) * 150),
      );
      return m.p.y > Math.max(0, at.reduce((a, b) => a + b, 0) / 4) + 8;
    }),
  hemmed: m =>
    lately(
      m,
      'hemmed',
      0.5,
      () =>
        world.near(m.p.x, m.p.z).some(s => !s.dead && !s.deck && Math.hypot(s.x - m.p.x, s.z - m.p.z) < 30) ||
        world.treesNear(m.p.x, m.p.z).some(t => !t.down && Math.hypot(t.x - m.p.x, t.z - m.p.z) < 14),
    ),
};
// what has to be true when the shot is fired, and not when it hits
const FIRE = ['first', 'landed', 'unseen'];

const read = when => {
  const [name, more = ''] = when.split(':');
  return { name, n: +more, l: more.split(',') };
};
// by: whose doing it is, if it only counts while they are up, and near enough
const add = (m, list, by = null, within = Infinity) => {
  for (const [k, v, when] of list ?? [])
    ((m.traits ??= {})[k] ??= []).push({ v, when: when && read(when), by, within });
};
const quirkOf = kind => MECH_QUIRK[kind] ?? MECH_QUIRK[KIND[kind]?.as];
// what any mech of this kind has, when it is built
const born = m => {
  m.traits = null;
  add(m, quirkOf(m.kind)?.do);
};
const holds = (q, m, c) => {
  if (q.by && !(q.by.alive && (q.within === Infinity || gap(q.by, m) < q.within))) return false;
  if (!q.when) return !c.fire;
  const at = FIRE.includes(q.when.name);
  return at === !!c.fire && WHEN[q.when.name](m, c, q.when.n, q.when.l);
};
const NOTHING = {};
const share = (m, k, c = NOTHING) => {
  const l = m?.traits?.[k];
  let n = 1;
  if (l) for (const q of l) if (holds(q, m, c)) n *= q.v;
  return n;
};
const total = (m, k, c = NOTHING) => {
  const l = m?.traits?.[k];
  let n = 0;
  if (l) for (const q of l) if (holds(q, m, c)) n += q.v;
  return n;
};
// the same from lists alone, for the company's books: only what always holds
const always = (k, ...lists) =>
  lists
    .flatMap(l => l ?? [])
    .filter(q => q[0] === k && !q[2])
    .reduce((a, q) => (SUMS.includes(k) ? a + q[1] : a * q[1]), SUMS.includes(k) ? 0 : 1);
// something went up close to somebody who minds
const shake = p => {
  for (const m of mechs)
    if (m.traits?.stray && m.alive && Math.hypot(m.p.x - p.x, m.p.z - p.z) < QUIRKS.shock.near)
      m.shock = game.time + QUIRKS.shock.for;
};

export { WHEN, add as giveTraits, always, born, quirkOf, shake, share as trait, total as traits, world };
