// A duel: one named enemy and you, and nobody else. They give up before their mech is scrap. What is won by it, and who
// offers one, is in dare.js. The numbers are DUEL in balance.js.
import { DUEL } from './balance.js';
import { S, game } from './state.js';
import { MAP } from './maps.js';
import { bring, hail } from './rivals.js';
import { openGround } from './search.js';
import { clearTrees } from './trees.js';
import { terrain } from './geography.js';

let Q = null;
const foe = () => game.plan?.foes?.[0];
const begin = () => {
  const { p } = game.me,
    a = Math.atan2(p.x - MAP.fort[0], p.z - MAP.fort[1]),
    [x, z] = openGround(p.x - Math.sin(a) * DUEL.far, p.z - Math.cos(a) * DUEL.far);
  clearTrees(x, z, 12);
  Q = { m: bring(foe(), x, z), over: 0 };
  Q.m.p.y = terrain(x, z);
  // neither has to look for the other
  Q.m.ai.foe = game.me;
  Q.m.ai.mem = DUEL.knows;
  Q.m.track = DUEL.knows;
};
const sum = o => Object.values(o).reduce((a, b) => a + b, 0),
  left = m => Math.min(sum(m.hp) / sum(m.max), m.hp.CT / m.max.CT);
const duelStep = () => {
  if (!Q) begin();
  const { m } = Q;
  if (Q.over) return;
  if (m.alive && left(m) > DUEL.yields) return;
  Q.over = 1;
  if (m.alive) {
    // it stands there, with the pilot on the way out
    Object.assign(m, { leave: true, still: true, v: 0 });
    m.ai.calm = 1e9;
    hail(foe(), 'yields');
  }
  S.won = true;
  S.fin = DUEL.watch;
};
const duelAims = () => [
  [`Beat ${foe()?.n ?? 'them'}`, Q?.over ? 'done' : S.dead ? 'lost' : 'now'],
  ['Keep your mech', S.dead ? 'lost' : Q?.over ? 'done' : 'now'],
];
const duelWords = () => [Q?.over ? 'They’ve had enough' : `You against ${foe()?.n ?? 'them'}`, ''];
const clearDuel = () => (Q = null);
const beaten = () => Q?.m;

export { beaten, clearDuel, duelAims, duelStep, duelWords };
