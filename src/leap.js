// How a mech jumps that came with moves of its own for it: its feet stay down until its legs are straight, then it folds
// them, reaches for the ground and sinks deep into its knees. What the legs do with it, pose() in mechs.js says.
import { clamp, lerp } from './core.js';
import { KICK, LEAP } from './balance.js';
import { model } from './model.js';

// one moment of a move, `t` seconds into it: how far ahead of its hip a foot is, how far below it, how far its toes hang,
// how far the mech leans forward, and how high its hips are
const moment = ({ l, time }, t) => {
  const k = clamp(t / time, 0, 1) * (l.length - 1),
    i = Math.min(k | 0, l.length - 2);
  return l[i].map((n, a) => lerp(n, l[i + 1][a], k - i));
};
// seconds into the last move at which its feet are on the ground
const touch = ({ l, time }) => (l.findIndex(q => q[4] < 0) / (l.length - 1)) * time;
// what its legs and its back do now, or nothing for a mech that jumps like the others. sink: how much lower its hips are.
// foot: where its feet are while it is in the air
const leap = (m, dt) => {
  const J = model(m.kind).joints.leap;
  if (!J) return null;
  const q = (m.spring ??= { t: 0, down: 1e3, hard: 0, air: false, lean: 0 }),
    from = (q.touch ??= touch(J.land)),
    was = q.air;
  q.air = m.air;
  // it goes feet first at whoever it comes down on (strike.js)
  q.boots = lerp(q.boots ?? 0, m.boots ? 1 : 0, dt ? 1 - Math.exp(-dt * LEAP.ease) : 1);
  let sink = 0,
    lean = 0,
    foot = null;
  if (m.air) {
    q.t = was ? q.t + dt : 0;
    const [a, b] = LEAP.fold,
      // folded, it sways to and fro
      over = Math.max(0, q.t - a) % (2 * (b - a)),
      high = Math.max(0, m.p.y - (m.g ?? 0)) / m.K.sc,
      near = m.vy < 0 ? clamp(1 - high / LEAP.reach, 0, 1) : 0,
      end = moment(J.land, from);
    foot = moment(J.air, q.t < a ? q.t : a + Math.min(over, 2 * (b - a) - over)).map((n, i) =>
      lerp(n, end[i], near),
    );
    foot[0] += KICK.out * q.boots;
    foot[1] -= q.boots;
    lean = foot[3] - 0.35 * q.boots;
    // how far it is from standing to hanging
    foot.free = clamp(high / LEAP.free, 0, 1);
    foot.high = high;
  } else {
    if (was) Object.assign(q, { down: 0, hard: clamp(m.land || 0, LEAP.least, 1) });
    else q.down += dt;
    if (from + q.down < J.land.time) {
      const l = moment(J.land, from + q.down);
      sink = Math.min(0, l[4]) * LEAP.sink * q.hard;
      lean = l[3] * q.hard;
    } else q.down = 1e3;
  }
  q.lean += (lean * LEAP.lean - q.lean) * (dt ? 1 - Math.exp(-dt * LEAP.ease) : 1);
  return { foot, sink, lean: q.lean, lands: q.down < 1e3 };
};

export { leap };
