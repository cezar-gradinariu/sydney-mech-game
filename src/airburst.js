// The shell of the Flak-Strike: it goes off beside whoever it was fired at, or at the end of its flight, and showers
// everybody near. The numbers are `burst` in WP and BURST in balance.js.
import { V, clamp, dice, lerp } from './core.js';
import { G } from './geography.js';
import { BURST, ROCKET, WATER } from './balance.js';
import { cast } from './collision.js';
import { hurt, inHead, waterBlast } from './damage.js';
import { hitSolid } from './demolition.js';
import { boom, emit, sparks } from './effects.js';
import { drones } from './ewar.js';
import { menders } from './menders.js';
import { setOff } from './mines.js';
import { snd } from './sound.js';
import { S, game, mechs, ours } from './state.js';
import { blastLamps } from './streets.js';
import { blastTrees } from './trees.js';

const way = V(0, 0, 0);
// everybody it can hurt, and what can still be hit on them
const foesOf = by => [...mechs, ...drones, ...menders].filter(m => m.alive && ours(m) !== ours(by));
const parts = m =>
  m.hs.filter(h => !m.arms?.[h.sec]?.off && !(m.boss && m.hp[h.sec] <= 0) && !(m.hp[h.sec] <= 0));

// how far along the next `len` metres it goes off: where it is as near as it gets to somebody. Nothing if it only flies on
const fuse = (s, len) => {
  let at = null;
  for (const m of foesOf(s.m)) {
    const wide = BURST.fuse + 14 * (m.K.sc ?? 1);
    if (m.p.distanceTo(s.p) > len + wide) continue;
    for (const h of parts(m)) {
      way.copy(h.w).sub(s.p);
      const t = way.dot(s.d);
      if (t < 0 || t > (at ?? len)) continue;
      if (Math.sqrt(Math.max(0, way.lengthSq() - t * t)) - h.r < BURST.fuse) at = t;
    }
  }
  return at;
};
// off it goes. q: what it hit head on, if anything, and that takes half of it
const burst = (s, q) => {
  const { p, m: by } = s;
  if (q) {
    hurt(q.m, q.h.sec, s.dmg * s.n * BURST.hit * inHead(q, by), by, q.h.head, s.gun);
    snd.clang(q.m);
  }
  for (const m of foesOf(by)) {
    const near = parts(m)
      .map(h => ({ h, d: h.w.distanceTo(p) - h.r }))
      .filter(({ d }) => d < BURST.far)
      .sort((a, b) => a.d - b.d);
    if (!near.length) continue;
    // a wall between them stops it
    way.copy(near[0].h.w).sub(p);
    const long = way.length();
    if (long > 1 && cast(p, way.divideScalar(long), long - near[0].h.r, true).hit) continue;
    const l = near.slice(0, BURST.wide),
      pieces = Math.round(s.n * (q?.m === m ? 1 - BURST.hit : 1));
    for (let i = 0; i < pieces; i++) {
      const { h, d } = l[(dice() * l.length) | 0];
      hurt(
        m,
        h.sec,
        s.dmg * lerp(1, BURST.least, clamp(d / BURST.far, 0, 1)) * (h.w.y < G.sea ? WATER.shell : 1),
        by,
        false,
        s.gun,
      );
    }
    if (by === game.me) S.hit = 0.2;
  }
  boom(p, BURST.size);
  // what it throws out, all ways
  for (let i = 0; i < 14; i++) emit(sparks, p.x, p.y, p.z, 46, 30, 0.16, 0.45, 0, 20);
  snd.burst(p);
  setOff(p, BURST.mines, by);
  blastTrees(p, s.dmg * s.n * 0.5, 'missile');
  blastLamps(p);
  waterBlast(p, s.dmg * s.n * WATER.missile, by, null, s.gun);
};
// a wall, a house or the ground stopped it
const land = (s, hit) => {
  if (hit.s) hitSolid(hit.s, s.dmg * s.n, s.d, s.m);
  // a step back from it, or it would be in the way of the pieces
  s.p.addScaledVector(s.d, -0.6);
  burst(s);
};

// what one rocket does to everybody near, but for whoever it hit
const scorch = (p, dmg, by, hit, how) => {
  for (const m of foesOf(by)) {
    if (m === hit) continue;
    let near = null,
      d = ROCKET.blast;
    for (const h of parts(m)) {
      const far = h.w.distanceTo(p) - h.r;
      if (far < d) {
        d = far;
        near = h;
      }
    }
    if (!near) continue;
    way.copy(near.w).sub(p);
    const long = way.length();
    if (long > 1 && cast(p, way.divideScalar(long), long - near.r, true).hit) continue;
    hurt(m, near.sec, dmg * ROCKET.share * (1 - clamp(d / ROCKET.blast, 0, 1)), by, false, how);
    if (by === game.me) S.hit = 0.2;
  }
};

export { burst, fuse, land, scorch };
