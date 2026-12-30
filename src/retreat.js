// Getting out: a flag a long way off, more and more of them behind you, and a ramp that takes its time.
import { dice } from './core.js';
import * as T from 'three';
import { RETREAT } from './balance.js';
import { MAP } from './maps.js';
import { S, aim, foes, game, note, title } from './state.js';
import { scene } from './ink.js';
import { terrain } from './geography.js';
import { clearTrees } from './trees.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { flagOn, mHome, mRing } from './fort.js';
import { send } from './waves.js';
import { muster } from './squad.js';
import { moment } from './rivals.js';
import { mission } from './missions.js';
import { openGround } from './search.js';

let Q = null;
const left = () => Math.hypot(game.pos.x - Q.at[0], game.pos.z - Q.at[1]);
const begin = () => {
  const [sx, sz] = MAP.start,
    // across the middle of the map, where there is room
    a = Math.atan2(-50 - sx, 100 - sz),
    at = openGround(sx + Math.sin(a) * RETREAT.far, sz + Math.cos(a) * RETREAT.far),
    mark = new T.Group(),
    ring = new T.Mesh(
      new T.RingGeometry(RETREAT.zone - 1.6, RETREAT.zone, 48, 1).rotateX(-Math.PI / 2),
      mRing,
    ),
    mast = flagOn(mHome, 16);
  mast.position.x = RETREAT.zone;
  mark.add(ring, mast);
  clearTrees(...at, RETREAT.zone + 8);
  mark.position.set(at[0], terrain(...at) + 0.9, at[1]);
  scene.add(mark);
  Q = { at, mark, next: RETREAT.first, n: 0, hold: RETREAT.hold, ahead: false, there: false };
  Q.all = left();
  // the way out is in front of you
  game.me.yaw = game.me.ty = aim.y = Math.atan2(sx - at[0], sz - at[1]);
  moment('start');
  title('Fall back', 'Get to the green flag');
  snd.horn();
  say('ctl', "There's too many of them, lad. Get tae the green flag, and dinnae stop.", 2, 'retreat', 1, 12);
};
// a group, `k` metres towards the flag from you, or behind you if that is less than nothing
const come = (line, k) => {
  const { f, armour } = muster(line),
    a = Math.atan2(Q.at[0] - game.pos.x, Q.at[1] - game.pos.z) + (dice() - 0.5) * 0.7;
  f.forEach((kind, i) => {
    const side = (i - (f.length - 1) / 2) * 30;
    send(
      kind,
      game.pos.x + Math.sin(a) * k + Math.cos(a) * side,
      game.pos.z + Math.cos(a) * k - Math.sin(a) * side,
      armour,
    );
  });
  snd.horn();
};
const retreatStep = dt => {
  if (!Q) begin();
  if (S.fin) return;
  const groups = mission().groups ?? RETREAT.groups,
    d = left();
  if ((Q.next -= dt) <= 0) {
    Q.next = RETREAT.every;
    if (foes().length < RETREAT.most) {
      come(groups[Math.min(Q.n, groups.length - 1)], -RETREAT.near);
      Q.n++;
      if (Q.n > 1) say('ctl', 'More of them behind ye! Keep moving!', 2, 'behind', 20);
    } else Q.next = 4;
  }
  if (!Q.ahead && d < Q.all * 0.55 && d > 200) {
    Q.ahead = true;
    come(mission().ahead ?? RETREAT.ahead, Math.min(260, d * 0.8));
    note('They have cut you off');
    say('ctl', "They're ahead of ye! Go through them!", 3, 'ahead', 1);
  }
  if (d > RETREAT.zone || game.me.air) return;
  if (!Q.there) {
    Q.there = true;
    say('ctl', 'Ye made it. Hold them off while we get the ramp up.', 3, 'ramp', 1);
  }
  Q.hold -= dt;
  if (game.noteTime <= 0) note(`Ramp up in ${Math.ceil(Math.max(0, Q.hold))}`);
  if (Q.hold <= 0) {
    S.won = true;
    S.fin = 2;
  }
};
const clearRetreat = () => {
  if (!Q) return;
  scene.remove(Q.mark);
  Q = null;
};
const retreatGoal = () => (Q && left() > RETREAT.zone ? Q.at : null);
const retreatWords = alive =>
  Q && [
    left() > RETREAT.zone
      ? `Way out: ${Math.round(left())} m`
      : `Hold on: ${Math.ceil(Math.max(0, Q.hold))} seconds`,
    alive.length
      ? `${alive.length} hostile${alive.length > 1 ? 's' : ''} after you`
      : 'Nobody close. Keep going',
  ];
const retreatAims = () => {
  if (!Q) return [];
  const there = left() <= RETREAT.zone;
  return [
    ['Get to the green flag', there ? 'done' : 'now'],
    [`Wait for the ramp${Q.hold > 0 ? `: ${Math.ceil(Q.hold)} s` : ''}`, there ? 'now' : 'next'],
  ];
};
const retreatMap = (mc, X, Y, cx, cy) => {
  if (!Q) return;
  mc.strokeStyle = '#4c7657';
  mc.lineWidth = 4;
  mc.beginPath();
  mc.arc(cx(Q.at[0]), cy(Q.at[1]), 10, 0, 7);
  mc.stroke();
};

export { retreatAims, clearRetreat, retreatGoal, retreatMap, retreatStep, retreatWords };
