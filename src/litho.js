// The Litho-Strike, a rail cannon that has to be charged. One press charges it, and the next one fires it once it is full. Here is how full each one is, how its coils glow and how it moves. Its shape is in
// weapon-models.js, and the numbers are LITHO and `charge` in balance.js.
import { V, clamp, dice } from './core.js';
import { LITHO, SPINE, WP } from './balance.js';
import { game } from './state.js';
import { emit, smoke, sparks } from './effects.js';
import { HOT } from './mechs.js';
import { model } from './model.js';
import { snd } from './sound.js';
import { can, heatUp, loads } from './weapons.js';

const COILS = 6,
  at = V(0, 0, 0);
// k: how full, up to 1. on: you have pressed once, and it charges. go: pressed again, so it fires as soon as it is full and points the right way. hot: how much the coils
// still glow from the last shot. t: seconds since then
const state = (m, sl) => ((m.wind ??= {})[sl] ??= { k: 0, hot: 0, t: 1e9 });
// seconds of loading that go into the charge. The rest of it is over before the charge begins. Nobody charges faster or
// slower than their gun does: whoever takes longer to load waits longer first
const long = (m, w, sl) => (WP[w].charge * Math.min(loads(m, w, sl), WP[w].cd)) / WP[w].cd;

// your trigger is down, or not. The first press charges it and it stays charged, the next one fires. A press while it still
// loads counts for as long as you hold it. True once the gun should fire
const press = (m, w, sl, down) => {
  const c = state(m, sl),
    fresh = down && !c.down,
    ready = can(m, w, sl);
  c.down = !!down;
  c.early = !!down && (c.early || (fresh && !ready));
  c.tap = false;
  if (!ready) {
    c.on = c.go = false;
    return false;
  }
  if (c.on) {
    c.tap = fresh;
    if (fresh && c.k >= 1) c.go = true;
  } else if (fresh || c.early) {
    c.on = true;
    c.early = false;
  }
  if (c.on) c.held = true;
  return !!c.go && c.k >= 1;
};
// for the raiders and the bay: the trigger is held, or not, and it fires by itself after that
const wind = (m, w, sl, held) => {
  const c = state(m, sl);
  if (!can(m, w, sl)) {
    c.go = false;
    return false;
  }
  if (held) {
    c.held = true;
    c.go = false;
  } else if (c.k > 0 && c.was) c.go = true;
  return !!c.go && c.k >= 1;
};
const wound = (m, sl) => m.wind?.[sl]?.k >= 1;
// it fires. Says how many seconds of loading are behind it already
const spent = (m, w, sl) => {
  const c = state(m, sl),
    had = c.k >= 1 ? long(m, w, sl) : 0;
  Object.assign(c, { k: 0, on: false, go: false, held: false, was: false, hot: 1, t: 0, lit: 0 });
  return had;
};

/* ---------- how it looks ---------- */
const glow = (coil, h) => {
  for (const o of coil) {
    o.userData.cold ??= o.material;
    o.material = h > 0 ? HOT[Math.min(3, (h * 4) | 0)] : o.userData.cold;
  }
};
// one of the moves that came with the model, at `u` of the way through it
const between = (l, u) => {
  const i = clamp(u, 0, 1) * (l.length - 1),
    a = Math.min(l.length - 2, i | 0);
  return [l[a], l[a + 1], i - a];
};
const slide = (o, l, u) => {
  const [a, b, k] = between(l, u);
  o.position.fromArray(a).lerp(at.fromArray(b), k).add(o.userData.home);
};
const turn = (o, l, u) => {
  const [a, b, k] = between(l, u);
  o.quaternion.fromArray(a);
  o.quaternion.slerp(o.userData.to.fromArray(b), k);
};
const animate = (m, w, sl, c, G) => {
  // they light up one after the other towards the muzzle, and cool together
  G.coils.forEach((coil, i) => glow(coil, c.k > 0 ? clamp(c.k * 1.6 - i * 0.1, 0, 1) : c.hot));
  const { Fire, Vent } = model('litho').joints.moves,
    // the vents have until the next charge, and stay shut if that is too soon
    left = Math.min(Vent.time, loads(m, w, sl) - long(m, w, sl) - Fire.time),
    airs = left > LITHO.vent,
    fires = c.t < Fire.time,
    u = fires ? c.t / Fire.time : airs ? (c.t - Fire.time) / left : 1,
    M = fires ? Fire : Vent;
  if (c.still && u >= 1) return;
  c.still = u >= 1;
  slide(G.barrel, Fire.barrel, fires ? u : 1);
  G.slug.visible = !fires;
  if (!fires) slide(G.slug, Vent.slug, u);
  G.vents.forEach((o, i) => {
    turn(o, M[`vent${i + 1}`], u);
    if (!fires && u > 0.15 && u < 0.6 && dice() < 0.12) {
      o.getWorldPosition(at);
      emit(smoke, at.x, at.y, at.z, 0.6, 3, 0.35, 0.8, 1.2);
    }
  });
};

const lithoStep = (m, dt) => {
  for (const sl in m.sl) {
    const w = m.sl[sl];
    if (!WP[w]?.charge) continue;
    const c = state(m, sl),
      lit = c.lit ?? 0,
      ok = can(m, w, sl);
    c.t += dt;
    c.hot = Math.max(0, c.hot - dt / (m.spine ? SPINE.cool : LITHO.cool));
    if (ok && (c.held || c.go)) {
      const { still = 1, hold = 1 } = m.K.litho ?? {};
      if (c.k >= 1 && m === game.me) heatUp(m, LITHO.hold * hold * dt);
      c.k = Math.min(
        1,
        c.k +
          (dt / long(m, w, sl)) *
            (!m.air && Math.abs(m.v) < LITHO.slow ? still : 1) *
            // the coils of a spinal rail are in the tail
            (m.spine && m.hp.LT <= 0 ? SPINE.slow : 1),
      );
    } else c.k = Math.max(0, c.k - dt / LITHO.fade);
    c.was = c.held;
    c.held = false;
    // each coil hums a little higher than the one before, so you can hear one coming
    c.lit = Math.floor(c.k * COILS);
    if (c.lit > lit) snd.coil(m, c.lit / COILS);
    if (c.k > 0 && m.alive) {
      const a = m.pods[sl] || m.arms[sl];
      a?.mz.getWorldPosition(at);
      if (a && dice() < dt * 40 * c.k) emit(sparks, at.x, at.y, at.z, 7 * c.k, 3 * c.k, 0.09, 0.25, 0, 10);
    }
    if (m.lithos?.[sl]) animate(m, w, sl, c, m.lithos[sl]);
  }
};

export { lithoStep, press, spent, wind, wound };
