// The flames of the Furnace: each lick flies a short way, burns what it meets and heats up whoever stands in it. The numbers
// are `furnace` in WP and FLAME in balance.js, and heavies.js moves the gun itself.
import { clamp, dice } from './core.js';
import { FLAME, WP } from './balance.js';
import { cast } from './collision.js';
import { hurt, struck } from './damage.js';
import { hitSolid } from './demolition.js';
import { G } from './geography.js';
import { emit, inWater, puff, soot, spray } from './effects.js';
import { snd } from './sound.js';
import { S, game, note, ours } from './state.js';
import { hitTree, inWay } from './trees.js';
import { heatUp } from './weapons.js';

const flames = [];
// one lick leaves the nozzle at `p`
// D: the gun, since a rare one reaches further
const lick = (m, p, d, k, D = WP.furnace, gun = 'furnace') => {
  // under water there is only steam
  if (inWater(p) && p.y < G.sea) {
    emit(spray, p.x + d.x, p.y + d.y, p.z + d.z, 3, 5, 0.9, 0.8, 1.5);
    return;
  }
  flames.push({
    p,
    d,
    v: D.v,
    m,
    gun,
    dmg: D.dmg * k,
    hot: D.hot * k,
    far: D.far ?? FLAME.far,
    r: 0,
    gap: 0,
  });
};
const warm = (s, m) => {
  // giants, turrets and drones don't overheat, and nor does whoever has shut down already
  if (m.boss || m.K.fixed || !(m.heat >= 0) || m.off > 0) return;
  const h = s.hot * clamp(55 / m.K.t, ...FLAME.weigh);
  if (ours(m)) {
    m.heat = Math.max(m.heat, Math.min(FLAME.ours, m.heat + h));
    if (m === game.me && game.noteTime <= 0) note('Flames: your heat is rising');
    return;
  }
  heatUp(m, h);
  if (m.off > 0 && s.m === game.me) note(`${m.K.name}: overheated`);
};
const flameStep = dt => {
  for (let i = flames.length - 1; i >= 0; i--) {
    const s = flames[i],
      len = Math.min(s.v * dt, s.far - s.r),
      h = cast(s.p, s.d, len),
      tr = inWay(s.p, s.d, h.t, 0);
    if (tr) Object.assign(h, { t: tr.t, hit: { tree: tr.tree } });
    const q = struck(s.p, s.d, h, s.m),
      t = q ? q.t : h.t;
    // by distance, so that a slow computer sees the same flames
    for (; s.gap < t; s.gap += FLAME.gap) puff(s.p.clone().addScaledVector(s.d, s.gap), s.d, s.r + s.gap);
    s.gap -= t;
    s.p.addScaledVector(s.d, t);
    s.r += t;
    if (q?.wet || (!q && h.hit?.water)) emit(spray, s.p.x, G.sea + 0.5, s.p.z, 2, 5, 1, 0.9, 2);
    else if (q) {
      hurt(q.m, q.h.sec, s.dmg, s.m, q.h.head, s.gun);
      warm(s, q.m);
      if (s.m === game.me) S.hit = 0.2;
    } else if (h.hit) {
      hitSolid(h.hit.s, s.dmg, s.d, s.m);
      if (h.hit.tree) hitTree(h.hit.tree, s.dmg, s.d, 'fire');
    }
    if (!q && !h.hit && s.r < s.far - 0.01) continue;
    // where it ends it curls up, and leaves some soot
    if (q || h.hit) puff(s.p, s.d.clone().set(0, 0.3, 0), s.r + 12);
    if (dice() < 0.25) emit(soot, s.p.x, s.p.y + 1, s.p.z, 2, 6, 0.8, 1.2, 1.4);
    flames.splice(i, 1);
  }
};

export { flameStep, flames, lick };
