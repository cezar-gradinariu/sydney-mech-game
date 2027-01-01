// What the parts inside your mech do. Most enemies carry none, so for them nothing here changes anything.
import {
  AIM,
  CLASSES,
  CREW,
  HEAT,
  KIND,
  LOCK,
  MOD,
  SIGHT,
  SIZES,
  SPINE,
  THRUST,
  WP,
  sizeOf,
} from './balance.js';
import { clamp } from './core.js';
import { trait } from './traits.js';

// where a mech has something to fight with: its mounts, and what is built in. In the order of the keys
const mounts = K =>
  K.built ? ['RA', 'LA', 'CT', 'LT', 'RT'].filter(s => K.slots.includes(s) || K.built[s]) : K.slots;
// how many of an extra still work: those in sections that haven't been lost
const kit = (m, x) => {
  let n = 0;
  for (const s in m.mod || {}) if (m.hp[s] === undefined || m.hp[s] > 0) n += m.mod[s][x] || 0;
  return n;
};
// the sight in its head, and what it is worth: see MOD. One without any has none of it
const EYES = Object.keys(MOD).filter(x => MOD[x].eye),
  glass = m => MOD[EYES.find(x => kit(m, x))] ?? {};
// heat a second, made and shed, before the weather and the water. run: 0 standing, 1 flat out. warm: what else makes heat
const heatFlow = (K, engine, sinks, run, warm = 0) => ({
  make: engine.heat * (HEAT.idle + (1 - HEAT.idle) * clamp(run, 0, 1)) + warm,
  shed: HEAT.hull * (K.cool || 1) + sinks * MOD.sink.cool,
});

// its jump jets: lift and burn as shares of what it was drawn with, and hot, heat a second of thrust. No lift, no jump.
// Each leg holds half of them, and loses them with itself. Those of a mech that isn't yours are part of it
const FLIES = Object.keys(MOD).filter(x => MOD[x].jump);
const jets = m => {
  const K = m.K,
    J = { lift: 0, burn: 0, hot: 0 };
  if (K.jv === 0) return J;
  if (!K.room) return { lift: 1, burn: 1, hot: THRUST.heat[SIZES.indexOf(sizeOf(K.t))] };
  let n = 0;
  for (const s of ['LL', 'RL']) {
    const x = !(m.hp[s] <= 0) && FLIES.find(q => m.mod?.[s]?.[q]);
    if (!x) continue;
    n++;
    J.lift += MOD[x].lift / 2;
    J.burn += MOD[x].burn;
    J.hot += MOD[x].hot / 2;
  }
  const more = kit(m, 'jets');
  J.lift *= 1 + more * MOD.jets.lift;
  J.burn *= (1 + more * MOD.jets.burn) / (n || 1);
  return J;
};
// whether a pilot would jump now. must: however hot it is, because there is no other way out
const canJump = (m, fuel, must) => m.fuel > fuel && (must || m.heat < THRUST.wise) && jets(m).lift > 0;

// how far shots stray, in radians. run: 0 standing, 1 flat out
// o: whoever it is for, if anybody
const stray = (m, run, air, o) =>
  (AIM.still * (kit(m, 'computer') ? MOD.computer.still : 1) +
    (air ? AIM.air : AIM.run * clamp(run, 0, 1)) * (kit(m, 'gyro') ? MOD.gyro.move : 1)) *
  // down on its legs, the Black Rock hardly moves
  (m.spine?.brace >= 1 ? SPINE.steady : 1) *
  // the better you know the mech
  (1 - (m.knows ?? 0) * CREW.know.aim) *
  trait(m, 'stray', { o });
// metres of leaves it can see through, seconds to lock missiles, and seconds a lost enemy stays on the map
const leafy = m => SIGHT.leaves * (kit(m, 'optics') ? MOD.optics.leaves : 1),
  lockTime = m =>
    LOCK.time * (kit(m, 'computer') ? MOD.computer.lock : 1) * (m.proto?.lock ?? 1) * trait(m, 'lock'),
  trackTime = m => SIGHT.track * (kit(m, 'scanner') ? MOD.scanner.track : 1);

// the longest reach among working weapons decides how far you can zoom
const reach = m =>
  Math.max(
    1,
    ...mounts(m.K)
      .filter(s => !(m.hp[s] <= 0))
      .map(s => WP[m.K.built?.[s] ?? m.sl[s]]?.zoom || 1),
  ) +
  (m.K.zoom ?? 0) +
  (glass(m).zoom ?? 0);

// what a mech is called for its weight
const classOf = k => CLASSES.find(c => KIND[k].t <= c.to);

export { canJump, classOf, glass, heatFlow, jets, kit, leafy, lockTime, mounts, reach, stray, trackTime };
