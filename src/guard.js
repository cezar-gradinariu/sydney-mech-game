// Missions about keeping something standing: the Harbour Bridge, or a town. Raiders go for it, and how much is left.
import { V } from './core.js';
import { GUARD } from './balance.js';
import { MAP } from './maps.js';
import { S, foes, note } from './state.js';
import { solids } from './geometry.js';
import { spans } from './works.js';
import { say } from './radio.js';
import { strength } from './squad.js';
import { lines } from './missions.js';
import { waveAims, waveStep } from './waves.js';

// a piece of it as something to shoot at: enough of a mech for a pilot to aim at it. `k` holds what is left of it, and
// `at` is the solid that shots have to hit
const target = (k, at, x, y, z) => ({
  k,
  at,
  span: true,
  p: V(x, 0, z),
  hs: [{ w: V(x, y, z), sec: 'CT' }],
  hp: {},
  K: { t: 0, sc: 1 },
  v: 0,
  yaw: 0,
  get alive() {
    return !k.dead;
  },
});
const KINDS = {
  bridge: {
    n: 'bridge',
    of: 'spans',
    pieces: () =>
      spans[0].secs
        .filter(k => k.full)
        .map(k => {
          const { x, y, z } = k.o.position;
          // just under the deck, or the deck would hide it from anybody below
          return target(k, k.solids[0], x, y - 5, z);
        }),
    first: "They're after the bridge. Keep them off it.",
    // long enough to see the arch come down
    watch: GUARD.watch,
    down: 'There goes a piece of the bridge! Get them off it!',
    last: 'One more span and the bridge is finished!',
    note: left => (left ? `Span down. ${left} left` : 'The bridge is lost'),
  },
  town: {
    n: 'town',
    of: 'houses',
    pieces: () =>
      solids
        // a house far out on its own isn't part of it
        .filter(s => s.kind === 'h' && Math.hypot(s.x - MAP.huts[0], s.z - MAP.huts[1]) < GUARD.wide)
        .map((s, i, all) => {
          s.hp = s.full = Math.min(GUARD.house, GUARD.whole / all.length);
          s.firm = true;
          return Object.assign(target(s, s, s.x, s.y1 - s.h * 0.4, s.z), { wide: 14 });
        }),
    first: "They're after the town. Get between them!",
    watch: 3,
    down: "That's a house gone! Get them oot of there!",
    last: 'One more house and the town is finished!',
    note: left => (left ? `House destroyed. ${left} left` : 'The town is lost'),
  },
};
let G = null;
const standing = () => G.marks.filter(q => q.alive).length;
const guardStep = (dt, kind) => {
  if (!G) {
    const marks = KINDS[kind].pieces();
    G = { ...KINDS[kind], marks, least: Math.ceil(marks.length * GUARD.least), wave: 0, gone: 0 };
  }
  // they have work to do, so they come straight on
  waveStep(dt, ['front', 'pincer']);
  if (S.wave !== G.wave) {
    G.wave = S.wave;
    // some of each wave go for it, and the rest for you
    const some = foes().filter(m => !m.rival),
      { marks } = G;
    if (S.wave)
      some.slice(0, Math.ceil((some.length * GUARD.share) / strength() ** GUARD.crowd)).forEach(m => {
        m.ai.prey = () => marks;
      });
    if (S.wave === 1) say('ctl', G.first, 2, 'guard', 5, 14);
  }
  const gone = G.marks.length - standing();
  if (gone === G.gone) return;
  G.gone = gone;
  const left = standing() - G.least;
  note(G.note(left < 0 ? 0 : standing()));
  if (S.fin) return;
  if (left < 0) {
    S.failed = true;
    S.fin = G.watch;
  } else say('ctl', left < 1 ? G.last : G.down, left < 1 ? 3 : 2, 'gone', 1);
};
const clearGuard = () => {
  G = null;
};
const guardWords = left =>
  G && [
    `${G.n === 'town' ? 'Town' : 'Bridge'}: ${standing()} of ${G.marks.length} ${G.of}, wave ${Math.max(1, S.wave)} of ${lines().length}`,
    left.length
      ? `${left.length} hostile${left.length > 1 ? 's' : ''}, ${left.filter(m => m.ai?.foe?.span).length} on the ${G.n}`
      : S.wave
        ? 'Area clear'
        : 'Contacts closing',
  ];
const guardAims = () => {
  if (!G) return [];
  const n = standing();
  return [
    ...waveAims(),
    [`Keep ${G.least} of ${G.marks.length} ${G.of} standing: ${n} left`, n < G.least ? 'lost' : 'keep'],
    [`Don’t lose any ${G.of}`, n < G.marks.length ? 'lost' : 'keep', 'also'],
  ];
};
// pieces under fire, in the colour of warnings
const guardMap = (mc, X, Y, cx, cy) => {
  if (!G) return;
  mc.strokeStyle = '#cf4d76';
  for (const { k, alive } of G.marks) {
    if (!alive) continue;
    const hit = k.hp < k.full * 0.7;
    if (k.b) {
      if (!hit) continue;
      const P = s => [X(k.b.at[0] + k.b.dir[0] * s), Y(k.b.at[1] + k.b.dir[1] * s)];
      mc.lineWidth = 7;
      mc.beginPath();
      mc.moveTo(...P(k.s0));
      mc.lineTo(...P(k.s1));
      mc.stroke();
    } else {
      mc.fillStyle = hit ? '#cf4d76' : '#4c7657';
      mc.fillRect(cx(k.x) - 7, cy(k.z) - 7, 14, 14);
    }
  }
};
const guardTale = () => (G ? `${standing()} of ${G.marks.length} ${G.of} are standing.` : '');

export { guardAims, clearGuard, guardMap, guardStep, guardTale, guardWords, target };
