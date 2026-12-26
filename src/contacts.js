// Who can see whom. A mech behind a hill, a building or enough leaves is out of sight: it is tracked for a while, then
// lost.
import { V } from './core.js';
import { S, game, mechs, note } from './state.js';
import { MOD, SIGHT } from './balance.js';
import { cast } from './collision.js';
import { mySight } from './weather.js';
import { kit, leafy, trackTime } from './kit.js';
import { veil } from './trees.js';

const d = V(0, 0, 0);
// nothing solid between two mechs, and few enough leaves
const clearTo = (a, b, range) => {
  d.copy(b.hs[0].w).sub(a.hs[0].w);
  const l = d.length();
  if (l >= range) return false;
  const most = leafy(a);
  return veil(a.hs[0].w, b.hs[0].w, most) < most && cast(a.hs[0].w, d.normalize(), l - 3, true).t >= l - 3.1;
};
// a rough idea of where they are, for when you have lost them all: x, z, radius, seconds left
const hint = { x: 0, z: 0, r: 0, t: 0 };
const guess = m => {
  const a = Math.random() * 6.283,
    r = Math.random() * SIGHT.hintSize * 0.7;
  Object.assign(hint, {
    x: m.p.x + Math.cos(a) * r,
    z: m.p.z + Math.sin(a) * r,
    r: SIGHT.hintSize,
    t: SIGHT.hintFor,
  });
};
let tick = 0,
  blind = 0;
const contactStep = dt => {
  hint.t -= dt;
  tick -= dt;
  const look = tick < 0;
  if (look) tick = 0.2;
  const feel = kit(game.me, 'scanner');
  let known = 0,
    near = null,
    lost = null;
  for (const m of mechs) {
    if (m === game.me || !m.alive) continue;
    if (look)
      m.seen = clearTo(game.me, m, mySight()) || (feel > 0 && m.p.distanceTo(game.pos) < MOD.scanner.range);
    const was = m.track > 0;
    if (m.seen) m.track = trackTime(game.me);
    else if (was && (m.track -= dt) <= 0) lost = m;
    if (m.track > 0) known++;
    if (!m.K.fixed && (!near || m.p.distanceTo(game.pos) < near.p.distanceTo(game.pos))) near = m;
  }
  if (lost && S.mode === 'play') note(`Lost ${lost.K.name}`);
  blind = known ? 0 : blind + dt;
  if (near && blind > SIGHT.hint) {
    blind = 0;
    guess(near);
  }
};
const known = m => m.alive && m.track > 0;

export { clearTo, contactStep, guess, hint, known };
