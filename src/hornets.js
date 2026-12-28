// Drone swarms: a weapon you can only use a few times in a battle. A handful of small drones flies out, finds whoever it
// was sent after, circles and stings. They can all be shot down. The numbers are WP.hornet and HORNET in balance.js.
import * as T from 'three';
import { V, clamp } from './core.js';
import { HORNET, WP } from './balance.js';
import { S, foes, game, mechs, note, ours } from './state.js';
import { scene } from './ink.js';
import { mesh } from './geometry.js';
import { mats, tg } from './mechs.js';
import { cast, terrain } from './collision.js';
import { roof } from './geography.js';
import { clearTo, known } from './contacts.js';
import { emit, smoke } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { can, fireW, shots } from './weapons.js';

const hornets = [];
const hull = tg(0.7, 0.4, 1.5, 0.6, 0.6),
  blade = new T.BoxGeometry(2, 0.05, 0.22);
const body = foe => {
  const g = new T.Group();
  mesh(hull, foe ? mats.pink : mats.mineD, null, 0, null, g);
  const spin = [-0.55, 0.55].map(z => mesh(blade, foe ? mats.foe : mats.mine, [0, 0.3, z], 0, null, g));
  g.scale.setScalar(HORNET.size);
  scene.add(g);
  return { g, spin };
};
// launches left in one mount
const launches = (m, sl) => (WP[m.sl[sl]]?.uses ?? 0) - (m.used?.[sl] ?? 0);
const hives = m => ['LT', 'RT'].filter(sl => WP[m.sl[sl]]?.uses);
// out of the box they go, one after the other. from: where they leave
const release = (m, sl, from, tgt, dmg) => {
  (m.used ??= {})[sl] = (m.used[sl] ?? 0) + 1;
  const foe = !ours(m);
  for (let i = 0; i < WP[m.sl[sl]].cnt; i++) {
    const p = from.clone(),
      a = m.ty + (i - 2.5) * 0.5;
    hornets.push({
      drone: true,
      hornet: true,
      // so that shots know whose it is
      ally: foe ? 0 : 9,
      by: m,
      ...body(foe),
      p,
      hs: [{ sec: 'CT', w: p, r: HORNET.r }],
      K: { name: 'Drone', sc: 0.3, t: 1 },
      hp: { CT: HORNET.hp },
      mod: {},
      sl: {},
      arms: {},
      alive: true,
      air: true,
      i,
      wait: i * HORNET.gap,
      d: V(-Math.sin(a) * 9, 16, -Math.cos(a) * 9),
      v: 0,
      yaw: m.ty,
      ty: m.ty,
      l: HORNET.life,
      left: dmg,
      cd: 0.5 + i * 0.1,
      tgt,
    });
  }
  snd.whoosh(m);
  if (foe && tgt === game.me) {
    note('A swarm is coming for you. Shoot the drones down');
    say('ctl', 'Drones, a whole swarm of them! Shoot them doon!', 3, 'swarm', 12, 8);
  }
};
const fall = (h, shot) => {
  h.alive = false;
  scene.remove(h.g);
  if (shot) snd.pop(h.p);
  for (let i = 0; i < 4; i++) emit(smoke, h.p.x, h.p.y, h.p.z, 3, 2, 0.4, 0.6, 1.2);
};
const hitHornet = (h, n) => {
  if (h.alive && (h.hp.CT -= n) <= 0) fall(h, true);
};
// somebody else, once the first is down: whoever is nearest, and not behind anything
const next = h => {
  let best = null,
    near = HORNET.seek;
  for (const m of mechs) {
    if (!m.alive || ours(m) === ours(h)) continue;
    const d = m.p.distanceTo(h.p);
    if (d < near && clearTo(h, m, HORNET.seek)) {
      near = d;
      best = m;
    }
  }
  return best;
};
const to = V(0, 0, 0),
  way = V(0, 0, 0);
const sting = h => {
  const parts = h.tgt.hs.filter(q => !(h.tgt.hp[q.sec] <= 0)),
    q = parts[(Math.random() * parts.length) | 0] ?? h.tgt.hs[0],
    dmg = Math.min(h.left, HORNET.sting);
  h.cd = HORNET.every * (0.8 + Math.random() * 0.4);
  h.left -= dmg;
  way.copy(q.w).sub(h.p).normalize();
  // over a drone's own head, or it would shoot its neighbour
  shots.push({ p: h.p.clone(), d: way.clone(), v: 320, l: 0.4, m: h.by, dmg, fa: [60, 120, 0.3], mg: 1 });
  if (h.i % 2) snd.mg(h);
};
const hornetStep = dt => {
  const H = HORNET;
  for (let i = hornets.length - 1; i >= 0; i--) {
    const h = hornets[i];
    if (!h.alive) {
      hornets.splice(i, 1);
      continue;
    }
    if ((h.wait -= dt) > 0) {
      h.g.visible = false;
      continue;
    }
    h.g.visible = true;
    if ((h.l -= dt) <= 0 || h.left <= 0) {
      fall(h);
      continue;
    }
    if (!h.tgt?.alive && (h.look = (h.look ?? 0) - dt) <= 0) {
      h.look = 0.5;
      h.tgt = next(h);
    }
    // straight up for a moment, then to a place on a ring round the target
    const t = h.tgt?.alive ? h.tgt : null,
      at = t ? t.p : h.by.p,
      a = h.i * 1.05 + game.time * H.turn,
      sc = t?.K.sc ?? 1,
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
    if (t && (h.cd -= dt) <= 0 && far < H.near * sc) sting(h);
    h.g.position.copy(h.p);
    h.g.rotation.set(
      -clamp(h.v / H.v, 0, 1) * 0.4,
      t && far < H.near * sc ? Math.atan2(h.p.x - at.x, h.p.z - at.z) : h.yaw,
      0,
    );
    for (const s of h.spin) s.rotation.y += dt * 47 + h.i;
  }
};
const clearHornets = () => {
  for (const h of hornets) scene.remove(h.g);
  hornets.length = 0;
  game.me.used = {};
};
// B: the first full box goes after whoever is in your sights, or the nearest you know of
const letFly = () => {
  const { me } = game,
    l = hives(me);
  if (!l.length) return false;
  const full = l.filter(sl => launches(me, sl) > 0);
  if (!full.length) return (note('No swarms left'), false);
  const sl = full.find(q => can(me, me.sl[q], q));
  if (!sl) return (note(me.off > 0 ? 'Shut down' : 'The next swarm isn’t ready'), false);
  const reach = m => m.p.distanceTo(game.pos) < HORNET.far,
    t =
      S.tgt && known(S.tgt) && reach(S.tgt)
        ? S.tgt
        : foes()
            .filter(m => known(m) && reach(m) && !m.leave)
            .sort((a, b) => a.p.distanceTo(game.pos) - b.p.distanceTo(game.pos))[0];
  if (!t) return (note(`Nobody within ${HORNET.far} metres to send them after`), false);
  fireW(me, me.sl[sl], t.hs[0].w, t, 1, 0, sl);
  const n = l.reduce((a, q) => a + launches(me, q), 0);
  note(`Swarm away, after the ${t.K.name}. ${n ? `${n} left` : 'That was the last'}`);
  return true;
};
// small marks on the map
const hornetMap = (mc, X, Y) => {
  for (const h of hornets) {
    if (!h.alive) continue;
    mc.fillStyle = ours(h) ? '#4c7657' : '#cf4d76';
    mc.beginPath();
    mc.arc(X(h.p.x), Y(h.p.z), 4, 0, 7);
    mc.fill();
  }
};

export { clearHornets, hitHornet, hives, hornetMap, hornetStep, hornets, launches, letFly, release };
