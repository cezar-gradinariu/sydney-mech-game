// What Dot does to an ordinary gun in the campaign: one change for each, and always a trade. A tuned gun is a part of its
// own, like `w:cannon-cool`, so it can be fitted, stored and sold like any other. The trades are TUNE in balance.js.
import { shopAt } from './field.js';
import { KIND, TUNE, WP } from './balance.js';
import { C, pay, price, save } from './company.js';

const plain = w => (WP[w].of && WP[w].tune ? WP[w].of : w),
  can = w => !!WP[w]?.t && !TUNE.never.includes(w) && (!WP[w].of || !!WP[w].tune),
  // what the work costs, and the same to undo it
  work = w => Math.max(1, Math.round(price('w:' + plain(w)) * TUNE.price));
// every gun she could work on: spare ones once for each kind, and those on mechs one by one
const guns = () => [
  ...Object.entries(C.d.store)
    .filter(([p]) => p[0] === 'w' && can(p.slice(2)))
    .map(([p, n]) => ({ w: p.slice(2), n, at: 'spare' })),
  ...C.d.mechs
    .filter(m => !m.loan)
    .flatMap(m => {
      const lo = JSON.parse(m.fit)[0];
      return KIND[m.k].slots
        .filter(s => can(lo[s]) && !KIND[m.k].built?.[s])
        .map(s => ({ w: lo[s], n: 1, at: `${m.id}.${s}`, m, s }));
    }),
];
// q: cool, quick, hard, or `plain` to undo it
const tune = (w, at, q) => {
  const from = plain(w),
    to = q === 'plain' ? from : `${from}-${q}`,
    gun = guns().find(g => g.w === w && g.at === at),
    cost = work(w);
  // her bench is at Headquarters
  if (shopAt() !== 'home' || !gun || to === w || !WP[to] || cost > C.d.money) return false;
  if (gun.m) {
    const fit = JSON.parse(gun.m.fit);
    fit[0][gun.s] = to;
    gun.m.fit = JSON.stringify(fit);
  } else {
    const { store } = C.d;
    if (!--store['w:' + w]) delete store['w:' + w];
    store['w:' + to] = (store['w:' + to] || 0) + 1;
  }
  pay(-cost, q === 'plain' ? `Put back: ${WP[from].n}` : `Tuned: ${WP[to].n}`);
  save();
  return to;
};

export { guns, tune, work };
