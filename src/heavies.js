// The guns with moving parts. The Caliber-Storm has to spin up before it fires, and the Flak-Strike kicks, and in the bay
// shows how it loads. The lenses of the pulse lasers glow before they fire. The Typhoon opens its doors, and counts its
// rockets. The Furnace glows and lets its heat out. The coils of a rail cannon glow after a shot. The box of the repair
// drones opens its lids. Here is how fast each one turns and how they move. Their shapes are in
// weapon-models.js, and the numbers are SPIN, PULSE, ROCKET, FLAME, ETCH, MENDER and `spin` in balance.js. What the shell of the
// Flak-Strike does is in airburst.js, and flames are in flamer.js.
import { V, clamp, dice } from './core.js';
import { ETCH, FLAME, MENDER, PULSE, ROCKET, SPIN, WP } from './balance.js';
import { emit, smoke } from './effects.js';
import { HOT } from './mechs.js';
import { model, play } from './model.js';
import { snd } from './sound.js';
import { loads } from './weapons.js';

const at = V(0, 0, 0);
// k: how fast it turns, up to 1. held: the trigger is. fired: shots since it last cooled. t: seconds since the last one
const state = (m, sl) => ((m.works ??= {})[sl] ??= { k: 0, held: false, fired: 0, t: 1e9, kick: 0 });
const turns = (m, sl) => !(m.off > 0) && !(m.jam?.[sl] > 0) && m.hp[sl] > 0 && m.alive;
// the trigger is held, or not. True once it is fast enough to fire
const spin = (m, w, sl, held) => {
  const c = state(m, sl);
  c.held = !!held && turns(m, sl) && !c.dry;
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

/* ---------- rockets ---------- */
// left: rockets in the tubes. dry: it has fired the last one, and waits for a full load. fill: part of the next one
const rockets = (m, w, sl) => {
  const c = state(m, sl);
  c.left ??= WP[w].cnt;
  return c;
};
// one of them leaves. Says which, and how long until the next one can
const launch = (m, w, sl) => {
  const c = rockets(m, w, sl),
    { cnt, gap } = WP[w],
    n = cnt - c.left;
  c.left--;
  c.fill = 0;
  c.dry = c.left <= 0;
  return { n, wait: c.dry ? Math.max(gap, loads(m, w, sl) - cnt * gap) : gap };
};
// the mouth of the n-th tube, in rows from the top left
const tube = (m, w, sl, n) => {
  const { across, apart } = ROCKET,
    { mz } = m.pods[sl] || m.arms[sl],
    x = ((n % across) - (across - 1) / 2) * apart;
  return mz.localToWorld(V(sl === 'LA' ? -x : x, (1 - Math.floor(n / across)) * apart, 0));
};
const refill = (m, w, sl, dt) => {
  const c = rockets(m, w, sl),
    { cnt } = WP[w];
  if (c.dry) {
    if (m.cd[sl] > 0) return;
    c.dry = false;
    c.left = cnt;
  } else if (c.left < cnt && c.t > ROCKET.lull) {
    c.fill += (dt * cnt) / loads(m, w, sl);
    if (c.fill < 1) return;
    c.fill = 0;
    c.left++;
  }
};

/* ---------- how it looks ---------- */
// a cloud out of each open vent
const steam = G => {
  for (const o of [G.by.vent1, G.by.vent2, G.by.vent3])
    if (dice() < 0.12) {
      o.getWorldPosition(at);
      emit(smoke, at.x, at.y, at.z, 0.6, 3, 0.35, 0.8, 1.2);
    }
};
// a pulse laser, or the light one: its lenses glow as it gets ready, each one flares when it fires, and all of it cools
const pulses = (m, w, sl, c, G, dt) => {
  const { barrel, ring } = G.by,
    { Vent, Reload } = model(G.bay ? `${w}-bay` : w).joints.moves,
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
  barrel.position.z = barrel.userData.home.z + c.kick * (WP[w].pulse ? PULSE.kick : PULSE.light);
  if (ring) ring.rotation.z = PULSE.turn * Math.max(...c.hot);
  // the vents have to be shut again before it fires
  const u = wait > 0 ? 0 : (c.t - (c.long ?? 0) - PULSE.rest) / Vent.time;
  if (wait > 0) c.long = c.t + wait;
  if (!c.fired) return;
  play(G, Vent, u, 1 - Math.exp(-dt * 25));
  if (u > 0.15 && u < 0.6) steam(G);
  if (u < 1.2) return;
  // and in the bay its power cell comes out
  if (G.bay && Reload) {
    const v = ((u - 1.2) * Vent.time) / Reload.time;
    play(G, Reload, v);
    if (v < 1) return;
  }
  play(G, Vent, 1);
  c.fired = 0;
};
// the Typhoon: its doors swing up one after the other, its tubes empty, and its louvres let out the exhaust
const racks = (m, w, sl, c, G, dt) => {
  const { by } = G,
    { cnt } = WP[w];
  for (const n of [1, 2, 3])
    by[`door${n}`].rotation.x = ROCKET.doors * clamp(c.k * 1.4 - (n - 1) * 0.2, 0, 1);
  // nobody sees them behind shut doors, but for the bay, where it can be taken apart
  for (let n = 0; n < cnt; n++) by[`rocket${n + 1}`].visible = (G.bay || c.k > 0) && n >= cnt - c.left;
  c.kick *= Math.exp(-dt * 16);
  G.home ??= G.g.position.z;
  G.g.position.z = G.home + c.kick * SPIN.kick;
  // open wide for a moment after the last one
  const airs = c.dry && c.t < 1.5;
  c.airs = clamp((c.airs ?? 0) + (airs ? dt * 6 : -dt * 2.5), 0, 1);
  for (const n of [1, 2, 3]) by[`vent${n}`].rotation.x = -Math.max(c.kick * 0.5, c.airs);
  if (airs && c.t > 0.1) steam(G);
  if (!G.bay) return;
  const { Reload } = model(`${w}-bay`).joints.moves;
  if (c.dry || c.loading) play(G, Reload, c.dry ? (c.t - 1.2) / Reload.time : 1);
  c.loading = c.dry;
};
// the Furnace: its prongs snap in and it shakes for as long as it burns. Then it lets the heat out, and in the bay it is
// filled up again as well
const burner = (m, w, sl, c, G, dt) => {
  const { by, bay } = G,
    { Ignite, Burn, Stop, Vent, Refuel } = model(bay ? `${w}-bay` : w).joints.moves,
    burns = c.t < WP[w].cd * 2.5;
  c.glow = clamp((c.glow ?? 0) + (burns ? dt / FLAME.hot : -dt / FLAME.cool), 0, 1);
  // the inside of the nozzle, from red to white
  for (const o of by.liner.children) {
    o.userData.cold ??= o.material;
    o.material = c.glow > 0.12 ? HOT[Math.min(3, (c.glow * 4) | 0)] : o.userData.cold;
  }
  if (burns) {
    c.lit = (c.lit ?? 0) + dt;
    c.out = 0;
    if (c.lit < Ignite.time) play(G, Ignite, c.lit / Ignite.time);
    else play(G, Burn, ((c.lit - Ignite.time) % Burn.time) / Burn.time);
    return;
  }
  if (!c.lit) return;
  const was = c.out,
    vents = c.fired >= FLAME.vent,
    from = Stop.time + FLAME.rest,
    until = vents ? from + Vent.time : Stop.time,
    fills = bay && vents;
  c.out += dt;
  if (was < Stop.time) play(G, Stop, c.out / Stop.time);
  if (vents && c.out > from && was < until) {
    play(G, Vent, (c.out - from) / Vent.time);
    if (c.out > from + 0.3 && c.out < until - 0.5) steam(G);
  }
  if (fills && c.out > until) {
    const u = (c.out - until) / Refuel.time;
    play(G, Refuel, u);
    // with the cover up you can see the pump
    by.cover.rotation.x = FLAME.lid * clamp(Math.min(u, 1 - u) * 6, 0, 1);
  }
  if (c.out < (fills ? until + Refuel.time : until)) return;
  c.lit = c.fired = 0;
};
// the box of the repair drones: its lids open one after the other, and shut again once the drones are out. In the bay the
// drones only come up for a look, and then you see behind the service door
const lids = (m, w, sl, c, G) => {
  if (!c.fired) return;
  const { Open, Close } = model(w).joints.moves,
    { open, gap, shut, show, lift } = MENDER,
    out = open + WP[w].cnt * gap,
    until = out + (G.bay ? show : shut);
  if (c.t < until) play(G, Open, c.t / Open.time);
  else play(G, Close, (c.t - until) / Close.time);
  G.stowed?.forEach((d, i) => {
    const up = clamp((c.t - open - i * gap) / 0.6, 0, 1),
      down = clamp((until - 0.2 - c.t) / 0.6, 0, 1);
    d.position.y = lift * Math.min(up, down) ** 2 * (3 - 2 * Math.min(up, down));
  });
  const rests = c.t - until - Close.time;
  if (rests < 0) return;
  if (G.bay) {
    const { Service } = model(`${w}-bay`).joints.moves;
    play(G, Service, rests / Service.time);
    if (rests < Service.time) return;
  }
  c.fired = 0;
};
// a rail cannon: it kicks, its coils cool one after the other from the muzzle back, its vents open, and in the bay you see
// the next slug go in. w: the ordinary one, if this is a rare one made from it
const rails = (m, w, sl, c, G, dt) => {
  if (!c.fired) return;
  const { Fire, Vent } = model(w).joints.moves,
    { Reload } = model(`${w}-bay`).joints.moves,
    rests = c.t - Fire.time,
    long = Math.max(Vent.time, ETCH.cool, G.bay ? Reload.time : 0);
  for (const n of [1, 2, 3]) {
    const h = 1 - c.t / (ETCH.cool - (n - 1) * ETCH.apart);
    for (const o of G.by[`coil${n}`].children) {
      if (!o.userData.coil) continue;
      o.userData.cold ??= o.material;
      o.material = h > 0 ? HOT[Math.min(3, (h * 4) | 0)] : o.userData.cold;
    }
  }
  play(G, Fire, Math.min(1, c.t / Fire.time));
  if (rests < 0) return;
  play(G, Vent, rests / Vent.time, 1 - Math.exp(-dt * 25));
  if (rests > Vent.time * 0.15 && rests < Vent.time * 0.6) steam(G);
  if (G.bay) play(G, Reload, rests / Reload.time);
  if (rests < long) return;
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
      // and a rare one moves like the ordinary one
      D = WP[w],
      like = D?.of ?? w,
      G = m.moulds?.[sl]?.w === like ? m.moulds[sl] : null;
    if (!G && !D?.spin) continue;
    const c = state(m, sl);
    c.t += dt;
    if (D.spin) {
      const was = c.k;
      // whoever sets it going has to keep hold of it
      c.k =
        c.held && turns(m, sl)
          ? Math.min(1, c.k + dt / D.spin)
          : Math.max(0, c.k - dt / (D.gap ? ROCKET.down : SPIN.down));
      if (D.gap) {
        if (c.k > 0 !== was > 0) snd.doors(m);
      } else if (c.held && Math.floor(c.k * SPIN.steps) > Math.floor(was * SPIN.steps)) snd.spin(m, c.k);
      c.held = false;
    }
    if (D.gap) refill(m, w, sl, dt);
    if (G)
      (D.uses
        ? lids
        : D.rail
          ? rails
          : D.ty === 'laser'
            ? pulses
            : D.gap
              ? racks
              : D.ty === 'fire'
                ? burner
                : animate)(m, like, sl, c, G, dt);
  }
};

export { heavyStep, kicked, launch, rockets, spin, spun, tube };
