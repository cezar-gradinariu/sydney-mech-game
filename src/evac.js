// Calling it off: a green flag a good way from you and from the enemy, and an airship to hoist you up. Anybody
// may come after you until it has. What it means for a campaign is in base.js.
import * as T from 'three';
import { EVAC, OPAL } from './balance.js';
import { C } from './company.js';
import { worth } from './home.js';
import { fetch } from './airship.js';
import { MAP } from './maps.js';
import { S, foes, game, note, title } from './state.js';
import { scene } from './ink.js';
import { terrain } from './geography.js';
import { clearTrees } from './trees.js';
import { snd } from './sound.js';
import { flagOn, mHome, mRing } from './fort.js';
import { job, mission } from './missions.js';
import { homeward } from './breach.js';
import { openGround } from './search.js';
import { give } from './orders.js';
import { mates } from './squad.js';

let E = null;
// the company's airship can be made quicker at it
const hoist = () => (C.on && C.d ? worth('hoist') : [EVAC.hold, EVAC.far]);
const left = () => Math.hypot(game.pos.x - E.at[0], game.pos.z - E.at[1]);
// this mission is a way out already
const canEvac = () => S.mode === 'play' && !S.dead && !S.fin && !E && job() !== 'retreat' && !homeward();
// all round you, the place that is furthest from them, and neither next door nor over the horizon
const pick = () => {
  const { x, z } = game.pos,
    far = hoist()[1],
    l = foes();
  // underground, one of the holes that it fits through
  if (MAP.under) {
    const near = ([a, b]) => Math.min(...l.map(m => Math.hypot(m.p.x - a, m.p.z - b)), far),
      score = q => near(q) - Math.abs(Math.hypot(q[0] - x, q[1] - z) - far);
    return OPAL.holes
      .filter(q => q[2] > 35 && Math.hypot(q[0] - x, q[1] - z) > 90)
      .reduce((a, b) => (score(b) > score(a) ? b : a))
      .slice(0, 2);
  }
  let best = null,
    most = -1e9;
  for (let i = 0; i < EVAC.looks; i++) {
    const a = (i / EVAC.looks) * 6.283,
      at = openGround(x + Math.sin(a) * far, z + Math.cos(a) * far),
      d = Math.hypot(at[0] - x, at[1] - z),
      safe = Math.min(far * 2, ...l.map(m => Math.hypot(m.p.x - at[0], m.p.z - at[1]))),
      // off the map, there is no level ground to be had
      out = Math.max(0, Math.hypot(at[0] + 50, at[1] - 100) - MAP.edge * 0.9),
      k = safe - Math.abs(d - far) * 2 - out * 4;
    if (k > most) [best, most] = [at, k];
  }
  return best;
};
const callEvac = () => {
  if (!canEvac()) return false;
  // from practice you just walk home
  if (mission().leave) {
    mission().leave();
    return true;
  }
  const at = pick(),
    mark = new T.Group(),
    ring = new T.Mesh(new T.RingGeometry(EVAC.zone - 1.6, EVAC.zone, 48, 1).rotateX(-Math.PI / 2), mRing),
    mast = flagOn(mHome, 16);
  mast.position.x = EVAC.zone;
  mark.add(ring, mast);
  clearTrees(...at, EVAC.zone + 8);
  mark.position.set(at[0], terrain(...at) + 0.9, at[1]);
  scene.add(mark);
  E = { at, mark, hold: hoist()[0] };
  fetch(at);
  title('Get out', 'Get to the green flag');
  snd.horn();
  // nobody is left holding a hill
  if (mates.length) give('with');
  return true;
};
// true once you are away
const evacStep = dt => {
  if (!E || S.fin || S.dead) return false;
  if (left() > EVAC.zone || game.me.air) return false;
  E.hold -= dt;
  if (game.noteTime <= 0) note(`Hoisted up in ${Math.ceil(Math.max(0, E.hold))}`);
  return E.hold <= 0;
};
const clearEvac = () => {
  if (!E) return;
  scene.remove(E.mark);
  E = null;
};
const evacGoal = () => (E && left() > EVAC.zone ? E.at : null),
  evacWords = () =>
    E &&
    (left() > EVAC.zone
      ? `Way out: ${Math.round(left())} m`
      : `Hold on: ${Math.ceil(Math.max(0, E.hold))} seconds`),
  evacAims = () => {
    if (!E) return [];
    const there = left() <= EVAC.zone,
      up = E.hold <= 0;
    return [
      ['Get to the green flag', there || up ? 'done' : S.dead ? 'lost' : 'now'],
      [
        `Wait for the hoist${E.hold > 0 ? `: ${Math.ceil(E.hold)} s` : ''}`,
        up ? 'done' : S.dead ? 'lost' : there ? 'now' : 'next',
      ],
    ];
  },
  evacMap = (mc, cx, cy) => {
    if (!E) return;
    mc.strokeStyle = '#4c7657';
    mc.lineWidth = 4;
    mc.beginPath();
    mc.arc(cx(E.at[0]), cy(E.at[1]), 10, 0, 7);
    mc.stroke();
  },
  leaving = () => !!E;

export { evacAims, callEvac, canEvac, clearEvac, evacGoal, evacMap, evacStep, evacWords, leaving };
