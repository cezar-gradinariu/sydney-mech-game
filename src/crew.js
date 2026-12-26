// The company's pilots: what they are good at, how they get hurt, and what the doctor and the academy can do. Nothing
// here draws anything (see base.js). The numbers are CREW in balance.js.
import { CREW } from './balance.js';
import { STORY } from './tide.js';
import { C, pay, save } from './company.js';
import { smuggle } from './deals.js';

const SKILLS = Object.keys(CREW.skills);
const pick = l => l[(Math.random() * l.length) | 0];
const none = () => Object.fromEntries(SKILLS.map(s => [s, 0]));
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
});
// a campaign saved before pilots had skills
const catchUp = () => {
  C.d.fallen ??= [];
  C.d.pilots.forEach(p => {
    if (p.skills) return;
    const { look, about, skills } = STORY.crew.find(q => q.n === p.name) ?? STORY.crew[0];
    Object.assign(p, { look, about, skills: { ...none(), ...skills }, fights: 0 });
  });
  if (!C.d.recruits) freshFaces();
  if (!C.d.counter) smuggle();
  // and before anybody was introduced
  for (const id in C.d.done) C.d.flags[id + 'Met'] = 1;
};

/* ---------- who can go ---------- */
const daysLeft = p => Math.max(0, (p.until ?? 0) - C.d.day);
// grave: waiting for the doctor's decision. light: can fight if they must. Otherwise nobody goes out hurt or in class
const state = p => {
  if (p.ill === 'grave') return 'grave';
  if (!daysLeft(p)) return 'fit';
  return p.ill || 'training';
};
const ready = p => ['fit', 'light'].includes(state(p));
// what they are worth in a fight: being hurt costs a point of everything
const inFight = p =>
  Object.fromEntries(SKILLS.map(s => [s, Math.max(0, p.skills[s] - (state(p) === 'light' ? 1 : 0))]));
// time heals
const heal = () => {
  for (const p of C.d.pilots) if (p.ill !== 'grave' && !daysLeft(p)) delete p.ill;
};

/* ---------- after a fight ---------- */
const lose = (p, how) => {
  C.d.pilots = C.d.pilots.filter(q => q !== p);
  C.d.fallen.push({ n: p.name, look: p.look, day: C.d.day, how });
};
// what the fight did to a pilot. `down`: their mech was destroyed. `left`: the armour it came home with, from 0 to 1.
// Says what happened, or nothing
const wounds = (p, down, left, won) => {
  const H = CREW.hurt,
    hurt = state(p) === 'light' ? H.again : 1,
    roll = Math.random();
  p.fights++;
  if (down) {
    if (roll < H.dead * hurt) {
      lose(p, 'in battle');
      return 'dead';
    }
    if (roll < (H.dead + H.grave) * hurt) {
      p.ill = 'grave';
      p.in = false;
      delete p.until;
      return 'grave';
    }
    if (roll < (H.dead + H.grave + H.light) * hurt) return scratch(p);
    return 'out';
  }
  if (left < H.battered && roll < H.knock * hurt) return scratch(p);
  // a fight you come home from teaches you something, now and then
  const more = SKILLS.filter(s => p.skills[s] < CREW.top);
  if (won && more.length && Math.random() < CREW.learn) {
    const s = pick(more);
    p.skills[s]++;
    return s;
  }
  return null;
};
const scratch = p => {
  const [a, b] = CREW.hurt.days;
  p.ill = 'light';
  // counted from when they are home again
  p.until = C.d.day + (C.d.going?.days ?? 0) + a + ((Math.random() * (b - a + 1)) | 0);
  return 'light';
};

/* ---------- the doctor ---------- */
// rest is safe, slow, and costs them something. The operation is quick and dear, and may go wrong
const rest = p => {
  p.ill = 'rest';
  p.until = C.d.day + CREW.rest.days;
  const best = SKILLS.reduce((a, s) => (p.skills[s] > p.skills[a] ? s : a));
  if (p.skills[best]) p.skills[best]--;
  save();
  return p.skills[best] >= 0 ? best : null;
};
const operate = p => {
  if (C.d.money < CREW.surgery.cost) return null;
  pay(-CREW.surgery.cost, `Operation: ${p.name}`);
  const well = Math.random() >= CREW.surgery.risk * (C.d.flags.ward ? CREW.surgery.ward : 1);
  if (well) {
    p.ill = 'surgery';
    p.until = C.d.day + CREW.surgery.days;
  } else lose(p, 'on the table');
  save();
  return well;
};

/* ---------- the academy ---------- */
const price = (p, s) => CREW.train.cost * (p.skills[s] + 1),
  long = (p, s) => CREW.train.days * (p.skills[s] + 1);
const inClass = () => C.d.pilots.filter(p => state(p) === 'training').length;
// why not, or nothing
const noClass = (p, s) =>
  state(p) !== 'fit'
    ? 'Not now'
    : p.skills[s] >= CREW.top
      ? 'Nothing left to learn'
      : inClass() >= CREW.train.places
        ? 'The class is full'
        : price(p, s) > C.d.money
          ? 'Too dear'
          : '';
const train = (p, s) => {
  if (noClass(p, s)) return false;
  pay(-price(p, s), `Academy: ${p.name}`);
  p.until = C.d.day + long(p, s);
  p.skills[s]++;
  p.in = false;
  save();
  return true;
};
// people who would like to be pilots. Nobody the company has known turns up again
const freshFaces = () => {
  const known = new Set([...C.d.pilots.map(p => p.name), ...(C.d.fallen ?? []).map(p => p.n)]),
    l = STORY.recruits.filter(p => !known.has(p.n));
  C.d.recruits = l
    .sort(() => Math.random() - 0.5)
    .slice(0, CREW.hire.n)
    .map(p => p.n);
};
const fee = p =>
  CREW.hire.fee + CREW.hire.point * Object.values({ ...none(), ...p.skills }).reduce((a, n) => a + n, 0);
const recruits = () => C.d.recruits.map(n => STORY.recruits.find(p => p.n === n)).filter(Boolean);
const hire = p => {
  if (C.d.pilots.length >= CREW.most || fee(p) > C.d.money) return false;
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
  catchUp,
  daysLeft,
  fee,
  freshFaces,
  heal,
  hire,
  inFight,
  letGo,
  long,
  noClass,
  operate,
  pilot,
  price as lesson,
  ready,
  recruits,
  rest,
  state as wellness,
  train,
  wounds,
};
