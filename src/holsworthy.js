// Practice in the campaign: what is on offer at Holsworthy, who the other side is in a mock fight, and what is brought home.
// No damage is, and no bill. How the fights go is in practice.js, the numbers are PRACTICE in balance.js, and the words
// PRACTICE in harbour.js.
import { KIND, PRACTICE } from './balance.js';
import { S } from './state.js';
import { C, crew, myMech, pass } from './company.js';
import { STORY } from './paper.js';
import { count, you } from './career.js';
import { opponent } from './squad.js';
import { full as topped } from './crew.js';
import { abroad } from './second.js';

const KINDS = ['shoot', 'drill', 'village', 'mock'];
// all four, as work that pays nothing and leaves the board alone
const practices = () =>
  KINDS.map(k => ({
    ...STORY.practice[k],
    id: `range-${k}`,
    kind: k,
    job: true,
    practice: 1,
    place: 'range',
    pay: 0,
    days: k === 'mock' ? PRACTICE.mock.days : 0,
    weather: 'clear',
    time: 'day',
    with: {},
    rivals: [],
    ...(k !== 'mock' && { alone: 'Only you. Nobody is keeping score but Nan.' }),
  }));
// the mechs nobody of yours is in, and that can walk. They are driven by whoever Nan has in class
const spares = () => {
  const used = [myMech().id, ...crew().map(q => q.m.id)];
  return C.d.mechs
    .filter(m => !used.includes(m.id) && !m.loan && !abroad(m) && m.hp.CT > 0)
    .slice(0, PRACTICE.mock.most);
};
const others = () =>
  spares().map(m => ({
    put: (x, z) => opponent({ k: m.k, fit: m.fit, name: m.n ?? KIND[m.k].name }, x, z),
  }));
const best = k => C.d.best?.[k];
// what comes of it. Nothing is broken, and only a mock fight takes any time
const settlePractice = (J, how) => {
  const won = how !== 'lost' && how !== 'left',
    got = S.practised ?? {},
    R = { how, won, id: J.id, n: J.n, practice: J.kind, lines: [], mechs: [], crew: [], ...got };
  const teach = (n, l) => {
    const y = you();
    y.xp += n;
    R.up = count();
    for (const p of l) if (!topped(p)) p.xp += n;
    R.xp = n;
  };
  if (PRACTICE[J.kind].par && won) {
    const old = best(J.kind);
    R.old = old?.t;
    R.beat = got.t <= PRACTICE[J.kind].par;
    // the first time under hers is worth something
    if (R.beat && !old?.beat) teach(PRACTICE[J.kind].xp, []);
    if (!old || got.t < old.t)
      (C.d.best ??= {})[J.kind] = { t: got.t, k: myMech().k, ...((R.beat || old?.beat) && { beat: 1 }) };
  }
  if (J.kind === 'mock' && how !== 'left')
    teach(
      PRACTICE.mock.xp[won ? 0 : 1],
      crew().map(q => q.p),
    );
  if (J.days) pass(J.days);
  return R;
};

export { best, others, practices, settlePractice, spares };
