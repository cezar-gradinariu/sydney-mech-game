// The campaign: the company's money, mechs and pilots, what it has been through, and saving all that. Nothing here
// draws anything (see base.js), and nothing here knows the story (see paper.js).
import { clamp, dice } from './core.js';
import {
  GALE,
  HABIT,
  SCARS,
  CLAIMS,
  COMPANY,
  CREW,
  FRAME,
  LAB,
  LEAVE,
  LEVEL,
  MERCY,
  PLACE,
  PUMPS,
  WET,
  RIVAL,
  SPELL,
  SQUAD,
  CM,
  ENGINE,
  KIND,
  MOD,
  ROLE,
  SEC,
  STIM,
  WP,
  STRANGERS,
} from './balance.js';
import { S, game, mechs } from './state.js';
import { STORY } from './paper.js';
import {
  BUILT,
  HG,
  MINE,
  SOLD,
  bare,
  crammed,
  fits2,
  plate,
  rejet,
  setMech,
  suits,
  unfit,
} from './hangar.js';
import { copy, fitRole, paste, trim } from './layouts.js';
import { WANT, phaseOn, settle, stormy, turn } from './weather.js';
import { reset, tape } from './waves.js';
import { craft, learnt, opens, share, sum } from './career.js';
import { dress } from './scars.js';
import { beaten } from './duel.js';
import { others, settlePractice } from './holsworthy.js';
import { dare, dareStep, settleDuel } from './dare.js';
import { supportBill } from './support.js';
import { deploy, fitted, getUsedTo, mates, roster } from './squad.js';
import { convoyThrough } from './convoy.js';
import { whole as tanksLeft } from './jungle.js';
import { wasTaught } from './lesson.js';
import { cripple } from './damage.js';
import { find, morePicks, smuggle, tinker, tougher, wages } from './deals.js';
import { ambush, cut, grudge, level, rate, remembered, shift } from './factions.js';
import { deeds } from './mercy.js';
import { hauled } from './haul.js';
import { report } from './gazette.js';
import { table } from './claims.js';
import { at, builders, trip, worth as built } from './home.js';
import { dues, landStep } from './land.js';
import { aboard, lockers, mendable, moor, moored, shopAt, spend, squeeze, stow, stowed } from './field.js';
import { away, fought, keen, leaveStep } from './leave.js';
import { abroad, backIn, out, secondStep } from './second.js';
import { renewed, stored } from './saves.js';
import { afterwards, rebuilt, risk, settleIn, shareOf, sumOf, temper, unwilling, wentOut } from './quirks.js';
import {
  breather,
  catchUp,
  comeAndGo,
  comeDown,
  freshFaces,
  flew,
  gain,
  heal,
  inFight,
  knows,
  pilot,
  ready,
  wounds,
} from './crew.js';

const KEY = 'sumi-mech-campaign',
  // a campaign of an older story, which can't go on in this one
  OLD = 'sumi-mech-campaign-old';
// on: the campaign is what is being played. d: everything that is saved
const C = { on: false, d: null };
const whole = () => Object.fromEntries(SEC.map(s => [s, 1]));
const mission = id => STORY.missions.find(m => m.id === id);
// is it so? A flag, `!flag` for one that isn't set, `a|b` for either, `pumps>=6` for a number, `chair:river` for somebody
// who would come to the table, or a list that all has to be so
const has = f => {
  if (!f) return true;
  if (Array.isArray(f)) return f.every(has);
  if (f.includes('|')) return f.split('|').some(has);
  if (f[0] === '!') return !has(f.slice(1));
  if (f.startsWith('chair:')) return table().includes(f.slice(6));
  const [, name, how, n] = /^(\w+)(>=|<)(\d+)$/.exec(f) ?? [];
  if (!name) return !!C.d.flags[f];
  const is = name === 'chairs' ? table().length : (C.d.flags[name] ?? 0);
  return how === '<' ? is < n : is >= n;
};

// the slip is on the bottom, unless it was yours by then
const sunk = () => has(['waterLost', '!paidOff']);
// somebody in the story. For some of them you find out later whose side they are on
const person = id => {
  const p = STORY.people[id];
  return typeof p.foe === 'string' ? { ...p, foe: has(p.foe) } : p;
};

/* ---------- saving ---------- */
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(C.d));
  } catch {}
};
// there is only one, so a new one can't begin before the old one is gone
const forget = () => {
  C.d = null;
  try {
    localStorage.removeItem(KEY);
  } catch {}
};
// what is wrong with a saved campaign, or nothing
const wrong = d => {
  if (!d || typeof d !== 'object' || !d.story) return 'This is not a saved campaign.';
  if (d.story !== STORY.id) return `This is a campaign of an older story, and can’t go on in ${STORY.n}.`;
  if (d.v !== 1) return 'This was saved by another version of the game.';
  const good =
    Number.isFinite(d.money) &&
    Number.isFinite(d.day) &&
    ['done', 'flags', 'store'].every(k => d[k] && typeof d[k] === 'object') &&
    ['mechs', 'pilots', 'yard', 'log'].every(k => Array.isArray(d[k])) &&
    d.mechs.length &&
    d.mechs.every(m => MINE.includes(m.k) && typeof m.fit === 'string' && SEC.every(s => m.hp?.[s] >= 0));
  return good ? '' : 'This saved campaign is damaged.';
};
// older saves could hold flares and the laser as one part
const unpair = () => {
  const { store, result } = C.d,
    n = store['c:both'];
  if (n) for (const p of single('c:both')) store[p] = (store[p] || 0) + n;
  delete store['c:both'];
  if (C.d.counter) C.d.counter = C.d.counter.flatMap(single);
  if (result?.salvage) result.salvage = result.salvage.flatMap(single);
};
// a gun where a mech has a claw now goes to the store, and the mech sheds armour if the claw is heavier
const disarm = () => {
  for (const m of [...C.d.mechs, ...C.d.yard]) {
    const all = JSON.parse(m.fit),
      lost = Object.keys(KIND[m.k].built ?? {}).filter(s => all[0][s]);
    if (!lost.length) continue;
    for (const s of lost) {
      const p = 'w:' + all[0][s];
      if (all[0][s] !== 'none' && C.d.mechs.includes(m) && !m.loan) C.d.store[p] = (C.d.store[p] || 0) + 1;
      delete all[0][s];
    }
    m.fit = fitted({ ...m, fit: JSON.stringify(all) }, k => {
      trim(k);
      return copy(k);
    });
  }
};
// a Missile storm only goes on a shoulder now. One in an arm changes places with the gun up there, or goes to the store
const shoulder = () => {
  for (const m of [...C.d.mechs, ...C.d.yard]) {
    const all = JSON.parse(m.fit),
      lo = all[0];
    for (const arm of ['LA', 'RA'].filter(s => (WP[lo[s]]?.of ?? lo[s]) === 'swarm')) {
      const sl = ['LT', 'RT'].find(
          s => KIND[m.k].slots.includes(s) && fits2(arm, m.k).includes(lo[s] ?? 'none'),
        ),
        moved = sl && JSON.stringify([{ ...lo, [arm]: lo[sl] ?? 'none', [sl]: lo[arm] }, ...all.slice(1)]);
      if (moved && !fitted({ ...m, fit: moved }, k => crammed(k))) {
        m.fit = moved;
        break;
      }
      const p = 'w:' + lo[arm];
      if (C.d.mechs.includes(m) && !m.loan) C.d.store[p] = (C.d.store[p] || 0) + 1;
      lo[arm] = 'none';
      m.fit = JSON.stringify(all);
    }
  }
};
// jump jets were part of the chassis once
const winged = () => {
  if (C.d.winged) return;
  C.d.winged = 1;
  for (const m of [...C.d.mechs, ...C.d.yard]) {
    const all = JSON.parse(m.fit);
    rejet(m.k, all[6]);
    m.fit = JSON.stringify(all);
  }
};
// older saves could have work in a place the campaign doesn't go to any more, and know nothing of factions
const recall = () => {
  C.d.standing ??= {};
  C.d.at ??= at();
  const off = j => COMPANY.never.includes(j?.place);
  if (C.d.board?.jobs.some(off)) C.d.board = null;
  if (off(C.d.going)) C.d.going = null;
};
const load = () => {
  try {
    const d = stored(KEY);
    // put away before anything is written over it
    if (d?.story && d.story !== STORY.id) localStorage.setItem(OLD, localStorage.getItem(KEY));
    if (d && !wrong(d)) {
      C.d = d;
      winged();
      unpair();
      disarm();
      shoulder();
      recall();
      catchUp();
      nameAll();
    }
  } catch {}
  return !!C.d;
};
// the text of a campaign that was put away, or nothing
const older = () => {
  try {
    return localStorage.getItem(OLD);
  } catch {
    return null;
  }
};
// the text of a file somebody saved. Says what is wrong, or nothing
const restore = text => {
  let d = null;
  try {
    d = renewed(text);
  } catch {}
  const no = wrong(d);
  if (no) return no;
  C.d = d;
  winged();
  unpair();
  disarm();
  shoulder();
  recall();
  catchUp();
  nameAll();
  save();
  return '';
};

/* ---------- mechs and parts ---------- */
const freshFit = (k, role) =>
  fitted({ k, f: 'std' }, () => {
    if (role != null) fitRole(k, ROLE[role]);
    return copy(k);
  });
// a name nobody else has yet
const christen = () => {
  const had = new Set([...C.d.mechs, ...(C.d.yard ?? [])].map(m => m.n)),
    l = STORY.names.filter(n => !had.has(n));
  return l.length ? l[(C.d.next * 7) % l.length] : 'Number ' + C.d.next;
};
const mech = (k, more = {}) => ({
  n: christen(),
  id: C.d.next++,
  k,
  fit: freshFit(k, more.role),
  hp: whole(),
  ...more,
});
// those from before mechs had names
const nameAll = () => {
  for (const m of [...C.d.mechs, ...(C.d.yard ?? [])]) m.n ??= christen();
};
const rename = (m, n) => {
  n = n.trim().slice(0, SCARS.letters);
  if (!n) return;
  m.n = n;
  save();
};
// how the others talk about it
const called = m => m.n ?? `The ${KIND[m.k].name}`;
// what it has to show for itself, for the pictures
const marks = m => ({ kills: m.kills ?? 0, scars: m.scars ?? [] });
const byId = id => C.d.mechs.find(m => m.id === id);
// flares and the laser are two parts, even when a mech carries both
const single = p => (p === 'c:both' ? ['c:flare', 'c:ams'] : [p]);
// every part in a fit, as `w:laser`, once for each
const parts = m =>
  fitted(m, k => {
    const l = KIND[k].slots.filter(s => HG.lo[k][s] !== 'none').map(s => 'w:' + HG.lo[k][s]);
    if (HG.lo[k].CM !== 'none') l.push(...single('c:' + HG.lo[k].CM));
    if (HG.eng[k] !== 'none') l.push('e:' + HG.eng[k]);
    for (const q of Object.values(HG.mod[k]))
      for (const x in q) for (let i = 0; i < q[x]; i++) l.push('m:' + x);
    return l;
  });
// s: things for pilots, which are never on a mech or in the store
const LISTS = { w: WP, c: CM, e: ENGINE, m: MOD, s: STIM },
  // one of a kind. A gun of ours that Dot has been at isn't
  rare = p => 'wm'.includes(p[0]) && !!LISTS[p[0]][p.slice(2)].of && !LISTS[p[0]][p.slice(2)].tune;
// a gun that has been tuned in the workshop: see tuning.js
const tuned = p => p[0] === 'w' && !!WP[p.slice(2)].tune;
// a piece of a mech, as `f:frilled:legs`
const piece = p => {
  const [, k, q] = p.split(':'),
    F = FRAME.parts[q];
  return {
    k,
    q,
    n: `${KIND[k].name} ${F.n}`,
    t: +(KIND[k].t * 0.4 * F.k).toFixed(1),
    $: KIND[k].t * FRAME.price * dear(k) * F.k,
  };
};
// how much dearer a tonne of this one is than of a light one
const heft = k => Math.max(1, KIND[k].t / COMPANY.heavy.from),
  dear = k => heft(k) ** COMPANY.heavy.k;
const part = p => (p[0] === 'f' ? piece(p) : LISTS[p[0]][p.slice(2)]),
  price = p =>
    Math.round(
      p[0] === 'f'
        ? piece(p).$
        : p[0] === 's'
          ? STIM[p.slice(2)].cost
          : (COMPANY.price[p[0]][0] + COMPANY.price[p[0]][1] * part(p).t) * (part(p).rare ?? 1),
    ),
  // what the port asks for a part. The factions' own things have one price
  tag = p => Math.round(price(p) * cut('port') * share('buy')),
  // and what the Ironmongers ask for a mech
  asked = m => Math.round((m.price * cut('rust') * share('buy')) / 5) * 5,
  // no more than its frame and what is in it, so an empty mech is worth less than a whole one
  worth = m =>
    Math.round(
      (Math.min(
        KIND[m.k].t * COMPANY.mech * dear(m.k),
        KIND[m.k].t * FRAME.price * dear(m.k) + parts(m).reduce((a, p) => a + price(p), 0),
      ) *
        built('store') -
        mending(m)) /
        5,
    ) * 5;
// how many of a part the port has left
const left = p => (C.d.shop.items.includes(p) ? (C.d.shop.left[p] ?? 1) : 0),
  // how many can be ordered from the bay. A rare gun is one of a kind, and has to be bought by itself. Nobody delivers
  // where there is no workshop
  sells = p => (rare(p) || tuned(p) || shopAt() === 'field' ? 0 : left(p));
// how many of a part the port gets in: fewer of what is worth more, and only ever one that is rare
const lot = p => {
  if (rare(p)) return 1;
  const [, few, most] = COMPANY.shop.lots.find(([to]) => price(p) <= to);
  return few + ((dice() * (most - few + 1)) | 0);
};
// so many of a part are gone from the port's shelves
const unshelve = (p, n = 1) => {
  C.d.shop.left[p] = left(p) - n;
  if (C.d.shop.left[p] > 0) return;
  delete C.d.shop.left[p];
  C.d.shop.items = C.d.shop.items.filter(q => q !== p);
};
const count = l => l.reduce((o, p) => ((o[p] = (o[p] || 0) + 1), o), {});
// what turning one fit into another costs, and what the store looks like after it. Parts come out of the store first.
// none: what would have to be bought, but isn't for sale, or not so many of it. Away from Headquarters there is only what
// is in the airship's locker. pool: what there is to hand afterwards, and full: what came off doesn't go into the locker
const bill = (from, to) => {
  const a = count(parts(from)),
    b = count(parts(to)),
    home = shopAt() === 'home',
    had = home ? C.d.store : aboard(),
    pool = { ...had },
    buy = [];
  let cost = 0;
  for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const more = (b[p] || 0) - (a[p] || 0);
    for (let i = 0; i < Math.abs(more); i++) {
      if (more < 0) pool[p] = (pool[p] || 0) + 1;
      else if (pool[p] > 0) pool[p]--;
      else {
        cost += tag(p);
        buy.push(p);
      }
    }
    if (!pool[p]) delete pool[p];
  }
  const want = count(buy),
    store = { ...C.d.store };
  // what changed in the locker changed in the store too
  for (const p of new Set([...Object.keys(had), ...Object.keys(pool)])) {
    store[p] = (C.d.store[p] || 0) + (pool[p] || 0) - (had[p] || 0);
    if (!store[p]) delete store[p];
  }
  return {
    cost,
    store,
    pool,
    buy,
    none: Object.keys(want).filter(p => want[p] > sells(p)),
    full: shopAt() === 'field' && stowed(pool) > Math.max(lockers(), stowed(had)),
  };
};
// how many of a part the company has: spare, and on which mechs. What is on loan isn't ours
const owned = p => {
  const on = C.d.mechs
      .filter(m => !m.loan)
      .map(m => [m, count(parts(m))[p] || 0])
      .filter(([, n]) => n),
    spare = C.d.store[p] || 0;
  return { spare, on, all: on.reduce((a, [, n]) => a + n, spare) };
};
// how many rare parts the company has, spare and on its mechs
const rares = () =>
  [
    ...Object.entries(C.d.store).flatMap(([p, n]) => Array(n).fill(p)),
    ...C.d.mechs.filter(m => !m.loan).flatMap(parts),
  ].filter(rare).length;
const armourOf = m => fitted(m, k => Object.fromEntries(SEC.map(s => [s, plate(k, s)])));
const mending = m => {
  if (m.loan) return 0;
  const full = armourOf(m);
  return Math.round(
    (SEC.reduce(
      (a, s) =>
        a + (1 - m.hp[s]) * full[s] * COMPANY.repair.armour + (m.hp[s] > 0 ? 0 : COMPANY.repair.section),
      0,
    ) +
      (m.hp.CT > 0 ? 0 : KIND[m.k].t * COMPANY.repair.wreck)) *
      heft(m.k) ** COMPANY.repair.heavy *
      (LEVEL[C.d.level] ?? LEVEL.normal).repair *
      built('shop') *
      share('mend') *
      shareOf('mend', { m, p: C.d.pilots.find(p => p.mech === m.id) }) *
      cut('mine') *
      (has('gateOpen') ? CLAIMS.guests : 1) *
      (sunk() ? CLAIMS.sunk : 1),
  );
};
// how much of it is left, from 0 to 1
const health = m => {
  const full = armourOf(m),
    all = SEC.reduce((a, s) => a + full[s], 0);
  return SEC.reduce((a, s) => a + full[s] * m.hp[s], 0) / all;
};
// days the workshop at Headquarters needs for it. Light work on a light mech is done while you wait
const workdays = m =>
  m.loan
    ? 0
    : Math.floor(
        ((1 - health(m) + (m.hp.CT > 0 ? 0 : COMPANY.repair.lost)) * KIND[m.k].t * built('shop')) /
          COMPANY.repair.tonnes,
      ) + (m.hp.CT > 0 ? 0 : sum('wreck'));
// days until it is out of the workshop. When there is no time to lose, they finish it on the way
const inShop = m => (C.d.going?.now ? 0 : Math.max(0, (m.until ?? 0) - C.d.day));
// why it can't go out, or nothing
const grounded = m =>
  abroad(m)
    ? `Out with the second crew, back in ${backIn()} ${backIn() === 1 ? 'day' : 'days'}`
    : m.hp.CT <= 0
      ? `A wreck until it is repaired${shopAt() === 'home' ? '' : ' at Headquarters'}`
      : inShop(m)
        ? `In the workshop, ready in ${inShop(m)} ${inShop(m) === 1 ? 'day' : 'days'}`
        : m.hp.HD <= 0
          ? 'Its head is gone'
          : m.hp.LL <= 0 && m.hp.RL <= 0
            ? 'Both its legs are gone'
            : KIND[m.k].slots.every(s => m.hp[s] <= 0)
              ? 'Both its gun arms are gone'
              : fitted(m, k => unfit(k));

const pay = (n, why) => {
  C.d.money += n;
  C.d.log.push([C.d.day, why, n]);
  if (C.d.log.length > 60) C.d.log.shift();
};
const mend = m => {
  const q = mendable(m),
    n = q ? q.cost : 0;
  // there is nothing to be done for it here
  if (!q && mending(m)) return false;
  if (n > C.d.money && n > 0) return false;
  // a patch is done on the way, and the marks are still there
  if (q?.ws === 'field') {
    if (!q.plate) return false;
    spend(q.plate);
    m.hp = q.hp;
    save();
    return true;
  }
  if (n) pay(-n, `Repairs: ${KIND[m.k].name}`);
  const days = q?.days ?? 0;
  if (days) m.until = C.d.day + days;
  // some never run quite the same again
  const mark = m.hp.CT > 0 || m.loan ? null : rebuilt(m);
  // and what was nearly shot off shows for good
  for (const s in m.torn ?? {}) {
    const l = (m.scars ??= []);
    if (l.filter(q => q.s === s).length < SCARS.each) l.push({ s, ...m.torn[s] });
  }
  delete m.torn;
  m.hp = q?.hp ?? whole();
  save();
  return mark ?? true;
};
// takes the fit made in the bay, if there is money for it. Says what went wrong, or nothing
const refit = (m, fit) => {
  const { cost, store, pool, buy, none, full } = bill(m, { ...m, fit }),
    away = shopAt() !== 'home';
  if (none.length && shopAt() === 'field')
    return `Not on board: ${none.map(p => part(p).n).join(', ')}. The old fit is back.`;
  if (full) return 'There is no room in the locker for what came off. The old fit is back.';
  if (none.length)
    return `Nobody is selling this now, or not enough of it: ${none.map(p => part(p).n).join(', ')}. The old fit is back.`;
  if (cost > C.d.money) return `That would cost $${cost}k, and there is $${C.d.money}k. The old fit is back.`;
  if (cost) pay(-cost, `Parts for the ${KIND[m.k].name}`);
  C.d.store = store;
  if (away) C.d.aboard = squeeze(pool);
  for (const p of buy) unshelve(p);
  m.fit = fit;
  save();
  return '';
};
/* ---------- mechs put together from pieces ---------- */
// every kind you have a piece of: what is there, and what isn't
const kits = () =>
  BUILT.map(k => {
    const all = Object.keys(FRAME.parts).map(q => `f:${k}:${q}`),
      need = all.filter(p => !C.d.store[p]);
    return { k, all, need };
  }).filter(q => q.need.length < q.all.length);
// one of each, bolted together, with nothing in it. All four have to be there
const assemble = k => {
  const q = kits().find(o => o.k === k);
  if (!q || q.need.length || shopAt() !== 'home') return null;
  for (const p of q.all) if (!--C.d.store[p]) delete C.d.store[p];
  const fit = fitted({ k, f: 'std' }, () => {
      bare(k);
      return copy(k);
    }),
    m = mech(k, { fit });
  C.d.mechs.push(m);
  save();
  return m;
};
const sellPart = p => {
  if (!C.d.store[p]) return;
  pay(Math.round(price(p) * built('store')), `Sold: ${part(p).n}`);
  if (!--C.d.store[p]) delete C.d.store[p];
  save();
};
const sellMech = m => {
  if (m.loan || abroad(m)) return;
  pay(Math.max(5, worth(m)), `Sold: ${KIND[m.k].name}`);
  C.d.mechs = C.d.mechs.filter(q => q !== m);
  for (const p of C.d.pilots) if (p.mech === m.id) p.mech = null;
  if (C.d.mine === m.id) C.d.mine = C.d.mechs[0].id;
  save();
};
// something there is only one of: a gun, or an extra. Nothing you have or could buy already, so there may be none left
const oneOff = () => {
  const heaviest = Math.max(...C.d.mechs.map(m => KIND[m.k].t));
  const l = ['w', 'm'].flatMap(k =>
    Object.keys(LISTS[k])
      // what only a faction sells isn't for anybody else
      .filter(x => LISTS[k][x].of && !LISTS[k][x].by && !LISTS[k][x].tune)
      // nor is a gun that none of your mechs could carry
      .filter(x => !(LISTS[k][x].min > heaviest))
      .map(x => `${k}:${x}`)
      .filter(p => !owned(p).all && !C.d.counter?.includes(p) && !C.d.shop?.items.includes(p)),
  );
  return l[(dice() * l.length) | 0];
};
// what the chandler has for the next few days
const restock = () => {
  const { days, guns, share, rare: odds } = COMPANY.shop,
    some = (k, n, ok) =>
      Object.keys(LISTS[k])
        .filter(ok)
        .sort(() => dice() - 0.5)
        .slice(0, n)
        .map(x => `${k}:${x}`),
    // a share that isn't a whole number is one more now and then
    cut = (k, ok = x => LISTS[k][x].t) =>
      some(k, Math.floor(Object.keys(LISTS[k]).filter(ok).length * share + dice()), ok);
  const items = [
    ...some('w', guns + (C.d.home?.lv.store ?? 0), x => WP[x].t && !WP[x].of),
    ...cut('e'),
    ...cut('m', x => !MOD[x].of && !MOD[x].jump),
    // and some jets, for the mechs you have
    ...some('m', COMPANY.shop.jets, x => MOD[x].jump && C.d.mechs.some(m => suits(x, m.k))),
    ...cut('c', x => x !== 'both' && CM[x].t),
    ...(dice() < odds ? [oneOff()].filter(Boolean) : []),
  ];
  C.d.shop = { until: C.d.day + days, items, left: Object.fromEntries(items.map(p => [p, lot(p)])) };
};
const buyNew = p => {
  if (!left(p) || tag(p) > C.d.money) return false;
  pay(-tag(p), `Bought: ${part(p).n}`);
  C.d.store[p] = (C.d.store[p] || 0) + 1;
  unshelve(p);
  save();
  return true;
};
// mechs for sale. Some have seen better days, and are cheaper for it
const stock = () => {
  const l = [...SOLD].sort(() => dice() - 0.5).slice(0, COMPANY.yard.n);
  C.d.yard = l
    .sort((a, b) => KIND[a].t - KIND[b].t)
    .map(k => {
      const worn = dice() < 0.5 ? 0.35 + dice() * 0.4 : 1,
        m = mech(k, {
          hp: Object.fromEntries(SEC.map(s => [s, worn < 1 ? clamp(worn + dice() * 0.4 - 0.2, 0.15, 1) : 1])),
        }),
        full = KIND[k].t * COMPANY.mech * dear(k) * (1 + (dice() * 2 - 1) * COMPANY.haggle);
      m.price = Math.round((full - mending(m) * 1.6) / 5) * 5;
      return m;
    });
  C.d.fresh = C.d.day + COMPANY.yard.days;
};
const buyMech = m => {
  const n = asked(m);
  if (n > C.d.money) return false;
  pay(-n, `Bought: ${KIND[m.k].name}`);
  C.d.yard = C.d.yard.filter(q => q !== m);
  delete m.price;
  m.bought = n;
  C.d.mechs.push(m);
  save();
  return true;
};

// one more of the company's own, as it comes
const addMech = k => C.d.mechs.push(mech(k));

/* ---------- time ---------- */
const costs = () => dues() + COMPANY.wage * C.d.pilots.length;
const pass = days => {
  C.d.day += days;
  pay(-Math.round(costs() * days), `Wages and the island, ${days} ${days === 1 ? 'day' : 'days'}`);
  heal();
  tinker();
  builders();
  secondStep();
  if (C.d.day >= C.d.shop.until) restock();
  if (C.d.day >= C.d.fresh) {
    stock();
    smuggle();
  }
  landStep(k => STORY.lands[k].n.toLowerCase());
  comeAndGo();
  leaveStep();
  dareStep();
};

/* ---------- a new campaign ---------- */
const begin = (level = 'normal', once = false) => {
  C.d = {
    winged: 1,
    v: 1,
    story: STORY.id,
    level,
    ...(once && { once: 1 }),
    day: 1,
    money: COMPANY.money,
    next: 1,
    done: {},
    flags: {},
    standing: {},
    at: 'sydney',
    home: { lv: {}, job: null, until: 0 },
    land: { mine: [], red: null, lost: null },
    store: {},
    mechs: [],
    pilots: [],
    fallen: [],
    stims: {},
    yard: [],
    log: [],
    going: null,
    result: null,
  };
  C.d.mechs = STORY.mechs.map(({ k, role, loan }) => mech(k, { role, ...(loan && { loan: 1 }) }));
  C.d.mine = C.d.mechs[0].id;
  C.d.pilots = STORY.crew.map(pilot);
  freshFaces();
  smuggle();
  restock();
  Object.assign(C.d.pilots[0], { mech: C.d.mechs[1].id, in: true });
  stock();
  save();
};

/* ---------- work ---------- */
const act = () => {
  const open = STORY.missions.filter(m => !m.side && !C.d.done[m.id] && has(m.if));
  return open.length ? Math.min(...open.map(m => m.act)) : STORY.acts;
};
// odd jobs are written for the first three
const stage = () => Math.min(3, act());
// what is said between two missions, and has to be heard before anything else
const scene = () =>
  STORY.scenes.find(q => !C.d.scenes?.[q.id] && C.d.done[q.after] && has(q.if) && !C.d.over);
const heard = id => {
  const { sets, gift } = STORY.scenes.find(q => q.id === id);
  (C.d.scenes ??= {})[id] = 1;
  Object.assign(C.d.flags, sets);
  if (gift) C.d.store[gift] = (C.d.store[gift] || 0) + 1;
  save();
};
// some missions go another way, depending on what you did before
const shaped = m => ({ ...m, ...m.either?.find(q => has(q.if)), if: m.if });
// story missions that can be taken now. One that won't wait is the only one
const offers = () => {
  const l = STORY.missions
      .filter(
        m => !C.d.done[m.id] && !C.d.done[m.until] && (m.after || []).every(id => C.d.done[id]) && has(m.if),
      )
      .map(shaped),
    now = l.find(m => m.now);
  return now ? [now] : l;
};
// now and then somebody you know is after the same money
const acquaintance = () => {
  const l = Object.keys(C.d.rivals ?? {}).filter(
    id =>
      STORY.rivals[id].breaks &&
      !STORY.rivals[id].by &&
      !C.d.flags[id + 'Down'] &&
      C.d.rivals[id].last !== 'spared',
  );
  return act() > 1 && l.length && C.d.day % RIVAL.often === 0
    ? [{ id: l[(C.d.day / RIVAL.often) % l.length], at: 3 }]
    : null;
};
// is there no river at Menindee? Not until somebody has brought it back
const parched = () => has(['clientMet', '!bedWon|!menindeeKept']);
// what is on the board today. It is kept, so looking away doesn't change it. The first is an easy one, close by
const board = () => {
  const B = C.d.board;
  if (B?.day === C.d.day) return B.jobs;
  const any = l => l[(dice() * l.length) | 0],
    all = Object.keys(PLACE).filter(p => !COMPANY.never.includes(p)),
    // the day each was last on it
    seen = (C.d.seen ??= {}),
    turn = l =>
      l
        .filter(j => stage() >= (j.from ?? 1))
        .map(j => [j, (seen[j.id] ?? -9) + dice() * 2])
        .sort((a, b) => a[1] - b[1])
        .map(q => q[0]),
    // nobody who despises you has work for you, but for the easy one, if there is no other
    // and what the second crew is at can't be had again
    ok = j => !j.peace && level(j.by) > 0 && out()?.J.id !== j.id,
    easy = turn(STORY.jobs.filter(j => j.here)),
    list = [easy.find(ok) ?? easy[0]],
    rest = turn(STORY.jobs.filter(j => !j.here && ok(j)));
  for (let i = 0; i < COMPANY.board + built('radio') + opens('board') && rest.length; i++) {
    // after the easy one, no two of the same sort on one day
    const j =
      rest.find(j => !list.slice(1).some(q => (q.kind ?? 'waves') === (j.kind ?? 'waves'))) ?? rest[0];
    list.push(j);
    rest.splice(rest.indexOf(j), 1);
  }
  // a way back, with one of them at a time
  const cross = STORY.jobs.filter(j => j.peace && level(j.by) === 0);
  if (cross.length) list.push(cross[C.d.day % cross.length]);
  // one that somebody heard of while they were away
  const heard = C.d.tip && rest[0];
  if (heard) list.push(heard);
  for (const j of list) seen[j.id] = C.d.day;
  // spread over the map, as far as it goes
  const went = new Set([at()]),
    // one of them for you alone, once people know your name. Never one that sets a limit of its own
    solo =
      opens('solo') || away().length ? any(list.slice(1).filter(j => !j.peace && !j.alone && !j.tons)) : null,
    spread = l => {
      const p = any(l.filter(q => !went.has(q)).length ? l.filter(q => !went.has(q)) : l);
      went.add(p);
      return p;
    };
  C.d.board = {
    day: C.d.day,
    jobs: list
      .map(j => ({
        id: j.id,
        ...(j === solo && { solo: 1 }),
        ...(j === heard && { tip: C.d.tip }),
        place: j.here
          ? at()
          : spread((j.in ?? (j.wild ? all.slice(1) : all)).filter(p => j.kind !== 'fox' || !PLACE[p].under)),
        weather: j.weather ?? any(['clear', 'clear', 'clear', any(['drizzle', 'rain', 'pour']), 'fog']),
        time: j.time ?? any(['day', 'day', 'dusk', 'night']),
      }))
      // and now and then a storm, where there are any
      .map(b =>
        b.weather === 'clear' && stormy(b.place) && dice() < GALE.odds.job ? { ...b, weather: 'storm' } : b,
      )
      // or some days much hotter or colder than usual
      .map(b =>
        b.weather !== 'storm' && !PLACE[b.place].under && dice() < SPELL.odds
          ? { ...b, spell: dice() < 0.5 ? 'heat' : 'cold' }
          : b,
      ),
  };
  delete C.d.tip;
  save();
  return C.d.board.jobs;
};
const chores = place => {
  if (offers().some(m => m.now)) return [];
  return board()
    .filter(b => !b.sent)
    .map(b => [b, STORY.jobs.find(j => j.id === b.id)])
    .filter(([, j]) => j)
    .map(([b, j]) => {
      const J = {
        ...j,
        pay:
          Math.round(
            (j.pay *
              rate(j.by) *
              (opens('pay') || 1) *
              share('pay') *
              (b.solo ? Math.max(LEAVE.solo, opens('solo')) : 1) *
              (b.tip ? LEAVE.tip : 1) *
              (SPELL[b.spell]?.pay ?? 1)) /
              5,
          ) * 5,
        ...(b.tip && { tip: b.tip }),
        ...(b.solo && {
          alone: 'They want you, and nobody else. It pays 25% more, and you learn twice as much.',
        }),
        job: true,
        place: j.here ? place : b.place,
        ...((j.here ? place : b.place) === 'menindee' && parched() && { dry: 1 }),
        kind: j.kind ?? 'waves',
        act: act(),
        with: j.waves ? { waves: j.waves[stage()].map(f => [{ f }]) } : j.with[stage()],
        rivals: j.known ? acquaintance() : null,
        weather: b.weather,
        time: b.time,
        ...(b.spell && { spell: b.spell }),
      };
      return { ...J, grudge: grudge(J) };
    })
    .concat(dare() ?? []);
};
const take = m => {
  C.d.going = m.practice ? { ...m } : { ...m, days: trip(m), rivals: ambush(m) };
  C.d.told = false;
  save();
};
const drop = () => {
  C.d.going = null;
  save();
};
const myMech = () => byId(C.d.mine) ?? C.d.mechs[0];
// how many can come along. The airship has to carry the workshop too, once the slip has gone
const room = () => (C.d.going?.alone ? 0 : SQUAD.most - (sunk() ? 1 : 0));
// pilots who come along, with the mech each of them drives
const crew = () =>
  C.d.pilots
    .filter(p => p.in && ready(p) && !unwilling(p) && byId(p.mech) && p.mech !== C.d.mine)
    .slice(0, room())
    .map(p => ({ p, m: byId(p.mech) }));

// tonnes that can go: what the airship lifts, or what the job allows if that is less. What goes so far. Somebody else's
// pilots make their own way
const lift = J => Math.min(built('lift'), J?.tons?.[0] ?? Infinity),
  tonnes = () => [myMech(), ...crew().map(q => q.m)].reduce((a, m) => a + KIND[m.k].t, 0);

// the enemy pilots with a name who will be there, and what they have made of you so far
const greeting = (R, q, r, leaves) => {
  const { lines, pair } = R;
  if (leaves) return lines.leaves;
  if (!r.met) return lines.first;
  if (pair && C.d.flags[pair + 'Down']) return lines.grudge;
  return (r.fresh && lines[r.style]) || lines[r.last] || lines.again;
};
// the mech you have been out in most, which is the one they have watched
const favourite = () => Object.entries(C.d.flown ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? C.d.mechs[0].k;
// guns for a pilot without a taste of their own: `near` against somebody who likes to get close, or `far`. short: one
// gun less, because somebody saw to it
const mirror = (k, style, short) => {
  const G = RIVAL.mirror[style] ?? RIVAL.mirror.far,
    slots = [...KIND[k].slots];
  if (short) slots.splice(0, 1);
  return { ...G, ...Object.fromEntries(slots.map(s => [s, G[s]])) };
};
// how you like to fight, over all of them
const habit = () => {
  const l = Object.values(C.d.rivals ?? {}).map(r => r.style);
  return l.filter(s => s === 'near').length > l.filter(s => s === 'far').length ? 'near' : 'far';
};
// one of them, as they are today
const foe = q => {
  const R = STORY.rivals[q.id],
    r = (C.d.rivals ??= {})[q.id] ?? { met: 0 },
    grudge = R.pair && C.d.flags[R.pair + 'Down'],
    k = R.yours ? favourite() : R.k;
  return {
    id: q.id,
    n: STORY.people[q.id].n,
    p: { ...STORY.people[q.id], foe: 1 },
    at: q.at,
    leaves: q.leaves,
    wait: q.wait,
    also: q.also,
    k,
    fit: R.yours ? mirror(k, habit(), has('spoilt')) : (R.fits[r.style] ?? R.fits.first),
    armour: R.armour * (1 + RIVAL.grow * r.met) * (grudge ? 1 + RIVAL.grow : 1),
    // somebody who knows it is telling you what it does next
    skill: R.skill * (R.yours && has('jossHome') ? RIVAL.told : 1),
    // and nobody breaks off from somebody who shoots those who give up
    breaks:
      (!R.breaks || grudge ? 0 : r.last === 'spared' ? RIVAL.tired : R.breaks) * (MERCY.bold[C.d.word] ?? 1),
    hold: R.hold && !r.held,
    pair: R.pair,
    lines: { ...R.lines, in: greeting(R, q, r, q.leaves) },
  };
};
const rivals = J => {
  C.d.rivals ??= {};
  return (
    (J.rivals || [])
      // Wren sent them somewhere else
      .filter(q => q.leaves || J.wren?.what !== 'trail' || !C.d.rivals[q.id]?.met)
      .filter(q => has(q.if) && !C.d.flags[q.id + 'Down'])
      .map(foe)
      // for a mech they fight to the end, and maybe in yours
      .map(f => {
        if (!J.dare) return f;
        const took = C.d.rivals[f.id]?.took,
          D = STORY.dares[f.id];
        return {
          ...f,
          ...(took && { k: took.k, fit: mirror(took.k, habit()) }),
          breaks: 0,
          hold: 0,
          pair: null,
          lines: { ...f.lines, in: D.in, yields: D.yields },
        };
      })
  );
};
// everybody at the long table sends a pilot to the pumps. The same one comes against you for an empty chair. Those who
// are on your side come first
const comers = () => {
  const sat = table();
  return Object.keys(STORY.chairs)
    .map(chair => {
      const id = Object.keys(STORY.rivals).find(q => STORY.rivals[q].by === chair);
      return { ...foe({ id, at: 'chair' }), chair, of: STORY.chairs[chair].n, friend: sat.includes(chair) };
    })
    .sort((a, b) => b.friend - a.friend);
};
// somebody else's pilot, for one fight. They cost nothing and bring no more enemies
const guests = J =>
  (J.guests || [])
    .filter(q => has(q.if))
    .map(q => {
      const R = STORY.rivals[q.id];
      return { k: R.k, fit: freshFit(R.k), name: STORY.people[q.id].n, guest: true };
    });
// how it went with each of them. They will remember
const remember = R => {
  const [far, all] = S.reach,
    d = all ? far / all : 0,
    style = d > RIVAL.style[0] ? 'far' : d && d < RIVAL.style[1] ? 'near' : null;
  R.rivals = [];
  for (const f of game.plan?.foes ?? []) {
    if (!f.m) continue;
    const r = (C.d.rivals[f.id] ??= { met: 0 }),
      how = f.how ?? (f.m.ai.flee ? (f.chased ? 'chased' : 'spared') : f.leaves ? 'spared' : 'again');
    // the last word is what counts
    for (const k of ['Spared', 'Chased']) delete C.d.flags[f.id + k];
    r.met++;
    r.last = how;
    r.held ||= f.held;
    r.fresh = style && r.style !== style;
    r.style = style ?? r.style;
    C.d.flags[f.id + 'Met'] = 1;
    if (how !== 'again') C.d.flags[f.id + how[0].toUpperCase() + how.slice(1)] = 1;
    R.rivals.push({ id: f.id, how, held: f.held });
    // a faction's own pilot walks home, and nobody pays for that. What learns from you is only a machine: it is built
    // again, and remembers
    if (STORY.rivals[f.id].by || STORY.rivals[f.id].yours) {
      delete C.d.flags[f.id + 'Down'];
      R.rivals.at(-1).by = 1;
      continue;
    }
    if (how === 'down' && !STORY.rivals[f.id].free)
      R.lines.push([`The price on ${f.n}’s head`, RIVAL.bounty]);
  }
  const n = R.rivals.filter(q => q.how === 'down' && !q.by).length;
  if (n) pay(n * RIVAL.bounty, 'Bounty on Surety pilots');
};

// strangers among the raiders, in place of some of the usual ones. `with` of an odd job, however deep the names are in it
const strange = q =>
  Array.isArray(q)
    ? q.map(strange)
    : typeof q === 'string'
      ? STRANGERS.for[q] && dice() < STRANGERS.chance
        ? STRANGERS.for[q][(dice() * STRANGERS.for[q].length) | 0]
        : q
      : q?.constructor === Object
        ? Object.fromEntries(Object.entries(q).map(([k, v]) => [k, strange(v)]))
        : q;
// and seldom something worse, never more than one
const worse = q => {
  const { k, instead, act: from, chance } = STRANGERS.rare;
  if (stage() < from || dice() >= chance) return q;
  let done = false;
  const swap = v =>
    Array.isArray(v)
      ? v.map(swap)
      : v === instead && !done
        ? ((done = true), k)
        : v?.constructor === Object
          ? Object.fromEntries(Object.entries(v).map(([n, x]) => [n, swap(x)]))
          : v;
  return swap(q);
};
// what raiders have noticed about you, if anything: see HABIT. Only for work where there are raiders to notice it
const counter = () => {
  const l = (C.d.style ?? []).slice(-HABIT.last),
    k = l.at(-1);
  return l.filter(q => q === k).length >= HABIT.like && HABIT[k] ? k : null;
};
const watched = J => (J.dare || J.practice ? null : counter());
// how you fought this time
const watch = () => {
  const [far, all] = S.reach,
    d = all ? far / all : 0,
    k =
      S.aloft > S.time * HABIT.air
        ? 'jets'
        : d > RIVAL.style[0]
          ? 'far'
          : d && d < RIVAL.style[1]
            ? 'near'
            : 'mixed';
  C.d.style = [...(C.d.style ?? []), k].slice(-HABIT.last);
};
// into the fight
let was = null;
const launch = () => {
  const { going: J } = C.d,
    me = myMech(),
    team = crew();
  was ??= { weather: WANT.weather, time: WANT.time, moon: WANT.moon, spell: WANT.spell };
  WANT.weather = J.weather || 'clear';
  WANT.time = J.time || 'day';
  WANT.moon = phaseOn(C.d.day);
  WANT.spell = J.spell ?? null;
  const chairs = J.kind === 'pumps' ? comers() : [];
  game.plan = {
    kind: J.kind,
    with: J.with && {
      ...(J.job && stage() > 1 ? strange(worse(J.with)) : J.with),
      ...(J.less && { less: J.less }),
      ...(J.with.beside && { beside: J.with.beside.filter(q => has(q.if)) }),
      // only what is true this time is said
      says: Object.fromEntries(
        Object.entries(J.with.says ?? {}).map(([k, l]) => [
          k,
          l.filter(q => has(q[2]?.if)).map(([who, text]) => ({ who, text, p: person(who) })),
        ]),
      ),
    },
    level: C.d.level,
    word: C.d.word,
    // out one day and in the next
    tide: C.d.day % 2 ? -1 : 1,
    counter: watched(J),
    teach: J.teach && (C.d.teach ?? !wasTaught()),
    // what you did before may have made this one easier
    armour: Object.entries(J.eased || {}).reduce(
      (a, [f, k]) => (has(f) ? a * k : a),
      (J.armour ?? 1) * tougher(J),
    ),
    bare: J.bare,
    ...(J.kind === 'mock' && { mock: others() }),
    foes: [...rivals(J), ...chairs.filter(r => !r.friend)],
    ...(J.kind === 'pumps' && {
      comers: chairs,
      // some were left running to death, or have been looked after
      pumps: { calm: has('lenCame'), gone: has('elevenLost') ? PUMPS.gone : 0 },
    }),
  };
  game.team = [
    ...team.map(({ p, m }) => ({
      k: m.k,
      fit: m.fit,
      name: p.name,
      j: p.job,
      skills: inFight(p),
      knows: knows(p, m.k),
      m,
      p,
    })),
    ...guests(J),
  ];
  HG.kind = me.k;
  paste(me.k, me.fit);
  setMech();
  dress(game.me, marks(me));
  getUsedTo(game.me, knows(C.d, me.k));
  const handy = share('act');
  game.me.act = { ...game.me.act, acc: game.me.act.acc * handy, turn: game.me.act.turn * handy };
  reset();
  turn(true);
  settle();
  deploy();
  for (const m of [game.me, ...mates.map(q => q.m)]) m.worst = null;
  cripple(game.me, me.hp);
  mates.forEach((q, i) => team[i] && cripple(q.m, team[i].m.hp));
  game.me.proto = LAB[me.proto];
  game.me.craft = craft();
  for (const { m } of mates) if (m.ai) m.ai.skill *= game.me.craft.squad ?? 1;
  mates.forEach((q, i) => (q.m.proto = LAB[team[i]?.m.proto]));
  settleIn(team, me);
};
// the state of a mech after a fight, as shares of what each section had
const state = m => {
  tape(m);
  return Object.fromEntries(
    SEC.map(s => [s, m.alive || m.felled || s !== 'CT' ? +clamp(m.worst[s], 0, 1).toFixed(3) : 0]),
  );
};
// whose pieces a wreck comes apart into: its own kind's. A raider's are those of the same mech in your paint,
// and a stolen one's those of the mech it was
const remains = kind => BUILT.find(k => k === kind || KIND[k].as === kind || KIND[kind]?.as === k);
// what can be taken out of the wrecks: guns, flares, engines, extras, and pieces of the mechs themselves
const pickings = wrecks => {
  const { most, frames, engine, extra, core } = COMPANY.salvage,
    any = l => l.sort(() => dice() - 0.5),
    things = [],
    pieces = [];
  for (const w of wrecks) {
    things.push(
      ...Object.values(w.sl || {})
        .filter(x => WP[x]?.t)
        .map(x => 'w:' + x),
    );
    const k = remains(w.kind);
    if (!k) continue;
    if (CM[w.cm]?.t) things.push(...single('c:' + w.cm));
    if (dice() < engine) things.push('e:' + KIND[k].eng);
    if (dice() < extra) {
      // what was in it, if it had something special
      const own = Object.entries(w.mod || {}).flatMap(([s, l]) =>
        w.hp?.[s] > 0 ? Object.keys(l).filter(x => MOD[x].jump !== 'hop') : [],
      );
      things.push('m:' + (own[0] ?? any(Object.keys(MOD).filter(x => !MOD[x].only && !MOD[x].jump))[0]));
    }
    for (const [q, F] of Object.entries(FRAME.parts))
      if (q === 'core' ? w.head || dice() < core : F.in.some(s => w.hp?.[s] > 0)) pieces.push(`f:${k}:${q}`);
  }
  // different things before more of the same
  const mix = l => {
      const seen = new Set(),
        [a, b] = [[], []];
      for (const p of any(l)) ((seen.has(p) ? b : a).push(p), seen.add(p));
      return [...a, ...b];
    },
    f = mix(pieces).slice(0, frames);
  return [...mix(things).slice(0, most - f.length), ...f];
};
// those who gave up: the whole mech can be had instead of anything else from the wrecks, and word gets round
const heardOf = (R, won) => {
  const { took, freed, shot } = deeds(),
    what = shot ? 'shot' : freed ? 'freed' : null,
    whole2 = took.map(q => ({ k: remains(q.kind), hp: q.hp })).filter(q => q.k);
  if (won && whole2.length && R.picks) R.took = whole2;
  if (!what) return;
  C.d.word = R.word = what;
  const n = shift('raid', MERCY.raid[what]),
    had = R.standing.find(q => q[0] === 'raid');
  if (had) ((had[1] += n), (had[2] = level('raid')));
  else if (n) R.standing.push(['raid', n, level('raid')]);
};
// all the room there is goes to one mech, as the fight left it
const keepWhole = i => {
  const R = C.d.result,
    q = R?.took?.[i];
  if (!q || !R.picks) return;
  C.d.mechs.push(mech(q.k, { hp: q.hp }));
  R.kept = q.k;
  R.took = null;
  R.picks = 0;
  save();
};
// how it went, and what it earned. `how` is won, lost, or left if you walked away
const debrief = how => {
  if (C.d.going.practice) {
    const J = C.d.going;
    C.d.going = null;
    C.d.result = settlePractice(J, how);
    save();
    return C.d.result;
  }
  const { going: J } = C.d,
    won = how !== 'lost' && how !== 'left',
    team = crew(),
    R = { how, won, id: J.id, n: J.n, lines: [], mechs: [], crew: [], kills: S.wrecks.length };
  // everybody side by side, as they came home
  R.squad = roster(state);
  const put = (m, f, name) => {
    if (m.loan) return;
    const before = health(m);
    m.hp = state(f);
    for (const s of SEC) if (m.hp[s] < SCARS.from) (m.torn ??= {})[s] = { day: C.d.day, at: J.place };
    // Dot's people start on the way home, on whatever is still there
    const mended = built('bay');
    for (const s of SEC) if (mended && m.hp.CT > 0 && m.hp[s] > 0) m.hp[s] += (1 - m.hp[s]) * mended;
    R.mechs.push({ id: m.id, name, before, after: health(m), wreck: !f.alive && !f.felled });
  };
  put(myMech(), game.me, 'You');
  const changed = [],
    mark = m => {
      const n = m.loan || how === 'left' ? null : wentOut(m);
      if (n) changed.push([called(m), n]);
    };
  mark(myMech());
  for (const { m } of team) mark(m);
  if (how !== 'left') flew(C.d, myMech().k);
  mates.forEach((q, i) => team[i] && put(team[i].m, q.m, q.name));
  R.squad.forEach((q, i) => {
    const m = i ? team[i - 1]?.m : myMech();
    // somebody else pays for what is borrowed
    q.loan = !m || !!m.loan;
    q.cost = m ? mending(m) : 0;
    q.k = m?.k ?? q.k;
    if (!m) return;
    m.kills = (m.kills ?? 0) + q.kills;
    if (how !== 'left') m.fights = (m.fights ?? 0) + 1;
    q.n = m.n;
    q.marks = structuredClone(marks(m));
  });
  // the pilots, after the mechs: some of them won't be there when you turn round
  const all = team.map(t => t.p),
    told = [];
  mates.forEach((q, i) => {
    const t = team[i];
    if (!t) return;
    if (how !== 'left') flew(t.p, t.m.k);
    const what = wounds(t.p, !q.m.alive, t.m.loan ? 1 : health(t.m), risk(t.p, all)),
      stim = t.p.stim,
      bad = comeDown(t.p, what),
      xp =
        what === 'dead'
          ? null
          : gain(t.p, R.squad[i + 1], how, bad === 'fog', shareOf('xp', { p: t.p, team: all }) * keen(t.p));
    fought(t.p, C.d.day + J.days);
    told.push({ p: t.p, what, down: !q.m.alive, by: q.m.downBy, left: health(t.m) });
    if (how !== 'left' && what !== 'dead') breather(t.p, temper(t.p).rest);
    R.squad[i + 1].crew = R.crew.length;
    R.crew.push({ id: t.p.id, n: t.p.name, look: t.p.look, what, xp, stim, bad });
  });
  R.you = learnt(
    {
      kills: R.squad[0]?.kills,
      giants: mechs.filter(m => m.boss && !m.alive).length,
      alone: !team.length && !!J.alone,
    },
    how,
  );
  R.quirks = [
    ...afterwards(told, {
      won,
      how,
      night: ['night', 'dark'].includes(J.time),
      giants: mechs.filter(m => m.boss && !m.alive).length,
      beaten: (game.plan?.foes ?? []).filter(f => f.how === 'down').map(f => f.id),
    }),
    ...changed,
  ];
  const abed = game.me.alive ? 0 : CREW.you;
  if (abed) R.abed = abed;
  const earn = (n, why) => {
    if (!n) return;
    R.lines.push([why, n]);
    pay(n, why);
  };
  // some ways of winning aren't what the client had in mind
  if (J.pays?.[how] != null) J.pay = J.pays[how];
  for (const [why, n] of wages(J, won || (how === 'lost' ? false : null), team.length)) earn(n, why);
  if (J.kind === 'samples' && won && !J.moss)
    earn(tanksLeft() * WET.buyer, 'Tanks, to a buyer who gave no name');
  if (J.moss && won) {
    const all = tanksLeft() >= WET.tanks.length * CLAIMS.whole;
    C.d.flags[all ? 'tanksWhole' : 'tanksBurnt'] = 1;
    if (!all) earn(CLAIMS.burnt, 'Red Range, for the tanks');
  }
  // what the fight counted: pumps still standing, townspeople shot
  Object.assign(C.d.flags, S.tally);
  if (J.kind === 'ferries') earn(convoyThrough() * COMPANY.ferry, 'Ferries that got through');
  // whatever is left of theirs goes home in one piece
  if (won && !J.dare) {
    const l = S.wrecks.map(w => KIND[w.kind]).filter(Boolean);
    earn(Math.round(l.reduce((a, K) => a + K.t, 0) * COMPANY.salvage.scrap), 'Scrap from the wrecks');
    R.salvage = pickings(S.wrecks);
    R.picks = Math.min(
      COMPANY.salvage.picks + built('hold') + opens('picks') + morePicks(J) + sumOf('picks', all) + hauled(),
      R.salvage.length,
    );
  } else if (J.fine) earn(-J.fine, 'Damage to the ship');
  for (const [why, n] of supportBill()) earn(-n, why);
  if (!J.dare) remember(R);
  if (!J.dare && how !== 'left') watch();
  R.standing = remembered(J, won);
  heardOf(R, won);
  C.d.at = J.place;
  if (moored()) moor();
  const day = C.d.day;
  R.paper = report(J, R, day + J.days);
  const spent = Math.round(costs() * (J.days + abed));
  pass(J.days + abed);
  R.lines.push([`Wages and the island, days ${day} to ${C.d.day}`, -spent]);
  if (!J.job) {
    C.d.done[J.id] = won ? 'won' : 'lost';
    C.d.flags[J.id + 'Met'] = 1;
    Object.assign(
      C.d.flags,
      { [J.id + (won ? 'Won' : 'Lost')]: 1 },
      J.sets?.[how] ?? J.sets?.[won ? 'won' : 'lost'],
    );
    R.story = true;
    if (J.last) C.d.over = true;
  }
  if (how !== 'left' && !C.d.over) R.found = find();
  C.d.going = null;
  if (J.dare) R.dare = settleDuel(J, won, beaten(), state);
  C.d.result = R;
  save();
  return R;
};
const salvage = p => {
  const R = C.d.result,
    i = R.salvage.indexOf(p);
  if (i < 0 || !R.picks) return;
  R.salvage.splice(i, 1);
  R.picks--;
  // no room for a whole mech any more
  R.took = null;
  C.d.store[p] = (C.d.store[p] || 0) + 1;
  stow(p);
  save();
};
// what the fight changed is put back, for the start screen
const stand = () => {
  game.plan = game.team = game.me.proto = game.me.craft = null;
  if (was) Object.assign(WANT, was);
  was = null;
};
const ending = () => STORY.endings.find(e => has(e.if)) ?? STORY.endings.at(-1),
  epilogue = () => (STORY.epilogue || []).filter(e => has(e.if));
// the last mission once more
const rewind = () => {
  const last = STORY.missions.filter(m => m.last && C.d.done[m.id]);
  for (const m of last) {
    delete C.d.done[m.id];
    for (const s of Object.values(m.sets || {})) for (const f in s) delete C.d.flags[f];
  }
  C.d.over = false;
  C.d.result = null;
  save();
};
// standard fits for the bay's own mechs are never touched: whatever the campaign borrows, it gives back
let kept = null;
const enter = () => {
  if (C.on) return;
  C.on = true;
  kept = JSON.stringify(HG);
};
const leave = () => {
  if (!C.on) return;
  C.on = false;
  stand();
  const d = JSON.parse(kept);
  for (const k in d) HG[k] = d[k];
  kept = null;
  setMech();
};

export {
  C,
  act,
  scene,
  heard,
  person,
  older,
  room,
  shaped,
  addMech,
  armourOf,
  remains,
  whole,
  called,
  marks,
  rename,
  asked,
  tag,
  workdays,
  assemble,
  left,
  lot,
  board,
  kits,
  pickings,
  begin,
  forget,
  bill,
  count,
  parts,
  buyMech,
  buyNew,
  byId,
  chores,
  costs,
  counter,
  watched,
  crew,
  debrief,
  drop,
  ending,
  enter,
  epilogue,
  freshFit,
  grounded,
  has,
  health,
  inShop,
  launch,
  lift,
  tonnes,
  leave,
  load,
  mend,
  mending,
  oneOff,
  mission as storyMission,
  myMech,
  offers,
  owned,
  part,
  pay,
  pass,
  price,
  rare,
  rares,
  refit,
  restock,
  restore,
  single,
  rewind,
  salvage,
  keepWhole,
  save,
  sellMech,
  sellPart,
  sells,
  stand,
  take,
  worth,
};
