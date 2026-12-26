// How enemy pilots think.
import { R1, clamp, wrap } from './core.js';
import { S, aim, game, mechs, note } from './state.js';
import { FORT, PILOT, WP } from './balance.js';
import { clearTo } from './contacts.js';
import { theirSight } from './weather.js';
import { ri, say } from './radio.js';
import { can, fireW } from './weapons.js';
import { move } from './movement.js';

/* ---------- enemy pilots ---------- */
// under your sights or under fire, they reverse, swerve or leap to spoil your aim
const dodge = (m, dt) => {
  const A = m.ai,
    E = PILOT.evade,
    hp = Object.values(m.hp).reduce((a, b) => a + b, 0),
    hurt = hp < (A.hp ?? hp);
  A.hp = hp;
  A.back = (A.back || 0) - dt;
  A.ev = (A.ev || 0) - dt;
  const dx = m.p.x - game.pos.x,
    dz = m.p.z - game.pos.z,
    on = A.see && Math.abs(wrap(Math.atan2(-dx, -dz) - aim.y)) * Math.hypot(dx, dz) < E.aim;
  A.on = on ? (A.on || 0) + dt : 0;
  if (A.ev > 0 || !(hurt || A.on > E.notice)) return;
  A.ev = E.every * (0.6 + Math.random() * 0.8);
  if (Math.random() < E.jump && m.fuel > 0.5) A.jump = 0.6;
  else if (Math.random() < 0.5) A.back = E.time;
  else {
    A.dodge = E.time;
    A.dy = m.yaw + (Math.random() < 0.5 ? 1 : -1);
  }
};
const think = (m, dt) => {
  const A = m.ai,
    fixed = m.K.fixed,
    { role } = m.fit;
  A.mem = Math.max(0, (A.mem || 0) - dt);
  // while they remember you they know where you are. After that, only where you were
  if (A.mem > 0) {
    A.kx = game.pos.x;
    A.kz = game.pos.z;
  } else if (A.home) {
    // guards go back to their post, and stay there until something wakes them
    if ((A.lost = (A.lost || 0) + dt) > PILOT.search) [A.kx, A.kz] = A.home;
  } else if ((A.lost = (A.lost || 0) + dt) > PILOT.search) {
    // a rough guess, so nobody wanders for ever
    A.lost = 0;
    A.kx = game.pos.x + R1() * 160;
    A.kz = game.pos.z + R1() * 160;
  }
  const dx = A.kx - m.p.x,
    dz = A.kz - m.p.z,
    d = Math.hypot(dx, dz);
  if ((A.t -= dt) < 0) {
    A.t = 0.45 + Math.random() * 0.3;
    A.see = clearTo(m, game.me, theirSight());
    if (A.see) {
      A.mem = PILOT.track;
      A.lost = 0;
    }
    if ((A.pick = (A.pick || 0) - 1) < 0) {
      A.pick = (4 + Math.random() * 4) | 0;
      if (Math.random() < 0.35) A.side *= -1;
      // no weapon is any use further than they can see
      const want = Math.min(m.fit.range, theirSight() * 0.85),
        out = Math.atan2(m.p.x - A.kx, m.p.z - A.kz);
      let a = out + A.side * (A.see ? (role === 'brawl' ? 0.95 : 0.7) : 0.15),
        r = A.see
          ? want * (0.7 + Math.random() * 0.5)
          : A.mem > 0
            ? want * PILOT.close[role === 'standoff' ? 1 : 0]
            : Math.random() * (A.home ? PILOT.post : 90);
      if (role === 'standoff' && A.see) {
        // back away when crowded, and otherwise hold the range with small sidesteps
        A.pick = 2;
        a = out + A.side * (d < want * PILOT.keep[0] ? 0.25 : 0.12);
        r = d < want * PILOT.keep[0] ? want * 1.1 : d < want * PILOT.keep[1] ? d : want;
      } else if (A.home && A.mem <= 0) a = Math.random() * 6.283;
      A.gx = A.kx + Math.sin(a) * r;
      A.gz = A.kz + Math.cos(a) * r;
    }
    const mvd = Math.hypot(m.p.x - A.lx, m.p.z - A.lz);
    A.st = mvd < 2.2 ? A.st + 1 : 0;
    A.lx = m.p.x;
    A.lz = m.p.z;
    if (A.st > 3) {
      A.st = 0;
      if (Math.random() < 0.55 && m.fuel > 0.6) A.jump = 1.5;
      else {
        A.dodge = 2.2;
        A.dy = m.yaw + (Math.random() < 0.5 ? 1.7 : -1.7);
      }
    }
  }
  if (!fixed) {
    dodge(m, dt);
    let gy = Math.atan2(-(A.gx - m.p.x), -(A.gz - m.p.z)),
      gd = Math.hypot(A.gx - m.p.x, A.gz - m.p.z);
    if ((A.dodge -= dt) > 0) gy = A.dy;
    const er = wrap(gy - m.yaw);
    A.jump = (A.jump || 0) - dt;
    move(
      m,
      A.back > 0 ? -1 : gd < 14 && A.dodge <= 0 ? 0 : Math.abs(er) < 1.1 ? 1 : 0.25,
      clamp(-er * 2, -1, 1),
      A.jump > 0,
      dt,
    );
  }
  // torso tracks you, arms fire when they bear
  const o = m.hs[0].w,
    e = game.me.hs[Math.random() < 0.4 ? 1 + ((Math.random() * 4) | 0) : 0].w;
  // with nobody to aim at, they look where they are going
  const want = A.mem > 0 ? Math.atan2(-(game.me.hs[0].w.x - o.x), -(game.me.hs[0].w.z - o.z)) : m.yaw,
    te = wrap(want - m.ty);
  m.ty += clamp(te, -1.5 * dt, 1.5 * dt);
  const tw = wrap(m.ty - m.yaw);
  if (!fixed && Math.abs(tw) > 2.2) m.ty = m.yaw + Math.sign(tw) * 2.2;
  m.pitch = A.mem > 0 ? clamp(Math.atan2(game.me.hs[0].w.y - o.y, d), -0.6, 0.6) : 0;
  if (!game.me.alive || (S.wave === 1 && S.time < PILOT.grace)) return;
  if (A.see && Math.abs(te) < 0.14 && m.heat < PILOT.hot) {
    const miss = PILOT.miss,
      jit = miss.base + Math.abs(game.me.v) * miss.speed + (game.me.air ? miss.air : 0) + d * miss.dist;
    for (const sl in m.sl) {
      const w = m.sl[sl],
        D = WP[w],
        homing = D.ty === 'missile';
      if (w === 'none' || d > PILOT.range[w] || !can(m, w, sl)) continue;
      const a = e.clone();
      if (D.v) {
        // lead the target
        const t = d / D.v;
        a.x -= Math.sin(game.me.yaw) * game.me.v * t;
        a.z -= Math.cos(game.me.yaw) * game.me.v * t;
      }
      if (
        !fireW(
          m,
          w,
          a,
          game.me,
          PILOT.dmg[w] * (fixed ? FORT.dmg : 1),
          homing ? miss.missile : jit * (PILOT.steady[w] || 1),
          sl,
        )
      )
        continue;
      if (homing) {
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
      }
      break;
    }
  }
};
// gunfire gives you away, roughly, to anyone who hears it
const heard = () => {
  for (const m of mechs)
    if (m !== game.me && m.alive && m.ai && !(m.ai.mem > 0) && m.p.distanceTo(game.pos) < PILOT.hears)
      Object.assign(m.ai, { kx: game.pos.x + R1() * 60, kz: game.pos.z + R1() * 60, lost: 0 });
};

export { heard, think };
