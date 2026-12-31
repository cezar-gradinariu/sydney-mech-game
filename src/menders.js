// Repair drones: a handful of small ones that you can only send out a few times in a battle. They fly to whoever needs
// them, circle and weld the worst section, and the next. They can all be shot down. The numbers are WP.hornet and MENDER
// in balance.js.
import * as T from 'three';
import { V, clamp } from './core.js';
import { MENDER, PILOT, SEC, WP } from './balance.js';
import { S, aim, game, mechs, note, ours } from './state.js';
import { scene } from './ink.js';
import { mesh } from './geometry.js';
import { kicked } from './heavies.js';
import { HOT } from './mechs.js';
import { model, play } from './model.js';
import { mender, menderPaint } from './weapon-models.js';
import { cast, terrain } from './collision.js';
import { roof } from './geography.js';
import { emit, smoke, sparks } from './effects.js';
import { say } from './radio.js';
import { snd } from './sound.js';
import { can, fireW } from './weapons.js';
import { tape } from './waves.js';

const menders = [];
const body = foe => {
  const { g, by } = mender(menderPaint(foe), (geo, m, at, to) => mesh(geo, m, at, 0, null, to));
  // nose down as it flies, whichever way it goes
  g.rotation.order = 'YXZ';
  play({ by }, model('mender').joints.moves.Unfold, 0);
  scene.add(g);
  return { g, by };
};
// before it leaves it lies in its nest, wherever the mech carries that, and it is as big as the nest
const lie = h => {
  const { box, at } = h.nest;
  box.updateWorldMatrix(true, false);
  h.p.copy(at).applyMatrix4(box.matrixWorld);
  h.g.position.copy(h.p);
  box.getWorldQuaternion(h.g.quaternion);
  h.small = box.getWorldScale(way).x;
  h.g.scale.setScalar(h.small);
};
// launches left in one mount
const launches = (m, sl) => (WP[m.sl[sl]]?.uses ?? 0) - (m.used?.[sl] ?? 0);
const hives = m => ['LT', 'RT'].filter(sl => WP[m.sl[sl]]?.uses);
const share = (m, s) => m.hp[s] / m.max[s];
const whole = o => SEC.reduce((a, s) => a + Math.max(0, o[s] || 0), 0);
// the section that needs a welder most, if any. What is gone stays gone, and nothing sticks to some of Priya's work
const worst = m =>
  m.proto?.bare
    ? null
    : (SEC.filter(s => m.hp[s] > 0 && !m.out?.has(s) && share(m, s) < MENDER.full).sort(
        (a, b) => share(m, a) - share(m, b),
      )[0] ?? null);
// out of the box they go, one after the other. from: where they leave
const release = (m, sl, from, tgt) => {
  (m.used ??= {})[sl] = (m.used[sl] ?? 0) + 1;
  const foe = !ours(m),
    D = WP[m.sl[sl]],
    box = m.moulds?.[sl]?.w === 'hornet' ? m.moulds[sl].g : null,
    { nests } = model('hornet').joints;
  kicked(m, sl);
  for (let i = 0; i < D.cnt; i++) {
    const p = from.clone(),
      a = m.ty + (i - (D.cnt - 1) / 2) * 0.7;
    menders.push({
      mender: true,
      // so that shots know whose it is
      ally: foe ? 0 : 9,
      owner: m,
      ...body(foe),
      p,
      hs: [{ sec: 'CT', w: p, r: MENDER.r }],
      K: { name: 'Drone', sc: 0.3, t: 1 },
      hp: { CT: MENDER.hp },
      mod: {},
      sl: {},
      arms: {},
      alive: true,
      air: true,
      i,
      wait: MENDER.open + i * MENDER.gap,
      nest: box && {
        box,
        at: V(...nests[i % nests.length]).add(way.set(0, MENDER.sits, 0)),
      },
      small: MENDER.size / 2,
      d: V(-Math.sin(a) * 6, 16, -Math.cos(a) * 6),
      v: 0,
      yaw: m.ty,
      ty: m.ty,
      l: MENDER.life,
      // welds it has in it, and the share of all the armour that each gives back
      left: Math.round(MENDER.work / MENDER.every),
      k: (D.mend / D.cnt / MENDER.work) * MENDER.every,
      cd: i * 0.1,
      tgt: tgt ?? m,
    });
  }
  snd.whoosh(m);
};
const fall = (h, shot) => {
  h.alive = false;
  scene.remove(h.g);
  if (shot) snd.pop(h.p);
  for (let i = 0; i < 4; i++) emit(smoke, h.p.x, h.p.y, h.p.z, 3, 2, 0.4, 0.6, 1.2);
};
// it unfolds once it is clear of the box, works its arm while it welds, and its nozzle glows
const flex = (h, dt, busy) => {
  const { Unfold, Weld } = model('mender').joints.moves,
    { by } = h,
    out = MENDER.life - h.l,
    u = (out - MENDER.clear) / Unfold.time;
  h.g.scale.setScalar(h.small + (MENDER.size - h.small) * clamp(out / MENDER.rise, 0, 1));
  if (u < 1.2) play(h, Unfold, u);
  else if (busy || h.arc % Weld.time > dt) {
    // a stroke is always finished
    h.arc = ((h.arc ?? 0) + dt) % Weld.time;
    play(h, Weld, h.arc / Weld.time);
  }
  by.rotorL.rotation.y += dt * 47;
  by.rotorR.rotation.y -= dt * 47;
  for (const o of by.nozzle.children) {
    o.userData.cold ??= o.material;
    o.material = busy ? HOT[1 + ((h.arc * 12) & 1)] : o.userData.cold;
  }
  // the plate it brought is used up halfway through
  if (h.left < MENDER.work / MENDER.every / 2) by.plate.visible = false;
};
const hitMender = (h, n) => {
  if (h.alive && (h.hp.CT -= n) <= 0) fall(h, true);
};
const to = V(0, 0, 0),
  way = V(0, 0, 0);
const weld = h => {
  const m = h.tgt,
    s = worst(m);
  if (!s) return;
  h.cd = MENDER.every;
  h.left--;
  // in a campaign it is only tape
  tape(m);
  m.hp[s] = Math.min(m.max[s] * MENDER.full, m.hp[s] + whole(m.max) * h.k);
  const { w } = (h.on = m.hs.find(q => q.sec === s) ?? m.hs[0]);
  way
    .copy(h.p)
    .sub(w)
    .setLength(1.5 * m.K.sc);
  for (let i = 0; i < 5; i++) emit(sparks, w.x + way.x, w.y + way.y, w.z + way.z, 11, 6, 0.18, 0.4, 0, 14);
  snd.mend(w);
};
// a hit hard enough to throw them off
const jolted = new Map();
const watch = () => {
  for (const m of new Set(menders.map(h => h.tgt))) {
    const now = whole(m.hp),
      q = jolted.get(m) ?? { was: now, till: 0 };
    if (q.was - now >= MENDER.jolt) q.till = game.time + MENDER.stop;
    q.was = now;
    jolted.set(m, q);
  }
};
// a squadmate with drones sends them to itself or to you, once nobody has hit it for a moment
const nurse = (m, dt) => {
  const l = hives(m);
  if (!l.length) return;
  const now = whole(m.hp);
  m.calm = now < (m.felt ?? now) ? 0 : (m.calm ?? 0) + dt;
  m.felt = now;
  if (m.calm < MENDER.calm || menders.some(h => h.owner === m)) return;
  const { me } = game,
    low = o => {
      const s = worst(o);
      return s ? share(o, s) : 1;
    },
    t = me.alive && me.p.distanceTo(m.p) < MENDER.far && low(me) < low(m) ? me : m;
  if (low(t) > MENDER.mate) return;
  const sl = l.find(q => can(m, m.sl[q], q));
  if (sl) fireW(m, m.sl[sl], t.hs[0].w, t, 1, 0, sl);
};
// and an enemy with some sends them to whoever of its own needs them most
const matron = m => {
  const l = m.K.mends && m.ai?.mem > 0 && !(m.nursed > game.time) ? hives(m) : [];
  if (!l.length || menders.some(h => h.owner === m)) return;
  const worse = mechs
      .filter(o => o.ai && !o.ally && !o.boss && !o.still && !o.K.fixed && o.alive && worst(o))
      .filter(o => o.p.distanceTo(m.p) < PILOT.mend.far)
      .map(o => [share(o, worst(o)), o])
      .sort((a, b) => a[0] - b[0])[0],
    sl = l.find(q => can(m, m.sl[q], q));
  if (!sl || !(worse?.[0] < PILOT.mend.at)) return;
  const [, t] = worse;
  if (!fireW(m, m.sl[sl], t.hs[0].w, t, 1, 0, sl)) return;
  m.nursed = game.time + m.K.mends;
  if (m.track > 0) {
    note(`${m.K.name} is mending ${t === m ? 'itself' : `the ${t.K.name}`}`);
    say('ctl', "That one's patching up its pals. Take it oot, or shoot the drones doon.", 2, 'matron', 40, 6);
  }
};
const menderStep = dt => {
  const H = MENDER;
  for (const m of mechs) if (m.alive && !ours(m)) matron(m);
  for (const m of mechs) if (m.alive && m.ally && !m.ship) nurse(m, dt);
  watch();
  for (let i = menders.length - 1; i >= 0; i--) {
    const h = menders[i];
    if (!h.alive) {
      menders.splice(i, 1);
      continue;
    }
    if ((h.wait -= dt) > 0) {
      // from the cockpit you don't see your own shoulders
      h.g.visible = !!h.nest && !(h.owner === game.me && S.cock);
      if (h.nest) lie(h);
      continue;
    }
    h.g.visible = true;
    // back to its own mech, when the other one is gone
    if (!h.tgt.alive) h.tgt = h.owner;
    if ((h.l -= dt) <= 0 || h.left <= 0 || !h.tgt.alive) {
      fall(h);
      continue;
    }
    // straight up for a moment, then to a place on a ring round them
    const t = h.tgt,
      at = t.p,
      a = (h.i / WP.hornet.cnt) * 6.283 + game.time * H.turn,
      sc = t.K.sc ?? 1,
      far = Math.hypot(at.x - h.p.x, at.z - h.p.z),
      floor = Math.max(0, terrain(h.p.x, h.p.z));
    if ((h.ahead = (h.ahead ?? 0) - dt) <= 0) {
      h.ahead = 0.25;
      // something in the way: over it
      const v = h.d.length();
      h.over = v > 1 && cast(h.p, way.copy(h.d).divideScalar(v), 26).hit ? 0.7 : 0;
    }
    to.set(at.x + Math.sin(a) * H.ring * sc, at.y + H.up * sc, at.z + Math.cos(a) * H.ring * sc);
    if (far > H.ring * 3) to.y = Math.max(to.y, floor + H.high);
    if ((h.over -= dt) > 0) to.y = h.p.y + 40;
    if (H.life - h.l > H.rise) {
      to.sub(h.p).multiplyScalar(1.6).clampLength(0, H.v);
      h.d.lerp(to, 1 - Math.exp(-dt * H.steer));
    }
    h.p.addScaledVector(h.d, dt);
    h.p.y = Math.min(Math.max(h.p.y, floor + 3), roof(h.p.x, h.p.z) - 3);
    h.v = h.d.length();
    if (h.v > 2) h.yaw = h.ty = Math.atan2(-h.d.x, -h.d.z);
    const close = far < H.near * sc && !(jolted.get(t)?.till > game.time);
    if ((h.cd -= dt) <= 0 && close) weld(h);
    // still at it, or on its way to the next place
    const busy = close && h.on && h.cd > 0 && !!worst(t);
    h.g.position.copy(h.p);
    if (busy) way.copy(h.on.w).sub(h.p);
    h.g.rotation.set(
      busy ? clamp(Math.atan2(way.y, Math.hypot(way.x, way.z)), -0.6, 0.6) : -clamp(h.v / H.v, 0, 1) * 0.4,
      busy ? Math.atan2(-way.x, -way.z) : far < H.near * sc ? Math.atan2(h.p.x - at.x, h.p.z - at.z) : h.yaw,
      0,
    );
    flex(h, dt, busy);
  }
  for (const m of jolted.keys()) {
    if (menders.some(h => h.tgt === m)) jolted.get(m).was = whole(m.hp);
    else jolted.delete(m);
  }
};
const clearMenders = () => {
  for (const h of menders) scene.remove(h.g);
  menders.length = 0;
  jolted.clear();
  game.me.used = {};
};
// the squadmate nearest to your crosshair, or you
const patient = () => {
  const { me } = game;
  let best = me,
    off = MENDER.cone;
  for (const m of mechs) {
    if (!m.ally || !m.alive || m.ship || m.p.distanceTo(me.p) > MENDER.far) continue;
    const a = Math.atan2(-(m.p.x - game.pos.x), -(m.p.z - game.pos.z)) - aim.y,
      d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (d < off) {
      off = d;
      best = m;
    }
  }
  return best;
};
// B: the first full box goes to whoever you look at, or to you
const letFly = () => {
  const { me } = game,
    l = hives(me);
  if (!l.length) return false;
  const full = l.filter(sl => launches(me, sl) > 0);
  if (!full.length) return (note('No repair drones left'), false);
  const sl = full.find(q => can(me, me.sl[q], q));
  if (!sl) return (note(me.off > 0 ? 'Shut down' : 'The next drones aren’t ready'), false);
  const t = patient(),
    who = t === me ? 'you' : `the ${t.K.name}`;
  if (!worst(t))
    return (note(t === me ? 'Nothing here for them to weld' : `Nothing to weld on ${who}`), false);
  fireW(me, me.sl[sl], t.hs[0].w, t, 1, 0, sl);
  const n = l.reduce((a, q) => a + launches(me, q), 0);
  note(`Repair drones on their way to ${who}. ${n ? `${n} left` : 'Those were the last'}`);
  return true;
};
// small marks on the map
const menderMap = (mc, X, Y) => {
  for (const h of menders) {
    if (!h.alive) continue;
    mc.fillStyle = ours(h) ? '#4c7657' : '#cf4d76';
    mc.beginPath();
    mc.arc(X(h.p.x), Y(h.p.z), 4, 0, 7);
    mc.fill();
  }
};

export { clearMenders, hitMender, hives, launches, letFly, menderMap, menderStep, menders, release, worst };
