// Plays whole games with a clumsy autopilot, many at once, and says how often it wins. Use it after changing numbers
// in src/balance.js: `npm run balance`. A person plays better than the autopilot, so only compare one run with another.
//
//   --games 12          games for each line
//   --mechs quokka,saltie     which of your mechs, all of them if left out
//   --squad 0,2,4       squad sizes, just you if left out
//   --place outback     sydney, forest, outback, mountains, front, reef, yards, plain, pit, opal or jungle
//   --mission waves     or any other name from src/missions.js
//                       or a mission of the campaign, as c:raid, which goes to its own place
//                       or an odd job in one of the three acts, as c:pests.2, at --place
//   --level normal      or easy or hard
//   --hand 0.4          how unsteady the autopilot's aim is
//   --set 'a=>b'        try a change: replaces text in src/balance.js, for this run only. Can be given more than once
import fs from 'node:fs';
import os from 'node:os';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { noMouse } from './no-mouse.mjs';

const opt = {
  games: 12,
  mechs: '',
  squad: '0',
  place: 'outback',
  mission: 'waves',
  hand: '0.4',
  level: 'normal',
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
  const { STORY } = await import(new URL('src/tide.js', root));
  opt.place = STORY.missions.find(m => m.id === opt.mission.slice(2))?.place ?? opt.place;
}
let numbers = fs.readFileSync(new URL('src/balance.js', root), 'utf8');
for (const [a, b] of opt.set) {
  if (!numbers.includes(a)) throw new Error(`Nothing in balance.js says "${a}"`);
  numbers = numbers.replace(a, b);
}

/* ---------- the autopilot, which runs in the page ---------- */
const player = () => {
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // aims late and not quite right, keeps the distance its weapons like, watches its heat and goes round things
  window.playGame = ({ kind, squad, mission, hand, level }) => {
    const g = __g,
      { S, me } = g;
    g.WANT.mission = mission;
    g.WANT.level = level;
    g.toHangar();
    g.HG.kind = kind;
    g.HG.lo[kind] = { ...g.KIND[kind].def };
    g.SQ.n = squad;
    g.setMech();
    g.paintHangar();
    if (mission.startsWith('c:')) {
      // the company, with a mech for everybody
      const c = g.company;
      g.closeBase();
      c.enter();
      c.begin(level);
      // no lessons
      c.C.d.teach = false;
      const { d } = c.C;
      const add = k => {
        const m = { ...structuredClone(d.mechs[0]), id: 100 + d.mechs.length, k };
        g.HG.lo[k] = { ...g.KIND[k].def };
        m.fit = c.freshFit(k);
        d.mechs.push(m);
        return m.id;
      };
      d.mine = add(kind);
      d.pilots.forEach((p, i) =>
        Object.assign(p, {
          in: i < squad,
          mech: i < squad ? add(['wagtail', 'quoll', 'brolga', 'currawong'][i]) : null,
        }),
      );
      const [id, act] = mission.slice(2).split('.');
      if (act) {
        // everything before that act is behind you
        for (const m of g.STORY.missions) if (m.act < +act || m.now) d.done[m.id] = 'won';
        const place = g.MAP.id;
        d.board = {
          day: d.day,
          jobs: [{ id, place, weather: 'clear', time: id === 'dark' ? 'dark' : 'day' }],
        };
        d.going = c.chores(place)[0];
      } else d.going = c.storyMission(id);
      d.told = true;
      g.openBase();
      document.querySelector('[data-act=launch]').click();
    } else document.getElementById('go').click();
    const m = g.me,
      likes = {
        mg: 75,
        llaser: 170,
        laser: 200,
        cannon: 170,
        flak: 42,
        rail: 420,
        missile: 290,
        swarm: 320,
        hornet: 260,
      },
      arms = m.K.slots.map(s => m.sl[s]).filter(w => w !== 'none'),
      tons = arms.reduce((a, w) => a + g.WP[w].t, 0),
      want = tons / arms.reduce((a, w) => a + g.WP[w].t / likes[w], 0),
      dt = 1 / 30,
      out = { limp: 0, shut: 0, on: 0, seen: 0, far: 0, n: 0 };
    let ox = 0,
      oy = 0,
      side = 1,
      stuck = 0,
      cool = true,
      wasOff = false,
      foe = null;
    for (let i = 0; i < 30 * 60 * 14 && S.mode === 'play'; i++) {
      if (i % 12 === 0) {
        const all = g.mechs.filter(x => x !== m && !x.ally && !x.ship && x.alive);
        foe = all.sort((a, b) => a.p.distanceTo(m.p) - b.p.distanceTo(m.p))[0];
        // a hand that wanders a few metres either side
        ox = ox * 0.6 + (Math.random() - 0.5) * 0.018 * hand;
        oy = oy * 0.6 + (Math.random() - 0.5) * 0.012 * hand;
      }
      if (i % 200 === 0 && Math.random() < 0.5) side *= -1;
      if (i % 60 === 0) {
        const p = `${Math.round(m.p.x / 5)} ${Math.round(m.p.z / 5)}`;
        stuck = p === out.at && (foe ? foe.p.distanceTo(m.p) > want : g.mission().goal?.()) ? 90 : stuck;
        out.at = p;
      }
      cool = cool ? m.heat < 80 : m.heat < 45;
      const K = g.keys;
      for (const k in K) K[k] = 0;
      if (foe) {
        const e = g.cam.position,
          t = foe.p.distanceTo(m.p) / 430,
          // a giant comes apart piece by piece, and then its hull
          part =
            (foe.boss && g.bare(foe) < 1 && foe.hs.find(q => q.sec !== 'CT' && foe.hp[q.sec] > 0)) ||
            foe.hs[0],
          // where it will be, for most guns
          h = {
            x: part.w.x - Math.sin(foe.yaw) * foe.v * t,
            y: part.w.y,
            z: part.w.z - Math.cos(foe.yaw) * foe.v * t,
          },
          d = foe.p.distanceTo(m.p),
          y = Math.atan2(-(h.x - e.x), -(h.z - e.z)) + ox,
          p = Math.atan2(h.y - e.y, Math.hypot(h.x - e.x, h.z - e.z)) + oy;
        // no faster than a hand on a mouse
        g.aim.y += Math.max(-3 * dt, Math.min(3 * dt, wrap(y - g.aim.y) * 0.6));
        g.aim.p += Math.max(-2 * dt, Math.min(2 * dt, (p - g.aim.p) * 0.6));
        const to = Math.atan2(-(foe.p.x - m.p.x), -(foe.p.z - m.p.z)),
          way = d > want * 1.15 ? 0.25 : d < want * 0.6 ? 1.85 : 1.35,
          go = wrap(to + (--stuck > 0 ? 1.6 : way) * side - m.yaw);
        K.KeyA = go > 0.15;
        K.KeyD = go < -0.15;
        K.KeyW = Math.abs(go) < 1.4;
        K.Space = stuck > 60 || (i % 400 < 25 && d < 200);
        const on = Math.abs(wrap(y - g.aim.y)) < 0.05 && foe.track > 0;
        if (foe.track > 0) out.seen++;
        out.far += d;
        out.n++;
        if (on) {
          // never the shot that would shut it down
          const ok = s => !m.sl[s] || m.heat + (g.WP[m.sl[s]].heat || 0) < (cool ? 92 : 70);
          K.KeyF = ok('RA');
          K.KeyE = !K.KeyF || m.cd.RA > 0 ? ok('LA') : ok('LA') && m.heat < 60;
          K.KeyQ = ok('LT') && ok('RT') && m.heat < 60;
          out.on++;
        }
      }
      // nobody near: stay with whatever it is looking after
      // out of a retreat it only runs
      const goal =
        (!foe || foe.p.distanceTo(m.p) > 260 || g.mission().n === g.MISSIONS.retreat.n) &&
        g.mission().goal?.();
      if (goal) {
        const go = wrap(
          Math.atan2(-(goal[0] - m.p.x), -(goal[1] - m.p.z)) + (stuck > 0 ? 1.2 * side : 0) - m.yaw,
        );
        Object.assign(K, { KeyA: go > 0.15, KeyD: go < -0.15, KeyW: Math.abs(go) < 1.4, Space: stuck > 60 });
      }
      // out from under a shell that is coming down, and round a mine
      const shell = g.shells.find(q => q.t < 4 && Math.hypot(q.x - m.p.x, q.z - m.p.z) < 36),
        ahead = [Math.sin(m.yaw), Math.cos(m.yaw)],
        mine = g.mines.find(q => {
          const dx = m.p.x - q.x,
            dz = m.p.z - q.z,
            on = dx * ahead[0] + dz * ahead[1];
          return q.live && on > 0 && on < 32 && Math.abs(dx * ahead[1] - dz * ahead[0]) < 8;
        });
      if (shell) {
        // whichever way is shorter from here: on, or back
        const away = wrap(Math.atan2(-(m.p.x - shell.x), -(m.p.z - shell.z)) - m.yaw);
        Object.assign(K, { KeyA: away > 0.15, KeyD: away < -0.15, KeyW: Math.abs(away) < 1.7, Space: 0 });
      }
      if (mine) {
        const right = (m.p.x - mine.x) * ahead[1] - (m.p.z - mine.z) * ahead[0] < 0;
        Object.assign(K, { KeyA: right, KeyD: !right });
        // too late to go round
        if (Math.hypot(mine.x - m.p.x, mine.z - m.p.z) < 14) K.Space = 1;
      }
      if (i % 30 === 0) g.dropFlares?.(m);
      g.step(dt);
      if (m.off > 0) {
        out.shut += dt;
        if (!wasOff) out.offs = (out.offs || 0) + 1;
      }
      wasOff = m.off > 0;
      if (m.limp < 1) out.limp += dt;
    }
    return {
      won: S.won || (S.mode === 'end' && m.alive && !S.failed),
      // spans standing, or ferries through
      kept: parseInt(g.mission().tale?.() ?? 0) || 0,
      // in the campaign: what is left of the pay once everything is mended
      money: (() => {
        const { C, mending } = g.company,
          R = C.on && C.d.result;
        if (!R) return 0;
        return R.lines.reduce((a, [, n]) => a + n, 0) - C.d.mechs.reduce((a, q) => a + mending(q), 0);
      })(),
      late: S.mode === 'play',
      wave: S.wave,
      time: S.time,
      kills: g.G1.kills,
      squad: g.G1.squad,
      lost: g.mechs.filter(x => x.ally && !x.alive).length,
      limp: out.limp / S.time,
      offs: out.offs || 0,
      seen: out.seen / out.n,
      on: out.on / out.n,
      far: out.far / out.n,
    };
  };
};

/* ---------- the games ---------- */
const server = await serve(0),
  url = `http://127.0.0.1:${server.address().port}/#${opt.place}`,
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-renderer-backgrounding',
    ],
  });
const stop = async e => {
  if (e) console.log(e.message);
  await browser.close();
  server.close();
  process.exit(e ? 1 : 0);
};
process.on('unhandledRejection', stop);
process.on('uncaughtException', stop);
const three = fs.readFileSync(new URL('node_modules/three/build/three.module.min.js', root));
const table = async () => {
  const page = await (await browser.newContext({ viewport: { width: 320, height: 200 } })).newPage();
  page.on('pageerror', e => console.log('ERROR', (e.stack || e.message).slice(0, 400)));
  await page.addInitScript(noMouse);
  await page.addInitScript(() => (window.__stop = true));
  await page.addInitScript(player);
  // no physics: it only changes how rubble falls, and takes most of the time
  await page.route(/^https?:/, r => {
    const u = r.request().url();
    if (u.endsWith('three.module.min.js'))
      return r.fulfill({
        contentType: 'text/javascript',
        headers: { 'access-control-allow-origin': '*' },
        body: three,
      });
    if (!u.startsWith('http://127.0.0.1')) return r.abort();
    if (u.endsWith('/src/balance.js')) return r.fulfill({ contentType: 'text/javascript', body: numbers });
    return r.continue();
  });
  await page.goto(url, { timeout: 90000 });
  await page.waitForFunction('window.__ready', null, { timeout: 90000 });
  return page;
};
// drawing is done by the processor here, so more than this swamps the computer
const PAGES = Math.max(1, Math.min(8, os.cpus().length >> 1));
const pages = await Promise.all(Array.from({ length: PAGES }, table));
const mechs = opt.mechs ? opt.mechs.split(',') : await pages[0].evaluate('__g.MINE'),
  lines = opt.squad.split(',').flatMap(n => mechs.map(kind => ({ kind, squad: +n, got: [] }))),
  jobs = [];
for (let i = 0; i < +opt.games; i++) for (const l of lines) jobs.push(l);
const began = Date.now();
await Promise.all(
  pages.map(async p => {
    for (let l; (l = jobs.shift());)
      l.got.push(
        await p.evaluate(q => playGame(q), {
          kind: l.kind,
          squad: l.squad,
          mission: opt.mission,
          hand: +opt.hand,
          level: opt.level,
        }),
      );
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
