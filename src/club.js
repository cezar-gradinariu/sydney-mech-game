// A tree or a lamp post for a club: with an empty arm, or a claw, you pull up the one beside you and swing it once at
// somebody. It doesn't survive that. The same key hooks a load, which comes first: see haul.js. The numbers are CLUB in
// balance.js.
import * as T from 'three';
import { V, clamp } from './core.js';
import { CLUB, MELEE, STREET } from './balance.js';
import { S, game, note } from './state.js';
import { C, TINT, ink } from './ink.js';
import { cast } from './collision.js';
import { hitSolid } from './demolition.js';
import { hurt } from './damage.js';
import { STEEL, chip, emit, fling, wood } from './effects.js';
import { mesh } from './geometry.js';
import { before } from './melee.js';
import { trait } from './traits.js';
import { pullTree, treesNear } from './trees.js';
import { lampsNear, pullLamp } from './streets.js';
import { grapple } from './haul.js';
import { keyName } from './keys.js';
import { snd } from './sound.js';

const at = V(0, 0, 0),
  dir = V(0, 0, 0),
  back = new T.Quaternion(),
  lean = new T.Quaternion(),
  ACROSS = V(1, 0, 0);
// the arm that could hold one, or nothing
const hand = m =>
  m.spine
    ? null
    : ['RA', 'LA'].find(
        k => m.arms[k] && !m.arms[k].off && m.hp[k] > 0 && (m.sl[k] === 'none' || m.K.built?.[k]),
      );
// the nearest one you could pull up
const beside = m => {
  let best = null,
    d = CLUB.near + m.K.sc * 3;
  for (const i of [-1, 0, 1])
    for (const j of [-1, 0, 1])
      for (const t of treesNear(m.p.x + i * 20, m.p.z + j * 20)) {
        const l = Math.hypot(t.x - m.p.x, t.z - m.p.z);
        if (t.h && !t.down && l < d && t.fire == null) [best, d] = [{ tree: t, x: t.x, y: t.y, z: t.z }, l];
      }
  for (const q of lampsNear(m.p.x, m.p.z, d)) {
    const l = Math.hypot(q.x - m.p.x, q.z - m.p.z);
    if (!q.down && l < d) [best, d] = [{ lamp: q, x: q.x, y: q.y, z: q.z }, l];
  }
  return best;
};
const flat = (c, id) => ink({ c: C(c), id, lo: 0.35, hi: 0.88, ink: 0.35, flat: 1, mech: 1 });
let paint = null;
const build = what => {
  paint ??= { bark: flat('#8c7a66', 0.8), pale: flat('#d8c39a', 0.6), iron: flat('#39424a', 0.85), leaf: [] };
  const g = new T.Group();
  if (what.lamp) {
    mesh(
      new T.CylinderGeometry(0.12, 0.2, STREET.tall, 6),
      paint.iron,
      [0, STREET.tall / 2 - 1.5, 0],
      0,
      null,
      g,
    );
    mesh(new T.BoxGeometry(0.16, 0.16, 2), paint.iron, [0, STREET.tall - 1.6, -1], 0, null, g);
    mesh(new T.BoxGeometry(0.8, 0.3, 1.35), paint.iron, [0, STREET.tall - 1.5, -2], 0, null, g);
    return g;
  }
  const t = what.tree,
    h = Math.min(t.h, CLUB.long),
    r = clamp(t.r, 0.3, 0.8),
    leaf = (paint.leaf[0] ??= flat(TINT.leaves[0], 0.35));
  mesh(new T.CylinderGeometry(r * 0.6, r, h, 7), paint.bark, [0, h / 2 - 1.5, 0], 0, null, g);
  // the torn end
  mesh(new T.ConeGeometry(r * 0.95, 1, 5), paint.pale, [0, -1.9, 0], 0, null, g).rotation.x = Math.PI;
  for (const [x, y, z, s] of [
    [0, h - 1, 0, 1.7],
    [0.9, h - 2.4, 0.4, 1.1],
    [-0.8, h - 2, -0.5, 1.2],
  ])
    mesh(new T.IcosahedronGeometry(s, 1), leaf, [x, y, z], 0, null, g);
  return g;
};
const drop = m => {
  m.club?.g.parent?.remove(m.club.g);
  m.club = null;
};
const chips = (p, n) => {
  for (let i = 0; i < n; i++) emit(wood, p.x, p.y, p.z, 12, 9, 0.7, 6, 0, 24);
};
const pick = m => {
  const k = hand(m);
  if (!k) return (note('A tree or a lamp post needs an empty arm, or a claw'), false);
  const q = beside(m);
  if (!q) return (note('Nothing here to pick up. Stand beside a tree'), false);
  if (q.tree) pullTree(q.tree);
  else pullLamp(q.lamp);
  const g = build(q);
  // in the hand, whatever size the mech is
  g.scale.setScalar(CLUB.size / m.K.sc);
  g.position.set(0, -2.2, -2);
  m.arms[k].g.add(g);
  m.club = { g, k, lamp: !!q.lamp, t: null, seen: game.time };
  at.set(q.x, q.y + 2, q.z);
  chips(at, q.tree ? 10 : 0);
  snd.crunch(m.p);
  note(`${q.tree ? 'A tree' : 'A lamp post'} in your hand. ${keyName('KeyU')} to swing it`);
  return true;
};
const land = m => {
  const c = m.club,
    hit = before(m, CLUB.reach * Math.max(1, m.K.sc));
  c.done = true;
  c.g.getWorldPosition(at);
  if (hit) {
    const { o, h } = hit;
    at.copy(h.w);
    dir.copy(at).sub(m.p).setY(0).normalize();
    at.addScaledVector(dir, -h.r * 0.8);
    chip(at);
    fling(at, 8, 14, 0.24, STEEL, 0.2);
    if (!o.boss && !o.K.fixed && !o.still && !o.ship) {
      const far = ((CLUB.push * m.K.t) / o.K.t) * trait(o, 'shove');
      o.shove = { x: dir.x * far, z: dir.z * far };
      o.v *= 0.3;
      for (const w in o.cd) o.cd[w] = Math.max(o.cd[w], MELEE.reel * 2);
    }
    hurt(o, h.sec, CLUB.dmg[c.lamp ? 'lamp' : 'tree'], m, false, 'club');
    if (m === game.me) S.hit = 0.25;
  } else {
    dir.set(-Math.sin(m.ty), 0, -Math.cos(m.ty));
    at.copy(m.p);
    at.y += 5 * m.K.sc;
    const h = cast(at, dir, CLUB.reach);
    // through the air: it can be swung again
    if (!h.hit || h.hit.water) return;
    chip(at.addScaledVector(dir, h.t));
    hitSolid(h.hit.s, CLUB.dmg.tree * MELEE.walls, dir, m);
  }
  snd.pound(m);
  snd.crunch(m.p);
  chips(at, c.lamp ? 3 : 14);
  game.shake = Math.max(game.shake, 0.5);
  c.broke = true;
};
const swing = m => {
  if (m.club.t != null) return false;
  m.club.t = 0;
  m.club.done = false;
  snd.swing(m);
  return true;
};
// how far forward it leans, in radians: up, back a little, and down in front
const arc = t => {
  const [up, hit, end] = CLUB.time;
  if (t < up) return 0.25 - (t / up) * 0.9;
  if (t < hit) return -0.65 + ((t - up) / (hit - up)) * 2.55;
  return 1.9 - clamp((t - hit) / (end - hit), 0, 1) * 1.65;
};
const clubStep = dt => {
  const m = game.me,
    c = m.club;
  if (!c) return;
  if (!m.alive || m.hp[c.k] <= 0 || m.arms[c.k].off) return drop(m);
  if (c.t != null) {
    c.t += dt;
    if (!c.done && c.t >= CLUB.time[1]) land(m);
    if (c.broke && c.t >= CLUB.time[1] + 0.08) return drop(m);
    if (c.t >= CLUB.time[2]) c.t = null;
  }
  const a = c.t == null ? 0.25 : arc(c.t);
  // from the cockpit it is held where you can see it
  const [x, y, z] = CLUB.hold[S.cock ? 1 : 0];
  c.g.position.set(c.k === 'LA' ? x : -x, y, z);
  // a claw is turned this way and that, and what it holds isn't
  c.g.quaternion
    .copy(back.copy(m.arms[c.k].g.quaternion).invert())
    .multiply(lean.setFromAxisAngle(ACROSS, -a));
  if (c.t != null && m.sl[c.k] === 'none') m.arms[c.k].e.rotation.x = 1.5 - a * 0.9;
};
// one key for all of it: a load to hook or let go, then a club
const reach = () => {
  const m = game.me;
  if (S.mode !== 'play' || S.dead || m.off > 0) return false;
  if (grapple()) return true;
  if (m.club) return swing(m);
  return pick(m);
};
// told once in a fight, and only to somebody who could
let told = false,
  tick = 0;
const clubHint = dt => {
  if (told || (tick -= dt) > 0) return;
  tick = 1;
  const m = game.me;
  if (m.club || !hand(m) || game.noteTime > 0 || !beside(m)) return;
  told = true;
  note(`${keyName('KeyU')} to pull that up and use it as a club`);
};
const clearClub = () => {
  drop(game.me);
  told = false;
  tick = CLUB.quiet;
};
addEventListener('keydown', e => {
  if (S.mode !== 'play' || game.paused || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyU') reach();
});

export { clearClub, clubHint, clubStep, reach };
