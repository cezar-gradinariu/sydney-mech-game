// The guns with moving parts. The Caliber-Storm has to spin up before it fires, and the Flak-Strike kicks, and in the bay
// shows how it loads. The lenses of the pulse lasers glow before they fire. Here is how fast each one turns and how they move. Their shapes are in weapon-models.js, and
// the numbers are SPIN, PULSE and `spin` in balance.js. What the shell of the Flak-Strike does is in airburst.js.
import { V, clamp, dice } from './core.js';
import { PULSE, SPIN, WP } from './balance.js';
import { emit, smoke } from './effects.js';
import { HOT } from './mechs.js';
import { model } from './model.js';
import { snd } from './sound.js';

const at = V(0, 0, 0);
// k: how fast it turns, up to 1. held: the trigger is. fired: shots since it last cooled. t: seconds since the last one
const state = (m, sl) => ((m.works ??= {})[sl] ??= { k: 0, held: false, fired: 0, t: 1e9, kick: 0 });
const turns = (m, sl) => !(m.off > 0) && !(m.jam?.[sl] > 0) && m.hp[sl] > 0 && m.alive;
// the trigger is held, or not. True once it is fast enough to fire
const spin = (m, w, sl, held) => {
  const c = state(m, sl);
  c.held = !!held && turns(m, sl);
  return c.held && c.k >= 1;
};
const spun = (m, sl) => m.works?.[sl]?.k >= 1;
// it has just fired. n: which beam of a pulse laser that was
const kicked = (m, sl, n = 0) => {
  const c = state(m, sl);
  c.t = 0;
  c.kick = 1;
  c.fired++;
  (c.hot ??= [0, 0])[n % 2] = 1;
};

/* ---------- how it looks ---------- */
// one of the moves that came with the model, at `u` of the way through it. soft: how much of the way it goes at once.
// On a left arm everything is the other way round
const play = (G, move, u, soft = 1) => {
  for (const part in move) {
    const o = G.by[part],
      { at: l, turn, seen } = move[part];
    if (!o) continue;
    const n = (l ?? turn ?? seen).length - 1,
      i = clamp(u, 0, 1) * n,
      a = Math.min(n - 1, i | 0),
      k = i - a;
    if (seen) o.visible = !!seen[Math.round(i)];
    if (l) {
      o.position.fromArray(l[a]).lerp(at.fromArray(l[a + 1]), k);
      if (G.left) o.position.x *= -1;
      o.position.add(o.userData.home);
    }
    if (turn) {
      const { to, by } = o.userData;
      to.fromArray(turn[a]).slerp(by.fromArray(turn[a + 1]), k);
      if (G.left) to.set(to.x, -to.y, -to.z, to.w);
      o.quaternion.slerp(to, soft);
    }
  }
};
// a cloud out of each open vent
const steam = G => {
  for (const o of [G.by.vent1, G.by.vent2, G.by.vent3])
    if (dice() < 0.12) {
      o.getWorldPosition(at);
      emit(smoke, at.x, at.y, at.z, 0.6, 3, 0.35, 0.8, 1.2);
    }
};
// a pulse laser: its lenses glow as it gets ready, each one flares when it fires, and all of it cools
const pulses = (m, w, sl, c, G, dt) => {
  const { barrel, ring } = G.by,
    { Vent } = model(G.bay ? `${w}-bay` : w).joints.moves,
    wait = m.cd[sl] ?? 0,
    // nothing glows on a gun that has not fired, or can't
    ready = c.fired && wait > 0 && turns(m, sl) ? clamp(1 - wait / PULSE.charge, 0, 1) : 0;
  c.hot ??= [0, 0];
  c.hot = c.hot.map(h => Math.max(ready, h - dt / PULSE.fade));
  c.hot.forEach((h, i) => {
    for (const o of G.by[`lens${i + 1}`]?.children ?? []) {
      if (!o.userData.lens) continue;
      o.userData.cold ??= o.material;
      o.material = h > 0 ? HOT[Math.min(3, (h * 4) | 0)] : o.userData.cold;
    }
  });
  c.kick *= Math.exp(-dt * 12);
  barrel.position.z = barrel.userData.home.z + c.kick * PULSE.kick;
  if (ring) ring.rotation.z = PULSE.turn * Math.max(...c.hot);
  // the vents have to be shut again before it fires
  const u = wait > 0 ? 0 : (c.t - (c.long ?? 0) - PULSE.rest) / Vent.time;
  if (wait > 0) c.long = c.t + wait;
  if (!c.fired) return;
  play(G, Vent, u, 1 - Math.exp(-dt * 25));
  if (u > 0.15 && u < 0.6) steam(G);
  if (u < 1.2) return;
  play(G, Vent, 1);
  c.fired = 0;
};
const animate = (m, w, sl, c, G, dt) => {
  const D = WP[w],
    { Fire, Vent } = model(w).joints.moves,
    { Cycle } = model(`${w}-bay`).joints.moves,
    { rotor, barrel } = G.by,
    // how long it has rested, once there is something to cool
    rests = c.t - (D.spin ? SPIN.rest : D.cd);
  if (rotor) {
    // one shot for every barrel that comes round to the top
    rotor.rotation.z += ((c.k * dt) / D.cd) * (Math.PI / 3) * (G.left ? -1 : 1);
    barrel.position.z = barrel.userData.home.z + c.kick * SPIN.kick;
    c.kick *= Math.exp(-dt * 18);
  }
  if (Fire && c.t < Fire.time) play(G, Fire, c.t / Fire.time);
  else if (Fire && !c.set) play(G, Fire, 1);
  c.set = c.t >= (Fire?.time ?? 0);
  if (G.bay && Cycle) play(G, Cycle, (c.t - Fire.time) / Cycle.time);
  if (c.fired < (D.spin ? SPIN.vent : 1) || rests < 0) return;
  const u = rests / Vent.time;
  play(G, Vent, u, 1 - Math.exp(-dt * 25));
  if (u > 0.15 && u < 0.6) steam(G);
  if (u < 1.2) return;
  play(G, Vent, 1);
  c.fired = 0;
};

const heavyStep = (m, dt) => {
  for (const sl in m.sl) {
    const w = m.sl[sl],
      // only if that is the gun it was built with
      G = m.moulds?.[sl]?.w === w ? m.moulds[sl] : null,
      D = WP[w];
    if (!G && !D?.spin) continue;
    const c = state(m, sl);
    c.t += dt;
    if (D.spin) {
      const was = c.k;
      // whoever sets it going has to keep hold of it
      c.k = c.held && turns(m, sl) ? Math.min(1, c.k + dt / D.spin) : Math.max(0, c.k - dt / SPIN.down);
      if (c.held && Math.floor(c.k * SPIN.steps) > Math.floor(was * SPIN.steps)) snd.spin(m, c.k);
      c.held = false;
    }
    if (G) (D.pulse ? pulses : animate)(m, w, sl, c, G, dt);
  }
};

export { heavyStep, kicked, spin, spun };
