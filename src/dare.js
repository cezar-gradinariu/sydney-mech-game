// The offer of a duel for a mech, and what comes of it: somebody with a name, whom you have met before, offers to fight you
// alone, and whoever wins keeps the other's mech. It comes now and then as an odd job and is gone after a few days.
// Who loses to you gives up before the mech is scrap, and who won yours comes back in it. The fight itself is in duel.js.
// Who offers and what they say is DARES in paper.js, the numbers are DUEL in balance.js.
import { dice } from './core.js';
import { COMPANY, DUEL, PLACE } from './balance.js';
import { C, act, addMech, myMech, remains, whole } from './company.js';
import { STORY } from './paper.js';
import { abroad } from './second.js';

// those who have met you, still have a mech of their own to lose, and want to
const willing = () =>
  Object.keys(STORY.dares).filter(id => {
    const r = C.d.rivals?.[id];
    return r?.met && !r.beaten && !C.d.flags[id + 'Down'];
  });
// once a day: an old offer lapses, and now and then there is a new one
const dareStep = () => {
  const D = (C.d.dare ??= { next: C.d.day + DUEL.first });
  if (D.id && C.d.day >= D.until) {
    D.id = null;
    D.next = C.d.day + DUEL.every;
  }
  if (D.id || C.d.day < D.next || act() < 2 || C.d.over) return;
  const l = willing();
  if (!l.length) return;
  const places = Object.keys(PLACE).filter(p => !COMPANY.never.includes(p) && !PLACE[p].under);
  Object.assign(D, {
    id: l[(dice() * l.length) | 0],
    place: places[(dice() * places.length) | 0],
    until: C.d.day + DUEL.lasts,
  });
};
// what they drive: their own, or the one they took from you
const theirs = id => {
  const took = C.d.rivals?.[id]?.took;
  return took ?? { k: remains(STORY.rivals[id].k) };
};
// the offer as a job for the board, or nothing
const dare = () => {
  const D = C.d.dare;
  if (!D?.id || C.d.day >= D.until) return null;
  const q = STORY.dares[D.id];
  return {
    id: 'dare',
    n: q.n,
    brief: C.d.rivals[D.id].took ? q.again : q.brief,
    kind: 'duel',
    job: true,
    dare: D.id,
    place: D.place,
    days: DUEL.days,
    pay: 0,
    weather: 'clear',
    time: 'day',
    alone: 'You and nobody else. That’s what makes it a duel.',
    with: {},
    rivals: [{ id: D.id, at: 'duel' }],
  };
};

/* ---------- afterwards ---------- */
// whoever won takes the other's mech. `m` is theirs as the fight left it, `mine` yours. Gives back what the report says
const settle = (J, won, m, state) => {
  const id = J.dare,
    r = (C.d.rivals[id] ??= { met: 0 }),
    D = C.d.dare,
    mine = myMech();
  r.met++;
  r.last ??= 'again';
  Object.assign(D, { id: null, next: C.d.day + DUEL.every });
  if (won) {
    r.beaten = 1;
    // your own comes home with its name and its scars
    if (r.took) C.d.mechs.push(r.took);
    else addMech(theirs(id).k);
    const got = C.d.mechs.at(-1);
    delete r.took;
    got.hp = m ? state(m) : whole();
    return { id, won: 1, k: got.k, n: got.n };
  }
  C.d.mechs.splice(C.d.mechs.indexOf(mine), 1);
  for (const p of C.d.pilots) if (p.mech === mine.id) p.mech = null;
  C.d.mine = (C.d.mechs.find(m => !abroad(m)) ?? C.d.mechs[0]).id;
  // one taken earlier is sold on
  r.took = { ...mine, hp: whole() };
  return { id, won: 0, k: mine.k, n: mine.n };
};
// why it can't be fought in this one
const unfit = m => (m.loan ? 'It’s on loan, and you can’t lose what isn’t yours' : '');

export { dare, dareStep, settle as settleDuel, theirs, unfit as unstakeable };
