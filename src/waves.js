// Spawning waves, repairs and starting over.
import { G1, S, aim, game, mechs, title } from './state.js';
import { SEC, START, WAVES } from './balance.js';
import { ground, near, terrain } from './collision.js';
import { snd } from './sound.js';
import { free, mk, pose } from './mechs.js';
import { say } from './radio.js';
import { bits } from './damage.js';
import { beamsL, msl, shots } from './weapons.js';

const place = (m, x, z) => {
  for (let i = 0; i < 60; i++) {
    const a = i * 2.4,
      r = i * 6,
      X = x + Math.cos(a) * r,
      Z = z + Math.sin(a) * r;
    if (
      !near(X, Z).some(s => !s.dead && !s.deck && Math.hypot(s.x - X, s.z - Z) < Math.hypot(s.w, s.d) + 6) &&
      Math.hypot(X - game.pos.x, Z - game.pos.z) > 120 &&
      !mechs.some(o => o !== m && Math.hypot(o.p.x - X, o.p.z - Z) < 16)
    ) {
      x = X;
      z = Z;
      break;
    }
  }
  m.p.set(x, ground(x, z, 60), z);
};
const startWave = () => {
  S.wave++;
  const w = WAVES[(S.wave - 1) % 5],
    extra = Math.max(0, S.wave - 5);
  for (let i = mechs.length - 1; i > 0; i--)
    if (!mechs[i].alive) {
      free(mechs[i]);
      mechs.splice(i, 1);
    }
  const f = [...w.f];
  for (let i = 0; i < Math.min(3, Math.ceil(extra / 2)); i++) f.push(i % 2 ? 'goanna' : 'magpie');
  f.forEach((k, i) => {
    const m = mk(k),
      q = w.s[i % w.s.length];
    mechs.push(m);
    place(m, q[0] + (i > 2 ? 40 : 0), q[1]);
    for (const s of SEC) m.hp[s] = m.max[s] *= 1 + extra * 0.08;
    m.yaw = m.ty = Math.atan2(-(game.pos.x - m.p.x), -(game.pos.z - m.p.z));
    m.ai = {
      t: 1 + Math.random(),
      gx: game.pos.x,
      gz: game.pos.z,
      see: false,
      st: 0,
      dodge: 0,
      lx: 0,
      lz: 0,
      side: Math.random() < 0.5 ? -1 : 1,
    };
    m.cd.missile = 4;
    m.cd.laser = 2 + Math.random() * 2;
    m.cd.cannon = 2;
    pose(m, 0);
  });
  title(`<span lang="ja">${w.ja}</span>`, `Wave ${S.wave}: ${w.at}`);
  snd.gong();
  const wh = (S.wave - 1) % 5;
  say(
    'ctl',
    S.wave < 6
      ? [
          'Wave one. Two Magpies at the Opera House. Easy pickings.',
          'Wave two. One Goanna and two Magpies, doon at the Quay. Watch for missiles.',
          'Wave three. Two Goannas and a Magpie at the bridge. Watch yersel.',
          `Wave four. There's a Cassowary in the city. Big ugly brute. Get in close and finish it.`,
          'Last wave. Two Cassowaries and a Goanna in the Gardens. This is it, lad.',
        ][wh]
      : `More of them ${['at the Opera House', 'doon at the Quay', 'at the bridge', 'in the city', 'in the Gardens'][wh]}. Here we go again.`,
    2,
    'wave',
    1,
    12,
  );
};
const repair = k => {
  for (const s of SEC)
    game.me.hp[s] = Math.min(
      game.me.max[s],
      Math.max(game.me.hp[s] + game.me.max[s] * k, game.me.max[s] * 0.45),
    );
  for (const q of ['LA', 'RA']) {
    const a = game.me.arms[q];
    if (a.off) {
      a.off = false;
      const i = bits.findIndex(b => b.g === a.g);
      if (i >= 0) bits.splice(i, 1);
      const li = game.physics ? game.physics.lims.findIndex(l => l.g === a.g) : -1;
      if (li >= 0) {
        game.physics.world.removeRigidBody(game.physics.lims[li].b);
        game.physics.lims.splice(li, 1);
      }
      game.me.torso.add(a.g);
      a.g.position.copy(a.home);
      a.g.rotation.set(0, 0, 0);
      a.g.scale.setScalar(1);
    }
  }
  for (const k in game.me.pods) game.me.pods[k].g.visible = true;
};
const reset = () => {
  for (let i = mechs.length - 1; i > 0; i--) free(mechs[i]);
  mechs.length = 1;
  shots.length = msl.length = beamsL.length = 0;
  game.physics?.clear();
  Object.assign(S, { wave: 0, next: 1.6, time: 0, hurt: 0, dead: 0, lock: 0, tgt: null, won: false, fin: 0 });
  Object.assign(G1, { kills: 0, felled: 0, crushed: 0 });
  game.me.alive = true;
  game.me.die = null;
  game.me.root.rotation.set(0, 0, 0);
  repair(1);
  for (const s of SEC) game.me.hp[s] = game.me.max[s];
  game.pos.set(START[0], terrain(START[0], START[2]), START[2]);
  game.me.yaw = game.me.ty = aim.y = START[3];
  aim.p = 0.04;
  Object.assign(game.me, { v: 0, vy: 0, air: false, heat: 0, off: 0, fuel: 1 });
  for (const k in game.me.cd) game.me.cd[k] = 0;
};

export { place, repair, reset, startWave };
