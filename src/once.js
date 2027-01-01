// A campaign in one go: nothing that happened can be taken back. There is no file to go back to and no second try at the
// last mission, and a fight somebody walks out of by closing the game counts as lost. The numbers are ONCE in balance.js.
import { ONCE, SEC } from './balance.js';
import { S, game } from './state.js';
import { C, save } from './company.js';
import { mates } from './squad.js';
import { hurt } from './damage.js';

const once = () => !!C.d?.once,
  // a fight that was going on when the game was closed
  walkedOut = () => once() && C.d.going?.out;
const shape = m => ({
  up: m.alive,
  hp: Object.fromEntries(SEC.map(s => [s, m.alive ? m.hp[s] / m.max[s] : 0])),
});
let t = 0;
const jot = () => {
  t = ONCE.every;
  C.d.going.out = [game.me, ...mates.map(q => q.m)].map(shape);
  save();
};
// written down every few seconds of a fight, so that closing the game changes nothing
const onceStep = dt => {
  if (!C.on || !once() || !C.d.going || C.d.going.practice || S.fin) return;
  if ((t -= dt) <= 0) jot();
};
// the fight as it was left: everybody is as badly hurt as then, and it is lost
const settleUp = out => {
  [game.me, ...mates.map(q => q.m)].forEach((m, i) => {
    const q = out[i];
    if (!q) return;
    for (const s of SEC) m.hp[s] = Math.min(m.hp[s], m.max[s] * (q.hp[s] ?? 1));
    if (!q.up) hurt(m, 'CT', 1e9, null, false, 'eject');
  });
  // the next step is its last
  S.dead = 0.001;
};

export { jot, once, onceStep, settleUp, walkedOut };
