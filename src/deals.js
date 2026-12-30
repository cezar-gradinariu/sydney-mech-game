// What Wren, Sunny and Priya do for the company: finding out, contracts with a catch, and prototypes. Nothing here
// draws anything (see base.js). The words are in paper.js, and the numbers are SPY, DEAL and LAB in balance.js.
import { dice } from './core.js';
import { BOSS, CLAIMS, COMPANY, DEAL, KIND, LAB, SPY, STIM, WP } from './balance.js';
import { G1, S } from './state.js';
import { STORY } from './paper.js';
import { MISSIONS } from './missions.js';
import { cut } from './factions.js';
import { protoCost, protoDays } from './home.js';
import { C, act, has, part, pay, price, rare, rares, save, oneOff } from './company.js';

const about = id => STORY.helpers[id];
// have you met them yet?
const here = id => !!C.d && has(about(id).from);
// nobody signs or finds out anything when the ship is on fire, or at the very end
const calm = J => !J.now && !J.last;
// the same all day for the same job, so looking away changes nothing
const lotOf = J => [...J.id].reduce((a, c) => a * 31 + c.charCodeAt(0), C.d.day * 7) % 1009;

/* ---------- Sunny: contracts ---------- */
const clauses = J => {
  if (!here('sunny') || !calm(J)) return [];
  const all = Object.keys(DEAL.kinds).filter(k => !DEAL.kinds[k].not?.includes(J.kind)),
    n = lotOf(J);
  return [all[n % all.length], all[(n + 1 + (n % (all.length - 1))) % all.length]];
};
// is there something on page nine?
const nine = J => lotOf(J) % DEAL.nine.one === 0;
const sign = kind => {
  const { going: J } = C.d;
  J.deal = kind && clauses(J).includes(kind) ? { kind, nine: nine(J) } : null;
  save();
};
// what the job pays under its contract, line by line: [why, how much]
const wages = (J, won, team) => {
  const d = J.deal && DEAL.kinds[J.deal.kind],
    lines = [];
  if (!d) {
    if (won) lines.push([`${J.n}: paid in full`, J.pay]);
    else if (won === false) lines.push([`${J.n}: for trying`, Math.round(J.pay * COMPANY.half)]);
    return lines;
  }
  const { kind } = J.deal,
    n = about('sunny').clauses[kind].n;
  if (!won) {
    // `won` is null when you walked away
    if (won === false && kind !== 'nofee')
      lines.push([`${J.n}: for trying`, Math.round(J.pay * COMPANY.half)]);
  } else {
    const kept = kind === 'quick' ? S.time <= d.minutes * 60 : kind === 'alone' ? !team : true;
    lines.push([`${J.n}: ${n.toLowerCase()}`, Math.round(J.pay * (kept ? d.pay : d.or))]);
    const broken = G1.crushed + G1.felled;
    if (kind === 'breakages' && broken)
      lines.push([`Breakages: ${broken}`, -Math.min(J.pay, broken * d.each)]);
  }
  if (J.deal.nine) lines.push(['Page nine', -DEAL.nine.cost]);
  return lines;
};
const morePicks = J => (J.deal && DEAL.kinds[J.deal.kind].picks) || 0;

/* ---------- Sunny: under the counter ---------- */
const smuggle = () => {
  const { n, stims } = DEAL.counter,
    any = (l, k, most) =>
      l
        .sort(() => dice() - 0.5)
        .slice(0, most)
        .map(x => k + x);
  C.d.counter = [
    // something rare stays until you buy it or Sunny finds another
    ...(C.d.counter ?? []).filter(rare),
    ...any(
      Object.keys(WP).filter(w => WP[w].t > 5 && !WP[w].of),
      'w:',
      n,
    ),
    ...any(
      Object.keys(STIM).filter(k => !STIM[k].by),
      's:',
      stims,
    ),
  ];
};
// after every finished mission Sunny may have found something rare: likelier the longer it has been, and less likely
// the more of them you have. Says what it is
const find = () => {
  if (!here('sunny')) return null;
  const { find: more, had } = DEAL.counter;
  C.d.dry = (C.d.dry ?? 0) + 1;
  if (dice() >= (C.d.dry * more) / (1 + had * rares())) return null;
  const p = oneOff();
  if (!p) return null;
  C.d.dry = 0;
  C.d.counter = [p, ...C.d.counter.filter(q => !rare(q))];
  return p;
};
// nobody gives a rare gun away. Sunny gets parts from the Stragglers and pick-me-ups from the Understorey, and passes on
// what they think of you
const cheap = p =>
  Math.round(
    price(p) *
      (p[0] === 's' || rare(p) ? 1 : DEAL.counter.k) *
      cut(p[0] === 's' ? 'root' : 'raid') *
      (C.d.flags.boatLost && act() < 3 ? CLAIMS.shoe : 1),
  );
const buyPart = p => {
  const i = C.d.counter.indexOf(p);
  if (i < 0 || cheap(p) > C.d.money) return false;
  pay(-cheap(p), `Under the counter: ${part(p).n.toLowerCase()}`);
  C.d.counter.splice(i, 1);
  const [to, k] = p[0] === 's' ? [C.d.stims, p.slice(2)] : [C.d.store, p];
  to[k] = (to[k] || 0) + 1;
  save();
  return true;
};

/* ---------- Wren ---------- */
const lines = J => J.with?.waves ?? MISSIONS[J.kind].waves;
const rivalsMet = J =>
  (J.rivals || []).filter(
    q => !q.leaves && has(q.if) && C.d.rivals?.[q.id]?.met && !C.d.flags[q.id + 'Down'],
  );
const favours = J => {
  if (!here('wren') || !calm(J)) return [];
  if (J.wren) return [];
  return [
    ...(lines(J) || BOSS[J.kind] ? ['count'] : []),
    'soft',
    ...(rivalsMet(J).length ? ['trail'] : []),
    'leak',
  ];
};
const names = f => {
  const n = {};
  for (const k of f) n[k] = (n[k] || 0) + 1;
  return Object.entries(n)
    .map(([k, i]) => `${i} ${KIND[k].name}${i > 1 ? 's' : ''}`)
    .join(', ');
};
// asks Wren for something. Says what there is to say
const ask = what => {
  const { going: J } = C.d,
    cost = SPY[what].cost;
  if (!favours(J).includes(what) || cost > C.d.money) return false;
  pay(-cost, cost < 0 ? 'Wren, for our plans' : 'Wren');
  J.wren = { what };
  if (what === 'count') {
    const l = lines(J);
    if (l) {
      // which of them it will be is settled now
      const w = l.map(alt => alt[(dice() * alt.length) | 0]);
      J.with = { ...J.with, waves: w.map(q => [q]) };
      J.wren.seen = w.map(q => names(q.f));
    } else J.wren.seen = BOSS[J.kind].with.map(names);
    J.wren.who = (J.rivals || [])
      .filter(q => has(q.if) && !C.d.flags[q.id + 'Down'])
      .map(q => STORY.people[q.id].n);
  }
  if (what === 'leak') C.d.flags.leaked = 1;
  save();
  return true;
};
const tougher = J => (J.wren && SPY[J.wren.what].armour) || 1;

/* ---------- Priya ---------- */
const lab = () => (C.d.lab ??= { at: null, until: 0, made: [] });
const projects = () => Object.keys(LAB).filter(k => !lab().made.includes(k) && lab().at !== k);
const build = k => {
  if (lab().at || !projects().includes(k) || protoCost(k) > C.d.money) return false;
  pay(-protoCost(k), `Laboratory: ${about('priya').things[k].n.toLowerCase()}`);
  Object.assign(lab(), { at: k, from: C.d.day, until: C.d.day + protoDays(k) });
  save();
  return true;
};
// after some days have gone by
const tinker = () => {
  const L = lab();
  if (!L.at || C.d.day < L.until) return;
  L.made.push(L.at);
  if (LAB[L.at].flag) C.d.flags[LAB[L.at].flag] = 1;
  L.at = null;
};
// there is only one of each, and a mech has room for one
const fitProto = (k, id) => {
  for (const m of C.d.mechs) if (m.proto === k) delete m.proto;
  const m = C.d.mechs.find(q => q.id === id && !q.loan);
  if (m) m.proto = k;
  save();
};

export {
  ask,
  build,
  buyPart,
  cheap,
  clauses,
  favours,
  find,
  fitProto,
  here,
  lab,
  morePicks,
  nine,
  projects,
  rivalsMet,
  sign,
  smuggle,
  tinker,
  tougher,
  wages,
};
