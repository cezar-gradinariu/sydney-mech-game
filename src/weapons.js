// Firing, heat, shells, beams and missiles.
import { R1, V, clamp, lerp, sm, dice } from './core.js';
import { S, game, mechs, note, ours, steepest } from './state.js';
import {
  CREW,
  BLAST,
  BURST,
  HEAT,
  HOMING,
  JAM,
  OPAL,
  PILOT,
  ROCKET,
  STORM,
  TRAIL,
  WATER,
  WP,
  MOD,
  YOU,
} from './balance.js';
import { dig } from './craters.js';
import { gust } from './storm.js';
import { setOff } from './mines.js';
import { MAP } from './maps.js';
import { scene } from './ink.js';
import { cast, terrain } from './collision.js';
import {
  O,
  beamI,
  blots,
  boom,
  chip,
  emit,
  fire,
  flareI,
  mslI,
  shotI,
  smoke,
  splash,
  trail,
} from './effects.js';
import { hitSolid } from './demolition.js';
import { bounce } from './opal.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { flares } from './counter.js';
import { heard } from './enemies.js';
import { reveal } from './ewar.js';
import { launches, release } from './menders.js';
import { startle } from './life.js';
import { blastLamps, snuff } from './streets.js';
import { blastTrees, hitTree, inWay } from './trees.js';
import { burst, fuse, land, scorch } from './airburst.js';
import { lick } from './flamer.js';
import { kicked, launch, mouth, salvo, tube } from './heavies.js';
import { spent } from './litho.js';
import { fired, route } from './spine.js';
import { braced } from './claw.js';
import { swing } from './melee.js';
import { bits, hurt, inHead, struck, waterBlast } from './damage.js';
import { shake, trait } from './traits.js';
import { weather } from './weather.js';

const aim_y = d => Math.atan2(-d.x, -d.z);
const shots = [],
  beamsL = [],
  msl = [];
const tA = V(0, 0, 0),
  tB = V(0, 0, 0),
  tC2 = V(0, 0, 0);
// which mount a weapon is in, when the caller doesn't say
const mount = (m, w) => ['RA', 'LA', 'LT', 'RT'].find(k => m.sl[k] === w);
const can = (m, w, sl = mount(m, w)) =>
  m.alive &&
  !(m.off > 0) &&
  !(m.cd[sl || w] > 0) &&
  !(m.jam?.[sl] > 0) &&
  m.hp[sl || 'CT'] > 0 &&
  !(WP[w]?.uses && launches(m, sl) <= 0);
const muzzle = (m, w, o, sl) => {
  const a = m.pods[sl] || m.arms[sl] || Object.values(m.arms)[0];
  a.mz.getWorldPosition(o);
  return o;
};
// a Missile storm fires straight up, if nothing is in the way there
const skyward = (o, d) => {
  const up = V(0, 1, 0);
  // never under a roof with holes in it either: they would not find the way back in
  if (MAP.under || cast(o, up, STORM.clear).t < STORM.clear) return null;
  return () =>
    V(R1() * STORM.stray, 1, R1() * STORM.stray)
      .addScaledVector(d, STORM.lean)
      .normalize();
};
const heatUp = (m, h) => {
  m.heat += h;
  if (m.heat >= HEAT.max) {
    m.off = HEAT.off;
    m.heat = HEAT.after;
    if (m === game.me) {
      note(`Overheated. Shut down for ${HEAT.off} seconds`);
      say('cpu', 'Overheat. Shutting down.', 3, 'shut', 4);
      snd.alarm();
    }
  }
};
// what one of the company's pilots gets out of a skill, as a share. Everybody else has none
// `also`: one of the other things it does
const drill = (m, s, also) => {
  const K = CREW.skills[s];
  return Math.min(1, (m.skills?.[s] ?? 0) * (also ? K.also[also] : K.k));
};
const near = (o, m) => Math.hypot(o.p.x - m.p.x, o.p.z - m.p.z) < YOU.near;
// pushed too hard, a gun with moving parts sticks for a while. `held`: seconds this shot took to load
const jam = (m, sl, D, held) => {
  if (D.ty === 'laser' || D.ty === 'claw' || D.uses || m.boss || m.K.fixed || !(m.hp[sl] > 0)) return;
  // somebody with an ear for it hears it coming: only heat does it then, and a lot of it
  const from = m.clear ?? JAM.heat,
    hot = clamp((m.heat - from) / (HEAT.max - from), 0, 1),
    hurt = m.clear ? 0 : clamp(1 - m.hp[sl] / m.max[sl] / JAM.hp, 0, 1),
    // dust gets into everything
    grit = m.clear ? 0 : weather.grit,
    risk =
      (hot * JAM.rate[0] + hurt * JAM.rate[1] + grit) *
      held *
      (D.jam ?? 1) *
      (1 - drill(m, 'guns', 'jam')) *
      trait(m, 'jam');
  if (!(dice() < risk)) return;
  (m.jam ??= {})[sl] = JAM.clear + (m.craft?.clear ?? 0);
  if (m !== game.me) return;
  note(
    `${D.n} jammed: ${grit > Math.max(hot * JAM.rate[0], hurt * JAM.rate[1]) ? 'dust in it' : hot > hurt ? 'too hot' : 'damaged'}`,
  );
  snd.jam();
};
// how hard a missile turns after whoever it follows: the hotter, the easier to follow
const scent = s =>
  s.lure?.l > 0 || s.tgt?.heat == null ? 1 : lerp(...HOMING.warm, clamp(s.tgt.heat / HEAT.max, 0, 1));
// how long this mech takes to load it
const loads = (m, w, sl) =>
  WP[w].cd *
  (m.mod?.[sl]?.loader ? MOD.loader.cd : 1) *
  (m === game.me ? 1 : PILOT.reload[w]) *
  (1 - drill(m, 'guns')) *
  (m.craft?.load ?? 1) *
  trait(m, 'load', { w });
// a beam, and everything it does on its way
const beam = (m, D, o, d, k, w) => {
  let h = cast(o, d, 900),
    left = 1,
    from = o;
  const tr = inWay(o, d, h.t);
  if (tr) Object.assign(h, { t: tr.t, hit: { tree: tr.tree } });
  let q = struck(o, d, h, m);
  // off a column of opal and on, a little weaker each time
  for (let i = 0; i < OPAL.bounce.most && !q; i++) {
    const at = from.clone().addScaledVector(d, h.t),
      on = bounce(h.hit?.s, at, d);
    if (!on) break;
    beamsL.push({ a: from, b: at, l: 0.26, m, w: (D.bw || 1) * left });
    hitSolid(h.hit.s, D.dmg * k * left * (1 - OPAL.bounce.k), d, m);
    chip(at);
    left *= OPAL.bounce.k;
    d.copy(on);
    from = at.addScaledVector(d, 0.6);
    h = cast(from, d, 500);
    q = struck(from, d, h, m);
  }
  const t = q ? q.t : h.t,
    e = from.clone().addScaledVector(d, t);
  k *= left;
  snuff(from, d, t);
  beamsL.push({ a: from, b: e, l: 0.26, m, w: (D.bw || 1) * left });
  if (q) {
    hurt(q.m, q.h.sec, D.dmg * k * (q.wet ? WATER.laser : 1) * inHead(q, m), m, q.h.head, w);
    q.wet ? splash(e.x, e.z, 1.6) : chip(e);
    if (m === game.me) S.hit = 0.25;
  } else if (h.hit) {
    h.hit.water ? splash(e.x, e.z, 1.6) : chip(e);
    if (h.hit.land) dig(e.x, e.z, 0, 1.5);
    hitSolid(h.hit.s, D.dmg * k, d, m);
    if (h.hit.tree) hitTree(h.hit.tree, D.dmg * k, d, 'laser');
  }
  game.physics?.shot(from, d, t, 16);
};
// where the lens is that fires the n-th beam of a pulse laser
const lens = (m, w, sl, n) => {
  const { apart = 0 } = WP[w],
    { mz } = m.pods[sl] || m.arms[sl];
  return mz.localToWorld(V(0, apart * (n % 2 ? -0.5 : 0.5), 0));
};
// a direction as its torso sees it, so that a gun that is still firing turns with it
const ownWay = (m, d) => m.torso.worldToLocal(m.torso.getWorldPosition(V(0, 0, 0)).add(d)).normalize();
// the beams of a pulse laser after the first. Yours go where you aim by then, everybody else's where the gun has turned to
const pulseStep = (m, dt) => {
  if (!m.pulses?.length) return;
  for (const s of m.pulses) {
    const D = WP[s.w];
    if ((s.t -= dt) > 0) continue;
    if (!m.alive || m.off > 0 || !(m.hp[s.sl] > 0) || m.sl[s.sl] !== s.w) {
      s.left = 0;
      continue;
    }
    const n = D.cnt - s.left,
      o = lens(m, s.w, s.sl, n),
      d =
        m === game.me
          ? s.aim
              .clone()
              .sub(o)
              .normalize()
              .add(V(R1() * s.spread, R1() * s.spread * 0.6, R1() * s.spread))
              .normalize()
          : s.d.clone().transformDirection(m.torso.matrixWorld);
    kicked(m, s.sl, n);
    snd.pulse(m, D.min);
    beam(m, D, o, d, s.k, s.w);
    s.left--;
    s.t += D.pulse;
  }
  m.pulses = m.pulses.filter(s => s.left > 0);
};
const fireW = (m, w, aim, tgt, k = 1, spread = 0, sl = mount(m, w)) => {
  if (!can(m, w, sl)) return false;
  const D = WP[w],
    // rare guns look and sound like the ones they are made from
    like = D.of ?? w,
    o = muzzle(m, w, V(0, 0, 0), sl);
  const held = loads(m, w, sl);
  // charging it was part of loading it
  // a quick gun makes up for the part of a frame it had to wait, or it would be slower on a slow computer
  // (but the time its doors took to open is not such a wait, or two rockets would leave at once)
  const opening = D.gap && !(m.works?.[sl]?.t < 2 * D.gap),
    late = (D.spin || D.ty === 'fire') && !opening ? clamp(m.cd[sl || w] ?? 0, -(D.gap ?? held), 0) : 0,
    // out of a dozen tubes, one after the other
    one = D.gap && launch(m, w, sl),
    share = one ? 1 / D.cnt : 1;
  if (one) o.copy(tube(m, w, sl, one.n));
  if (like === 'mg') mouth(m, sl, null, o);
  m.cd[sl || w] = (one ? one.wait : held) + late - (D.charge ? spent(m, w, sl) : 0);
  if (D.spin || D.ty === 'fire' || D.rail || ['burst', 'cannon', 'mg', 'flak'].includes(like)) kicked(m, sl);
  if (w === 'spine') fired(m);
  k *= (m.proto?.dmg ?? 1) * trait(m, 'dmg', { fire: 1, o: tgt ?? (m === game.me ? S.tgt : null), w });
  m.fired1 = true;
  if (m.craft?.lone && !mechs.some(o => o.ally && o.alive && near(o, m))) k *= m.craft.lone;
  // whoever you point at, by an order or with your sights
  if (m.ally && tgt && (tgt === S.order.tgt || tgt === S.tgt)) k *= 1 + drill(m, 'orders', 'help');
  jam(m, sl, D, held * share);
  if (ours(m)) heard(m);
  reveal(m);
  startle(m.p);
  heatUp(
    m,
    D.heat *
      share *
      (D.charge ? (m.K.litho?.heat ?? 1) : 1) *
      (m === game.me ? 1 : PILOT.heat) *
      (1 - drill(m, 'guns', 'heat')) *
      (m.proto?.heat ?? 1) *
      (m.craft?.heat ?? 1) *
      trait(m, 'heat', { w }),
  );
  if (D.ty === 'claw') {
    m.cd[sl] += swing(m, w, D.dmg * k);
    return true;
  }
  if (m.claw && sl === 'RA') braced(m, D);
  const flash = o.clone();
  if (w === 'spine') route(m, o, aim);
  const d = aim.clone().sub(o).normalize();
  d.x += R1() * spread;
  d.y += R1() * spread * 0.6;
  d.z += R1() * spread;
  d.normalize();
  if (D.rail) {
    shots.push({ p: o, d, v: D.v, l: 1520 / D.v, m, gun: w, dmg: D.dmg * k, rail: 1 });
    for (let i = 0; i < 26; i++) {
      const u = 3 + i * 7;
      emit(
        i % 3 ? smoke : fire,
        o.x + d.x * u,
        o.y + d.y * u,
        o.z + d.z * u,
        1.2,
        0.6,
        i % 3 ? 0.35 : 0.3,
        i % 3 ? 0.9 : 0.2,
        1.1,
      );
    }
    for (let i = 0; i < 6; i++)
      emit(fire, flash.x + d.x * 2, flash.y + d.y * 2, flash.z + d.z * 2, 6, 1, 0.8, 0.16, 5);
    snd.rail(m);
    if (m === game.me) {
      game.shake = Math.max(game.shake, D.charge ? 1.2 : 0.9);
      // one that is down on its legs isn't pushed back
      if (!m.spine) m.v -= D.charge ? 5 : 4;
      aim.p = Math.min(steepest(), aim.p + 0.018);
    }
  } else if (like === 'rotary') {
    shots.push({ p: o, d, v: D.v, l: D.fa[1] / D.v, m, gun: w, dmg: D.dmg * k, fa: D.fa, mg: 1, wide: 0.24 });
    emit(fire, o.x + d.x, o.y + d.y, o.z + d.z, 1, 0, 0.55, 0.06, 2.5);
    if (dice() < 0.25) emit(smoke, o.x, o.y, o.z, 2, 2, 0.5, 0.6, 1.4);
    snd.rotary(m);
    if (m === game.me) game.shake = Math.max(game.shake, 0.06);
  } else if (like === 'burst') {
    shots.push({ p: o, d, v: D.v, l: BURST.life, m, gun: w, dmg: D.dmg * k, n: D.cnt, burst: 1 });
    for (let i = 0; i < 5; i++) emit(fire, o.x + d.x * i, o.y + d.y * i, o.z + d.z * i, 4, 1, 1, 0.13, 4);
    for (let i = 0; i < 5; i++) emit(smoke, o.x + d.x * i, o.y + d.y * i, o.z + d.z * i, 5, 3, 0.9, 1, 2.4);
    snd.lob(m);
    if (m === game.me) {
      game.shake = Math.max(game.shake, 0.45);
      m.v -= 2;
      aim.p = Math.min(steepest(), aim.p + 0.012);
    }
  } else if (like === 'mg') {
    shots.push({ p: o, d, v: D.v, l: 0.5, m, gun: w, dmg: D.dmg * k, fa: D.fa, mg: 1 });
    emit(fire, o.x + d.x, o.y + d.y, o.z + d.z, 1, 0, 0.5, 0.07, 3);
    snd.mg(m);
    if (m === game.me) game.shake = Math.max(game.shake, 0.035);
  } else if (like === 'cannon') {
    shots.push({ p: o, d, v: D.v, l: 2.4, m, gun: w, dmg: D.dmg * k });
    emit(fire, o.x + d.x, o.y + d.y, o.z + d.z, 2, 0, 1.1, 0.12, 4);
    emit(smoke, o.x, o.y, o.z, 2, 2, 0.7, 0.7, 1.6);
    snd.gun(m);
    if (m === game.me) game.shake = Math.max(game.shake, 0.1);
  } else if (like === 'flak') {
    for (let i = 0; i < D.cnt; i++) {
      const a = dice() * 6.283,
        q = Math.sqrt(dice()) * D.cone,
        rx = Math.cos(aim_y(d)),
        rz = -Math.sin(aim_y(d)),
        e = d.clone();
      e.x += rx * Math.cos(a) * q;
      e.z += rz * Math.cos(a) * q;
      e.y += Math.sin(a) * q;
      shots.push({
        p: o.clone(),
        d: e.normalize(),
        v: D.v + dice() * 50,
        l: 0.6,
        m,
        gun: w,
        dmg: D.dmg * k,
        fl: D.fa,
      });
    }
    for (let i = 0; i < 9; i++) {
      const u = 2 + i * 1.1;
      emit(fire, o.x + d.x * u, o.y + d.y * u, o.z + d.z * u, 5, 1, 0.45 + i * 0.07, 0.13, 3);
      if (i < 6) emit(smoke, o.x + d.x * u, o.y + d.y * u, o.z + d.z * u, 6, 3, 0.9, 1.1, 2.6);
    }
    for (let i = 0; i < 8; i++)
      emit(blots, o.x + d.x * 3, o.y + d.y * 3, o.z + d.z * 3, 14, 5, 0.22, 0.6, 0, 26);
    snd.flak(m);
    if (m === game.me) {
      game.shake = Math.max(game.shake, 0.75);
      m.v -= 5;
      aim.p = Math.min(steepest(), aim.p + 0.022);
    }
  } else if (D.ty === 'laser') {
    if (D.pulse) {
      const { cnt, pulse } = D;
      (m.pulses ??= []).push({ w, sl, k, aim, spread, left: cnt - 1, t: pulse, d: ownWay(m, d) });
      o.copy(lens(m, w, sl, 0));
      kicked(m, sl, 0);
      snd.pulse(m, D.min);
    } else {
      kicked(m, sl);
      snd.zap(m);
    }
    beam(m, D, o, d, k, w);
  } else if (one) {
    msl.push({
      w: 0,
      p: o,
      d,
      l: ROCKET.life,
      m,
      gun: w,
      // yours swing round to where you aim by then
      aim: m === game.me ? aim : null,
      dmg: D.dmg * k,
      v: D.v,
      tr: 0,
    });
    emit(fire, o.x + d.x, o.y + d.y, o.z + d.z, 2, 0, 0.8, 0.1, 3);
    // and what comes out at the back
    for (let i = 5; i < 8; i++) emit(smoke, o.x - d.x * i, o.y - d.y * i, o.z - d.z * i, 4, 2, 0.8, 0.8, 2.2);
    snd.rocket(m);
    if (m === game.me) game.shake = Math.max(game.shake, 0.14);
  } else if (D.ty === 'fire') {
    lick(m, o, d, k, D, w);
    if (m.works[sl].fired % 3 === 1) snd.flame(m);
    if (m === game.me) game.shake = Math.max(game.shake, 0.03);
  } else if (D.ty === 'drones') release(m, sl, o, tgt);
  else {
    const n = m === game.me ? D.cnt : PILOT.missiles[w];
    salvo(m, sl, n);
    const storm = (D.of ?? w) === 'swarm',
      rises = storm ? skyward(o, d) : null;
    for (let i = 0; i < n; i++) {
      const p = mouth(m, sl, i, o.clone());
      msl.push({
        // the lid has to open first
        w: (storm ? STORM.open : 0) + i * HOMING.apart,
        tube: [sl, i],
        o: p.clone(),
        p,
        d:
          rises?.() ??
          d
            .clone()
            .add(V(R1() * 0.16, 0.28 + dice() * 0.22, R1() * 0.16))
            .normalize(),
        bend: rises ? STORM.bend : HOMING.bend,
        near: rises ? STORM.near : HOMING.near,
        l: HOMING.life,
        m,
        gun: w,
        tgt,
        at: tgt,
        aim: aim.clone(),
        dmg: D.dmg * k,
        j: V(R1() * 3, R1() * 3, R1() * 3),
        tr: 0,
      });
    }
    snd.whoosh(m);
  }
  return true;
};
// full damage up to the first distance, down to the last figure at the second
const fade = ([near, far, least], d) => lerp(1, least, sm(near, far, d));
const shotStep = dt => {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i],
      len = s.v * dt,
      h = cast(s.p, s.d, len);
    const rb = game.physics?.shot(s.p, s.d, h.t, s.fl ? 9 : 7);
    if (rb != null && rb < h.t) {
      h.t = rb;
      h.hit = { rubble: 1 };
    }
    const tr = inWay(s.p, s.d, h.t);
    if (tr) {
      if (s.rail) {
        // a rail shot goes straight through a trunk
        hitTree(tr.tree, s.dmg, s.d, 'rail');
      } else Object.assign(h, { t: tr.t, hit: { tree: tr.tree } });
    }
    const q = struck(s.p, s.d, h, s.m),
      t = q ? q.t : h.t;
    if (s.burst) {
      const near = fuse(s, t);
      s.p.addScaledVector(s.d, near ?? t);
      s.l -= dt;
      if (near == null && !q && !h.hit && s.l > 0) continue;
      if (near != null || q || !h.hit) burst(s, near == null ? q : null);
      else {
        if (h.hit.land) dig(s.p.x, s.p.z, BLAST.crater * 0.5);
        if (h.hit.tree) hitTree(h.hit.tree, s.dmg * s.n, s.d, 'shell');
        land(s, h.hit);
      }
      shots.splice(i, 1);
      continue;
    }
    snuff(s.p, s.d, t);
    s.p.addScaledVector(s.d, t);
    s.l -= dt;
    s.r = (s.r || 0) + t;
    const dm = s.fl || s.fa ? s.dmg * fade(s.fl || s.fa, s.r) : s.dmg,
      quiet = s.mg && dice() < 0.6;
    let rm = s.l < 0;
    if (q) {
      if (s.fl && s.r < 70 && !ours(q.m) && q.m.alive && !q.m.K.fixed && !q.m.boss) {
        const k = WP.flak.push * fade(s.fl, s.r) * (55 / q.m.K.t);
        q.m.p.x += s.d.x * k;
        q.m.p.z += s.d.z * k;
        q.m.v *= 0.86;
        for (const c in q.m.cd) q.m.cd[c] = Math.max(q.m.cd[c], 0.7);
      }
      hurt(q.m, q.h.sec, dm * (q.wet ? WATER.shell : 1) * inHead(q, s.m), s.m, q.h.head, s.gun);
      if (!quiet) q.wet ? splash(s.p.x, s.p.z, s.fl || s.mg ? 0.6 : 1.4) : chip(s.p);
      if (s.rail) {
        boom(s.p, 1.6);
        waterBlast(s.p, dm * WATER.rail, s.m, q.m, s.gun);
      }
      if (s.m === game.me) S.hit = 0.2;
      if ((!s.fl && !s.mg) || dice() < 0.2) snd.clang(q.m);
      rm = true;
    } else if (h.hit) {
      h.hit.water ? splash(s.p.x, s.p.z, s.fl || s.mg ? 0.6 : 1.2) : quiet || chip(s.p);
      if (h.hit.land) setOff(s.p, 2.6, s.m);
      if (h.hit.land && !s.fl && !s.mg && !s.rail) dig(s.p.x, s.p.z, BLAST.crater * 0.4);
      if (s.rail) {
        boom(s.p, 1.8);
        waterBlast(s.p, dm * WATER.rail, s.m, null, s.gun);
      }
      hitSolid(h.hit.s, dm, s.d, s.m);
      if (h.hit.tree) hitTree(h.hit.tree, dm, s.d, 'shell');
      if (s.rail) blastTrees(s.p, dm * 0.5, 'rail');
      rm = true;
    }
    if (rm) shots.splice(i, 1);
  }
  for (let i = msl.length - 1; i >= 0; i--) {
    const s = msl[i];
    if ((s.w -= dt) > 0) continue;
    // whoever fired it may have walked on since
    if (s.tube) {
      const [sl, n] = s.tube;
      // but not if it has dug itself in
      if (s.m.alive && s.m.hp[sl] > 0 && !s.m.dig)
        s.o.copy(s.p.copy(mouth(s.m, sl, n, muzzle(s.m, null, s.p, sl))));
      s.tube = null;
    }
    s.l -= dt;
    if (s.shot) {
      boom(s.p, 0.6);
      snd.pop(s.p);
      msl.splice(i, 1);
      continue;
    }
    // a rocket has nobody to follow
    const free = !!s.v,
      live = s.tgt?.alive;
    if (s.lure?.l > 0) s.aim.copy(s.lure.p);
    if (live) s.aim.copy(s.tgt.hs[0].w).add(s.j);
    const to = s.aim ? tA.copy(s.aim).sub(s.p) : tA.copy(s.d).multiplyScalar(1e3),
      ds = to.length();
    to.normalize();
    const steers = ds > ROCKET.near && to.dot(s.d) > ROCKET.cone;
    const tr = free
      ? steers
        ? 1 - Math.exp(-dt * ROCKET.turn)
        : 0
      : HOMING.life - s.l > (s.bend ?? HOMING.bend)
        ? 1 - Math.exp(-dt * (ds < 60 ? (s.near ?? HOMING.near) : HOMING.turn) * scent(s))
        : 0;
    s.d.lerp(to, tr).addScaledVector(gust(), dt).normalize();
    const len = (s.v ?? HOMING.v + Math.min(HOMING.gain, (HOMING.life - s.l) * 60)) * dt,
      h = cast(s.p, s.d, len),
      trunk = inWay(s.p, s.d, h.t, free ? 0 : 2);
    if (trunk) Object.assign(h, { t: trunk.t, hit: { tree: trunk.tree } });
    const q = struck(s.p, s.d, h, s.m);
    const gone = q ? q.t : h.t;
    // by distance, so a slow computer doesn't leave gaps
    for (s.tr -= gone; s.tr < 0; s.tr += TRAIL.gap) {
      const at = tB.copy(s.p).addScaledVector(s.d, clamp(gone + s.tr, 0, gone));
      emit(
        trail,
        at.x,
        at.y,
        at.z,
        1.2,
        0.8,
        TRAIL.size,
        TRAIL.life * (free ? ROCKET.smoke : 1),
        TRAIL.swell,
      );
    }
    s.p.addScaledVector(s.d, gone);
    if (q || h.hit || s.l < 0 || (!free && !live && ds < 4)) {
      if (q) {
        hurt(q.m, q.h.sec, s.dmg * (q.wet ? WATER.shell : 1) * inHead(q, s.m), s.m, q.h.head, s.gun);
        if (s.m === game.me) S.hit = 0.2;
      } else {
        // a near miss still shakes a bridge or a house
        const k = s.tgt?.span && s.p.distanceTo(s.aim) < 14 ? s.tgt.at : h.hit?.s;
        hitSolid(k, s.dmg * 1.3, s.d, s.m);
        // a step back from it, or it would be in the way of the blast
        if (free && h.hit) s.p.addScaledVector(s.d, -0.6);
      }
      if (free) scorch(s.p, s.dmg, s.m, q?.m, s.gun);
      shake(s.p);
      boom(s.p, free ? 0.8 : 1);
      snd.pop(s.p);
      setOff(s.p, 5, s.m);
      blastTrees(s.p, s.dmg * 1.5, 'missile');
      blastLamps(s.p);
      waterBlast(s.p, s.dmg * WATER.missile, s.m, null, s.gun);
      msl.splice(i, 1);
    }
  }
  const put = (I, L, f) => {
    let n = 0;
    for (const s of L)
      if (n < I.instanceMatrix.count && f(s)) {
        O.updateMatrix();
        I.setMatrixAt(n++, O.matrix);
      }
    I.count = n;
    I.instanceMatrix.needsUpdate = true;
  };
  put(shotI, shots, s => {
    // the faster, the longer, or it would leave gaps
    const long = s.rail ? Math.max(16, Math.min(s.v / 50, s.r || 0)) : 16;
    O.position.copy(s.p).addScaledVector(s.d, 5 - long / 2);
    O.up.set(0, 1, 0);
    O.lookAt(s.p);
    const sw = s.wide ?? (s.rail ? 0.6 : s.fl ? 0.42 : s.mg ? 0.16 : s.burst ? 0.55 : 0.3);
    O.scale.set(sw, sw, s.rail ? long : s.fl ? 2.6 : s.wide ? 6 : s.mg || s.burst ? 4 : 7);
    return 1;
  });
  put(flareI, flares, f => {
    O.position.copy(f.p);
    O.rotation.set(0, 0, 0);
    O.scale.setScalar((0.4 + dice() * 0.3) * Math.min(1, f.l * 2));
    return 1;
  });
  put(mslI, msl, s => {
    if (s.w > 0) return 0;
    O.position.copy(s.p);
    O.lookAt(tB.copy(s.p).sub(s.d));
    O.scale.setScalar(1);
    return 1;
  });
  for (let i = beamsL.length - 1; i >= 0; i--) if ((beamsL[i].l -= dt) < 0) beamsL.splice(i, 1);
  put(beamI, beamsL, s => {
    O.position.copy(s.a).lerp(s.b, 0.5);
    O.lookAt(s.b);
    const w = 0.75 * s.w * Math.min(1, s.l / 0.16);
    O.scale.set(w, w, s.a.distanceTo(s.b));
    return 1;
  });
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    // it stays where it fell
    if (b.lies) continue;
    const g = terrain(b.g.position.x, b.g.position.z) + 0.8;
    if (b.g.position.y > g || b.v.y > 0) {
      b.v.y -= 30 * MAP.grav * dt;
      b.g.position.addScaledVector(b.v, dt);
      b.g.rotation.x += b.r.x * dt;
      b.g.rotation.z += b.r.z * dt;
    } else b.lies = true;
  }
};

export {
  scent,
  beamsL,
  can,
  fireW,
  loads,
  heatUp,
  lens,
  msl,
  muzzle,
  pulseStep,
  shotStep,
  shots,
  tA,
  tB,
  tC2,
};
