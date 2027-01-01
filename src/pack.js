// How your squad takes on a giant. They stand round it out of its reach, arrive together, shoot at what is nearly off
// already, get away from what is about to come down on them, and drop back when they are badly hurt. One with a claw goes
// in when the giant has just stamped. The numbers are PACK in balance.js.
import { clamp, wrap } from './core.js';
import { canJump } from './kit.js';
import { PACK, PILOT } from './balance.js';
import { S, game, mechs } from './state.js';
import { shells } from './shells.js';

const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
// what is left of one, from 0 to 1
const left = m => Math.min(m.hp.CT / m.max.CT, sum(m.hp) / sum(m.max));
const off = (a, b) => Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z);
// how far its quick guns get, those that are still on. Whoever it is looking at stays beyond that
const quick = (b, g) => !b.boss.high && g?.every < PACK.quick;
const guns = b => Object.values(b.boss.guns ?? {}).some(g => quick(b, g));
const bite = b =>
  Math.max(
    0,
    ...Object.entries(b.boss.guns ?? {})
      .filter(([s, g]) => b.hp[s] > 0 && quick(b, g))
      .map(([, g]) => g.far),
  );
const clawed = m => !!m.K.built?.LA;
// how far off it can stand and still shoot. One with a claw was fitted to fight from close by, but has guns as well
const shoots = m =>
  clawed(m)
    ? Math.max(0, ...Object.values(m.sl).map(w => (w === m.K.built.LA ? 0 : (PILOT.range[w] ?? 0)))) *
      PACK.guns
    : m.fit.range;
const team = () => mechs.filter(m => m.ally && m.alive);
// how far its feet, claws, jaws and tail get
const reach = b =>
  Math.max(
    b.boss.stomp?.far ?? 0,
    b.boss.maul?.reach ?? 0,
    b.boss.burrow?.far ?? 0,
    (b.boss.wheel?.reach ?? 0) + 12,
    b.boss.bomb && !b.boss.sling ? 30 : 0,
  ) + PACK.room;
// something heavy is about to land near `m`: where from
const danger = (m, b) => {
  const s = shells.find(q => q.t < PACK.shell.time && Math.hypot(q.x - m.p.x, q.z - m.p.z) < PACK.shell.near);
  if (s) return [s.x, s.z];
  if ((b.stamp != null || b.feat || b.lunge != null || b.dig === 'warn') && off(m, b) < reach(b) + 10)
    return [b.p.x, b.p.z];
  return null;
};
// its great gun has picked somebody, and draws a line to where they are
const marked = (m, b) => (b.charge != null || b.dash > 0) && b.ai.foe === m && !b.down;
// where it wants to stand, or null if this is no fight with a giant
const packGoal = m => {
  const b = m.ai.foe;
  if (!b?.boss || !b.alive || !(m.ai.mem > 0)) return null;
  const run = danger(m, b),
    A = m.ai,
    d = off(m, b),
    way = Math.atan2(m.p.x - b.p.x, m.p.z - b.p.z);
  if (run) {
    const a = Math.atan2(m.p.x - run[0], m.p.z - run[1]);
    if (b.stamp != null && d < reach(b) && canJump(m, 0.4, true)) A.jump = 0.6;
    return [m.p.x + Math.sin(a) * 60, m.p.z + Math.cos(a) * 60];
  }
  if (marked(m, b)) {
    const a = way + (A.side || 1) * 1.5;
    return [m.p.x + Math.sin(a) * 50, m.p.z + Math.cos(a) * 50];
  }
  // you are too far from it: they stay with you
  const you = off(game.me, b);
  if (you > PACK.leash) return null;
  const safe = reach(b),
    l = team().sort((p, q) => p.ally - q.ally),
    n = l.length,
    i = l.indexOf(m),
    // against quick guns they stand further apart, and go sooner
    q = +guns(b),
    sore = left(m) < PACK.sore[q],
    armed = !b.down && bite(b) > 0,
    // whoever has a claw waits for its moment, unless there is nothing to be afraid of any more
    now = b.down || (!armed && (b.weld || b.cd.stomp > PACK.moment || b.cd.maul > PACK.moment));
  if (clawed(m) && !sore && now) return [b.p.x, b.p.z];
  const want = clawed(m) && !armed ? safe : clamp(shoots(m) * 0.85, safe, PACK.far),
    // they share out the ground on both sides of yours
    side = i % 2 ? -1 : 1,
    a = Math.atan2(game.pos.x - b.p.x, game.pos.z - b.p.z) + side * ((i >> 1) + 1) * PACK.apart[q],
    // nobody goes in before the others are there, but they don't wait for ever
    late = l.some(o => o !== m && left(o) >= PACK.sore[q] && off(o, b) > want + PACK.wait * 2),
    since = (A.pack ??= game.time),
    // the one it is after draws it along and gives the others time. On to the next, and that one does the same
    drawn = armed && b.ai.foe === m && b.ai.see && left(m) < PACK.tired,
    r = sore
      ? Math.max(want * 1.4, safe + 90, armed ? bite(b) + PACK.clear : 0)
      : drawn
        ? Math.max(want, bite(b) + PACK.clear)
        : late && game.time - since < PACK.most
          ? want + PACK.wait
          : want,
    // round it, not through it
    turn = clamp(wrap(a - way), -0.6, 0.6);
  return [b.p.x + Math.sin(way + turn) * r, b.p.z + Math.cos(way + turn) * r];
};
// whoever they are after, nobody runs past a giant's feet to get there: the same spot, moved out of its way
const packClear = (m, [x, z]) => {
  const b = S.boss?.m;
  if (!b?.alive || b.boss.high || b.down || b === m.ai.foe) return [x, z];
  const r = reach(b) + PACK.berth * (bite(b) > 0 ? 3 : 1),
    d = Math.hypot(x - b.p.x, z - b.p.z);
  if (d >= r) return [x, z];
  const a = Math.atan2(m.p.x - b.p.x, m.p.z - b.p.z);
  return [b.p.x + Math.sin(a) * r, b.p.z + Math.cos(a) * r];
};
// the part they all shoot at: the one that has the least left, guns before legs
const packPart = b =>
  Object.keys(b.boss.parts)
    .filter(s => s !== 'CT' && b.hp[s] > 0)
    .map(s => [
      b.hp[s] / b.max[s] +
        (b.boss.parts[s].leg ? PACK.legs : 0) -
        (quick(b, b.boss.guns?.[s]) ? PACK.first : 0),
      s,
    ])
    .sort((p, q) => p[0] - q[0])[0]?.[1];
const packing = m => !!(m.ally && m.ai?.foe?.boss && S.boss);

export { packClear, packGoal, packPart, packing, reach as reachOf };
