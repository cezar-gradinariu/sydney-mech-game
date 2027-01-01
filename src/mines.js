// Mines on broken ground. They feel your feet and nobody else's: whoever laid them knows where they are, and your squad
// has been told. A blast doesn't ask whose legs are near it.
import { dice } from './core.js';
import * as T from 'three';
import { FRONT, MINE } from './balance.js';
import { MAP } from './maps.js';
import { S, game, note } from './state.js';
import { C, PINK, ink } from './ink.js';
import { inst } from './geometry.js';
import { near, terrain } from './collision.js';
import { sd } from './geography.js';
import { STEEL, boom, fling } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { kit } from './kit.js';
import { hurt } from './damage.js';
import { shock } from './hazards.js';

// {x, y, z, live, extra: only for this fight}
const mines = [];
let I = null,
  stale = false,
  told = 0,
  due = [];
const off = new T.Matrix4().makeScale(0, 0, 0),
  on = new T.Matrix4();
// the same places every time, so that a field can be learnt. A small generator of its own keeps the world as it was
let seed = 7;
const roll = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const lay = (x, z, extra = false) => {
  if (
    sd(x, z) < 8 ||
    mines.some(m => Math.hypot(m.x - x, m.z - z) < 9) ||
    near(x, z).some(s => !s.dead && Math.hypot(s.x - x, s.z - z) < Math.hypot(s.w, s.d) + 2)
  )
    return;
  mines.push({ x, y: terrain(x, z), z, live: true, extra });
  stale = true;
};
const sow = () => {
  const [from, to] = FRONT.wide;
  for (const { z, n, gaps } of FRONT.belts)
    for (let i = 0; i < n; i++) {
      const x = from + ((i + roll()) / n) * (to - from),
        at = z[0] + roll() * (z[1] - z[0]);
      if (gaps.some(g => Math.abs(g - x) < FRONT.lane / 2)) continue;
      if (Math.hypot(x - MAP.huts[0], at - MAP.huts[1]) < 150) continue;
      if (Math.hypot(x - MAP.fort[0], at - MAP.fort[1]) < 170) continue;
      lay(x, at);
    }
};
const MOST = 160;
const show = () => {
  stale = false;
  if (!I) {
    const none = Array.from({ length: MOST }, () => [0, -99, 0, 1, 1, 1]);
    I = [
      inst(
        new T.CylinderGeometry(1.5, 1.8, 0.7, 14),
        ink({ c: C('#3a3f38'), id: 0.8, lo: 0.4, hi: 0.9, ink: 0.4, hot: 0.2 }),
        none,
      ),
      inst(
        new T.CylinderGeometry(0.65, 0.75, 0.5, 10),
        ink({ c: PINK, id: 0.4, lo: 0.6, hi: 0.95, ink: 0.12, glow: 1, hot: 0.4 }),
        none,
      ),
    ];
  }
  I.forEach((l, k) => {
    for (let i = 0; i < MOST; i++) {
      const m = mines[i];
      l.setMatrixAt(i, m?.live ? on.makeTranslation(m.x, m.y + (k ? 0.75 : 0.25), m.z) : off);
    }
    l.instanceMatrix.needsUpdate = true;
  });
};
// everything as it was, for a new game
const relay = () => {
  if (MAP.id !== 'front') return;
  if (!mines.length) sow();
  for (let i = mines.length - 1; i >= 0; i--) if (mines[i].extra) mines.splice(i, 1);
  for (const m of mines) m.live = true;
  due = [];
  told = 0;
  stale = true;
};
const blow = (m, by) => {
  if (!m.live) return;
  m.live = false;
  stale = true;
  const p = game.pos.clone().set(m.x, m.y + 1, m.z);
  boom(p, MINE.size);
  fling(p, 8, 16, 0.25, STEEL, 0.4);
  snd.boom(p, 0.9);
  game.quake = Math.max(game.quake, 0.7 * Math.exp(-p.distanceTo(game.pos) / 40));
  shock(p, { reach: MINE.reach, dmg: MINE.rest, walls: 40, trees: 40, heat: 0 }, by);
};
// a blast or a shot, `r` metres across the middle to its edge. They go up one after another
const setOff = ({ x, z }, r, by) => {
  for (const m of mines)
    if (m.live && Math.hypot(m.x - x, m.z - z) < r && !due.some(q => q.m === m))
      due.push({ m, by, t: 0.08 + dice() * 0.2 });
};
const mineStep = dt => {
  if (!mines.length) return;
  for (let i = due.length - 1; i >= 0; i--)
    if ((due[i].t -= dt) <= 0) {
      const [{ m, by }] = due.splice(i, 1);
      blow(m, by);
    }
  const { me, pos } = game;
  if (S.mode === 'play' && !S.dead && me.alive) {
    told -= dt;
    for (const m of mines) {
      if (!m.live) continue;
      const d = Math.hypot(m.x - pos.x, m.z - pos.z);
      if (d < MINE.warn && told <= 0) {
        told = MINE.again;
        note('Mines. Go round them, jump them or shoot them');
        say('ctl', 'Mines! Watch yer feet.', 2, 'mines', 60);
      }
      // a leap goes over the top
      if (d > MINE.near * Math.max(0.8, me.K.sc) || me.air) continue;
      blow(m, null);
      for (const s of ['LL', 'RL']) hurt(me, s, MINE.legs, null, false, 'mine');
      note('You stepped on a mine');
    }
  }
  if (stale) show();
};
const mineMap = (mc, X, Y) => {
  if (!mines.length) return;
  const far = kit(game.me, 'scanner') ? MINE.scanner : MINE.show;
  mc.fillStyle = '#cf4d76';
  for (const m of mines)
    if (m.live && Math.hypot(m.x - game.pos.x, m.z - game.pos.z) < far) {
      mc.beginPath();
      mc.arc(X(m.x), Y(m.z), 3.5, 0, 7);
      mc.fill();
    }
};

export { lay, mineMap, mineStep, mines, relay, setOff };
