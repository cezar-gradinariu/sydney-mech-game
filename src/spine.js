// What the Black Rock does with its spinal rail and its sting. Both use one charge. It has to stand still and get down on
// its legs to fire, and the rail only points where the hull does. The numbers are SPINE, WP.spine and WP.sting in
// balance.js. How the charge grows and fades is in litho.js.
import { V, clamp, dice, wrap } from './core.js';
import { S as now, aim, game, note, ours } from './state.js';
import { MELEE, PILOT, SPINE, WP } from './balance.js';
import { hurt } from './damage.js';
import { STEEL, chip, fling } from './effects.js';
import { before } from './melee.js';
import { model } from './model.js';
import { snd } from './sound.js';
import { heatUp, loads } from './weapons.js';
import { cast } from './collision.js';
import { cam } from './ink.js';

const at = V(0, 0, 0),
  eye = V(0, 0, 0),
  high = V(0, 0, 0),
  way = V(0, 0, 0),
  Q = SPINE.sting;
const full = m => m.wind?.CT?.k ?? 0,
  tailed = m => m.hp.LT > 0;
// it stops charging, and what there is fades
const letGo = m => {
  const c = m.wind?.CT;
  if (c) c.on = c.go = c.was = c.held = false;
};
// it is down, and the rail bears on that
const lined = (m, yaw, pitch) =>
  m.spine.brace >= 1 && Math.abs(wrap(yaw - m.yaw)) < SPINE.arc && pitch > SPINE.up[0] && pitch < SPINE.up[1];
// somebody near enough for the sting, if there is charge enough for it
const prey = m =>
  tailed(m) && !m.spine.does && full(m) >= Q.least && !(m.off > 0) ? before(m, Q.far)?.o : null;

// how long each part of it takes
const course = (o, k) => {
  const { StingHit, Release } = model('blackrock').joints.moves;
  return {
    sting: true,
    o,
    k,
    t: 0,
    at: Q.grab + Q.ready + Q.at,
    moves: [
      ['Grab', Q.grab],
      ['StingReady', Q.ready],
      ['StingHit', StingHit.time],
      ['Release', Release.time],
    ],
  };
};
// the same in the bay, with nobody there
const show = m => (m.spine.does = { ...course(null, 0), show: true });
// the claws close on them, and then the tail comes down. `k`: what the pilot makes of its damage
const sting = (m, o, k = 1) => {
  const c = m.wind.CT;
  Object.assign(c, { k: 0, lit: 0, hot: 0.6, t: 0 });
  letGo(m);
  m.cd.CT = m.cd.LT = loads(m, 'spine', 'CT') - WP.spine.charge;
  heatUp(m, WP.sting.heat * (m === game.me ? 1 : PILOT.heat));
  m.spine.does = course(o, k);
  snd.swing(m);
  if (o === game.me) note('It has hold of you');
};
// where the mouth of the rail is, or will be once it is down
const mouth = (m, to) => {
  if (m.spine.brace >= 1) return m.pods.CT.mz.getWorldPosition(to);
  const [far, up] = SPINE.mouth;
  return to.set(-Math.sin(m.yaw) * far, up, -Math.cos(m.yaw) * far).add(m.p);
};
const reach = (from, to) => {
  const l = way.copy(to).sub(from).length();
  return cast(from, way.divideScalar(l), l).t - l;
};
// The rail is close to the ground, and the pilot's eyes aren't. If the ground is in the way of the one and not of the
// other, the shot comes up to where the pilot looks within the first metres, too fast to see. Moves `o` there
const route = (m, o, to) => {
  if (reach(o, to) > -SPINE.near || o.distanceTo(to) < SPINE.join * 2) return o;
  m.torso.localToWorld(eye.set(0, 3.4, -1.9));
  const ahead = eye.distanceTo(to) - SPINE.join;
  // from outside, you look from higher up than the pilot does
  for (const p of m === game.me && !now.cock ? [eye, high.copy(cam.position)] : [eye]) {
    if (reach(p, to) < -SPINE.near) continue;
    p.copy(to).addScaledVector(way, -ahead);
    if (reach(o, p) > -0.1) return o.copy(p);
  }
  return o;
};
// the rail has fired
const fired = m => {
  m.spine.does = { t: 0, moves: [['Fire', model('blackrock').joints.moves.Fire.time]] };
};

/* ---------- yours ---------- */
// what you ask of it, before it moves. key: Q, which gets it down on its legs, and up again. hold: Space, down for as long
// as you hold it. Says whether it has to stand still, and how fast the hull turns to where you look
const drive = (m, { th, tu, key, hold }) => {
  const A = m.spine,
    k = full(m),
    walks = Math.abs(th) > 0.1,
    // after a shot it can walk again before the move is over
    busy = !!A.does && (A.does.sting || A.does.t < SPINE.free);
  if (key && !A.key && !(m.off > 0)) A.down = !A.down;
  // setting off gets it up. Still walking when you press Q doesn't
  else if (walks && !A.walks) {
    if (A.down && k > 0 && k < 1 && game.noteTime <= 0) note('It only charges standing still');
    A.down = false;
  }
  A.key = !!key;
  A.walks = walks;
  A.want = !(m.off > 0) && (A.down || (hold && !walks) || (busy && !A.does.sting));
  const stays = busy || A.want,
    off = wrap(aim.y - m.yaw),
    follows = Math.abs(tu) < 0.1 && Math.abs(off) > SPINE.look[walks && !stays ? 1 : 0];
  return { stays, turn: follows ? clamp(-off * 3, -1, 1) : null };
};
// Down on its legs it charges by itself, and a full charge stays wherever it goes. The trigger of the right claw fires the
// rail once that is full, or stings whoever is close, and `took` says that this press was for one of those and not for the
// claw. True once the rail should fire
const pull = (m, trigger) => {
  const A = m.spine,
    c = m.wind.CT,
    fresh = trigger && !A.trigger;
  A.trigger = !!trigger;
  if (!trigger) A.took = false;
  if (A.want || c.k >= 1) c.held = true;
  if (!A.want || c.k < 1) c.go = false;
  if (A.does) return false;
  const o = fresh && prey(m);
  if (o) {
    A.took = true;
    sting(m, o);
    return false;
  }
  if (fresh && A.want && c.k >= 1) A.took = c.go = true;
  if (!c.go) return false;
  if (lined(m, aim.y, aim.p)) return true;
  if (A.brace >= 1 && Math.abs(wrap(aim.y - m.yaw)) < SPINE.arc) {
    c.go = false;
    if (game.noteTime <= 0) note('The rail can’t point that steeply');
  }
  return false;
};

/* ---------- everybody else's ---------- */
// before they move: true while they have to stand and face whoever they are fighting, `d` metres off
const plant = (m, d, dt) => {
  const A = m.ai,
    P = m.spine,
    near = P.does ? null : prey(m);
  if (near) sting(m, near, PILOT.dmg.sting * (m.ally ? 1 : PILOT.power));
  if (P.does) {
    P.want = !P.does.sting && P.does.t < SPINE.free;
    return true;
  }
  const wants =
    A.see &&
    !A.flee &&
    !(A.calm > 0) &&
    !(m.off > 0) &&
    !(m.cd.CT > 0) &&
    m.heat < PILOT.hot &&
    d < PILOT.range.spine;
  // out of sight for a moment changes nothing
  A.plant = wants ? 1.2 : (A.plant ?? 0) - dt;
  P.want = A.plant > 0 && !(m.cd.CT > 0);
  if (P.want && !m.ally && A.foe === game.me && full(m) > SPINE.warn && !P.told) {
    P.told = true;
    note(`${m.K.name} is charging its rail. Get out from in front of it`);
  }
  if (full(m) === 0) P.told = false;
  return P.want;
};

/* ---------- every moment ---------- */
// whoever is held can't walk away. move() finds out where it leaves them
const drag = (m, o, dt) => {
  if (o.boss || o.K.fixed || o.still || o.ship) return;
  at.set(-Math.sin(m.yaw), 0, -Math.cos(m.yaw)).multiplyScalar(Q.hold).add(m.p).sub(o.p).setY(0);
  at.multiplyScalar(4).clampLength(0, Q.pull);
  o.tow = { x: at.x, z: at.z, till: game.time + 0.1 };
  o.v *= Math.exp(-dt * 8);
};
const land = (m, D) => {
  const { o } = D,
    parts = o.hs.filter(h => o.hp[h.sec] > 0 && !h.head),
    aims = parts.filter(h => Q.goes.includes(h.sec)),
    h = aims.length && !o.boss ? aims[(dice() * aims.length) | 0] : before(m, Q.reach)?.h;
  if (!h) return;
  m.pods.LT.mz.getWorldPosition(at);
  chip(at);
  fling(at, 9, 12, 0.24, STEEL, 0.5);
  snd.pound(m);
  if (m === game.me) now.hit = 0.3;
  if (m === game.me || o === game.me) game.shake = Math.max(game.shake, 0.6);
  for (const c in o.cd) o.cd[c] = Math.max(o.cd[c], Q.reel);
  hurt(o, h.sec, WP.sting.dmg * D.k, m, false, 'sting');
  // giants are too big to notice
  if (!o.alive || o.boss || o.still || o.K.fixed || o.ship) return;
  heatUp(o, Q.heat);
  if (o === game.me) note('Stung. Your heat is climbing');
};
const spineStep = (m, dt) => {
  const P = m.spine,
    D = P.does;
  if (!m.alive) return;
  P.brace = clamp(P.brace + (P.want && !D?.sting ? dt : -dt) / SPINE.brace, 0, 1);
  if (!D) return;
  D.t += dt;
  if (D.sting && !D.show) {
    if (!tailed(m)) {
      P.does = null;
      return;
    }
    const near = D.o.alive && before(m, Q.reach)?.o === D.o;
    // gone before the tail comes down: it hits the ground, and sticks there for a while
    if (!D.sure && D.t >= Q.grab + Q.ready) {
      D.sure = true;
      D.hits = near;
      if (!near) D.moves[2] = ['StingMiss', model('blackrock').joints.moves.StingMiss.time];
    }
    if (near && D.t < D.at + Q.until && D.hits !== false) drag(m, D.o, dt);
    if (!D.done && D.t >= D.at) {
      D.done = true;
      if (D.hits && near) land(m, D);
      else snd.pound(m);
    }
  }
  if (D.t >= D.moves.reduce((a, [, long]) => a + long, 0)) P.does = null;
};

export { drive, fired, full, lined, mouth, plant, prey, pull, route, show, spineStep };
