// Who can see whom. A mech behind a hill, a building or enough leaves is out of sight: it is tracked for a while, then
// lost.
import { V, dice, wrap } from './core.js';
import { S, aim, game, mechs, note, ours } from './state.js';
import { MOD, SIGHT } from './balance.js';
import { cast } from './collision.js';
import { jetted, mySight } from './weather.js';
import { glass, kit, leafy, trackTime } from './kit.js';
import { veil } from './trees.js';
import { smoked } from './screens.js';
import { faint, loud, overhead } from './ewar.js';
import { scoutSees } from './orders.js';
import { trait } from './traits.js';

const d = V(0, 0, 0);
// nothing solid between two mechs, and few enough leaves
const clearTo = (a, b, range) => {
  d.copy(b.hs[0].w).sub(a.hs[0].w);
  const l = d.length();
  if (l >= range || smoked(a, a.hs[0].w, b.hs[0].w)) return false;
  const most = leafy(a),
    // a house stops the look at its own middle
    far = l - (b.wide ?? 3);
  return veil(a.hs[0].w, b.hs[0].w, most) < most && cast(a.hs[0].w, d.normalize(), far, true).t >= far - 0.1;
};
// a rough idea of where they are, for when you have lost them all: x, z, radius, seconds left
const hint = { x: 0, z: 0, r: 0, t: 0 };
const guess = m => {
  const a = dice() * 6.283,
    r = dice() * SIGHT.hintSize * 0.7;
  Object.assign(hint, {
    x: m.p.x + Math.cos(a) * r,
    z: m.p.z + Math.sin(a) * r,
    r: SIGHT.hintSize,
    t: SIGHT.hintFor,
  });
};
// zoomed in, a scope reaches further, for what you look at
const scoped = m =>
  game.zoom > 1 &&
  Math.abs(wrap(Math.atan2(game.pos.x - m.p.x, game.pos.z - m.p.z) - aim.y)) < SIGHT.scope / game.zoom
    ? (glass(game.me).far ?? 1)
    : 1;
// shut down by heat, you see nothing: no contacts, no lock, no map
const sightless = () => game.me.off > 0;
let tick = 0,
  blind = 0;
const contactStep = dt => {
  hint.t -= dt;
  tick -= dt;
  const look = tick < 0;
  if (look) tick = 0.2;
  const dark = sightless(),
    feel = kit(game.me, 'scanner');
  let known = 0,
    near = null,
    lost = null;
  for (const m of mechs) {
    if (ours(m) || !m.alive) continue;
    if (look)
      m.seen =
        !dark &&
        (clearTo(
          game.me,
          m,
          mySight() * trait(game.me, 'sees') * scoped(m) * (m.boss ? 1.4 : 1) * faint(m) * jetted(game.me, m),
        ) ||
          (feel > 0 && m.p.distanceTo(game.pos) < MOD.scanner.range));
    if (look) m.above = !dark && overhead(m);
    if (look) m.scouted = !dark && scoutSees(m);
    const was = m.track > 0;
    // what the squad sees, and a drone, you know about too. A jammer gives itself away
    if (
      m.seen ||
      m.above ||
      m.scouted ||
      (!dark && loud(m)) ||
      mechs.some(o => o.ally && o.alive && o.ai.see && o.ai.foe === m)
    )
      m.track = trackTime(game.me);
    else if (was && (m.track -= dt) <= 0) lost = m;
    if (m.track > 0) known++;
    if (!m.K.fixed && (!near || m.p.distanceTo(game.pos) < near.p.distanceTo(game.pos))) near = m;
  }
  if (lost && !dark && S.mode === 'play') note(`Lost ${lost.K.name}`);
  blind = known ? 0 : blind + dt;
  if (near && blind > SIGHT.hint) {
    blind = 0;
    guess(near);
  }
};
const known = m => m.alive && m.track > 0 && !sightless();

export { clearTo, contactStep, guess, hint, known, sightless };
