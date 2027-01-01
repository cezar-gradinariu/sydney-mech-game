// Helping without shooting: who found an enemy, who jammed it, and who was never caught at it. It is worth experience in
// a campaign (see crew.js), and is shown beside the kills. The numbers are HELP in balance.js.
import { EWAR, HELP, SIGHT } from './balance.js';
import { foes, game, mechs, ours } from './state.js';
import { scouting, shy } from './orders.js';

let tick = 0;
const team = () => mechs.filter(m => (m === game.me || m.ally) && m.alive);
const add = (map, who, n) => map.set(who, (map.get(who) ?? 0) + n);
// whose drones are over it
const above = (m, who) => m.above && m.above.some(d => d.by === who);
// a scout, somebody hidden or a drone finds enemies. A gunner who happens to see one first is only fighting
const lookout = (who, m) => above(m, who) || (who === game.me ? !!who.K.camo : scouting(who) || shy(who));
const watchers = m =>
  team().filter(
    o =>
      above(m, o) ||
      (o === game.me ? m.seen : (m.scouted && m.scouted.includes(o)) || (o.ai?.see && o.ai.foe === m)),
  );
const assistStep = dt => {
  if ((tick -= dt) > 0) return;
  tick = HELP.every;
  const l = foes(),
    t = team();
  for (const m of l) {
    const eyes = watchers(m);
    m.found ??= new Map();
    m.noisy ??= new Map();
    if (eyes.length === 1 && lookout(eyes[0], m)) add(m.found, eyes[0], tick);
    for (const o of t)
      if (o.jamOn && o.p.distanceTo(m.p) < EWAR.jam.range) {
        const at = (m.noisy.get(o) ?? []).filter(s => s > game.time - HELP.jam[1]);
        m.noisy.set(o, [...at, game.time]);
      }
  }
  // with nobody within reach there is nobody to hide from
  if (l.some(m => m.p.distanceTo(game.pos) < SIGHT.range * 2))
    for (const o of t) {
      if (o === game.me) continue;
      const D = (o.quiet ??= { all: 0, on: 0, seen: 0 });
      D.all += tick;
      if (shy(o)) D.on += tick;
      if (l.some(m => m.ai?.see && m.ai.foe === o)) D.seen += tick;
    }
};
// an enemy is down, by `by` if anybody. One of them gives each helper one assist at most, and none to who finished it
const thank = (m, by) => {
  const [least, last] = HELP.jam,
    found = [...(m.found ?? [])].filter(([, s]) => s >= HELP.alone).map(q => q[0]),
    jammed = [...(m.noisy ?? [])]
      .filter(([, at]) => at.filter(s => s > game.time - last).length * HELP.every >= least)
      .map(q => q[0]);
  for (const o of new Set([...found, ...jammed])) {
    if (o === (by ?? null) || !ours(o)) continue;
    o.assists = (o.assists || 0) + 1;
    // finding it is worth more, and counts first
    if (found.includes(o)) o.finds = (o.finds || 0) + 1;
  }
};
// did a quiet job for most of the fight, and hardly anybody ever saw them
const unseen = m => {
  const D = m.quiet;
  return !!D && m.alive && D.all >= HELP.least && D.on >= D.all * HELP.duty && D.seen <= D.all * HELP.seen;
};
const clearAssists = () => {
  tick = 0;
  Object.assign(game.me, { assists: 0, finds: 0, astray: 0, did: 0, took: 0, hits: [], way: [] });
};

export { assistStep, clearAssists, thank, unseen };
