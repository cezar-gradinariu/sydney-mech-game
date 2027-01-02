// Smoke that hides things: from wrecks while they burn hard, and from smoke grenades. Nobody makes out a mech through
// enough of it, on either side, except by its heat. The numbers are SMOKE in balance.js.
import { $, J1, dice } from './core.js';
import { HABIT, SMOKE, MOD } from './balance.js';
import { S, aim, foes, game, mechs, note, ours } from './state.js';
import { emit, smoke, soot } from './effects.js';
import { kit } from './kit.js';
import { terrain } from './collision.js';
import { sd } from './geography.js';
import { piercing } from './weather.js';
import { snd } from './sound.js';

// each is a ball of smoke, taller than it is wide. t: seconds since it began, k: how thick it is, from 0 to 1
const banks = [];
// metres of smoke between two places
const smog = (a, b) => {
  let sum = 0;
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    len = Math.hypot(dx, dy, dz);
  for (const q of banks) {
    if (!(q.k > 0)) continue;
    const px = (a.x - q.x) / q.r,
      py = (a.y - q.y) / q.h,
      pz = (a.z - q.z) / q.r,
      vx = dx / q.r,
      vy = dy / q.h,
      vz = dz / q.r,
      A = vx * vx + vy * vy + vz * vz || 1e-9,
      B = px * vx + py * vy + pz * vz,
      D = B * B - A * (px * px + py * py + pz * pz - 1);
    if (D <= 0) continue;
    const r = Math.sqrt(D);
    sum += Math.max(0, Math.min(1, (r - B) / A) - Math.max(0, (-r - B) / A)) * len * q.k;
  }
  return sum;
};
// is there too much of it for somebody to see through?
const smoked = (m, a, b) => {
  if (!banks.length) return false;
  const most = SMOKE.most * piercing(m);
  return most < Infinity && smog(a, b) >= most;
};

const floor = (x, z) => Math.max(0, terrain(x, z));
// puffs where the smoke is, so that what hides you is what you see
const billow = (q, dt, I, D) => {
  q.n = (q.n ?? 0) + D.rate * dt * (game.smooth ? 1 : 0.7);
  for (; q.n > 0; q.n--) {
    const a = J1() * 3.1416,
      r = Math.sqrt(Math.abs(J1())) * q.r * 0.6;
    emit(
      I,
      q.x + Math.cos(a) * r,
      q.y + (J1() * 0.6 - 0.3) * q.h * 0.7,
      q.z + Math.sin(a) * r,
      0.8,
      D.up,
      D.size,
      D.life,
      D.grow,
    );
  }
};
const burning = m => !m.alive && !m.boss && !m.K.fixed && m !== game.me && m.cold < SMOKE.wreck.last;
const screenStep = dt => {
  const W = SMOKE.wreck,
    C = SMOKE.screen;
  // a wreck smokes hard for a while, unless it lies in the water
  for (const m of mechs)
    if (burning(m) && !m.bank && sd(m.p.x, m.p.z) > 0) banks.push((m.bank = { by: m, t: 0, k: 0 }));
  for (let i = banks.length - 1; i >= 0; i--) {
    const q = banks[i],
      D = q.by ? W : C;
    q.t += dt;
    if (q.t > D.last) {
      banks.splice(i, 1);
      continue;
    }
    if (q.by) Object.assign(q, { x: q.by.p.x, y: q.by.p.y + W.h * 0.7, z: q.by.p.z, r: W.r, h: W.h });
    q.k = Math.max(0, Math.min(1, q.t / D.rise, (D.last - q.t) / D.fade));
    // the last puffs outlive it
    if (q.t > 0 && q.t < D.last - D.life * 0.6) billow(q, dt, q.by ? soot : smoke, D);
  }
  if (S.mode === 'play')
    for (const m of mechs) {
      if (m.ally && m.alive) duck(m, dt);
      else if (m.ai && m.alive && !ours(m) && !m.mercy && canisters(m)) blind(m, dt);
    }
};
// seen by its heat, it isn't there
const clearAir = () => {
  if (S.mode === 'play' && piercing(game.me) === Infinity) smoke.visible = soot.visible = false;
};

/* ---------- grenades ---------- */
const canisters = m => (kit(m, 'smoke') ? (m.smokes ?? MOD.smoke.uses) : 0);
// a wall of smoke, a little way off, in the direction somebody looks
const lay = (m, way) => {
  const mine = m === game.me,
    no = !kit(m, 'smoke')
      ? 'No smoke grenades fitted'
      : m.off > 0
        ? 'Shut down'
        : !canisters(m)
          ? 'No smoke grenades left'
          : m.cd.sm > 0
            ? `Smoke reloading: ${Math.ceil(m.cd.sm)} s`
            : '';
  if (no) {
    if (mine) note(no);
    return false;
  }
  const C = SMOKE.screen,
    from = m.hs[0].w;
  m.smokes = canisters(m) - 1;
  m.cd.sm = C.cd;
  for (let i = 0; i < C.cnt; i++) {
    const a = way + (i / (C.cnt - 1) - 0.5) * C.wide,
      x = m.p.x - Math.sin(a) * C.far,
      z = m.p.z - Math.cos(a) * C.far;
    banks.push({ x, y: floor(x, z) + C.h * 0.6, z, r: C.r, h: C.h, t: -C.fly, k: 0 });
    // a thread of smoke on the way there
    for (let j = 0; j < 4; j++) {
      const q = emit(smoke, from.x, from.y, from.z, 0, 9, 0.5, 0.9, 1.6);
      q.vx = -Math.sin(a) * C.far * (0.5 + j * 0.4);
      q.vz = -Math.cos(a) * C.far * (0.5 + j * 0.4);
    }
  }
  snd.flare(m);
  if (!ours(m)) note(`The ${m.K.name} is laying smoke`);
  else
    note(
      mine ? `Smoke away. ${m.smokes ? `${m.smokes} left` : 'That was the last'}` : `${m.pilot}: smoke away`,
    );
  return true;
};
// one that was shot at from afar comes on behind smoke: see HABIT
const blind = (m, dt) => {
  if ((m.duckT = (m.duckT ?? dice()) - dt) > 0) return;
  m.duckT = 0.5;
  const { from, to } = HABIT.lays,
    d = m.p.distanceTo(game.pos);
  if (!(m.ai.sore > 0) || m.cd.sm > 0 || d < from || d > to) return;
  lay(m, Math.atan2(m.p.x - game.pos.x, m.p.z - game.pos.z));
};
// a squadmate hides once it is badly hurt, or when too many have found it
const duck = (m, dt) => {
  if ((m.duckT = (m.duckT ?? dice()) - dt) > 0) return;
  m.duckT = 0.5;
  if (!canisters(m) || m.cd.sm > 0) return;
  const M = SMOKE.mate,
    l = foes().filter(o => o.ai?.see && o.ai.foe === m && o.p.distanceTo(m.p) > M.near);
  if (!l.length || (l.length < M.many && m.hp.CT > m.max.CT * M.hurt)) return;
  const o = l.reduce((a, q) => (q.p.distanceTo(m.p) < a.p.distanceTo(m.p) ? q : a));
  lay(m, Math.atan2(m.p.x - o.p.x, m.p.z - o.p.z));
};
const clearScreens = () => {
  banks.length = 0;
  game.me.smokes = null;
  game.me.cd.sm = 0;
};
addEventListener('keydown', e => {
  if (S.mode !== 'play' || S.dead || game.paused || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyG') lay(game.me, aim.y);
});
$('bG').addEventListener('pointerdown', e => {
  e.preventDefault();
  lay(game.me, aim.y);
});

export { banks, canisters, clearAir, clearScreens, lay, screenStep, smog, smoked };
