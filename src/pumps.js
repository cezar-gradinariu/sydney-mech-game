// The last fight: ten great pumps in the red sand, and a digger the size of a hill that walks among them. It comes for
// whoever is nearest, and what is under its claws is flattened, so it has to be led away. Six pumps have to stand for
// any answer at all. Everybody who has a chair at the table sends a pilot, and everybody who hasn't sends the same one
// against you. The numbers are PUMPS in balance.js.
import * as T from 'three';
import { dice, R1 } from './core.js';
import { PUMPS } from './balance.js';
import { S, game, note } from './state.js';
import { C, ink } from './ink.js';
import { terrain } from './geography.js';
import { boxG, mesh } from './geometry.js';
import { clearTrees } from './trees.js';
import { emit, smoke } from './effects.js';
import { snd } from './sound.js';
import { tg } from './mechs.js';
import { approach, send } from './waves.js';

import { bossAims, bossStep, bossWords, clearBoss } from './bosses.js';
import { openGround } from './search.js';
import { bring, coming, moment, repaint } from './rivals.js';
import { crash, keep, keeps, put } from './props.js';

const flat = c => ink({ c: C(c), id: 0.7, lo: 0.3, hi: 0.86, ink: 0.4, two: 1 }),
  mBase = flat('#b3a68e'),
  mCase = flat('#5f7078'),
  mIron = flat('#3f3a36'),
  mPipe = flat('#a8583a');
let Q = null;
const standing = () => Q.pumps.filter(k => !k.dead).length;
// a tall pipe with a beam that nods beside it
const build = (x, z) => {
  const g = put(x, z, dice() * 6.28);
  clearTrees(x, z, 20);
  mesh(boxG, mBase, [0, 0, 0], 0, [15, 3, 11], g);
  mesh(new T.CylinderGeometry(2.1, 2.5, 21, 14), mPipe, [4.6, 10, 0], 0, null, g);
  for (const y of [5, 11, 17])
    mesh(new T.CylinderGeometry(2.7, 2.7, 0.9, 14), mIron, [4.6, y, 0], 0, null, g);
  mesh(new T.CylinderGeometry(3.4, 2.2, 1.6, 14), mIron, [4.6, 21, 0], 0, null, g);
  for (const s of [-1, 1]) {
    const leg = mesh(tg(1, 12, 1), mCase, [-2 + s * 2, 6.6, 0], 0, null, g);
    leg.rotation.z = s * 0.3;
  }
  const beam = new T.Group();
  beam.position.set(-2, 12.4, 0);
  g.add(beam);
  mesh(boxG, mCase, [0, 0, 0], 0, [13, 1.5, 1.7], beam);
  mesh(boxG, mIron, [5.8, -0.8, 0], 0, [1.6, 3.2, 2], beam);
  mesh(new T.CylinderGeometry(2.5, 2.5, 1.4, 14).rotateX(Math.PI / 2), mIron, [-6, -0.4, 0], 0, null, beam);
  const k = keep(g, x, z, {
    w: 13,
    d: 10,
    h: 20,
    hp: PUMPS.hp * (Q.calm ? PUMPS.calm : 1),
    // whoever does it
    hits: () => true,
    fall: q => {
      g.rotation.z = 0.5;
      g.position.y -= 3;
      crash(q, 3);
      count();
    },
  });
  // what lands beside it, or comes up under it
  k.quake = (d, what) => {
    const [far, dmg] = PUMPS[what] ?? [0, 0];
    if (d < far) k.s.hit(dmg * (1 - (d / far) * 0.6));
  };
  Object.assign(k, { beam, ph: dice() * 6 });
  keeps.push(k);
  return k;
};
const tally = () => (S.tally = { ...S.tally, pumps: standing() });
const count = () => {
  const n = standing();
  tally();
  note(
    n < PUMPS.need
      ? `Pump down. ${n} left, and that is too few`
      : `Pump down. ${n} left, ${PUMPS.need} needed`,
  );
  if (S.fin) return;
  moment('pump:first');
  moment(`pump:${n}`);
};
const begin = () => {
  const { calm, gone = 0 } = game.plan?.pumps ?? {};
  Q = { pumps: [], calm, sent: 0, next: PUMPS.first, late: PUMPS.late, came: [], t: 0 };
  for (const [x, z] of PUMPS.at) Q.pumps.push(build(...openGround(x, z)));
  // run to death overnight, for spite
  for (const k of Q.pumps.slice(-gone))
    if (gone) {
      k.dead = k.s.dead = true;
      k.g.rotation.z = 0.5;
      k.g.position.y -= 3;
    }
  tally();
};
/* ---------- who turns up ---------- */
const PAIRS = [
  ['river', 'rust'],
  ['port', 'raid'],
  ['mine', 'root'],
];
const arrive = r => {
  const { x, z } = approach(0.7);
  if (!r.friend) {
    bring(r, x, z);
    moment('foe');
    return;
  }
  const m = send(r.k, x, z, r.armour, r.fit);
  Object.assign(m, { town: true, pilot: r.n });
  repaint(m, true);
  m.ai.skill = r.skill;
  // they stand by the pumps
  const k = Q.pumps.filter(q => !q.dead)[(dice() * standing()) | 0] ?? Q.pumps[0];
  m.ai.home = [k.x + R1() * 40, k.z + R1() * 40];
  Q.came.push(r.chair);
  note(`${r.n} is here, for ${r.of}`);
  snd.order();
  moment(`friend:${r.id}`);
  if (PAIRS.some(p => p.every(q => Q.came.includes(q)))) moment('pair');
};
const pumpsStep = dt => {
  if (!Q) begin();
  bossStep(dt, 'diprotodon');
  Q.t += dt;
  for (const k of Q.pumps) if (!k.dead) k.beam.rotation.z = Math.sin(Q.t * 1.1 + k.ph) * 0.2;
  if (dice() < dt * 2)
    for (const k of Q.pumps)
      if (k.dead && dice() < 0.4) emit(smoke, k.x, terrain(k.x, k.z) + 9, k.z, 2, 5, 2, 3, 2);
  if (S.won) {
    // it is down, and it took too many of them with it
    if (standing() < PUMPS.need) S.how = 'dry';
    moment('down');
  }
  if (S.fin) return;
  const l = game.plan?.comers ?? [];
  if (Q.sent < l.length && (Q.next -= dt) <= 0) {
    const r = l[Q.sent++];
    Q.next = r.friend ? PUMPS.every : PUMPS.foes;
    arrive(r);
  }
  if ((Q.late -= dt) <= 0)
    for (const r of coming('late')) {
      const { x, z } = approach(0.8);
      bring(r, x, z);
    }
};
const clearPumps = () => {
  clearBoss();
  Q = null;
};
const pumpsWords = left =>
  Q && S.boss
    ? [
        `Pumps: ${standing()} of ${PUMPS.at.length} standing, ${PUMPS.need} needed`,
        bossWords(left.length).join(', '),
      ]
    : null;
const pumpsAims = () => {
  if (!Q) return [];
  const n = standing();
  return [
    ...bossAims(),
    [`Keep ${PUMPS.need} pumps standing: ${n} left`, n < PUMPS.need ? 'lost' : 'keep', 'also'],
  ];
};
const pumpsMap = (mc, X, Y, cx, cy) => {
  if (!Q) return;
  for (const k of Q.pumps) {
    const x = cx(k.x),
      y = cy(k.z);
    mc.fillStyle = k.dead ? '#8a8a8a' : k.hp < k.full * 0.6 ? '#cf4d76' : '#4c7657';
    mc.beginPath();
    mc.arc(x, y, k.dead ? 5 : 9, 0, 7);
    mc.fill();
  }
};
const pumpsTale = () => (Q ? `${standing()} of ${PUMPS.at.length} pumps are standing.` : '');

export { clearPumps, pumpsAims, pumpsMap, pumpsStep, pumpsTale, pumpsWords };
