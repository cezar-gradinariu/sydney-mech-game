// The five factions who hire the company, sell to it, and remember. Nothing here draws anything (see base.js). The
// numbers are FACTION in balance.js, the words FACTIONS in harbour.js.
import { dice } from './core.js';
import { FACTION, KIND, COMPANY, STIM, WP } from './balance.js';
import { STORY } from './paper.js';
import { C, addMech, pay, price, save } from './company.js';

const IDS = Object.keys(STORY.factions);
// their pilots turn up like any other with a name. `by` keeps them apart: nobody pays for them, and they always come back
for (const f of IDS) {
  const { ace } = STORY.factions[f];
  STORY.rivals[`${f}Ace`] = { ...ace, by: f };
  STORY.people[`${f}Ace`] = { n: ace.n, job: ace.job, look: ace.look, foe: 1 };
}
const score = f => C.d.standing?.[f] ?? 0,
  // 0 despised, 1 disliked, 2 nothing much, 3 liked, 4 trusted
  level = f => FACTION.steps.filter(n => score(f) >= n).length,
  cut = f => FACTION.cut[level(f)],
  rate = f => (f ? FACTION.pay[level(f)] : 1);
const shift = (f, n) => {
  const was = score(f);
  (C.d.standing ??= {})[f] = Math.max(-FACTION.most, Math.min(FACTION.most, was + n));
  return C.d.standing[f] - was;
};
// what a job does to them if it is won: [who, how much]
const swing = J =>
  !J.by
    ? []
    : J.peace
      ? [[J.by, FACTION.peace]]
      : [
          [J.by, FACTION.won],
          [STORY.factions[J.by].rival, FACTION.rival],
        ];
// after a job. Says who thinks what of it now
const remembered = (J, won) =>
  (won ? swing(J) : J.by ? [[J.by, FACTION.lost]] : []).map(([f, n]) => [f, shift(f, n), level(f)]);

/* ---------- when they despise you ---------- */
// their pilots only come where enemies do, a wave or a group at a time
const OPEN = ['waves', 'bridge', 'town', 'search'];
// who may send somebody to this job
const grudge = J => {
  if (!J.job || J.peace || !OPEN.includes(J.kind)) return null;
  const l = IDS.filter(f => level(f) === 0 && f !== J.by);
  return l.length ? l[C.d.day % l.length] : null;
};
// settled when the job is taken
const ambush = J => {
  if (!J.grudge || dice() >= FACTION.ambush) return J.rivals;
  const n = (J.with?.waves ?? J.with?.groups)?.length ?? FACTION.at;
  return [...(J.rivals ?? []), { id: `${J.grudge}Ace`, at: Math.min(FACTION.at, n) }];
};
const sorry = f => {
  if (level(f) || FACTION.sorry.cost > C.d.money) return false;
  pay(-FACTION.sorry.cost, `A peace offering: ${STORY.factions[f].s}`);
  C.d.standing[f] = FACTION.sorry.to;
  save();
  return true;
};

/* ---------- when they trust you ---------- */
const own = (l, f) => Object.keys(l).find(k => l[k].by === f);
// what each of them has that nobody else sells. The Understorey has no mech of its own
const gear = f => ({ gun: `w:${own(WP, f)}`, stim: `s:${own(STIM, f)}`, mech: own(KIND, f) });
const mechPrice = k => Math.round((KIND[k].t * COMPANY.mech * FACTION.mech.k) / 5) * 5;
const has = f => C.d.mechs.some(m => m.k === gear(f).mech);
// why it isn't for sale to you, or nothing
const notYet = (f, what) => {
  const { gun, mech } = gear(f);
  if (what === 'mech' && !mech) return 'none';
  if (what === 'mech')
    return score(f) < FACTION.mech.from ? 'top' : has(f) ? 'have' : mechPrice(mech) > C.d.money ? 'dear' : '';
  if (level(f) < 4) return 'trust';
  // there is only one of the gun at a time
  if (what === 'gun' && C.d.sold?.[f] === C.d.shop.until) return 'later';
  return price(gear(f)[what]) > C.d.money ? 'dear' : gun ? '' : 'later';
};
const buyGear = (f, what) => {
  if (notYet(f, what)) return false;
  const p = gear(f)[what],
    { s } = STORY.factions[f];
  if (what === 'mech') {
    pay(-mechPrice(p), `${s}: ${KIND[p].name}`);
    addMech(p);
  } else {
    pay(-price(p), `${s}: ${(what === 'gun' ? WP : STIM)[p.slice(2)].n.toLowerCase()}`);
    const [to, k] = what === 'stim' ? [C.d.stims, p.slice(2)] : [C.d.store, p];
    to[k] = (to[k] || 0) + 1;
    // another when the port has new things too
    if (what === 'gun') (C.d.sold ??= {})[f] = C.d.shop.until;
  }
  save();
  return true;
};

export {
  IDS,
  ambush,
  buyGear,
  cut,
  gear,
  grudge,
  level,
  mechPrice,
  notYet,
  rate,
  remembered,
  score,
  shift,
  sorry,
  swing,
};
