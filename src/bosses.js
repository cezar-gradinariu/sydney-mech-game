// The giants: how they fight, how they come apart, and the missions to hunt them. Their shapes are in giants.js.
import * as T from 'three';
import { $, R1, V, clamp, lerp, tmp, wrap, dice, ri } from './core.js';
import { BOSS, ESCORT, HEFT, KNOWS, PACK, PILOT, SEC, WP } from './balance.js';
import { S, foes, game, mechs, note, ours, title } from './state.js';
import { MAP } from './maps.js';
import { C, TINT, ink, scene } from './ink.js';
import { mesh } from './geometry.js';
import { cast, near, terrain } from './collision.js';
import { overSea, walled } from './geography.js';
import { STEEL, boom, emit, fire, fling, smoke, soot, sparks } from './effects.js';
import { GIANT, act, hot, poseGiant, vat } from './giants.js';
import { free } from './mechs.js';
import { clearTo, guess } from './contacts.js';
import { theirSight } from './weather.js';
import { faint, misled } from './ewar.js';
import { move } from './movement.js';
import { hitSolid } from './demolition.js';
import { bits, hurt, slain, dolls, paintDoll } from './damage.js';
import { beamsL, can, fireW } from './weapons.js';
import { might, muster, strength } from './squad.js';
import { approach, place, send, tape } from './waves.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { mission } from './missions.js';
import { moment } from './rivals.js';
import { quake } from './props.js';
import { lob as drop } from './shells.js';

const rock = ink({ c: C(TINT.rock), id: 0.8, lo: 0.4, hi: 0.9, ink: 0.4, flat: 1 });
const giants = Object.keys(BOSS),
  isGiant = k => giants.includes(k);
const lost = m => Object.keys(m.boss.parts).filter(s => s !== 'CT' && m.hp[s] <= 0).length;
// the share of a shot that gets through to the hull
const bare = m => (m.down ? 1 : lerp(m.boss.plate, 1, clamp(lost(m) / m.boss.open, 0, 1)));

/* ---------- coming apart ---------- */
const tear = (m, sec) => {
  const g = m.at[sec];
  if (!g || g.parent === scene) return;
  const w = V(0, 0, 0),
    q = new T.Quaternion();
  g.getWorldPosition(w);
  g.getWorldQuaternion(q);
  scene.add(g);
  g.position.copy(w);
  g.quaternion.copy(q);
  // away from the middle
  const v = V(w.x - m.p.x, 0, w.z - m.p.z)
    .normalize()
    .multiplyScalar(9);
  v.y = 13;
  if (game.physics) game.physics.limb(g, v, 2.4);
  else bits.push({ g, v, r: V(R1() * 2, R1() * 2, R1() * 2) });
};
// everybody on your side patches up while it reels
const mend = k => {
  for (const m of mechs)
    if (ours(m) && m.alive) {
      tape(m);
      for (const s of SEC) if (m.hp[s] > 0) m.hp[s] = Math.min(m.max[s], m.hp[s] + m.max[s] * k);
    }
};
const collapse = m => {
  if (m.down) return;
  m.down = true;
  m.v = 0;
  m.charge = m.stamp = m.feat = m.weld = m.dash = null;
  game.shake = Math.max(game.shake, 0.9);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.283,
      q = emit(smoke, m.p.x + Math.cos(a) * 9, m.p.y + 1, m.p.z + Math.sin(a) * 9, 0, 2, 2.6, 2.4, 3);
    q.vx = Math.cos(a) * 24;
    q.vz = Math.sin(a) * 24;
  }
  snd.boom(m.p, 1.6);
  note(`The ${m.K.name} is down`);
  say('ctl', "It's doon! Finish it while it cannae move!", 3, 'floored', 30);
};
const breakPart = (m, sec) => {
  const K = m.boss,
    w = m.hs.find(h => h.sec === sec).w.clone(),
    was = bare(m);
  boom(w, 2.6);
  fling(w, 26, 17, 0.6, STEEL, 0.4);
  snd.boom(m.p, 1.2);
  tear(m, sec);
  if (sec === 'GUN') m.charge = null;
  mend(K.mend);
  // the first claw it loses is the end of its digging
  const claws = K.burrow?.at && m.legs.filter(l => l.front && m.hp[l.key] > 0).length;
  note(
    claws === 1 && m.legs.some(l => l.front && l.key === sec) && (m.dug || 0) < K.burrow.at.length
      ? `${K.parts[sec].n} destroyed. It can’t dig any more`
      : `${K.parts[sec].n} destroyed. Field repairs done`,
  );
  if (m.legs.length) {
    const live = m.legs.filter(l => m.hp[l.key] > 0),
      left = live.filter(l => l.s < 0).length;
    if (live.length < K.stand || !left || left === live.length) collapse(m);
  } else if (m.wings?.every(q => m.hp[q.key] <= 0) && !m.down) {
    m.fell = true;
    m.vy = 4;
    note('Both engines gone. Look out below');
  }
  moment(`part:${lost(m)}`);
  if (was < 1 && bare(m) >= 1 && !m.down) {
    note('Its hull is bare');
    say('ctl', 'Its hull is bare! Hit it with everything!', 3, 'bare', 30);
  }
};
// `head` says it hit the weak spot, which has no plates over it
const hitGiant = (m, sec, d, by, head) => {
  if (!(sec in m.hp)) sec = 'CT';
  if (m.hp[sec] <= 0) {
    sec = 'CT';
    d *= 0.7;
  }
  if (head && m.weld) m.weld.hit += d;
  if (sec === 'CT' && !head) d *= bare(m);
  m.hp[sec] = Math.max(0, m.hp[sec] - d);
  if (m.hp[sec] > 0) return;
  if (sec !== 'CT') return breakPart(m, sec);
  m.alive = false;
  m.die = 0;
  m.charge = m.stamp = m.feat = null;
  boom(m.hs[0].w, 3);
  snd.boom(m.p, 1.6);
  game.shake = Math.max(game.shake, 0.8);
  slain(m, by);
};
// three seconds of dying, then one enormous explosion
const dieGiant = (m, dt) => {
  const air = m.kind === 'fox' && !m.down;
  if (air) {
    m.fell = true;
    fall(m, dt);
  } else m.down = true;
  m.die = Math.min(m.die + dt, air ? 2.4 : 9);
  poseGiant(m, dt);
  if (dice() < dt * 9) {
    const h = m.hs[(dice() * m.hs.length) | 0].w;
    boom(tmp.set(h.x + R1() * 3, h.y + R1() * 2, h.z + R1() * 3), 1.6);
  }
  if (m.die < 3) return;
  const at = tmp.set(m.p.x, m.p.y + 5, m.p.z).clone();
  boom(at, 6);
  at.y = m.g + 1;
  boom(at, 4);
  for (const s in m.at) if (m.hp[s] > 0) tear(m, s);
  fling(at, 70, 26, 0.7, STEEL, 0.4);
  snd.boom(m.p, 2.4);
  game.shake = Math.max(game.shake, 1.2);
};

/* ---------- shooting ---------- */
const fireGun = (m, sl, at, tgt) => {
  const G = m.boss.guns[sl];
  if (!can(m, G.w, sl)) return false;
  const astray = WP[G.w].ty === 'missile' && misled(tgt);
  fireW(
    m,
    G.w,
    astray ? at.clone().add({ x: R1() * 40, y: 0, z: R1() * 40 }) : at,
    astray ? null : tgt,
    G.k * m.fierce,
    G.miss * (G.blind && m.hp.WHEEL <= 0 ? G.blind : 1) +
      (sl === 'RACK' ? 0 : Math.abs(tgt.v) * PILOT.miss.speed),
    sl,
  );
  // giants have cooling to spare, and keep their own time
  m.heat = 0;
  m.cd[sl] = G.every * (0.85 + dice() * 0.3);
  return true;
};
const warned = o => {
  if (o !== game.me) return;
  note('Missiles inbound');
  say(
    'ctl',
    ri([
      'Missiles incoming! Get yer heid doon!',
      'Missiles! Move yersel, lad!',
      'Incoming missiles! Find some cover!',
    ]),
    3,
    'msl',
    13,
  );
};
// where somebody will be when a shell gets there
const lead = (o, d, v) => {
  const a = o.hs[0].w.clone(),
    t = d / v;
  a.x -= Math.sin(o.yaw) * o.v * t;
  a.z -= Math.cos(o.yaw) * o.v * t;
  return a;
};
// the rail gun glows and draws a line to where it will hit, so you can get out of the way or behind something
const railGun = (m, T1, d, bears, dt) => {
  const G = m.boss.guns.GUN;
  if (m.charge == null) {
    if (!(m.ai.see && bears && d < G.far && can(m, G.w, 'GUN'))) return;
    m.charge = 0;
    snd.charge(m);
  }
  m.charge += dt;
  if (m.charge < G.charge - G.set || !m.mark) m.mark = lead(T1, d, 950);
  const o = m.pods.GUN.mz.getWorldPosition(V(0, 0, 0)),
    k = m.charge / G.charge;
  beamsL.push({ a: o, b: m.mark.clone(), l: 0.02, m, w: 0.5 + k });
  if (dice() < dt * 60) emit(sparks, o.x, o.y, o.z, 12 * k, 6 * k, 0.12, 0.3, 0, 10);
  emit(fire, o.x, o.y, o.z, 0.5, 0, 0.5 + 1.5 * k, 0.06, 1);
  if (m.charge < G.charge) return;
  fireGun(m, 'GUN', m.mark, T1);
  boom(o, 0.8);
  m.charge = m.mark = null;
};

/* ---------- for whoever keeps away ---------- */
// shells out of its back, one after the other, round somebody who is far from it. Each marks its place on the ground, and
// the first goes where they stand, so it never pays to stay there
const mortars = (m, dt) => {
  const Q = m.boss.mortar,
    q = m.salvo;
  if (q) {
    if ((q.t -= dt) > 0) return;
    q.t = Q.apart;
    const { p, yaw, v } = q.at,
      a = dice() * 6.283,
      r = q.n ? Q.stray * (0.4 + 0.6 * dice()) : 0,
      // where they will be, or not quite: whoever keeps walking has to keep turning as well
      walk = q.n % 2 ? -v * Q.fly * 0.8 : 0,
      from = m.hs[0].w.clone();
    from.y += 6;
    drop(
      p.x + Math.sin(yaw) * walk + Math.cos(a) * r,
      p.z + Math.cos(yaw) * walk + Math.sin(a) * r,
      m,
      Q.fly,
      {
        ...Q.hit,
        dmg: Q.hit.dmg * m.fierce,
      },
    );
    for (let i = 0; i < 7; i++) emit(smoke, from.x, from.y, from.z, 3, 24 - i * 2, 1.4, 1.2, 2.2);
    emit(fire, from.x, from.y, from.z, 0, 6, 2.4, 0.16, 8);
    snd.boom(from, 0.45);
    if (++q.n >= Q.n) m.salvo = null;
    return;
  }
  if (m.cd.mortar > 0 || m.down || m.weld) return;
  const l = mechs.filter(o => {
    const d = ours(o) && !o.ship && o.alive ? Math.hypot(o.p.x - m.p.x, o.p.z - m.p.z) : 0;
    return d > Q.near && d < Q.far;
  });
  if (!l.length || !(m.ai.knew > 0)) return;
  m.cd.mortar = Q.every * (m.hp.RACK > 0 ? 1 : Q.less) * (0.85 + dice() * 0.3);
  // most of all whoever leads them
  const at = l.includes(game.me) && dice() < 0.6 ? game.me : ri(l);
  m.salvo = { at, n: 0, t: 0 };
  if (at === game.me) note(Q.say ?? 'Mortars. Keep moving');
};
// it has had enough of being shot at from over there
const dash = (m, d, rel, dt) => {
  const Q = m.boss.dash,
    A = m.ai;
  if (m.dash > 0) {
    m.dash -= dt;
    if (d < Q.near || m.weld) m.dash = 0;
    if (m.dash <= 0) m.cd.dash = Q.every;
    return;
  }
  A.apart = d > Q.far ? (A.apart || 0) + dt : 0;
  if (A.apart < Q.wait || m.cd.dash > 0 || m.weld || Math.abs(rel) > 0.6) return;
  m.dash = Q.last;
  A.apart = 0;
  snd.horn(m);
  if (A.foe === game.me) note('It’s charging. Get ready');
};
// it stops, and mends one part. A part that is gone stays gone
const weld = (m, dt) => {
  const Q = m.boss.weld,
    q = m.weld;
  if (!q) {
    if ((m.welds || 0) >= Q.times || m.cd.weld > 0 || m.stamp != null || m.charge != null || m.dash > 0)
      return;
    const s = Object.keys(m.boss.parts)
      .filter(s => s !== 'CT' && m.hp[s] > 0 && m.hp[s] < m.max[s] * Q.at)
      .sort((a, b) => m.hp[a] / m.max[a] - m.hp[b] / m.max[b])[0];
    if (!s) return;
    m.weld = { s, t: 0, hit: 0 };
    m.welds = (m.welds || 0) + 1;
    note(`It has stopped to weld: ${m.boss.parts[s].n.toLowerCase()}. Hit the vent at its back`);
    say('ctl', "It's stopped to patch itself up! Get round the back and hit the vent!", 3, 'weld', 20);
    return;
  }
  const over = () => {
    m.weld = null;
    m.cd.weld = Q.every;
  };
  if (m.hp[q.s] <= 0) return over();
  if (q.hit > Q.stop) {
    note('That put a stop to it');
    boom(m.hs.find(h => h.head).w, 1.4);
    return over();
  }
  q.t += dt;
  m.hp[q.s] = Math.min(m.max[q.s], m.hp[q.s] + (m.max[q.s] * Q.k * dt) / Q.time);
  const w = m.hs.find(h => h.sec === q.s).w;
  if (dice() < dt * 40)
    emit(sparks, w.x + R1() * 2, w.y + R1() * 2, w.z + R1() * 2, 14, 10, 0.16, 0.5, 0, 12);
  if (dice() < dt * 12) emit(fire, w.x + R1(), w.y + R1(), w.z + R1(), 0.5, 1, 0.9, 0.12, 1);
  if (q.t >= Q.time) over();
};

/* ---------- the walking fortress ---------- */
// something very heavy comes down at x, z. Whoever is near `from` feels it in the legs, unless they jumped
const slam = (m, x, z, from, Q) => {
  boom(tmp.set(x, terrain(x, z) + 1, z).clone(), 2.2);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * 6.283,
      q = emit(smoke, x + Math.cos(a) * 6, m.p.y + 1, z + Math.sin(a) * 6, 0, 3, 2, 1.5, 2.6);
    q.vx = Math.cos(a) * 44;
    q.vz = Math.sin(a) * 44;
  }
  for (const o of mechs) {
    const d = Math.hypot(o.p.x - from.x, o.p.z - from.z);
    if (!ours(o) || !o.alive || o.air || d > Q.far) continue;
    for (const s of ['LL', 'RL']) hurt(o, s, Q.dmg * m.fierce * (1 - (d / Q.far) * 0.6), null, false, m.kind);
    o.v *= 0.2;
  }
  game.shake = Math.max(game.shake, clamp(1.3 - m.p.distanceTo(game.pos) / 120, 0, 1));
  quake(x, z, 'slam');
};
const stamp = (m, dt) => {
  const Q = m.boss.stomp;
  if (m.stamp == null) return;
  m.stamp += dt;
  m.rear = Math.sin(Math.min(1, m.stamp / Q.warn) * 1.57);
  if (m.stamp < Q.warn) return;
  m.stamp = null;
  m.rear = 0;
  m.cd.stomp = Q.every;
  // a foot comes down in front, a tail behind
  const by = Q.part ? -20 : 13,
    x = m.p.x - Math.sin(m.yaw) * by,
    z = m.p.z - Math.cos(m.yaw) * by;
  slam(m, x, z, m.p, Q);
};
const BITES = [['Bite', { rate: 1.2, again: 1 }], ['Thrash'], ['DeathRoll']];
// what tears at whoever is in front of it: a drill, jaws, or tusks
const grind = (m, dt) => {
  const Q = m.boss.wheel;
  if (m.hp.WHEEL <= 0 || m.feat) return;
  const w = m.wheel.getWorldPosition(V(0, 0, 0));
  m.spin = m.down ? 0.25 : 1;
  if (m.cd.chew > 0) return;
  m.cd.chew = 0.25;
  for (const s of [...near(w.x, w.z)])
    if (!s.dead && Math.hypot(s.x - w.x, s.z - w.z) < Math.hypot(s.w, s.d) + 8) hitSolid(s, Q.chew * 0.25);
  if (m.down) return;
  for (const o of mechs) {
    if (!ours(o) || !o.alive || Math.hypot(o.p.x - w.x, o.p.z - w.z) > Q.reach || o.p.y > w.y + 9) continue;
    // jaws let go after a bite, and need a moment before the next
    if (Q.bite) {
      if (m.cd.bite > 0) continue;
      // it bites twice, shakes what it has, or rolls over with it
      if (!m.bitten && m.bones) act(m, ...ri(BITES));
      m.bitten = (m.bitten || 0) + 0.25;
      if (m.bitten >= Q.bite[0]) {
        m.bitten = 0;
        m.cd.bite = Q.bite[1];
      }
    }
    hurt(o, ri(['LL', 'RL', 'CT', 'LT', 'RT', 'LA', 'RA']), Q.dmg * m.fierce * 0.25, null, false, m.kind);
    o.v *= 0.6;
    for (let i = 0; i < 8; i++)
      emit(sparks, w.x + R1() * 4, w.y + R1() * 4, w.z + R1() * 4, 16, 9, 0.16, 0.4, 0, 12);
    if (o !== game.me) continue;
    game.shake = Math.max(game.shake, 0.5);
    if (!(m.cd.told > game.time)) {
      m.cd.told = game.time + 9;
      note(Q.say ?? m.boss.jaws ?? 'You’re under the drill. Get out');
    }
  }
};
// is it time to dig? One digs when it has been up long enough, the other when its hull is worn down
const digs = m => {
  const Q = m.boss.burrow,
    claws = m.legs.filter(l => l.kn && (l.front ?? true) && m.hp[l.key] > 0).length;
  if (claws < Q.claws || !game.me.alive) return false;
  return Q.at ? m.hp.CT < m.max.CT * (Q.at[m.dug || 0] ?? 0) : m.cd.up <= 0;
};
// it stands up on its hind legs, slashes with one claw after the other, and drops on whoever is under it
const maul = (m, d, rel, T1, dt) => {
  const Q = m.boss.maul,
    claws = m.legs.filter(l => l.front && m.hp[l.key] > 0),
    stands = m.legs.every(l => l.front || m.hp[l.key] > 0) && claws.length;
  if (!m.feat) {
    m.up = Math.max(0, m.up - dt / Q.fall);
    if (!stands || m.cd.maul > 0 || d > Q.near || Math.abs(rel) > 0.7 || !T1.alive) return;
    m.feat = 'up';
    m.cuts = 0;
    snd.horn(m);
    if (T1 === game.me) note('It’s standing up. Shoot its belly, or get out of reach');
  }
  const under = d < Q.slam.ahead + 3;
  if (m.feat === 'up') {
    m.up = Math.min(1, m.up + dt / Q.up);
    if (!stands || (m.up >= 1 && under)) m.feat = 'fall';
    else if (m.up >= 1) {
      m.feat = 'cut';
      m.t1 = 0;
    }
  } else if (m.feat === 'cut') {
    // the move has both slashes in it, the left one first
    const l = claws[m.cuts % claws.length],
      was = m.t1;
    if (!stands) m.feat = 'fall';
    else {
      m.t1 += dt / Q.cut;
      m.cut = (l.s < 0 ? 0 : 0.5) + Math.min(1, m.t1) * 0.48;
      if (was < 0.55 && m.t1 >= 0.55) slash(m, l, Q);
      if (m.t1 >= 1) {
        m.t1 = 0;
        m.cuts++;
        if (m.cuts >= Q.cuts || under || d > Q.reach + 4 || Math.abs(rel) > 1.3 || digs(m)) m.feat = 'fall';
      }
    }
  }
  if (m.feat !== 'fall') return;
  m.cut = null;
  m.up = Math.max(0, m.up - dt / Q.fall);
  if (m.up > 0) return;
  m.feat = null;
  m.cd.maul = Q.every;
  const x = m.p.x - Math.sin(m.yaw) * Q.slam.ahead,
    z = m.p.z - Math.cos(m.yaw) * Q.slam.ahead;
  slam(m, x, z, { x, z }, Q.slam);
};
const slash = (m, l, Q) => {
  const w = l.kn.getWorldPosition(V(0, 0, 0));
  snd.boom(w, 0.5);
  for (const s of [...near(w.x, w.z)])
    if (!s.dead && Math.hypot(s.x - w.x, s.z - w.z) < Math.hypot(s.w, s.d) + 8)
      hitSolid(s, m.boss.ram * 2, { x: s.x - m.p.x, y: 0, z: s.z - m.p.z });
  for (const o of mechs) {
    const x = o.p.x - m.p.x,
      z = o.p.z - m.p.z;
    if (
      !ours(o) ||
      !o.alive ||
      Math.hypot(x, z) > Q.reach ||
      Math.abs(wrap(Math.atan2(-x, -z) - m.yaw)) > Q.arc
    )
      continue;
    // across the chest, from the side the claw comes from
    for (const s of l.s < 0 ? ['RA', 'RT', 'CT'] : ['LA', 'LT', 'CT'])
      hurt(o, s, (Q.dmg * m.fierce) / 3, null, false, m.kind);
    o.v *= 0.3;
    const h = o.hs[0].w;
    for (let i = 0; i < 16; i++)
      emit(sparks, h.x + R1() * 2, h.y + R1() * 2, h.z + R1() * 2, 18, 9, 0.18, 0.45, 0, 12);
    if (o === game.me) game.shake = Math.max(game.shake, 0.8);
  }
};
// its claws take hold of whoever is in front of them
const pinch = m => {
  const Q = m.boss.pinch;
  if (m.down || m.stamp != null) return;
  for (const c of m.claws) {
    if (m.hp[c.key] <= 0 || m.cd[c.key + 'x'] > game.time) continue;
    c.tip.getWorldPosition(tmp);
    const o = mechs.find(
      o =>
        ours(o) && o.alive && Math.hypot(o.p.x - tmp.x, o.p.z - tmp.z) < Q.reach && o.p.y < tmp.y + Q.reach,
    );
    if (!o) continue;
    m.cd[c.key + 'x'] = game.time + Q.every;
    c.shut = 1;
    for (let i = 0; i < 10; i++)
      emit(sparks, tmp.x + R1() * 2, tmp.y + R1() * 2, tmp.z + R1() * 2, 16, 9, 0.16, 0.4, 0, 12);
    for (const s of Q.at) hurt(o, s, Q.dmg * m.fierce, null, false, m.kind);
    o.v *= 0.2;
    snd.boom(m.p, 0.6);
    if (o !== game.me) continue;
    game.shake = Math.max(game.shake, 0.6);
    note('It has you in its claw. Get out');
  }
};
// rocks, thrown so that they all come down round one place
const sling = (m, T1, d) => {
  const Q = m.boss.sling;
  if (m.hp.SLING <= 0 || m.cd.sling > 0 || d > Q.far || d < Q.near) return;
  m.cd.sling = Q.every * (0.85 + dice() * 0.3);
  const to = lead(T1, d, d / Q.fly);
  // one with several barrels fires them one after the other
  if (Q.at) m.volley = { t: 0, n: 0, to };
  else lob(m, to, Q.n);
  if (T1 === game.me) note(m.boss.sling.say ?? 'Rocks coming down');
};
const volley = (m, dt) => {
  const q = m.volley,
    Q = m.boss.sling;
  if (!q) return;
  q.t += dt;
  if (m.hp.SLING <= 0 || m.down || q.t > Q.last) return void (m.volley = null);
  if (q.t >= Q.at[q.n]) lob(m, q.to, 1, q.n++);
};
// `barrel`: which one it leaves, if it has any
const lob = (m, to, n, barrel) => {
  const Q = m.boss.sling,
    from = V(0, 0, 0);
  if (barrel == null) m.at.SLING.getWorldPosition(from).y += 5;
  else {
    m.bones.mortar.n.localToWorld(from.set(...Q.muzzles[barrel]));
    boom(from, 0.5);
  }
  snd.boom(from, 0.5);
  for (let i = 0; i < n; i++) {
    const x = to.x + R1() * Q.stray,
      z = to.z + R1() * Q.stray,
      t = Q.fly * (0.92 + dice() * 0.2),
      o = mesh(rockG, barrel == null ? rock : vat, from.toArray());
    o.scale.setScalar(1.2 + dice() * 1.1);
    bombs.push({
      m,
      o,
      p: o.position.clone(),
      v: V((x - from.x) / t, (terrain(x, z) - from.y) / t + 15 * MAP.grav * t, (z - from.z) / t),
    });
  }
};
// what it can't knock down it goes round: along it, until the way to you is clear, and the other way if that leads
// nowhere. The way to walk
const skirt = (m, want, d, dt) => {
  const A = m.ai;
  if (!A.skirt) return want;
  const Q = A.skirt;
  if ((Q.t -= dt) <= 0) {
    Q.t = 0.5;
    const dir = V(-Math.sin(want), 0, -Math.cos(want)),
      open = [-14, 14].every(o =>
        [6, 26].every(
          h => !cast(V(m.p.x - dir.z * o, m.p.y + h, m.p.z + dir.x * o), dir, Math.min(d, 90)).hit?.s,
        ),
      );
    Q.open = open ? Q.open + 1 : 0;
    // stuck in a corner
    Q.still = Math.hypot(m.p.x - Q.x, m.p.z - Q.z) < 1.5 ? Q.still + 1 : 0;
    Object.assign(Q, { x: m.p.x, z: m.p.z });
    if (Q.still > 14) Object.assign(Q, { side: -Q.side, still: 0 });
    if (Q.open > 2) {
      A.skirt = null;
      return want;
    }
  }
  return want + Q.side * 1.75;
};
// somewhere open around you for it to come up, and the nearest of those to where it is
const berth = (m, T1, [least, most]) => {
  const l = [];
  for (let i = 0; i < 16; i++) {
    const a = dice() * 6.283,
      r = least + dice() * (most - least),
      x = T1.p.x + Math.sin(a) * r,
      z = T1.p.z + Math.cos(a) * r,
      h = terrain(x, z);
    if (h < -1 || walled(x, z) || Math.abs(h - terrain(T1.p.x, T1.p.z)) > 22) continue;
    if (near(x, z).some(s => !s.dead && Math.hypot(s.x - x, s.z - z) < Math.hypot(s.w, s.d) + 12)) continue;
    l.push([x, z, Math.hypot(x - m.p.x, z - m.p.z)]);
  }
  return l.sort((a, b) => a[2] - b[2])[0];
};
// under the ground: down, along as a moving mound, a warning, and up through the floor, under your feet or, for one
// that only wants to get away, somewhere near
const burrow = (m, dt) => {
  const Q = m.boss.burrow,
    T1 = m.ai.foe,
    dx = T1.p.x - m.p.x,
    dz = T1.p.z - m.p.z,
    d = Math.hypot(dx, dz),
    top = () => terrain(m.p.x, m.p.z),
    claws = m.legs.filter(l => l.kn && (l.front ?? true) && m.hp[l.key] > 0).length;
  if (m.down) {
    m.dig = null;
    m.dive = 0;
    return false;
  }
  if (!m.dig) {
    m.dive = 0;
    if (Q.up) m.cd.up ??= Q.up[0];
    // nobody gets away from it by keeping their distance
    if (Q.shy && d > Q.shy) m.cd.up -= dt * 2;
    if (m.feat || !digs(m)) return false;
    m.dig = 'in';
    m.t0 = 0;
    if (Q.at) {
      m.dug = (m.dug || 0) + 1;
      m.until = Q.down[0] + dice() * (Q.down[1] - Q.down[0]) - Q.warn;
      m.goal = null;
    }
    m.vent = [m.p.x, m.p.z];
    snd.boom(m.p, 1);
    if (T1 === game.me || d < 200)
      note(Q.at ? 'It’s digging in. Watch the mound' : 'It’s going under. Keep moving');
    if (Q.at)
      say('ctl', "It's gone to ground! It'll come up close by. Get yer breath back, lad.", 3, 'away', 20);
    else if (!m.said)
      say('ctl', "It's gone under! Keep moving, lad. It comes up where you are!", 3, 'under', 60);
    m.said = true;
  }
  m.t0 += dt;
  m.v = 0;
  m.turning = 0;
  const dust = (n, r, up) => {
    for (let i = 0; i < n; i++) {
      const a = dice() * 6.283;
      emit(smoke, m.p.x + Math.cos(a) * r, top() + 1, m.p.z + Math.sin(a) * r, 5, up, 2.6, 1.4, 2.4);
    }
  };
  if (m.dig === 'in') {
    m.dive = Math.min(1, m.t0 / (Q.in ?? 1.4));
    if (dice() < dt * 40) dust(2, 9, 7);
    if (m.dive >= 1) {
      m.dig = 'along';
      m.t0 = 0;
    }
  } else if (m.dig === 'along') {
    // towards where you will be, as fast as it can dig. Rock doesn't stop it, but it needs room to come up
    if (Q.at) {
      const far = m.goal && Math.hypot(m.goal[0] - T1.p.x, m.goal[1] - T1.p.z);
      if (!far || far < Q.off[0] - 4 || far > Q.off[1] + 10) m.goal = berth(m, T1, Q.off) ?? m.goal;
    }
    const room = !walled(m.p.x, m.p.z) && top() > -1,
      late = Q.at ? m.t0 > m.until : m.t0 > Q.down;
    if (room) m.vent = [m.p.x, m.p.z];
    // under a lake or a wall for too long, it goes back to where it last could
    const back = !room && late && m.vent,
      to = back || m.goal,
      X = to ? to[0] - m.p.x : dx,
      Z = to ? to[1] - m.p.z : dz,
      far = Math.hypot(X, Z),
      go = Math.min(far, m.K.spd * Q.fast * dt * (0.5 + 0.25 * claws));
    if (far > (back ? 0 : 1)) {
      m.yaw = m.ty = Math.atan2(-X, -Z);
      m.p.x += (X / far) * go;
      m.p.z += (Z / far) * go;
    }
    if (dice() < dt * 24) dust(1, 6, 5);
    game.shake = Math.max(game.shake, 0.22 * clamp(1.2 - d / 150, 0, 1));
    // the one that gets away takes its time, and doesn't come up on top of you unless it has to
    const ready = Q.at ? late && (d > Q.off[0] - 8 || m.t0 > Q.most - Q.warn) : late || d < 7;
    if ((room || (back && far < 1)) && ready) {
      m.dig = 'warn';
      m.t0 = 0;
      snd.boom(m.p, 0.6);
      if (Math.hypot(m.p.x - game.pos.x, m.p.z - game.pos.z) < Q.far * 1.6)
        note(d < Q.far ? 'It’s under you. Get away' : 'It’s coming up close by');
    }
  } else if (m.dig === 'warn') {
    if (Q.at) m.yaw = m.ty = Math.atan2(-dx, -dz);
    if (dice() < dt * 60) dust(2, 4 + 14 * dice(), 10);
    game.shake = Math.max(game.shake, 0.5 * clamp(1.2 - d / 120, 0, 1));
    if (m.t0 > Q.warn) {
      m.dig = 'out';
      m.t0 = 0;
      const at = V(m.p.x, top() + 2, m.p.z);
      boom(at, 3);
      fling(at, 40, 26, 1, [C(TINT.ground), C(TINT.rock)], 0);
      snd.boom(m.p, 2);
      quake(m.p.x, m.p.z, 'up');
      dust(30, 14, 16);
      for (const o of mechs) {
        const far = Math.hypot(o.p.x - m.p.x, o.p.z - m.p.z);
        if (!ours(o) || !o.alive || far > Q.far || o.p.y > top() + 14) continue;
        for (const s of ['LL', 'RL', 'CT'])
          hurt(o, s, Q.dmg * m.fierce * (1 - (far / Q.far) * 0.6), null, false, m.kind);
        o.v *= 0.2;
      }
      game.shake = Math.max(game.shake, clamp(1.4 - d / 110, 0, 1));
    }
  } else {
    m.dive = Math.max(0, 1 - m.t0 / 0.5);
    if (m.t0 > 0.9) {
      m.dig = null;
      if (Q.up) m.cd.up = Q.up[0] + dice() * (Q.up[1] - Q.up[0]);
    }
  }
  m.p.y = top() - m.dive * Q.deep;
  return true;
};
// it opens its mouth, waits, and comes
const rush = (m, d, rel, T1, dt) => {
  const Q = m.boss.lunge;
  if (m.lunge == null) {
    if (
      m.cd.lunge > 0 ||
      m.stamp != null ||
      d < Q.near ||
      d > Q.far ||
      Math.abs(rel) > 0.3 ||
      m.hp.WHEEL <= 0
    )
      return;
    m.lunge = 0;
    snd.horn(m);
    if (T1 === game.me) note('It’s going to rush you. Get out of the way');
  }
  m.lunge += dt;
  if (m.lunge < Q.warn) return;
  m.bonus = Q.v / m.K.spd;
  m.v = Q.v;
  if (dice() < dt * 40) emit(smoke, m.p.x + R1() * 8, m.p.y + 2, m.p.z + R1() * 8, 8, 4, 2.6, 1.4, 2.2);
  if (m.lunge < Q.warn + Q.last && d > 16) return;
  m.lunge = null;
  // it snaps at whoever it has reached, and slides to a stop if there is nobody
  if (m.bones) act(m, d < Q.near ? 'Lunge' : 'Brake');
  m.v = m.K.spd * 0.5;
  m.cd.lunge = Q.every * (0.8 + dice() * 0.5);
};
const walk = (m, dt) => {
  if (m.boss.burrow && burrow(m, dt)) return;
  const K = m.boss,
    A = m.ai,
    T1 = A.foe,
    dx = T1.p.x - m.p.x,
    dz = T1.p.z - m.p.z,
    d = Math.hypot(dx, dz),
    want = Math.atan2(-dx, -dz),
    armed = Object.keys(K.guns).some(s => m.hp[s] > 0),
    legs = m.legs.filter(l => m.hp[l.key] > 0).length,
    rel = wrap(skirt(m, want, d, dt) - m.yaw);
  // each leg it loses slows it down. With no guns left it comes for you
  m.bonus = (legs / m.legs.length) * (armed || K.swim ? 1 : 1.5);
  if (K.swim && overSea(m.p) < -3) m.bonus *= K.swim.k;
  if (K.lunge && !m.down) rush(m, d, rel, T1, dt);
  if (K.dash && !m.down && m.lunge == null) {
    dash(m, d, rel, dt);
    if (m.dash > 0) m.bonus *= K.dash.k;
  }
  if (K.weld && !m.down) weld(m, dt);
  if (K.mortar) mortars(m, dt);
  volley(m, dt);
  if (K.maul && !m.down) maul(m, d, wrap(want - m.yaw), T1, dt);
  if (!m.down) {
    const keep = armed && A.see && !(m.dash > 0) ? K.range : 0,
      go =
        m.lunge != null
          ? +(m.lunge > K.lunge.warn)
          : m.stamp != null || m.feat || m.weld || d < keep || d < (K.close ?? 20)
            ? 0
            : 1;
    const from = [m.p.x, m.p.z];
    const r = move(
      m,
      Math.abs(rel) < 0.9 ? go : go * 0.3,
      clamp(-rel * 2, -1, 1) * (legs / m.legs.length) * (m.feat ? 0.5 : m.weld ? 0 : 1),
      false,
      dt,
    );
    // held up for a second by something that stays up. What counts is how far it gets: a quick one pushes on
    A.held = r.hit && Math.hypot(m.p.x - from[0], m.p.z - from[1]) < 3 * dt && go ? (A.held || 0) + dt : 0;
    if (A.held > 1 && !A.skirt)
      A.skirt = { side: dice() < 0.5 ? 1 : -1, t: 0.5, open: 0, still: 0, x: m.p.x, z: m.p.z };
    if (r.hit)
      for (const s of [...near(m.p.x, m.p.z)])
        if (!s.dead && Math.hypot(s.x - m.p.x, s.z - m.p.z) < Math.hypot(s.w, s.d) + 14)
          hitSolid(s, K.ram * dt, { x: s.x - m.p.x, y: 0, z: s.z - m.p.z });
    if (
      K.stomp &&
      m.stamp == null &&
      m.lunge == null &&
      !m.weld &&
      !(m.hp[K.stomp.part] <= 0) &&
      d < K.stomp.near &&
      !(m.cd.stomp > 0)
    ) {
      m.stamp = 0;
      if (T1 === game.me) note(K.stomp.say ?? 'It’s going to stamp. Jump');
    }
    if (K.stomp) stamp(m, dt);
  }
  const G = K.guns,
    bears = Math.abs(wrap(want - m.ty)),
    set = G.GUN && m.charge != null && m.charge > G.GUN.charge - G.GUN.set;
  if (!set) {
    m.ty += clamp(wrap(want - m.ty), -K.torso * dt, K.torso * dt);
    const o = (m.hs.find(h => h.sec === 'GUN') ?? m.hs[0]).w;
    m.pitch = lerp(m.pitch, clamp(Math.atan2(T1.hs[0].w.y - o.y, d), -0.3, 0.5), 1 - Math.exp(-dt * 3));
  }
  if (K.wheel) grind(m, dt);
  if (K.pinch) pinch(m);
  if (!T1.alive || !game.me.alive || m.weld) return;
  if (G.GUN?.charge) railGun(m, T1, d, bears < 0.1, dt);
  // it lobs them over whatever is in between, as long as it remembers where you are
  if (K.sling && A.knew > 0) sling(m, T1, d);
  if (!A.see) return;
  if (G.GUN && !G.GUN.charge && !m.feat && bears < 0.2 && d < G.GUN.far)
    fireGun(m, 'GUN', lead(T1, d, WP[G.GUN.w].v), T1);
  if (G.RACK && d < G.RACK.far && d > 45 && fireGun(m, 'RACK', T1.hs[0].w, T1)) warned(T1);
  // the side guns only reach their own side, and stop for breath
  for (const [k, s] of [
    ['GL', 1],
    ['GR', -1],
  ]) {
    if (!(m.hp[k] > 0)) continue;
    const u = m.at[k].userData.turn,
      reach = rel * s > -0.3 && rel * s < 2.6;
    u.rotation.y += clamp(wrap((reach ? rel : 0) - u.rotation.y), -dt * 1.6, dt * 1.6);
    if (reach && d < G[k].far && game.time % 4.6 < 2.4 && Math.abs(wrap(rel - u.rotation.y)) < 0.15)
      fireGun(m, k, lead(T1, d, 430), T1);
  }
};

/* ---------- the gunship ---------- */
const bombs = [];
const rockG = new T.IcosahedronGeometry(1.3, 0);
const bombG = new T.CylinderGeometry(0.5, 0.7, 2.6, 8).rotateX(Math.PI / 2);
const bombStep = dt => {
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i],
      { p } = b,
      B = b.m.boss.bomb;
    b.v.y -= 30 * MAP.grav * dt;
    p.addScaledVector(b.v, dt);
    b.o.position.copy(p);
    b.o.lookAt(tmp.copy(p).add(b.v));
    const g = Math.max(0, terrain(p.x, p.z)),
      roof = near(p.x, p.z).find(
        s =>
          !s.dead &&
          s.y1 > p.y &&
          Math.abs((p.x - s.x) * s.c - (p.z - s.z) * s.s) < s.w &&
          Math.abs((p.x - s.x) * s.s + (p.z - s.z) * s.c) < s.d,
      );
    if (p.y > g + 0.5 && !roof) continue;
    boom(p, 1.7);
    snd.boom(p, 0.8);
    if (roof) hitSolid(roof, B.dmg * 2, b.v);
    for (const o of mechs) {
      const d = o.p.distanceTo(p);
      if (ours(o) && o.alive && d < B.far)
        hurt(
          o,
          ['LL', 'RL', 'CT', 'LT', 'RT'][(dice() * 5) | 0],
          B.dmg * b.m.fierce * (1 - (d / B.far) * 0.6),
          null,
          false,
          b.m.kind,
        );
      // spores in the vents
      if (B.heat && ours(o) && o.alive && d < B.far) o.heat = Math.min(120, o.heat + B.heat);
    }
    scene.remove(b.o);
    bombs.splice(i, 1);
  }
};
// down it goes, sliding along the ground at the end
const fall = (m, dt) => {
  m.vy -= 17 * MAP.grav * dt;
  m.v *= Math.exp(-dt * 0.35);
  m.yaw += dt * 0.9;
  m.p.x -= Math.sin(m.yaw) * m.v * dt;
  m.p.z -= Math.cos(m.yaw) * m.v * dt;
  m.p.y += m.vy * dt;
  emit(soot, m.p.x, m.p.y + 2, m.p.z, 3, 3, 1.6, 2, 2);
  const g = Math.max(terrain(m.p.x, m.p.z), -1) + 4;
  if (m.p.y > g) return;
  m.p.y = g;
  m.vy = 0;
  boom(tmp.set(m.p.x, g - 3, m.p.z).clone(), 3.2);
  collapse(m);
};
const flyFox = (m, dt) => {
  const K = m.boss,
    A = m.ai,
    T1 = A.foe,
    G = K.guns,
    dx = T1.p.x - m.p.x,
    dz = T1.p.z - m.p.z,
    d = Math.hypot(dx, dz),
    want = Math.atan2(-dx, -dz),
    engines = m.wings.filter(w => m.hp[w.key] > 0).length,
    pods = (m.hp.PL > 0) + (m.hp.PR > 0),
    gun = m.hp.GUN > 0;
  if (m.fell && !m.down) return fall(m, dt);
  const dead = m.down;
  if (!dead) {
    // round and round, then straight at you. Out of missiles, it hardly waits
    A.run = (A.run ?? K.circle) - dt;
    if (!A.dive && A.run < 0 && A.see) {
      A.dive = 9;
      A.over = false;
      snd.jet(m);
    }
    if (A.dive) {
      A.dive -= dt;
      // it lines up until it is close, then flies on over you
      if (!A.over) {
        A.gx = T1.p.x + (dx / (d || 1)) * 150;
        A.gz = T1.p.z + (dz / (d || 1)) * 150;
        A.over = d < 45;
      }
      if (A.dive <= 0 || Math.hypot(A.gx - m.p.x, A.gz - m.p.z) < 40) {
        A.dive = 0;
        A.run = K.circle * (pods ? 1 : 0.35) * (0.8 + dice() * 0.5);
        A.side = dice() < 0.5 ? 1 : -1;
      }
    } else {
      const a = Math.atan2(-dx, -dz) + (A.side || 1) * 0.6;
      A.gx = T1.p.x + Math.sin(a) * K.range;
      A.gz = T1.p.z + Math.cos(a) * K.range;
    }
    const lame = engines < 2,
      er = wrap(Math.atan2(-(A.gx - m.p.x), -(A.gz - m.p.z)) - m.yaw),
      turn = clamp(er * 1.6, -1, 1);
    m.yaw += turn * K.turn * (lame ? 0.7 : 1) * dt;
    m.bank = lerp(m.bank || 0, turn, 1 - Math.exp(-dt * 2.5));
    m.v = lerp(m.v, K.spd * (lame ? K.limp : 1) * (A.dive ? 1.1 : 0.85), 1 - Math.exp(-dt * K.acc));
    m.p.x -= Math.sin(m.yaw) * m.v * dt;
    m.p.z -= Math.cos(m.yaw) * m.v * dt;
    // over the hills and the roofs in front of it
    let top = Math.max(0, terrain(m.p.x, m.p.z));
    for (const u of [0, 45, 90]) {
      const x = m.p.x - Math.sin(m.yaw) * u,
        z = m.p.z - Math.cos(m.yaw) * u;
      top = Math.max(top, terrain(x, z));
      for (const s of near(x, z))
        if (!s.dead && Math.hypot(s.x - x, s.z - z) < Math.hypot(s.w, s.d) + 22)
          top = Math.max(top, s.y1 - 12);
    }
    const high = top + (lame ? K.lame : A.dive ? K.low : K.high);
    m.p.y += clamp((high - m.p.y) * 1.2, -15, 26) * dt;
    if (lame) {
      // smoke from the stump
      const s = m.wings.find(q => m.hp[q.key] <= 0)?.s || 0;
      if (dice() < dt * 30)
        emit(
          soot,
          m.p.x + Math.cos(m.yaw) * s * 4,
          m.p.y + 1,
          m.p.z - Math.sin(m.yaw) * s * 4,
          2,
          2,
          1.2,
          2.2,
          1.6,
        );
    }
  }
  const turn = dead ? 1.9 : 0.7,
    face = clamp(wrap(want - m.yaw), -turn, turn);
  m.ty += clamp(wrap(m.yaw + face - m.ty), -K.torso * dt, K.torso * dt);
  m.pitch = clamp(Math.atan2(T1.hs[0].w.y - m.p.y + 4, d), -1.1, 0.4);
  if (!T1.alive || !game.me.alive || !A.see) return;
  const bears = Math.abs(wrap(want - m.ty)) < 0.3;
  if (gun && bears && d < G.GUN.far && (A.dive || dead || !pods) && game.time % 2.2 < 1.5)
    fireGun(m, 'GUN', lead(T1, d, 430), T1);
  if (Math.abs(wrap(want - m.ty)) < 1.4 && !A.dive && d < G.PL.far)
    for (const k of ['PL', 'PR'])
      if (m.cd[k === 'PL' ? 'PR' : 'PL'] < G.PL.every - 2.5 || pods < 2)
        if (fireGun(m, k, T1.hs[0].w, T1)) {
          warned(T1);
          break;
        }
  // with a weapon gone it drops bombs instead
  if (!dead && (!gun || !pods) && d < 30 && !(m.cd.bomb > 0) && Math.abs(wrap(want - m.yaw)) < 1.6) {
    m.cd.bomb = K.bomb.every;
    const o = mesh(bombG, hot, [m.p.x, m.p.y - 4, m.p.z]);
    bombs.push({
      m,
      o,
      p: o.position.clone(),
      v: V(-Math.sin(m.yaw) * m.v * 0.5, -4, -Math.cos(m.yaw) * m.v * 0.5),
    });
  }
};
const THINK = { croc: walk, crab: walk, diprotodon: walk, mole: walk, fox: flyFox };
const thinkGiant = (m, dt) => {
  const A = m.ai;
  m.heat = 0;
  if ((A.t -= dt) < 0 || !A.foe?.alive) {
    A.t = 0.4;
    // whoever is nearest and in sight. It remembers where you all are, so it always comes
    const list = mechs
      .filter(o => ours(o) && o.alive)
      .sort(
        (a, b) =>
          a.p.distanceTo(m.p) * (a === A.foe ? 0.8 : 1) - b.p.distanceTo(m.p) * (b === A.foe ? 0.8 : 1),
      );
    const saw = list.find(o => clearTo(m, o, theirSight() * 1.3 * faint(o)));
    A.see = !!saw;
    A.foe = saw || list[0] || game.me;
    A.mem = saw ? PILOT.track : 0;
    // what goes over cover still comes down for a while on whoever hides
    A.knew = saw ? KNOWS : Math.max(0, (A.knew || 0) - 0.4);
  }
  THINK[m.kind](m, dt);
};

/* ---------- the mission ---------- */
// what is written over it as it comes, and what Harbour Control says
const COMES = {
  crab: 'Coconut Crab on its way. A fortress on six legs. Take the guns off it, then the legs.',
  fox: 'Flying Fox overhead. A gunship. Shoot its engines out and bring it doon.',
  croc: "The Landlord's in the river, lad, and the rent is due. Get him on dry land.",
  mole: "Something's coming through the wall, lad. The Blind Mole. Watch the floor.",
  diprotodon: 'The Diprotodon is loose, lad. When it stands up, shoot it in the belly. And mind the claws.',
};
const startBoss = kind => {
  const m = GIANT[kind](),
    k = strength(),
    // the side whose ground is nearest in height to yours, so it doesn't start on top of a cliff
    { den } = mission(),
    { x, z, from } = den
      ? { x: den[0], z: den[1], from: 'middle of the pumps' }
      : Array.from({ length: 8 }, () => approach(0.8))
          .map(q => [
            Math.abs(terrain(q.x, q.z) - Math.max(0, game.pos.y)) +
              (terrain(q.x, q.z) < -2 ? 40 : 0) +
              dice() * 12,
            q,
          ])
          .sort((a, b) => a[0] - b[0])[0][1];
  m.pose = poseGiant;
  // tougher for a squad, and for a heavy mech
  const hard = (1 + (k - 1) * m.boss.each) * (game.me.K.t / 55) ** m.boss.mass;
  for (const s in m.hp) m.hp[s] = m.max[s] *= hard * (game.plan?.armour ?? 1);
  m.fierce = (1 + (k - 1) * m.boss.fierce) * (game.me.K.t / 55) ** HEFT;
  mechs.push(m);
  place(m, x, z);
  if (kind === 'fox') m.p.y = Math.max(0, terrain(m.p.x, m.p.z)) + m.boss.high;
  m.yaw = m.ty = Math.atan2(m.p.x - game.pos.x, m.p.z - game.pos.z);
  m.ai = { t: 0, see: false, mem: 0, side: 1, foe: game.me };
  m.pose(m, 0);
  S.boss = { m };
  escort(m);
  guess(m);
  title(m.K.name, `From the ${from}. Take it apart`);
  snd.horn();
  moment('start');
  say('ctl', COMES[kind], 2, 'boss', 1, 14);
};
// who comes with it. A story can send its own, one lot after the other: the first beside it, and the next when nobody is
// left of the last
const escort = m => {
  const l = mission().beside;
  if (l && S.boss.sent >= l.length) return;
  const q = l?.[S.boss.sent ?? 0],
    // your squad has the giant to deal with as well
    { f, armour } = muster(q ? (q.f ?? q) : m.boss.with.map(ri), 1 + (might() - 1) * PACK.more);
  S.boss.sent = (S.boss.sent ?? 0) + 1;
  for (const k of f) {
    const a = dice() * 6.283;
    send(k, m.p.x + Math.cos(a) * 45, m.p.z + Math.sin(a) * 45, armour);
  }
};
const bossStep = (dt, kind) => {
  if (!S.boss) startBoss(kind);
  const { m } = S.boss;
  bombStep(dt);
  if (m.alive && mission().beside && !m.dig && !foes().some(o => o !== m && !o.rival)) {
    if ((S.boss.rest = (S.boss.rest ?? ESCORT) - dt) <= 0) {
      S.boss.rest = ESCORT;
      escort(m);
    }
  }
  if (m.alive || S.won) return;
  S.won = true;
  S.fin = 5.5;
  title(m.K.name, 'Destroyed');
};
const clearBoss = () => {
  for (const b of bombs) scene.remove(b.o);
  bombs.length = 0;
  const m = S.boss?.m;
  S.boss = null;
  if (!m) return;
  if (!m.gone) free(m);
  for (const s in m.at) if (m.at[s].parent === scene) scene.remove(m.at[s]);
};

/* ---------- on the panel ---------- */
let shown = null;
const chips = m => {
  const P = m.boss.parts;
  $('bossp').innerHTML =
    Object.keys(P)
      .filter(s => s !== 'CT' && !P[s].leg)
      .map(s => `<span data-s="${s}">${P[s].n}</span>`)
      .join('') + (m.legs.length ? '<span data-s="legs"></span>' : '');
};
const bossHud = () => {
  const m = S.boss?.m;
  $('boss').hidden = !m;
  if (!m) return void (shown = null);
  if (shown !== m) chips((shown = m));
  const k = bare(m);
  $('bossn').textContent = `${m.K.name}: ${
    !m.alive ? 'destroyed' : k >= 1 ? 'hull bare' : lost(m) ? 'hull cracking' : 'hull armoured'
  }`;
  $('boss').querySelector('i').style.transform = `scaleX(${m.hp.CT / m.max.CT})`;
  $('boss').classList.toggle('bare', k >= 1);
  paintDoll(dolls.boss, m);
  for (const e of $('bossp').children) {
    const s = e.dataset.s;
    if (s === 'legs') {
      const n = m.legs.filter(l => m.hp[l.key] > 0).length;
      e.textContent = `${n} ${m.boss.limbs ?? 'leg'}${n === 1 ? '' : 's'}`;
      e.className = n ? (n < m.legs.length ? 'low' : '') : 'gone';
    } else e.className = m.hp[s] <= 0 ? 'gone' : m.hp[s] < m.max[s] * 0.4 ? 'low' : '';
  }
};
const bossAims = () => {
  const m = S.boss?.m;
  if (!m) return [];
  const all = Object.keys(m.boss.parts).filter(s => s !== 'CT').length,
    n = lost(m),
    { open } = m.boss;
  return [
    [`Destroy the ${m.K.name}`, m.alive ? 'now' : 'done'],
    [
      `Break ${open} of its ${all} parts to bare the hull: ${Math.min(n, open)} of ${open}`,
      bare(m) >= 1 ? 'done' : 'now',
      'also',
    ],
  ];
};
const bossWords = n => [
  S.boss.m.K.name,
  `${Math.round(S.boss.m.p.distanceTo(game.pos))} m away${n > 1 ? `, with ${n - 1} ${n === 2 ? 'other' : 'others'}` : ''}`,
];

export {
  bossAims,
  bare,
  bossHud,
  bossStep,
  bossWords,
  clearBoss,
  dieGiant,
  hitGiant,
  isGiant,
  lost,
  thinkGiant,
};
