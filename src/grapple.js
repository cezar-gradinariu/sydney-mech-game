// The Wolf Spider's grapple: a hook on two cables, thrown from its left arm. It bites, and then the lighter of the two is
// hauled in: them to you, or you to them. The numbers are `grab` in MELEE in balance.js. When it is thrown, melee.js says.
import * as T from 'three';
import { V, clamp, wrap } from './core.js';
import { MELEE } from './balance.js';
import { cast } from './collision.js';
import { hurt } from './damage.js';
import { STEEL, chip, fling } from './effects.js';
import { mesh } from './geometry.js';
import { cyl, mats } from './mechs.js';
import { model } from './model.js';
import { snd } from './sound.js';
import { trait } from './traits.js';
import { game, mechs, note, ours } from './state.js';

const at = V(0, 0, 0),
  dir = V(0, 0, 0),
  end = V(0, 0, 0),
  AHEAD = V(0, 0, -1),
  turned = new T.Quaternion(),
  a = new T.Quaternion(),
  b = new T.Quaternion();
const grabOf = m => MELEE[m.K.built?.LA]?.grab;
// who can't be dragged anywhere, whatever they weigh
const rooted = o => !!(o.boss || o.K.fixed || o.still || o.ship);
const ready = m => !m.hook && !((m.threw ?? -1e3) + grabOf(m).every * trait(m, 'hook') > game.time);
// metres from the middle of one to somebody's side, on the flat
const apart = (m, h) => Math.hypot(h.w.x - m.p.x, h.w.z - m.p.z) - h.r;
// whoever is nearest to where it points, too far for a blow and near enough for the hook, with nothing in between
const prey = m => {
  const G = grabOf(m);
  if (!G || !ready(m)) return null;
  let best = null;
  for (const o of mechs) {
    if (!o.alive || ours(o) === ours(m)) continue;
    // it goes for the chest, and for whatever is left of a giant
    const h = o.boss
      ? o.hs.filter(h => o.hp[h.sec] > 0).reduce((n, h) => (!n || apart(m, h) < apart(m, n) ? h : n), null)
      : o.hs.find(h => h.sec === 'CT');
    if (!h) continue;
    const far = apart(m, h),
      off = Math.abs(wrap(Math.atan2(m.p.x - h.w.x, m.p.z - h.w.z) - m.ty));
    if (far < MELEE.reach || far > G.far || Math.abs(h.w.y - m.p.y) > G.high) continue;
    if (off > G.arc || (best && off >= best.off)) continue;
    m.arms.LA.mz.getWorldPosition(at);
    dir.copy(h.w).sub(at);
    const long = dir.length();
    if (cast(at, dir.divideScalar(long), long).t < long - h.r - 2) continue;
    best = { o, h, off };
  }
  return best;
};

/* ---------- what it looks like ---------- */
const build = m => {
  const { all, joints } = model(m.kind),
    J = joints.hook,
    g = new T.Group(),
    put = (s, c, p, to) => mesh(s, mats[c], p, 0, null, to),
    skin = { plate: 'mineL', drum: 'mineG' };
  all(put, 'hook', g, [0, 0, 0], skin);
  const prongs = J.prongs.map(p => {
    const q = new T.Group();
    q.position.set(...p);
    g.add(q);
    all(put, 'prong', q, [0, 0, 0], skin);
    return q;
  });
  // a cable one metre long, from its near end
  const cables = J.from.map(() => {
    const c = mesh(cyl(0.06, 1).translate(0, 0, -0.5), mats.frame, [0, 0, 0], 0, null, m.root);
    c.frustumCulled = false;
    return c;
  });
  m.root.add(g);
  g.scale.setScalar(MELEE.hook.grab.size);
  return { g, prongs, cables, J };
};
const show = (m, on) => {
  if (!m.line) return;
  m.line.g.visible = on;
  for (const c of m.line.cables) c.visible = on;
};
// the hook and its cables, wherever both ends are now
const draw = m => {
  const { g, prongs, cables, J } = (m.line ??= build(m)),
    H = m.hook,
    arm = m.claw.bones.forearm_L.n;
  show(m, true);
  m.root.updateMatrixWorld(true);
  g.position.copy(m.root.worldToLocal(end.copy(H.p)));
  J.from.forEach((p, i) => {
    at.set(...p);
    m.root.worldToLocal(arm.localToWorld(at));
    // both end at the back of the hook, a little apart
    dir.copy(g.position).sub(at);
    dir.x += (i ? 0.35 : -0.35) * g.scale.x;
    const long = Math.max(0.01, dir.length());
    cables[i].position.copy(at);
    cables[i].quaternion.setFromUnitVectors(AHEAD, dir.divideScalar(long));
    cables[i].scale.set(1, 1, long);
    if (!i) g.quaternion.copy(cables[i].quaternion);
  });
  const k = clamp(H.shut, 0, 1);
  prongs.forEach((q, i) => {
    q.quaternion.copy(turned.copy(a.fromArray(J.open[i])).slerp(b.fromArray(J.shut[i]), k));
  });
};

/* ---------- a throw ---------- */
// `dmg`: what its bite does. Says how many seconds longer than usual until the next blow
const hurl = (m, { o, h }, dmg) => {
  const G = grabOf(m);
  m.threw = game.time;
  m.hook = { o, h, dmg, G, t: 0, shut: 0, state: 'wind', p: V(0, 0, 0) };
  return G.most;
};
const letGo = m => {
  const H = m.hook;
  if (H.pulls) H.pulls.tow = null;
  H.pulls = null;
  H.state = 'back';
  H.shut = 0;
  m.blow = null;
  // the next blow can follow at once
  m.cd.LA = Math.min(m.cd.LA, 0.1);
};
// its cable is cut
const cut = m => {
  if (m.hook?.pulls) m.hook.pulls.tow = null;
  m.hook = null;
  if (m.blow?.hook) m.blow = null;
  show(m, false);
};
const bite = m => {
  const H = m.hook,
    { o, h, G } = H,
    them = !rooted(o) && o.K.t <= m.K.t;
  H.state = 'haul';
  H.t = 0;
  H.from = apart(m, h);
  H.pulls = them ? o : m;
  H.best = H.from;
  H.slow = 0;
  chip(at.copy(H.p));
  fling(H.p, 6, 12, 0.22, STEEL, 0.3);
  snd.pound(o);
  if (them) {
    // it reels, and its guns wait
    o.v *= 0.4;
    for (const c in o.cd) o.cd[c] = Math.max(o.cd[c], G.reel);
  }
  if (o === game.me) note(them ? 'Hooked! You’re being dragged in' : 'Hooked! They’re coming to you');
  else if (m === game.me) note(them ? 'Got them. Hauling them in' : 'Too heavy. It pulls you to them');
  hurt(o, h.sec, H.dmg, m, false, 'hook');
};
// after pose(), once for everybody who has thrown one
const hookStep = (m, dt) => {
  const H = m.hook,
    { o, h, G } = H,
    arm = m.arms.LA;
  H.t += dt;
  if (!m.alive || m.hp.LA <= 0) return cut(m);
  if (H.state === 'wind') {
    if (H.t < G.at) return;
    if (!o.alive) return cut(m);
    arm.mz.getWorldPosition(H.p);
    H.state = 'out';
    H.t = 0;
    snd.cable(m);
  }
  if (H.state === 'out') {
    dir.copy(h.w).sub(H.p);
    const left = dir.length() - h.r * 0.7;
    // it follows them a little, as a throw that was aimed ahead would
    if (left <= G.v * dt) {
      H.p.addScaledVector(dir.normalize(), left);
      if (o.alive) bite(m);
      else letGo(m);
    } else H.p.addScaledVector(dir.normalize(), G.v * dt);
    if (H.state === 'out' && H.t > G.late) letGo(m);
  } else if (H.state === 'haul') {
    H.shut += dt * 8;
    at.copy(m.p).sub(h.w).setY(0).normalize();
    H.p.copy(h.w).addScaledVector(at, h.r * 0.7);
    const left = apart(m, h);
    // caught on a wall, or too far down a hole
    if (left < H.best - 0.5) {
      H.best = left;
      H.slow = 0;
    } else H.slow += dt;
    if (!o.alive || o.hp[h.sec] <= 0 || left < MELEE.reach * G.near || H.t > G.most || H.slow > G.stuck)
      letGo(m);
    else {
      // quick to start and gentle at the end
      const v = G.haul * clamp(H.t / 0.25, 0.2, 1) * clamp((left - MELEE.reach * G.near) / 8, 0.35, 1),
        s = H.pulls === m ? -1 : 1;
      H.pulls.tow = { x: at.x * v * s, z: at.z * v * s, till: game.time + 0.1 };
    }
  } else {
    // back on its drum
    arm.mz.getWorldPosition(end);
    dir.copy(end).sub(H.p);
    const left = dir.length();
    if (left < G.v * dt * 1.5) return cut(m);
    H.p.addScaledVector(dir.divideScalar(left), G.v * dt);
  }
  draw(m);
};
// how near somebody has to be while the hook is on its drum again. Null: it is ready, or there is none
const longest = m => {
  const G = grabOf(m);
  return G && !ready(m) ? MELEE.reach + 3 : null;
};

export { cut, draw, hookStep, hurl, longest, prey };
