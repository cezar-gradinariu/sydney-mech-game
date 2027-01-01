// Hunts for bugs by playing games nobody would think of: any place, mission, mech and squad, wandering about from odd
// spots with the keys pressed at random, and then playing on to the end. It looks for whatever must never happen.
// Everything about a game follows from its seed, so a game that goes wrong can be played again exactly.
// Run with: npm run hunt
//
//   --runs 24           how many games
//   --seed 100          the first game's seed, the next has 101 and so on. Any number, if left out
//   --place opal        only there
//   --mission mole      only that one
//   --twice yes         plays each game twice, to see that it comes out the same
//
// To play game 1234 again: npm run hunt -- --seed 1234 --runs 1 (with the same --place and --mission, if there were any)
import os from 'node:os';
import { tables } from './tables.mjs';

const opt = { runs: '24', seed: String((Math.random() * 1e6) | 0), place: '', mission: '', twice: '' };
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, '');
  if (!(k in opt) || !process.argv[i + 1]) throw new Error(`Don't know ${process.argv[i]}`);
  opt[k] = process.argv[i + 1];
}

/* ---------- one game, in the page ---------- */
const hunt = ({ mission }) => {
  const g = __g,
    // not the numbers the autopilot gets
    dice = g.dicer(window.__seed * 7919 + 13),
    any = l => l[(dice() * l.length) | 0],
    here = Object.keys(g.MISSIONS).filter(k => {
      const { place, wild, practice } = g.MISSIONS[k];
      // the targets at Holsworthy stand where its range and its village are
      if (practice) return g.MAP.id === 'range';
      return place ? [place].flat().includes(g.MAP.id) : !(wild && g.MAP.city);
    }),
    game = {
      kind: any(g.MINE),
      squad: any([0, 0, 2, 4]),
      mission: mission || any(here),
      level: any(['easy', 'normal', 'hard']),
      hand: 0.2,
      safe: true,
    },
    weather = any(['clear', 'drizzle', 'rain', 'pour', 'fog', 'random']),
    time = any(['day', 'night', 'dark']),
    wander = 30 * (20 + ((dice() * 70) | 0)),
    said = `${g.MAP.id}, ${game.mission}, ${game.kind} +${game.squad}, ${game.level}, ${weather}, ${time}`;
  Object.assign(g.WANT, { weather, time });
  const bad = [],
    wrong = s => bad.push(`${s}, ${Math.round(g.S.time)} s in`),
    // how long each mech has been somewhere it can't be
    since = new Map(),
    held = (m, what, on, most) => {
      const k = `${m.root.id} ${what}`;
      if (!on) return since.delete(k);
      if (!since.has(k)) since.set(k, g.S.time);
      if (g.S.time - since.get(k) > most) wrong(`${m.K.name} ${what}`);
    };
  const look = () => {
    for (const m of g.mechs) {
      const { x, y, z } = m.p;
      if (!Number.isFinite(x + y + z + m.yaw + m.v)) return wrong(`${m.K.name} is nowhere`);
      if (!m.alive || m.ship) continue;
      held(m, 'is off the map', Math.hypot(x + 50, z - 100) > g.MAP.edge * 1.4, 20);
      // a giant may dig, but has to come up again
      held(m, 'is under the ground', y < g.terrain(x, z) - 6, m.boss ? 60 : 3);
      if (m.boss) held(m, 'stays down', !!m.dig, 90);
      held(
        m,
        'is inside something',
        g.solids.some(s => {
          if (s.dead || s.deck || s.mv || s.kind === 'h' || s.y1 < y + 4 || s.y0 > y + 6) return false;
          const dx = x - s.x,
            dz = z - s.z;
          return Math.abs(dx * s.c - dz * s.s) < s.w - 1.5 && Math.abs(dx * s.s + dz * s.c) < s.d - 1.5;
        }),
        8,
      );
    }
  };
  // The autopilot is a poor shot and gets lost in fog. After five minutes it gets help: the nearest enemy falls every ten
  // seconds, and after eight it is taken to where it should go. A fight that still doesn't end never will
  const finish = i => {
    const s = i / 30;
    if (s > 300 && i % 300 === 0) {
      const m = g.mechs
        .filter(m => m !== g.me && m.alive && !m.ally && !m.ship && !m.dig)
        .sort((a, b) => a.p.distanceTo(g.me.p) - b.p.distanceTo(g.me.p))[0];
      if (m) g.hurt(m, 'CT', 1e6, g.me, true);
    }
    const goal = s > 480 && i % 900 === 0 && g.mission().goal?.();
    if (goal) g.place(g.me, ...goal.slice(0, 2), -1);
    return false;
  };
  let left = 0,
    press = {};
  game.watch = i => {
    if (i % 15 === 0) look();
    if (bad.length) return true;
    if (i > wander) return finish(i);
    // somewhere else now and then, wherever there is room
    if (i % 600 === 0 && dice() < 0.7) {
      const a = dice() * 6.283,
        r = Math.sqrt(dice()) * g.MAP.edge * 0.85;
      g.place(g.me, -50 + Math.cos(a) * r, 100 + Math.sin(a) * r, -1);
    }
    if (--left < 0) {
      left = 10 + dice() * 90;
      press = {
        KeyW: dice() < 0.65,
        KeyS: dice() < 0.15,
        KeyA: dice() < 0.3,
        KeyD: dice() < 0.3,
        Space: dice() < 0.25,
        KeyF: dice() < 0.4,
        KeyE: dice() < 0.3,
        KeyQ: dice() < 0.3,
      };
      g.aim.y += (dice() - 0.5) * 3;
      g.aim.p = (dice() - 0.4) * 0.6;
    }
    Object.assign(g.keys, press);
    return false;
  };
  const r = playGame(game);
  const at = p => `${Math.round(p.x)} ${Math.round(p.z)}`;
  if (!bad.length && r.late)
    wrong(
      `the fight never ends: you at ${at(g.me.p)}, going for ${g.mission().goal?.()?.map(Math.round).join(' ') ?? 'nothing'}, enemies ${
        g.mechs
          .filter(m => m !== g.me && m.alive && !m.ally && !m.ship)
          .map(m => `${m.kind} at ${at(m.p)}`)
          .join(', ') || 'none'
      }, the panel says ${document.getElementById('hud').innerText.split('\n').slice(0, 6).join(' / ')}`,
    );
  // what a second go at the same seed must give again
  const { x, z } = g.me.p;
  return {
    said: `${said}: ${document.getElementById('et').textContent || 'not over'}`,
    bad,
    time: Math.round(r.time),
    sum: [r.time, r.kills, r.squad, x, z].map(n => n.toFixed(4)).join(),
  };
};

/* ---------- all of them ---------- */
const { play, stop, ask } = await tables(),
  places = opt.place ? [opt.place] : await ask('Object.keys(__g.PLACE)'),
  seeds = Array.from({ length: +opt.runs }, (_, i) => +opt.seed + i),
  only = [opt.place && ` --place ${opt.place}`, opt.mission && ` --mission ${opt.mission}`]
    .filter(Boolean)
    .join('');
let failed = 0;
const one = async seed => {
  const errors = [],
    go = () =>
      play(
        seed,
        hunt,
        { mission: opt.mission },
        { at: places[seed % places.length], errors, apart: true },
      ).catch(e => ({
        said: '',
        bad: [e.message.split('\n')[0]],
        sum: '',
      })),
    r = await go(),
    bad = [...errors, ...r.bad];
  if (opt.twice && !bad.length) {
    const { sum } = await go();
    if (sum !== r.sum) bad.push(`it came out another way the second time: ${sum}`);
  }
  console.log(`${bad.length ? 'FAIL' : 'ok  '}  ${seed}  ${r.said}, ${r.time ?? '?'} s  (${r.sum})`);
  if (!bad.length) return;
  failed++;
  console.log(`      ${bad[0]}\n      again: npm run hunt -- --seed ${seed} --runs 1${only}`);
};
await Promise.all(
  Array.from({ length: Math.max(1, Math.min(6, os.cpus().length >> 1)) }, async () => {
    while (seeds.length) await one(seeds.shift());
  }),
);
console.log(failed ? `\n${failed} went wrong` : '\nNothing went wrong');
await stop(failed && 'Play them again with the lines above');
