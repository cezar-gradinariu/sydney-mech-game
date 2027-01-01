// How the Harbour Bridge comes down. A section of the road takes its hangers with it, and the arch holds until too much is
// gone. Then its middle falls, piece by piece, and takes the rest of the road there along. Only what is close enough to
// its feet stays up. The numbers are SPAN.arch in balance.js.
import { R1, clamp, dice } from './core.js';
import { SPAN } from './balance.js';
import { enter, leave } from './collision.js';
import { STEEL, emit, fling, smoke } from './effects.js';
import { bridge, tear } from './harbourbridge.js';
import { drop, tumble } from './hazards.js';
import { snd } from './sound.js';
import { game, mechs, note } from './state.js';

// what falls next, and when
const next = [];
const unhook = i => {
  const k = bridge.hangers[i];
  if (k.dead) return;
  k.dead = true;
  // thin bars go over as they fall, and hurt nobody
  tumble(k.o, { spin: (dice() < 0.5 ? -1 : 1) * (0.5 + dice() * 0.3), hit: new Set(mechs), rest: 1 });
};
const buckle = (k, by) => {
  if (k.dead) return;
  const { arch, road } = bridge,
    first = arch.every(q => !q.dead),
    { i, o } = k,
    { x, y, z } = o.position;
  k.dead = true;
  for (const s of k.solids) {
    s.dead = true;
    leave(s);
    game.physics?.drop(s);
  }
  tumble(o, { spin: R1() * SPAN.arch.spin, rest: k.high * SPAN.arch.rest, big: 1 });
  unhook(i);
  next.push({ t: SPAN.arch.road, go: () => drop(road[i], by) });
  // on each side, whatever reaches out too far from the land goes as well, the nearest first
  const last = arch.length - 1,
    { stays } = SPAN.arch;
  if (first) {
    for (let j = i - 1, n = 1; j >= stays; j--, n++)
      next.push({ t: n * SPAN.arch.each, go: () => buckle(arch[j], by) });
    for (let j = i + 1, n = 1; j <= last - stays; j++, n++)
      next.push({ t: n * SPAN.arch.each, go: () => buckle(arch[j], by) });
    note('The arch is coming down');
  }
  for (let q = 0; q < 16; q++) emit(smoke, x + R1() * 22, y + R1() * 12, z + R1() * 22, 6, 1, 2, 2.4, 2.8);
  fling(o.position, 20, 12, 0.6, STEEL);
  snd.boom(o.position, 1.6);
  snd.crack(o.position);
  game.shake = Math.max(game.shake, clamp(1.1 - o.position.distanceTo(game.pos) / 420, 0, 0.8));
  tear();
};
// a section of the road has gone
const lostRoad = (k, by) => {
  if (k.b !== bridge?.b) return;
  const { arch, road } = bridge,
    gone = road.filter(q => q.dead),
    { holds, stays } = SPAN.arch;
  unhook(road.indexOf(k));
  tear();
  if (arch.some(q => q.dead)) return;
  if (gone.length === holds) snd.creak(k.o.position);
  if (gone.length <= holds) return;
  // it breaks above the middle of what is missing, but never at its feet
  const mid = gone.reduce((a, q) => a + road.indexOf(q), 0) / gone.length,
    i = clamp(Math.round(mid), stays, arch.length - 1 - stays);
  next.push({ t: SPAN.arch.wait, go: () => buckle(arch[i], by) });
};
const collapseStep = dt => {
  for (let i = next.length - 1; i >= 0; i--) if ((next[i].t -= dt) <= 0) next.splice(i, 1)[0].go();
};
// whole again, for a new game
const raise = () => {
  next.length = 0;
  if (!bridge) return;
  for (const k of [...bridge.arch, ...bridge.hangers]) {
    k.hp = k.full;
    if (!k.dead) continue;
    k.dead = false;
    k.o.position.copy(k.home[0]);
    k.o.quaternion.copy(k.home[1]);
    for (const s of k.solids) {
      s.dead = false;
      enter(s);
    }
  }
  tear();
};
if (bridge) for (const k of bridge.arch) k.fall = buckle;

export { collapseStep, lostRoad, raise };
