// The search mission: three places to look at, each with somebody waiting near it.
import * as T from 'three';
import { MAP } from './maps.js';
import { SEARCH } from './balance.js';
import { S, foes, game, note, title } from './state.js';
import { scene } from './ink.js';
import { sd, terrain } from './geography.js';
import { near } from './collision.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { flagOn, mHome } from './fort.js';
import { place, send } from './waves.js';
import { muster } from './squad.js';
import { mission } from './missions.js';
import { bring, coming, instead } from './rivals.js';

let Q = null;
// the nearest open, level ground to a point
const open = (x, z) => {
  for (let i = 0; i < 160; i++) {
    const a = i * 2.4,
      r = i * 5,
      X = x + Math.cos(a) * r,
      Z = z + Math.sin(a) * r;
    if (
      sd(X, Z) > 14 &&
      Math.hypot(X + 50, Z - 100) < MAP.edge * 0.8 &&
      Math.abs(terrain(X + 9, Z) - terrain(X - 9, Z)) + Math.abs(terrain(X, Z + 9) - terrain(X, Z - 9)) < 8 &&
      !near(X, Z).some(s => !s.dead && Math.hypot(s.x - X, s.z - Z) < Math.hypot(s.w, s.d) + 12)
    )
      return [X, Z];
  }
  return [x, z];
};
const begin = () => {
  const [sx, sz] = MAP.start,
    turn = Math.random() < 0.5 ? 1 : -1;
  // towards the middle of the map, then round it
  let a = Math.atan2(-50 - sx, 100 - sz),
    [x, z] = [sx, sz];
  Q = { at: [], i: 0, flag: new T.Group() };
  for (let i = 0; i < SEARCH.groups.length; i++) {
    const r = SEARCH.first + SEARCH.more * i;
    [x, z] = open(x + Math.sin(a) * r, z + Math.cos(a) * r);
    Q.at.push([x, z]);
    a += turn * 1.5;
  }
  Q.flag.add(flagOn(mHome, 14));
  scene.add(Q.flag);
  mark();
  title('<span lang="ja">捜索</span>', 'Look where they were last seen');
  snd.horn();
  say('ctl', 'Follow yer compass, lad. Three places tae look.', 2, 'search', 1, 12);
};
const mark = () => {
  const p = Q.at[Q.i];
  Q.flag.visible = !!p;
  if (p) Q.flag.position.set(p[0], terrain(...p), p[1]);
};
const searchStep = () => {
  if (!Q) begin();
  if (S.fin) return;
  const p = Q.at[Q.i];
  if (!p) {
    if (foes().length) return;
    S.won = true;
    S.fin = 2.6;
    return;
  }
  if (Math.hypot(game.pos.x - p[0], game.pos.z - p[1]) > SEARCH.reach || game.me.air) return;
  const named = coming(Q.i + 1),
    { f, armour } = muster((mission().groups ?? SEARCH.groups)[Q.i]),
    a = Math.random() * 6.283;
  const at = i => {
    const q = a + (i % 2 ? 1 : -1) * (0.3 + i * 0.12);
    return [p[0] + Math.sin(q) * SEARCH.near, p[1] + Math.cos(q) * SEARCH.near];
  };
  const some = instead(f, named);
  some.forEach((k, i) => {
    const m = send(k, ...at(i), armour);
    place(m, m.p.x, m.p.z);
  });
  named.forEach((r, i) => bring(r, ...at(some.length + i)));
  Q.i++;
  mark();
  note(Q.at[Q.i] ? 'Nothing here but footprints' : 'Somebody was here not long ago');
  snd.horn();
  say('ctl', "It's a trap! They were waiting for ye!", 2, 'trap', 30);
};
const clearSearch = () => {
  if (!Q) return;
  scene.remove(Q.flag);
  Q = null;
};
const searchGoal = () => Q?.at[Q.i] ?? null;
const searchWords = left => {
  if (!Q) return null;
  const p = Q.at[Q.i];
  return [
    p
      ? `Search: place ${Q.i + 1} of ${Q.at.length}, ${Math.round(Math.hypot(game.pos.x - p[0], game.pos.z - p[1]))} m`
      : 'Search: get out alive',
    left.length ? `${left.length} hostile${left.length > 1 ? 's' : ''} about` : 'Nobody about',
  ];
};
const searchAims = () => {
  if (!Q) return [];
  const n = Q.at.length,
    all = Q.i >= n;
  return [
    [`Search ${n} places: ${Q.i} of ${n}`, all ? 'done' : 'now'],
    ['Destroy whoever is waiting', all ? 'now' : 'next'],
  ];
};
const searchTale = () => (Q ? `${Q.i} of ${Q.at.length} places searched.` : '');

export { searchAims, open as openGround, clearSearch, searchGoal, searchStep, searchTale, searchWords };
