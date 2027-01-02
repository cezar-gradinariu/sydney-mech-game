// How dangerous an enemy is to you right now: how fast its working guns would wear you down, against how fast yours
// would wear it down. Shoot an arm off and it drops; lose one of your own and it rises.
import { DANGER, PILOT, WP } from './balance.js';
import { game } from './state.js';
import { level } from './level.js';

const sum = o => Object.values(o).reduce((a, n) => a + Math.max(0, n), 0);
// damage a second of the guns it still has
const bite = m => {
  if (m.boss) {
    const g = Object.entries(m.boss.guns).filter(([s]) => m.hp[s] > 0);
    return g.reduce((a, [, G]) => a + (WP[G.w].dmg * (WP[G.w].cnt || 1) * G.k) / G.every, 0) * m.fierce;
  }
  return Object.entries(m.sl)
    .filter(([s, w]) => WP[w]?.dmg && !WP[w].uses && !(m.hp[s] <= 0))
    .reduce((a, [, w]) => {
      const each = (WP[w].dmg * (WP[w].cnt || 1)) / WP[w].cd;
      return a + (m === game.me ? each : (each * PILOT.dmg[w] * PILOT.power) / PILOT.reload[w]);
    }, 0);
};
// what there is to shoot away. Only the core has to go, so it counts most
const hide = m => m.hp.CT + (sum(m.hp) - m.hp.CT) * DANGER.rest;
// from 0, harmless, to 4, deadly. A giant that still stands is never less than the worst
const danger = m => {
  if (m.boss) return m.down ? 2 : 4;
  // given up, or a target with its engine out
  if (m.leave || m.mercy) return 0;
  const hits = bite(m) * level().dmg;
  if (!hits) return 0;
  const me = game.me,
    k = Math.sqrt((hits * hide(m) * level().armour) / (Math.max(1, bite(me)) * DANGER.aim * hide(me)));
  return 1 + DANGER.steps.filter(q => k > q).length;
};
const INKS = ['#a9a9a7', '#e795b0', '#d75f87', '#b8285a', '#6e0a2e'],
  WORDS = ['Harmless', 'Weak', 'Even match', 'Dangerous', 'Deadly'];

export { INKS, WORDS, bite, danger, hide };
