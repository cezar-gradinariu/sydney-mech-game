// Headquarters and the airship: what is built, what is being built, what it does, and how long a job takes from where
// the airship is. Nothing here draws anything (see base.js). The numbers are HOME in balance.js, the words ROOMS in
// paper.js.
import { CLAIMS, CREW, FIELD, HOME, LAB, PLACE } from './balance.js';
import { STORY } from './paper.js';
import { MAP } from './maps.js';
import { C, act, pay, save } from './company.js';
import { ground } from './land.js';

const ALL = { ...HOME.rooms, ...HOME.ship, ...HOME.fun };
const state = () => (C.d.home ??= { lv: {}, job: null, until: 0 });
const step = k => state().lv[k] ?? 0,
  // what a room does now, or would after `n` steps
  worth = (k, n = step(k)) => ALL[k].k[n];
// what the next step takes, or nothing when there isn't one
const plan = k => {
  const n = step(k);
  return n < ALL[k].cost.length ? { cost: ALL[k].cost[n], days: ALL[k].days[n] } : null;
};
const raise = k => {
  const q = plan(k);
  if (!q || !ground(k) || state().job || q.cost > C.d.money) return false;
  pay(-q.cost, `Building: ${STORY.rooms[k].n.toLowerCase()}`);
  Object.assign(state(), { job: k, from: C.d.day, until: C.d.day + q.days });
  save();
  return true;
};
// after some days have gone by
const builders = () => {
  const H = state();
  if (!H.job || C.d.day < H.until) return;
  H.lv[H.job] = step(H.job) + 1;
  H.done = H.job;
  H.job = null;
};

/* ---------- what follows from it ---------- */
const mates = () => CREW.most + worth('bunks'),
  classes = () => CREW.train.places + worth('hall'),
  protoCost = k => Math.round((LAB[k].cost * worth('lab')) / 5) * 5,
  protoDays = k => Math.max(1, LAB[k].days - step('lab'));
// where the airship is: the last place it took you to
const at = () => (PLACE[C.d.at] ? C.d.at : MAP.id);
// days a job takes, there and back
const trip = J =>
  Math.max(1, J.days - (J.place === at() ? HOME.near : 0) - (J.days >= worth('engine') ? 1 : 0)) +
  // with the bridge down, everything goes the long way round until it is mended
  (C.d.flags.cutOff && act() < STORY.acts && J.place !== 'sydney' ? CLAIMS.detour : 0);

// how the airship looks. ups: what has been built on it, which shows from the first step. mended: how often the bag was
// seen to, which is done along with every second step. Outside the campaign it is as old as on the first day
const outfit = () => {
  const l = C.on && C.d ? Object.keys(HOME.ship) : [];
  return { ups: l.filter(step), mended: l.filter(k => step(k) > 1).length };
};

/* ---------- in words ---------- */
const pct = n => `${Math.round(Math.abs(n) * 100)}%`,
  some = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const SAID = {
  shop: v => [pct(1 - v)],
  hall: v => [some(v, 'more pilot'), some(v, 'day')],
  bunks: v => [some(v, 'more pilot')],
  ward: (v, n) => [some(v, 'day'), some(n, 'day')],
  radio: v => [some(v, 'more odd job')],
  lab: (v, n) => [pct(1 - v), some(n, 'day')],
  store: (v, n) => [pct(v), some(n, 'more kind of gun', 'more kinds of gun')],
  engine: v => [some(v, 'day')],
  hoist: v => [`${v[1]} metres`, some(v[0], 'second')],
  bay: (v, n) => [pct(v), pct(FIELD.patch[n])],
  hold: (v, n) => [some(v, 'more thing'), FIELD.rack[n], FIELD.locker[n]],
  berth: v => [pct(1 - v)],
  lift: v => [`${v} tonnes`],
  rods: v => [some(v, 'more fight')],
  boats: v => [v],
  swim: v => [some(v, 'day')],
  gym: v => [some(v, 'day')],
};
// what a room does after so many steps
const does = (k, n) => {
  const l = SAID[k](worth(k, n), n);
  return STORY.rooms[k].does.replace(/#/g, () => l.shift());
};

export {
  at,
  builders,
  classes,
  does,
  mates,
  outfit,
  plan,
  protoCost,
  protoDays,
  raise,
  state,
  step,
  trip,
  worth,
};
