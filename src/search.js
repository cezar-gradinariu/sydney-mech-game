// The search mission: three places to look at, each with somebody waiting near it.
import * as T from 'three';
import { clamp, dice } from './core.js';
import { MAP } from './maps.js';
import { SEARCH } from './balance.js';
import { S, foes, game, note, title } from './state.js';
import { scene } from './ink.js';
import { sd, terrain, walled } from './geography.js';
import { near } from './collision.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { flagOn, mHome, mRing } from './fort.js';
import { clearTrees } from './trees.js';
import { approach, place, send } from './waves.js';
import { muster } from './squad.js';
import { mission } from './missions.js';
import { bring, coming, instead, moment } from './rivals.js';
import { crate, prop } from './props.js';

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
      !walled(X, Z) &&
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
    turn = dice() < 0.5 ? 1 : -1;
  // towards the middle of the map, then round it
  let a = Math.atan2(-50 - sx, 100 - sz),
    [x, z] = [sx, sz];
  Q = { at: [], i: 0, flag: new T.Group(), late: [] };
  const M = mission();
  // whoever is at each place. `less` leaves out the second lot
  Q.groups = (M.groups ?? SEARCH.groups).map((g, i) => (M.less && i === 1 ? [] : g));
  for (let i = 0; i < Q.groups.length; i++) {
    const r = SEARCH.first + SEARCH.more * i;
    [x, z] = open(x + Math.sin(a) * r, z + Math.cos(a) * r);
    Q.at.push([x, z]);
    a += turn * 1.5;
  }
  Q.flag.add(flagOn(mHome, 26), (Q.ring = new T.Mesh(ringG(), mRing)));
  scene.add(Q.flag);
  mark();
  // what there is to find, or as much of it as anybody can see from the ring
  M.props?.forEach((k, i) => Q.at[i] && prop(k, Q.at[i]));
  if (M.crate) Q.crate = crate(Q.at.at(-1));
  moment('start');
  title('Search', 'Look where they were last seen');
  snd.horn();
  say('ctl', 'Follow yer compass, lad. Three places tae look.', 2, 'search', 1, 12);
};
const ringG = () => new T.RingGeometry(SEARCH.reach - 1.8, SEARCH.reach, 72, 1).rotateX(-Math.PI / 2);
const mark = () => {
  const p = Q.at[Q.i];
  Q.flag.visible = !!p;
  if (!p) return;
  const y = terrain(...p),
    at = Q.ring.geometry.attributes.position;
  Q.flag.position.set(p[0], y, p[1]);
  // the ring lies on the ground, whatever its shape
  for (let i = 0; i < at.count; i++) at.setY(i, terrain(p[0] + at.getX(i), p[1] + at.getZ(i)) - y + 0.9);
  at.needsUpdate = true;
  clearTrees(...p, SEARCH.reach);
};
const searchStep = dt => {
  if (!Q) begin();
  if (S.fin) return;
  // somebody who comes a while after you have found it
  for (const r of Q.late) {
    if (r.m || (r.wait -= dt) > 0) continue;
    const { x, z } = approach(0.5);
    bring(r, x, z);
    snd.horn();
  }
  const p = Q.at[Q.i];
  if (!p) {
    if (foes().some(m => !m.rival?.leaves) || Q.late.some(r => !r.m)) return;
    S.won = true;
    S.fin = 2.6;
    return;
  }
  if (Math.hypot(game.pos.x - p[0], game.pos.z - p[1]) > SEARCH.reach || game.me.air) return;
  const all = coming(Q.i + 1),
    named = all.filter(r => !r.wait),
    line = Q.groups[Q.i],
    { f, armour } = line.length ? muster(line) : { f: [], armour: 1 },
    a = dice() * 6.283;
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
  Q.late.push(...all.filter(r => r.wait));
  if (Q.crate && Q.i === Q.at.length - 1) for (const m of foes()) m.ai.prey = () => [Q.crate.aim];
  Q.i++;
  moment(`place:${Q.i}`);
  mark();
  const more = Q.at.length - Q.i;
  const find = mission().finds?.[Q.i - 1];
  note(
    find ??
      (more
        ? `Nothing here but footprints. ${more} ${more > 1 ? 'places' : 'place'} to go`
        : 'Somebody was here not long ago. That was the last place'),
  );
  // some places are as quiet as they look
  if (!f.length && !named.length) return;
  snd.horn();
  say('ctl', "It's a trap! They were waiting for ye!", 2, 'trap', 30);
};
const clearSearch = () => {
  if (!Q) return;
  scene.remove(Q.flag);
  Q.ring.geometry.dispose();
  Q = null;
};
const searchGoal = () => Q?.at[Q.i] ?? null;
// which way a place is, as on the compass
const bearing = p =>
  ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][
    (Math.round(Math.atan2(p[0] - game.pos.x, game.pos.z - p[1]) / 0.7854) + 8) % 8
  ];
// a green ring with its number, kept inside the map when the place is further off
const searchMap = (mc, X, Y, cx, cy) => {
  const p = searchGoal();
  if (!p) return;
  const c = mc.canvas.width / 2,
    // clear of the compass
    most = c - 56,
    x = c + clamp(cx(p[0]) - c, -most, most),
    y = c + clamp(cy(p[1]) - c, -most, most);
  mc.beginPath();
  mc.arc(x, y, 19, 0, 7);
  mc.fillStyle = '#4c7657';
  mc.strokeStyle = '#e0d7bf';
  mc.lineWidth = 4;
  mc.fill();
  mc.stroke();
  mc.fillStyle = '#e0d7bf';
  mc.font = '28px Georgia, serif';
  mc.textAlign = 'center';
  mc.textBaseline = 'middle';
  mc.fillText(Q.i + 1, x, y + 1);
};
const searchWords = left => {
  if (!Q) return null;
  const p = Q.at[Q.i];
  return [
    p
      ? `Search: place ${Q.i + 1} of ${Q.at.length}, ${Math.round(Math.hypot(game.pos.x - p[0], game.pos.z - p[1]))} m ${bearing(p)}`
      : 'Search: get out alive',
    left.length ? `${left.length} hostile${left.length > 1 ? 's' : ''} about` : 'Nobody about',
  ];
};
const searchAims = () => {
  if (!Q) return [];
  const n = Q.at.length,
    all = Q.i >= n;
  return [
    ...(Q.crate ? [['Don’t let them sink the last crate', Q.crate.dead ? 'lost' : 'keep']] : []),
    [`Walk to the green flags: ${Q.i} of ${n} places searched`, all ? 'done' : 'now'],
    ['Destroy whoever is waiting', all ? 'now' : 'next'],
  ];
};
const searchTale = () => (Q ? `${Q.i} of ${Q.at.length} places searched.` : '');

export {
  searchAims,
  searchMap,
  open as openGround,
  clearSearch,
  searchGoal,
  searchStep,
  searchTale,
  searchWords,
};
