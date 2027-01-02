// Claims on other people's water, what you owe for the company, and who would come to the table. Nothing here draws
// anything (see base.js). The numbers are CLAIMS in balance.js, the words CLAIMS, SCENES and QUARRELS in paper.js.
import { CLAIMS, HOME, KIND } from './balance.js';
import { STORY } from './paper.js';
import { C, has, pay, save, worth as priceOf } from './company.js';
import { abroad } from './second.js';

const IDS = Object.keys(CLAIMS.worth);
const flags = () => C.d.flags,
  flag = (id, how) => id + how[0].toUpperCase() + how.slice(1),
  HOWS = ['kept', 'cashed', 'sold'];
// how it was settled: kept, cashed or sold, `held` for one you have and haven't settled, or nothing
const state = id => HOWS.find(h => flags()[flag(id, h)]) ?? (has(STORY.claims[id].from) ? 'held' : null);
// nobody has any before a campaign has begun
const held = () => (C.d ? IDS.filter(state) : []);
// half, when the mission that took you there went wrong
const value = id =>
  Math.round(CLAIMS.worth[id] * (C.d.done[STORY.claims[id].at] === 'lost' ? CLAIMS.lost : 1));

/* ---------- what you owe ---------- */
// credit: claims Voss has had and that haven't been counted yet. over: what stood over from last time
const debt = () => (C.d.debt ??= { credit: 0, over: 0, paid: [] });
const settle = (id, how) => {
  for (const h of HOWS) delete flags()[flag(id, h)];
  flags()[flag(id, how)] = 1;
  if (how === 'cashed') pay(value(id), `Collected: ${STORY.claims[id].n}`);
  if (how === 'sold') debt().credit += value(id);
};
// the next payment there will be, if any, and what it comes to after everything she has had already
const next = () =>
  flags().desk || flags().refused ? null : Object.keys(CLAIMS.due).find(k => !debt().paid.includes(k));
const due = k => Math.max(0, CLAIMS.due[k] + debt().over - debt().credit);
const cross = (k, over = 0) => {
  const D = debt();
  D.credit = Math.max(0, D.credit - CLAIMS.due[k] - D.over);
  D.over = over;
  D.paid.push(k);
};
// what the Auditor could take instead: [what, its name, takes it]. Never the only mech that is yours
const things = () => {
  const own = C.d.mechs.filter(m => !m.loan && !abroad(m)),
    H = C.d.home.lv;
  return [
    ...(own.length > 1
      ? own.map(m => [
          `The ${KIND[m.k].name}.`,
          () => {
            C.d.mechs = C.d.mechs.filter(q => q !== m);
            for (const p of C.d.pilots) if (p.mech === m.id) Object.assign(p, { mech: null, in: false });
            if (C.d.mine === m.id) C.d.mine = (C.d.mechs.find(q => !abroad(q)) ?? C.d.mechs[0]).id;
          },
          priceOf(m),
        ])
      : []
    ).sort((a, b) => a[2] - b[2]),
    ...Object.keys(HOME.rooms)
      .filter(k => H[k] > 0)
      .map(k => [`The ${STORY.rooms[k].n.toLowerCase()}. Lock it and take the key.`, () => (H[k] = 0)]),
    ...IDS.filter(id => state(id) === 'kept').map(id => [
      `The claim on ${STORY.claims[id].n}.`,
      () => {
        for (const h of HOWS) delete flags()[flag(id, h)];
        flags()[flag(id, 'sold')] = 1;
      },
    ]),
  ];
};
// how a payment can be answered: [what you say, what it sets, the reply, what it does]
const payment = k => {
  const n = due(k),
    A = STORY.auditor;
  if (!n) return [[A.nothing[0], {}, A.nothing[1], () => cross(k)]];
  if (C.d.money >= n)
    return [
      [
        A.pay[0](n),
        {},
        A.pay[1],
        () => {
          pay(-n, 'Southern Cross Surety: a payment');
          cross(k);
        },
      ],
    ];
  // whatever is in the till, but for a few days' wages
  const till = Math.max(0, C.d.money - CLAIMS.leave),
    empty = () => till && pay(-till, 'Southern Cross Surety: what was in the till'),
    l = things();
  return l.length
    ? l.map(([what, does]) => [
        what,
        {},
        A.took,
        () => {
          empty();
          does();
          cross(k);
        },
      ])
    : [
        [
          A.over[0],
          {},
          A.over[1],
          () => {
            empty();
            cross(k, n - till);
          },
        ],
      ];
};

/* ---------- the table ---------- */
const kept = who => IDS.some(id => STORY.claims[id].who === who && state(id) === 'kept'),
  // nobody sits down with whoever burnt their neighbours' houses
  willing = () =>
    IDS.map(id => STORY.claims[id].who).filter(who => {
      const { never } = STORY.chairs[who];
      return kept(who) && !(never && has(never));
    });
// pairs who would both come, and who can't be in a room together: [who stays, who walks out]
const quarrels = () => {
  const l = willing();
  return STORY.quarrels.filter(q => q.pair.every(w => l.includes(w)) && !has(q.settled));
};
// everybody who would sit down today. One of a pair that still quarrels walks out, but for the one who stays to read
// Len's working, if everybody has it
const table = () => {
  const out = quarrels().map(q => q.pair[1]);
  if (flags().published) out.shift();
  return willing().filter(w => !out.includes(w));
};
// one claim, once, for half as much again as it was worth
const lost = () => (flags().bought ? [] : IDS.filter(id => ['cashed', 'sold'].includes(state(id)))),
  backPrice = id => Math.round((value(id) * CLAIMS.back) / 5) * 5;
const putBack = id => {
  if (!lost().includes(id) || backPrice(id) > C.d.money) return false;
  pay(-backPrice(id), `Put back: ${STORY.claims[id].n}`);
  settle(id, 'kept');
  flags().bought = id;
  save();
  return true;
};

export {
  IDS,
  backPrice,
  cross,
  debt,
  due,
  held,
  lost,
  next,
  payment,
  putBack,
  quarrels,
  settle,
  state,
  table,
  value,
};
