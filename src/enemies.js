// How enemy pilots think.
import { clamp, wrap } from './core.js';
import { S, game, note } from './state.js';
import { cast } from './collision.js';
import { ri, say } from './radio.js';
import { can, fireW, tA } from './weapons.js';
import { move } from './movement.js';

/* ---------- enemy pilots ---------- */
const think = (m, dt) => {
  const A = m.ai,
    dx = game.pos.x - m.p.x,
    dz = game.pos.z - m.p.z,
    d = Math.hypot(dx, dz),
    K = m.K;
  if ((A.t -= dt) < 0) {
    A.t = 0.45 + Math.random() * 0.3;
    const o = m.hs[0].w,
      e = game.me.hs[0].w,
      dir = tA.copy(e).sub(o),
      l = dir.length();
    dir.normalize();
    A.see = l < 620 && cast(o, dir, l - 3).t >= l - 3.1;
    if ((A.pick = (A.pick || 0) - 1) < 0) {
      A.pick = (4 + Math.random() * 4) | 0;
      if (Math.random() < 0.35) A.side *= -1;
      const a = Math.atan2(m.p.x - game.pos.x, m.p.z - game.pos.z) + A.side * (A.see ? 0.7 : 0.15),
        r = A.see ? K.range * (0.7 + Math.random() * 0.5) : K.range * 0.4;
      A.gx = game.pos.x + Math.sin(a) * r;
      A.gz = game.pos.z + Math.cos(a) * r;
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
  let gy = Math.atan2(-(A.gx - m.p.x), -(A.gz - m.p.z)),
    gd = Math.hypot(A.gx - m.p.x, A.gz - m.p.z);
  if ((A.dodge -= dt) > 0) gy = A.dy;
  const er = wrap(gy - m.yaw);
  A.jump = (A.jump || 0) - dt;
  move(m, gd < 14 && A.dodge <= 0 ? 0 : Math.abs(er) < 1.1 ? 1 : 0.25, clamp(-er * 2, -1, 1), A.jump > 0, dt);
  // torso tracks you, arms fire when they bear
  const o = m.hs[0].w,
    e = game.me.hs[Math.random() < 0.4 ? 1 + ((Math.random() * 4) | 0) : 0].w;
  const want = Math.atan2(-(game.me.hs[0].w.x - o.x), -(game.me.hs[0].w.z - o.z)),
    te = wrap(want - m.ty);
  m.ty += clamp(te, -1.5 * dt, 1.5 * dt);
  const tw = wrap(m.ty - m.yaw);
  if (Math.abs(tw) > 2.2) m.ty = m.yaw + Math.sign(tw) * 2.2;
  m.pitch = clamp(Math.atan2(game.me.hs[0].w.y - o.y, d), -0.6, 0.6);
  if (!game.me.alive || (S.wave === 1 && S.time < 6)) return;
  if (A.see && Math.abs(te) < 0.14 && m.heat < 85) {
    const jit = 0.018 + Math.abs(game.me.v) * 0.0006 + (game.me.air ? 0.014 : 0) + d * 0.00003;
    for (const w of K.guns)
      if (d < (w === 'laser' ? 340 : w === 'missile' ? 520 : 420) && can(m, w)) {
        const a = e.clone();
        if (w === 'cannon') {
          const t = d / 430;
          a.x -= Math.sin(game.me.yaw) * game.me.v * t;
          a.z -= Math.cos(game.me.yaw) * game.me.v * t;
        }
        if (
          fireW(
            m,
            w,
            a,
            game.me,
            w === 'laser' ? 0.33 : w === 'cannon' ? 0.6 : 0.62,
            w === 'missile' ? 0.05 : jit,
          )
        ) {
          if (w === 'missile') {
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
  }
};

export { think };
