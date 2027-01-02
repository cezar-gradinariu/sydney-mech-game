// The company's pilots: what they are good at, how they get hurt, and what the doctor and the academy can do. Nothing
// here draws anything (see base.js). The numbers are CREW in balance.js.
import { dice } from './core.js';
import { CREW, LEVEL, STIM, TRADE } from './balance.js';
import { STORY } from './paper.js';
import { C, lot, pay, restock, save } from './company.js';
import { count, opens, share, sum } from './career.js';
import { smuggle } from './deals.js';
import { classes, mates, step, worth } from './home.js';
import { gone } from './second.js';
import { lost, shareOf, sumOf } from './quirks.js';

const SKILLS = Object.keys(CREW.skills);
const none = () => Object.fromEntries(SKILLS.map(s => [s, 0]));
// what a point of it does for them, in words
const tells = (s, n) => {
  const { does, k, also } = CREW.skills[s];
  return does.replace(/#(\w*)/g, (_, q) => `${Math.min(100, Math.round(n * (q ? also[q] : k) * 100))}%`);
};
const known = p => Object.values(p.skills ?? {}).reduce((a, n) => a + n, 0);
// a pilot of the company, from somebody in the story
const pilot = p => ({
  id: C.d.next++,
  name: p.n,
  about: p.about,
  look: p.look,
  skills: { ...none(), ...p.skills },
  mech: null,
  in: false,
  fights: 0,
  ...fresh(),
});
// xp: towards the next point. due: points they have earned and not used. path: what they learned, in order
const fresh = () => ({ xp: 0, due: 0, kills: 0, assists: 0, path: [] });
// a campaign saved when there were ten skills, and up to 21 points. Each of the six takes the best of what went into it,
// and what that leaves over comes back as points to use. Whoever had more than there can be now loses what they know
// least about
const merge = p => {
  const M = CREW.merged,
    old = Object.entries(p.skills);
  if (!old.some(([s]) => M[s])) return;
  const had = known(p) + (p.due ?? 0),
    now = none();
  for (const [s, n] of old) {
    const to = M[s] ?? s;
    if (to in now) now[to] = Math.max(now[to], n);
  }
  p.skills = now;
  while (known(p) > CREW.cap) {
    const s = SKILLS.filter(s => now[s] > 0).reduce((a, s) => (now[s] <= now[a] ? s : a));
    now[s]--;
  }
  p.due = Math.max(0, Math.round((had * CREW.cap) / CREW.was) - known(p));
  p.path = (p.path ?? []).map(s => M[s] ?? s);
};
// a campaign saved before pilots had skills
const catchUp = () => {
  C.d.fallen ??= [];
  C.d.pilots.forEach(p => {
    if (!p.skills) {
      const { look, about, skills } = STORY.crew.find(q => q.n === p.name) ?? STORY.crew[0];
      Object.assign(p, { look, about, skills: { ...none(), ...skills }, fights: 0 });
    }
    merge(p);
    // or before there were as many
    p.skills = { ...none(), ...p.skills };
    // or before they had experience
    if (p.xp == null) Object.assign(p, fresh());
    p.assists ??= 0;
    p.path ??= [];
    // or when points cost more, and there was no end to them
    p.due = due(p);
    settle(p);
  });
  // or before you learned anything yourself
  count();
  if (!C.d.recruits) freshFaces();
  if (!C.d.counter || !C.d.stims) {
    C.d.stims ??= {};
    smuggle();
  }
  // or before the chandler ran out of things
  if (!C.d.shop) restock();
  // or had as many as you liked of everything
  C.d.shop.left ??= Object.fromEntries(C.d.shop.items.map(p => [p, lot(p)]));
  // and before anybody was introduced
  for (const id in C.d.done) C.d.flags[id + 'Met'] = 1;
};

/* ---------- who can go ---------- */
const daysLeft = p => Math.max(0, (p.until ?? 0) - C.d.day);
// grave: waiting for the doctor's decision. out: on a job of their own. light: can fight if they must. Otherwise nobody goes out hurt or in class
const state = p => {
  if (p.ill === 'grave') return 'grave';
  if (gone(p)) return 'out';
  if (p.away) return 'leave';
  if (!daysLeft(p)) return 'fit';
  return p.ill || 'training';
};
const ready = p => ['fit', 'light'].includes(state(p));
// what they are worth in a fight: being hurt costs a point of everything, and what Sunny sells adds some, even beyond
// the top
const inFight = p =>
  Object.fromEntries(
    SKILLS.map(s => [
      s,
      Math.max(0, p.skills[s] - (state(p) === 'light' ? 1 : 0)) + (STIM[p.stim]?.up[s] ?? 0),
    ]),
  );
// how many of something there are for `p`, beside what the others have been given
const doses = (k, p) => (C.d.stims[k] || 0) - C.d.pilots.filter(q => q !== p && q.stim === k).length;
const dose = (p, k) => {
  if (k && doses(k, p) < 1) return false;
  if (k) p.stim = k;
  else delete p.stim;
  save();
  return true;
};
// time heals
const heal = () => {
  for (const p of C.d.pilots) if (p.ill !== 'grave' && !daysLeft(p)) delete p.ill;
};

/* ---------- after a fight ---------- */
const lose = (p, how) => {
  C.d.pilots = C.d.pilots.filter(q => q !== p);
  C.d.fallen.push({ n: p.name, look: p.look, day: C.d.day, how });
  if (how !== 'in battle') lost(p);
};
// how likely it is that somebody who is shot down dies. share: of the usual chance
const badly = (p, share) =>
    (state(p) === 'light' ? CREW.hurt.again : 1) *
    (LEVEL[C.d.level] ?? LEVEL.normal).hurt *
    worth('berth') *
    share *
    shareOf('hurt', { p }),
  mortal = (p, share = 1) => Math.min(1, CREW.hurt.dead * badly(p, share));
// what the fight did to a pilot. `down`: their mech was destroyed. `left`: the armour it came home with, from 0 to 1.
// Says what happened, or nothing
// share: of the usual chance that it ends badly
const wounds = (p, down, left, share = 1) => {
  const H = CREW.hurt,
    hurt = (state(p) === 'light' ? H.again : 1) * (LEVEL[C.d.level] ?? LEVEL.normal).hurt,
    roll = dice();
  p.fights++;
  // somebody starts on them before they are home
  const bad = badly(p, share);
  if (down) {
    if (roll < H.dead * bad) {
      lose(p, 'in battle');
      return 'dead';
    }
    if (roll < (H.dead + H.grave) * bad) {
      p.ill = 'grave';
      p.in = false;
      delete p.until;
      return 'grave';
    }
    if (roll < (H.dead + H.grave + H.light) * hurt) return scratch(p);
    return 'out';
  }
  if (left < H.battered && roll < H.knock * hurt) return scratch(p);
  return null;
};
// what they took is used up, and may have its price. `what` the fight did to them. Says how it went wrong, or nothing
const comeDown = (p, what) => {
  const k = p.stim,
    D = STIM[k];
  if (!D) return null;
  delete p.stim;
  if (!--C.d.stims[k]) delete C.d.stims[k];
  // somebody worse off won't notice
  if (what === 'dead' || what === 'grave' || !(dice() < (D.risk ?? 0))) return null;
  if (D.bad === 'sick') {
    if (what === 'light') return null;
    scratch(p);
  }
  return D.bad;
};
/* ---------- knowing a mech ---------- */
// `who` is a pilot, or the campaign itself for you. How many steps they have taken with a kind of mech
const knows = (who, k) => CREW.know.after.filter(n => (who.flown?.[k] ?? 0) >= n).length;
const flew = (who, k) => {
  who.flown ??= {};
  who.flown[k] = (who.flown[k] ?? 0) + 1;
};
/* ---------- experience ---------- */
// points to use now
const due = p => Math.max(0, Math.min(p.due ?? 0, CREW.cap - known(p))),
  // all they have, used or not, and wherever they came from
  points = p => known(p) + due(p),
  full = p => points(p) >= CREW.cap,
  need = p => CREW.xp.first + CREW.xp.more * points(p),
  rank = p => CREW.ranks.findLast(([n]) => points(p) >= n)[1];
// what they are good at, in a word or two. Of two skills just as good, the one that got there first counts
const trade = p => {
  const at = s => (p.path ?? []).lastIndexOf(s),
    l = SKILLS.filter(s => p.skills?.[s] > 0).sort((a, b) => p.skills[b] - p.skills[a] || at(a) - at(b)),
    [a, b] = l.slice(0, 2).sort((q, r) => SKILLS.indexOf(q) - SKILLS.indexOf(r));
  if (!a) return TRADE.none;
  if (!b) return TRADE.one[a];
  return l.length > 3 && p.skills[l[0]] === 1 ? TRADE.jack : TRADE.two[a][b];
};
// experience turned into points, as far as it goes. Says how many
const settle = p => {
  let up = 0;
  while (!full(p) && p.xp >= need(p)) {
    p.xp -= need(p);
    p.due++;
    up++;
  }
  if (full(p)) p.xp = 0;
  return up;
};
// what a fight taught somebody who came home. `did`: kills, assists and how many of those
// they found, volleys of missiles they threw off, and whether
// nobody caught them at a quiet job. Whoever walked away only has what they did to show for it. Says what they got, and
// how many points that made
// more: a share on top, for what they are like and who was with them
const gain = (p, { kills = 0, assists = 0, finds = 0, astray = 0, unseen = false }, how, fog, more = 1) => {
  const X = CREW.xp,
    stayed = how !== 'left',
    got = {
      fought: stayed ? X.fought : 0,
      won: stayed && how !== 'lost' ? X.won : 0,
      kills: kills * X.kill,
      found: finds * X.found,
      jammed: (assists - finds) * X.jammed,
      astray: Math.min(X.astrays, astray * X.astray),
      unseen: stayed && unseen ? X.unseen : 0,
    },
    was = rank(p),
    top = full(p),
    // `fog`: they remember none of it
    all = fog || top ? 0 : Math.round(Object.values(got).reduce((a, n) => a + n, 0) * share('xp') * more);
  p.kills += kills;
  p.assists += assists;
  p.xp += all;
  const up = settle(p),
    now = rank(p);
  return { ...got, all, n: kills, finds, jams: assists - finds, up, top, rank: now === was ? null : now };
};
// the last time they learned it no longer counts
const forget = (p, s) => {
  const i = p.path.lastIndexOf(s);
  if (i >= 0) p.path.splice(i, 1);
};
// a point used
const learn = (p, s) => {
  if (due(p) < 1 || !(p.skills[s] < CREW.top)) return false;
  p.skills[s]++;
  p.path.push(s);
  p.due--;
  save();
  return true;
};
// and taken back
const unlearn = (p, s) => {
  if (!p.skills[s]) return false;
  p.skills[s]--;
  forget(p, s);
  p.due++;
  save();
  return true;
};
// days more or less in bed: what you have learned, and whoever looks after them
const healing = () => sum('heal') - sumOf('heal', C.d.pilots);
// some need to put their feet up after every fight
const breather = (p, n) => {
  if (!n || p.ill) return;
  p.ill = 'off';
  p.until = C.d.day + (C.d.going?.days ?? 0) + n;
};
const scratch = p => {
  const [a, b] = CREW.hurt.days;
  p.ill = 'light';
  // counted from when they are home again
  p.until =
    C.d.day +
    (C.d.going?.days ?? 0) +
    Math.max(1, a + ((dice() * (b - a + 1)) | 0) - step('ward') - worth('gym') + healing());
  return 'light';
};

/* ---------- the doctor ---------- */
// rest is safe, slow, and costs them something. The operation is quick and dear, and may go wrong
const rest = p => {
  p.ill = 'rest';
  p.until = C.d.day + Math.max(1, worth('ward') - worth('gym') + healing());
  const best = SKILLS.reduce((a, s) => (p.skills[s] > p.skills[a] ? s : a));
  if (p.skills[best]) {
    p.skills[best]--;
    forget(p, best);
    // the next point costs less now, but lying in bed doesn't earn it
    p.xp = Math.min(p.xp, need(p) - 1);
  }
  save();
  return p.skills[best] >= 0 ? best : null;
};
const operate = p => {
  if (C.d.money < CREW.surgery.cost) return null;
  pay(-CREW.surgery.cost, `Operation: ${p.name}`);
  const well = dice() >= CREW.surgery.risk * (C.d.flags.ward ? CREW.surgery.ward : 1);
  if (well) {
    p.ill = 'surgery';
    p.until = C.d.day + Math.max(1, CREW.surgery.days + healing());
  } else lose(p, 'on the table');
  save();
  return well;
};

/* ---------- the academy ---------- */
const price = (p, s) => CREW.train.cost * (p.skills[s] + 1),
  long = (p, s) => Math.max(1, CREW.train.days * (p.skills[s] + 1) - worth('hall'));
const inClass = () => C.d.pilots.filter(p => state(p) === 'training').length;
// why not, or nothing
const noClass = (p, s) =>
  state(p) !== 'fit'
    ? 'Not now'
    : p.skills[s] >= CREW.top || full(p)
      ? 'Nothing left to learn'
      : inClass() >= classes()
        ? 'The class is full'
        : price(p, s) > C.d.money
          ? 'Too dear'
          : '';
const train = (p, s) => {
  if (noClass(p, s)) return false;
  pay(-price(p, s), `Academy: ${p.name}`);
  p.until = C.d.day + long(p, s);
  p.skills[s]++;
  p.path.push(s);
  p.in = false;
  save();
  return true;
};
// people who would like to be pilots. Nobody the company has known turns up again
const strangers = () => {
    const known = new Set([...C.d.pilots.map(p => p.name), ...(C.d.fallen ?? []).map(p => p.n)]);
    return STORY.recruits.filter(p => !known.has(p.n)).sort(() => dice() - 0.5);
  },
  asking = () => CREW.hire.n + opens('asks');
const freshFaces = () => {
  C.d.recruits = strangers()
    .slice(0, asking())
    .map(p => p.n);
  C.d.asked = C.d.day;
};
// one gives up, and somebody else asks. They come and go by themselves, not with the port's ships
const comeAndGo = () => {
  if (C.d.day - (C.d.asked ?? 0) < CREW.hire.days) return;
  C.d.asked = C.d.day;
  const l = C.d.recruits,
    next = strangers().filter(p => !l.includes(p.n));
  if (l.length >= asking()) l.splice((dice() * l.length) | 0, 1);
  for (const p of next.slice(0, asking() - l.length)) l.push(p.n);
};
const fee = p =>
  CREW.hire.fee + CREW.hire.point * Object.values({ ...none(), ...p.skills }).reduce((a, n) => a + n, 0);
const recruits = () => C.d.recruits.map(n => STORY.recruits.find(p => p.n === n)).filter(Boolean);
const hire = p => {
  if (C.d.pilots.length >= mates() || fee(p) > C.d.money) return false;
  pay(-fee(p), `Signed up: ${p.n}`);
  C.d.recruits = C.d.recruits.filter(n => n !== p.n);
  C.d.pilots.push(pilot(p));
  save();
  return true;
};
const letGo = p => {
  C.d.pilots = C.d.pilots.filter(q => q !== p);
  save();
};

export {
  SKILLS,
  breather,
  catchUp,
  comeDown,
  daysLeft,
  dose,
  doses,
  due,
  fee,
  flew,
  full,
  comeAndGo,
  freshFaces,
  gain,
  heal,
  hire,
  inFight,
  knows,
  learn,
  unlearn,
  letGo,
  mortal,
  long,
  need,
  noClass,
  operate,
  pilot,
  points,
  points as earned,
  price as lesson,
  rank,
  ready,
  recruits,
  rest,
  state as wellness,
  trade,
  train,
  wounds,
  tells,
};
