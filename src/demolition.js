// Damage to buildings, and how they come down.
import { R1, dice } from './core.js';
import { G1, S, game, note } from './state.js';
import { BUILDING } from './balance.js';
import { CR, HS, TW, crowns, houses, ruins, stale, towers } from './city.js';
import { terrain } from './collision.js';
import { C } from './ink.js';
import { solids } from './geometry.js';
import { breach } from './fort.js';
import { igniteFuel, strike } from './hazards.js';
import { O, blots, emit, smoke } from './effects.js';
import { snd } from './sound.js';
import { blackout } from './streets.js';
import { say } from './radio.js';

const falling = [];
const kill = (s, dir) => {
  if (s.of) s = s.of;
  if (s.dead) return;
  if (s.kind === 'w') return breach(s, dir);
  s.dead = true;
  blackout(s, true);
  const f = { s, t: 0, a: R1() * 0.12, b: R1() * 0.12 };
  falling.push(f);
  if (game.physics) {
    game.physics.drop(s);
    if (s.kind === 'h') game.physics.home(s, dir || game.pos);
    else {
      game.physics.shatter(s, dir);
      f.phys = true;
    }
  }
  if (s.kind === 'h') {
    layRuin(s);
    G1.crushed++;
    snd.crunch(s);
    for (let i = 0; i < 4; i++) emit(smoke, s.x + R1() * 6, s.y1 - 3, s.z + R1() * 6, 5, 2, 2, 1.4, 1.6);
    for (let i = 0; i < 6; i++) emit(blots, s.x + R1() * 5, s.y1 - 2, s.z + R1() * 5, 11, 7, 0.22, 1, 0, 28);
  } else {
    G1.felled++;
    snd.boom(s, 1.5);
    if (S.mode === 'play') {
      note('A tower comes down');
      say(
        'ctl',
        [
          'That was a tower, you daft beggar.',
          'Mind the city, lad.',
          "That's coming oot of yer wages.",
          'Well, there goes another view.',
        ][G1.felled % 4],
        1,
        'tower',
        40,
      );
    }
  }
};
// `by` is who did it, if anybody
const hitSolid = (s, d, dir, by) => {
  // things that know for themselves what a hit does
  if (s?.hit) return s.hit(d, by);
  if (s?.of) s = s.of;
  if (s?.ref == null || s.dead) return;
  if (s.kind === 'b') return strike(s.sec, d, by);
  if (s.kind === 'f') {
    if ((s.hp -= d) <= 0) igniteFuel(s, by);
    return;
  }
  s.hp ??= s.kind === 'h' ? BUILDING.house : BUILDING.tower + s.h * BUILDING.perMetre;
  const all = (s.all ??= s.hp);
  if ((s.hp -= d) <= 0) kill(s, dir && s.kind !== 'h' ? dir : undefined);
  else if (s.hp < all * BUILDING.lit) blackout(s);
};
// what is left of a house stands in it from the start, and shows as it comes down
const own = C('#ffffff');
const layRuin = s => {
  const e = houses[s.ref],
    I = ruins[s.ref % 2],
    i = I.count++;
  O.position.set(e[0], e[1], e[2]);
  O.rotation.set(0, (e[6] || 0) + (s.ref % 4 > 1 ? Math.PI : 0), 0);
  O.scale.set(e[3] * 0.98, e[4], e[5] * 0.98);
  O.updateMatrix();
  I.setMatrixAt(i, O.matrix);
  HS.getColorAt(s.ref, own);
  I.setColorAt(i, own);
  I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = true;
};
const setI = (I, i, e, y, sy, rx, rz) => {
  O.position.set(e[0], y, e[2]);
  O.rotation.set(rx, e[6] || 0, rz);
  O.scale.set(e[3], sy, e[5]);
  O.updateMatrix();
  I.setMatrixAt(i, O.matrix);
  I.instanceMatrix.needsUpdate = true;
  if (I === HS) stale();
};
// houses are built again for the next game. Towers are not: what is left of them is rock by then
const mendHouses = () => {
  for (const I of ruins) I.count = 0;
  for (const s of solids) {
    if (s.kind !== 'h') continue;
    s.hp = s.all = undefined;
    s.firm = false;
    if (!s.dead) continue;
    s.dead = false;
    const i = falling.findIndex(f => f.s === s);
    if (i >= 0) falling.splice(i, 1);
    const e = houses[s.ref];
    setI(HS, s.ref, e, e[1], e[4], 0, 0);
  }
};
const fallStep = dt => {
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i],
      s = f.s;
    f.t += dt;
    if (s.kind === 'h') {
      const k = Math.min(1, f.t * 4),
        e = houses[s.ref];
      // down into its own ruin, and then it is gone
      setI(HS, s.ref, e, k < 1 ? e[1] : -300, e[4] * (1 - 0.86 * k), f.a * k, f.b * k);
      if (k >= 1) falling.splice(i, 1);
    } else if (f.phys) {
      const e = towers[s.ref],
        b = e[1] - e[4] / 2;
      if (!f.set) {
        f.set = 1;
        f.g = terrain(s.x, s.z);
        O.position.set(e[0], f.g + 0.7, e[2]);
        O.rotation.set(0, e[6] || 0, 0);
        O.scale.set(e[3], 3.4, e[5]);
        O.updateMatrix();
        TW.setMatrixAt(s.ref, O.matrix);
        TW.instanceMatrix.needsUpdate = true;
        if (s.cr != null) setI(CR, s.cr, crowns[s.cr], -300, 1, 0, 0);
      }
      if (dice() < dt * 55 * (1 - f.t / 2.6)) {
        emit(
          smoke,
          s.x + R1() * s.w * 1.5,
          f.g + 2 + dice() * (6 + (1 - f.t / 2.6) * s.h * 0.5),
          s.z + R1() * s.d * 1.5,
          10,
          3,
          4.4,
          2.6,
          3.2,
        );
        emit(blots, s.x + R1() * s.w, f.g + dice() * s.h * 0.6, s.z + R1() * s.d, 13, 6, 0.9, 1.4, 0, 26);
      }
      if (f.t > 2.6) {
        Object.assign(s, { dead: false, kind: 'r', ref: null, y0: f.g - 3, y1: f.g + 2.4 });
        falling.splice(i, 1);
      }
    } else {
      const k = Math.min(1, f.t / 3.2),
        q = k * k,
        e = towers[s.ref];
      setI(TW, s.ref, e, e[1] - q * (s.h - 7), e[4], f.a * q, f.b * q);
      if (s.cr != null) {
        const c = crowns[s.cr];
        setI(CR, s.cr, c, c[1] - q * (s.h + 14), c[4], 0, 0);
      }
      if (k < 1 && dice() < dt * 45) {
        const b = e[1] - e[4] / 2 + 4;
        emit(smoke, s.x + R1() * s.w * 1.3, b + dice() * 8, s.z + R1() * s.d * 1.3, 9, 4, 5, 2.6, 3);
        emit(blots, s.x + R1() * s.w, b + 20 * dice(), s.z + R1() * s.d, 12, 8, 1.1, 1.4, 0, 26);
        game.shake = Math.max(
          game.shake,
          0.5 * Math.exp(-Math.hypot(game.pos.x - s.x, game.pos.z - s.z) / 250),
        );
      }
      if (k >= 1) {
        falling.splice(i, 1);
      }
    }
  }
};

export { fallStep, falling, hitSolid, kill, mendHouses, setI };
