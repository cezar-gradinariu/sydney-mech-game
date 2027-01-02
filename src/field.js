// What can be mended, and where. At Headquarters the workshop does everything. A faction that likes you has a workshop in
// each of its places, which does most things. Anywhere else there is only the Shearwater: plate to patch armour with, and
// a small locker of parts. The numbers are FIELD in balance.js. Nothing here draws anything (see base.js).
import { ATLAS, CLAIMS, COMPANY, FIELD, KIND, LEVEL, PLATE, SEC } from './balance.js';
import { clamp } from './core.js';
import { STORY } from './paper.js';
import { C, act, armourOf, mending, offers, pass, pay, part, save, whole, workdays } from './company.js';
import { cut, level } from './factions.js';
import { at, step } from './home.js';

const HQ = 'sydney';
/* ---------- where ---------- */
const moored = () => at() === HQ,
  // whose workshop there is at a place, if they like you enough to open it
  host = (place = at()) => {
    const f = ATLAS.holds[place];
    return place !== HQ && f && level(f) >= FIELD.friend.from ? f : null;
  },
  // a mission that won't wait goes by way of Headquarters, so nobody is stuck with wrecks when there is no time
  rush = () => !!C.d.going?.now || offers().some(m => m.now),
  // home, friend or field
  shopAt = () => (moored() || rush() ? 'home' : host() ? 'friend' : 'field');

/* ---------- plate ---------- */
const tidy = n => Math.round(n * 10) / 10,
  rack = () => FIELD.rack[step('hold')],
  // a campaign from before any of this has a full one
  stock = () => Math.min(C.d.plate ?? rack(), rack()),
  platePrice = t =>
    Math.round(
      t *
        FIELD.cost *
        (LEVEL[C.d.level] ?? LEVEL.normal).repair *
        (shopAt() === 'friend' ? FIELD.friend.price * cut(host()) : 1),
    );
// so many tonnes more, where there is somebody to buy it from
const load = (t = rack()) => {
  const n = tidy(Math.min(t, rack() - stock())),
    cost = platePrice(n);
  if (n <= 0 || shopAt() === 'field' || cost > C.d.money) return false;
  pay(-cost, `Plate: ${n} t`);
  C.d.plate = tidy(stock() + n);
  save();
  return true;
};

/* ---------- what is on board ---------- */
const size = o => Object.entries(o).reduce((a, [p, n]) => a + (p[0] === 'f' ? 0 : n), 0),
  lockers = () => FIELD.locker[step('hold')];
// the parts and pieces on the Shearwater. They are in the store as well, so what was sold is not here either
const aboard = () => {
  const l = (C.d.aboard ??= {});
  for (const p in l) {
    l[p] = Math.min(l[p], C.d.store[p] ?? 0);
    if (!l[p]) delete l[p];
  }
  return l;
};
const room = p => p[0] === 'f' || size(aboard()) < lockers();
const pack = p => {
  const l = aboard();
  if (!moored() || p[0] === 'f' || !room(p) || (C.d.store[p] ?? 0) <= (l[p] ?? 0)) return false;
  l[p] = (l[p] ?? 0) + 1;
  save();
  return true;
};
// back to the island, by road if need be
const unpack = p => {
  const l = aboard();
  if (!l[p]) return false;
  if (!--l[p]) delete l[p];
  save();
  return true;
};
// something out of the wrecks, which is in the store already. It stays on board if there is room, or goes home by road
const stow = p => {
  if (moored() || !room(p)) return false;
  const l = aboard();
  l[p] = (l[p] ?? 0) + 1;
  return true;
};
// what is left when everything new is put away: with friends, what doesn't fit goes home by road
const squeeze = l => {
  const o = { ...l };
  for (const p of Object.keys(o).reverse())
    while (p[0] !== 'f' && o[p] && size(o) > lockers()) if (!--o[p]) delete o[p];
  return o;
};
// pieces of wrecks on board, and the plate there is in each
const scraps = () =>
    Object.entries(aboard())
      .filter(([p]) => p[0] === 'f')
      .map(([p, n]) => ({ p, n, t: tidy(part(p).t * FIELD.yield) })),
  carve = p => {
    const q = scraps().find(o => o.p === p);
    if (!q || stock() >= rack()) return false;
    unpack(p);
    if (!--C.d.store[p]) delete C.d.store[p];
    C.d.plate = tidy(Math.min(rack(), stock() + q.t));
    save();
    return true;
  };

/* ---------- mending ---------- */
// what can be done for a mech here, or nothing. hp: how it would be afterwards. cost: money, plate: tonnes off the rack,
// days: in the workshop. short: there isn't plate enough for all of it. whole: nothing is left to do after that. have: the
// plate there is to do it with, when others have had some already
const mendable = (m, have = stock()) => {
  const ws = shopAt(),
    gone = m.hp.CT <= 0;
  if (m.loan || !mending(m)) return null;
  if (ws === 'home')
    return { ws, hp: whole(), cost: mending(m), plate: 0, days: workdays(m), whole: true, short: false };
  if (gone) return null;
  const patch = FIELD.patch[step('bay')],
    to = ws === 'friend' ? Math.max(FIELD.friend.to, patch) : patch,
    aim = Object.fromEntries(
      SEC.map(s => [s, m.hp[s] >= to || (m.hp[s] <= 0 && ws === 'field') ? m.hp[s] : to]),
    );
  if (SEC.every(s => aim[s] === m.hp[s])) return null;
  const all = hp => SEC.every(s => hp[s] >= 1);
  if (ws === 'friend') {
    const after = { ...m, hp: aim };
    return {
      ws,
      hp: aim,
      cost: Math.max(1, Math.round((mending(m) - mending(after)) * FIELD.friend.price * cut(host()))),
      plate: 0,
      days: Math.max(0, workdays(m) - workdays(after)),
      whole: all(aim),
      short: false,
    };
  }
  const full = armourOf(m),
    need = SEC.reduce((a, s) => a + ((aim[s] - m.hp[s]) * full[s]) / PLATE.perTonne, 0),
    k = Math.min(1, have / need),
    hp = Object.fromEntries(SEC.map(s => [s, m.hp[s] + (aim[s] - m.hp[s]) * k]));
  return {
    ws,
    hp,
    cost: 0,
    plate: k < 1 ? have : Math.min(have, Math.max(0.1, tidy(need))),
    days: 0,
    whole: all(hp),
    short: k < 1,
  };
};
// uses the plate that a patch takes
const spend = t => {
  C.d.plate = tidy(Math.max(0, stock() - t));
};

/* ---------- the way home ---------- */
const flight = () => {
  const [a, b] = [ATLAS.at[at()], ATLAS.at[HQ]];
  if (moored() || !a) return 0;
  const n = clamp(Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / FIELD.home.deg), 1, FIELD.home.most);
  return (
    Math.max(1, n - (n >= FIELD.home.engine[step('engine')] ? 1 : 0)) +
    (C.d.flags.cutOff && act() < STORY.acts ? CLAIMS.detour : 0)
  );
};
// whoever comes home has everything unloaded but the locker
const moor = () => {
  const l = aboard();
  for (const p in l) if (p[0] === 'f') delete l[p];
};
// always possible, even with nothing in the bank
const flyHome = () => {
  const n = flight();
  if (!n || C.d.going || C.d.result || C.d.over) return false;
  C.d.at = HQ;
  pass(n);
  moor();
  save();
  return true;
};
// a day goes by with nothing done, for what a day costs. A job you have taken waits as well, but not one that can't
const waitDay = () => {
  if (C.d.going?.dare || C.d.going?.now || C.d.result || C.d.over || offers().some(m => m.now)) return false;
  pass(1);
  save();
  return true;
};

export {
  aboard,
  carve,
  mendable,
  flight,
  flyHome,
  host,
  load as loadPlate,
  lockers,
  moor,
  moored,
  pack,
  platePrice,
  rack,
  rush,
  scraps,
  shopAt,
  size as stowed,
  spend,
  squeeze,
  stock as plates,
  stow,
  unpack,
  waitDay,
};
