// What is special about the company's pilots and its mechs: what they start with, what they pick up on the way, and what
// that does in a fight and to the books. Nothing here draws anything. The lists are PILOT_QUIRK, EARNED and OWN_QUIRK in
// balance.js. What they do in the fight itself is in traits.js.
import { dice } from './core.js';
import { EARNED, KIND, OWN_QUIRK, PILOT_QUIRK, QUIRKS } from './balance.js';
import { STORY } from './paper.js';
import { game } from './state.js';
import { C, pay, save } from './company.js';
import { level } from './factions.js';
import { moods, sulking } from './leave.js';
import { mates, rush } from './squad.js';
import { always, giveTraits, quirkOf } from './traits.js';

const NONE = {};
const nameOf = p => p.name ?? p.n,
  born = p => PILOT_QUIRK[nameOf(p)] ?? NONE,
  has = (p, k) => (p.earned ?? []).find(q => q.k === k);
// every quirk of a pilot, in words: { n, good, bad, left }. The first is the one they came with
const quirksOf = p =>
  [
    born(p),
    ...(p.earned ?? []).map(q => {
      const E = EARNED.all[q.k],
        say = t => t?.replace('#', q.who ?? '');
      return { k: q.k, n: E.n, good: say(E.good), bad: say(E.bad), left: q.left };
    }),
    sulking(p) && {
      n: 'Sulking',
      bad: 'Shots stray 10% more, does what you say a second later, and learns half as much',
    },
    p.rested && { n: 'Rested', good: 'Shots stray 10% less', left: p.rested },
  ].filter(Boolean);
// and of one of the company's mechs
const marksOf = m => [quirkOf(m.k) ?? NONE, ...(m.own ?? []).map(k => ({ k, ...OWN_QUIRK.all[k] }))];

/* ---------- in the fight ---------- */
const seat = (m, p, own) => {
  const Q = born(p);
  giveTraits(m, Q.do);
  for (const q of p.earned ?? []) giveTraits(m, EARNED.all[q.k].do);
  Object.assign(m, {
    clear: Q.clear,
    sporting: Q.sport,
    chase: Q.chase,
    mourn: Q.mourn,
    grudge: has(p, 'grudge')?.id,
    chum: has(p, 'mates')?.who,
  });
  if (has(p, 'shy')) m.fit.range += EARNED.shy.back;
  if (Q.luck) {
    const [good, up, bad, down] = Q.luck,
      n = dice();
    m.form = n < good ? up : n < good + bad ? down : 1;
    if (m.form !== 1) giveTraits(m, [['dmg', m.form]]);
  }
  if (Q.bold && dice() < Q.bold) rush(m, null, QUIRKS.rash.bold);
  giveTraits(m, moods(p));
  wear(m, own);
};
// what the mech itself has picked up
const wear = (m, own) => {
  for (const k of own?.own ?? []) giveTraits(m, OWN_QUIRK.all[k].do);
  m.lucky = !!own?.own?.includes('lucky');
};
// everybody is in place. team: [{ p, m }] as it was chosen, yours is the mech you drive
const settleIn = (team, yours) => {
  wear(game.me, yours);
  team.forEach(({ p, m }, i) => mates[i] && seat(mates[i].m, p, m));
  // and what some of them do for the rest
  team.forEach(({ p }, i) => {
    const { aura } = born(p),
      by = mates[i]?.m;
    if (!aura || !by) return;
    for (const o of [game.me, ...mates.map(q => q.m)])
      if (o !== by || (aura.all && !aura.others)) giveTraits(o, aura.do, by, aura.within);
  });
};

/* ---------- on the books ---------- */
// why somebody won't come along, or nothing
const unwilling = (p, J = C.d.going) => {
  const Q = born(p);
  if (Q.off != null && C.d.day % 7 === Q.off) return 'It’s Thursday, and Merle never works on a Thursday';
  return Q.picky && J?.by && level(J.by) < 2 ? `${nameOf(p)} won’t work for ${STORY.factions[J.by].s}` : '';
};
// the share of something a mech and its driver make of it: what repairs cost, or experience. all: of the others too
const shareOf = (k, { p, m, team = [] } = {}) =>
  always(
    k,
    quirkOf(m?.k)?.do,
    ...(m?.own ?? []).map(q => OWN_QUIRK.all[q].do),
    p && born(p).do,
    ...team.map(q => born(q).aura?.do),
  );
const risk = (p, team) =>
  team.filter(q => q !== p).reduce((a, q) => a * (born(q).save ?? 1), 1) * (has(p, 'hard') ? 0.5 : 1);
const sum = (k, team) => team.reduce((a, p) => a + (born(p)[k] ?? 0), 0);

/* ---------- what a fight leaves behind ---------- */
// one more for a pilot. Nobody has more than so many, and then the oldest goes. Says what it is, or nothing
const earn = (p, k, more = {}) => {
  const E = EARNED[k] ?? NONE,
    l = (p.earned ??= []),
    was = has(p, k);
  if (born(p).calm && (k === 'shaken' || k === 'shy')) return null;
  const q = { k, ...(E.for && { left: E.for }), ...more };
  if (was) {
    Object.assign(was, q);
    return null;
  }
  l.push(q);
  if (l.length > EARNED.most) l.shift();
  return EARNED.all[k].n;
};
const shed = (p, k) => void (p.earned = (p.earned ?? []).filter(q => q.k !== k));
// team: [{ p, what, down, by, left }] of everybody who came home or didn't. Says what is new: [name, quirk]
const afterwards = (team, { won, how, night, giants, beaten }) => {
  const news = [],
    add = (p, k, more) => {
      const n = earn(p, k, more);
      if (n) news.push([p.name, n]);
    },
    home = team.filter(q => q.what !== 'dead');
  for (const { p } of home) {
    // what only lasts some fights
    p.earned = (p.earned ?? []).filter(q => q.left == null || --q.left > 0);
    if (!won && how !== 'left') shed(p, 'over');
    if (beaten.includes(has(p, 'grudge')?.id)) shed(p, 'grudge');
  }
  for (const { p, what, down, by, left } of home) {
    if (how === 'left') continue;
    if (down) {
      p.downs = (p.downs ?? 0) + 1;
      if (what === 'grave') p.graves = (p.graves ?? 0) + 1;
      if (by?.rival && !beaten.includes(by.rival.id)) add(p, 'grudge', { id: by.rival.id, who: by.rival.n });
      if (dice() < EARNED.shaken.chance) add(p, 'shaken');
      if (p.downs === EARNED.hard.downs) add(p, 'hard');
      if (p.graves === EARNED.shy.graves && what === 'grave') add(p, 'shy');
    }
    if (giants && won) {
      const was = p.giants ?? 0;
      p.giants = was + giants;
      if (was < EARNED.giant.kills && p.giants >= EARNED.giant.kills) add(p, 'giant');
    }
    if (night && (p.nights = (p.nights ?? 0) + 1) === EARNED.owl.nights) add(p, 'owl');
    p.streak = won && !down && left > EARNED.over.left ? (p.streak ?? 0) + 1 : 0;
    if (p.streak === EARNED.over.wins) add(p, 'over');
  }
  // those who were both there, and both walked home
  const up = how === 'left' ? [] : home.filter(q => !q.down).map(q => q.p);
  for (const p of up)
    for (const o of up) {
      if (p === o) continue;
      const n = ((p.with ??= {})[o.id] = (p.with[o.id] ?? 0) + 1);
      if (n === EARNED.mates.fights && !has(p, 'mates')) add(p, 'mates', { id: o.id, who: o.name });
    }
  for (const { p } of team.filter(q => q.what === 'dead')) lost(p, add);
  return news;
};
// somebody won't come back, and their best mate takes it hard
const lost = (p, add = earn) => {
  for (const o of C.d.pilots)
    if (o !== p && has(o, 'mates')?.id === p.id) {
      shed(o, 'mates');
      add(o, 'grieving');
    }
};

/* ---------- a mech with a history ---------- */
const GOOD = Object.keys(OWN_QUIRK.all).filter(k => !OWN_QUIRK.all[k].fix),
  BAD = Object.keys(OWN_QUIRK.all).filter(k => OWN_QUIRK.all[k].fix);
const gains = (m, l) => {
  const free = l.filter(k => !m.own?.includes(k));
  if (!free.length) return null;
  const k = free[(dice() * free.length) | 0];
  (m.own ??= []).push(k);
  if (m.own.length > OWN_QUIRK.most) m.own.shift();
  return OWN_QUIRK.all[k].n;
};
// one more fight for it
const wentOut = m => {
  m.trips = (m.trips ?? 0) + 1;
  return m.trips % OWN_QUIRK.every === 0 && dice() < OWN_QUIRK.chance
    ? gains(
        m,
        GOOD.filter(k => !OWN_QUIRK.all[k].wreck),
      )
    : null;
};
// put back together from a wreck
const rebuilt = m => (dice() < OWN_QUIRK.rebuilt ? gains(m, dice() < OWN_QUIRK.wrecked ? BAD : GOOD) : null);
// what it costs to be rid of a bad one
const fixing = (m, k) => {
  const { from, at, more } = OWN_QUIRK.given,
    { t } = KIND[m.k],
    full = m.bought ?? from + (t - at) * more;
  return Math.round((full * OWN_QUIRK.all[k].fix) / 5) * 5;
};
const fix = (m, k) => {
  const n = fixing(m, k);
  if (n > C.d.money || !m.own?.includes(k)) return false;
  pay(-n, `${OWN_QUIRK.all[k].n} seen to: ${KIND[m.k].name}`);
  m.own = m.own.filter(q => q !== k);
  m.until = Math.max(C.d.day, m.until ?? 0) + OWN_QUIRK.days;
  save();
  return true;
};

export {
  earn,
  afterwards,
  born as temper,
  fix,
  fixing,
  has as earnedBy,
  lost,
  marksOf,
  quirksOf,
  rebuilt,
  risk,
  settleIn,
  shareOf,
  sum as sumOf,
  unwilling,
  wentOut,
};
