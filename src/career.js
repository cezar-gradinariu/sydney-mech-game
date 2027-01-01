// You, in the campaign: what your own fights teach you, what you make of it, and what your name is worth. The numbers
// are YOU in balance.js. Pilots have skills of their own, see crew.js.
import { YOU } from './balance.js';
import { C, save } from './company.js';

const PATHS = Object.keys(YOU.paths);
// path: steps taken on each. due: points to use. quirk: the one you picked, for good
const you = () =>
  (C.d.you ??= {
    // somebody who was here before any of this gets something for each fight
    xp: Object.values(C.d.flown ?? {}).reduce((a, n) => a + n, 0) * YOU.past,
    due: 0,
    fights: 0,
    kills: 0,
    path: Object.fromEntries(PATHS.map(p => [p, 0])),
    quirk: null,
  });
const taken = () => PATHS.reduce((a, p) => a + you().path[p], 0),
  earned = () => taken() + you().due,
  done = () => earned() >= YOU.cap,
  wants = () => YOU.first + YOU.more * earned(),
  grade = () => YOU.ranks.findLast(r => earned() >= r.at),
  // what your rank opens, all added up
  opens = k => YOU.ranks.reduce((a, r) => (earned() >= r.at && r[k] != null ? r[k] : a), 0);
// experience turned into points, as far as it goes. Says how many
const count = () => {
  const y = you();
  let up = 0;
  while (!done() && y.xp >= wants()) {
    y.xp -= wants();
    y.due++;
    up++;
  }
  if (done()) y.xp = 0;
  return up;
};
// all that your steps and your quirk do, by name. Shares multiply, and what is in YOU.sums is added up
const craft = () => {
  const o = {},
    add = l => {
      for (const [k, v] of Object.entries(l)) o[k] = YOU.sums.includes(k) ? (o[k] ?? 0) + v : (o[k] ?? 1) * v;
    };
  if (!C.d) return o;
  for (const p of PATHS) YOU.paths[p].steps.slice(0, you().path[p]).forEach(s => add(s.do));
  if (you().quirk) add(YOU.quirks[you().quirk].do);
  return o;
};
const share = k => craft()[k] ?? 1,
  sum = k => craft()[k] ?? 0;
// what a fight taught you
const learnt = ({ kills = 0, giants = 0, alone = false }, how) => {
  const y = you(),
    stayed = how !== 'left',
    was = grade().n,
    top = done(),
    got = {
      fought: stayed ? YOU.xp.fought : 0,
      won: stayed && how !== 'lost' ? YOU.xp.won : 0,
      kills: kills * YOU.xp.kill,
      giants: giants * YOU.xp.giant,
    },
    all = top
      ? 0
      : Math.round(
          Object.values(got).reduce((a, n) => a + n, 0) * (alone && stayed ? YOU.xp.alone : 1) * share('own'),
        );
  y.fights++;
  y.kills += kills;
  y.xp += all;
  const up = count();
  return {
    ...got,
    all,
    n: kills,
    alone: alone && stayed,
    up,
    top,
    rank: grade().n === was ? null : grade().n,
  };
};
const advance = p => {
  const y = you();
  if (y.due < 1 || !(y.path[p] < YOU.paths[p].steps.length)) return false;
  y.path[p]++;
  y.due--;
  save();
  return true;
};
const retreat = p => {
  const y = you();
  if (!y.path[p]) return false;
  y.path[p]--;
  y.due++;
  save();
  return true;
};
// once, and it stays
const become = k => {
  if (you().quirk || !YOU.quirks[k]) return false;
  you().quirk = k;
  save();
  return true;
};

export {
  PATHS,
  advance,
  become,
  count,
  craft,
  done,
  earned,
  grade,
  learnt,
  opens,
  retreat,
  share,
  sum,
  wants,
  you,
};
