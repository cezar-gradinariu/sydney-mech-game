// Plays whole games with a clumsy autopilot, many at once, and says how often it wins. Use it after changing numbers
// in src/balance.js: `npm run balance`. A person plays better than the autopilot, so only compare one run with another.
//
//   --games 12          games for each line
//   --mechs wren,saltie     which of your mechs, all of them if left out
//   --squad 0,2,4       squad sizes, just you if left out
//   --place outback     sydney, forest, outback, mountains, front, reef, yards, plain, pit, opal, jungle, gondwana, menindee, tasman or range
//   --mission waves     or any other name from src/missions.js
//                       or a mission of the campaign, as c:client, which goes to its own place
//                       or an odd job in one of the three acts, as c:pests.2, at --place
//   --level normal      or easy or hard
//   --hand 0.4          how unsteady the autopilot's aim is
//   --seed 1            the first game's seed. The same one gives the same games again
//   --flags turned,proof     what has happened in the campaign before
//   --set 'a=>b'        try a change: replaces text in src/balance.js, for this run only. Can be given more than once
import fs from 'node:fs';
import os from 'node:os';
import { tables } from './tables.mjs';

const opt = {
  games: 12,
  mechs: '',
  squad: '0',
  place: 'outback',
  mission: 'waves',
  hand: '0.4',
  level: 'normal',
  seed: '1',
  flags: '',
  set: [],
};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, '');
  if (!(k in opt) || !process.argv[i + 1]) throw new Error(`Don't know ${process.argv[i]}`);
  if (k === 'set') opt.set.push(process.argv[i + 1].split('=>'));
  else opt[k] = process.argv[i + 1];
}
const root = new URL('../', import.meta.url);
if (opt.mission.startsWith('c:')) {
  const { STORY } = await import(new URL('src/paper.js', root));
  const m = STORY.missions.find(m => m.id === opt.mission.slice(2));
  if (m) opt.place = m.place + (m.dry ? '.dry' : '');
}
let numbers = fs.readFileSync(new URL('src/balance.js', root), 'utf8');
for (const [a, b] of opt.set) {
  if (!numbers.includes(a)) throw new Error(`Nothing in balance.js says "${a}"`);
  numbers = numbers.replace(a, b);
}

/* ---------- the games ---------- */
const house = await tables({ place: opt.place, numbers }),
  { stop } = house;
// drawing is done by the processor here, so more than this swamps the computer
const PAGES = Math.max(1, Math.min(8, os.cpus().length >> 1));
const mechs = opt.mechs ? opt.mechs.split(',') : await house.ask('__g.MINE'),
  lines = opt.squad.split(',').flatMap(n => mechs.map(kind => ({ kind, squad: +n, got: [] }))),
  jobs = [];
// the same game number has the same seed on every line, and in the next run too
for (let i = 0; i < +opt.games; i++) for (const l of lines) jobs.push([l, +opt.seed + i]);
const began = Date.now();
await Promise.all(
  Array.from({ length: PAGES }, async () => {
    for (let next; (next = jobs.shift());) {
      const [l, seed] = next;
      l.got.push(
        await house.play(seed, q => playGame(q), {
          kind: l.kind,
          squad: l.squad,
          mission: opt.mission,
          hand: +opt.hand,
          level: opt.level,
          flags: Object.fromEntries(
            opt.flags
              .split(',')
              .filter(Boolean)
              .map(f => [f, 1]),
          ),
        }),
      );
    }
  }),
);
const mean = (l, f) => l.reduce((a, q) => a + +f(q), 0) / l.length,
  row = (name, l) =>
    console.log(
      name.padEnd(16) +
        `${Math.round(mean(l, q => q.won) * 100)}%`.padStart(6) +
        [
          mean(l, q => q.wave).toFixed(1),
          mean(l, q => q.kills).toFixed(1),
          mean(l, q => q.squad).toFixed(1),
          mean(l, q => q.lost).toFixed(1),
          `${Math.round(mean(l, q => q.time))}s`,
          `${Math.round(mean(l, q => q.limp) * 100)}%`,
          mean(l, q => q.offs).toFixed(1),
          l.filter(q => q.late).length,
          `${Math.round(mean(l, q => q.seen) * 100)}%`,
          `${Math.round(mean(l, q => q.on) * 100)}%`,
          Math.round(mean(l, q => q.far)),
          mean(l, q => q.kept).toFixed(1),
          ...(opt.mission.startsWith('c:') ? [Math.round(mean(l, q => q.money))] : []),
        ]
          .map(s => String(s).padStart(8))
          .join(''),
    );
console.log(
  'mech, squad'.padEnd(16) +
    '   won' +
    [
      'wave',
      'kills',
      'squad’s',
      'lost',
      'time',
      'limping',
      'shut',
      'no end',
      'seen',
      'aimed',
      'metres',
      'kept',
      ...(opt.mission.startsWith('c:') ? ['money'] : []),
    ]
      .map(s => s.padStart(8))
      .join(''),
);
for (const l of lines) row(`${l.kind} +${l.squad}`, l.got);
for (const n of new Set(lines.map(l => l.squad)))
  row(
    `ALL +${n}`,
    lines.filter(l => l.squad === n).flatMap(l => l.got),
  );
console.log(`${opt.games} games a line, ${Math.round((Date.now() - began) / 1000)} s`);
await stop();
