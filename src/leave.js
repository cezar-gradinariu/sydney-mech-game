// Pilots who want some days off: who asks and when, what you can answer, and what they come home with. Nothing here
// draws anything (see base.js). The numbers are LEAVE in balance.js, the words LEAVES in harbour.js.
import { dice, ri } from './core.js';
import { LEAVE } from './balance.js';
import { STORY } from './paper.js';
import { C, act, has, part, pay, rare, save } from './company.js';
import { earned as points, wellness } from './crew.js';
import { earn } from './quirks.js';
import { worth } from './home.js';
import { gone } from './second.js';

const between = ([a, b]) => a + ((dice() * (b - a + 1)) | 0);
// next: the day somebody asks. ask: who is asking now, for how many days and why. news: what has happened since you last
// looked
const state = () => (C.d.leave ??= { next: C.d.day + between(LEAVE.every), ask: null, news: [] });
const away = () => C.d.pilots.filter(p => p.away && C.d.day < p.until),
  asking = () => {
    const { ask } = state(),
      p = ask && C.d.pilots.find(p => p.id === ask.id);
    // somebody who has been sent out asks again another time
    return p && !gone(p) ? { ...ask, p } : null;
  },
  sulking = p => (p.sulk ?? 0) > C.d.day,
  // the last mission of an act needs everybody
  tight = () =>
    STORY.missions.filter(m => !m.side && !C.d.done[m.id] && m.act === act() && has(m.if)).length < 2;
// who could be spared. Somebody has to stay
const spare = () => {
  const fit = C.d.pilots.filter(p => wellness(p) === 'fit'),
    most = C.d.pilots.length >= LEAVE.many ? LEAVE.most : 1;
  return fit.length > 1 && away().length < most ? fit.filter(p => !sulking(p)) : [];
};
// whoever you lean on most asks first
const pick = l => {
  const all = l.reduce((a, p) => a + 1 + (p.since ?? 0), 0);
  let n = dice() * all;
  return l.find(p => (n -= 1 + (p.since ?? 0)) < 0) ?? l.at(-1);
};
const reason = p => {
  const own = STORY.leaves[p.name];
  return own && dice() < LEAVE.own ? own : ri(STORY.leaves.any);
};
const tell = (p, text, bad) => state().news.push({ n: p.name, look: p.look, text, ...(bad && { bad }) });
const go = (p, days, why) => {
  Object.assign(p, { away: { back: why }, until: C.d.day + days, in: false, since: 0 });
  delete p.sulk;
  delete p.ill;
};
// how somebody comes home
const home = p => {
  const { back } = p.away;
  delete p.away;
  delete p.until;
  // somewhere to fish makes it last longer, and somebody always falls out of a boat and learns something
  const calm = (p.left ? LEAVE.calm.fights : 0) + worth('rods');
  if (calm) p.rested = calm;
  p.xp += worth('boats');
  delete p.left;
  let n = dice();
  const [what] = LEAVE.back.find(([, k]) => (n -= k) < 0) ?? LEAVE.back[0],
    says = t => tell(p, t, what === 'bruise');
  if (what === 'xp') {
    p.xp += LEAVE.xp;
    return says(`${back} And learned something on the way: ${LEAVE.xp} experience.`);
  }
  if (what === 'part') {
    const l = C.d.shop.items.filter(q => !rare(q));
    if (l.length) {
      const q = ri(l);
      C.d.store[q] = (C.d.store[q] || 0) + 1;
      return says(`${back} And brought something for Dot: ${part(q).n}, now in the store.`);
    }
  }
  if (what === 'tip') {
    C.d.tip = p.name;
    return says(
      `${back} And heard of a job that pays ${Math.round((LEAVE.tip - 1) * 100)}% more. It’s on the map.`,
    );
  }
  if (what === 'quirk') {
    const k = ['owl', 'hard'].find(k => !p.earned?.some(q => q.k === k)),
      n = k && earn(p, k);
    if (n) return says(`${back} Something has changed: ${n.toLowerCase()}.`);
  }
  if (what === 'bruise') {
    Object.assign(p, { ill: 'light', until: C.d.day + LEAVE.bruise });
    return says(`${back} With a bruise nobody is allowed to ask about.`);
  }
  says(back);
};
// some days have gone by
const leaveStep = () => {
  const L = state();
  for (const p of C.d.pilots) if (p.away && C.d.day >= p.until) home(p);
  const q = asking();
  // nobody gave an answer, so they take it for a yes
  if (q) {
    if (wellness(q.p) === 'fit') {
      go(q.p, q.days, q.back);
      tell(q.p, `Gone for ${q.days} days: ${q.why}.`);
    }
    L.ask = null;
  }
  if (C.d.over || C.d.day < L.next) return;
  const l = spare();
  if (!l.length || tight()) return;
  L.next = C.d.day + between(LEAVE.every);
  const p = pick(l),
    [why, days, back] = reason(p),
    n = between(days);
  if (dice() < LEAVE.warn) L.ask = { id: p.id, days: n, why, back };
  else {
    go(p, n, back);
    tell(p, `Left a note and went. ${n} days: ${why}.`);
  }
  // and sometimes a second one goes the same day
  const rest = spare().filter(o => o !== p);
  if (dice() < LEAVE.second && rest.length > 1) {
    const o = pick(rest),
      [why, days, back] = reason(o),
      n = between(days);
    go(o, n, back);
    tell(o, `Left a note and went. ${n} days: ${why}.`);
  }
};

/* ---------- what you say ---------- */
const answered = () => {
  state().ask = null;
  save();
};
const let_ = () => {
  const q = asking();
  if (!q) return;
  go(q.p, q.days, q.back);
  q.p.left = 1;
  answered();
};
const bribe = p => LEAVE.stay.cost + LEAVE.stay.point * points(p);
const keep = () => {
  const q = asking();
  if (!q || bribe(q.p) > C.d.money) return false;
  pay(-bribe(q.p), `To stay: ${q.p.name}`);
  q.p.since = 0;
  answered();
  return true;
};
const pouts = () => LEAVE.sulk.days - worth('swim');
const refuse = () => {
  const q = asking();
  if (!q) return;
  q.p.sulk = C.d.day + pouts();
  delete q.p.rested;
  answered();
};
// after all
const relent = p => {
  const [, days, back] = reason(p);
  go(p, between(days), back);
  p.left = 1;
  save();
};

/* ---------- what it does ---------- */
// the share of experience somebody gets, and afterwards the fight counts
const keen = p =>
  (sulking(p) ? LEAVE.sulk.xp : 1) * (C.d.day - (p.last ?? C.d.day) >= LEAVE.rusty.days ? LEAVE.rusty.k : 1);
const fought = (p, back) => {
  p.last = back;
  p.since = (p.since ?? 0) + 1;
  if (p.rested && !--p.rested) delete p.rested;
};
const moods = p => [
  ...(sulking(p)
    ? [
        ['stray', LEAVE.sulk.stray],
        ['slow', LEAVE.sulk.slow],
      ]
    : []),
  ...(p.rested ? [['stray', LEAVE.calm.stray]] : []),
];
const read = () => {
  state().news = [];
  save();
};

export {
  asking,
  away,
  bribe,
  fought,
  keen,
  keep,
  leaveStep,
  let_ as letThem,
  moods,
  pouts,
  read,
  refuse,
  relent,
  state as leaves,
  sulking,
};
