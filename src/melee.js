// Fighting with a claw: which blow comes next, the leap at somebody, what a blow hits.
// The numbers are MELEE and WP.claw in balance.js. How the arm moves is in claw.js.
import { R1, V, clamp, dice, wrap } from './core.js';
import { S, game, mechs, ours } from './state.js';
import { MELEE } from './balance.js';
import { cast } from './collision.js';
import { hurt } from './damage.js';
import { hitSolid } from './demolition.js';
import { STEEL, chip, emit, fling, smoke } from './effects.js';
import { model } from './model.js';
import { snd } from './sound.js';
import { hitTree, inWay } from './trees.js';
import { hurl, prey } from './grapple.js';
import { trait, traits } from './traits.js';

const at = V(0, 0, 0),
  dir = V(0, 0, 0),
  spot = V(0, 0, 0);
// what of somebody is still there to be hit
const left = o => o.hs.filter(h => o.hp[h.sec] > 0 && !o.arms?.[h.sec]?.off);
// metres from the middle of one to the nearest part of another, and that part
const gapTo = (m, o, high = MELEE.high) =>
  left(o).reduce(
    (a, h) => {
      const d = Math.max(0, Math.hypot(h.w.x - m.p.x, h.w.z - m.p.z) - h.r);
      return d < a[0] && Math.abs(h.w.y - m.p.y - 6 * m.K.sc) < high * m.K.sc + h.r ? [d, h] : a;
    },
    [Infinity, null],
  );
// the nearest enemy in front, no further than `far`. way: which way that is, if not the torso's. high: how far above or below
const before = (m, far, way = m.ty, high) => {
  let best = null;
  for (const o of mechs) {
    if (!o.alive || ours(o) === ours(m)) continue;
    const [d, h] = gapTo(m, o, high);
    if (d > far || (best && d >= best.d)) continue;
    // somebody right against it is always in front
    if (d > 3 && Math.abs(wrap(Math.atan2(m.p.x - h.w.x, m.p.z - h.w.z) - way)) > MELEE.arc) continue;
    best = { o, d, h };
  }
  return best;
};
/* ---------- a blow ---------- */
// `k`: what the pilot makes of its damage. Says how many seconds longer than usual until the next one
const swing = (m, w, k) => {
  const { leap, grab, blows } = MELEE[w],
    near = before(m, leap?.far ?? MELEE.reach),
    leaps =
      leap &&
      near?.d > MELEE.reach &&
      !m.air &&
      m.hp.LL > 0 &&
      m.hp.RL > 0 &&
      !((m.leapt ?? -1e3) + leap.every > game.time);
  // nobody within reach, but somebody within reach of the hook
  const far = grab && !near && prey(m);
  if (far) {
    m.combo = -1;
    m.blow = { move: grab.move, hook: true, t: 0 };
    return hurl(m, far, grab.k * k);
  }
  // one blow after another, for as long as they land
  const n = !leaps && game.time - (m.landed ?? -1e3) < MELEE.keep ? ((m.combo ?? -1) + 1) % blows.length : 0,
    blow = leaps ? leap : blows[n];
  m.combo = leaps ? -1 : n;
  m.blow = { ...blow, leap, w, t: 0, long: model(m.kind).joints.claw.moves[blow.move].time, dmg: blow.k * k };
  snd.swing(m);
  if (!leaps) return blow.rest ?? 0;
  m.leapt = game.time;
  m.rush = clamp((near.d - MELEE.reach * 0.5) / leap.v, 0.12, 0.7);
  m.blow.on = near.o;
  return m.rush;
};
// a leap turns the legs to whoever it is for
const charge = (m, dt) => {
  const o = m.blow?.on;
  if (!o?.alive || m.air || (gapTo(m, o)[0] < MELEE.reach * 0.6 && m.blow.t >= m.blow.at * 0.9)) {
    m.rush = 0;
    return;
  }
  const { turn, v } = m.blow.leap;
  m.rush -= dt;
  const off = wrap(Math.atan2(m.p.x - o.p.x, m.p.z - o.p.z) - m.yaw);
  m.yaw += clamp(off, -turn * dt, turn * dt);
  if (Math.abs(off) < 1) m.v = v;
  if (dice() < dt * 40) emit(smoke, m.p.x + R1() * 3, m.p.y + 1, m.p.z + R1() * 3, 6, 2, 1.5, 0.9, 2);
};
const land = m => {
  const b = m.blow,
    hit = before(m, MELEE.reach),
    // the faster it comes, the harder it hits
    run = 1 + MELEE.run * clamp(Math.abs(m.v) / (m.K.spd * 1.3), 0, 1),
    dmg = b.dmg * run;
  if (hit) {
    const { o } = hit,
      parts = left(o),
      // each blow has places it goes for. What nobody has, or has lost, leaves the nearest one
      aims = parts.filter(h => b.goes.includes(h.sec) && !h.head),
      h = o.boss || !aims.length ? hit.h : aims[(dice() * aims.length) | 0];
    m.landed = game.time;
    at.copy(h.w);
    dir.copy(at).sub(m.p).setY(0).normalize();
    // the near side of it
    at.addScaledVector(dir, -h.r * 0.8);
    chip(at);
    fling(at, 7, 13, 0.24, STEEL, 0.3);
    snd.pound(m);
    if (m === game.me) {
      S.hit = 0.25;
      game.shake = Math.max(game.shake, 0.3 * b.k);
    }
    if (b.push && !o.boss && !o.K.fixed && !o.still && !o.ship) {
      // it reels: pushed back, slower, and its guns wait
      const far = ((b.push * m.K.t) / o.K.t) * trait(o, 'shove');
      // move() finds out where that leaves it, so nobody ends up in a wall
      o.shove = { x: dir.x * far, z: dir.z * far };
      o.v *= 0.4;
      for (const c in o.cd) o.cd[c] = Math.max(o.cd[c], MELEE.reel);
    }
    hurt(o, h.sec, dmg, m, false, b.w);
    // spines
    const back = traits(o, 'thorns');
    if (back) hurt(m, 'LA', dmg * back, o, false, 'thorns');
    return;
  }
  // nobody there. A wall, a house or a tree may be
  dir.set(-Math.sin(m.ty), 0, -Math.cos(m.ty));
  spot.copy(m.p);
  spot.y += 5 * m.K.sc;
  const h = cast(spot, dir, MELEE.reach + 2),
    tr = inWay(spot, dir, h.t);
  if (tr) {
    hitTree(tr.tree, dmg * MELEE.walls, dir, 'shell');
    snd.crunch(m.p);
  } else if (h.hit && !h.hit.water) {
    chip(at.copy(spot).addScaledVector(dir, h.t));
    hitSolid(h.hit.s, dmg * MELEE.walls, dir, m);
    snd.pound(m);
  }
};
const blowStep = (m, dt) => {
  const b = m.blow;
  if (m.hp.LA <= 0) {
    m.blow = null;
    m.rush = 0;
    return;
  }
  // grapple.js does the rest of a throw
  if (b.hook) return;
  // a leap holds its blow back until it is there
  b.t = m.rush > 0 ? Math.min(b.t + dt, b.at * 0.95) : b.t + dt;
  if (!b.done && b.t >= b.at) {
    b.done = true;
    land(m);
  }
  if (b.t >= b.long) m.blow = null;
};

export { before, blowStep, charge, swing };
