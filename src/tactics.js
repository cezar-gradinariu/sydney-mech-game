// What a wave has in mind. Each comes with a plan of its own: on a broad front, from two sides at once, with long guns
// on high ground, from hiding, behind somebody who wants to be chased, or in quick raids. A plan says where each of them
// starts and where it goes until the plan is over. After that they fight as they always do, and teamwork.js takes over.
// The numbers are TACTICS in balance.js.
import { V, dice } from './core.js';
import { ATTACK, HABIT, KIND, TACTICS } from './balance.js';
import { game, mechs, note, ours } from './state.js';
import { cast, near } from './collision.js';
import { terrain } from './geography.js';
import { guess } from './contacts.js';
import { leafy } from './kit.js';
import { veil } from './trees.js';
import { theirSight } from './weather.js';
import { say } from './radio.js';

const T = { on: null, last: '', t: 0 };
const polar = (x, z, a, r) => [x + Math.sin(a) * r, z - Math.cos(a) * r],
  you = (a, r) => polar(game.pos.x, game.pos.z, a, r),
  far = (m, [x, z]) => Math.hypot(m.p.x - x, m.p.z - z),
  // the way from you to it, clockwise from north
  way = m => Math.atan2(m.p.x - game.pos.x, game.pos.z - m.p.z),
  // where it stops marching and starts to fight
  reach = m => Math.max(TACTICS.front.near, m.fit.range),
  yours = () => mechs.filter(o => ours(o) && !o.ship && o.alive),
  closest = m => Math.min(...yours().map(o => o.p.distanceTo(m.p))),
  whole = m => Object.values(m.hp).reduce((a, b) => a + b, 0),
  any = l => l[(dice() * l.length) | 0];
// a load-out that shoots from afar, if a kind has one
const long = k => KIND[k].fits.find(f => f.role === 'standoff' && f.range >= TACTICS.line.reach);
// lanes side by side, from -1 to 1
const lane = (i, n) => (n < 2 ? 0 : (i / (n - 1)) * 2 - 1);

/* ---------- which one ---------- */
const up = V(0, 0, 0),
  to = V(0, 0, 0);
// can somebody standing at a be seen from b? Neither hills, houses nor enough leaves are in between
const open = ([ax, az], [bx, bz]) => {
  const { tall } = TACTICS;
  up.set(ax, terrain(ax, az) + tall, az);
  to.set(bx, terrain(bx, bz) + tall, bz);
  if (veil(up, to, leafy(game.me)) >= leafy(game.me)) return false;
  const l = to.sub(up).length();
  return cast(up, to.normalize(), l, true).t >= l - 4;
};
const free = ([x, z]) => !near(x, z).some(s => !s.dead && !s.deck && Math.hypot(s.x - x, s.z - z) < 12);
// places close by where nobody can see you, well apart
const lairs = (n, fine) => {
  const Q = TACTICS.ambush,
    { x, z } = game.pos,
    l = [];
  for (let i = 0; i < 90 && l.length < n; i++) {
    const p = you(dice() * 6.283, Q.near + dice() * (Q.far - Q.near));
    if (!fine(p) || !free(p) || l.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < Q.apart)) continue;
    if (!open(p, [x, z])) l.push(p);
  }
  return l;
};
// the highest ground that way, from which they can see you
const height = (a, r, fine) => {
  let best = null,
    top = -1e9;
  for (let i = 0; i < 24; i++) {
    const p = you(a + (dice() * 2 - 1) * 0.6, r[0] + dice() * (r[1] - r[0]));
    if (!fine(p) || !free(p)) continue;
    const h = terrain(...p) + (open(p, [game.pos.x, game.pos.z]) ? 30 : 0);
    if (h > top) [top, best] = [h, p];
  }
  return best;
};
// `f`: who comes. from: the sides they may come from, in radians. fine: whether somebody can stand there. Gives back
// the plan's name, and for each of them where it starts, what it carries if that matters, and what it is up to
const PLANS = {
  front: (f, from) =>
    f.map((k, i) => {
      const a = from[0] + lane(i, f.length) * TACTICS.front.wide;
      return { a };
    }),
  pincer: (f, from) =>
    from.length < 2
      ? null
      : f.map((k, i) => {
          const a = from[i % 2] + lane(i >> 1, Math.ceil(f.length / 2)) * 0.16;
          return { a, post: () => you(a, TACTICS.pincer.wait), what: 'wait' };
        }),
  line: (f, from, fine) => {
    if (!f.some(long) || theirSight() < TACTICS.line.least) return null;
    const at = height(from[0], TACTICS.line.far, fine);
    if (!at) return null;
    const guns = f.filter(long).length;
    let g = 0,
      s = 0;
    const back = Math.atan2(at[0] - game.pos.x, game.pos.z - at[1]);
    return f.map(k => {
      const gun = !!long(k),
        w = gun ? lane(g++, guns) : lane(s++, f.length - guns),
        n = gun ? guns : f.length - guns,
        [x, z] = polar(...at, back + Math.PI / 2, w * (n - 1) * TACTICS.line.apart * 0.5),
        p = gun ? [x, z] : polar(x, z, back + Math.PI, TACTICS.line.ahead);
      return { start: p, post: p, what: 'hold', fit: gun && long(k) };
    });
  },
  dig: (f, from, fine) => {
    const at = height(from[0], TACTICS.dig.far, fine);
    if (!at) return null;
    return f.map((k, i) => {
      const p = polar(...at, (i / f.length) * 6.283 + from[0], f.length < 2 ? 0 : TACTICS.dig.ring);
      return { start: p, post: p, what: 'hold' };
    });
  },
  ambush: (f, from, fine) => {
    const l = lairs(f.length, fine);
    return l.length < f.length ? null : f.map((k, i) => ({ start: l[i], post: l[i], what: 'lurk' }));
  },
  bait: (f, from, fine) => {
    const t = f.map(k => KIND[k].t),
      i = t.indexOf(Math.min(...t)),
      at = Math.max(...t) - t[i] >= TACTICS.bait.lighter && height(from[0], TACTICS.bait.far, fine);
    if (!at) return null;
    return f.map((k, j) => {
      const p = polar(...at, from[0] + Math.PI / 2, lane(j, f.length) * TACTICS.bait.apart);
      return j === i
        ? { a: from[0], start: you(from[0], TACTICS.bait.start), home: at, what: 'bait' }
        : { start: p, post: p, what: 'lurk' };
    });
  },
  raid: (f, from) => {
    if (f.filter(k => KIND[k].spd >= TACTICS.raid.quick).length < 2) return null;
    return f.map((k, i) => {
      const a = from[0] + lane(i, f.length) * TACTICS.front.wide;
      return KIND[k].spd >= TACTICS.raid.quick ? { a, what: 'raid', n: 0 } : { a };
    });
  },
};
// only: a wave that is sent for something other than you has no time for tricks
const plan = (f, from, fine, only) => {
  const l = Object.keys(TACTICS.odds).filter(
    p => (!only || only.includes(p)) && (f.length > 1 || p === 'front' || p === 'dig'),
  );
  let what = 'front',
    who = null;
  while (l.length && !who) {
    // seldom the same one twice running
    const odds = l.map(
      p =>
        TACTICS.odds[p] *
        (p === T.last ? TACTICS.again : 1) *
        // what works against the way you fight
        (HABIT[game.plan?.counter]?.plans[p] ?? 1),
    );
    let x = dice() * odds.reduce((a, b) => a + b, 0),
      i = 0;
    while (i < l.length - 1 && (x -= odds[i]) > 0) i++;
    [what] = l.splice(i, 1);
    who = PLANS[what](f, from, fine);
  }
  who ??= PLANS.front(f, from);
  T.last = what;
  for (const q of who) if (!q.start) q.start = you(q.a, ATTACK.near + dice() * (ATTACK.far - ATTACK.near));
  return { what, who };
};

/* ---------- carrying it out ---------- */
// l: the mechs, and what each is up to
const begin = (what, l) => {
  T.on = { what, l: l.map(q => q[0]), t: 0 };
  for (const [m, q] of l) m.ai.plan = { what: 'lane', ...q, hp: whole(m), t: 0 };
  if (TACTICS.said[what]) say('ctl', TACTICS.said[what], 2, 'plan', 1, 16);
};
// they all come on, side by side from wherever they are
const go = l =>
  l.forEach(m => {
    if (m.ai.plan) m.ai.plan = { what: 'lane', a: way(m), t: 0 };
  });
const tacticStep = dt => {
  const { on } = T;
  if (!on) return;
  on.t += dt;
  if ((T.t -= dt) > 0) return;
  T.t = TACTICS.every;
  const l = on.l.filter(m => m.alive && m.ai?.plan && mechs.includes(m));
  if (!l.length) return void (T.on = null);
  const hurt = m => whole(m) < m.ai.plan.hp - 1,
    is = what => l.filter(m => m.ai.plan?.what === what);
  // on two sides: until both are there, or somebody has started it
  const wait = is('wait');
  if (
    wait.length &&
    (on.t > TACTICS.pincer.most ||
      wait.some(hurt) ||
      wait.every(m => far(m, m.ai.plan.post()) < 40 || closest(m) < TACTICS.pincer.wait - 40))
  )
    go(wait);
  // whoever is holding a place lets you come. One that you get close to, or hit from where it can't hit back, comes out
  const hold = is('hold');
  for (const m of hold) {
    const p = m.ai.plan;
    if (hurt(m) && !(p.sore > 0)) p.sore = on.t;
    if (closest(m) < TACTICS.hold.near || (p.sore && !m.ai.see && on.t - p.sore > TACTICS.hold.sore))
      m.ai.plan = null;
  }
  if (hold.length && on.t > TACTICS.hold.most) go(hold);
  // whoever hides comes out when you are near enough, when one of them is found, or when nobody comes
  const lurk = is('lurk'),
    bait = is('bait');
  if (lurk.length) {
    const Q = on.what === 'bait' ? TACTICS.bait : TACTICS.ambush,
      sprung = lurk.some(m => hurt(m) || closest(m) < Q.spring || (m.seen && closest(m) < Q.seen));
    if (sprung || on.t > Q.most || (on.what === 'bait' && !bait.length)) {
      for (const m of [...lurk, ...bait]) {
        m.ai.plan = null;
        // they knew where you were all the time
        Object.assign(m.ai, { kx: game.pos.x, kz: game.pos.z, lost: 0, t: 0 });
      }
      if (sprung) {
        note('It’s a trap');
        say('ctl', "It's a trap! They were waiting for ye!", 3, 'trap', 20);
      } else go(lurk);
    }
  }
  for (const m of bait) {
    const p = m.ai.plan;
    // it runs once you come after it, and waits for you if you don't
    if (p) p.run = hurt(m) || closest(m) < TACTICS.bait.run ? on.t : (p.run ?? -99);
  }
  // in, a few seconds of shooting, and out again to come back from somewhere else
  for (const m of is('raid')) {
    const p = m.ai.plan;
    if (p.out) {
      if (far(m, p.out) < 40 || on.t - p.t > TACTICS.raid.most) Object.assign(p, { out: null, t: 0 });
    } else if (!p.t && m.ai.see && closest(m) < reach(m)) p.t = on.t;
    else if (p.t && on.t - p.t > TACTICS.raid.strike) {
      if (++p.n >= TACTICS.raid.times) m.ai.plan = null;
      else {
        const side = m.ai.side || 1;
        p.out = you(way(m) + side * TACTICS.raid.round, TACTICS.raid.off);
        p.t = on.t;
      }
    }
  }
  // near enough to fight
  for (const m of is('lane')) if (closest(m) < reach(m)) m.ai.plan = null;
};
// where its plan takes it, or null if it may do as it likes
const tacticGoal = m => {
  const p = m.ai.plan;
  if (!p || m.ai.prey || m.ai.flee) return null;
  switch (p.what) {
    case 'lane': {
      // straight at you, but each a little to one side of the next
      const d = Math.hypot(m.p.x - game.pos.x, m.p.z - game.pos.z);
      return you(p.a, Math.min(d - 60, reach(m) * 0.8));
    }
    case 'wait':
      return p.post();
    case 'hold':
    case 'lurk':
      return p.post;
    case 'bait':
      return T.on && T.on.t - p.run < TACTICS.bait.calm ? p.home : you(way(m), TACTICS.bait.stand);
    case 'raid':
      return p.out ?? null;
  }
  return null;
};
// it keeps still and holds its fire
const lurking = m => m.ai?.plan?.what === 'lurk';
const clearTactics = () => {
  T.on = null;
  T.last = '';
};
// roughly where they are, if nobody can see them
const hintAt = l => guess(any(l));
const tactic = () => T.on?.what ?? null;

export { begin, clearTactics, hintAt, lurking, plan, tactic, tacticGoal, tacticStep };
