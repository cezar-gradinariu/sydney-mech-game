// Plays the game in a real browser, much faster than real time, and checks that nothing is broken.
// Run with: npm test
// While you work, npm test -- --changed runs only what your changes can have touched since it last passed: see passed.mjs
// Chance is the same every time. SEED=7 npm test plays with other luck
import { AsyncLocalStorage } from 'node:async_hooks';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { build } from '../tools/build.mjs';
import { serve } from '../tools/serve.mjs';
import { noMouse } from '../tools/no-mouse.mjs';
import { remember, same } from './passed.mjs';
import { TOOK } from './took.mjs';
import { player } from '../tools/player.mjs';

const root = new URL('../', import.meta.url);
const shots = new URL('tests/shots/', root);
fs.mkdirSync(shots, { recursive: true });

// the same library versions the game loads, served from node_modules so tests need no network
const libs = {
  'three.module.min.js': 'three/build/three.module.min.js',
  'rapier.mjs': '@dimforge/rapier3d-compat/rapier.mjs',
};

// an autopilot with perfect aim, added to every page
const autopilot = () => {
  window.pilot = (g, i) => {
    const m = g.me;
    const foe = g.mechs
      .filter(x => x !== m && !x.ally && x.alive)
      .sort((a, b) => a.p.distanceTo(m.p) - b.p.distanceTo(m.p))[0];
    if (!foe) return void Object.keys(g.keys).forEach(k => (g.keys[k] = 0));
    const h = foe.hs[0].w,
      e = g.cam.position,
      dx = h.x - e.x,
      dz = h.z - e.z;
    g.aim.y = Math.atan2(-dx, -dz);
    g.aim.p = Math.atan2(h.y - e.y, Math.hypot(dx, dz));
    const turn = Math.atan2(Math.sin(g.aim.y - m.yaw), Math.cos(g.aim.y - m.yaw));
    const cool = m.heat < 70;
    // nothing hit for a while means something is in the way, so walk round it for a bit
    const left = g.mechs.reduce(
      (n, x) => (x === m || x.ally ? n : n + Object.values(x.hp).reduce((a, b) => a + b, 0)),
      0,
    );
    if (left !== pilot.left) Object.assign(pilot, { left, since: i });
    if (i < pilot.since) pilot.since = i;
    const idle = i - pilot.since,
      round = idle % 700 > 200;
    if (round) {
      const way = ((idle / 700) | 0) % 2 ? 1.3 : -1.3,
        off = Math.atan2(Math.sin(g.aim.y + way - m.yaw), Math.cos(g.aim.y + way - m.yaw));
      Object.assign(g.keys, { KeyA: off > 0.2, KeyD: off < -0.2, KeyW: true });
    } else Object.assign(g.keys, { KeyA: turn > 0.3, KeyD: turn < -0.3, KeyW: foe.p.distanceTo(m.p) > 110 });
    Object.assign(g.keys, { KeyF: true, KeyE: cool, KeyQ: cool, Space: i % 260 < 50 && Math.abs(m.v) < 6 });
  };
};

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
  if (ok) return;
  failed++;
  const part = opened.getStore();
  if (part) part.failed = true;
};

const server = await serve(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});

// the pages each part opened, so they can be closed when it ends: a whole world each is a lot of memory. And whether it
// failed, or did something the browser can't follow
const opened = new AsyncLocalStorage();
const open = async (options = {}) => {
  const context = await browser.newContext({ viewport: { width: 1200, height: 700 }, ...options.context });
  const page = await context.newPage(),
    part = opened.getStore();
  part.pages.push(page);
  // on GitHub everything runs every time, so there is no need to know
  if (!process.env.CI) {
    const note = () => page.coverage.startJSCoverage({ resetOnNavigation: false }),
      reload = page.reload.bind(page);
    await note();
    // a page that is loaded again forgets what ran before, so that is asked for first. When the game does it by itself,
    // or closes the page, it is too late
    let loads = 0;
    page.reload = async () => {
      part.seen.push(...(await page.coverage.stopJSCoverage()));
      await note();
      loads--;
      return reload();
    };
    page.on('domcontentloaded', () => ++loads > 1 && (part.unsure = true));
    page.on('close', () => (part.unsure ||= !part.done));
  }
  // a picture or a page can take two minutes where there is no graphics card, with other parts running beside it
  page.setDefaultTimeout(+process.env.WAIT || 180000);
  page.setDefaultNavigationTimeout(360000);
  const errors = [];
  page.on('pageerror', e => errors.push((e.stack || e.message).split('\n').slice(0, 8).join(' ')));
  // stop the live loop: the tests step the game by hand
  await page.addInitScript(noMouse);
  await page.addInitScript(n => Object.assign(window, { __stop: true, __seed: n }), +(process.env.SEED ?? 1));
  await page.addInitScript(autopilot);
  await page.route(
    u => /^http/.test(u.protocol) && u.hostname !== '127.0.0.1',
    r => {
      if (options.offline) return r.abort();
      const lib = Object.keys(libs).find(k =>
        r
          .request()
          .url()
          .endsWith('/' + k),
      );
      if (!lib || (options.noLibs && lib !== 'three.module.min.js')) return r.abort();
      const body = fs.readFileSync(new URL('node_modules/' + libs[lib], root));
      return r.fulfill({
        contentType: 'text/javascript',
        headers: { 'access-control-allow-origin': '*' },
        body,
      });
    },
  );
  await page.goto(options.url || url, { timeout: 180000 });
  await page.waitForFunction('window.__ready', null, { timeout: 180000 });
  // straight to the map, where the buttons are, unless it's the first page that is wanted
  if (!options.home) await page.evaluate(() => __g.front('fight', true));
  return { page, errors };
};

// each mech, as it comes, against the first waves
const fights = async (page, kinds) => {
  for (const kind of kinds) {
    const fight = k => {
      const g = __g;
      g.toHangar();
      g.HG.kind = k;
      g.HG.lo[k] = { ...g.KIND[k].def };
      g.setMech();
      g.paintHangar();
      document.getElementById('go').click();
      let top = 0;
      for (let i = 0; i < 20000 && g.S.mode === 'play' && g.G1.kills < 5; i++) {
        pilot(g, i);
        g.step(0.033);
        top = Math.max(top, Math.abs(g.me.v) * 3.6);
      }
      return {
        kills: g.G1.kills,
        top: Math.round(top),
        sane: Number.isFinite(g.me.p.x + g.me.p.y + g.me.p.z),
      };
    };
    // enemies vary, so now and then even perfect aim loses: one Bilby fight in a hundred. The Possum, a scout, loses about
    // half, so it only has to get into the second wave, which it does nine times in ten
    const need = kind === 'possum' ? 3 : 5;
    let r,
      goes = 0;
    do r = await page.evaluate(fight, kind);
    while (++goes < 5 && r.sane && r.kills < need);
    check(
      `${kind} fights`,
      r.sane && r.kills >= need,
      `${r.kills} kills, top speed ${r.top} km/h, go ${goes}`,
    );
  }
};
// the later mechs: they fight, stand on the ground, and come apart
const later = kinds => async () => {
  const { page, errors } = await open();
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  await fights(page, kinds);
  const off = await page.evaluate(
    kinds =>
      kinds.flatMap(k => {
        const g = __g,
          bad = [],
          tag = document.querySelector(`[data-mech=${k}] small`).textContent;
        if (tag !== `${g.KIND[k].t} t`) bad.push(`${k} is marked ${tag}`);
        g.toHangar();
        g.HG.kind = k;
        g.setMech();
        g.openBay();
        for (let i = 0; i < 60; i++) g.step(0.04);
        document.getElementById('vb').click();
        for (let i = 0; i < 10; i++) g.step(0.04);
        // the soles, a little below the ankles. A leg that folds in three has a taller foot
        for (const l of g.B.m.legs) {
          // on six legs the foot is part of the shin
          if (l.six) continue;
          const y = l.an.matrixWorld.elements[13] / g.KIND[k].sc;
          if (Math.abs(y - 0.8 - (l.bend ? l.bend.sole + 0.1 : 0)) > 0.35)
            bad.push(`${k} ${l.key} ankle at ${y.toFixed(2)}`);
        }
        return bad;
      }),
    kinds,
  );
  check(
    `${kinds.join(', ')} stand on the ground`,
    !off.length && !errors.length,
    errors[0] || off.join(', '),
  );
};

const bayAndFights = async () => {
  const { page, errors } = await open();
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  check('game starts, physics loads', true);

  // mech bay
  await page.click('#fit');
  await page.click('#xb');
  await page.evaluate(() => {
    for (let i = 0; i < 80; i++) __g.step(0.04);
    __g.draw();
  });
  await page.screenshot({ path: new URL('bay.png', shots).pathname });
  const bay = await page.evaluate(() => {
    const g = __g,
      bad = [];
    let n = 0;
    const look = where => {
      g.step(0.04);
      for (const c of g.B.comps) {
        g.B.sel = null;
        g.pickComp(c.c);
        n++;
        if (!document.querySelector('#info2 p').textContent) bad.push(`${where}: ${c.c}`);
      }
    };
    for (const k of g.MINE) {
      g.HG.kind = k;
      g.HG.lo[k] = { ...g.KIND[k].def };
      g.view2(false);
      look(k);
    }
    for (const slot of ['RA', 'LT'])
      for (const w of g.fits2(slot)) {
        if (w === 'none') continue;
        g.HG.lo.saltie[slot] = w;
        g.B.slot = slot;
        g.view2(true);
        look(w);
      }
    g.HG.kind = 'frilled';
    for (const w of g.fits2('CM')) {
      if (w === 'none') continue;
      g.HG.lo.frilled.CM = w;
      g.B.slot = 'CM';
      g.view2(true);
      look(w);
      g.view2(false);
      look(w);
    }
    g.HG.lo.frilled = { ...g.KIND.frilled.def };
    return { n, bad };
  });
  check('every mech and weapon part has a note', !bay.bad.length, bay.bad.join(', ') || `${bay.n} parts`);

  const wet = await page.evaluate(() => __g.leaves.filter(t => __g.sd(t[0], t[2]) < 4).length);
  check('no tree stands in the water', wet === 0, `${wet} wet`);

  // where forty waves come from: always inside the map, never close, never twice from the same side
  const sides = await page.evaluate(() => {
    const g = __g,
      seen = new Set(),
      bad = [];
    let last = null,
      split = 0;
    g.reset();
    for (let i = 0; i < 40; i++) {
      for (const m of g.mechs) if (m !== g.me) m.alive = false;
      g.startWave();
      const [a, b] = g.S.from;
      if (a === last) bad.push(`${a} twice`);
      if (b) split++;
      last = a;
      seen.add(a);
      for (const m of g.mechs)
        if (m !== g.me) {
          const d = Math.hypot(m.p.x - g.me.p.x, m.p.z - g.me.p.z);
          // those who hide do it closer by
          if (d < (g.tactic() === 'ambush' ? 190 : 220) || Math.hypot(m.p.x + 50, m.p.z - 100) > 1750)
            bad.push(`${m.K.name} at ${d | 0} m`);
        }
    }
    g.reset();
    return { bad, seen: seen.size, split };
  });
  check(
    'waves come from changing directions',
    !sides.bad.length && sides.seen >= 5 && sides.split > 0,
    sides.bad[0] || `${sides.seen} directions, ${sides.split} splits`,
  );

  // zoom depends on the weapons, and mute and the key list work everywhere
  const zoom = await page.evaluate(() => {
    const g = __g,
      out = {};
    for (const [name, lo] of Object.entries({
      rail: { RA: 'rail', LA: 'none', LT: 'none', RT: 'none' },
      laser: { RA: 'laser', LA: 'none', LT: 'none', RT: 'none' },
      flak: { RA: 'flak', LA: 'none', LT: 'none', RT: 'none' },
    })) {
      g.toHangar();
      g.HG.kind = 'saltie';
      g.HG.lo.saltie = lo;
      g.setMech();
      g.paintHangar();
      document.getElementById('go').click();
      for (let i = 0; i < 4; i++) g.setZoom(g.zoom + 1);
      for (let i = 0; i < 40; i++) g.step(0.033);
      out[name] = g.cam.zoom;
    }
    g.setZoom(1);
    g.HG.lo.saltie = { ...g.KIND.saltie.def };
    g.toHangar();
    g.HG.kind = 'frilled';
    g.setMech();
    g.paintHangar();
    return out;
  });
  check(
    'zoom suits the weapons',
    zoom.rail === 3 && zoom.laser === 2 && zoom.flak === 1,
    JSON.stringify(zoom),
  );
  const shown = () => page.evaluate(() => [__g.muted, !document.getElementById('keys').hidden].join());
  const states = [await shown()];
  for (const k of ['m', 'h', 'm', 'h']) {
    await page.keyboard.press(k);
    states.push(await shown());
  }
  check(
    'M mutes and H shows the keys',
    states.join(' ') === 'false,false true,false true,true false,true false,false',
    states.join(' '),
  );

  const over = await page.evaluate(() => {
    const g = __g;
    g.HG.kind = 'bilby';
    g.HG.lo.bilby = { RA: 'rail', LA: 'rail', LT: 'swarm' };
    g.paintHangar();
    const blocked = document.getElementById('bgo').disabled;
    g.HG.lo.bilby = { ...g.KIND.bilby.def };
    g.paintHangar();
    return blocked && !document.getElementById('bgo').disabled;
  });
  check('overweight mechs cannot launch', over);

  // actuators make a mech quicker for the weight, and are saved
  const motors = await page.evaluate(() => {
    const g = __g,
      out = {},
      sprint = () => {
        g.reset();
        g.S.mode = 'play';
        g.S.next = 99;
        g.me.p.set(330, g.ground(330, 130, 60), 130);
        const yaw = g.me.yaw;
        g.keys.KeyW = g.keys.KeyA = 1;
        for (let i = 0; i < 20; i++) g.step(0.03);
        g.keys.KeyW = g.keys.KeyA = 0;
        return [g.me.v, Math.abs(g.me.yaw - yaw)];
      };
    g.HG.kind = 'frilled';
    g.setMech();
    const slow = sprint();
    g.openBay();
    const click = q => document.querySelector(q).click();
    const load = () => parseFloat(document.getElementById('wn').textContent),
      was = load();
    for (const [a, s] of [
      ['spd', 'RL'],
      ['acc', 'HP'],
      ['turn', 'HP'],
    ]) {
      click('[data-tab=l]');
      click(`#bin [data-it="a:${a}"]`);
      click(`.sec[data-sec=${s}]`);
    }
    out.tonnes = +(load() - was).toFixed(1);
    out.saved = Object.values(JSON.parse(localStorage.getItem('sumi-mech-hangar')).ac.frilled).join('');
    const fast = sprint();
    out.speed = +(fast[0] / slow[0]).toFixed(2);
    out.turn = +(fast[1] / slow[1]).toFixed(2);
    g.toHangar();
    document.getElementById('std').click();
    out.reset = Object.values(g.HG.ac.frilled).join('');
    return out;
  });
  check(
    'actuators add speed and agility for their weight',
    Math.abs(motors.tonnes - 2.5) < 0.15 &&
      motors.saved === '111' &&
      motors.speed > 1.4 &&
      motors.turn > 1.2 &&
      motors.reset === '000',
    JSON.stringify(motors),
  );

  // the aim wanders only when zoomed in, and only a little
  const sway = await page.evaluate(() => {
    const g = __g;
    document.getElementById('go').click();
    g.S.next = 99;
    const wander = z => {
      g.setZoom(z);
      for (let i = 0; i < 40; i++) g.step(0.033);
      let a = 9,
        b = -9;
      for (let i = 0; i < 200; i++) {
        g.step(0.033);
        a = Math.min(a, g.cam.rotation.y);
        b = Math.max(b, g.cam.rotation.y);
      }
      return +((b - a) * 1000).toFixed(1);
    };
    const out = [wander(1), wander(2)];
    g.setZoom(1);
    g.toHangar();
    return out;
  });
  check(
    'zooming in makes the aim wander a little',
    sway[0] < 0.1 && sway[1] > 2 && sway[1] < 16,
    sway.join(', '),
  );

  // armour steps change weight and armour together, and are saved
  await page.evaluate(() => {
    __g.HG.kind = 'frilled';
    __g.setMech();
    __g.openBay();
  });
  const read = () =>
    page.evaluate(() => {
      const g = __g;
      return {
        core: g.me.max.CT,
        leg: g.me.max.LL,
        load: parseFloat(document.getElementById('wn').textContent),
        saved: JSON.parse(localStorage.getItem('sumi-mech-hangar') || '{}').ar?.[g.HG.kind],
      };
    });
  const step = (sec, d) =>
    page.evaluate(
      ([s, d]) => {
        const click = q => document.querySelector(q).click();
        click(`.sec[data-sec=${s}] [data-plate="${d}"]`);
      },
      [sec, d],
    );
  const before = await read();
  await step('CT', 1);
  await step('CT', 1);
  await step('LL', -1);
  const after = await read();
  await page.click('#std');
  const again = await read();
  check(
    'armour can be moved between sections',
    Math.abs(after.core / before.core - 1.4) < 0.01 &&
      Math.abs(after.leg / before.leg - 0.8) < 0.01 &&
      after.load > before.load &&
      after.saved.CT === 2 &&
      after.saved.LL === -1 &&
      again.core === before.core &&
      again.load === before.load,
    `core ${before.core | 0} to ${after.core | 0}, ${before.load} to ${after.load} t`,
  );

  // the same by hand: parts dragged on, between mounts, and off again
  await page.evaluate(() => {
    for (let i = 0; i < 60; i++) __g.step(0.04);
  });
  const middle = async q => {
    const r = await page.locator(q).boundingBox();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  const bin = it => `#bin [data-it="${it}"]`,
    on = (s, it) => `.sec[data-sec=${s}] ` + (it ? `[data-it="${it}"]` : '.sh');
  const drag = async (from, to) => {
    await page.mouse.move(...(await middle(from)));
    await page.mouse.down();
    await page.mouse.move(...(Array.isArray(to) ? to : await middle(to)), { steps: 4 });
    await page.mouse.up();
    // where it stands after a refit
    await page.evaluate(() => __g.step(0.04));
    return page.evaluate(() => Object.values(__g.HG.lo.frilled).join());
  };
  const stand = await page.evaluate(() => Object.values(__g.HG.lo.frilled).join());
  const moves = [
    await drag(on('RA', 'w:cannon'), on('LA')), // the two arms swap
    await drag(bin('w:missile'), on('RA')), // an arm won't take missiles
    await drag(on('LT', 'w:missile'), [300, 30]), // off the mech
    await drag(bin('w:flak'), on('RA')), // in place of the laser
    await page.click('[data-tab=x]').then(() => drag(bin('c:ams'), on('CT'))),
    await drag(on('CT', 'c:flare'), bin('m:loader')),
  ];
  check(
    'parts can be dragged on and off the mech',
    stand === 'cannon,laser,missile,flare' &&
      moves.join(' ') ===
        'laser,cannon,missile,flare laser,cannon,missile,flare laser,cannon,none,flare flak,cannon,none,flare flak,cannon,none,both flak,cannon,none,ams',
    moves.join(' '),
  );
  await page.click('#std');
  // the cards make the shape of a body, and each one covers its own section
  const body = await page.evaluate(() => {
    const g = __g,
      bad = [];
    // the Black Rock isn't built like a walker, and stands as it is behind them
    for (const k of [...g.MINE.filter(q => q !== 'frilled' && !g.KIND[q].by), 'frilled']) {
      document.querySelector(`[data-mech=${k}]`).click();
      for (let i = 0; i < 60; i++) g.step(0.04);
      for (const e of document.querySelectorAll('.sec')) {
        const s = e.dataset.sec,
          r = e.getBoundingClientRect(),
          q = g.B.comps.find(c => c.c === ({ HD: 'cockpit', CT: 'core', HP: 'hips' }[s] || s));
        if (q.x < r.left || q.x > r.right || q.y < r.top || q.y > r.bottom) bad.push(`${k} ${s}`);
      }
    }
    return bad;
  });
  // the next-mech arrow goes round them all, lightest first, and heavier ones fill more of the same room
  const sizes = await page.evaluate(() => {
    const g = __g,
      out = [];
    // the factions' own mechs aren't in the hangar
    for (const k of g.MINE.filter(k => !g.KIND[k].by || g.KIND[k].rare)) {
      document.getElementById('nextm').click();
      for (let i = 0; i < 120; i++) g.step(0.04);
      const r = q => document.querySelector(`.sec[data-sec=${q}]`).getBoundingClientRect();
      out.push([g.HG.kind, Math.round(r('LL').bottom - r('CT').top), Math.round(g.cam.position.z * 10)]);
    }
    return out;
  });
  const tall = k => sizes.find(s => s[0] === k)[1];
  check(
    'the arrows change mech, and bigger ones fill more of the same bay',
    sizes.map(s => s[0]).join() ===
      'wolfspider,cockatosaurus,wombat,echidna2,cockatoo,pelican,kangaroo,blackrock,greatwhite,saltie,wren,bilby,lorikeet,stingray,gecko,quoll,possum,wallaby,brolga,funnelweb,frilled' &&
      tall('wren') < tall('bilby') - 10 &&
      tall('bilby') < tall('frilled') - 25 &&
      tall('frilled') < tall('saltie') - 25 &&
      Math.max(...sizes.map(s => s[1])) <= tall('saltie') + 12 &&
      sizes.every(s => Math.abs(s[2] - sizes[0][2]) <= 1),
    sizes.join(' | '),
  );
  check('every card covers its own section', !body.length, body.join(', '));

  // engines, plating, extras and the room for them
  const inside = await page.evaluate(() => {
    const g = __g,
      K = g.KIND,
      out = { bad: [] },
      click = q => document.querySelector(q).click(),
      fit = (tab, it, s) => {
        click(`[data-tab=${tab}]`);
        click(`#bin [data-it="${it}"]`);
        click(`.sec[data-sec=${s}]`);
        g.step(0.04);
        const said = document.getElementById('fhint').textContent;
        dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
        return said;
      };
    for (const k of g.MINE.filter(k => !K[k].by || K[k].rare)) {
      click(`[data-mech=${k}]`);
      click('#std');
      for (let i = 0; i < 40; i++) g.step(0.04);
      if (g.load(k) > K[k].t) out.bad.push(`${k} weighs ${g.load(k)}`);
      for (const s in K[k].room) if (g.used(k, s) > K[k].room[s]) out.bad.push(`${k} ${s} is crammed`);
      // the way it comes, it can run all day
      const n = Object.values(g.HG.mod[k]).reduce((a, q) => a + (q.sink || 0), 0),
        f = g.heatFlow(K[k], g.ENGINE[g.HG.eng[k]], n, 1);
      if (f.shed - f.make < 5) out.bad.push(`${k} runs hot`);
    }
    for (const p of Object.values(g.PLATING)) if (p.k <= 0.5 || p.k > 1.5) out.bad.push(`${p.n} ×${p.k}`);
    click('[data-mech=frilled]');
    for (let i = 0; i < 40; i++) g.step(0.04);
    const was = { speed: g.me.act.spd, core: g.me.max.CT, load: g.load('frilled') };
    out.refused = [
      fit('e', 'e:buffalo', 'LA'),
      fit('e', 'e:cyclone', 'CT'),
      fit('p', 'p:laminate', 'LL'),
      fit('h', 'm:optics', 'HP'),
    ];
    out.same = g.load('frilled') === was.load;
    fit('e', 'e:brumby', 'CT');
    out.faster = +(g.me.act.spd / was.speed).toFixed(2);
    fit('p', 'p:laminate', 'CT');
    out.tougher = +(g.me.max.CT / was.core).toFixed(2);
    out.arm = g.used('frilled', 'LA');
    // the plating lies in every armoured section, and can be taken out again from any of them
    const lies = () => document.querySelectorAll('.sec [data-it="p:laminate"]').length;
    out.lies = [lies()];
    click('.sec[data-sec=LA] [data-it="p:laminate"]');
    click('#out');
    out.lies.push(lies(), g.used('frilled', 'LA'), g.me.max.CT / was.core);
    fit('p', 'p:laminate', 'CT');
    fit('h', 'm:optics', 'HD');
    out.head = [
      g.me.mod.HD.optics,
      g.me.max.HD,
      document.querySelectorAll('.sec[data-sec=HD] .it').length,
    ].join();
    out.saved = JSON.parse(localStorage.getItem('sumi-mech-hangar')).eng.frilled;
    out.stop = document.getElementById('bgo').disabled;
    // picking a section lists only what goes there
    click('.sec[data-sec=HD] .sh');
    out.list = [...document.querySelectorAll('#bin .it')].map(e => e.dataset.it).join(' ');
    click('#std');
    return out;
  });
  check(
    'engines, plating and head parts fit, or say why not',
    !inside.bad.length &&
      inside.refused.every(t => /core|No room|only in/.test(t)) &&
      inside.same &&
      inside.faster > 1.1 &&
      inside.tougher === 1.5 &&
      inside.arm === 4 &&
      inside.lies.join() === '8,0,2,1' &&
      inside.head === '1,60,2' &&
      inside.saved === 'brumby' &&
      inside.stop &&
      inside.list === 'm:pad m:optics m:scope m:fogeye m:cooled m:owl m:computer m:scanner',
    JSON.stringify(inside),
  );

  // a part dropped on another of its group takes its place, and resting on a part tells you about it
  const rows = [];
  await page.evaluate(() => {
    __g.openBay();
    for (let i = 0; i < 40; i++) __g.step(0.04);
  });
  await page.click('[data-tab=x]');
  await drag(bin('c:ams'), on('CT', 'c:flare'));
  rows.push(await page.evaluate(() => __g.HG.lo.frilled.CM));
  await page.click('[data-tab=l]');
  await drag(bin('a:acc'), on('HP'));
  await drag(bin('a:turn'), on('HP', 'a:acc'));
  rows.push(await page.evaluate(() => Object.values(__g.HG.ac.frilled).join('')));
  await page.click('[data-tab=k]');
  await drag(bin('m:sink'), on('CT', 'e:wallaby'));
  rows.push(await page.evaluate(() => `${__g.HG.eng.frilled}${__g.HG.mod.frilled.CT.sink}`));
  await page.click('[data-tab=e]');
  await drag(bin('e:possum'), on('CT', 'e:wallaby'));
  rows.push(await page.evaluate(() => __g.HG.eng.frilled));
  // as many boxes as there are slots, each part as many as it takes
  rows.push(
    await page.evaluate(() => {
      const g = __g;
      return [...document.querySelectorAll('.sec')].every(e => {
        const n = [...e.querySelectorAll('.it')].reduce((a, b) => a + +b.style.getPropertyValue('--n'), 0);
        return n + e.querySelectorAll('.fr').length === g.KIND.frilled.room[e.dataset.sec];
      });
    }),
  );
  await page.click('#std');
  await page.evaluate(() => __g.step(0.04));
  const tip = page.locator('#tip');
  await page.mouse.move(300, 30);
  // timed by the page itself, as a busy computer may not look again until long after
  await page.evaluate(() => {
    const e = document.getElementById('tip');
    let from = 0;
    document.getElementById('bay').addEventListener('pointerover', () => (from = performance.now()), true);
    new MutationObserver(() => e.hidden || (window.__waited ??= performance.now() - from)).observe(e, {
      attributeFilter: ['hidden'],
    });
  });
  await page.mouse.move(...(await middle(on('LA', 'w:laser'))));
  await tip.waitFor();
  rows.push(await page.evaluate(() => window.__waited < 400));
  rows.push(/Heavy laser[^]*Damage\/sec/.test(await tip.textContent()));
  await page.mouse.move(300, 30);
  rows.push(await tip.isVisible());
  check(
    'parts of a kind replace each other, slots are drawn, and details show after a moment',
    rows.join(' ') === 'ams 001 wallaby3 possum true false true false',
    rows.join(' '),
  );

  // every button that is only a drawing says what it does, with a part in hand too
  await page.click('[data-tab=w]');
  await page.click('#bin [data-it="w:mg"]');
  const said = {};
  for (const b of [
    '#strip',
    '#thin',
    '#auto',
    '#fill',
    '[data-sec=CT] [data-plate="-1"]',
    '[data-sec=CT] [data-plate="1"]',
  ]) {
    await page.mouse.move(300, 30);
    await page.hover(b);
    await tip.waitFor({ timeout: 3000 }).catch(() => {});
    said[b] = (await tip.isVisible()) ? await tip.textContent() : '';
    if (b === '#thin') await page.screenshot({ path: new URL('tip.png', shots).pathname });
  }
  await page.keyboard.press('Escape');
  const words = Object.values(said);
  check(
    'the buttons in the bay explain themselves, even while a part is held',
    new Set(words).size === 6 && words.every(w => w.length > 25) && /from 125 to 1\d\d/.test(words[4]),
    JSON.stringify(words),
  );

  // heat from the engine, sinks to shed it, and a head that can be lost
  const hot = await page.evaluate(() => {
    const g = __g,
      out = {},
      run = (eng, sinks, throttle) => {
        g.HG.eng.frilled = eng;
        g.HG.mod.frilled.CT = { sink: sinks };
        g.setMech();
        g.reset();
        g.S.mode = 'play';
        g.S.next = 99;
        g.me.p.set(100, g.ground(100, 500, 60), 500);
        // up to speed first, then measured
        for (let i = 0; i < 200; i++) {
          if (i === 100) g.me.heat = 50;
          g.me.p.set(100, g.me.p.y, 500);
          g.keys.KeyW = throttle;
          g.step(0.03);
        }
        g.keys.KeyW = 0;
        return Math.round(g.me.heat - 50);
      };
    out.stand = run('wallaby', 2, 0);
    out.walk = run('wallaby', 2, 1);
    out.big = run('cyclone', 0, 1);
    out.sinks = run('cyclone', 4, 1);
    out.zoom = [g.setZoom(9), g.zoom][1];
    g.HG.mod.frilled.HD = { optics: 1, scanner: 1 };
    g.setMech();
    const far = g.mySight();
    out.zoomed = [g.setZoom(9), g.zoom][1];
    g.startWave();
    const m = g.mechs[1];
    m.p.copy(g.me.p);
    m.p.x += 150;
    m.p.y = -150;
    g.pose(m, 0);
    for (let i = 0; i < 9; i++) g.contactStep(0.1);
    out.felt = m.seen;
    // without the scanner it is out of sight again
    g.me.mod.HD = {};
    g.HG.mod.frilled.HD = {};
    m.track = 0;
    for (let i = 0; i < 9; i++) g.contactStep(0.1);
    out.blind = m.seen;
    out.head = +(far / g.mySight()).toFixed(2);
    g.setZoom(1);
    g.reset();
    document.getElementById('std').click();
    g.openBay();
    return out;
  });
  check(
    'big engines run hot, sinks cool them, and the head sees further with the right parts in it',
    hot.stand < hot.walk &&
      hot.walk < hot.sinks &&
      hot.sinks < hot.big &&
      hot.big > 0 &&
      hot.zoomed === hot.zoom + 1 &&
      hot.felt === true &&
      hot.blind === false &&
      hot.head === 1.45,
    JSON.stringify(hot),
  );

  // another bay for every mech, never the same twice running, and the load-out can be put away
  const moves2 = await page.evaluate(() => {
    const g = __g,
      seen = [],
      now = () => g.hall.children.findIndex(c => c.visible && c.userData.place !== undefined),
      out = {};
    g.step(0.04);
    seen.push(now());
    for (let i = 0; i < 12; i++) {
      document.getElementById('nextm').click();
      for (let j = 0; j < 45; j++) g.step(0.04);
      seen.push(now());
    }
    out.twice = seen.some((s, i) => i && s === seen[i - 1]);
    out.places = new Set(seen).size;
    document.getElementById('vb').click();
    g.step(0.04);
    const hid = q =>
      getComputedStyle(document.querySelector(q)).display === 'none' || document.querySelector(q).hidden;
    out.bare = hid('#cards') && hid('#panels') && !hid('#nextm');
    document.getElementById('vb').click();
    g.step(0.04);
    out.back = !hid('#cards') && !hid('#panels');
    // one after another, each while the last is still riding in
    out.most = 0;
    for (const k of ['greatwhite', 'saltie', 'wren', 'pelican', 'frilled']) {
      document.querySelector(`[data-mech=${k}]`).click();
      for (let j = 0; j < 8; j++) g.step(0.04);
      out.most = Math.max(out.most, g.bay.children.length);
    }
    for (let j = 0; j < 45; j++) g.step(0.04);
    // the hall, the mech and its shadow
    out.left = g.bay.children.length;
    return out;
  });
  check(
    'every mech comes with another bay, and the load-out can be hidden',
    !moves2.twice && moves2.places >= 3 && moves2.bare && moves2.back,
    JSON.stringify(moves2),
  );
  check(
    'changing mech in a hurry leaves none behind',
    moves2.most <= 4 && moves2.left === 3,
    `at most ${moves2.most} things in the bay, ${moves2.left} at the end`,
  );

  // every mech can show everything it does in a fight, and nothing of it is left behind
  const paced = await page.evaluate(() => {
    const g = __g,
      $ = id => document.getElementById(id),
      names = () => [...$('moves').children].map(b => b.textContent),
      out = { missed: [], stuck: [], high: 0 },
      inWorld = g.scene.children.length;
    $('mv').click();
    out.bare = $('bay').classList.contains('bare') && !$('moves').hidden;
    for (const k of ['saltie', 'wolfspider', 'echidna2', 'wren', 'pelican']) {
      document.querySelector(`[data-mech=${k}]`).click();
      for (let i = 0; i < 45; i++) g.step(0.04);
      const seen = new Set(),
        turned = new Set();
      out[k] = names().slice(8).join();
      for (let i = 0; i < 30 * 48; i++) {
        g.step(1 / 30);
        const now = $('moves').querySelector('.now').textContent;
        seen.add(now);
        if (now === 'Walk') turned.add(g.B.m.legs[0].h.rotation.x.toFixed(2));
        out.high = Math.max(out.high, g.B.m.p.y);
      }
      out.missed.push(...names().filter(n => n !== 'All in turn' && !seen.has(n)));
      if (turned.size < 10 && !g.B.m.legs[0].six) out.stuck.push(k);
    }
    // one of them, again and again
    [...$('moves').children].find(b => b.textContent === 'Jump').click();
    for (let i = 0; i < 200; i++) g.step(1 / 30);
    out.again = $('moves').querySelector('.now').textContent;
    $('vb').click();
    for (let i = 0; i < 5; i++) g.step(0.04);
    out.off = $('moves').hidden && !$('bay').classList.contains('bare');
    out.left = [g.bay.children.length, g.scene.children.length - inWorld, g.B.m.p.y];
    return out;
  });
  check(
    'a mech in the bay shows all its moves, and nothing of them stays behind',
    paced.bare &&
      !paced.missed.length &&
      !paced.stuck.length &&
      paced.high > 2 &&
      paced.high < 8 &&
      paced.saltie.includes('Litho-Strike') &&
      paced.wolfspider.includes('Grapple') &&
      paced.echidna2.includes('Uppercut') &&
      paced.again === 'Jump' &&
      paced.off &&
      paced.left.join() === '3,0,0' &&
      !errors.length,
    errors[0] || JSON.stringify(paced),
  );

  await page.evaluate(() => __g.closeBay());

  // the same shots at a mech on land and one standing in the harbour
  const wading = await page.evaluate(() => {
    const g = __g,
      total = m => Object.values(m.hp).reduce((a, b) => a + b, 0),
      out = {};
    g.toHangar();
    document.getElementById('go').click();
    const lay = (kind, x, z) => {
      g.reset();
      g.startWave();
      g.mechs.length = 2;
      const m = g.mechs[1];
      m.cm = 'none';
      m.p.set(x, g.ground(x, z, 0), z);
      g.pose(m, 0);
      g.me.p.set(x + 90, g.ground(x + 90, z, 0), z);
      g.me.yaw = g.me.ty = Math.PI / 2;
      g.pose(g.me, 0);
      return m;
    };
    const fire = (from, to, w, sl, n) => {
      // guns aim at a leg, which is always under when wading: a chest at the surface can be hit above it.
      // The armour is thick so that no section is lost, which would waste a hit
      const at = w === 'missile' ? to.hs[0].w : to.hs.find(h => h.sec === 'LL').w;
      for (const c in to.hp) to.hp[c] = 1e4;
      const was = total(to);
      for (let i = 0; i < n; i++) {
        for (const c in from.cd) from.cd[c] = 0;
        from.heat = 0;
        g.fireW(from, w, at.clone(), to, 1, 0, sl);
        for (let k = 0; k < (w === 'missile' ? 120 : 20); k++) g.shotStep(0.02);
      }
      return Math.round(was - total(to));
    };
    // a stretch of the Gardens without a tree in the way
    let bare = 300;
    while (g.trees.some(t => t.x > 85 && t.x < 205 && Math.abs(t.z - bare) < 9)) bare += 3;
    // open water off the Opera House, and the Gardens
    for (const [name, x, z] of [
      ['land', 100, bare],
      ['water', 330, -150],
    ]) {
      const depth = Math.round(g.ground(x, z, 0));
      const m = lay('magpie', x, z);
      out[name] = {
        depth,
        cannon: fire(g.me, m, 'cannon', 'RA', 2),
        laser: fire(g.me, m, 'laser', 'LA', 1),
        missile: fire(g.me, lay('magpie', x, z), 'missile', 'LT', 1),
        back: fire(lay('magpie', x, z), g.me, 'laser', undefined, 1),
      };
    }
    // a missile that misses, but lands in the water close by
    const m = lay('magpie', 330, -150),
      was = total(m),
      near = m.p.clone();
    near.x += 10;
    near.y = 0;
    g.waterBlast(near, 10, g.me);
    out.near = +(was - total(m)).toFixed(1);
    // whoever a rail shot hit itself feels the blast in the legs, and not in the core as well
    const core = m.hp.CT;
    for (let i = 0; i < 40; i++) g.waterBlast(near, 0.1, g.me, m);
    out.spared = m.hp.CT === core;
    g.reset();
    return out;
  });
  const { land, water } = wading;
  check(
    'water softens hits but never stops them',
    land.depth > 0 &&
      water.depth < -7 &&
      ['cannon', 'laser'].every(k => water[k] > 0 && water[k] < land[k]) &&
      water.back > 0 &&
      water.missile > 0,
    JSON.stringify(wading),
  );
  check('explosions in water reach mechs nearby', wading.near > 1, `${wading.near} damage`);
  check('a rail shot in water doesn’t hit a core twice', wading.spared);

  // thirty volleys at a mech with each kind of countermeasure, both ways round
  const guard = await page.evaluate(() => {
    const g = __g,
      out = {};
    for (const side of ['them', 'me'])
      for (const cm of ['none', 'flare', 'ams', 'both']) {
        let hit = 0,
          downed = 0;
        for (let n = 0; n < 30; n++) {
          g.reset();
          g.startWave();
          g.mechs.length = 2;
          const foe = g.mechs[1],
            [from, to] = side === 'me' ? [foe, g.me] : [g.me, foe];
          foe.p.set(100, g.ground(100, 400, 0), 400);
          g.me.p.set(100, g.ground(100, 600, 0), 600);
          for (const c in from.cd) from.cd[c] = 0;
          g.pose(foe, 0);
          g.pose(g.me, 0);
          to.cm = cm;
          for (const s in to.hp) to.hp[s] = to.max[s] = 1e5;
          to.cd.fl = to.cd.ams = 0;
          g.fireW(from, 'missile', to.hs[0].w.clone(), to, 1, 0, side === 'me' ? undefined : 'LT');
          const all = g.msl.length;
          for (let i = 0; i < 260; i++) {
            for (const c in to.cd) to.cd[c] -= 0.03;
            if (side === 'me' && i === 40 && cm !== 'none' && cm !== 'ams') g.dropFlares(g.me);
            g.counterStep(0.03);
            downed += g.msl.filter(m => m.shot).length;
            g.shotStep(0.03);
          }
          hit += Object.entries(to.hp).reduce((a, [, v]) => a + 1e5 - v, 0) / all;
        }
        out[`${side} ${cm} downed`] = +(downed / 30).toFixed(1);
        out[`${side} ${cm}`] = +(hit / 30).toFixed(1);
      }
    g.reset();
    return out;
  });
  check(
    'flares and lasers stop missiles, for both sides',
    ['them', 'me'].every(
      s =>
        guard[`${s} none`] > 1 &&
        guard[`${s} flare`] < guard[`${s} none`] * 0.75 &&
        guard[`${s} none downed`] === 0 &&
        guard[`${s} ams downed`] > 1 &&
        guard[`${s} both`] < guard[`${s} none`] * 0.6,
    ),
    'damage a missile: ' +
      Object.entries(guard)
        .map(e => e.join(' '))
        .join(', '),
  );

  await fights(page, ['bilby', 'frilled', 'saltie']);

  // finer pieces when there is time to spare, bigger ones when frames are slow
  await page.waitForFunction('Object.values(__g.phy.cuts).every(c => c.fine)', null, { timeout: 60000 });
  const tower = await page.evaluate(() => {
    const g = __g;
    const stay = [];
    const chunks = [false, true].map(smooth => {
      g.reset();
      g.smooth = smooth;
      g.kill(g.solids.find(t => t.kind === 't' && !t.dead && t.h > 90));
      const chunks = g.phy.chunks.length,
        up = () => g.solids.filter(t => t.kind === 't' && !t.dead).length,
        left = up();
      for (let i = 0; i < 1500; i++) g.step(1 / 30);
      // towers stand close together, so one may take the next with it
      stay.push([g.phy.chunks.length, g.phy.bedded.length, g.phy.piles.length, 1 + left - up()]);
      return chunks;
    });
    // the ground goes on as far as the city does
    g.reset();
    const far = g.solids.filter(t => t.kind === 't' && !t.dead).sort((a, b) => b.z - a.z)[0];
    g.kill(far);
    for (let i = 0; i < 600; i++) g.step(1 / 30);
    return [...chunks, stay, g.phy.bedded.length + g.phy.waiting.length, far.z];
  });
  check('a building at the edge of the city leaves rubble', tower[3] > 20, tower.slice(3).join(' at z '));
  check(
    'towers break into chunks, and finer ones on a fast computer',
    tower[0] > 10 &&
      tower[1] >= tower[0] * 2 &&
      // long afterwards the heap is still there, in a few meshes
      tower[2].every(
        ([moving, lying, meshes, fell], i) => !moving && lying > tower[i] * 0.7 && meshes < 12 * fell,
      ),
    `${tower[0]} and ${tower[1]} chunks, ${JSON.stringify(tower[2])}`,
  );

  // a healthy mech is clean, a battered one leaves oil on the ground and the water
  const wear = await page.evaluate(() => {
    const g = __g,
      out = {};
    for (const [name, x, z, k] of [
      ['healthy', 100, 500, 1],
      ['land', 100, 500, 0.4],
      ['water', 330, -150, 0.4],
    ]) {
      g.reset();
      g.S.next = 99;
      g.mechs.length = 1;
      for (let i = 0; i < 200; i++) {
        g.me.p.set(x, g.ground(x, z, 0), z);
        for (const s in g.me.hp) g.me.hp[s] = g.me.max[s] * k;
        g.step(0.033);
      }
      out[name] = g.stains.length + g.litter.dry.I.count;
      out[name + ' slicks'] = g.stains.filter(s => s.wet).length;
    }
    g.reset();
    out.after = g.stains.length + g.litter.dry.I.count;
    return out;
  });
  check(
    'damaged mechs leak oil, healthy ones do not',
    wear.healthy === 0 &&
      wear.land > 3 &&
      wear['land slicks'] === 0 &&
      wear['water slicks'] > 3 &&
      wear.after === 0,
    JSON.stringify(wear),
  );

  // win, then win again: the second game must end too
  const wins = await page.evaluate(() => {
    const g = __g;
    const win = () => {
      for (let i = 0; i < 3000 && g.S.mode === 'play' && g.S.wave < 6; i++) {
        for (const m of g.mechs) if (m !== g.me && m.alive) g.hurt(m, 'CT', 1e6);
        g.step(0.033);
      }
      return `${g.S.mode} at wave ${g.S.wave}: ${document.getElementById('et').textContent}`;
    };
    g.toHangar();
    document.getElementById('go').click();
    const first = win();
    document.getElementById('again').click();
    return [first, win()];
  });
  check(
    'winning ends the game, every time',
    wins.every(w => w === 'end at wave 5: The harbour holds'),
    wins.join(' | '),
  );

  // every line the game can build from names, distances and counts must be on the tape
  const missing = await page.evaluate(() => {
    const names = [
        ...new Set(
          Object.values(__g.KIND)
            .filter(K => K.fits)
            .map(K => K.name),
        ),
      ],
      need = [];
    const far = [
      'fifty',
      'one hundred',
      'one hundred and fifty',
      'two hundred',
      'two hundred and fifty',
      'three hundred',
    ];
    for (const n of names) {
      for (const d of far)
        for (const w of ['behind you', 'on yer left', 'on yer right']) need.push(`${n}, ${d} metres, ${w}!`);
      for (const k of [
        'One left.',
        'Two left.',
        'Three left.',
        'Four left.',
        'Five left.',
        "That's the lot. Patch yersel up.",
        "That's the last of them!",
      ])
        need.push(`${n}'s doon. ${k}`);
    }
    need.push('Radio check. Harbour Control here. Loud and clear, lad.', 'Ha! You dropped a building on it!');
    for (const d of 'north,north-east,east,south-east,south,south-west,west,north-west'.split(','))
      need.push(`They're coming from the ${d}.`);
    need.push("They've split up. Watch yer back, lad.");
    need.push(...__g.WAVES.flat().map(w => w.call), ...__g.CROWD);
    need.push('One of yours is doon.', "That's the last of yer squad. You're on yer own, lad.");
    need.push(
      'Fortress ahead. Flatten it, or pinch their flag and bring it home.',
      "You've got the flag! Back to the landing zone!",
      "That's a turret gone.",
      "The wall's doon. In you go.",
      "Fortress is ours. Cracking work, lad. First pint's on me.",
      "It's doon! Finish it while it cannae move!",
      'Its hull is bare! Hit it with everything!',
      "Would you look at that. The big yin's doon!",
      'Coconut Crab on its way. A fortress on six legs. Take the guns off it, then the legs.',
      'Flying Fox overhead. A gunship. Shoot its engines out and bring it doon.',
      "That's all of them. Cracking work, lad. First pint's on me.",
      "They're after the bridge. Keep them off it.",
      'There goes a piece of the bridge! Get them off it!',
      'One more span and the bridge is finished!',
      "The bridge holds. Cracking work, lad. First pint's on me.",
      "The bridge is doon. That's the north cut off. Come home, lad.",
      'Four ferries, full of families. See them safe tae the heads.',
      "They're after the ferries! Get between them!",
      'One of the ferries is burning. Get them off it!',
      "We've lost a ferry.",
      "The ferries are clear. Cracking work, lad. First pint's on me.",
      "That's too many gone. Come home, lad.",
      'Here they come. Weapons free, lad.',
      "They're after the town. Get between them!",
      "That's a house gone! Get them oot of there!",
      'One more house and the town is finished!',
      "The town is safe. Cracking work, lad. First pint's on me.",
      "There's no town left tae guard. Come home, lad.",
      'Follow yer compass, lad. Three places tae look.',
      "It's a trap! They were waiting for ye!",
      'Trucks on the road, lad. Stop them before they get away.',
      "That's a truck stopped.",
      'One of them got away!',
      "They've called for help. Watch yersel.",
      "The trucks are stopped. Cracking work, lad. First pint's on me.",
      'Too many got through. Come home, lad.',
      'Quiet now. Put their lamps oot, and they cannae see ye.',
      "That's a lamp oot.",
      "That's the last lamp. Away ye come, quiet as ye like.",
      "They've seen ye! Here come the rest!",
      "Lights oot. Cracking work, lad. First pint's on me.",
      "There's too many of them, lad. Get tae the green flag, and dinnae stop.",
      'More of them behind ye! Keep moving!',
      "They're ahead of ye! Go through them!",
      'Ye made it. Hold them off while we get the ramp up.',
      "Ramp's up. We're away! Cracking work, lad. First pint's on me.",
    );
    for (const n of __g.MINE.map(k => __g.KIND[k].name))
      need.push(
        `${n}, this is Harbour Control. Weapons free. Give them what for, lad.`,
        `${n} is doon. I say again, ${n} is doon.`,
      );
    return need.filter(t => !__g.BANK[t]);
  });
  check('Harbour Control has every line recorded', !missing.length, missing.slice(0, 3).join(' | '));
  const tape = await page.evaluate(async () => (await fetch('assets/radio.mp3')).ok);
  check('radio.mp3 is where the game looks', tape);
  check('no errors on the page', !errors.length, errors.join(' | '));
};

const ambience = async () => {
  const { page, errors } = await open();
  await page.click('#go');
  await page.waitForFunction("__g.ac?.state === 'running' && __g.ambience");
  // only the machines are heard until you ask for more
  const quiet = await page.evaluate(async () => {
    const g = __g,
      meter = g.ac.createAnalyser(),
      wave = new Float32Array((meter.fftSize = 8192)),
      b = document.getElementById('amb');
    g.ambience.out.connect(meter);
    g.S.next = 1e9;
    let top = 0;
    for (let i = 0; i < 15; i++) {
      g.S.hurt = 1;
      g.step(0.03);
      await new Promise(r => setTimeout(r, 60));
      meter.getFloatTimeDomainData(wave);
      top = Math.max(top, ...wave.map(Math.abs));
    }
    g.S.hurt = 0;
    for (let i = 0; i < 400; i++) g.step(0.03);
    const was = b.getAttribute('aria-pressed');
    b.click();
    return [was, top, b.getAttribute('aria-pressed')];
  });
  check('the background is off until you turn it on', quiet.join() === 'false,0,true', quiet.join());
  const r = await page.evaluate(async () => {
    const g = __g,
      A = g.ambience,
      rest = ms => new Promise(r => setTimeout(r, ms)),
      layers = () =>
        Object.keys(A.mix)
          .filter(k => A.mix[k])
          .sort()
          .join(' '),
      state = () => `${A.phase}${A.critical ? ' critical' : ''}: ${layers()}`,
      out = {};
    // nobody about, then under fire, then too hot, then in the clear again
    g.S.next = 1e9;
    g.step(0.03);
    out.scout = state();
    g.S.hurt = 1;
    g.step(0.03);
    out.fight = state();
    g.me.heat = 90;
    g.step(0.03);
    out.critical = state();
    g.me.heat = 0;
    for (let i = 0; i < 400; i++) g.step(0.03);
    out.after = state();
    // an enemy nobody has seen must not be given away
    g.send('magpie', g.me.p.x + 200, g.me.p.z, 1);
    const foe = g.mechs[1];
    foe.track = 0;
    out.unseen = g.known(foe);
    foe.track = 5;
    g.step(0.03);
    out.seen = A.phase;
    foe.alive = false;
    g.mechs.length = 1;

    // how loud it is beside the guns, in the middle of a fight
    const meter = g.ac.createAnalyser(),
      wave = new Float32Array((meter.fftSize = 8192));
    const level = () => {
      meter.getFloatTimeDomainData(wave);
      return Math.sqrt(wave.reduce((a, v) => a + v * v, 0) / wave.length);
    };
    A.out.connect(meter);
    const heard = [];
    for (let i = 0; i < 100; i++) {
      g.S.hurt = 1;
      g.step(0.03);
      await rest(100);
      if (i > 20) heard.push(level());
    }
    A.out.disconnect(meter);
    // the guns alone, without the ambience
    document.getElementById('amb').click();
    g.step(0.03);
    await rest(2500);
    A.out.connect(meter);
    out.off = level();
    A.out.disconnect(meter);
    g.master.connect(meter);
    let guns = 0;
    for (const k of ['gun', 'flak', 'zap']) {
      let top = 0;
      g.snd[k](g.me);
      for (let i = 0; i < 20; i++) {
        await rest(30);
        top = Math.max(top, level());
      }
      guns += top / 3;
      await rest(900);
    }
    g.master.disconnect(meter);
    document.getElementById('amb').click();
    out.share = Math.sqrt(heard.reduce((a, v) => a + v * v, 0) / heard.length) / guns;

    // a page that stalls: nothing piles up
    const from = g.ac.currentTime;
    for (let i = 0; i < 5; i++) {
      const end = performance.now() + 700;
      while (performance.now() < end);
      g.step(0.03);
      await rest(60);
    }
    out.ran = g.ac.currentTime - from;
    g.step(0.03);
    // every layer now playing waits for a moment still to come
    out.ahead = Object.keys(A.next).every(k => !A.mix[k] || A.next[k] > g.ac.currentTime);
    g.openBay();
    g.step(0.03);
    out.bay = A.phase;
    g.closeBay();
    return out;
  });
  check(
    'the ambience follows the fight',
    r.scout === 'scout: air metal ping reactor thud' &&
      r.fight === 'fight: air chatter drone metal reactor thud war' &&
      r.critical === 'fight critical: air dread drone metal reactor strain thud war' &&
      r.after === r.scout &&
      !r.unseen &&
      r.seen === 'fight' &&
      r.bay === 'bay',
    JSON.stringify(r),
  );
  check(
    'the ambience stays under the guns, and can be turned off',
    r.share > 0.1 && r.share < 0.35 && r.off < 0.001,
    `${Math.round(r.share * 100)}% of the guns`,
  );
  check('the ambience survives a stalling page', r.ran > 1 && r.ahead && !errors.length, errors.join(' | '));
};

// choosing a squad, fighting beside it, and an enemy that grows to match
const squad = async () => {
  const { page, errors } = await open();
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  await page.click('#sqd');
  await page.click('#sqs');
  await page.evaluate(() => __g.draw());
  await page.screenshot({ path: new URL('squad.png', shots).pathname });
  const r = await page.evaluate(() => {
    const g = __g,
      $ = i => document.getElementById(i),
      out = {},
      run = n => {
        for (let i = 0; i < n; i++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.heat = 0;
          g.step(0.033);
        }
      },
      foes = () => g.mechs.filter(m => m !== g.me && !m.ally),
      own = JSON.stringify(g.HG);
    // every idea, at every size, can be built, and none of it touches your own fits
    out.sizes = [];
    for (let i = 0; i < 4; i++) {
      for (const b of $('sqn').children) {
        b.click();
        out.sizes.push(g.mates.length);
        if (g.mates.some(q => Object.values(q.m.sl).every(w => w === 'none'))) out.empty = true;
      }
      $('sqs').click();
    }
    out.kept = own === JSON.stringify(g.HG) && !out.empty;
    out.advice = $('sqa').textContent.length > 20 && /strength ×\d/.test($('sqt').textContent);
    // alone in a middling mech nothing changes. Weight and squadmates bring stronger ones, not many more
    out.heavy = [g.might([], 20), g.might([], 55), +g.might([], 100).toFixed(2)].join();
    out.most = Math.max(...Array.from({ length: 30 }, () => g.muster(['magpie', 'dingo'], 3.6).f.length));
    out.up = Array.from({ length: 30 }, () => g.muster(['magpie', 'magpie'], 1.57).f).filter(
      f => f.length === 2 && f.some(k => g.KIND[k].t > 40),
    ).length;
    const tons = q => q.f.reduce((a, k) => a + g.KIND[k].t, 0) * q.armour,
      line = ['cassowary', 'cassowary', 'goanna'];
    out.alone = g.muster(line, 1).f.join() === line.join() && g.muster(line, 1).armour === 1;
    out.tons = [
      [],
      ['wren'],
      ['wombat'],
      ['wombat', 'saltie'],
      ['wombat', 'saltie', 'greatwhite', 'pelican'],
    ].map(k => Math.round(tons(g.muster(line, g.strength(k)))));

    g.SQ.n = 4;
    $('go2').click();
    out.dropped = g.mates.length;
    // with nobody about they come along
    g.S.next = 1e9;
    g.keys.KeyW = 1;
    run(500);
    g.keys.KeyW = 0;
    run(300);
    out.apart = Math.max(...g.mates.map(q => Math.round(q.m.p.distanceTo(g.me.p))));
    // your shots go past a friend, and theirs past you
    const a = g.mates[0].m,
      hp = m => Object.values(m.hp).reduce((x, y) => x + y, 0),
      before = hp(a) + hp(g.me);
    for (const [by, at] of [
      [g.me, a],
      [a, g.me],
    ])
      for (const s in by.sl) if (by.sl[s] !== 'none') g.fireW(by, by.sl[s], at.hs[0].w.clone(), at, 1, 0, s);
    for (let i = 0; i < 60; i++) g.shotStep(0.03);
    out.friendly = before - hp(a) - hp(g.me);

    // they fight, are fought, and get the credit
    g.S.next = 0.01;
    const seen = new Set();
    out.first = 0;
    for (let i = 0; i < 9000 && g.G1.squad < 2; i++) {
      run(1);
      out.first ||= foes().length;
      for (const m of foes()) if (m.alive && m.ai.see) seen.add(m.ai.foe === g.me ? 'you' : 'squad');
    }
    out.credit = g.G1.squad;
    out.shotAt = [...seen].sort().join(' ');
    // the map: square, a heading that turns with you, and a different outline for every mech there is
    const map = $('map');
    out.square = map.clientWidth === map.clientHeight && map.width === map.height;
    out.heading = [0, -Math.PI / 2, Math.PI].map(y => {
      g.aim.y = g.me.yaw = g.me.ty = y;
      for (let i = 0; i < 6; i++) g.step(0.03);
      return $('hdg').textContent.split(' ')[0];
    });
    // a raider's that you have put together looks as it did
    const outlines = [...Object.keys(g.KIND).filter(k => !g.KIND[k].as), 'turret'].map(k =>
      document.querySelector(`#i-${k} path`)?.getAttribute('d'),
    );
    // each cut into sections that can be hit one by one, and yours in the corner has your mech's shape
    out.giants = Object.keys(g.PARTS)
      .filter(k => Object.keys(g.BOSS[k].parts).some(s => !g.shape(k).d[s]))
      .join();
    out.cut = Object.keys(g.CUTS)
      .filter(k => {
        const f = g.shape(k);
        return !(
          ['CT', 'LT', 'RT', 'LA', 'RA', 'LL', 'RL', ...(g.KIND[k] ? ['HD'] : [])].every(
            s => f.d[s]?.length > 9 && !/NaN|undefined/.test(f.d[s]),
          ) && f.mid.LA[0] > f.mid.RA[0]
        );
      })
      .concat(Object.keys(g.KIND).filter(k => !g.CUTS[k]))
      .concat(
        $('doll').dataset.k === g.me.kind && $('doll').querySelectorAll('path').length === 8 ? [] : 'doll',
      )
      .join();
    out.outlines = outlines.every(Boolean) && new Set(outlines).size === outlines.length;
    // lose two, and the next wave is smaller than it would have been
    const full = g.strength();
    g.hurt(g.mates[0].m, 'CT', 1e6);
    g.hurt(g.mates[1].m, 'CT', 1e6);
    out.weaker = g.strength() < full;
    out.kills = g.G1.kills;
    // the wave ends only when the enemy is gone, not the squad
    const wave = g.S.wave;
    for (const m of foes()) if (m.alive) g.hurt(m, 'CT', 1e6);
    for (let i = 0; i < 600 && g.S.wave === wave; i++) run(1);
    out.next = g.S.wave === wave + 1 && g.mates.filter(q => q.m.alive).length === 2;
    run(30);
    out.panel = [
      document.querySelectorAll('#mates small').length,
      document.querySelectorAll('#mates .lost').length,
    ];
    // each row says how many that pilot got, and together they make the squad's share
    out.got = [...document.querySelectorAll('#mates .got')].map(e => e.textContent);
    out.shared = out.got.reduce((a, t) => a + parseInt(t), 0) === g.G1.squad;
    g.hurt(g.me, 'CT', 1e6);
    for (let i = 0; i < 200 && g.S.mode === 'play'; i++) g.step(0.033);
    out.end = $('res').textContent;
    out.tally = [...document.querySelectorAll('#tally tr')].map(e => [...e.cells].map(c => c.textContent));

    // everybody is back for the next game, here against the fortress
    g.WANT.mission = 'fort';
    $('again').click();
    run(10);
    out.fort = [g.mates.filter(q => q.m.alive).length, foes().filter(m => !m.K.fixed).length];
    for (const m of foes()) g.hurt(m, 'CT', 1e6);
    run(120);
    out.taken = $('et').textContent;
    g.toHangar();
    g.SQ.n = 0;
    g.WANT.mission = 'waves';
    $('go').click();
    out.solo = g.mechs.length;
    return out;
  });
  // the pilots' kills add up to the total, in the table and in the sentence above it
  const adds = (said, rows) => {
    const n = rows.slice(1).map(t => +t[1]),
      all = n.pop();
    return all > 0 && n.length === 5 && n.reduce((a, k) => a + k) === all && parseInt(said) === all;
  };
  check(
    'a squad can be put together, up to four and you',
    [...new Set(r.sizes)].join() === '0,1,2,3,4' && r.kept && r.advice && r.dropped === 4 && r.solo === 1,
    JSON.stringify(r),
  );
  check(
    'the enemy grows with the squad and with your own weight, in tonnes more than in numbers',
    r.alone &&
      r.tons.every((t, i) => !i || t > r.tons[i - 1]) &&
      r.heavy === '1,1,1.82' &&
      r.most <= 6 &&
      r.up > 20 &&
      r.first > 2 &&
      r.weaker &&
      r.fort[1] > 4,
    JSON.stringify([r.tons, r.heavy, r.most, r.up, r.first, r.weaker, r.fort]),
  );
  check(
    'the squad keeps up, fights, and is fought',
    r.apart < 160 &&
      r.friendly === 0 &&
      r.credit >= 2 &&
      r.shotAt.includes('squad') &&
      r.next &&
      r.fort[0] === 4,
    `${r.apart} m apart, aimed at: ${r.shotAt}`,
  );
  check(
    'losses show on the panel and at the end',
    r.panel.join() === '4,2' &&
      r.tally.filter(t => t[2] === 'lost').length === 2 &&
      adds(r.end, r.tally) &&
      r.got.length === 4 &&
      r.shared &&
      r.taken === 'Fortress taken',
    `${r.end} ${r.tally.map(t => t.join(' ')).join(', ')}`,
  );
  check(
    'the map is square, with a compass and an outline for each mech',
    r.square && r.outlines && !r.cut && !r.giants && r.heading.join() === 'N,E,S',
    r.heading.join(' '),
  );
  check('no errors with a squad', !errors.length, errors.join(' | '));
};

const fullGame = async () => {
  // a whole game with the radio on: five waves with real weapons, winning, endless waves, then losing
  const full = await open();
  await full.page.waitForFunction('__g.phy', null, { timeout: 60000 });
  const game = await full.page.evaluate(() => {
    const g = __g,
      heard = new Set(),
      waves = {};
    // note what Harbour Control is asked to say, without waiting for it to be spoken
    g.VO.q.push = l => (l.who === 'ctl' && heard.add(l.text), 0);
    const step = i => {
      // patched up every step, so the run always reaches the end
      if (g.me.alive) Object.assign(g.me.hp, g.me.max);
      g.VO.cd = {};
      if (i != null) pilot(g, i);
      g.step(0.033);
      // without whoever gave up in the wave before and is on the way home
      const foes = g.mechs.filter(m => m !== g.me && !m.mercy).map(m => m.K.name);
      if (foes.length) waves[g.S.wave] ||= foes.sort().join(' ');
    };
    const end = () => document.getElementById('et').textContent;
    document.getElementById('go').click();
    g.setRadio(true);
    for (let i = 0; i < 50000 && g.S.mode === 'play'; i++) step(i);
    const won = `${g.S.mode} at wave ${g.S.wave}, ${g.G1.kills + g.mercy.deeds().freed} beaten: ${end()}`;
    // the autopilot never lets go of the trigger, and that is no reason for anybody under a flag to die
    const shot = g.mercy.deeds().shot;

    // endless waves, once around the harbour
    document.getElementById('more').click();
    for (let i = 0; i < 3000 && g.S.mode === 'play' && g.S.wave < 10; i++) {
      for (const m of g.mechs) if (m !== g.me && m.alive) g.hurt(m, 'CT', 1e6);
      step();
    }
    const endless = g.S.wave;
    // stand still and let them launch until every missile warning has been heard
    const warnings = () => [...heard].filter(t => /missiles/i.test(t) && !t.startsWith('Wave')).length;
    for (let i = 0; i < 6000 && warnings() < 3; i++) {
      // some waves have no missiles at all: on to the next one
      const foes = g.mechs.filter(m => m !== g.me && m.alive);
      if (!foes.some(m => m.sl.LT !== 'none')) for (const m of foes) g.hurt(m, 'CT', 1e6);
      for (const m of g.mechs) if (m !== g.me && m.sl.LT !== 'none') m.cd.LT = Math.min(m.cd.LT, 0.5);
      g.keys.KeyF = g.keys.KeyE = g.keys.KeyQ = g.keys.KeyW = 0;
      step();
    }
    const towers = g.solids.filter(s => s.kind === 't' && !s.dead).slice(0, 4);
    for (const s of towers) {
      g.VO.cd = {};
      g.kill(s);
    }
    g.hurt(g.me, 'CT', 1e6);
    for (let i = 0; i < 200 && g.S.mode === 'play'; i++) g.step(0.033);
    return {
      waves,
      won,
      shot,
      endless,
      warnings: warnings(),
      lost: `${g.S.mode}: ${end()}`,
      heard: [...heard],
      missing: [...heard].filter(t => !g.BANK[t]),
    };
  });
  check(
    'all five waves can be fought and won',
    game.won === 'end at wave 5, 14 beaten: The harbour holds' && !game.shot,
    `${game.won} ${game.shot}`,
  );
  const line = [
    ['Magpie Magpie', 'Dingo Dingo'],
    ['Goanna Magpie Magpie', 'Dingo Dingo Kookaburra'],
    ['Goanna Goanna Magpie', 'Koala Magpie Magpie', 'Dingo Dingo Redback', 'Gecko Gecko Wolf Spider'],
    ['Cassowary Magpie Magpie', 'Dingo Koala Kookaburra', 'Gecko Gecko Kangaroo', 'Dingo Goanna Pelican'],
    [
      'Cassowary Cassowary Goanna',
      'Cassowary Koala Kookaburra',
      'Cassowary Goanna Redback',
      'Dingo Great White Pelican',
      'Black Rock Dingo Dingo',
    ],
  ];
  check(
    'each wave sends the right mechs',
    line.every((w, i) => w.includes(game.waves[i + 1])),
    Object.values(game.waves).slice(0, 5).join(' | '),
  );
  check('endless waves follow', game.endless === 10, `wave ${game.endless}`);
  check('losing ends the game', game.lost === 'end: Mech down', game.lost);
  const said = t => game.heard.filter(h => t.test(h)).length;
  const lines = {
    'wave openings': [said(/^(Wave|Last wave|More of them)/), 6],
    'missile warnings': [game.warnings, 3],
    'tower remarks': [said(/daft beggar|Mind the city|yer wages|another view/), 4],
    'win and loss': [said(/^The harbour holds|is doon\. I say again/), 2],
  };
  const short = Object.entries(lines).filter(([, [n, want]]) => n !== want);
  check(
    'every kind of radio call was heard',
    !short.length,
    short.map(([k, [n, want]]) => `${k}: ${n} of ${want}`).join(', ') || `${game.heard.length} lines`,
  );
  check('everything said is recorded', !game.missing.length, game.missing.slice(0, 3).join(' | '));
  check('no errors in the full game', !full.errors.length, full.errors.join(' | '));
};

const bare = async () => {
  // without the optional libraries the game must still play
  const bare = await open({ noLibs: true });
  await bare.page.click('#go');
  const plain = await bare.page.evaluate(() => {
    const g = __g;
    g.kill(g.solids.find(t => t.kind === 't'));
    for (let i = 0; i < 150; i++) g.step(0.03);
    return !g.phy && g.S.mode === 'play';
  });
  check('still plays without physics', plain && !bare.errors.length, bare.errors.join(' | '));
};

const single = async () => {
  // the packed game, opened straight from disk with the network cut off
  const single = await open({ url: (await build()).href, offline: true });
  await single.page.waitForFunction('__g.phy', null, { timeout: 60000 });
  const loader = await single.page.evaluate(() => !document.getElementById('load') && !!window.shown);
  await single.page.click('#go');
  await single.page.waitForFunction("__g.ambience && __g.ac.state === 'running'", null, { timeout: 30000 });
  const alone = await single.page.evaluate(async () => {
    const g = __g;
    await g.loadTape();
    g.kill(g.solids.find(t => t.kind === 't' && !t.dead && t.h > 90));
    const chunks = g.phy.chunks.length;
    for (let i = 0; i < 3000 && g.S.mode === 'play' && g.G1.kills < 2; i++) {
      pilot(g, i);
      g.step(0.033);
    }
    g.draw();
    const end = Math.max(...Object.values(g.BANK).map(([from, long]) => from + long));
    // somebody else's voice, out of the same file
    g.setRadio(true);
    const secs = g.voice('nan', 'They’re poor shots, for raiders.');
    for (let i = 0; i < 100 && g.talking(); i++) await new Promise(r => setTimeout(r, 100));
    const cast = secs > 0.4 && !g.talking();
    return { cast, kills: g.G1.kills, chunks, tape: g.tape?.duration >= end };
  });
  await single.page.screenshot({ path: new URL('single.png', shots).pathname });
  check(
    'sumi-mech.html plays from disk, offline',
    loader && alone.kills >= 2 && alone.chunks > 10 && alone.tape && alone.cast && !single.errors.length,
    single.errors[0] ||
      `${alone.kills} kills, ${alone.chunks} chunks, radio ${alone.tape ? 'loaded' : 'missing'}, voices ${alone.cast ? 'heard' : 'missing'}`,
  );
};

// the other maps: dry trees, solid ground, and a fight on each
const wild = where => async () => {
  const { page, errors } = await open({ url: `${url}#${where}` });
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      out = {
        place: g.MAP.id,
        trees: g.trees.length,
        wet: g.leaves.filter(t => g.sd(t[0], t[2]) < 0.5).length,
      };
    // away from the rivers mud lies in puddles, and there are few of them
    let dry = 0,
      soft = 0;
    for (let x = -1100; x < 1100; x += 20)
      for (let z = -1100; z < 1100; z += 20)
        if (g.sd(x, z) > 90) {
          dry++;
          if (g.mud(x, z) > 0.5) soft++;
        }
    out.mud = Math.round((soft / dry) * 1000) / 10;
    // fuel is kept by the village or a bridge, not strewn about, and clear of the houses
    const huts = g.solids.filter(s => s.kind === 'h'),
      off = t => q => Math.hypot(q.x - t.x, q.z - t.z),
      home = t => Math.min(...huts.map(off(t))),
      deck = t => Math.min(...g.spans.flatMap(b => b.secs.flatMap(k => k.solids.map(off(t)))), 1e9);
    out.fuel = [
      g.tanks.length,
      Math.round(Math.min(...g.tanks.map(home))),
      Math.round(Math.max(...g.tanks.map(t => Math.min(home(t), deck(t))))),
    ];
    // standing still, a mech sheds heat at the rate the place allows
    g.S.next = 99;
    g.me.heat = 80;
    for (let i = 0; i < 60; i++) g.step(1 / 30);
    out.cooled = Math.round((80 - g.me.heat) * 10) / 10;
    // a trunk stops a shell, gives way in the end, and burns
    // one on level ground, or the shell would start inside the hill
    const t = g.trees.find(t => t.h > 5 && !t.down && t.trunk && Math.abs(g.terrain(t.x - 6, t.z) - t.y) < 1);
    for (let i = 0; i < 400 && t && !t.down; i++) {
      g.shots.push({
        p: t.trunk && new g.me.p.constructor(t.x - 6, t.y + 2, t.z),
        d: new g.me.p.constructor(1, 0, 0),
        v: 400,
        l: 1,
        m: g.me,
        dmg: 9,
      });
      g.shotStep(0.03);
    }
    out.felled = t?.down === true;
    const b = g.trees.find(t => t.h > 5 && !t.down);
    if (b) g.light(b);
    out.lit = g.burning.length;
    for (let i = 0; i < 900; i++) g.step(1 / 30);
    out.burnt = b?.burnt === true;
    g.S.next = 0.1;
    let deep = 0;
    for (let i = 0; i < 14000 && g.S.mode === 'play' && g.G1.kills < 2; i++) {
      Object.assign(g.me.hp, g.me.max);
      pilot(g, i);
      g.step(0.033);
      for (const m of g.mechs) deep = Math.max(deep, g.terrain(m.p.x, m.p.z) - m.p.y);
    }
    out.kills = g.G1.kills;
    out.sunk = Math.round(deep * 10) / 10;
    g.draw();
    // steal the flag and carry it home, wherever this map puts them
    g.toHangar();
    g.WANT.mission = 'fort';
    document.getElementById('go').click();
    const go = ([x, z]) => {
      for (let i = 0; i < 30; i++) {
        g.me.p.set(x, g.ground(x, z, 8), z);
        Object.assign(g.me, { v: 0, air: false });
        Object.assign(g.me.hp, g.me.max);
        g.step(0.033);
      }
    };
    g.step(0.033);
    out.guns = g.mechs.filter(m => m.K.fixed).length;
    out.buried = g.S.fort.parts.filter(s => s.y1 < g.terrain(s.x, s.z) + 5).length;
    go(g.S.fort.at);
    out.flag = g.S.fort.state;
    go(g.MAP.start);
    for (let i = 0; i < 120; i++) g.step(0.033);
    out.end = `${g.S.mode}: ${document.getElementById('et').textContent}`;
    return out;
  });
  await page.screenshot({ path: new URL(`${where}.png`, shots).pathname });
  check(
    `the flag can be taken in ${where}`,
    r.guns === 8 && !r.buried && r.flag === 'carried' && r.end === 'end: Fortress taken',
    `${r.guns} turrets, ${r.flag}, ${r.end}`,
  );
  check(
    `${where} can be fought in`,
    r.place === where &&
      // nothing grows under the ground
      (where === 'opal' ? !r.trees : r.trees > 500 && r.felled && r.lit && r.burnt) &&
      !r.wet &&
      // Gondwana is half marsh, and says so
      (where === 'gondwana' ? r.mud > 15 && r.mud < 35 : r.mud < 2) &&
      r.fuel[0] >= 4 &&
      r.fuel[0] <= 6 &&
      r.fuel[1] > 40 &&
      r.fuel[2] < 80 &&
      r.kills >= 2 &&
      r.sunk < 4 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  // standing still, with the standard engine and sinks
  const [lo, hi] = {
    forest: [16, 19],
    outback: [8, 11],
    mountains: [20, 23],
    front: [14, 18],
    reef: [10, 14],
    yards: [14, 18],
    plain: [12, 16],
    pit: [10, 14],
    opal: [14, 18],
    jungle: [10, 14],
    gondwana: [9, 13],
    menindee: [11, 15],
    tasman: [19, 23],
    range: [14, 18],
  }[where];
  check(`${where} cools mechs as it should`, r.cooled > lo && r.cooled < hi, `${r.cooled} in two seconds`);
};

// the Tasman coast: the mine and the lighthouse stand on dry land, the stacks in the sea, the wind cools you near the edge,
// and a step too far is the end of you
const tasmanCoast = async () => {
  const { page, errors } = await open({ url: `${url}#tasman` });
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  await page.click('#go');
  const r = await page.evaluate(async () => {
    const g = __g,
      { TASMAN: Q } = await import('/src/balance.js'),
      { me } = g,
      out = {
        land: [Q.tower, Q.barracks, Q.light, [Q.tram[0], Q.tram[2]], ...Q.columns].map(q => g.sd(q[0], q[1])),
        sea: Q.stacks.map(q => g.sd(q[0], q[1])),
      };
    g.S.next = 1e9;
    // straight south from the start, to the edge
    let z = 400;
    while (g.sd(300, z) > 0) z += 2;
    const cool = away => {
      me.p.set(300, g.terrain(300, z - away), z - away);
      me.v = 0;
      me.heat = 80;
      for (let i = 0; i < 30; i++) g.step(1 / 30);
      return 80 - me.heat;
    };
    const calm = cool(260);
    out.wind = cool(70) / calm;
    g.reset();
    g.S.next = 1e9;
    me.p.set(300, 90, z + 12);
    me.air = true;
    for (let i = 0; i < 240 && me.alive; i++) g.step(1 / 30);
    out.over = me.alive;
    return out;
  });
  check(
    'the Tasman coast has a mine and a lighthouse on land, stacks in the sea, wind, and an edge',
    r.land.every(d => d > 25) &&
      r.sea.every(d => d < -20) &&
      r.wind > 1.2 &&
      r.wind < 1.5 &&
      !r.over &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// headshots, load-outs, and breaking into the fortress
const combat = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      total = m => Object.values(m.hp).reduce((a, b) => a + b, 0);
    // the same laser at the cockpit and at the core, from in front
    const foe = (kind, fit, away) => {
      g.reset();
      g.S.next = 99;
      const m = g.send(kind, 200, 180 - away);
      const { fits } = g.KIND[kind];
      if (m.fit !== fits[fit]) {
        // send picks at random, so ask again until it is the one we want
        for (let i = 0; i < 200 && g.mechs.at(-1).fit !== fits[fit]; i++) {
          g.mechs.pop().root.visible = false;
          g.send(kind, 200, 180 - away);
        }
      }
      return g.mechs.at(-1);
    };
    for (const [name, at] of [
      ['core', m => m.hs[0].w],
      ['head', m => m.hs.find(h => h.head).w],
    ]) {
      const m = foe('goanna', 0, 130);
      m.yaw = m.ty = Math.PI;
      m.p.set(200, g.ground(200, 100, 60), 100);
      g.pose(m, 0);
      for (const s in m.hp) m.hp[s] = m.max[s] = 1e4;
      const was = total(m);
      g.me.cd.LA = 0;
      g.fireW(g.me, 'laser', at(m).clone(), m, 1, 0, 'LA');
      out[name] = Math.round(was - total(m));
      const drawn = () => document.querySelectorAll('#skulls svg').length;
      out[name + 'Skulls'] = [drawn()];
      // and again when one more hit is the end of it
      m.hp.CT = 1;
      g.me.cd.LA = 0;
      g.fireW(g.me, 'laser', at(m).clone(), m, 1, 0, 'LA');
      out[name + 'Skulls'].push(drawn(), g.G1.heads, g.G1.kills);
    }
    // the fastest each gets, in metres a second, on two legs and on one
    out.limp = ['magpie', 'dingo', 'cassowary', 'you'].map(kind =>
      [[], ['LL']].map(gone => {
        const m = foe(kind === 'you' ? 'dingo' : kind, 0, 330),
          who = kind === 'you' ? g.me : m;
        g.me.p.set(200, g.ground(200, 180, 60), 180);
        let best = 0;
        for (let i = 0; i < 300; i++) {
          for (const q of [m, g.me]) Object.assign(q.hp, q.max);
          for (const s of gone) who.hp[s] = 0;
          g.keys.KeyW = kind === 'you' ? 1 : 0;
          g.step(1 / 30);
          // by then they have slowed down
          if (i > 150) best = Math.max(best, Math.abs(who.v));
        }
        g.keys.KeyW = 0;
        return +best.toFixed(1);
      }),
    );
    // how far each load-out usually stands. A rock between you makes them come closer to look for you, which can fill
    // a whole run, so one that looks odd gets two more and the middle one counts
    out.stand = {};
    out.odd = [];
    const right = ([role, range, d]) =>
      role === 'standoff' ? d > range * 0.55 && d < range * 1.35 : d < Math.max(150, range * 1.3);
    for (const kind of Object.keys(g.KIND).filter(k => g.KIND[k].fits))
      g.KIND[kind].fits.forEach((f, i) => {
        const run = () => {
          const m = foe(kind, i, 260);
          const far = [];
          for (let k = 0; k < 900; k++) {
            Object.assign(g.me.hp, g.me.max);
            g.me.v = 0;
            g.me.p.set(200, g.ground(200, 180, 60), 180);
            g.step(1 / 20);
            if (k > 450 && m.ai.see) far.push(Math.hypot(m.p.x - 200, m.p.z - 180));
          }
          // never in sight counts as far too close
          return Math.round(far.sort((a, b) => a - b)[far.length >> 1] ?? 0);
        };
        let d = run();
        if (!right([f.role, f.range, d])) d = [d, run(), run()].sort((a, b) => a - b)[1];
        const got = [f.role, f.range, d];
        out.stand[`${kind} ${f.n}`] = got;
        if (!right(got)) out.odd.push([`${kind} ${f.n}`, ...got]);
      });
    // run at a sniper and at missiles: seconds until you are there, and the share of it they had their back to you
    out.chase = [
      ['kookaburra', 0],
      ['goanna', 0],
      ['dingo', 2],
    ].map(([kind, fit]) => {
      const start = g.KIND[kind].fits[fit].range * 0.9,
        m = foe(kind, fit, start);
      g.me.p.set(200, g.ground(200, 180, 60), 180);
      let back = 0,
        i = 0;
      for (; i < 1800; i++) {
        const dx = m.p.x - g.me.p.x,
          dz = m.p.z - g.me.p.z,
          to = Math.atan2(-dx, -dz),
          off = a => Math.atan2(Math.sin(to - a), Math.cos(to - a));
        if (Math.hypot(dx, dz) < 70) break;
        for (const q of [m, g.me]) Object.assign(q.hp, q.max);
        g.me.heat = 0;
        g.aim.y = to;
        Object.assign(g.keys, { KeyA: off(g.me.yaw) > 0.1, KeyD: off(g.me.yaw) < -0.1, KeyW: 1 });
        // legs pointing the way you are going, and walking
        if (Math.abs(off(m.yaw)) < 1 && m.v > 4) back++;
        g.step(1 / 30);
      }
      Object.assign(g.keys, { KeyA: 0, KeyD: 0, KeyW: 0 });
      return [kind, Math.round(i / 30), +(back / i).toFixed(2)];
    });
    // what explosions leave behind
    {
      g.reset();
      g.mechs.length = 1;
      g.S.next = 99;
      const V = g.me.p.constructor,
        at = (x, z, up = 0.3) => new V(x, g.ground(x, z, 60) + up, z),
        lying = () => g.litter.clods.lies.I.count,
        wait = s => {
          for (let i = 0; i < s * 30; i++) g.step(1 / 30);
        };
      const [px, pz] = [g.me.p.x + 40, g.me.p.z];
      g.boom(at(px, pz), 1);
      const first = g.craters[0]?.r;
      wait(4);
      out.blast = [g.craters.length, lying()];
      // the same hole again only gets bigger, a burst in the air digs none, and nor does one in the water
      g.boom(at(px + 1, pz), 1);
      out.blast.push(g.craters.length, g.craters[0].r > first);
      g.boom(at(px + 60, pz, 25), 1);
      // the middle of the bigger lake
      const wet = [520, -250];
      out.lake = g.sd(...wet) < 0;
      g.boom(new V(wet[0], 0.5, wet[1]), 2);
      out.blast.push(g.craters.length);
      // there is a limit, and a new game starts on clean ground
      for (let i = 0; i < 400; i++) g.dig(px + (i % 20) * 9, pz + Math.floor(i / 20) * 9, 2);
      wait(0.1);
      out.blast.push(g.craters.length);
      g.reset();
      g.step(0.03);
      out.blast.push(g.craters.length, lying());
    }
    // what is destroyed stays for the whole fight: wrecks, their arms, scrap and craters, through the next wave too
    {
      g.S.next = 1e9;
      const p = g.me.p,
        m = g.send('goanna', p.x + 60, p.z);
      const run = s => {
        for (let i = 0; i < s * 30; i++) {
          g.S.next = 1e9;
          Object.assign(g.me.hp, g.me.max);
          g.step(1 / 30);
        }
      };
      const danger = [g.danger(m)];
      // one that has lost its guns is harmless
      const { sl } = m;
      m.sl = { RA: 'none', LA: 'none', LT: 'none', RT: 'none' };
      danger.push(g.danger(m));
      m.sl = sl;
      g.hurt(m, 'LA', 1e4, g.me);
      g.hurt(m, 'CT', 1e6, g.me);
      run(20);
      const was = [g.craters.length, g.litter.clods.lies.I.count, g.phy.lims.length];
      run(60);
      const now = [g.craters.length, g.litter.clods.lies.I.count, g.phy.lims.length];
      g.startWave();
      const hulk = g.litter.hulks[0];
      for (const o of g.mechs.slice(1)) g.hurt(o, 'CT', 1e6);
      run(60);
      out.stays = {
        was,
        now,
        danger,
        hulks: g.litter.hulks.length,
        there: !!hulk?.l.length && hulk.l.every(o => o.parent),
        // the arms went into the wreck's own meshes
        arms: g.phy.lims.every(l => l.g.parent),
      };
      g.reset();
      out.stays.clean = g.litter.hulks.length + g.phy.lims.length + g.phy.piles.length === 0;
    }
    // walls
    g.toHangar();
    g.WANT.mission = 'fort';
    document.getElementById('go').click();
    g.step(0.03);
    const wall = g.S.fort.parts[0];
    let shots = 0;
    while (!wall.dead && shots < 200) {
      g.hitSolid(wall, g.WP.cannon.dmg, new g.me.p.constructor(0, 0, 1));
      shots++;
    }
    out.wall = shots;
    out.pieces = g.phy.chunks.length;
    const tower = g.S.fort.parts.find(s => s.gun);
    g.kill(tower);
    out.gun = tower.gun.alive;
    const parts = g.S.fort.parts.length;
    for (const m of g.mechs) if (m !== g.me && m.alive) g.hurt(m, 'CT', 1e6, g.me, g.G1.heads < 2);
    for (let i = 0; i < 120; i++) g.step(0.033);
    out.all = g.G1.kills;
    out.end = `${g.S.mode}: ${document.getElementById('et').textContent}`;
    out.res = document.getElementById('res').textContent;
    document.getElementById('again').click();
    for (let i = 0; i < 5; i++) g.step(0.033);
    out.rebuilt =
      g.S.fort.parts.length === parts && g.S.fort.parts.every(s => !s.dead) && g.mechs.length === 13;
    return out;
  });
  check(
    'headshots hurt more, and earn a skull when they kill',
    r.head > r.core * 1.4 && r.coreSkulls.join() === '0,0,0,1' && r.headSkulls.join() === '0,1,1,1',
    `core ${r.core} (${r.coreSkulls}), head ${r.head} (${r.headSkulls})`,
  );
  check(
    'the end screen counts headshots among the kills',
    r.res.startsWith(`${r.all} enemies destroyed in `) && r.res.includes(' 2 by headshot.'),
    r.res,
  );
  check(
    'explosions leave craters and debris, but not in the air or the water',
    r.lake &&
      r.blast[0] === 1 &&
      r.blast[1] > 5 &&
      r.blast[2] === 1 &&
      r.blast[3] &&
      r.blast[4] === 1 &&
      // hundreds stay
      r.blast[5] > 250 &&
      r.blast[6] === 0 &&
      r.blast[7] === 0,
    JSON.stringify(r.blast),
  );
  check(
    'wrecks, arms, scrap and craters stay for the whole fight, and danger follows the guns',
    r.stays.was[0] > 0 &&
      r.stays.was[1] > 20 &&
      r.stays.was[2] === 2 &&
      r.stays.now.every((n, i) => n >= r.stays.was[i]) &&
      r.stays.hulks === 1 &&
      r.stays.there &&
      r.stays.arms &&
      r.stays.clean &&
      r.stays.danger[0] > 0 &&
      r.stays.danger[1] === 0,
    JSON.stringify(r.stays),
  );
  check(
    'on one leg everybody limps',
    r.limp.every(([two, one]) => two > 9 && one > 0.5 && one <= 4.6),
    JSON.stringify(r.limp),
  );
  check(
    'enemies keep the distance their weapons want',
    !r.odd.length,
    JSON.stringify(r.odd.length ? r.odd : r.stand),
  );
  check(
    'long-range enemies can be caught, and don’t turn their backs to run',
    r.chase.every(([, s, back]) => s < 45 && back < 0.35),
    JSON.stringify(r.chase),
  );
  check(
    'the fortress is hard, breakable, and rebuilt for the next game',
    r.wall >= 20 &&
      r.wall < 60 &&
      r.pieces > 3 &&
      !r.gun &&
      r.end === 'end: Fortress taken' &&
      r.rebuilt &&
      !errors.length,
    errors[0] || `${r.wall} shells a wall, ${r.end}`,
  );
};

// who can see whom, in every kind of weather
const sight = async () => {
  const { page, errors } = await open();
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      out = {};
    const far = (weather, time, view) => {
      Object.assign(g.WANT, { weather, time });
      g.turn(true);
      g.settle();
      g.setSight(view);
      return Math.round(g.mySight());
    };
    out.day = far('clear', 'day', 'plain');
    out.rain = far('rain', 'day', 'plain');
    out.fog = far('fog', 'day', 'plain');
    out.wet = ['drizzle', 'pour'].map(k => far(k, 'day', 'plain'));
    out.night = far('clear', 'night', 'plain');
    out.black = far('clear', 'dark', 'plain');
    g.step(1 / 30);
    out.sun = [g.U.uSun.value.y > 0.9, g.U.uMoon.value.x];
    out.goggles = far('clear', 'night', 'night');
    g.step(1 / 30);
    out.moon = [g.U.uSun.value.y < 0.5, g.U.uMoon.value.x];
    out.glare = far('clear', 'day', 'night');
    out.fogHeat = far('fog', 'day', 'heat');
    out.them = [far('fog', 'day', 'plain') && g.theirSight(), far('clear', 'day', 'plain') && g.theirSight()];
    // one mech, first in the open, then on the far side of a tower
    g.startWave();
    g.mechs.length = 2;
    const m = g.mechs[1],
      // with nothing where the two will stand, nor between them in the open
      spots = [
        [0, -40],
        [15, -50],
        [30, -60],
        [0, 40],
      ],
      t = g.solids.find(
        s =>
          s.kind === 't' &&
          s.h > 60 &&
          spots.every(([x, z]) => g.sd(s.x + x, s.z + z) > 5) &&
          !g.solids.some(o =>
            spots.some(([x, z]) => Math.hypot(o.x - s.x - x, o.z - s.z - z) < Math.hypot(o.w, o.d) + 6),
          ),
      );
    const put = (x, z) => {
      g.me.p.set(t.x, g.ground(t.x, t.z - 40, 10), t.z - 40);
      m.p.set(x, g.ground(x, z, 10), z);
      m.v = g.me.v = 0;
      g.pose(m, 0);
      g.pose(g.me, 0);
    };
    const wait = (s, x, z) => {
      for (let i = 0; i < s * 30; i++) {
        put(x, z);
        Object.assign(g.me.hp, g.me.max);
        g.step(1 / 30);
      }
      return [m.seen, g.known(m), m.ai.mem > 0].map(v => (v ? 1 : 0)).join('');
    };
    out.open = wait(2, t.x + 30, t.z - 60);
    out.hidden = wait(3, t.x, t.z + 40);
    out.lost = wait(9, t.x, t.z + 40);
    out.back = wait(2, t.x + 30, t.z - 60);
    g.draw();
    return out;
  });
  check(
    'weather, dark and sights change how far you see',
    r.day > r.wet[0] &&
      r.wet[0] > r.rain &&
      r.rain > r.wet[1] &&
      r.wet[1] > r.fog &&
      r.night < r.day * 0.5 &&
      r.black < r.night &&
      r.sun.join() === 'true,0' &&
      r.moon[0] &&
      r.moon[1] > 0.9 &&
      r.goggles > r.night * 2 &&
      r.glare < r.day &&
      r.fogHeat > r.fog &&
      r.them[0] < r.them[1],
    JSON.stringify(r),
  );
  // shut down by heat: a target in plain view and locked is gone, and comes back with the power
  const heat = await page.evaluate(() => {
    const g = __g,
      $ = id => document.getElementById(id),
      out = [];
    g.reset();
    g.S.mode = 'play';
    g.setSight('plain');
    g.startWave();
    g.mechs.length = 2;
    const m = g.mechs[1];
    const look = n => {
      for (let i = 0; i < n; i++) {
        Object.assign(g.me.hp, g.me.max);
        g.me.p.set(330, g.ground(330, -150, 60), -150);
        m.p.set(330, g.ground(330, -300, 60), -300);
        g.me.yaw = g.me.ty = g.aim.y = 0;
        g.aim.p = 0;
        g.step(0.033);
      }
      out.push({
        known: g.known(m),
        lock: g.S.lock >= 1,
        target: g.S.tgt === m,
        blind: +g.blind().toFixed(1),
        ring: getComputedStyle($('ret')).visibility,
        map: $('hdg').textContent,
      });
    };
    look(120);
    g.me.off = 5;
    look(60);
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('shutdown.png', shots).pathname });
  heat.push(
    await page.evaluate(() => {
      const g = __g;
      for (let i = 0; i < 260; i++) {
        Object.assign(g.me.hp, g.me.max);
        g.step(0.033);
      }
      return {
        off: g.me.off,
        blind: g.blind(),
        ring: getComputedStyle(document.getElementById('ret')).visibility,
      };
    }),
  );
  check(
    'shut down by heat, you see nothing and lose your lock, until the power is back',
    heat[0].known &&
      heat[0].lock &&
      heat[0].target &&
      heat[0].blind === 0 &&
      heat[0].ring === 'visible' &&
      !heat[1].known &&
      !heat[1].lock &&
      !heat[1].target &&
      heat[1].blind === 1 &&
      heat[1].ring === 'hidden' &&
      heat[1].map === 'No signal' &&
      heat[2].off === 0 &&
      heat[2].blind === 0 &&
      heat[2].ring === 'visible',
    JSON.stringify(heat),
  );
  check(
    'behind cover, contacts are tracked and then lost, both ways',
    r.open === '111' && r.hidden === '011' && r.lost === '000' && r.back === '111' && !errors.length,
    errors[0] || [r.open, r.hidden, r.lost, r.back].join(' '),
  );
};

// every extra has to change the fight, not only the figures in the bay: the same trial with and without each one
const extras = async () => {
  const { page, errors } = await open();
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      // open water, with no trees in between
      X = 330,
      Z = -150;
    let foe;
    const stand = (mod, far = 300, kind = 'magpie') => {
      document.getElementById('std').click();
      for (const s in mod) Object.assign(g.HG.mod.frilled[s], mod[s]);
      g.setMech();
      g.reset();
      g.S.mode = 'play';
      g.startWave();
      g.mechs.length = 2;
      foe = g.mechs[1];
      hold(far);
    };
    const hold = far => {
      g.me.p.set(X, g.ground(X, Z, 60), Z);
      foe.p.set(X, g.ground(X, Z - far, 60), Z - far);
      foe.v = 0;
      Object.assign(foe.hp, foe.max);
      Object.assign(g.me.hp, g.me.max);
      foe.ai.mem = 0;
      g.pose(foe, 0);
      g.pose(g.me, 0);
    };
    // shots that hit out of so many, with the sight kept on its chest
    const hits = (mod, run, zoom, far = 300) => {
      stand(mod, far);
      let hit = 0,
        shot = 0;
      for (let i = 0; i < 2000; i++) {
        hold(far);
        g.me.v = run ? g.me.K.spd : 0;
        g.me.heat = 0;
        if (g.zoom !== zoom) g.setZoom(zoom);
        const c = g.cam.position,
          q = foe.hs[0].w;
        g.aim.y = Math.atan2(c.x - q.x, c.z - q.z);
        g.aim.p = Math.atan2(q.y - c.y, Math.hypot(q.x - c.x, q.z - c.z));
        g.keys.KeyF = i > 40;
        const n = g.shots.length;
        g.S.hit = 0;
        g.step(0.033);
        if (g.S.hit > 0) hit++;
        if (g.shots.length > n) shot++;
      }
      g.keys.KeyF = 0;
      return hit;
    };
    out.computer = [hits({}, false, 2, 450), hits({ HD: { computer: 1 } }, false, 2, 450)];
    out.gyro = [hits({}, true, 1), hits({ HP: { gyro: 1 } }, true, 1)];
    // can it be seen this far off, on a clear day?
    const seen = (mod, far) => {
      stand(mod, far);
      return g.mySight() > foe.p.distanceTo(g.me.p);
    };
    out.optics = [seen({}, 600), seen({ HD: { optics: 1 } }, 600)];
    // and lines of sight across the parkland that leaves close to the naked eye
    const line = [];
    let seed = 7;
    const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) {
      const w = dice() * 6.283,
        x = dice() * 700 - 400,
        z = dice() * 700 - 250,
        at = (x, z) => ({ x, y: g.ground(x, z, 0) + 11, z });
      line.push(g.veil(at(x, z), at(x + Math.cos(w) * 200, z + Math.sin(w) * 200), 99));
    }
    out.leaves = [{}, { optics: 1 }].map(
      q => line.filter(l => l >= g.leafy({ mod: { HD: q }, hp: {} })).length,
    );
    // how long until missiles lock, and until a lost enemy is forgotten
    const track = mod => {
      stand(mod, 60);
      g.contactStep(0.3);
      const m = foe.track;
      return +m.toFixed(1);
    };
    out.scanner = [track({}), track({ HD: { scanner: 1 } })];
    // shots in ten seconds
    const rate = mod => {
      stand(mod);
      let n = 0;
      for (let i = 0; i < 400; i++) {
        g.me.heat = 0;
        if (g.fireW(g.me, 'cannon', foe.hs[0].w, foe, 1, 0, 'RA')) n++;
        g.me.cd.RA -= 0.025;
      }
      return n;
    };
    out.loader = [rate({}), rate({ RA: { loader: 1 } })];
    const height = mod => {
      stand(mod);
      let top = 0;
      const y = g.me.p.y;
      for (let i = 0; i < 120; i++) {
        g.keys.Space = 1;
        Object.assign(g.me.hp, g.me.max);
        g.step(0.033);
        top = Math.max(top, g.me.p.y - y);
      }
      g.keys.Space = 0;
      return Math.round(top);
    };
    out.jets = [height({}), height({ LL: { jets: 1 }, RL: { jets: 1 } })];
    const harm = mod => {
      stand(mod);
      g.hurt(g.me, 'LT', 20);
      return Math.round(g.me.max.LT - g.me.hp.LT);
    };
    out.pad = [harm({}), harm({ LT: { pad: 1 } })];
    // no engine, no fight. And every ready-made layout is fit to launch
    document.getElementById('std').click();
    g.toHangar();
    g.HG.eng.frilled = 'none';
    g.setMech();
    document.getElementById('go').disabled = false;
    document.getElementById('go').click();
    out.engine = [g.S.mode, document.getElementById('bgo').disabled].join();
    document.getElementById('std').click();
    out.layouts = [];
    for (const k of g.MINE)
      for (const R of g.ROLE) {
        g.fitRole(k, R);
        const l = g.HG.lo[k],
          empty = g.KIND[k].slots.filter(s => l[s] === 'none').length;
        if (g.unfit(k) || empty > (['bilby', 'thylacine'].includes(k) ? 1 : 0) || g.cooling(k, 1) < 3)
          out.layouts.push(`${k} ${R.n} ${Object.values(l)} ${g.cooling(k, 1)} ${g.unfit(k)}`);
      }
    // the button goes round them and ends with your own
    document.getElementById('std').click();
    const own = JSON.stringify(g.HG),
      fits = new Set();
    for (let i = 0; i <= g.ROLE.length; i++) {
      document.getElementById('auto').click();
      fits.add(JSON.stringify(g.HG));
    }
    out.round = [fits.size, JSON.stringify(g.HG) === own].join();
    // everything out, and back again
    const strip = document.getElementById('strip');
    strip.click();
    const cur = g.HG.lo.frilled;
    out.strip = [
      Object.values(cur).every(v => v === 'none'),
      document.querySelectorAll('#cards .it').length === 0,
      !!g.unfit('frilled'),
    ];
    strip.click();
    out.strip.push(JSON.stringify(g.HG) === own);
    // armour from spare weight, never over the limit
    g.HG.lo.frilled.LA = 'none';
    g.setMech();
    const w = g.load('frilled'),
      core = g.me.max.CT;
    document.getElementById('fill').click();
    out.fill = [w, g.load('frilled'), g.me.max.CT > core, g.unfit('frilled')];
    // too heavy: the same button takes armour off, and no more than it must
    Object.assign(g.HG.lo.frilled, { LA: 'cannon', RA: 'cannon', LT: 'missile' });
    for (const s in g.HG.ar.frilled) g.HG.ar.frilled[s] = 2;
    g.setMech();
    const heavy = g.load('frilled');
    document.getElementById('fill').click();
    out.trim = [heavy, g.load('frilled'), g.unfit('frilled')];
    // hopeless: it says so
    Object.assign(g.HG.lo.frilled, { LA: 'rail', RA: 'rail', LT: 'swarm' });
    g.setMech();
    document.getElementById('fill').click();
    out.over = [document.getElementById('fhint').textContent, Object.values(g.HG.ar.frilled).join('')];
    document.getElementById('std').click();
    document.getElementById('thin').click();
    out.thin = [Object.values(g.HG.ar.frilled).join(''), g.me.max.CT, g.unfit('frilled')];
    return out;
  });
  const [a, b] = [r.computer, r.gyro];
  check(
    'every extra makes a difference in a fight',
    a[1] > a[0] * 1.1 &&
      b[1] > b[0] * 1.15 &&
      r.optics.join() === 'false,true' &&
      r.leaves[0] > 100 &&
      r.leaves[1] < r.leaves[0] * 0.7 &&
      r.scanner[1] > r.scanner[0] * 1.8 &&
      r.loader[1] > r.loader[0] * 1.1 &&
      r.jets[1] > r.jets[0] * 1.15 &&
      r.pad[1] < r.pad[0],
    JSON.stringify(r),
  );
  check(
    'no engine, no fight, and layouts and spare armour stay within the limits',
    r.engine === 'bay,true' &&
      !r.layouts.length &&
      r.round === `5,true` &&
      r.fill[1] > r.fill[0] &&
      r.fill[2] &&
      r.strip.every(Boolean) &&
      r.trim[0] > 55 &&
      r.trim[1] <= 55 &&
      r.trim[1] > 52.5 &&
      !r.trim[2] &&
      / t too heavy/.test(r.over[0]) &&
      r.over[1] === '-2'.repeat(8) &&
      r.thin.join() === `${'-2'.repeat(8)},75,` &&
      !r.fill[3] &&
      !errors.length,
    errors[0] || JSON.stringify([r.engine, r.layouts, r.round, r.fill, r.strip, r.trim, r.over, r.thin]),
  );
};

// each order changes what the squad does, and an attack ends with its target
const orders = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      $ = i => document.getElementById(i),
      out = {},
      st = s => {
        for (let i = 0; i < s * 30; i++) {
          // nobody dies here, and no rock hides anybody: an attack ends when its target is lost
          for (const m of g.mechs) {
            Object.assign(m.hp, m.max);
            if (m !== g.me && !m.ally) m.track = 9;
          }
          g.me.heat = 0;
          g.step(1 / 30);
        }
      };
    for (const what of ['hold', 'attack', 'back', 'spread']) {
      g.SQ.n = 4;
      g.toHangar();
      $('go').click();
      g.S.next = 1e9;
      st(1);
      const { y } = g.aim;
      for (const [k, x, z] of [
        ['koala', 0, -330],
        ['magpie', 120, -300],
        ['magpie', -120, -300],
      ])
        g.send(k, g.me.p.x + Math.cos(y) * x + Math.sin(y) * z, g.me.p.z - Math.sin(y) * x + Math.cos(y) * z);
      const foes = g.mechs.filter(m => m !== g.me && !m.ally),
        squad = g.mechs.filter(m => m.ally),
        o = (out[what] = { first: g.S.order.what });
      // a salvo from all of them at once can kill between two steps
      for (const m of foes) for (const s in m.max) m.max[s] *= 20;
      if (what === 'attack') {
        g.S.tgt = null;
        o.blank = [g.give('attack'), $('note').textContent];
      }
      st(2);
      const h = foes[1].hs[0].w,
        e = g.cam.position;
      g.aim.y = Math.atan2(-(h.x - e.x), -(h.z - e.z));
      g.aim.p = 0;
      st(0.3);
      const was = squad.map(m => m.p.clone());
      dispatchEvent(
        new KeyboardEvent('keydown', { code: `Digit${{ hold: 2, attack: 3, back: 4, spread: 5 }[what]}` }),
      );
      o.order = g.S.order.what;
      o.lit = document.querySelector('#ordl [aria-pressed=true]').textContent;
      // the most enemies they were after at once
      o.wide = 0;
      for (let i = 0; i < 12; i++) {
        st(1);
        o.wide = Math.max(o.wide, new Set(squad.map(m => m.ai.foe)).size);
      }
      const t = g.S.order.tgt;
      o.far = squad.map(m => Math.round(m.p.distanceTo(g.me.p)));
      o.moved = squad.map((m, i) => Math.round(m.p.distanceTo(was[i])));
      o.foes = squad.map(m => foes.indexOf(m.ai.foe));
      o.tgt = foes.indexOf(t);
      if (what === 'attack') {
        if (t) g.hurt(t, 'CT', 1e6, g.me);
        g.step(0.03);
        o.after = g.S.order.what;
      }
    }
    // with the power out nobody hears you
    g.me.off = 3;
    out.off = g.give('hold');
    g.me.off = 0;
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('orders.png', shots).pathname });
  const { hold, attack, back, spread } = r;
  check(
    'the squad follows orders',
    [hold, attack, back, spread].every(o => o.first === 'with') &&
      hold.order === 'hold' &&
      /Hold/.test(hold.lit) &&
      Math.max(...hold.moved) < 75 &&
      !attack.blank[0] &&
      /Aim at/.test(attack.blank[1]) &&
      attack.tgt >= 0 &&
      attack.foes.filter(f => f === attack.tgt).length >= 3 &&
      attack.after === 'with' &&
      Math.max(...back.far) < 90 &&
      spread.wide === 3 &&
      !r.off &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// the raiders' own electronic warfare: hiding, jamming you, and a drone that tells them where you are
const redback = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const pic = n => page.screenshot({ path: new URL(`${n}.png`, shots).pathname });
  const r = await page.evaluate(() => {
    const g = __g,
      E = g.ewar,
      $ = i => document.getElementById(i),
      out = {};
    // alone with one of them, at a distance straight ahead
    const meet = (fit, far, squad = 0) => {
      g.toHangar();
      g.SQ.n = squad;
      g.WANT.mission = 'waves';
      $('go').click();
      g.S.next = 1e9;
      g.step(1 / 30);
      for (const m of g.mechs) if (m !== g.me && !m.ally) m.alive = false;
      const { y } = g.aim,
        x = g.me.p.x - Math.sin(y) * far,
        z = g.me.p.z - Math.cos(y) * far,
        m = g.send('redback', x, z, 1, g.KIND.redback.fits[fit]);
      m.p.set(x, g.ground(x, z, 99), z);
      g.pose(m, 0);
      return m;
    };
    const st = (s, f = () => {}) => {
      for (let i = 0; i < s * 30; i++) {
        for (const m of g.mechs) if (m.alive) Object.assign(m.hp, m.max);
        g.me.heat = 0;
        f(i);
        g.step(1 / 30);
      }
    };
    // standing still it is seen from much nearer than anybody else, until it fires
    const seen = far => {
      const m = meet(0, far);
      let n = 0;
      st(4, i => {
        Object.assign(m, { v: 0, shown: 0 });
        Object.assign(m.ai, { t: 9, see: false, mem: 0, gx: m.p.x, gz: m.p.z, back: 0, dodge: 0 });
        if (i > 60 && m.seen) n++;
      });
      return n;
    };
    out.seen = [seen(90), seen(330)];
    const m = meet(0, 330);
    E.reveal(m);
    st(0.5, () => Object.assign(m.ai, { t: 9, see: false, mem: 0 }));
    out.fired = [m.hide, m.seen];
    // it jams while it knows you are near, and rests in between
    const j = meet(0, 120),
      calm = g.game.stray;
    out.spells = 0;
    let was = false,
      on = 0,
      tracked = 0;
    st(60, () => {
      // its guns would make it too hot to jam
      j.heat = 0;
      j.ai.mem = 5;
      j.ai.foe = g.me;
      j.p.set(g.me.p.x + 110, g.ground(g.me.p.x + 110, g.me.p.z, 99), g.me.p.z);
      if (j.jamOn && !was) out.spells++;
      was = j.jamOn;
      if (!was) return;
      on++;
      if (j.track > 0) tracked++;
      out.lost = g.me.lost;
      out.wide = +(g.game.stray / calm).toFixed(2);
    });
    out.on = Math.round(on / 30);
    out.known = +(tracked / on).toFixed(2);
    out.note = $('hdg').textContent;
    // your own jammer takes the edge off, and out of reach there is nothing
    j.jamOn = true;
    Object.assign(g.me.mod.LT, { jammer: 1 });
    g.me.jamOn = true;
    out.answer = +E.jammed(g.me).toFixed(2);
    g.me.jamOn = false;
    delete g.me.mod.LT.jammer;
    out.all = E.jammed(g.me);
    j.p.x += 400;
    out.off = E.jammed(g.me);
    j.p.x -= 400;
    // shoot the mast off and it is over
    j.hp.LT = 0;
    E.ewarStep(0.6);
    out.mast = [!!j.jamOn, E.jamming(j)];
    // nobody sees you: up goes the drone, and everybody knows. One of the others comes for you
    const l = meet(1, 420),
      o = g.send('dingo', l.p.x + 40, l.p.z);
    const shut = () => {
      for (const q of [l, o]) Object.assign(q.ai, { see: false, t: 9 });
    };
    l.ai.mem = o.ai.mem = 0;
    let up = 0;
    st(9, () => {
      shut();
      if (E.drones.length) up = 1;
    });
    const d = E.drones[0];
    out.up = [!!up, d && !d.ally, !!d?.sees, o.ai.mem > 0, o.ai.foe === g.me];
    out.wing = d?.p.y - g.terrain(d.p.x, d.p.z) > 60;
    g.hurt(d, 'CT', 50, g.me);
    out.down = [d.alive, $('note').textContent];
    st(4, shut);
    out.after = [o.ai.mem > 0, E.drones.length];
    // the squad has a go at it by itself
    // with guns that reach it
    for (const q of g.SQ.list) Object.assign(q, { k: 'quoll', f: 'std' });
    const k = meet(1, 260, 3);
    E.launch(k, g.aim.y + Math.PI);
    const e = E.drones[0];
    let t = 0;
    for (const q of g.mechs) if (q.ally) e.sport.set(q, true);
    while (e.alive && t++ < 30 * 30)
      st(1 / 30, () => {
        Object.assign(k.ai, { see: false, t: 9 });
        k.p.y = -500;
      });
    out.shot = [e.alive, e.l > 0];
    return out;
  });
  for (const [n, fit] of [
    ['redback', 0],
    ['redback-jams', 0],
    ['redback-drone', 1],
  ]) {
    await page.evaluate(
      ([n, fit]) => {
        const g = __g;
        g.toHangar();
        g.SQ.n = 0;
        document.getElementById('go').click();
        g.S.next = 1e9;
        g.step(1 / 30);
        for (const m of g.mechs) if (m !== g.me) m.alive = false;
        const { y } = g.aim,
          far = n === 'redback' ? 34 : 150,
          x = g.me.p.x - Math.sin(y - 0.14) * far,
          z = g.me.p.z - Math.cos(y - 0.14) * far,
          m = g.send('redback', x, z, 1, g.KIND.redback.fits[fit]);
        m.p.set(x, g.ground(x, z, 99), z);
        m.yaw = m.ty = y + 2.7;
        const still = () => {
          m.p.set(x, g.ground(x, z, 99), z);
          Object.assign(m, { v: 0, yaw: y + 2.7, ty: y + 2.7 });
          Object.assign(m.ai, { t: 9, see: false, mem: n === 'redback-jams' ? 5 : 0, foe: g.me });
        };
        for (let i = 0; i < (n === 'redback' ? 2 : 45); i++) {
          still();
          g.step(1 / 30);
        }
        if (fit) {
          g.ewar.launch(m, m.yaw + 0.5);
          for (let i = 0; i < 150; i++) {
            still();
            g.step(1 / 30);
          }
          const { p } = g.ewar.drones[0],
            { me } = g;
          g.aim.y = me.yaw = me.ty = Math.atan2(me.p.x - p.x, me.p.z - p.z);
          g.aim.p = Math.atan2(p.y - me.p.y - 12, Math.hypot(p.x - me.p.x, p.z - me.p.z)) - 0.1;
          still();
          g.step(1 / 30);
        }
        g.draw();
      },
      [n, fit],
    );
    // without the mouse it pauses a moment later, and lists the keys
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      if (__g.game.paused) document.getElementById('pause').click();
      __g.step(1 / 30);
      __g.draw();
    });
    await pic(n);
  }
  check(
    'a Redback hides, and firing gives it away',
    r.seen[0] > 40 && r.seen[1] === 0 && r.fired[0] < 0.05 && r.fired[1],
    JSON.stringify([r.seen, r.fired]),
  );
  const near = (a, b) => Math.abs(a - b) < 0.001;
  check(
    'its jammer spoils your aim for a while, tells you where it is, and can be answered or shot off',
    r.spells >= 2 &&
      r.on > 25 &&
      r.on < 50 &&
      r.known === 1 &&
      // 0.35, and its quirk makes that 15% more
      near(r.lost, 0.4025) &&
      r.wide > 1.4 &&
      near(r.answer, 0.2) &&
      near(r.all, 0.4025) &&
      r.off === 0 &&
      r.mast.join() === 'false,0',
    JSON.stringify(r),
  );
  check(
    'its drone tells them where you are, until somebody shoots it down',
    r.up.every(Boolean) &&
      r.wing &&
      r.down.join() === 'false,Their drone is down' &&
      r.after.join() === 'false,0' &&
      r.shot.join() === 'false,true' &&
      !errors.length,
    errors[0] || JSON.stringify([r.up, r.wing, r.down, r.after, r.shot]),
  );
};

// repair drones: twice in a battle, on a key of their own, for you or a squadmate, and everybody can shoot them down
const welders = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      W = g.menders,
      $ = i => document.getElementById(i),
      out = {},
      press = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' })),
      st = (s, f = () => {}) => {
        for (let i = 0; i < s * 30; i++) {
          f(i);
          g.step(1 / 30);
        }
      },
      go = (mates = 0) => {
        g.HG.kind = 'frilled';
        g.HG.lo.frilled = { RA: 'mg', LA: 'none', LT: 'hornet', CM: 'none' };
        g.toHangar();
        g.setMech();
        g.SQ.n = mates;
        g.WANT.mission = 'waves';
        $('go').click();
        g.S.next = 1e9;
        g.step(1 / 30);
        for (const m of g.mechs) if (m !== g.me && !m.ally) m.alive = false;
        return g.me;
      },
      whole = o => Object.values(o).reduce((a, n) => a + n, 0),
      shares = m => Object.fromEntries(Object.keys(m.hp).map(s => [s, +(m.hp[s] / m.max[s]).toFixed(2)])),
      said = () => $('note').textContent;
    let m = go();
    out.row = [$('w-LT').children[1].textContent, $('bD').hidden, $('bD').textContent];
    // a whole mech keeps its launch
    press();
    out.idle = [W.menders.length, W.launches(m, 'LT'), said()];
    // an arm gone, the core nearly, and a leg a little
    m.hp.LA = 0;
    m.hp.CT = m.max.CT * 0.2;
    m.hp.LL = m.max.LL * 0.5;
    m.hp.RL = m.max.RL * 0.8;
    const was = whole(m.hp);
    g.keys.KeyQ = 1;
    st(1);
    g.keys.KeyQ = 0;
    out.q = W.menders.length;
    press();
    out.first = [W.menders.length, W.menders.every(h => h.g.parent)];
    press();
    out.soon = W.menders.length;
    let high = 0,
      near = 1e9;
    st(4, () => {
      for (const h of W.menders) {
        near = Math.min(near, h.p.distanceTo(m.p));
        high = Math.max(high, h.p.y - m.p.y);
      }
    });
    // the core comes first
    out.early = [shares(m).CT, shares(m).LL];
    st(28);
    out.after = shares(m);
    out.gave = +((whole(m.hp) - was) / whole(m.max)).toFixed(3);
    out.flew = [Math.round(near), Math.round(high)];
    out.gone = W.menders.length;
    out.label = $('w-LT').firstChild.textContent;
    // the second launch, under fire: hard hits stop the work, light ones don't
    const bit = (n, every) => {
      m = go();
      for (const s in m.hp) m.hp[s] = m.max[s] * 0.5;
      let took = 0;
      const from = whole(m.hp);
      press();
      st(20, i => {
        if (i % every) return;
        const a = m.hp.CT;
        g.hurt(m, 'CT', n);
        took += a - m.hp.CT;
      });
      return +((whole(m.hp) + took - from) / whole(m.max)).toFixed(3);
    };
    out.calm = bit(0, 30);
    out.light = bit(1, 30);
    out.hard = bit(6, 30);
    m = go();
    m.hp.CT = m.max.CT * 0.1;
    press();
    st(14);
    m.cd.LT = 0;
    m.hp.CT = m.max.CT * 0.1;
    press();
    out.second = [W.launches(m, 'LT')];
    st(40);
    m.cd.LT = 0;
    m.hp.CT = m.max.CT * 0.1;
    press();
    out.third = [W.menders.length, said()];
    // a squadmate in your sights
    m = go(1);
    const mate = g.mechs.find(q => q.ally),
      stay = () => {
        mate.p.set(mx, g.ground(mx, mz, 99), mz);
        mate.v = 0;
      },
      mx = m.p.x - Math.sin(g.aim.y) * 70,
      mz = m.p.z - Math.cos(g.aim.y) * 70;
    stay();
    m.hp.CT = m.max.CT * 0.3;
    mate.hp.RT = mate.max.RT * 0.1;
    press();
    out.mate = [
      W.menders.length > 0 && W.menders.every(h => h.tgt === mate),
      said() === `Repair drones on their way to the ${mate.K.name}. 1 left`,
    ];
    st(16, stay);
    out.mended = [shares(mate).RT, shares(m).CT];
    // looking away, it is you
    m.cd.LT = 0;
    g.aim.y += 1.5;
    press();
    out.me = W.menders.filter(h => h.wait > 0 || h.l > 29).every(h => h.tgt === m);
    // in a campaign the damage still has to be paid for
    m = go();
    g.game.plan = {};
    m.hp.CT = m.max.CT * 0.2;
    m.worst = null;
    press();
    st(20);
    out.tape = [shares(m).CT > 0.5, +m.worst.CT.toFixed(2)];
    g.game.plan = null;
    // the box: its lids open, the drones lie folded in it, leave it one by one and unfold, and it shuts again
    m = go();
    g.S.cock = false;
    m.hp.CT = m.max.CT * 0.2;
    st(0.5);
    const box = m.moulds.LT,
      lid = () => +Math.abs(box.by.lid4.rotation.z).toFixed(2),
      ring = h => +Math.abs(h.by.ringL.rotation.z).toFixed(2),
      out0 = [lid()];
    press();
    st(0.1);
    const h0 = W.menders[3],
      inside = box.g.worldToLocal(h0.p.clone());
    out.nest = [h0.g.visible, Math.abs(inside.x) < 1.1 && inside.y > 0.6 && inside.y < 1.2, ring(h0)];
    st(0.55);
    out0.push(lid());
    st(2.5);
    out0.push(lid());
    out.lids = out0;
    out.open = [ring(h0), +(h0.g.scale.x / g.MENDER?.size || 1).toFixed(2)];
    // the enemy shoots them down
    m = go();
    m.hp.CT = m.max.CT * 0.2;
    press();
    st(1);
    for (const h of [...W.menders]) g.hurt(h, 'CT', 5);
    st(0.2);
    out.shot = W.menders.length;
    g.reset();
    out.clean = [W.menders.length, W.launches(g.me, 'LT')];
    out.raiders = Object.keys(g.KIND)
      .filter(k => (g.KIND[k].fits || []).some(f => Object.values(f).includes('hornet')))
      .join();
    return out;
  });
  check(
    'repair drones go out twice, on B, and weld the worst section first',
    r.row.join() === 'B,false,Repair' &&
      r.idle.join() === '0,2,Nothing here for them to weld' &&
      r.q === 0 &&
      r.first.join() === '4,true' &&
      r.soon === 4 &&
      r.early[0] > 0.3 &&
      r.early[1] < 0.6 &&
      r.gone === 0 &&
      r.label === 'Repair drones: 1' &&
      r.flew[0] < 20 &&
      r.second.join() === '0' &&
      r.third.join() === '0,No repair drones left' &&
      r.clean.join() === '0,2',
    JSON.stringify(r),
  );
  check(
    'they give back an eighth at most, never past 60%, and nothing that is gone',
    r.gave > 0.05 &&
      r.gave <= 0.125 &&
      r.calm > 0.07 &&
      r.calm <= 0.125 &&
      r.after.LA === 0 &&
      r.after.CT <= 0.6 &&
      r.after.LL <= 0.6 &&
      r.after.RL === 0.8 &&
      r.tape.join() === 'true,0.2',
    JSON.stringify([r.gave, r.calm, r.after, r.tape]),
  );
  check(
    'hard hits stop them, and light ones don’t',
    r.light > r.calm * 0.9 && r.hard < r.calm * 0.5,
    JSON.stringify([r.calm, r.light, r.hard]),
  );
  check(
    'they help the squadmate you look at, or you',
    r.mate.join() === 'true,true' && r.mended[0] > 0.3 && r.mended[1] === 0.3 && r.me,
    JSON.stringify([r.mate, r.mended, r.me]),
  );
  check(
    'they can be shot down, and of the raiders only the Pelican has them',
    r.shot === 0 && r.raiders === 'pelicanR',
    `${r.shot} ${r.raiders}`,
  );
  check(
    'their box opens and shuts, and they unfold once they are out of it',
    r.nest.join() === 'true,true,1.57' &&
      r.lids[0] < 0.01 &&
      r.lids[1] > 1.5 &&
      r.lids[2] < 0.01 &&
      r.open[0] < 0.01,
    JSON.stringify([r.nest, r.lids, r.open]),
  );
  // the box in the bay, and the drones at work
  await page.evaluate(() => {
    const g = __g;
    g.toHangar();
    g.HG.kind = 'frilled';
    g.HG.lo.frilled = { RA: 'cannon', LA: 'llaser', LT: 'hornet', CM: 'flare' };
    g.setMech();
    g.SQ.n = 0;
    document.getElementById('go').click();
    g.S.next = 1e9;
    g.S.cock = false;
    g.step(1 / 30);
    for (const m of g.mechs) if (m !== g.me) m.alive = false;
    g.me.hp.CT = g.me.max.CT * 0.1;
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' }));
    for (let i = 0; i < 100; i++) g.step(1 / 30);
  });
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    if (__g.game.paused) document.getElementById('pause').click();
    __g.step(1 / 30);
    __g.draw();
  });
  await page.screenshot({ path: new URL('welders.png', shots).pathname });
  await page.evaluate(() => {
    const g = __g;
    g.toHangar();
    g.openBay();
    for (let i = 0; i < 60; i++) g.step(0.04);
    g.draw();
  });
  await page.screenshot({ path: new URL('welders-bay.png', shots).pathname });
  check('no errors with repair drones', !errors.length, errors.join(' '));
};

// the light and the heavy laser: their models, their glow, their fins, and the rare ones made from them
const fineline = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      st = s => {
        for (let i = 0; i < s * 60; i++) g.step(1 / 60);
      },
      go = (k, lo) => {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', ...lo };
        g.setMech();
        document.getElementById('go').click();
        g.S.next = 1e9;
        g.S.cock = false;
        st(0.5);
        for (const m of g.mechs) if (m !== g.me) m.alive = false;
        return g.me;
      },
      shoot = (m, w, sl) => g.fireW(m, w, m.p.clone().add({ x: 0, y: 4, z: -300 }), null, 1, 0, sl);
    // some arms have a light laser of their own, and keep that
    for (const [k, w, sl] of [
      ['frilled', 'llaser', 'RA'],
      ['kangaroo', 'llaser', 'LA'],
      ['frilled', 'needle', 'RA'],
      ['frilled', 'laser', 'RA'],
      ['frilled', 'cold', 'RA'],
    ]) {
      const m = go(k, { [sl]: w }),
        G = m.moulds?.[sl];
      if (!G) {
        out[w + sl] = 'no model';
        continue;
      }
      const glass = G.by.lens1.children.find(o => o.userData.lens),
        cold = glass.material,
        { barrel, vent2 } = G.by,
        rest = barrel.position.z;
      shoot(m, w, sl);
      st(1 / 60);
      const lit = glass.material !== cold,
        back = barrel.position.z - rest;
      let up = 0;
      for (let i = 0; i < 330; i++) {
        st(1 / 60);
        up = Math.max(up, vent2.position.y - vent2.userData.home.y);
      }
      out[w + sl] = [
        lit,
        back > 0.02 && back <= 0.05,
        up > 0.05,
        Math.abs(vent2.position.y - vent2.userData.home.y) < 0.01 && glass.material === cold,
      ].join();
    }
    go('frilled', { RA: 'laser', LA: 'llaser' });
    return out;
  });
  check(
    'both plain lasers glow, kick and lift their fins, on either arm, and so do the rare ones made from them',
    Object.values(r).length === 5 && Object.values(r).every(s => s === 'true,true,true,true'),
    JSON.stringify(r),
  );
  await page.evaluate(() => {
    const g = __g;
    g.toHangar();
    g.openBay();
    for (let i = 0; i < 60; i++) g.step(0.04);
    g.draw();
  });
  await page.screenshot({ path: new URL('fineline-bay.png', shots).pathname });
  check('no errors with the plain lasers', !errors.length, errors.join(' '));
};

// enemies that work together: one in front, one round the side, one ahead of the leader, and one that falls back
const teamwork = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      foes = () => g.mechs.filter(m => m !== g.me && m.alive),
      at = m => Math.atan2(m.p.x - g.me.p.x, m.p.z - g.me.p.z),
      apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))),
      has = what => foes().find(m => m.ai.part?.what === what),
      st = (s, f = () => {}, heal = foes) => {
        for (let i = 0; i < s * 30; i++) {
          g.S.next = 1e9;
          for (const m of [g.me, ...heal()]) Object.assign(m.hp, m.max);
          g.me.v = g.me.heat = 0;
          g.step(1 / 30);
          f(i);
        }
      },
      // a line of them side by side, 240 metres off
      line = (...l) => {
        g.reset();
        g.S.next = 1e9;
        const { x, z } = g.me.p;
        return l.map(([k, fit], i) => {
          const m = g.send(k, x + i * 30, z - 240, 1, g.KIND[k].fits[fit]);
          m.ai.mem = 10;
          return m;
        });
      };
    g.toHangar();
    g.HG.kind = 'wombat';
    g.setMech();
    document.getElementById('go').click();
    // alone, nobody has a part to play
    line(['dingo', 1]);
    st(4);
    out.alone = foes().every(m => !m.ai.part);
    // two: one stays in front, the other goes round
    line(['kookaburra', 0], ['dingo', 1]);
    let wide = 0,
      still = 0;
    st(30, () => {
      const [a, b] = [has('pin'), has('flank')];
      if (!a || !b) return;
      wide = Math.max(wide, apart(at(a), at(b)));
      still = Math.max(still, apart(at(a), Math.PI));
    });
    out.two = [+wide.toFixed(2), +still.toFixed(2)];
    // three with a leader: somebody light walks ahead of it
    const [big] = line(['cassowary', 1], ['magpie', 1], ['magpie', 1]);
    let ahead = 0,
      n = 0;
    st(14, i => {
      const m = has('guard');
      if (!m || i < 240) return;
      n++;
      ahead += m.p.distanceTo(g.me.p) < big.p.distanceTo(g.me.p) && m.p.distanceTo(big.p) < 70;
    });
    out.guard = [n > 30, +(ahead / n).toFixed(2)];
    // and when it falls the others are shaken for a while
    g.hurt(big, 'CT', 1e6, g.me);
    st(1);
    out.shaken = foes().length === 2 && foes().every(m => m.ai.shaken > g.game.time && !m.ai.part);
    st(9);
    out.over = foes().every(m => !(m.ai.shaken > g.game.time));
    // one that is badly hurt goes behind the other, once
    const [sore, friend] = line(['goanna', 2], ['goanna', 2]);
    st(6);
    for (const k in sore.hp) sore.hp[k] = sore.max[k] * 0.4;
    st(1, undefined, () => [friend]);
    out.back = [sore.ai.part?.what, friend.ai.part?.what !== 'back'];
    // it makes for a place behind the other, who walks on meanwhile, so it may never quite get there
    const gaps = [];
    st(
      15,
      () => {
        const { ai } = sore,
          { x, z } = g.me.p;
        if (ai.part?.what === 'back')
          gaps.push(Math.hypot(ai.gx - x, ai.gz - z) - friend.p.distanceTo(g.me.p));
      },
      () => [friend],
    );
    out.behind = gaps.length > 30 && gaps.slice(30).every(d => d > 20);
    out.once = sore.ai.part?.what !== 'back';
    return out;
  });
  check('an enemy alone fights as before', r.alone);
  check(
    'of two, one stays in front and the other goes round the side',
    r.two[0] > 1.2,
    JSON.stringify(r.two),
  );
  check('a light one walks ahead of the leader', r.guard[0] && r.guard[1] > 0.6, JSON.stringify(r.guard));
  check('without their leader they lose the thread, for a while', r.shaken && r.over);
  check(
    'one that is badly hurt falls back behind the other, once',
    r.back.join() === 'back,true' && r.behind && r.once,
    JSON.stringify([r.back, r.behind, r.once]),
  );
  check('no errors with enemies that work together', !errors.length, errors.join(' '));
};

// what a wave has in mind. Each plan is played by itself, on open ground, against somebody who stands still or walks up
const tactics = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      odds = { ...g.TACTICS.odds },
      foes = () => g.mechs.filter(m => m !== g.me && m.alive),
      off = m => m.p.distanceTo(g.me.p),
      at = m => Math.atan2(m.p.x - g.me.p.x, m.p.z - g.me.p.z),
      apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))),
      widest = l => Math.max(0, ...l.flatMap(a => l.map(b => apart(at(a), at(b))))),
      st = (s, f = () => {}, heal = true) => {
        for (let i = 0; i < s * 30; i++) {
          g.S.next = 1e9;
          if (heal) for (const m of [g.me, ...foes()]) Object.assign(m.hp, m.max);
          g.me.v = g.me.heat = 0;
          g.step(1 / 30);
          f(i / 30);
        }
      },
      // a wave with that plan, and nothing but that plan. Some places won't do for it, so it is tried again
      wave = (what, f) => {
        for (const k in odds) g.TACTICS.odds[k] = k === what ? 1 : 0;
        for (let i = 0; i < 20; i++) {
          g.reset();
          g.S.next = 1e9;
          g.WAVES[0] = [{ call: '', f }];
          // there is nowhere to hide on a plain
          if (what === 'ambush') {
            const [x, z] = [g.me.p.x + (i % 5) * 170 - 340, g.me.p.z + ((i / 5) | 0) * 170 - 340];
            g.me.p.set(x, g.terrain(x, z), z);
          }
          g.startWave();
          if (g.tactic() === what) return foes();
        }
        throw new Error(`no ${what}`);
      };
    const first = g.WAVES[0];
    g.toHangar();
    g.HG.kind = 'frilled';
    g.setMech();
    document.getElementById('go').click();
    // from two sides, and there at about the same time
    let l = wave('pincer', ['goanna', 'dingo']);
    out.pincer = [+widest(l).toFixed(2)];
    st(24, () => {
      const [a, b] = l.map(off);
      if (Math.min(a, b) < 240 && out.pincer.length < 2)
        out.pincer.push(Math.round(Math.abs(a - b)), +widest(l).toFixed(2));
    });
    // long guns stay where they are, and the others stand in front of them
    l = wave('line', ['kookaburra', 'magpie', 'kookaburra']);
    const was = l.map(m => m.p.clone());
    out.far = l.map(off).map(Math.round);
    out.roles = l.map(m => m.fit.role);
    st(20);
    out.stayed = Math.round(Math.max(...l.map((m, i) => m.p.distanceTo(was[i]))));
    // nobody comes, so in the end they do
    st(75);
    out.came = Math.round(Math.min(...l.map(off)));
    // nobody hears or sees those who hide, until you are close
    l = wave('ambush', ['goanna', 'magpie', 'magpie']);
    let shots = 0;
    st(10, () => (shots += g.shots.length));
    out.hidden = [l.every(m => m.ai.plan?.what === 'lurk'), shots, l.filter(m => m.seen).length];
    g.me.p.set(l[0].p.x + 80, l[0].p.y, l[0].p.z);
    st(1.5);
    out.sprung = l.every(m => !m.ai.plan);
    // the light one runs home when you come near, to those who wait there
    // now and then somebody is in the way, so it may try three times
    for (let go = 0; go < 3 && !out.bait?.[2]; go++) {
      l = wave('bait', ['magpie', 'cassowary', 'koala']);
      const [m, big] = l;
      st(12);
      out.bait = [Math.round(off(m)), l.slice(1).every(q => q.ai.plan?.what === 'lurk')];
      const from = m.p.distanceTo(big.p);
      st(12, () => {
        // you walk after it
        const d = off(m);
        if (d > 120) {
          g.me.p.x += ((m.p.x - g.me.p.x) / d) * 0.35;
          g.me.p.z += ((m.p.z - g.me.p.z) / d) * 0.35;
          g.me.p.y = g.terrain(g.me.p.x, g.me.p.z);
        }
      });
      out.bait.push(m.p.distanceTo(big.p) < from - 30 || !big.ai.plan);
    }
    // in and out again
    l = wave('raid', ['dingo', 'magpie']);
    let outs = 0,
      had = null;
    st(60, () => {
      const o = l[0].ai.plan?.out ?? null;
      if (o && !had) outs++;
      had = o;
    });
    out.raids = outs;
    // side by side, never in a heap
    l = wave('front', ['goanna', 'magpie', 'dingo']);
    let sum = 0,
      n = 0;
    st(40, t => {
      if (t < 20) return;
      sum += widest(l);
      n++;
    });
    out.front = +(sum / n).toFixed(2);
    // waves with something else to do have no time for tricks, and one alone has nobody to play them with
    Object.assign(g.TACTICS.odds, odds);
    const seen = new Set(),
      alone = new Set();
    for (let i = 0; i < 24; i++) {
      g.reset();
      g.WAVES[0] = [{ call: '', f: i % 2 ? ['magpie'] : ['goanna', 'dingo', 'koala'] }];
      g.startWave(i % 2 ? undefined : ['front', 'pincer']);
      if (g.tactic()) (i % 2 ? alone : seen).add(g.tactic());
    }
    out.only = [...seen].every(p => ['front', 'pincer'].includes(p));
    out.alone = [...alone].every(p => ['front', 'dig'].includes(p));
    g.WAVES[0] = first;
    g.reset();
    return out;
  });
  check(
    'one plan is to come from two sides at once',
    r.pincer[0] > 1.4 && r.pincer[1] < 170 && r.pincer[2] > 1,
    JSON.stringify(r.pincer),
  );
  check(
    'long guns hold the high ground, and come when nobody goes to them',
    r.far.every(d => d > 250) &&
      r.roles[0] === 'standoff' &&
      r.stayed < 70 &&
      r.came < Math.min(...r.far) - 30,
    JSON.stringify([r.far, r.roles, r.stayed, r.came]),
  );
  check(
    'an ambush keeps quiet until you are close',
    r.hidden[0] && !r.hidden[1] && r.hidden[2] < 2 && r.sprung,
    JSON.stringify([r.hidden, r.sprung]),
  );
  check('a light one leads you to the heavy ones', r.bait[0] > 150 && r.bait[1] && r.bait[2], r.bait.join());
  check('quick ones strike, leave and come back', r.raids > 1, `${r.raids} times`);
  check('nobody comes in a heap', r.front > 0.9, `${r.front} radians apart`);
  check('who has other work comes straight on', r.only && r.alone);
  check('no errors with the plans of a wave', !errors.length, errors.join(' '));
};

// a head that is gone is the end of the mech, for you and for your squad, but you are warned first
const heads = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      begin = () => {
        g.toHangar();
        g.SQ.n = 1;
        document.getElementById('go').click();
        g.S.next = 1e9;
      };
    begin();
    const { me } = g;
    // a rail cannon in the face hurts, and no more than that
    g.hurt(me, 'HD', g.WP.rail.dmg * 0.3 * 1.6, null, true);
    out.one = me.alive && me.hp.HD > 0;
    g.hurt(me, 'HD', (me.hp.HD - me.max.HD * 0.4) * 2);
    out.warned = document.getElementById('note').textContent;
    out.core = me.hp.CT === me.max.CT;
    g.hurt(me, 'HD', 999);
    out.dead = [me.alive, g.S.dead > 0, me.hp.CT === me.max.CT];
    for (let i = 0; i < 200 && g.S.mode === 'play'; i++) g.step(1 / 30);
    out.end = g.S.mode;
    begin();
    const m = g.mates[0].m;
    g.hurt(m, 'HD', 999);
    out.mate = m.alive;
    // a raider's cockpit is part of its core, whatever it drives
    const foe = g.send('frilled', g.me.p.x, g.me.p.z - 200, 1, g.KIND.goanna.fits[2]),
      core = foe.hp.CT;
    g.hurt(foe, 'HD', 30, g.me, true);
    out.foe = foe.alive && foe.hp.CT < core;
    // a shot of yours that would take off a head like yours is sometimes the end of it. A weaker one never is, nor is one
    // of somebody else's, or one that misses the head
    const shot = (k, luck, by, head = true) => {
      g.reset();
      g.S.next = 1e9;
      const q = g.send('cassowary', g.me.p.x, g.me.p.z - 200, 1);
      g.rig(() => luck);
      g.hurt(q, 'CT', q.max.HD * k, by, head);
      g.rig();
      return q.alive;
    };
    out.clean = [
      shot(2.1, 0.29, g.me),
      shot(2.1, 0.31, g.me),
      shot(1.8, 0, g.me),
      shot(2.1, 0, null),
      shot(2.1, 0, g.me, false),
    ];
    return out;
  });
  check('one good hit on the head is not the end', r.one && r.core, JSON.stringify(r));
  check('half of it gone, and you are warned', /head/i.test(r.warned), r.warned);
  check(
    'without a head the fight is over',
    r.dead.join() === 'false,true,true' && r.end === 'end',
    JSON.stringify(r),
  );
  check('so it is for a squadmate, and a raider’s is part of its core', !r.mate && r.foe);
  check(
    'three in ten of your shots that are strong enough for a head destroy a raider at once',
    r.clean.join() === 'false,true,true,true,true',
    r.clean.join(),
  );
  check('no errors without a head', !errors.length, errors.join(' '));
};

// the mechs the raiders have stolen: their paint, the hook, the jumping, the mending, and what their wrecks leave
const strangers = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(async () => {
    const { mats: M } = await import(new URL('src/mechs.js', location.href.split('#')[0]).href);
    const g = __g,
      out = {},
      { KIND } = g,
      NEW = Object.keys(KIND).filter(k => KIND[k].as && KIND[k].fits),
      st = (s, f = () => {}) => {
        for (let i = 0; i < s * 30; i++) {
          g.S.next = 1e9;
          Object.assign(g.me.hp, g.me.max);
          g.me.v = g.me.heat = 0;
          g.step(1 / 30);
          f(i);
        }
      },
      line = (...l) => {
        g.reset();
        g.S.next = 1e9;
        const { x, z } = g.me.p;
        return l.map(([k, fit, far], i) => {
          const m = g.send(k, x + i * 30, z - far, 1, KIND[k].fits[fit]);
          m.ai.mem = 10;
          return m;
        });
      };
    g.toHangar();
    g.HG.kind = 'wombat';
    g.setMech();
    document.getElementById('go').click();
    out.n = NEW.length;
    // every load-out stands up, wears grey and pink, and has a drawing of its own
    out.odd = NEW.flatMap(k =>
      KIND[k].fits.map((f, i) => {
        const [m] = line([k, i, 200]),
          paints = new Set();
        m.root.traverse(o => o.isMesh && paints.add(o.material));
        return [M.foe, M.pink].every(q => paints.has(q)) &&
          ![M.mine, M.mineD, M.lens, M.pane].some(q => paints.has(q)) &&
          document.getElementById(`i-${k}`)
          ? null
          : `${k} ${f.n}`;
      }),
    ).filter(Boolean);
    // the Wolf Spider throws its hook, and hauls you in or itself to you
    const [spider] = line(['wolfspiderR', 0, 75]);
    let hooked = false;
    st(12, () => (hooked ||= spider.hook?.state === 'haul'));
    out.hook = [hooked, Math.round(spider.p.distanceTo(g.me.p))];
    // the Kangaroo leaves the ground a lot
    const [roo] = line(['kangarooR', 0, 130]);
    let up = 0,
      low = 9,
      tuck = 0,
      sink = 9;
    st(40, i => {
      Object.assign(roo.hp, roo.max);
      roo.hp.LA = roo.max.LA * (1 - (i % 20) * 0.02);
      up += roo.air;
      // how far its ankles are off the ground, and how far below its hips. Its hips sink as it comes down
      const ankle = (roo.legs[0].an.matrixWorld.elements[13] - roo.g) / roo.K.sc,
        hips = roo.hip.position.y + (roo.p.y - roo.g) / roo.K.sc;
      if (roo.air) {
        low = Math.min(low, ankle);
        tuck = Math.max(tuck, 6 - (hips - ankle));
      } else sink = Math.min(sink, roo.hip.position.y);
    });
    out.air = Math.round(up / 30);
    out.leap = [low, tuck, sink].map(n => +n.toFixed(2));
    // the Pelican sends its drones to whoever is worst off
    const [pel, dog] = line(['pelicanR', 0, 260], ['dingo', 1, 200]);
    st(5);
    for (const k in dog.hp) dog.hp[k] = dog.max[k] * 0.35;
    const was = Object.values(dog.hp).reduce((a, b) => a + b, 0);
    let flown = 0;
    st(
      9,
      () => (flown = Math.max(flown, g.menders.menders.filter(h => h.owner === pel && h.tgt === dog).length)),
    );
    out.mend = [flown, Object.values(dog.hp).reduce((a, b) => a + b, 0) > was];
    return out;
  });
  check('the raiders have six stolen mechs, in their own paint', r.n === 6 && !r.odd.length, r.odd.join());
  check('a Wolf Spider throws its hook at you', r.hook[0], JSON.stringify(r.hook));
  check('a Kangaroo jumps about', r.air >= 4, `${r.air} of 40 seconds in the air`);
  check(
    'it folds its legs in the air, keeps its feet out of the ground and sinks as it lands',
    r.leap[0] > 0.8 && r.leap[1] > 1.5 && r.leap[2] < 6,
    r.leap.join(),
  );
  check('a Pelican mends whoever is worst off', r.mend[0] === 4 && r.mend[1], JSON.stringify(r.mend));
  // all six in one picture
  await page.evaluate(() => {
    const g = __g;
    g.reset();
    g.S.next = 1e9;
    const { x, z } = g.me.p,
      l = Object.keys(g.KIND).filter(k => g.KIND[k].as && g.KIND[k].fits);
    l.forEach((k, i) => {
      const m = g.send(k, x + (i - 2) * 26, z - 95, 1, g.KIND[k].fits[0]);
      m.ai.calm = 1e9;
      m.p.set(x + (i - 2) * 26, g.ground(x + (i - 2) * 26, z - 95, 60), z - 95);
    });
    g.me.yaw = g.me.ty = g.aim.y = 0;
    g.aim.p = 0;
    g.step(1 / 60);
    g.draw();
  });
  await page.screenshot({ path: new URL('strangers.png', shots).pathname });
  check('no errors with stolen mechs', !errors.length, errors.join(' '));
};

// the Black Rock: Q braces it and it charges only then, a click fires it where its hull points, stings whoever is close, never jumps, and
// loses its tail. Theirs does the same, and nobody sells one
const scorpion = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(async () => {
    const g = __g,
      out = {},
      { KIND, keys, aim } = g,
      me = () => g.me,
      total = m => Object.values(m.hp).reduce((a, b) => a + b, 0),
      st = (s, f = () => {}) => {
        for (let i = 0; i < s * 30; i++) {
          g.S.next = 1e9;
          f(i);
          g.step(1 / 30);
        }
      },
      // somebody who only stands there, straight ahead
      dummy = far => {
        g.reset();
        g.S.next = 1e9;
        const a = me().yaw,
          m = g.send('cassowary', me().p.x - Math.sin(a) * far, me().p.z - Math.cos(a) * far, 1);
        m.ai.calm = 1e9;
        const stay = () => {
          const x = me().p.x - Math.sin(a) * far,
            z = me().p.z - Math.cos(a) * far;
          m.p.set(x, g.ground(x, z, 60), z);
          m.v = 0;
          const e = g.cam.position,
            h = m.hs[0].w;
          aim.y = Math.atan2(-(h.x - e.x), -(h.z - e.z));
          aim.p = Math.atan2(h.y - e.y, Math.hypot(h.x - e.x, h.z - e.z));
        };
        return [m, stay];
      };
    g.toHangar();
    g.HG.kind = 'blackrock';
    g.setMech();
    document.getElementById('go').click();
    g.S.cock = false;
    st(0.5);
    out.fit = g.unfit('blackrock');
    out.shops = [
      KIND.blackrock.by,
      !!document.querySelector('[data-mech=blackrock]'),
      g.SOLD.includes('blackrock'),
    ];
    // no feet in the air or under the ground, standing or walking
    const feet = () =>
        me().legs.flatMap(l =>
          l.six.map(q => q.sh.localToWorld(me().p.clone().set(0, -0.6, 0)).y - me().p.y),
        ),
      low = [feet()];
    keys.KeyW = true;
    keys.Space = true;
    let up = 0;
    st(3, () => {
      up += me().air;
      low.push([Math.min(...feet())]);
    });
    keys.Space = false;
    out.up = up;
    out.feet = Math.max(...low.flat().map(Math.abs));
    // setting off gets it up, and a part of a charge fades
    const charge = () => me().wind?.CT?.k ?? 0;
    keys.KeyW = false;
    keys.KeyQ = true;
    st(0.3);
    keys.KeyQ = false;
    keys.KeyW = true;
    st(1.2);
    out.walks = [charge(), Math.round(me().v)];
    keys.KeyW = false;
    st(2);
    // Q gets it down, where it charges by itself, and it waits for a click
    const [far, aimFar] = dummy(150);
    let when = null;
    st(4.5, i => {
      keys.KeyQ = i < 3;
      aimFar();
      if (when === null && charge() >= 1) when = i / 30;
    });
    out.charge = [when, me().spine.brace, me().v < 0.5];
    // full, it may get up, walk and get down again. Standing, a click is for the claw
    const press = (k, s = 0.1) => {
      keys[k] = true;
      st(s);
      keys[k] = false;
    };
    press('KeyQ');
    st(1);
    press('KeyF');
    out.keeps = [charge(), me().spine.brace, me().cd.RA > 0, me().cd.CT > 0];
    press('KeyW', 2);
    out.keeps.push(charge(), me().heat < 50);
    st(2);
    // Q counts while you still walk
    keys.KeyW = true;
    st(0.5);
    press('KeyQ');
    st(1.5);
    out.keeps.push(me().spine.brace, charge());
    keys.KeyW = false;
    st(0.5, aimFar);
    // it goes off as the button goes down, the claw stays silent, and it stays down and charges again
    me().cd.RA = 0;
    const hpFar = total(far);
    keys.KeyF = true;
    st(0.1, aimFar);
    out.now = me().cd.CT > 0 && !(me().cd.RA > 0);
    st(0.6, aimFar);
    keys.KeyF = false;
    out.shot = Math.round(hpFar - total(far));
    st(9, aimFar);
    out.again = [me().spine.brace, charge()];
    out.zoom = g.KIND.blackrock.zoom;
    // a low wall in front of its rail, which the pilot looks over: the shot comes up over it. Over a high one it can't
    const { route } = await import('/src/spine.js'),
      { cast, enter } = await import('/src/collision.js');
    {
      const m = me(),
        f = [-Math.sin(m.yaw), -Math.cos(m.yaw)],
        at = (d, y) => m.p.clone().set(m.p.x + f[0] * d, m.p.y + y, m.p.z + f[1] * d),
        to = at(120, 7);
      out.over = [5.3, 60].map(high => {
        const s = {
          x: at(60, 0).x,
          z: at(60, 0).z,
          w: 12,
          d: 12,
          c: 1,
          s: 0,
          y0: m.p.y - 9,
          y1: m.p.y + high,
        };
        enter(s);
        const clear = o => {
          const v = to.clone().sub(o),
            l = v.length();
          return cast(o, v.normalize(), l).t > l - 4;
        };
        const o = at(8.1, 1.9),
          was = clear(o),
          now = clear(route(m, o, to));
        s.dead = true;
        return [was, now];
      });
      // and a block right before its mouth, which you look over from outside: there is a cross
      const bar = () => document.getElementById('bar').style.display !== 'none',
        look = () => ((aim.y = m.yaw), (aim.p = -0.02));
      st(0.5, look);
      const before = bar(),
        b = { x: at(13, 0).x, z: at(13, 0).z, w: 2, d: 2, c: 1, s: 0, y0: m.p.y - 9, y1: m.p.y + 6.5 };
      enter(b);
      st(0.5, look);
      out.bar = [before, bar()];
      b.dead = true;
    }
    // the sting: a third of a charge, on somebody in front of it
    st(2);
    const [near, aimNear] = dummy(12);
    me().cd.CT = me().heat = 0;
    if (!me().spine.down) press('KeyQ');
    st(1.6, aimNear);
    const [hp, heat] = [total(near), near.heat];
    st(1.3, i => (keys.KeyF = i < 1));
    out.sting = [Math.round(hp - total(near)), Math.round(near.heat - heat) > 30];
    // without its tail: no sting, half the speed, and the arms stay on
    st(4);
    g.hurt(me(), 'LT', 1e4);
    me().cd.CT = 0;
    me().wind.CT.k = 0;
    st(3.5);
    out.tail = [charge().toFixed(1), me().hp.LA > 0, me().alive, me().pods.LT.off];
    // theirs stands, charges and fires
    g.toHangar();
    g.HG.kind = 'wombat';
    g.setMech();
    document.getElementById('go').click();
    g.reset();
    const foe = g.send('blackrockR', g.me.p.x, g.me.p.z - 260, 1);
    foe.ai.mem = 10;
    let most = 0,
      last = total(g.me),
      stood = true;
    st(30, () => {
      g.S.time = 100;
      const now = total(g.me);
      most = Math.max(most, last - now);
      Object.assign(g.me.hp, g.me.max);
      last = total(g.me);
      if (foe.wind?.CT?.k > 0.5 && Math.abs(foe.v) > 1) stood = false;
    });
    out.theirs = [Math.round(most), stood, g.me.alive];
    // never two, however strong you are
    const many = Array.from(
      { length: 60 },
      () => g.muster(['blackrockR', 'dingo', 'dingo'], 4).f.filter(k => k === 'blackrockR').length,
    );
    out.many = Math.max(...many);
    return out;
  });
  check(
    'the Black Rock can fight as it comes, and nobody sells it',
    !r.fit && r.shops.join() === 'raiders,true,false',
    JSON.stringify(r),
  );
  check(
    'it walks with its feet on the ground, and never jumps',
    r.up === 0 && r.feet < 0.15,
    `${r.up} ${r.feet}`,
  );
  check(
    'walking off gets it up, and a part of a charge fades',
    r.walks[0] === 0 && r.walks[1] > 5,
    r.walks.join(),
  );
  check(
    'braced it charges in three and a half seconds, and a click fires for 180',
    r.now &&
      Math.abs(r.charge[0] - 3.5) < 0.2 &&
      r.charge[1] === 1 &&
      r.charge[2] &&
      r.shot > 150 &&
      r.shot <= 200,
    `${r.charge} ${r.shot}`,
  );
  check(
    'a full charge stays while it gets up, walks and braces again, and standing a click is for the claw',
    r.keeps.join() === '1,0,true,false,1,true,1,1',
    r.keeps.join(),
  );
  check('after a shot it stays braced and charges again', r.again.join() === '1,1', r.again.join());
  check(
    'its shot clears what the pilot looks over',
    r.over.join() === 'false,true,false,false',
    r.over.join(),
  );
  check('a cross shows where a shot is blocked', r.bar.join() === 'false,true', r.bar.join());
  check('its sting does 60 damage and heats them up', r.sting[0] === 60 && r.sting[1], r.sting.join());
  check(
    'without its tail it charges at half speed, and keeps its arms',
    r.tail.join() === '0.5,true,true,true',
    r.tail.join(),
  );
  check(
    'theirs stands to charge, and its shot is no more than a core can take',
    r.theirs[0] > 60 && r.theirs[0] < 125 && r.theirs[1] && r.theirs[2],
    r.theirs.join(),
  );
  check('there is never more than one Black Rock', r.many === 1, `${r.many}`);
  await page.evaluate(() => {
    const g = __g,
      { x, z } = g.me.p;
    g.reset();
    g.S.next = 1e9;
    const m = g.send('blackrockR', x, z - 40, 1);
    m.ai.calm = 1e9;
    m.p.set(x - 4, g.ground(x - 4, z - 40, 60), z - 40);
    m.yaw = m.ty = Math.PI - 0.7;
    m.v = 0;
    g.me.yaw = g.me.ty = g.aim.y = g.aim.p = 0;
    g.pose(m, 0);
    g.step(1 / 60);
    g.draw();
  });
  await page.screenshot({ path: new URL('scorpion.png', shots).pathname });
  check('no errors with a Black Rock', !errors.length, errors.join(' '));
};

// with both legs gone a mech is out of the fight. It falls over, and nothing in it blows up
const legless = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {};
    document.getElementById('go').click();
    g.S.next = 1e9;
    const { x, z } = g.me.p,
      m = g.send('cassowary', x, z - 60, 1);
    m.ai.calm = 1e9;
    for (let i = 0; i < 10; i++) g.step(1 / 30);
    g.hurt(m, 'LL', 1e4, g.me);
    out.one = m.alive;
    g.hurt(m, 'RL', 1e4, g.me);
    out.two = [m.alive, g.G1.kills, m.hp.CT > 0, !!m.arms.LA.off];
    out.said = document.getElementById('note').textContent;
    for (let i = 0; i < 60; i++) {
      g.S.next = 1e9;
      g.step(1 / 30);
    }
    out.lies = m.root.rotation.x < -1;
    g.hurt(g.me, 'RL', 1e4);
    out.me = [g.me.alive];
    g.hurt(g.me, 'LL', 1e4);
    out.me.push(g.me.alive);
    for (let i = 0; i < 120 && g.S.mode === 'play'; i++) g.step(1 / 30);
    out.end = g.S.mode;
    return out;
  });
  check('one leg gone is only a limp', r.one && r.me[0]);
  check(
    'with both gone a mech falls over in one piece, and counts as beaten',
    r.two.join() === 'false,1,true,false' && r.lies && /legs/.test(r.said),
    JSON.stringify(r),
  );
  check('and so do you', !r.me[1] && r.end === 'end', JSON.stringify(r));
  check('no errors without legs', !errors.length, errors.join(' '));
};

// the plans: copied unseen, copied in a hurry, and lost
const thieves = async () => {
  const { page, errors } = await open({ url: `${url}#forest` });
  const r = await page.evaluate(() => {
    const g = __g,
      { S } = g,
      out = {},
      $ = i => document.getElementById(i),
      masts = () => g.mechs.filter(m => m.kind === 'mast'),
      guards = () => g.mechs.filter(m => m.ai && !m.still && !m.ally && m !== g.me && m.alive),
      to = (x, z) => {
        g.me.p.set(x, g.terrain(x, z), z);
        Object.assign(g.me, { v: 0, vy: 0, air: false });
      },
      st = (s, f = () => {}) => {
        for (let i = 0; i < s * 30 && S.mode === 'play'; i++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.heat = 0;
          f(i);
          g.step(1 / 30);
        }
      },
      begin = (squad = 0) => {
        g.toHangar();
        g.WANT.mission = 'plans';
        g.SQ.n = squad;
        $('go').click();
        g.step(1 / 30);
      },
      blind = () => {
        for (const m of guards()) Object.assign(m.ai, { see: false, mem: 0, t: 9 });
      },
      flag = () => {
        const [x, z] = g.mission().goal();
        st(14, () => to(x, z));
        st(5);
      };
    // unseen: two masts, and away
    begin();
    out.dark = g.weather.dark;
    out.n = [masts().length, guards().length];
    // guards that see nobody still walk their round
    begin();
    const w = guards().slice(-2),
      from = w.map(m => m.p.clone());
    out.round = 0;
    st(25, () => {
      to(g.MAP.start[0], g.MAP.start[1]);
      w.forEach((m, i) => (out.round = Math.max(out.round, Math.round(m.p.distanceTo(from[i])))));
    });
    for (const m of masts().slice(0, 2))
      st(13, () => {
        blind();
        to(m.p.x + 14, m.p.z + 14);
      });
    out.quiet = [
      S.tale,
      masts()
        .map(m => m.copy >= 1)
        .join(),
    ];
    out.words = $('wv').textContent;
    flag();
    out.won = [S.won, $('et').textContent, $('res').textContent];
    // wherever the masts are, the flag is some way off
    out.off = 1e9;
    for (let k = 0; k < 40; k++) {
      begin();
      const [a, b] = masts();
      to(a.p.x + 14, a.p.z + 14);
      a.copy = b.copy = 1;
      g.step(1 / 30);
      const at = g.mission().goal();
      out.off = Math.min(out.off, at ? Math.round(Math.hypot(at[0] - g.me.p.x, at[1] - g.me.p.z)) : 0);
    }
    // the squad does nothing until somebody has seen you
    begin(2);
    const mate = g.mechs.find(m => m.ally),
      e = guards()[0];
    st(6, () => {
      blind();
      e.p.set(mate.p.x + 60, g.terrain(mate.p.x + 60, mate.p.z), mate.p.z);
    });
    out.held = [e.hp.CT === e.max.CT, masts().every(m => m.hp.CT === m.max.CT)];
    // seen: help comes, and the masts are wiped one by one
    begin();
    const before = guards().length;
    st(6, () => {
      const q = guards()[0];
      Object.assign(q.ai, { see: true, foe: g.me, t: 9 });
    });
    out.help = guards().length - before;
    out.alarm = $('wv').textContent;
    st(130, () => to(g.MAP.start[0], g.MAP.start[1]));
    out.lost = [S.won, $('et').textContent];
    begin();
    const m = masts()[0];
    st(4, () => {
      blind();
      to(m.p.x + 14, m.p.z + 14);
    });
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('plans.png', shots).pathname });
  check(
    'plans can be copied unseen, or lost to the alarm',
    r.dark &&
      r.n[0] === 3 &&
      r.n[1] === 5 &&
      r.round > 60 &&
      r.won[0] &&
      r.won[1] === 'You have the plans' &&
      /2 copies made, and nobody knows/.test(r.won[2]) &&
      r.off > 340 &&
      r.held.join() === 'true,true' &&
      r.help >= 1 &&
      !r.lost[0] &&
      r.lost[1] === 'The plans are gone' &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// one goes ahead, is not shot at for nothing, and shows you who is there. The others stay
const scouts = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      st = s => {
        for (let i = 0; i < s * 30; i++) {
          for (const m of g.mechs) Object.assign(m.hp, m.max);
          g.me.heat = 0;
          g.step(1 / 30);
        }
      };
    g.SQ.n = 3;
    ['wombat', 'possum', 'saltie'].forEach((k, i) => Object.assign(g.SQ.list[i], { k, f: 'std' }));
    g.toHangar();
    document.getElementById('go').click();
    g.S.next = 1e9;
    st(1);
    for (const m of g.mechs) if (m !== g.me && !m.ally) m.alive = false;
    const { y } = g.aim,
      squad = g.mechs.filter(m => m.ally),
      foe = g.send('goanna', g.me.p.x - Math.sin(y) * 640, g.me.p.z - Math.cos(y) * 640);
    foe.ai.home = [foe.p.x, foe.p.z];
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit6' }));
    const { who } = g.S.order;
    out.who = who?.kind;
    out.note = document.getElementById('note').textContent;
    out.others = squad.filter(m => g.order(m).scout).length;
    let shots = 0,
      far = 0,
      near = 1e9,
      mine = 0,
      told = 0;
    const was = { ...who.cd };
    for (let i = 0; i < 45; i++) {
      st(1);
      far = Math.max(far, who.p.distanceTo(g.me.p));
      near = Math.min(near, who.p.distanceTo(foe.p));
      if (foe.scouted) told++;
      if (foe.scouted && foe.track > 0 && !foe.seen) mine++;
      for (const s in who.cd) if (who.cd[s] > 0 && s !== 'fl' && s !== 'ams' && was[s] <= 0) shots++;
      Object.assign(was, who.cd);
    }
    Object.assign(out, {
      far: Math.round(far),
      near: Math.round(near),
      told,
      mine,
      shots,
      stay: squad.filter(m => m !== who).map(m => Math.round(m.p.distanceTo(g.me.p))),
    });
    g.draw();
    // without its scout the squad is back to normal
    g.hurt(who, 'CT', 1e6, foe);
    g.step(0.03);
    out.after = g.S.order.what;
    return out;
  });
  await page.screenshot({ path: new URL('scout.png', shots).pathname });
  check(
    'a scout goes ahead quietly and shows you what is there',
    r.who === 'possum' &&
      /is scouting ahead/.test(r.note) &&
      r.others === 1 &&
      r.far > 200 &&
      r.told > 5 &&
      r.near > 50 &&
      !r.shots &&
      Math.max(...r.stay) < 120 &&
      r.after === 'with' &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// the job each pilot is given before a fight: a scout only looks, a jammer jams and keeps out of it
const duties = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  await page.click('#sqd');
  const picked = await page.evaluate(() => {
    const g = __g,
      $ = i => document.getElementById(i),
      set = (i, of, v) => {
        const e = $('sqr').children[i].querySelector(`[data-of=${of}]`);
        e.value = v;
        e.onchange();
        return e;
      };
    $('sqn').children[4].click();
    set(0, 'k', 'possum');
    set(0, 'f', 'std');
    set(0, 'j', 'jam');
    set(1, 'j', 'scout');
    set(2, 'j', 'push');
    set(3, 'j', 'guard');
    const e = $('sqr').children[0],
      out = {
        words: [...$('sqr').children].map(q => q.querySelector('small').textContent),
        kept: JSON.parse(localStorage.getItem('sumi-mech-squad')).list.map(q => q.j),
        jobs: g.mates.map(q => q.m.job),
      };
    g.draw();
    // no jammer, nobody to jam with
    set(0, 'k', 'wombat');
    out.without = [
      e.querySelector('[data-of=j]').value,
      e.querySelector('[value=jam]').disabled,
      g.mates[0].m.job,
    ];
    set(0, 'k', 'possum');
    out.again = g.mates[0].m.job;
    return out;
  });
  await page.hover('#sqr .mate:first-child [data-of=j]');
  await page.screenshot({ path: new URL('jobs.png', shots).pathname });
  await page.setViewportSize({ width: 390, height: 800 });
  await page.screenshot({ path: new URL('jobs-phone.png', shots).pathname });
  const wide = await page.evaluate(() =>
    [...document.querySelectorAll('.mate select')].some(e => e.getBoundingClientRect().right > innerWidth),
  );
  await page.setViewportSize({ width: 1200, height: 700 });
  const r = await page.evaluate(() => {
    const g = __g,
      $ = i => document.getElementById(i),
      out = {};
    // a fight of `s` seconds beside one with this job
    const run = (
      job,
      s,
      { k = 'possum', home = false, far = 420, key = null, still = false, kinds = ['goanna', 'dingo'] } = {},
    ) => {
      g.SQ.n = 1;
      Object.assign(g.SQ.list[0], { k, f: 'std', j: job });
      g.toHangar();
      $('go').click();
      g.S.next = 1e9;
      g.step(1 / 30);
      for (const m of g.mechs) if (m !== g.me && !m.ally) m.alive = false;
      const { y } = g.aim,
        foes = kinds.map((k, i) =>
          g.send(k, g.me.p.x - Math.sin(y) * far + i * 30, g.me.p.z - Math.cos(y) * far),
        ),
        m = g.mates[0].m,
        o = { shots: 0, near: 1e9, known: 0, jam: 0, hurt: 0, n: 0, notes: [], tags: [] };
      for (const f of foes) {
        f.cm = 'none';
        if (home) f.ai.home = [f.p.x, f.p.z];
      }
      if (key) dispatchEvent(new KeyboardEvent('keydown', { code: key }));
      const was = { ...m.cd };
      let gap = 0;
      for (let i = 0; i < s * 30; i++) {
        for (const q of [g.me, ...foes]) Object.assign(q.hp, q.max);
        // a flamer among them would only make it too hot to jam
        g.me.heat = m.heat = 0;
        // standing where they are, whoever comes
        if (still)
          for (const f of foes) Object.assign(f, { v: 0, p: Object.assign(f.p, (f.at0 ??= { ...f.p })) });
        o.hurt += Object.keys(m.hp).reduce((a, k) => a + m.max[k] - m.hp[k], 0);
        Object.assign(m.hp, m.max);
        g.step(1 / 30);
        const d = Math.min(...foes.map(f => f.p.distanceTo(m.p)));
        for (const k of m.K.slots) {
          if (m.cd[k] > (was[k] ?? 0) + 0.05 && d > 62) o.shots++;
          was[k] = m.cd[k];
        }
        const w = $('note').textContent;
        if (/ m \S+ of you/.test(w) && !o.notes.includes(w)) o.notes.push(w);
        if (i < 300) continue;
        o.n++;
        gap += d;
        o.near = Math.min(o.near, d);
        o.known += foes.filter(f => f.track > 0).length / 2;
        o.jam += m.jamOn ? 1 : 0;
        o.away = Math.max(o.away || 0, m.p.distanceTo(g.me.p));
        if (i % 15 === 0) {
          const t = $('tags').textContent;
          if (!o.tags.includes(t)) o.tags.push(t);
        }
      }
      for (const k of ['known', 'jam']) o[k] = Math.round((o[k] / o.n) * 100);
      o.gap = Math.round(gap / o.n);
      for (const k of ['near', 'away', 'hurt']) o[k] = Math.round(o[k]);
      return o;
    };
    out.scout = run('scout', 60, { home: true, far: 620 });
    // nobody about: it has a look ahead of you
    out.ahead = run('scout', 30, { kinds: [] });
    out.scoutFight = run('scout', 60);
    out.jam = run('jam', 60);
    g.draw();
    out.own = run('own', 60);
    out.held = run('scout', 40, { home: true, far: 620, key: 'Digit4' });
    out.attack = run('jam', 40, { key: 'Digit3' });
    out.push = run('push', 40, { k: 'frilled', far: 330, still: true });
    out.far = run('far', 40, { k: 'frilled', far: 330, still: true });
    out.guard = run('guard', 40, { k: 'frilled', far: 200, still: true });
    return out;
  });
  await page.screenshot({ path: new URL('jobs-jam.png', shots).pathname });
  check(
    'every pilot can be given a job, and nobody jams without a jammer',
    picked.kept.join() === 'jam,scout,push,guard' &&
      picked.jobs.join() === 'jam,scout,push,guard' &&
      /jams them/.test(picked.words[0]) &&
      /tells you who/.test(picked.words[1]) &&
      picked.without.join() === 'own,true,own' &&
      picked.again === 'jam' &&
      !wide,
    JSON.stringify(picked),
  );
  check(
    'a scout goes ahead, never shoots, stays out of reach and says who is there',
    [r.scout, r.scoutFight].every(o => !o.shots && o.gap > 150 && o.known > 80) &&
      r.ahead.away > 200 &&
      /^\w+: \w+, \d+ m (north|south|east|west)/.test(r.scout.notes[0]) &&
      r.scout.tags.includes('Bluey, scouting') &&
      r.held.away < 100,
    JSON.stringify([r.scout, r.scoutFight, r.held, r.ahead]),
  );
  check(
    'a jammer jams them without a break and holds its fire',
    [r.jam, r.attack].every(o => !o.shots && o.jam > 85 && o.gap < 250) &&
      r.jam.tags.includes('Bluey, jamming'),
    JSON.stringify([r.jam, r.attack, r.own]),
  );
  check(
    'others go in hard, hang back or stay with you',
    r.push.gap < r.far.gap - 50 && r.guard.away < 90 && r.guard.shots > 20 && !errors.length,
    errors[0] || JSON.stringify([r.push, r.far, r.guard]),
  );
};

// what pilots are called, what each point costs, who gets the credit for helping, and the squad side by side afterwards
const aftermath = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  await page.evaluate(() => document.getElementById('camp').click());
  await page.click('[data-act=new]');
  await page.click('#iskip');
  const rules = await page.evaluate(() => {
    const { crew, company } = __g,
      S = crew.SKILLS,
      who = (skills, path = []) => crew.trade({ skills, path }),
      pairs = S.flatMap((a, i) => S.slice(i + 1).map(b => who({ [a]: 2, [b]: 1 }))),
      p = {
        ...structuredClone(company.C.d.pilots[0]),
        skills: Object.fromEntries(S.map(s => [s, 0])),
        xp: 0,
        due: 0,
      },
      costs = [],
      ranks = [crew.rank(p)];
    for (let i = 0; i < 40 && !crew.full(p); i++) {
      costs.push(crew.need(p));
      p.xp = crew.need(p) - 1;
      const r = crew.gain(p, { kills: 1 }, 'left');
      p.xp = 0;
      if (r.rank) ranks.push(r.rank);
    }
    const more = crew.gain(p, { kills: 9 }, 'won');
    // the cap counts what they came with and what the academy taught them
    const q = structuredClone(p);
    q.due = 0;
    S.slice(0, 4).forEach(s => (q.skills[s] = 3));
    return {
      names: [
        new Set(pairs).size,
        pairs.length,
        pairs.every(Boolean),
        new Set(S.map(s => who({ [s]: 1 }))).size,
      ],
      few: [who({}), who({ aim: 1, eyes: 1, hide: 1, guns: 1 })],
      // of three just as good, the first two to get there
      first: [
        who({ aim: 3, dodge: 3, eyes: 3 }, ['eyes', 'dodge', 'aim']),
        who({ aim: 3, dodge: 3, eyes: 3 }),
      ],
      costs,
      ranks,
      cap: [crew.points(p), more.all, more.top, p.due, crew.points(q), crew.noClass(q, 'hide')],
    };
  });
  check(
    'each point costs more than the last, up to 12, and what a pilot is good at has a name',
    rules.names.join() === '15,15,true,6' &&
      rules.few.join() === 'No trade yet,Jack of all trades' &&
      rules.first.join() === 'Outrider,Duellist' &&
      rules.costs.length === 12 &&
      rules.costs.every((n, i, l) => !i || n > l[i - 1]) &&
      rules.costs[0] === 50 &&
      rules.ranks.join() === 'Rookie,Regular,Seasoned,Veteran,Elite,Ace,Legend' &&
      rules.cap.join() === '12,0,true,12,12,Nothing left to learn',
    JSON.stringify(rules),
  );
  // five of them, in all sorts of states
  const r = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      { d } = c.C,
      { hurt, me } = g,
      out = {};
    ['possum', 'saltie', 'bilby', 'greatwhite'].forEach((k, i) => {
      const m = {
        id: d.next++,
        k,
        fit: c.freshFit(k),
        hp: Object.fromEntries(Object.keys(d.mechs[0].hp).map(s => [s, 1])),
      };
      d.mechs.push(m);
      Object.assign(d.pilots[i], { mech: m.id, in: true });
    });
    d.pilots[0].job = 'scout';
    // one short of the next point, and that point of a new rank
    d.pilots[0].skills = { ...d.pilots[0].skills, aim: d.pilots[0].skills.aim + 1 };
    d.pilots[0].xp = g.crew.need(d.pilots[0]) - 1;
    // room for all of that
    d.home.lv.lift = 2;
    c.take(c.offers()[0]);
    d.told = true;
    g.openBase();
    document.querySelector('[data-act=launch]').click();
    g.S.next = 1e9;
    g.step(1 / 30);
    for (const m of g.mechs) if (m !== g.me && !m.ally) m.alive = false;
    // nobody runs off on their own
    for (const { m } of g.mates) m.rash = 0;
    const M = g.mates.map(q => q.m),
      [scout, gunner] = M,
      foe = () => {
        const f = g.send('dingo', g.me.p.x + 900, g.me.p.z);
        f.hs[0].w.copy(f.p);
        Object.assign(f, { seen: false, above: false, scouted: false });
        return f;
      },
      look = (f, s, what) => {
        for (let i = 0; i < s * 2; i++) {
          g.S.time += 0.5;
          Object.assign(f, what);
          g.assists.assistStep(0.5);
        }
      },
      got = () => M.map(m => m.assists || 0).join('');
    // found by the scout alone, and somebody else finishes it
    let f = foe();
    look(f, 4, { scouted: [scout] });
    look(f, 6, { scouted: [scout], seen: true });
    hurt(f, 'CT', 1e6, gunner);
    out.found = got();
    // seen by you at the same time: nobody's find. Finished by the scout itself: a kill, not an assist
    f = foe();
    look(f, 9, { scouted: [scout], seen: true });
    hurt(f, 'CT', 1e6, gunner);
    f = foe();
    look(f, 9, { scouted: [scout] });
    hurt(f, 'CT', 1e6, scout);
    out.not = got();
    // jammed for long enough, and found as well: still one
    f = foe();
    f.p.copy(scout.p);
    scout.jamOn = true;
    for (let i = 0; i < 12; i++) look(f, 0.5, { scouted: [scout] });
    hurt(f, 'CT', 1e6, g.me);
    scout.jamOn = false;
    out.jammed = got();
    // only jammed is worth less
    f = foe();
    f.p.copy(scout.p);
    scout.jamOn = true;
    for (let i = 0; i < 12; i++) look(f, 0.5, { seen: true });
    hurt(f, 'CT', 1e6, g.me);
    scout.jamOn = false;
    out.only = [got(), scout.finds];
    out.kills = [M.map(m => m.kills).join(''), g.G1.kills];
    out.did = [gunner.did > 100, g.me.did > 20, M[2].did || 0];
    // a quiet minute, and then a loud one
    scout.quiet = { all: 60, on: 50, seen: 4 };
    out.quiet = [g.assists.unseen(scout)];
    scout.quiet.seen = 30;
    out.quiet.push(g.assists.unseen(scout));
    scout.quiet.seen = 4;
    hurt(g.me, 'LA', 20);
    hurt(M[1], 'LT', 1e4);
    hurt(M[2], 'CT', 1e4);
    hurt(M[3], 'RL', 1e4);
    // the arm goes with the torso
    out.took = Math.round(M[1].took) === Math.round(M[1].max.LT + M[1].max.LA);
    __g.rig(() => 0.9);
    c.debrief('won');
    __g.rig();
    g.openBase();
    const { squad, crew } = d.result;
    out.xp = crew[0].xp;
    out.costs = squad.map(q => q.cost);
    return out;
  });
  const lay = () =>
    page.evaluate(() => {
      const box = e => e.getBoundingClientRect(),
        l = [...document.querySelectorAll('.after')],
        over = (a, b) =>
          a.right > b.left + 1 && b.right > a.left + 1 && a.bottom > b.top + 1 && b.bottom > a.top + 1,
        parts = l.map(e => [...e.querySelectorAll('header, figure, dl > div, .gone, .got')].map(box));
      return {
        n: l.length,
        row: new Set(l.map(e => Math.round(box(e).top))).size === 1,
        shots: new Set(l.map(e => Math.round(box(e.querySelector('.shot')).top))).size === 1,
        inside: l.every(e => box(e).left >= 0 && box(e).right <= innerWidth && box(e).bottom <= innerHeight),
        clash: parts.some(q => q.some((a, i) => q.some((b, j) => j > i && over(a, b)))),
        cut: [...document.querySelectorAll('.after *')].filter(
          e => !e.closest('svg') && e.clientWidth && e.scrollWidth > e.clientWidth + 1,
        ).length,
        small: [...document.querySelectorAll('.after *')].filter(
          e => parseFloat(getComputedStyle(e).fontSize) < 13,
        ).length,
        // how much ink there is in each picture
        ink: [...document.querySelectorAll('.shot canvas')].map(c => {
          const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
          let n = 0;
          for (let i = 0; i < data.length; i += 4) n += data[i] + data[i + 1] + data[i + 2] < 420;
          return Math.round((n / data.length) * 400);
        }),
        sums: document.querySelector('.sums').textContent,
        gone: l.map(e => e.querySelector('.gone').textContent),
        said: l[1]?.textContent ?? '',
      };
    });
  const page1 = await lay();
  await page.screenshot({ path: new URL('campaign-squad.png', shots).pathname });
  check(
    'finding and jamming the enemy earns experience, once for each, when somebody else finishes it',
    r.found === '1000' &&
      r.not === '1000' &&
      r.jammed === '2000' &&
      r.only.join() === '3000,2' &&
      r.kills.join() === '1200,2' &&
      r.did.join() === 'true,true,0' &&
      r.quiet.join() === 'true,false' &&
      r.took &&
      r.xp.found === 10 &&
      r.xp.jammed === 2 &&
      r.xp.unseen === 10 &&
      r.xp.all === 62 &&
      r.xp.up === 1 &&
      r.xp.rank === 'Seasoned',
    JSON.stringify(r),
  );
  check(
    'after a fight the whole squad stands side by side, as it came home, with what it did and what it costs',
    page1.n === 5 &&
      page1.row &&
      page1.shots &&
      page1.inside &&
      !page1.clash &&
      !page1.cut &&
      !page1.small &&
      page1.ink.length === 5 &&
      page1.ink.every(n => n > 3 && n < 70) &&
      page1.sums.includes(`Repairs in all $${r.costs.reduce((a, n) => a + n).toLocaleString('en-AU')}k`) &&
      page1.gone.join('|') ===
        'Nothing missing|Nothing missing|Lost: left torso, left arm|Core destroyed|Lost: right leg' &&
      /\+62 experience.*2 found.*not being caught.*Now a seasoned/.test(page1.said),
    JSON.stringify([page1, r.costs]),
  );
  // the same after a single mission, without money or experience, and on a phone
  await page.click('[data-act=looked]');
  await page.click('[data-act=on]');
  await page.click('#bleave');
  await page.evaluate(() => {
    const g = __g;
    g.SQ.n = 2;
    document.getElementById('go').click();
    g.step(1 / 30);
    g.hurt(g.mates[0].m, 'RA', 1e4);
    g.S.won = true;
    g.S.fin = 0.01;
    g.step(0.05);
  });
  // it comes up by itself, and again from the end screen
  const itself = await page.evaluate(() => document.getElementById('aar').open);
  await page.click('#aarx');
  await page.click('#squadrep');
  const alone = await lay();
  await page.screenshot({ path: new URL('squad-report.png', shots).pathname });
  await page.setViewportSize({ width: 390, height: 780 });
  const wide = await page.evaluate(() => document.getElementById('aar').scrollWidth <= innerWidth);
  await page.screenshot({ path: new URL('squad-report-phone.png', shots).pathname });
  await page.click('#aarx');
  check(
    'a single mission has the report too, and a phone can slide along it',
    itself &&
      alone.n === 3 &&
      alone.row &&
      alone.inside &&
      !alone.clash &&
      alone.gone[1] === 'Lost: right arm' &&
      !/Repairs/.test(alone.sums) &&
      wide &&
      (await page.evaluate(() => !document.getElementById('aar').open)) &&
      !errors.length,
    errors[0] || JSON.stringify([alone, wide]),
  );
};

// a road is quicker, a muddy one hardly slower, and some of them come down it one behind the other
const byRoad = async () => {
  const { page, errors } = await open({ url: `${url}#forest` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = { ways: 0, bad: [], marched: 0, waves: 0 };
    document.getElementById('go').click();
    g.S.next = 1e9;
    const { me } = g,
      top = (x, z, a) => {
        for (const m of g.mechs) if (m !== me) m.alive = false;
        me.heat = 0;
        me.v = 0;
        me.p.set(x, g.terrain(x, z), z);
        me.yaw = me.ty = g.aim.y = a;
        g.keys.KeyW = true;
        let v = 0;
        for (let i = 0; i < 60; i++) {
          me.p.set(x, g.terrain(x, z), z);
          me.air = false;
          me.vy = 0;
          g.step(1 / 30);
          v = Math.max(v, Math.abs(me.v));
        }
        g.keys.KeyW = false;
        return v;
      };
    // the flattest spots on a road, and next to one
    const flat = (x, z) =>
      Math.hypot(g.terrain(x + 8, z) - g.terrain(x - 8, z), g.terrain(x, z + 8) - g.terrain(x, z - 8));
    const best = l => l.sort((a, b) => flat(...a) - flat(...b))[0],
      all = g.roads.flat().filter(([x, z]) => g.sd(x, z) > 90 && g.mud(x, z) < 0.05),
      on = best(all),
      off = best(
        all.map(([x, z]) => [x + 25, z + 25]).filter(([x, z]) => g.toRoad(x, z) > 12 && g.mud(x, z) < 0.05),
      );
    out.speed = [top(...on, 0), top(...off, 0)].map(v => Math.round(v * 10) / 10);
    // every way in ends near you and starts well away
    for (const [x, z] of [g.MAP.start, on, g.MAP.huts])
      for (const p of g.waysIn(x, z, 420, 560)) {
        out.ways++;
        const d = q => Math.hypot(q[0] - x, q[1] - z);
        if (d(p[0]) < 480 || d(p[0]) > 565 || d(p.at(-1)) > g.ROAD.past + 1)
          out.bad.push([d(p[0]), d(p.at(-1))]);
        if (p.some((q, i) => i && Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 20))
          out.bad.push('gap');
      }
    // waves on the road keep to it until they see somebody
    let on2 = 0,
      n = 0;
    for (let w = 0; w < 30; w++) {
      g.reset();
      g.S.mode = 'play';
      g.S.next = 1e9;
      me.p.set(on[0], g.terrain(...on), on[1]);
      g.startWave();
      g.S.next = 1e9;
      out.waves++;
      const l = g.mechs.filter(m => m.ai?.path);
      if (!l.length) continue;
      out.marched++;
      if (out.marched > 3) continue;
      const from = l.map(m => m.p.clone());
      for (let i = 0; i < 30 * 8; i++) {
        g.step(1 / 30);
        Object.assign(me.hp, me.max);
        for (const m of l)
          if (m.ai.path && i % 30 === 0) {
            n++;
            if (g.toRoad(m.p.x, m.p.z) < 12) on2++;
          }
      }
      out.walked = Math.round(Math.max(...l.map((m, i) => m.p.distanceTo(from[i]))));
    }
    out.kept = Math.round((on2 / n) * 100);
    return out;
  });
  check(
    'roads are quick, and some waves come down them',
    r.speed[0] > r.speed[1] * 1.08 &&
      r.ways > 1 &&
      !r.bad.length &&
      r.marched > 4 &&
      r.marched < 28 &&
      r.kept > 85 &&
      r.walked > 30 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// giants are dangerous from afar, mend themselves unless you stop them, and your squad knows how to fight one
const pack = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      start = (kind, squad) => {
        g.WANT.mission = kind;
        g.SQ.n = squad;
        g.toHangar();
        g.HG.kind = 'wombat';
        g.setMech();
        document.getElementById('go').click();
        for (let i = 0; i < 15; i++) g.step(1 / 30);
        const { m } = g.S.boss;
        for (const q of g.mechs)
          if (q !== g.me && q !== m && !g.mates.some(o => o.m === q)) g.hurt(q, 'CT', 1e6);
        return m;
      },
      put = (m, r) => {
        const a = Math.atan2(g.me.p.x - m.p.x, g.me.p.z - m.p.z),
          x = m.p.x + Math.sin(a) * r,
          z = m.p.z + Math.cos(a) * r;
        g.me.p.set(x, Math.max(0, g.terrain(x, z)), z);
      },
      st = (s, f = () => {}) => {
        for (let i = 0; i < s * 30; i++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.heat = 0;
          g.S.boss.sent = 9;
          g.step(1 / 30);
          if (f(i / 30)) return i / 30;
        }
        return null;
      };

    // each thing of the Crab's on its own, with its other guns gone
    let m = start('crab', 0);
    for (const s of ['GUN', 'RACK', 'GL', 'GR']) m.hp[s] = 0;
    put(m, 380);
    let hurt = 0,
      most = 0,
      rings = 0,
      fast = 0;
    st(45, () => {
      hurt += Object.keys(g.me.max).reduce((n, s) => n + g.me.max[s] - g.me.hp[s], 0);
      most = Math.max(most, g.shells.length);
      rings = Math.max(rings, g.shells.filter(s => s.ring.visible).length);
      if (m.dash > 0) fast = Math.max(fast, m.v);
    });
    out.mortars = [most, rings, Math.round(hurt)];
    out.dash = [+fast.toFixed(1), m.K.spd];

    // it mends a part, and a part that is off stays off
    const weld = stop => {
      m = start('crab', 0);
      put(m, 300);
      m.hp.L1 = m.max.L1 * 0.3;
      m.hp.L2 = 0;
      m.cd.weld = 0;
      const began = st(20, () => m.weld);
      if (began == null) return null;
      const was = m.hp.L1,
        x = m.p.x,
        z = m.p.z;
      if (stop) g.hurt(m, 'CT', 300, g.me, true);
      const over = st(12, () => !m.weld);
      return [
        +((m.hp.L1 - was) / m.max.L1).toFixed(2),
        +over?.toFixed(1),
        m.hp.L2,
        Math.round(Math.hypot(m.p.x - x, m.p.z - z)),
      ];
    };
    out.weld = weld(false);
    out.stopped = weld(true);

    // four of them against it: out of its reach, apart, and all at one part
    m = start('crab', 4);
    put(m, 170);
    const team = g.mates.map(q => q.m),
      reach = g.reachOf(m);
    let n = 0,
      inside = 0,
      close = 0;
    st(50, t => {
      for (const s in m.hp) m.hp[s] = Math.max(m.hp[s], m.max[s] * 0.5);
      for (const q of team) Object.assign(q.hp, q.max);
      if (t < 15) return;
      const l = team.filter(q => !q.K.built);
      n += l.length;
      inside += l.filter(q => Math.hypot(q.p.x - m.p.x, q.p.z - m.p.z) < reach - 14).length;
      for (const q of l) if (l.some(o => o !== q && o.p.distanceTo(q.p) < 25)) close++;
    });
    out.reach = Math.round(reach);
    out.inside = +(inside / n).toFixed(2);
    out.close = +(close / n).toFixed(2);
    m.hp.RACK = m.max.RACK * 0.1;
    out.part = g.packPart(m);

    // one that is badly hurt goes further off than the rest
    const [sore] = team.filter(q => !q.K.built),
      gone = [];
    st(25, t => {
      for (const s in m.hp) m.hp[s] = Math.max(m.hp[s], m.max[s] * 0.5);
      for (const q of team) for (const s in q.hp) q.hp[s] = q.max[s] * (q === sore ? 0.35 : 1);
      if (t > 12)
        gone.push(
          Math.hypot(sore.p.x - m.p.x, sore.p.z - m.p.z) -
            Math.min(...team.filter(q => q !== sore).map(q => Math.hypot(q.p.x - m.p.x, q.p.z - m.p.z))),
        );
    });
    out.sore = Math.round(gone.reduce((a, b) => a + b, 0) / gone.length);

    // those with a claw stay out of it as well while its side guns are on, and go in once they are off
    const kept = g.SQ.list.map(q => ({ ...q })),
      steady = () => {
        for (const s in m.hp) if (m.hp[s] > 0) m.hp[s] = m.max[s];
        for (const q of g.mates) Object.assign(q.m.hp, q.m.max);
      },
      off = q => Math.hypot(q.p.x - m.p.x, q.p.z - m.p.z);
    for (const q of g.SQ.list) Object.assign(q, { k: 'echidna2', f: 'std' });
    m = start('crab', 4);
    put(m, 170);
    const claws = g.mates.map(q => q.m);
    let all = 0,
      under = 0,
      least = 1e9;
    st(40, t => {
      steady();
      if (t < 15) return;
      all += claws.length;
      under += claws.filter(q => off(q) < reach - 14).length;
    });
    out.claws = +(under / all).toFixed(2);
    m.hp.GL = m.hp.GR = 0;
    // it has just stamped, which is when they dare
    st(40, () => {
      steady();
      m.cd.stomp = 5;
      least = Math.min(least, ...claws.map(off));
    });
    out.goIn = Math.round(least);
    kept.forEach((q, i) => Object.assign(g.SQ.list[i], q));
    return out;
  });
  check(
    'somebody who stands far from the Coconut Crab is shelled, and the shells are marked',
    r.mortars[0] >= 2 && r.mortars[1] >= 1 && r.mortars[2] > 40,
    JSON.stringify(r.mortars),
  );
  check('it charges at whoever stays away', r.dash[0] > r.dash[1] * 1.2, JSON.stringify(r.dash));
  check(
    'it stops to weld a part, and a part that is off stays off',
    r.weld?.[0] > 0.3 && r.weld[2] === 0 && r.weld[3] < 12,
    JSON.stringify(r.weld),
  );
  check(
    'a hit on its vent puts a stop to that',
    r.stopped?.[0] < 0.1 && r.stopped[1] < 1,
    JSON.stringify(r.stopped),
  );
  check(
    'the squad keeps out of the reach of a giant, spreads out, and shoots at one part',
    r.inside < 0.1 && r.close < 0.25 && r.part === 'RACK',
    JSON.stringify(r),
  );
  check(
    'a squadmate with a claw keeps away from the Crab until its side guns are off, and then goes in',
    r.claws < 0.1 && r.goIn < 35,
    `${r.claws} of the time too near, then ${r.goIn} m from it`,
  );
  check('one that is badly hurt drops back', r.sore > 20, `${r.sore} m further off`);
  check('no page errors in the fight with a squad against a giant', errors.length === 0, errors.join());
  await page.close();
};

// a giant: it attacks, comes apart piece by piece, dies, and leaves nothing behind
const giant = (kind, place) => async () => {
  const { page, errors } = await open({ url: `${url}#${place}` });
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  const start = () => {
    const g = __g;
    window.st = (s, keep = true) => {
      for (let i = 0; i < s * 30; i++) {
        if (keep) Object.assign(g.me.hp, g.me.max);
        g.step(1 / 30);
      }
    };
    window.near = r => {
      const { p } = g.S.boss.m,
        a = Math.atan2(p.x - g.me.p.x, p.z - g.me.p.z),
        at = w => [p.x - Math.sin(w) * r, p.z - Math.cos(w) * r],
        // from where you are, or the nearest side that isn't inside a cliff
        w = [0, 0.4, -0.4, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1]
          .map(q => a + q)
          .find(w => Math.abs(g.terrain(...at(w)) - g.terrain(p.x, p.z)) < 40);
      [g.me.p.x, g.me.p.z] = at(w ?? a);
      g.me.p.y = Math.max(0, g.terrain(g.me.p.x, g.me.p.z));
    };
    window.look = () => {
      const h = g.S.boss.m.hs[0].w,
        e = g.cam.position;
      g.aim.y = Math.atan2(-(h.x - e.x), -(h.z - e.z));
      g.aim.p = Math.atan2(h.y - e.y, Math.hypot(h.x - e.x, h.z - e.z));
    };
    window.go = () => {
      g.toHangar();
      document.getElementById('go').click();
      st(0.5);
    };
    // the size of the scene, to see that nothing is left in it
    window.size = () => g.me.root.parent.children.length;
  };
  await page.evaluate(start);
  const r = await page.evaluate(kind => {
    const g = __g,
      $ = i => document.getElementById(i),
      out = {};
    g.WANT.mission = kind;
    go();
    const { m } = g.S.boss,
      hull = () => m.hp.CT;
    out.name = m.K.name;
    out.with = g.mechs.length - 2;
    for (const q of g.mechs) if (q !== g.me && q !== m) g.hurt(q, 'CT', 1e6);
    // plates stop most of a shot, but not on the weak spot
    const hit = head => {
      const was = hull();
      g.hurt(m, 'CT', 10, g.me, head);
      return +(was - hull()).toFixed(1);
    };
    out.plate = [hit(false), hit(true)];
    // it goes for you
    near(130);
    let worst = 0;
    // longer when it has to find its way round something first
    for (let i = 0; i < 90 * 30 && (i < 40 * 30 || worst < 60); i++) {
      g.step(1 / 30);
      worst += Object.keys(g.me.hp).reduce((n, s) => n + g.me.max[s] - g.me.hp[s], 0);
      Object.assign(g.me.hp, g.me.max);
      g.me.heat = 0;
    }
    out.hurt = Math.round(worst);
    near(120);
    for (let i = 0; i < 60; i++) {
      look();
      st(1 / 30);
    }
    g.draw();
    return out;
  }, kind);
  await page.screenshot({ path: new URL(`giant-${kind}.png`, shots).pathname });
  Object.assign(
    r,
    await page.evaluate(kind => {
      const g = __g,
        out = {},
        { m } = g.S.boss,
        order = {
          crab: ['GUN', 'RACK', 'GL', 'L1', 'L2', 'L3'],
          fox: ['GUN', 'PL', 'EL', 'ER'],
          diprotodon: ['WHEEL', 'GUN', 'L1', 'L2'],
          mole: ['WHEEL', 'RACK', 'L1', 'L2'],
          croc: ['WHEEL', 'TAIL', 'SLING', 'L1', 'L2'],
        }[kind];
      out.bare = [];
      out.speed = [];
      for (const s of order) {
        g.hurt(m, s, 1e6, g.me);
        out.bare.push(+g.bare(m).toFixed(2));
        st(4);
        out.speed.push(+Math.abs(m.v).toFixed(1));
        // without its nose gun the gunship flies right over you and drops bombs
        if (kind === 'fox' && s === 'GUN')
          for (let i = 0; i < 1800 && !out.bombed; i++) {
            st(1 / 30);
            out.bombed = m.cd.bomb > 0;
          }
      }
      st(6);
      out.down = !!m.down;
      out.high = Math.round(m.p.y - Math.max(0, g.terrain(m.p.x, m.p.z)));
      out.gone = document.querySelectorAll('#bossp .gone').length;
      near(120);
      for (let i = 0; i < 60; i++) {
        look();
        st(1 / 30);
      }
      g.draw();
      return out;
    }, kind),
  );
  await page.screenshot({ path: new URL(`giant-${kind}-down.png`, shots).pathname });
  Object.assign(
    r,
    await page.evaluate(() => {
      const g = __g,
        out = {},
        { m } = g.S.boss;
      g.hurt(m, 'CT', 1e6, g.me, true);
      st(3.1);
      look();
      g.step(0.03);
      g.draw();
      return out;
    }),
  );
  await page.screenshot({ path: new URL(`giant-${kind}-end.png`, shots).pathname });
  Object.assign(
    r,
    await page.evaluate(() => {
      const g = __g,
        out = {};
      st(8);
      out.end = [g.S.mode, document.getElementById('et').textContent, g.S.won];
      // again, and then the waves: no giant, no scraps
      go();
      out.again = [g.lost(g.S.boss.m), g.mechs.filter(m => m.boss).length];
      const n = size();
      go();
      out.grows = size() - n;
      g.WANT.mission = 'waves';
      go();
      out.waves = [!!g.S.boss, g.mechs.some(m => m.boss), document.getElementById('boss').hidden];
      return out;
    }),
  );
  check(
    `${kind}: comes apart, and dies`,
    r.with > 0 &&
      r.plate[0] < 4 &&
      Math.abs(r.plate[1] - 10) < 0.2 &&
      r.hurt > 20 &&
      r.bare.at(-1) === 1 &&
      r.bare.every((b, i, a) => !i || b >= a[i - 1]) &&
      (kind !== 'fox' || r.bombed) &&
      r.down &&
      r.high < 20 &&
      r.gone >= { crab: 3, fox: 4, diprotodon: 2, mole: 2, croc: 3 }[kind] &&
      r.end.join() === `end,${r.name} down,true` &&
      r.again.join() === '0,1' &&
      Math.abs(r.grows) < 12 &&
      r.waves.join() === 'false,false,true' &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  // the whole hunt, by the autopilot. It has perfect aim but no idea of parts, so its armour is kept up
  const hunt = await page.evaluate(kind => {
    const g = __g;
    g.WANT.mission = kind;
    go();
    let i = 0;
    for (; i < 24000 && g.S.mode === 'play'; i++) {
      pilot(g, i);
      Object.assign(g.me.hp, g.me.max);
      g.step(0.033);
    }
    const res = [g.S.won, Math.round(i * 0.033)];
    g.toHangar();
    g.WANT.mission = 'waves';
    return res;
  }, kind);
  check(`${kind}: can be hunted down`, hunt[0] && !errors.length, errors[0] || `${hunt[1]} s`);
};

// the Blind Mole: its moves, and what turns on it
const tunneller = async () => {
  const { page, errors } = await open({ url: `${url}#opal` });
  const r = await page.evaluate(async () => {
    const { poseGiant } = await import('/src/giants.js');
    const g = __g,
      out = {};
    Object.assign(g.WANT, { mission: 'mole', weather: 'clear', time: 'day' });
    g.setMech();
    document.getElementById('go').click();
    for (let i = 0; i < 20; i++) g.step(1 / 30);
    const { m } = g.S.boss,
      b = m.bones,
      seen = [],
      y = n => b[n].n.getWorldPosition(m.p.clone()).y - m.p.y,
      // `f` sets what the fight would, a thirtieth of a second at a time
      run = (secs, f = () => {}) => {
        for (let i = 0; i < secs * 30; i++) {
          f(i / 30);
          poseGiant(m, 1 / 30);
          if (seen.at(-1) !== m.now) seen.push(m.now);
        }
      },
      nose = () => y('drill') - y('vent');
    m.dig = null;
    m.dive = m.v = m.turning = 0;
    run(1);
    out.rest = nose();
    const [wheel, fan, drill] = [m.rolled, m.blown, m.drilled];
    run(2, () => (m.v = 8));
    out.turns = [m.rolled < wheel, m.blown > fan, m.drilled < drill];
    m.v = 0;
    run(1.3, t => Object.assign(m, { dig: 'in', t0: t }));
    out.in = nose();
    run(0.2, t => Object.assign(m, { dig: 'out', t0: t }));
    out.out = nose();
    m.dig = null;
    run(2);
    out.level = nose();
    // the missiles turn to where it looks, whatever its body does
    m.ty = m.yaw + 1;
    run(0.2);
    out.looks = b.turret.inner.rotation.y;
    m.down = true;
    const high = y('turret');
    run(2);
    out.sinks = high - y('turret');
    out.seen = seen.join();
    return out;
  });
  check(
    'the Blind Mole crawls, digs in nose first, breaks out nose up, and sinks when it is beaten',
    r.seen === 'Idle,Crawl,DigIn,BreakOut,Idle,Collapse' &&
      r.turns.every(Boolean) &&
      r.in < r.rest - 10 &&
      r.out > r.rest + 10 &&
      Math.abs(r.level - r.rest) < 0.5 &&
      Math.abs(r.looks - 1) < 0.01 &&
      r.sinks > 1 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  await page.close();
};

// the Landlord: its moves, its throat, three bombs from three barrels, and the river
const landlord = async () => {
  const { page, errors } = await open({ url: `${url}#jungle` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {};
    Object.assign(g.WANT, { mission: 'croc', weather: 'clear', time: 'day' });
    g.setMech();
    document.getElementById('go').click();
    for (let i = 0; i < 20; i++) g.step(1 / 30);
    const { m } = g.S.boss,
      seen = new Set(),
      // `f`: what to watch for
      run = (n, f = () => false) => {
        for (let i = 0; i < n; i++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.heat = 0;
          g.step(1 / 30);
          seen.add(m.now);
          if (f()) return true;
        }
        return false;
      },
      ahead = d => {
        g.me.p.x = m.p.x - Math.sin(m.yaw) * d;
        g.me.p.z = m.p.z - Math.cos(m.yaw) * d;
        g.me.p.y = g.terrain(g.me.p.x, g.me.p.z);
      };
    for (const q of g.mechs) if (q !== g.me && q !== m) g.hurt(q, 'CT', 1e6);
    // its mouth is shut while it walks, and open before it rushes
    m.cd.lunge = 99;
    ahead(200);
    run(20);
    out.shut = m.throat.r;
    m.cd.lunge = 0;
    m.cd.stomp = 99;
    ahead(70);
    out.open = run(300, () => m.lunge > 0.8) && m.throat.r;
    run(90, () => m.lunge == null);
    out.rushed = [...seen];
    // whoever it reaches it bites, shakes or rolls over
    seen.clear();
    m.cd.lunge = 99;
    m.cd.stomp = 99;
    for (let i = 0; i < 30 && !['Bite', 'Thrash', 'DeathRoll'].every(n => seen.has(n)); i++) {
      m.cd.bite = 0;
      ahead(24);
      run(75);
    }
    out.holds = ['Bite', 'Thrash', 'DeathRoll'].filter(n => seen.has(n));
    // one bomb after the other
    ahead(150);
    m.cd.sling = 0;
    out.fires = run(200, () => m.volley);
    out.bombs = [];
    while (m.volley) {
      out.bombs.push(m.volley.n);
      run(1);
    }
    out.bombs = [...new Set(out.bombs)].join('');
    // in the deepest water there is it swims, with its back out
    let deep = [0, 0, 0];
    for (let x = -500; x <= 500; x += 10)
      for (let z = -500; z <= 500; z += 10) if (g.terrain(x, z) < deep[2]) deep = [x, z, g.terrain(x, z)];
    [m.p.x, m.p.z] = deep;
    m.p.y = deep[2];
    m.does = null;
    m.pose(m, 1 / 30);
    out.swims = [m.now, m.bones.mortar.n.getWorldPosition(m.p.clone()).y > 2];
    // without its lower jaw it can't hide its throat
    g.hurt(m, 'WHEEL', 1e6, g.me);
    run(40);
    out.bared = m.throat.r;
    for (const s of ['L1', 'L2']) g.hurt(m, s, 1e6, g.me);
    run(60);
    out.down = m.now;
    return out;
  });
  check(
    'the Landlord rushes with its throat open, holds you three ways, fires three bombs, swims and goes down',
    r.shut < 1 &&
      r.open > 2 &&
      r.rushed.includes('Charge') &&
      r.holds.length === 3 &&
      r.bombs === '0123' &&
      /Swim|Float/.test(r.swims[0]) &&
      r.swims[1] &&
      r.bared > 2 &&
      r.down === 'Collapsed' &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};
// the Diprotodon: a cannon from far off, claws up close on two legs, a drop on whoever is under it, and two holes in the
// ground
const digger = async () => {
  const { page, errors } = await open({ url: `${url}#pit` });
  const r = await page.evaluate(() => {
    const g = __g,
      { S, me } = g,
      out = {},
      go = () => {
        g.toHangar();
        g.WANT.mission = 'diprotodon';
        document.getElementById('go').click();
        g.step(1 / 30);
        for (const q of g.mechs) if (q !== me && !q.boss) g.hurt(q, 'CT', 1e6);
        return S.boss.m;
      };
    let m = go(),
      hurt = 0,
      // metres you are off the ground
      leap = 0;
    // you, this far in front of it, for so many seconds or until something happens. `each` looks at every moment
    const by = (r, s, each = () => {}) => {
      hurt = 0;
      let i = 0;
      for (; i < s * 30; i++) {
        if (r) {
          me.p.x = m.p.x - Math.sin(m.yaw) * r;
          me.p.z = m.p.z - Math.cos(m.yaw) * r;
          me.p.y = Math.max(0, g.terrain(me.p.x, me.p.z)) + leap;
          if (leap) me.air = true;
        }
        Object.assign(me.hp, me.max);
        g.step(1 / 30);
        hurt += Object.keys(me.hp).reduce((n, s) => n + me.max[s] - Math.max(0, me.hp[s]), 0);
        if (each()) break;
      }
      return i / 30;
    };
    // it keeps up its speed on four legs, with a foot of each pair always on the ground
    let most = 0,
      loose = 0;
    by(300, 14, () => {
      most = Math.max(most, m.v);
      if (!m.legs.some(l => l.down)) loose++;
    });
    out.shells = Math.round(hurt);
    out.pace = [+most.toFixed(1), loose];
    // up on two legs: taller, its belly open, and three slashes
    const low = Math.max(...m.hs.map(h => h.w.y)) - m.p.y,
      shut = m.belly.r;
    let tall = 0,
      cuts = 0;
    m.cd.maul = 0;
    out.up = by(27, 5, () => m.feat === 'cut');
    out.maul = by(27, 5, () => {
      tall = Math.max(tall, Math.max(...m.hs.map(h => h.w.y)) - m.p.y);
      cuts = Math.max(cuts, m.cuts);
      return m.feat === 'fall';
    });
    out.belly = [shut, m.belly.r];
    out.tall = [Math.round(low), Math.round(tall)];
    out.slash = Math.round(hurt);
    out.cuts = cuts;
    by(200, 1.5);
    // underneath, it doesn't slash but drops, and a jump gets you out of the worst
    const drop = up => {
      m.cd.maul = 0;
      m.hp.WHEEL = 0;
      by(12, 4, () => m.feat === 'fall' && m.up < 0.1);
      leap = up;
      by(12, 0.2);
      const n = Math.round(hurt);
      leap = 0;
      by(200, 1);
      return n;
    };
    out.drop = [drop(0), drop(9)];
    // hurt enough it digs itself in, twice and no more
    out.dug = [];
    for (const k of [0.45, 0.2, 0.05]) {
      m = go();
      if (k < 0.45) m.dug = 1 + (k < 0.2);
      m.hp.CT = m.max.CT * k;
      const at = by(150, 6, () => m.dig);
      if (!m.dig) {
        out.dug.push('stays');
        continue;
      }
      const hull = m.hp.CT,
        // under in this many seconds, up again in so many, how far from you, and with what armour
        down = by(0, 4, () => m.dive >= 1),
        away = by(0, 20, () => m.dig === 'out'),
        d = Math.hypot(m.p.x - me.p.x, m.p.z - me.p.z);
      by(0, 2);
      out.dug.push([at, down, away, d, m.hp.CT === hull, !m.dig && m.hip.visible].map(q => +(+q).toFixed(1)));
    }
    // without one claw it stays up here, and without a hind leg it stays on four
    m = go();
    g.hurt(m, 'L1', 1e5);
    m.hp.CT = m.max.CT * 0.4;
    by(150, 3, () => m.dig);
    out.stump = !!m.dig;
    m.cd.maul = 0;
    by(27, 2, () => m.feat);
    out.oneClaw = !!m.feat;
    m = go();
    g.hurt(m, 'R2', 1e5);
    by(27, 3, () => m.feat);
    out.lame = !!m.feat;
    return out;
  });
  check(
    'the Diprotodon walks on four legs, slashes on two, and drops on whoever is under it',
    r.shells > 40 &&
      r.pace[0] > 11 &&
      // it breaks into a run when you are this far off
      r.pace[0] < 27 &&
      r.pace[1] === 0 &&
      r.up > 0.8 &&
      r.up < 1.6 &&
      r.cuts === 3 &&
      r.slash > 100 &&
      r.belly[0] < 1 &&
      r.belly[1] > 3 &&
      r.tall[1] > r.tall[0] + 4 &&
      r.drop[0] > 25 &&
      r.drop[1] < r.drop[0] / 2 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  check(
    'it digs itself in twice, comes up close by, and needs its legs for all of it',
    r.dug
      .slice(0, 2)
      .every(
        ([, down, away, d, same, up]) =>
          down >= 1 && down <= 2 && away >= 7.9 && away <= 15.5 && d > 30 && d < 95 && same && up,
      ) &&
      r.dug[2] === 'stays' &&
      !r.stump &&
      r.oneClaw &&
      !r.lame,
    JSON.stringify(r),
  );
};

// the two missions in the harbour, each won, lost, and gone without a trace afterwards
const harbour = kind => async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  const r = await page.evaluate(kind => {
    const g = __g,
      { S } = g,
      out = {},
      text = i => document.getElementById(i).textContent,
      keep = () => {
        Object.assign(g.me.hp, g.me.max);
        g.me.heat = 0;
      },
      st = s => {
        for (let i = 0; i < s * 30 && S.mode === 'play'; i++) {
          keep();
          g.step(1 / 30);
        }
      },
      foes = () => g.mechs.filter(m => m !== g.me && !m.ally && !m.ship && m.alive),
      begin = () => {
        g.toHangar();
        g.WANT.mission = kind;
        document.getElementById('go').click();
        g.step(1 / 30);
      };
    begin();
    out.start = [Math.round(g.me.p.x), g.terrain(g.me.p.x, g.me.p.z) > 0];
    if (kind === 'bridge') {
      const deck = g.spans[0].secs.filter(k => k.full),
        up = () => deck.filter(k => !k.dead).length;
      // left alone they bring it down. You stand out of the way, on the north shore
      let first = 0;
      for (let t = 0; t < 900 && S.mode === 'play'; t++) {
        g.me.p.set(330, g.terrain(330, 130), 130);
        st(1);
        if (!first && up() < 10) {
          first = t;
          const k = deck.find(q => q.dead);
          g.me.p.set(-480, g.terrain(-480, -216), -216);
          g.aim.y = Math.atan2(-(k.home[0].x - g.me.p.x), -(k.home[0].z - g.me.p.z));
          g.aim.p = 0.12;
          for (let i = 0; i < 12; i++) g.step(1 / 30);
          g.draw();
          out.words = text('wv');
          return Object.assign(out, { first });
        }
      }
    } else {
      const F = g.mechs.filter(m => m.ship);
      out.fleet = F.length;
      // far away, they wait
      g.me.p.set(330, g.terrain(330, 130), 130 + 500);
      st(6);
      const was = F[0].s;
      st(4);
      out.waits = F[0].s - was < 1;
      g.me.p.set(-82, g.terrain(-82, 76), 76);
      st(6);
      out.sails = F[0].s - was > 20;
      // friends' shots pass through, and a hull that has had enough goes down
      g.hurt(F[3], 'LL', 1e6);
      st(1);
      const p = F[0].p;
      g.aim.y = Math.atan2(-(p.x - g.me.p.x), -(p.z - g.me.p.z));
      g.aim.p = 0.02;
      g.step(1 / 30);
      g.draw();
      out.words = text('wv');
    }
    return out;
  }, kind);
  await page.screenshot({ path: new URL(`${kind}.png`, shots).pathname });
  Object.assign(
    r,
    await page.evaluate(kind => {
      const g = __g,
        { S } = g,
        out = {},
        text = i => document.getElementById(i).textContent,
        foes = () => g.mechs.filter(m => m !== g.me && !m.ally && !m.ship && m.alive),
        run = (f, secs = 900) => {
          for (let i = 0; i < 30 * secs && S.mode === 'play'; i++) {
            Object.assign(g.me.hp, g.me.max);
            g.me.heat = 0;
            f(i);
            g.step(1 / 30);
          }
          return [S.won, text('et'), text('res')];
        },
        begin = () => {
          g.toHangar();
          g.WANT.mission = kind;
          document.getElementById('go').click();
          g.step(1 / 30);
        },
        clear = i => i % 30 === 0 && foes().forEach(m => g.hurt(m, 'CT', 1e6, g.me));
      if (kind === 'bridge') {
        // a falling span can break a raider's only gun, and then it would never finish. Missiles take their time too
        out.lost = run(() => {
          g.me.p.set(330, g.terrain(330, 130), 130);
          foes().forEach(m => Object.assign(m.hp, m.max));
        }, 1800);
        begin();
        out.whole = g.spans[0].secs.every(k => !k.dead);
        out.won = run(clear);
      } else {
        out.lost = run(() => g.mechs.filter(m => m.ship).forEach(m => g.hurt(m, 'CT', 9)));
        begin();
        const near = i => {
          const q = g.mechs.find(m => m.ship);
          if (q) g.me.p.set(q.p.x + 40, 0, q.p.z + 40);
          clear(i);
        };
        out.won = run(near);
      }
      g.toHangar();
      g.WANT.mission = 'waves';
      document.getElementById('go').click();
      g.step(1 / 30);
      out.after = [g.mechs.some(m => m.ship), g.ferries.some(f => f.held || !f.g.visible)];
      return out;
    }, kind),
  );
  check(
    `${kind}: can be won and lost, and leaves nothing behind`,
    r.start[1] &&
      r.lost[0] === false &&
      r.lost[1] === (kind === 'bridge' ? 'The bridge is down' : 'The ferries are lost') &&
      r.won[0] &&
      r.won[1] === (kind === 'bridge' ? 'The bridge holds' : 'The ferries are clear') &&
      (kind === 'bridge' ? r.whole && r.first > 5 : r.fleet === 4 && r.waits && r.sails) &&
      r.after.join() === 'false,false' &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// the missions only wild places have, and the houses standing again afterwards
// trucks, lamps and the way out: won, and lost where they can be
const newMissions = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      { S } = g,
      out = {},
      $ = i => document.getElementById(i),
      still = () => g.mechs.filter(m => m.still && m.alive),
      begin = kind => {
        g.toHangar();
        g.WANT.mission = kind;
        $('go').click();
        g.step(1 / 30);
      },
      run = (f, secs = 400) => {
        let i = 0;
        for (; i < 30 * secs && S.mode === 'play'; i++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.heat = 0;
          f(i);
          g.step(1 / 30);
        }
        return $('et').textContent;
      };
    // left alone, they drive away
    begin('trucks');
    const [t] = still(),
      from = t.p.clone();
    for (let i = 0; i < 300; i++) g.step(1 / 30);
    out.drove = Math.round(t.p.distanceTo(from));
    out.road = Math.max(...still().map(m => Math.abs(m.p.y - g.terrain(m.p.x, m.p.z)))) < 3;
    g.me.p.set(...(([x, z]) => [x, g.terrain(x, z), z])(g.MAP.fort));
    out.lost = run(() => {});
    begin('trucks');
    // three are enough, and hurting one brings help
    const before = g.mechs.length;
    g.hurt(still()[0], 'CT', 1, g.me);
    for (let i = 0; i < 30 * 13; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.step(1 / 30);
    }
    out.help = g.mechs.length > before;
    still()
      .slice(0, 3)
      .forEach(m => g.hurt(m, 'CT', 1e6, g.me));
    out.trucks = run(() => {});
    out.tale = $('res').textContent;
    // in the dark they see less than beside a lamp, and nobody comes if nobody is seen
    begin('lamps');
    out.night = g.weather.dark;
    const guard = g.mechs.find(m => m.ai?.eyes && !m.still),
      there = { p: guard.p.clone() },
      seen = guard.ai.eyes(there),
      n = g.mechs.length;
    still().forEach(m => g.hurt(m, 'CT', 1e6, g.me));
    g.step(1 / 30);
    out.eyes = [seen, guard.ai.eyes(there)];
    out.quiet = g.mechs.length === n;
    g.me.p.set(g.MAP.start[0], 0, g.MAP.start[1]);
    out.lamps = run(() => {}, 20);
    // seen, with every lamp lit: the rest come
    begin('lamps');
    const l = still()[0],
      m = g.mechs.find(q => q.ai?.eyes && !q.still),
      few = g.mechs.length;
    for (let i = 0; i < 30 * 25 && g.mechs.length === few; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.me.p.set(l.p.x + 30, g.terrain(l.p.x + 30, l.p.z), l.p.z);
      m.ai.see = true;
      m.ai.foe = g.me;
      g.step(1 / 30);
    }
    out.alarm = g.mechs.length - few;
    // the way out: they keep coming, and the ramp takes its time
    begin('retreat');
    for (let i = 0; i < 30 * 50; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.step(1 / 30);
    }
    out.chased = g.mechs.length - 1;
    const [x, z] = g.mission().goal(),
      t0 = S.time;
    g.me.p.set(x, g.terrain(x, z), z);
    out.out = run(() => g.me.p.set(x, g.terrain(x, z), z), 60);
    out.held = S.time - t0;
    return out;
  });
  check(
    'trucks can be stopped, lamps put out, and a retreat made',
    r.drove > 50 &&
      r.road &&
      r.lost === 'The trucks got away' &&
      r.help &&
      r.trucks === 'The trucks are stopped' &&
      /\d of 5 trucks stopped/.test(r.tale) &&
      r.night &&
      r.eyes[0] > r.eyes[1] * 2 &&
      r.quiet &&
      r.lamps === 'Lights out' &&
      r.alarm >= 3 &&
      r.chased >= 4 &&
      r.out === 'You got away' &&
      r.held >= 20 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// two mechs side by side, wherever they come from
const compared = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  await page.click('#pback');
  await page.click('#row2 .compare');
  const read = () =>
    page.evaluate(() => ({
      open: document.getElementById('cmp').open,
      names: ['cmpa', 'cmpb2'].map(i => document.getElementById(i).selectedOptions[0].textContent),
      rows: Object.fromEntries(
        [...document.querySelectorAll('#cmpt tr')]
          .map(r => [...r.cells])
          .filter(c => c.length === 3)
          .map(c => [c[0].textContent, c.slice(1).map(q => q.className + ':' + q.textContent)]),
      ),
      says: document.getElementById('cmps').textContent,
      note: document.getElementById('cmpn').textContent,
      options: document.querySelectorAll('#cmpa option').length,
    }));
  const first = await read();
  await page.screenshot({ path: new URL('compare.png', shots).pathname });
  // two that weigh the same
  await page.selectOption('#cmpa', 'now:bilby');
  await page.selectOption('#cmpb2', 'foe:magpie:0');
  const foe = await read();
  // what it says is what the mech bay says, and what a fight uses
  const truth = await page.evaluate(() => {
    const g = __g,
      bad = [];
    for (const k of g.MINE) {
      const f = g.figures('now:' + k);
      g.HG.kind = k;
      g.setMech();
      g.paintHangar();
      const m = g.me,
        s = document.getElementById('stats').textContent,
        sum = Object.values(m.max).reduce((a, b) => a + b, 0) - (m.max.HD ?? 0),
        all = Object.values(m.max).reduce((a, b) => a + b, 0);
      if (Math.abs(m.K.spd * m.bonus * m.act.spd * 3.6 - f.speed) > 0.1) bad.push(`${k} speed`);
      if (Math.min(Math.abs(sum - f.armour), Math.abs(all - f.armour)) > 1)
        bad.push(`${k} armour ${all} ${f.armour}`);
      if (!s.includes(`${Math.round(f.speed)} km/h`) || !s.includes(`Armour${Math.round(f.armour)}`))
        bad.push(`${k} bay`);
    }
    return bad;
  });
  // its lists lie over the window they are in, and Escape closes only the list
  await page.click('#cmpa');
  await page.screenshot({ path: new URL('compare-pick.png', shots).pathname });
  const over = await page.evaluate(() => {
    const r = document.querySelector('#pick .at').getBoundingClientRect();
    return !!document.elementFromPoint(r.x + 20, r.y + r.height / 2)?.closest('#pick');
  });
  await page.keyboard.press('Escape');
  check(
    'a list in the comparison opens over it',
    over &&
      (await page.evaluate(
        () => document.getElementById('pick').hidden && document.getElementById('cmp').open,
      )),
  );
  await page.keyboard.press('Escape');
  const shut = !(await read()).open;
  await page.click('#fight .sign');
  // the game's own typeface isn't loaded here, so a wide one stands in for it: nothing runs into anything in the bay
  await page.click('#fit');
  const tight = await page.evaluate(() => {
    document.body.style.fontFamily = '"Courier New", monospace';
    const box = e => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return r.getBoundingClientRect();
      },
      h = box(document.querySelector('#bh h2')),
      l = document.querySelector('#bh > span').getBoundingClientRect(),
      bad = [...document.querySelectorAll('#mechs button')]
        .filter(b => box(b).width > b.clientWidth)
        .map(b => b.textContent.trim());
    if (h.right > l.left && h.bottom > l.top + 4 && l.bottom > h.top) bad.push('title');
    document.body.style.fontFamily = '';
    return bad;
  });
  // every mech stands under the name of its weight, here and in what is said about it
  const weights = await page.evaluate(() => {
    const { KIND, PICK, classOf } = __g,
      shown = [];
    let under = '';
    for (const e of document.querySelectorAll('#mechs > *'))
      if (e.tagName === 'H3') under = e.firstChild.textContent.trim();
      else shown.push([e.dataset.mech, under]);
    return [
      ...shown.filter(([k, n]) => classOf(k).n !== n).map(q => q.join()),
      ...(shown.map(q => q[0]).join() === PICK.join() ? [] : ['order']),
      ...Object.keys(KIND).filter(k => KIND[k].mine && !KIND[k].desc.startsWith(`${classOf(k).n}. `)),
    ];
  });
  check('every mech is under its weight in the bay', !weights.length, weights.join(' '));
  await page.click('#bback');
  // the company's: two of a kind, one of them damaged, from the Mechs page
  await page.evaluate(() => document.getElementById('camp').click());
  const own = await page.evaluate(() => {
    const g = __g,
      c = g.company;
    c.begin();
    const m = c.C.d.mechs.find(m => !m.loan),
      q = { ...structuredClone(m), id: 900 };
    q.hp.LA = 0;
    // a fit is kept as text, the guns first
    const fit = JSON.parse(q.fit);
    fit[0].RA = 'none';
    q.fit = JSON.stringify(fit);
    c.C.d.mechs.push(q);
    g.openBase();
    document.querySelector('[data-act="page:mechs"]').click();
    document.querySelector('[data-act="mech:900"]').click();
    document.querySelector('[data-act="compare:900"]').click();
    return [g.figures('own:900'), g.figures('own:' + m.id)].map(f => [Math.round(f.armour), f.dps]);
  });
  const twins = await read();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: new URL('compare-phone.png', shots).pathname });
  const wide = await page.evaluate(() => {
    const d = document.getElementById('cmp');
    // the longest name there is has to fit in what is left beside the arrow
    const s = document.getElementById('cmpa'),
      pen = document.createElement('canvas').getContext('2d'),
      { font, paddingLeft, paddingRight } = getComputedStyle(s);
    pen.font = font;
    const long = Math.max(...[...s.options].map(o => pen.measureText(o.textContent).width));
    return [
      d.scrollWidth - d.clientWidth,
      Math.round(s.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) - long),
    ];
  });
  await page.keyboard.press('Escape');
  const still = await page.evaluate(
    () => !document.getElementById('base').hidden && !document.getElementById('cmp').open,
  );
  check(
    'any two mechs can be compared, with the figures the fight uses',
    first.open &&
      first.names.join() === 'Frilled Lizard, 55 t,Wolf Spider, 55 t' &&
      first.options === 21 + 21 + 25 + 15 &&
      Object.values(first.rows).every(r => !/undefined|NaN|–/.test(r.join())) &&
      /The Frilled Lizard is ahead most in .*\. The Wolf Spider is ahead most/.test(first.says) &&
      foe.rows.Weight.join() === ':30 t,:30 t' &&
      /^up:/.test(foe.rows['Top speed'][0]) &&
      /^:–/.test(foe.rows['Cooling, standing'][1]) &&
      /Enemies carry/.test(foe.note) &&
      !truth.length &&
      !tight.length &&
      shut &&
      own[0][0] < own[1][0] &&
      own[0][1] < own[1][1] &&
      twins.names[0].slice(0, 9) === twins.names[1].slice(0, 9) &&
      /^The first is ahead/.test(twins.says) &&
      wide[0] <= 0 &&
      wide[1] >= 0 &&
      still &&
      !errors.length,
    errors[0] || JSON.stringify([first, foe, truth, tight, shut, own, twins, wide, still]),
  );
};

// sunset: as far to see as by day, long shadows, inks of its own, and none in the caves
const sunset = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const inks = () => page.evaluate(() => __g.U.uInks.value.map(c => c.getHexString()).join()),
    at = time =>
      page.evaluate(time => {
        const g = __g;
        document.querySelector(`#otime [data-time=${time}]`).click();
        g.step(1 / 30);
        g.draw();
        return [g.mySight(), g.U.uDusk.value > 0.9, g.U.uShD.value.y, g.U.uSun.value.y, g.weather.dark];
      }, time),
    day = await at('day'),
    dayInks = await inks(),
    low = await at('dusk'),
    lowInks = await inks();
  // the bay has its own lamps, and rain takes the low light but not the colours
  const more = await page.evaluate(() => {
    const g = __g,
      out = {};
    document.getElementById('go').click();
    g.S.cock = false;
    for (let i = 0; i < 60; i++) g.step(1 / 30);
    g.draw();
    out.words = document.getElementById('wx').textContent;
    g.WANT.weather = 'rain';
    g.turn(true);
    g.settle();
    g.step(1 / 30);
    out.rain = [g.U.uDusk.value, g.weather.dusk > 0.9].join();
    g.WANT.weather = 'clear';
    g.turn(true);
    g.settle();
    g.step(1 / 30);
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('sunset.png', shots).pathname });
  const bay = await page.evaluate(() => {
    const g = __g;
    g.toHangar();
    g.openBay();
    g.step(1 / 30);
    return g.U.uDusk.value;
  });
  const bayInks = await inks();
  const cave = await open({ url: `${url}#opal` }),
    under = await cave.page.evaluate(() => {
      const g = __g,
        asked = !!document.querySelector('#otime [data-time=dusk]');
      g.WANT.time = 'dusk';
      g.turn(true);
      g.settle();
      g.step(1 / 30);
      return [asked, g.weather.dusk, g.weather.dark].join();
    });
  check(
    'sunset has inks and long shadows of its own, and costs no sight',
    low[0] === day[0] &&
      !day[1] &&
      low[1] &&
      low[2] < day[2] * 0.6 &&
      low[3] < day[3] &&
      !low[4] &&
      lowInks !== dayInks &&
      /sunset/.test(more.words) &&
      more.rain === '0,true' &&
      bay === 0 &&
      bayInks === dayInks &&
      under === 'false,0,false' &&
      !errors.length &&
      !cave.errors.length,
    errors[0] || cave.errors[0] || JSON.stringify([day, low, more, bay, bayInks === dayInks, under]),
  );
};

// New Year's Eve: only in the harbour, always clear, and it hurts nobody
const newYear = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  await page.click('[data-weather=rain]');
  await page.click('[data-time=show]');
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      $ = i => document.getElementById(i);
    out.sky = [
      $('oweather').querySelectorAll(':disabled').length > 0,
      $('oweather').querySelector('[aria-pressed=true]').dataset.weather,
      g.weather.kind,
      g.weather.dark,
    ];
    $('go').click();
    out.sites = g.showSites.length;
    let most = 0,
      light = 0,
      grand = 0,
      low = 1e9;
    const hp = Object.values(g.me.hp).join(),
      // under the shells, with nobody about
      [x, z] = g.showSites[0];
    for (let i = 0; i < 30 * 40; i++) {
      for (const m of g.mechs) if (m !== g.me && m.alive) g.hurt(m, 'CT', 1e6, null);
      g.me.p.set(x, 0, z);
      g.step(1 / 30);
      const [n, b] = g.showNow();
      most = Math.max(most, n);
      if (i > 60) low = Math.min(low, n);
      light = Math.max(light, g.U.uShow.value.w);
      grand += b / 30;
    }
    out.show = [most, low, light, Math.round(grand)];
    out.hurt = Object.values(g.me.hp).join() !== hp;
    out.words = $('wx').textContent;
    return out;
  });
  await page.evaluate(() => {
    const g = __g;
    g.toHangar();
    document.getElementById('go').click();
    for (let i = 0; i < 100; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.me.p.set(-130, 0, 30);
      g.me.yaw = g.me.ty = g.aim.y = Math.atan2(290, 530);
      g.aim.p = 0.16;
      g.step(1 / 30);
    }
    g.draw();
  });
  await page.screenshot({ path: new URL('new-year.png', shots).pathname });
  await page.evaluate(() => document.querySelector('[data-time=day]').click());
  const after = await page.evaluate(() => {
    for (let i = 0; i < 200; i++) __g.step(1 / 30);
    return [__g.showNow()[0], __g.weather.kind];
  });
  const bush = await open({ url: `${url}#forest` }),
    there = await bush.page.evaluate(() => !!document.querySelector('#otime [data-time=show]'));
  check(
    'New Year’s Eve lights up the harbour, and only the harbour',
    r.sky.join() === 'true,clear,clear,true' &&
      r.sites >= 7 &&
      r.show[0] > 600 &&
      r.show[0] <= 4200 &&
      r.show[1] > 0 &&
      r.show[2] > 0.5 &&
      r.show[3] >= 12 &&
      !r.hurt &&
      /fireworks/.test(r.words) &&
      after.join() === '0,rain' &&
      !there &&
      !errors.length,
    errors[0] || JSON.stringify([r, after, there]),
  );
};

// what to do is on the screen in every mission, must and may, and told again at the end
const objectives = async () => {
  const { page, errors } = await open({ url: `${url}#front` });
  const r = await page.evaluate(() => {
    const g = __g,
      { S } = g,
      out = {},
      $ = i => document.getElementById(i),
      read = id =>
        [...$(id).querySelectorAll('li')]
          .map(l => `${l.closest('.also') ? '+' : ''}${l.className}: ${l.textContent}`)
          .join(' | '),
      steps = n => {
        for (let i = 0; i < n && S.mode === 'play'; i++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.heat = 0;
          g.step(1 / 30);
        }
      },
      begin = (kind, squad = 0) => {
        g.toHangar();
        g.WANT.mission = kind;
        g.SQ.n = squad;
        $('go').click();
        steps(6);
      };
    for (const k of Object.keys(g.MISSIONS)) {
      if (g.MISSIONS[k].place && g.MISSIONS[k].place !== g.MAP.id) continue;
      begin(k, 1);
      out[k] = read('aims');
    }
    begin('breach', 1);
    g.hurt(
      g.mechs.find(m => m.kind === 'mast'),
      'CT',
      1e6,
      g.me,
    );
    g.hurt(g.mates[0].m, 'CT', 1e6, null);
    steps(10);
    out.half = read('aims');
    for (const k of ['dump', 'post'])
      g.hurt(
        g.mechs.find(m => m.kind === k),
        'CT',
        1e6,
        g.me,
      );
    steps(10);
    const [x, z] = g.mission().goal();
    for (let i = 0; i < 30 * 30 && S.mode === 'play'; i++) {
      g.me.p.set(x, g.terrain(x, z), z);
      steps(1);
    }
    out.end = read('did');
    begin('waves');
    g.hurt(g.me, 'CT', 1e6, null);
    for (let i = 0; i < 300 && S.mode === 'play'; i++) g.step(1 / 30);
    out.died = read('did');
    begin('trucks', 2);
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('objectives.png', shots).pathname });
  const fold = await page.evaluate(() => {
    const open = () =>
        [...document.querySelectorAll('#aims li')].filter(l => l.getClientRects().length).length,
      l = [open()];
    for (let i = 0; i < 2; i++) {
      dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyO' }));
      l.push(open());
    }
    return l;
  });
  check(
    'every mission lists its objectives and how they are going, then and at the end',
    Object.values(r).every(t => t && !/undefined|NaN/.test(t)) &&
      Object.keys(r).length >= 12 &&
      /^now: Destroy the/.test(r.breach) &&
      /done: ✓Destroy the/.test(r.half) &&
      /\+lost: ✗Bring everybody home: 0 of 1/.test(r.half) &&
      !/(^| )(now|next|keep):/.test(r.end) &&
      (r.end.match(/(^|\| )done:/g) ?? []).length === 5 &&
      /\+done: ✓Beat their reserves/.test(r.end) &&
      /\+lost: ✗Silence the great guns/.test(r.end) &&
      r.died === 'lost: ✗Beat 5 waves: 0 of 5' &&
      fold[0] > fold[1] &&
      fold[1] > 0 &&
      fold[2] === fold[0] &&
      !errors.length,
    errors[0] || JSON.stringify([r, fold]),
  );
};

// broken ground: shells that hurt more the closer they land and shake the ground a long way off, mines, and the way through
const front = async () => {
  const { page, errors } = await open({ url: `${url}#front` });
  const r = await page.evaluate(() => {
    const g = __g,
      { S } = g,
      out = {},
      $ = i => document.getElementById(i),
      all = m => Object.values(m.hp).reduce((a, b) => a + b, 0),
      whole = () => Object.assign(g.me.hp, g.me.max),
      run = (secs, f) => {
        for (let i = 0; i < 30 * secs && S.mode === 'play'; i++) {
          f?.(i);
          g.step(1 / 30);
        }
      },
      go = (x, z) => {
        g.me.p.set(x, g.terrain(x, z), z);
        g.me.air = false;
        g.me.v = 0;
      },
      begin = kind => {
        g.toHangar();
        g.WANT.mission = kind;
        $('go').click();
        g.step(1 / 30);
      };
    // with nobody about: one shell, at four distances
    begin('waves');
    S.next = 1e9;
    const [sx, sz] = [-50, 980];
    out.shell = [0, 14, 28, 60].map(d => {
      whole();
      go(sx, sz);
      const was = all(g.me);
      g.lob(sx + d, sz, null, 0.5);
      run(1);
      return Math.round(was - all(g.me));
    });
    // felt from far away, and not from the other end of the map
    out.quake = [250, 900].map(d => {
      run(6);
      go(sx, sz);
      g.lob(sx, sz - d, null, 0.2);
      let most = 0;
      run(0.5, () => (most = Math.max(most, g.game.quake)));
      return +most.toFixed(2);
    });
    // a mine under your feet, one you leap over, and one that is shot
    const live = () => g.mines.filter(m => m.live).length,
      alone = g.mines.filter(m => !g.mines.some(q => q !== m && Math.hypot(q.x - m.x, q.z - m.z) < 30));
    out.mines = [live(), alone.length];
    whole();
    const [a, b, c] = alone;
    go(a.x, a.z);
    run(0.2);
    out.trod = [!a.live, Math.round(g.me.max.LL - g.me.hp.LL)];
    go(b.x, b.z);
    g.me.p.y += 14;
    g.me.air = true;
    g.me.vy = 5;
    g.step(1 / 30);
    out.leapt = b.live;
    go(sx, sz);
    g.setOff(c, 3, g.me);
    run(1);
    out.shot = !c.live;
    // through the wire
    begin('breach');
    out.again = live();
    const still = k => g.mechs.filter(m => m.still && m.alive && (!k || m.kind === k));
    out.there = still()
      .map(m => m.kind)
      .sort()
      .join();
    out.guns = still('howitzer').map(m => Math.round(m.p.y));
    out.behind = still('howitzer').every(m => m.p.z < Math.min(...still('dump').map(q => q.p.z)) - 200);
    let fell = 0,
      last = 0;
    run(40, () => {
      whole();
      if (g.shells.length > last) fell++;
      last = g.shells.length;
    });
    out.fell = fell;
    // as tough as a mech of 40 t: a goanna's middle takes less
    const gun = still('howitzer')[0];
    out.tough = gun.max.CT;
    go(gun.p.x + 40, gun.p.z + 60);
    g.hurt(gun, 'CT', gun.max.CT + 1, g.me);
    run(0.2);
    out.first = still('howitzer').length;
    // too slow: their reserves come
    const n = g.mechs.filter(m => m.alive).length;
    go(sx, sz);
    out.words = g
      .mission()
      .words(g.mechs.filter(m => m.alive && m !== g.me))
      .join(' | ');
    run(270, i => {
      whole();
      if (i % 300 === 0) go(sx, sz);
      if (i % 90 === 0)
        g.mechs.forEach(m => m.ai && !m.still && m.p.distanceTo(g.me.p) < 200 && g.hurt(m, 'CT', 1e5));
    });
    out.late = $('lf').textContent + $('wv').textContent;
    for (const m of still().filter(m => m.kind !== 'howitzer')) g.hurt(m, 'CT', 1e5, g.me);
    run(1, whole);
    const way = g.mission().goal();
    go(...way);
    run(40, () => {
      whole();
      go(...way);
    });
    out.end = $('et').textContent;
    out.tale = $('res').textContent;
    return out;
  });
  check(
    'broken ground: shells hurt more the closer they are and are felt far off, mines go off, and there is a way through',
    r.shell[0] > r.shell[1] * 1.3 &&
      r.shell[1] > r.shell[2] * 1.5 &&
      r.shell[2] > 0 &&
      r.shell[3] === 0 &&
      r.quake[0] > 0.1 &&
      r.quake[1] === 0 &&
      r.mines[0] > 90 &&
      r.trod[0] &&
      r.trod[1] >= 26 &&
      r.leapt &&
      r.shot &&
      r.again > r.mines[0] &&
      r.there === 'dump,howitzer,howitzer,howitzer,mast,post' &&
      r.guns.every(y => y > 30) &&
      r.behind &&
      r.fell >= 4 &&
      r.first === 2 &&
      /2 guns firing/.test(r.words) &&
      /reserves are here/.test(r.late) &&
      r.end === 'You got through' &&
      /1 of 3 guns silenced/.test(r.tale) &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  // what it looks like: a gun, a shell about to land, and the line
  await page.addStyleTag({ content: '* { visibility: hidden } #c { visibility: visible }' });
  await page.evaluate(() => {
    const g = __g;
    g.toHangar();
    g.WANT.mission = 'breach';
    document.getElementById('go').click();
    g.step(1 / 30);
    g.look = (x, z, at, up = 0) => {
      Object.assign(g.me.hp, g.me.max);
      g.me.p.set(x, g.terrain(x, z) + up, z);
      g.me.yaw = g.me.ty = g.aim.y = Math.atan2(-(at[0] - x), -(at[1] - z));
      g.aim.p = 0.08;
      for (let i = 0; i < 5; i++) g.step(1 / 60);
      g.draw();
    };
    const q = g.mechs.find(m => m.kind === 'howitzer');
    g.look(q.p.x + 30, q.p.z + 62, [q.p.x, q.p.z]);
  });
  await page.screenshot({ path: new URL('front-gun.png', shots).pathname });
  for (const [name, x, z, X, Z] of [
    ['line', -20, 520, -40, 400],
    ['mines', -230, 680, -240, 560],
    ['ridge', 60, -120, 20, -600],
    ['church', -440, 880, -450, 800],
  ]) {
    await page.evaluate(([x, z, X, Z]) => __g.look(x, z, [X, Z]), [x, z, X, Z]);
    await page.screenshot({ path: new URL(`front-${name}.png`, shots).pathname });
  }
  await page.evaluate(() => {
    const g = __g;
    g.look(-50, 940, [-50, 800]);
    g.lob(-50, 890, null, 2.2);
    g.lob(-100, 850, null, 0.35);
    for (let i = 0; i < 24; i++) g.step(1 / 60);
    g.draw();
  });
  await page.screenshot({ path: new URL('front-shell.png', shots).pathname });
  for (const k of ['mast', 'dump', 'post']) {
    await page.evaluate(k => {
      const q = __g.mechs.find(m => m.kind === k);
      __g.look(q.p.x + 14, q.p.z + 46, [q.p.x, q.p.z]);
    }, k);
    await page.screenshot({ path: new URL(`front-${k}.png`, shots).pathname });
  }
};

// Nan's lesson: it waits for you, moves on once you have done it, keeps the enemy away meanwhile, and can be skipped
const lesson = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  await act('take:markings');
  await act('told');
  const ticked = await page.isChecked('[data-teach]');
  await act('launch');
  const r = await page.evaluate(() => {
    const g = __g,
      $ = i => document.getElementById(i),
      out = { said: [] },
      go = (secs, f) => {
        for (let i = 0; i < secs * 30; i++) {
          f?.(i);
          Object.assign(g.me.hp, g.me.max);
          g.step(1 / 30);
          const t = $('lesson').hidden ? '' : $('lnum').textContent[0];
          if (t && t !== out.said.at(-1)) out.said.push(t);
        }
      };
    go(12);
    out.waits = [g.S.wave, $('lnum').textContent, $('lkey').textContent];
    g.draw();
    window.go = go;
    window.out = out;
    return out;
  });
  await page.screenshot({ path: new URL('lesson.png', shots).pathname });
  const s = await page.evaluate(() => {
    const g = __g,
      { go, out } = window;
    go(12, () => (g.keys.KeyW = 1));
    g.keys.KeyW = 0;
    go(6, () => (g.aim.y = g.me.yaw + 1));
    go(6, () => (g.me.heat = 60));
    out.early = g.S.wave;
    go(30);
    // the enemy has come. A leg off one of them, and an order
    out.wave = g.S.wave;
    const near = () => {
      const m = g.mechs.find(m => m.alive && m !== g.me && !m.ally);
      if (!m) return;
      m.track = 5;
      m.hp.LL = 0;
    };
    go(14, near);
    g.give('hold');
    go(16, near);
    out.over = document.getElementById('lesson').hidden;
    // not a second time, unless it is asked for
    out.taught = localStorage.getItem('sumi-mech-taught');
    g.reset();
    g.plan().taught = false;
    go(3);
    out.back = !document.getElementById('lesson').hidden;
    return out;
  });
  await page.keyboard.press('t');
  const skipped = await page.evaluate(() => {
    for (let i = 0; i < 30 * 8; i++) __g.step(1 / 30);
    return [document.getElementById('lesson').hidden, __g.S.wave];
  });
  check(
    'Nan teaches the first mission, one thing after another, and can be skipped',
    ticked &&
      r.waits[0] === 0 &&
      r.waits[1] === '1 of 7' &&
      s.early === 0 &&
      s.wave === 1 &&
      s.said.join('').startsWith('1234567') &&
      s.over &&
      s.taught === 'yes' &&
      s.back &&
      skipped[0] &&
      skipped[1] === 1 &&
      !errors.length,
    errors[0] || JSON.stringify([ticked, s, skipped]),
  );
};

// easy, normal and hard: the same shot does less or more, both ways, and it is kept with a campaign
// the odd jobs, each of them begun in every act it turns up in, and what can be dug out of the wrecks
// Broken ground is for single missions: no work there on any day, and older saves are brought home from it
const jobsFront = async () => {
  const { page, errors } = await open();
  await fresh(page);
  const r = await page.evaluate(() => {
    const { C, board, restore, storyMission } = __g.company,
      { STORY } = __g,
      places = new Set(),
      days = 600;
    for (const a of [1, 2, 3]) {
      C.d.done = Object.fromEntries(STORY.missions.filter(m => m.act < a).map(m => [m.id, 'won']));
      for (let i = 0; i < days / 3; i++) {
        C.d.day++;
        for (const j of board()) places.add(j.place);
      }
    }
    // back in the first act: later on, an urgent mission can hide the odd jobs
    C.d.done = {};
    const old = structuredClone(C.d),
      job = { id: 'breach', place: 'front', weather: 'clear', time: 'day' };
    old.board = { day: old.day, jobs: [job] };
    old.going = { ...job, job: true, kind: 'breach' };
    const word = restore(JSON.stringify(old));
    __g.openBase();
    return {
      places: [...places].sort().join(),
      story: STORY.missions.some(m => m.place === 'front') || !!storyMission('breach'),
      word,
      going: C.d.going,
      now: board().some(j => j.place === 'front'),
      shown: document.querySelectorAll('#base .pin:not(.main):not(.practice)').length,
      still: 'front' in __g.PLACE,
    };
  });
  check(
    'the campaign never goes to Broken ground, not even from an older save',
    r.places ===
      'forest,gondwana,jungle,menindee,mountains,opal,outback,pit,plain,reef,sydney,tasman,yards' &&
      !r.story &&
      r.word === '' &&
      !r.going &&
      !r.now &&
      r.shown >= 3 &&
      r.still &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};
// own: only the odd jobs that are played nowhere else. acts: where the campaign has got to. The last act has more
// jobs than the other two together, so a place with a lot of them is played in two halves
const jobs =
  (place, own, acts = [1, 2, 3]) =>
  async () => {
    const { page, errors } = await open({ url: `${url}#${place}` });
    const act = a => page.evaluate(a => document.querySelector(`[data-act="${a}"]`).click(), a);
    await fresh(page);
    const r = await page.evaluate(
      ([place, own, acts]) => {
        const g = __g,
          { C, act, board, chores, take, debrief } = g.company,
          { STORY } = g,
          bad = [],
          ran = [],
          all = Object.keys(__g.PLACE),
          done = a => Object.fromEntries(STORY.missions.filter(m => m.act < a).map(m => [m.id, 'won']));
        // two jobs with one id are taken for each other
        for (const k of ['id', 'n'])
          if (new Set(STORY.jobs.map(j => j[k])).size < STORY.jobs.length) bad.push(`two jobs with one ${k}`);
        for (const a of acts) {
          C.d.done = done(a);
          if (act() !== a) bad.push(`act ${a}`);
          for (const j of STORY.jobs) {
            const at = j.here ? all : (j.in ?? (j.wild ? all.slice(1) : all));
            if (a < (j.from ?? 1) || !at.includes(place) || (own && !j.in?.includes(place))) continue;
            C.d.money = 500;
            // the last job may have left somebody's mech without its guns, and then nobody could go
            for (const m of C.d.mechs) for (const q in m.hp) m.hp[q] = 1;
            C.d.board = {
              day: C.d.day,
              jobs: [{ id: j.id, place, weather: 'clear', time: j.time ?? 'night' }],
            };
            g.openBase();
            // in full, it says what sort of mission it is and what there is to do
            document.querySelector(`[data-act="job:${j.id}"]`).click();
            const said =
              document.querySelector('.bench .sort b')?.textContent &&
              document.querySelector('.bench .task')?.textContent
                ? document.querySelector('.bench').textContent
                : 'undefined';
            if (/undefined|NaN/.test(said)) bad.push(`${j.id}: ${said}`);
            take(chores(place)[0]);
            C.d.teach = false;
            g.openBase();
            if (document.querySelector('[data-act=launch]').disabled) {
              bad.push(`${j.id} ${a}: cannot go`);
              continue;
            }
            document.querySelector('[data-act=launch]').click();
            const kinds = new Set();
            for (let i = 0; i < 30 * 26 && g.S.mode === 'play'; i++) {
              Object.assign(g.me.hp, g.me.max);
              const p = ['search', 'haul'].includes(j.kind) && i === 60 && g.mission().goal();
              if (p) g.me.p.set(p[0], g.terrain(...p), p[1]);
              // nobody minds until you hook the first load
              if (j.kind === 'haul' && i === 66)
                dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyU', bubbles: true }));
              g.step(1 / 30);
              for (const m of g.mechs) if (m !== g.me && !m.ally && !m.still) kinds.add(m.kind);
            }
            if (!kinds.size) bad.push(`${j.id} ${a}: nobody came`);
            ran.push(j.id + a);
            debrief('left');
            C.d.result = null;
            g.toHangar();
          }
        }
        // the board: other jobs every day, and the same while the day lasts
        C.d.done = done(2);
        C.d.standing = {};
        const seen = new Set();
        let last = '',
          again = 0;
        // on from today: the jobs above took their days too
        for (let d = 0; d < 30; d++) {
          C.d.day++;
          const l = board().map(b => b.id);
          if (
            l.join() !==
              board()
                .map(b => b.id)
                .join() ||
            new Set(l).size !== l.length ||
            l.length !== 4 ||
            // all of them on the map
            board().some(b => !__g.ATLAS.at[b.place])
          )
            bad.push('board');
          if (l.some(i => last.includes(i))) again++;
          last = l;
          l.forEach(i => seen.add(i));
        }
        return { bad, ran, again, seen: seen.size };
      },
      [place, own, acts],
    );
    // out of the wrecks: something of everything, pieces of what you shot and of nothing else, and a mech from its pieces
    const w = await page.evaluate(() => {
      const g = __g,
        { C, assemble, grounded, kits, pickings, worth } = g.company,
        got = new Set(),
        wreck = head => ({
          kind: 'goanna',
          sl: { RA: 'laser' },
          cm: 'both',
          head,
          hp: { LT: 1, RT: 1, LA: 0, RA: 0, LL: 1, RL: 0 },
        });
      // the raiders' own, somebody else's Brolga, a faction's mech and a truck
      const from = kind => {
        const l = new Set();
        for (let i = 0; i < 30; i++)
          for (const p of pickings([{ ...wreck(true), kind }])) if (p[0] === 'f') l.add(p.split(':')[1]);
        return [...l].join('+');
      };
      const of = [
        'magpie',
        'dingo',
        'goanna',
        'kookaburra',
        'redback',
        'koala',
        'cassowary',
        'brolga',
        'python',
        'truck',
      ]
        .map(from)
        .join();
      let arms = 0,
        cores = 0;
      for (let i = 0; i < 60; i++)
        for (const p of pickings([wreck(true), wreck(true)])) {
          got.add(p[0]);
          arms += p.endsWith(':arms');
          cores += p.endsWith(':core');
        }
      C.d.store = { 'f:frilled:core': 1, 'f:frilled:legs': 2, 'f:frilled:arms': 1 };
      C.d.money = 500;
      C.d.result = {
        id: 'x',
        n: 'A test',
        won: true,
        how: 'won',
        lines: [],
        mechs: [],
        crew: [],
        picks: 3,
        salvage: ['w:laser', 'e:wallaby', 'm:sink', 'm:sink', 'c:ams', 'f:frilled:torsos', 'f:brolga:legs'],
      };
      g.openBase();
      return { of, got: [...got].sort().join(''), arms, cores, whole: !kits()[0].need.length };
    });
    await page.screenshot({ path: new URL(`campaign-salvage-${place}.png`, shots).pathname });
    // a price on everything, and all about a part when you touch it
    const priced = await page.evaluate(() =>
      [...document.querySelectorAll('.shelf li')].every(l => /\$\d+k/.test(l.textContent)),
    );
    const notes = [];
    for (const p of ['w:laser', 'e:wallaby', 'm:sink', 'c:ams', 'f:brolga:legs']) {
      await act(`spec:${p}`);
      notes.push(
        await page.evaluate(() => {
          const b = document.querySelector('.spec'),
            r = b?.getBoundingClientRect();
          return b && r.left >= 0 && r.right <= innerWidth && /You have\d/.test(b.textContent)
            ? b.textContent
            : 'bad';
        }),
      );
      if (p === 'w:laser')
        await page.screenshot({ path: new URL(`campaign-spec-${place}.png`, shots).pathname });
    }
    // on a phone it stays on the page. It moves a moment after the size changes
    await page.setViewportSize({ width: 390, height: 844 });
    notes.push(
      await page
        .waitForFunction(
          () => {
            const r = document.querySelector('.spec').getBoundingClientRect();
            return innerWidth === 390 && r.left >= 0 && r.right <= innerWidth;
          },
          null,
          { timeout: 60000 },
        )
        .then(
          () => 'phone',
          () => 'bad',
        ),
    );
    await page.evaluate(() => document.querySelector('.shelf .on').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: new URL(`campaign-spec-phone-${place}.png`, shots).pathname });
    await page.setViewportSize({ width: 1200, height: 700 });
    // the outline: three pieces of a Frilled Lizard are here, and this is the fourth
    await page.evaluate(() => document.querySelector('[data-act="spec:f:frilled:torsos"]').click());
    const outline = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.profile path, .profile li')].map(
          e => e.className.baseVal ?? e.className,
        ),
      );
    const gaps = [(await outline()).join()];
    await page.screenshot({ path: new URL(`campaign-outline-${place}.png`, shots).pathname });
    await act('spec:f:frilled:torsos');
    await act('spec:f:brolga:legs');
    gaps.push((await outline()).join());
    await act('spec:f:brolga:legs');
    const away = await page.evaluate(() => !document.querySelector('.spec'));
    await act('save:f:frilled:torsos');
    await act('save:e:wallaby');
    await act('on');
    // only Headquarters has the hoists to put a mech together
    const far = await page.evaluate(() => {
      const { C, assemble } = __g.company,
        was = C.d.at;
      C.d.at = 'pit';
      const no = assemble('frilled') === null;
      C.d.at = 'sydney';
      __g.openBase();
      return no && !!was;
    });
    await act('page:mechs');
    await page.evaluate(() => document.querySelector('.frames-of li').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: new URL(`campaign-pieces-${place}.png`, shots).pathname });
    // the outline says what is here, and the button what it does and costs
    const make = async () => {
      await page.mouse.move(5, 5);
      // scrolling closes what is open, so that comes first, and has to be over
      await page.evaluate(async () => {
        document.querySelector('.frames-of li').scrollIntoView({ block: 'center' });
        for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
      });
      // there is only a button once all of it is here
      if (await page.$('[data-act="assemble:frilled"]')) await page.hover('[data-act="assemble:frilled"]');
      return page.evaluate(() => {
        const t = document.getElementById('jtip');
        return [
          [...document.querySelectorAll('.frames-of li:first-child > svg path')]
            .map(e => e.className.baseVal)
            .join(),
          // without the button that cuts one up
          document.querySelector('.frames-of li').textContent.replace(/Cut up, \+[\d.]+ t/g, '') +
            (document.querySelector('.frames-of li .make')?.ariaLabel ?? ''),
          t.hidden ? '' : t.textContent.replace(/\s+/g, ' '),
        ];
      });
    };
    const kit = [await make()];
    const poor = await page.evaluate(() => {
      const { C } = __g.company,
        was = [C.d.store, C.d.money];
      C.d.store = { ...C.d.store };
      delete C.d.store['f:frilled:arms'];
      // no money makes up for a piece that isn't there
      C.d.money = 9000;
      const n = C.d.mechs.length;
      __g.openBase();
      const none =
        !document.querySelector('[data-act="assemble:frilled"]') && !__g.company.assemble('frilled');
      window.back = () => ([C.d.store, C.d.money] = was) && __g.openBase();
      return none && C.d.money === 9000 && C.d.mechs.length === n;
    });
    kit.push(await make());
    await page.screenshot({ path: new URL(`campaign-pieces-short-${place}.png`, shots).pathname });
    await page.evaluate(() => window.back());
    await act('assemble:frilled');
    const built = await page.evaluate(() => {
      const { C, grounded, worth } = __g.company,
        m = C.d.mechs.at(-1);
      return [m.k, C.d.money, grounded(m), JSON.stringify(C.d.store), worth(m), worth(C.d.mechs[0])];
    });
    check(
      `odd jobs in ${place}${acts.length < 3 ? `, act ${acts.join(' and ')},` : ''} all begin, take turns, and wrecks give up every sort of part`,
      !r.bad.length &&
        r.again === 0 &&
        // the whole of what there is in the second act, within a month
        r.seen >= 28 &&
        w.got === 'cefmw' &&
        w.of === 'magpie2,dingo2,goanna2,kookaburra2,redback2,koala2,cassowary2,brolga,,' &&
        priced &&
        gaps[0] === 'got,got,got,got,got,new,new,got,got,new,got,got' &&
        gaps[1] === 'gap,gap,gap,new,new,gap,gap,gap,gap,gap,gap,new' &&
        away &&
        far &&
        poor &&
        kit[0][0] === 'got,got,got,got,got,got,got,got' &&
        /^Build it.*Free/.test(kit[0][2]) &&
        kit[0][1] ===
          'Frilled LizardBuild itCorehereTorsoshereArmshereLegshereBuild it: Frilled Lizard, free' &&
        kit[1][0] === 'got,gap,gap,got,got,got,got,got' &&
        kit[1][1] === 'Frilled Lizard3 of 4CorehereTorsoshereArmsnoneLegshere' &&
        !notes.some(t => /bad|undefined|NaN/.test(t)) &&
        !w.arms &&
        w.cores > 60 &&
        !w.whole &&
        built[0] === 'frilled' &&
        built[1] === 500 &&
        !!built[2] &&
        built[3].includes('e:wallaby') &&
        !built[3].includes('core') &&
        built[4] < built[5] &&
        !errors.length,
      errors[0] || JSON.stringify([r, w, built, priced, away, far, gaps, notes, poor, kit]),
    );
  };
// a fresh campaign, with no questions asked
const fresh = page =>
  page.evaluate(() => {
    document.getElementById('camp').click();
    document.querySelector('[data-act=new]').click();
    document.querySelector('#iskip').click();
    __g.company.C.d.teach = false;
    // and nobody waiting to say something first
    for (const q of __g.STORY.scenes) (__g.company.C.d.scenes ??= {})[q.id] = 1;
  });

const levels = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  await page.click('[data-level=hard]');
  const r = await page.evaluate(() => {
    const g = __g,
      out = {};
    document.getElementById('go').click();
    const foe = g.send('goanna', 300, 300);
    for (const k of ['easy', 'normal', 'hard']) {
      g.WANT.level = k;
      const was = [g.me.hp.LL, foe.hp.LL];
      g.hurt(g.me, 'LL', 4, foe);
      g.hurt(foe, 'LL', 4, g.me);
      out[k] = [was[0] - g.me.hp.LL, was[1] - foe.hp.LL];
    }
    out.kept = JSON.parse(localStorage.getItem('sumi-mech-brief')).level;
    return out;
  });
  // the mouse is taken a moment after you power up, and has to be given back
  await page.waitForFunction(() => document.pointerLockElement, null, { timeout: 3000 }).catch(() => {});
  await page.evaluate(() => __g.toHangar());
  await page.waitForFunction(() => !document.pointerLockElement);
  await page.click('#pback');
  await page.evaluate(() => document.getElementById('camp').click());
  await page.check('#bbody [value=easy]');
  await page.screenshot({ path: new URL('campaign-level.png', shots).pathname });
  await page.click('[data-act=new]');
  await page.click('#iskip');
  const c = await page.evaluate(() => {
    const { C, mending } = __g.company,
      m = C.d.mechs[0],
      out = [C.d.level];
    m.hp.CT = 0.5;
    out.push(mending(m));
    C.d.level = 'hard';
    out.push(mending(m));
    return out;
  });
  check(
    'easy is easier and hard is harder',
    r.easy[0] < r.normal[0] &&
      r.normal[0] === 4 &&
      r.hard[0] > 4 &&
      r.easy[1] > 4 &&
      r.hard[1] < 4 &&
      r.kept === 'hard' &&
      c[0] === 'easy' &&
      c[1] < c[2] &&
      !errors.length,
    errors[0] || JSON.stringify([r, c]),
  );
};

const wilds = async () => {
  const { page, errors } = await open({ url: `${url}#forest` });
  const r = await page.evaluate(() => {
    const g = __g,
      { S } = g,
      out = {},
      foes = () => g.mechs.filter(m => m !== g.me && m.alive),
      homes = () => g.solids.filter(s => s.kind === 'h' && !s.dead).length,
      begin = kind => {
        g.toHangar();
        g.WANT.mission = kind;
        document.getElementById('go').click();
        g.step(1 / 30);
      },
      run = (f, secs = 900) => {
        for (let i = 0; i < 30 * secs && S.mode === 'play'; i++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.heat = 0;
          f(i);
          g.step(1 / 30);
        }
        return [S.won, document.getElementById('et').textContent, document.getElementById('res').textContent];
      },
      clear = i => i % 30 === 0 && foes().forEach(m => g.hurt(m, 'CT', 1e6, g.me)),
      all = homes();
    begin('town');
    out.lost = run(() => {
      // out of the way, on the far side of the map
      const [x, z] = g.MAP.fort;
      g.me.p.set(x, g.terrain(x, z), z);
      // a fallen tree or wall can break a raider's only gun, and then it would never finish
      foes().forEach(m => Object.assign(m.hp, m.max));
    }, 2400);
    out.fewer = homes() < all;
    begin('town');
    out.again = homes() === all;
    out.won = run(clear);
    begin('search');
    out.found = run(i => {
      const p = g.mission().goal();
      if (p && !foes().length) g.me.p.set(p[0], g.terrain(...p), p[1]);
      clear(i);
    });
    out.menu = [...document.getElementById('omission').children].map(o => o.dataset.duty).join();
    return out;
  });
  check(
    'a town can be guarded or lost, and a lost pilot searched for',
    !r.lost[0] &&
      r.lost[1] === 'The town is gone' &&
      r.fewer &&
      r.again &&
      r.won[1] === 'The town is safe' &&
      r.found[0] &&
      r.found[1] === 'Search over' &&
      r.menu === 'waves,town,search,haul,trucks,lamps,plans,retreat,fort,crab,fox' &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// the campaign, from the first day to an ending, through its own buttons
const campaign = async () => {
  const { page, errors } = await open(),
    act = a => page.click(`[data-act="${a}"]`),
    text = i => page.textContent(i),
    state = () => page.evaluate(() => JSON.parse(localStorage.getItem('sumi-mech-campaign'))),
    // plays the fight that has begun: `how` is won, or lost by being shot down
    fight = (how, harm) =>
      page.evaluate(
        ([how, harm]) => {
          const g = __g,
            { S } = g;
          for (let i = 0; i < 30 * 700 && S.mode === 'play'; i++) {
            g.me.heat = 0;
            if (how === 'lost') g.hurt(g.me, 'CT', 5);
            else {
              if (harm && i === 300) g.hurt(g.me, 'LA', 1e4);
              if (i !== 300) {
                const { out, worst } = g.me;
                for (const s in g.me.hp)
                  if (!out?.has(s) && g.me.hp[s] > 0)
                    g.me.hp[s] = Math.max(g.me.hp[s], g.me.max[s] * (worst?.[s] || 1) * 0.9);
              }
              const p = g.mission().goal?.();
              if (p)
                g.me.p.set(
                  p[0] + (g.mechs.some(m => m.ship) ? 40 : 0),
                  Math.max(0, g.terrain(p[0], p[1])),
                  p[1],
                );
              if (S.fort?.state === 'home') g.me.p.set(S.fort.at[0], g.terrain(...S.fort.at), S.fort.at[1]);
              if (i % 30 === 0)
                for (const m of g.mechs)
                  if (
                    m !== g.me &&
                    !m.ally &&
                    !m.ship &&
                    !m.town &&
                    !m.leave &&
                    m.alive &&
                    !(S.fort && m.K.fixed)
                  ) {
                    for (const s in m.hp) if (m.boss && m.alive) g.hurt(m, s, 1e6, g.me);
                    g.hurt(m, 'CT', 1e6, g.me);
                  }
            }
            g.step(1 / 30);
          }
          return [S.mode, S.won, document.getElementById('et').textContent];
        },
        [how, harm],
      ),
    // answers whatever is asked: the last answer keeps every claim, signs nothing and burns no letters
    answer = async () => {
      while (await page.$('#base [data-act^="say:"]'))
        await page.locator('#base [data-act^="say:"]').last().click();
    },
    // what is said between two missions
    listen = async () => {
      for (;;) {
        await answer();
        const b = await page.$('#base [data-act^="passed:"]');
        if (!b) return;
        scenes.push((await b.getAttribute('data-act')).slice(7));
        await b.click();
      }
    },
    scenes = [];
  await page.evaluate(() => document.getElementById('camp').click());
  await page.screenshot({ path: new URL('campaign-new.png', shots).pathname });
  await act('new');
  await page.click('#iskip');
  const first = await state();
  await page.screenshot({ path: new URL('campaign-work.png', shots).pathname });
  await act('take:markings');
  await answer();
  await act('told');
  await page.screenshot({ path: new URL('campaign-ready.png', shots).pathname });
  await act('launch');
  const team = await page.evaluate(() => __g.mates.map(q => `${q.name} ${q.m.K.name}`).join());
  const one = await fight('won', true);
  await page.click('#tobase');
  await page.screenshot({ path: new URL('campaign-result.png', shots).pathname });
  const paid = await state();
  await act('looked');
  await answer();
  await page.click('[data-act^="save:"]');
  await act('on');
  await act('page:mechs');
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.pose, .print')].every(e => e.querySelector('canvas')),
  );
  check(
    'every mech on the page is there as it stands in the fight',
    await page.evaluate(() => {
      const ink = c => {
        const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
        let n = 0;
        // the mech itself: round it there is nothing
        for (let i = 3; i < data.length; i += 4) n += data[i] > 128;
        return (n * 400) / data.length;
      };
      return (
        document.querySelectorAll('.pose canvas').length === __g.company.C.d.mechs.length &&
        [...document.querySelectorAll('.pose canvas')].every(c => ink(c) > 3 && ink(c) < 70)
      );
    }),
  );
  await page.screenshot({ path: new URL('campaign-mechs.png', shots).pathname });
  const broken = paid.mechs[0].hp;
  // out with a broken arm: it stays broken, whatever the field repairs do
  await act('page:work');
  // whichever easy one it is today
  await page.click('#base .pin:not(.main):not(.practice)');
  await page.click('.bench [data-act^="chore:"]');
  await act('launch');
  const armless = await page.evaluate(() => {
    const g = __g,
      { me } = g;
    for (let i = 0; i < 60; i++) g.step(1 / 30);
    return [me.hp.LA, me.arms.LA.g.scale.x > 0.1, me.hp.CT / me.max.CT];
  });
  const lost = await fight('lost');
  await page.click('#tobase');
  const after = await state();
  await act('looked');
  await act('on');
  await act('page:mechs');
  const wreck = await text('#bbody');
  // getting out is a loss too, and the loan mech goes out when nothing else can
  await act('page:work');
  // whichever easy one it is today
  await page.click('#base .pin:not(.main):not(.practice)');
  await page.click('.bench [data-act^="chore:"]');
  const grounded = await page.isDisabled('[data-act="launch"]');
  const wren = await page.evaluate(
    () =>
      [...document.querySelectorAll('[data-sel="mine"] option')].find(o =>
        /^Fairy Wren.*on loan/.test(o.text),
      ).value,
  );
  await page.selectOption('[data-sel="mine"]', wren);
  await act('launch');
  await page.evaluate(() => {
    const g = __g;
    g.step(1 / 30);
    g.callEvac();
    const at = g.evacGoal();
    for (let i = 0; i < 900 && g.S.mode === 'play'; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.me.p.set(at[0], g.terrain(...at), at[1]);
      g.step(1 / 30);
    }
  });
  const left = await text('#et');
  await page.click('#tobase');
  await act('looked');
  await act('on');
  // a new fit: what is bought is paid for, and what comes off goes to the store
  await page.evaluate(() => {
    const { C } = __g.company;
    C.d.money = 900;
    // for once, everything there is
    const items = __g.BIN.flatMap(b => b[2]).filter(p => /^[wecm]/.test(p) && !__g.WP[p.slice(2)]?.of);
    C.d.shop = { until: 1e9, items, left: Object.fromEntries(items.map(p => [p, 9])) };
    __g.company.save();
  });
  await act('page:mechs');
  await act(`mech:${after.mechs[0].id}`);
  await act(`mend:${after.mechs[0].id}`);
  await act(`fit:${after.mechs[0].id}`);
  const before = await state();
  const press = i => page.evaluate(i => document.getElementById(i).click(), i);
  // what is yours says so, and what isn't has a price
  const yours = await page.evaluate(() =>
    [...document.querySelectorAll('#bin .it > b')].map(b => b.textContent),
  );
  await press('strip');
  const free = await text('#wbill'),
    spare = await page.evaluate(() => document.querySelectorAll('#bin .it > b.own').length);
  await press('auto');
  const dear = await text('#wbill'),
    tags = await page.evaluate(() => document.querySelectorAll('#cards .cost').length);
  await page.screenshot({ path: new URL('campaign-bay.png', shots).pathname });
  // Escape doesn't throw away a new fit, and Cancel does
  await page.keyboard.press('Escape');
  const stays = await page.evaluate(() => __g.S.mode === 'bay');
  await press('bno');
  const cancelled = await state();
  await act(`fit:${after.mechs[0].id}`);
  // the laser beside the flares costs a laser
  const pair = await page.evaluate(() => {
    const { bill } = __g.company,
      m = __g.company.C.d.mechs[0],
      // the flares are on it already
      both = JSON.stringify(JSON.parse(m.fit).map(q => (q?.CM ? { ...q, CM: 'both' } : q))),
      b = bill(m, { ...m, fit: both });
    return [JSON.parse(m.fit).find(q => q?.CM).CM, b.buy.join(), Object.keys(b.store).includes('c:flare')];
  });
  await press('strip');
  await press('auto');
  await press('bok');
  const fitted = await state();
  await page.screenshot({ path: new URL('campaign-store.png', shots).pathname });
  await act('page:store');
  await act('stall:store');
  // every part there is, sorted into groups with none left out
  const shelf = await page.evaluate(() => {
    const { C } = __g.company,
      was = C.d.store,
      // one group at a time once there are many
      count = () => {
        const seen = new Set(),
          look = () => {
            for (const e of document.querySelectorAll('.one [data-act^="part:"]')) seen.add(e.dataset.act);
          },
          tabs = [...document.querySelectorAll('[data-act^="group:store:"]')].map(e => e.dataset.act);
        look();
        for (const t of tabs) {
          document.querySelector(`[data-act="${t}"]`).click();
          look();
        }
        return seen.size;
      },
      kinds = count() === Object.keys(was).length;
    C.d.store = {};
    for (const it of __g.BIN.flatMap(b => b[2]).filter(p => /^[wecm]/.test(p)))
      C.d.store[it] = 1 + (it.length % 3);
    __g.openBase();
    const n = count() === Object.keys(C.d.store).length;
    document.querySelector('.shelf').scrollIntoView();
    return [kinds, n, (__g.wasStore = was) && Object.keys(C.d.store).length];
  });
  await page.screenshot({ path: new URL('campaign-shelf.png', shots).pathname });
  await page.evaluate(() => {
    __g.company.C.d.store = __g.wasStore;
    __g.openBase();
  });
  // saved with the page, and in a file
  await act('page:books');
  await act('pick:books:safe');
  // the browser's own list and its white boxes never show
  await page.locator('#base select[data-level]').click();
  const list = await page.evaluate(() => [
    document.getElementById('pick').innerText.trim().split(/\s+/).join(),
    getComputedStyle(document.querySelector('#base select[data-level]')).appearance,
  ]);
  await page.keyboard.press('Escape');
  check(
    'the difficulty opens in a list of the game’s own',
    list.join() === 'Easy,Normal,Hard,none',
    `${list}`,
  );
  const [file] = await Promise.all([page.waitForEvent('download'), act('file')]);
  const kept = JSON.parse(fs.readFileSync(await file.path(), 'utf8'));
  // a new campaign asks first, says what would go, and only a yes deletes it
  const wipe = [];
  await act('again');
  wipe.push(await page.isVisible('#wipe'), /day \d+, act 1/.test(await text('#wipep')));
  await page.click('#wipeno');
  wipe.push((await state()).day === kept.day);
  await page.click('#bleave');
  await page.click('#anew');
  await page.screenshot({ path: new URL('campaign-wipe.png', shots).pathname });
  await page.keyboard.press('Escape');
  wipe.push(!(await page.isVisible('#wipe')), (await state()).day === kept.day);
  await page.click('#anew');
  await page.click('#wipeyes');
  wipe.push((await state()) === null);
  await act('new');
  // the intro: a press for each panel, and the last one closes it
  const panels = () => page.locator('#ipage figure:visible').count(),
    intro = [await panels()];
  for (let i = 0; i < 5; i++) await page.click('#inext');
  await page.waitForFunction(() => [...document.querySelectorAll('#ipage img')].every(i => i.naturalWidth));
  await page.screenshot({ path: new URL('campaign-intro.png', shots).pathname });
  intro.push(await panels(), await text('#inext'));
  await page.click('#inext');
  intro.push(await page.isVisible('#intro'));
  const fresh = await state();
  await act('page:books');
  await page.setInputFiles('#bfile', {
    name: 'x.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"v":1}'),
  });
  await page.waitForFunction(() =>
    document.getElementById('bbody').textContent.includes('not a saved campaign'),
  );
  await page.setInputFiles('#bfile', {
    name: 'x.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(kept)),
  });
  await page.waitForFunction(d => __g.company.C.d.day === d, kept.day);
  check(
    'a campaign: work, pay, damage that lasts, repairs, a new fit, and a file to keep it in',
    first.money > 0 &&
      team === 'Bluey Bilby' &&
      one[1] &&
      paid.money > first.money &&
      paid.done.markings === 'won' &&
      broken.LA === 0 &&
      armless[0] === 0 &&
      !armless[1] &&
      lost[2] === 'Mech down' &&
      after.mechs[0].hp.CT === 0 &&
      wreck.includes('Knocked out') &&
      grounded &&
      left === 'You got out' &&
      free.includes('Nothing to buy') &&
      dear.includes('To buy') &&
      tags > 0 &&
      yours.some(t => t.startsWith('On this mech')) &&
      yours.some(t => t.startsWith('Not yours')) &&
      spare > 0 &&
      shelf[0] &&
      shelf[1] &&
      stays &&
      cancelled.money === before.money &&
      cancelled.mechs[0].fit === before.mechs[0].fit &&
      pair.join() === 'flare,c:ams,false' &&
      fitted.money < before.money &&
      Object.keys(fitted.store).length > 0 &&
      kept.money === fitted.money &&
      fresh.day === 1 &&
      wipe.every(Boolean) &&
      intro.join() === '1,6,Get to work,false' &&
      !errors.length,
    errors[0] ||
      JSON.stringify([
        team,
        one,
        paid.money,
        broken,
        armless,
        lost,
        grounded,
        left,
        free,
        dear,
        yours,
        spare,
        shelf,
        tags,
        stays,
        pair,
        before.money,
        fitted.money,
        fitted.store,
        fresh.day,
        wipe,
        intro,
      ]),
  );
  // the rest of it, place after place
  await page.evaluate(() => {
    const { C } = __g.company;
    C.d.money = 9000;
    __g.company.save();
  });
  const went = [];
  let seen = 0;
  for (let i = 0; i < 24; i++) {
    const d = await state();
    if (d.over) break;
    await listen();
    await act('page:mechs');
    await page.evaluate(() => __g.company.C.d.mechs.forEach(__g.company.mend));
    await act('page:work');
    const { id, place } = await page.evaluate(() => {
      const m = __g.company.offers()[0];
      return { id: m.id, place: m.place };
    });
    await act(`job:${id}`);
    await act(`take:${id}`);
    await answer();
    if (await page.$('[data-act="told"]')) await act('told');
    if (await page.$('[data-act="travel"]')) {
      await act('travel');
      await page.waitForFunction(p => window.__ready && __g.MAP.id === p, place, { timeout: 90000 });
    }
    await act('launch');
    const [mode, won] = await fight('won');
    if (mode !== 'end') throw new Error(`${id} never ends`);
    went.push(`${id} ${place}${won ? '' : ' LOST'}`);
    // finding Sunny is a film, and over it nothing else can be pressed
    if (await page.isVisible('#film')) {
      seen++;
      await page.keyboard.press('Escape');
    }
    await page.click('#tobase');
    await act('looked');
    await answer();
    await act('on');
  }
  const end = await state();
  await page.screenshot({ path: new URL('campaign-end.png', shots).pathname });
  const title = await page.textContent('#bbody h3');
  const { STORY } = await import('../src/paper.js'),
    at = await page.evaluate(() =>
      ['chair:river', 'chairs>=4', 'chairs>=5', 'sat', 'raided', 'turned'].filter(__g.company.has),
    );
  // and out again: the start screen is as it was
  await page.click('#bleave');
  const out = await page.evaluate(() => [
    __g.HG.kind,
    document.getElementById('start').hidden,
    __g.company.C.on,
  ]);
  check(
    'the campaign can be played to its end, in every place',
    end.over &&
      // all but the first, which is behind you, and the one for those who take the desk
      went.length === STORY.missions.length - 2 &&
      scenes.join() === STORY.scenes.map(q => q.id).join() &&
      ['chair:river', 'chairs>=4', 'sat'].every(f => at.includes(f)) &&
      seen === 1 &&
      !went.some(w => w.includes('LOST')) &&
      title.length > 3 &&
      out.join() === 'frilled,false,false' &&
      !errors.length,
    errors[0] || JSON.stringify([went, scenes, title, at, end.flags, end.money, out]),
  );
  // no words missing: everybody who talks exists, and so does every mission that is waited for
  const ids = STORY.missions.map(m => m.id),
    // lines are [who, words, if], and between them stand questions, claims, payments and the chairs
    strangers = (l, where) =>
      l
        .flatMap(q => (Array.isArray(q) ? [q] : q.ask ? q.ask.map(a => a[2]) : []))
        // the pilots of the factions come from factions.js
        .filter(q => q && !STORY.people[q[0]] && !STORY.factions[q[0].replace(/Ace$/, '')])
        .map(q => `${where}: ${q[0]}`),
    odd = STORY.missions.flatMap(m => [
      ...(m.after || []).filter(a => !ids.includes(a)),
      ...['talk', 'won', 'lost'].flatMap(k => strangers(m[k], `${m.id} ${k}`)),
      ...[m, ...(m.either || [])].flatMap(q =>
        Object.entries(q.with?.says ?? {}).flatMap(([k, l]) => strangers(l, `${m.id} ${k}`)),
      ),
      ...(m.either || []).flatMap(q => ['talk', 'won', 'lost'].flatMap(k => strangers(q[k] ?? [], m.id))),
      // what is saved can't hold a function
      ...(JSON.stringify(m.with ?? {}).length < 3 && m.with ? [`${m.id}: with`] : []),
    ]);
  for (const q of STORY.scenes) {
    if (!ids.includes(q.after)) odd.push(`${q.id}: ${q.after}`);
    odd.push(...strangers(q.talk, q.id));
  }
  // every page of talk has a picture and a line on it, every ending a picture, and everybody who talks a face for each mood
  const drawn = (dir, k) => fs.existsSync(new URL(`../assets/${dir}/${k}.webp`, import.meta.url)),
    pages = [
      ...STORY.missions.flatMap(m =>
        ['talk', 'won', 'lost']
          .filter(k => m[k])
          .map(k => [m.id, k, `${m.id}-${k === 'talk' ? 'before' : k}`, m[k]]),
      ),
      ...STORY.scenes.map(q => [q.id, 'scene', `town-${q.id}`, q.talk]),
    ],
    talks = l => l.flatMap(q => (Array.isArray(q) ? [q] : (q.ask?.map(a => a[2]) ?? []))).filter(Boolean);
  for (const [id, k, pic, l] of pages) {
    if (!STORY.captions[id]?.[k]) odd.push(`${id} ${k}: no line on the picture`);
    if (!drawn('comic', pic)) odd.push(`${pic}: no picture`);
    for (const [who, text, o] of talks(l)) {
      const f = who === 'oldhand' ? 'nan' : who;
      // Unit Nine has none
      if (f !== 'nine' && !['plain', 'glad', 'low', 'sharp'].every(q => drawn('faces', `${f}-${q}`)))
        odd.push(`${who}: no face`);
      if (o?.mood && !['plain', 'glad', 'low', 'sharp'].includes(o.mood)) odd.push(`${text}: ${o.mood}`);
    }
  }
  for (const q of STORY.endings) if (!drawn('comic', q.pic)) odd.push(`${q.n}: no picture`);
  // every condition is about something that can happen
  const sets = new Set([
      'pumps',
      'raided',
      'turned',
      'atDoor',
      'harm',
      'burnt',
      'tanksWhole',
      'tanksBurnt',
      'leaked',
      'bought',
    ]),
    asks = new Set();
  JSON.stringify(STORY, (k, v) => {
    if (k === 'if' || k === 'never' || k === 'settled')
      for (const f of [v].flat())
        for (const q of typeof f === 'string' ? f.split('|') : [])
          asks.add(q.replace(/^!/, '').replace(/(>=|<).*/, ''));
    if (k === 'sets' || k === 'flags') {
      const add = o => {
        for (const [a, b] of Object.entries(o)) b && typeof b === 'object' ? add(b) : sets.add(a);
      };
      if (typeof v === 'string') sets.add(v);
      else add(v);
    }
    if (k === 'ask') for (const a of v) for (const f in a[1]) sets.add(f);
    return v;
  });
  for (const f of asks) {
    const known =
      sets.has(f) ||
      f === 'chairs' ||
      (f.startsWith('chair:') && STORY.chairs[f.slice(6)]) ||
      [
        [ids, 'Met|Won|Lost'],
        [Object.keys(STORY.rivals), 'Met|Down|Spared|Chased'],
        [Object.keys(STORY.claims), 'Kept|Cashed|Sold'],
      ].some(([l, e]) => l.some(id => new RegExp(`^${id}(${e})$`).test(f)));
    if (!known) odd.push(`nothing sets ${f}`);
  }
  for (const m of STORY.missions)
    for (const q of [...(m.rivals || []), ...(m.guests || [])])
      if (!STORY.rivals[q.id] || !STORY.people[q.id]) odd.push(`${m.id}: ${q.id}`);
  for (const [id, R] of Object.entries(STORY.rivals))
    for (const k of [
      'first',
      'again',
      'jab',
      'down',
      ...(R.breaks ? ['breaks', ...(R.by ? [] : ['spared', 'chased'])] : []),
    ])
      if (!R.lines[k]) odd.push(`${id} has no ${k}`);
  // everything with a number has words, and the other way round
  const B = await import('../src/balance.js'),
    H = STORY.helpers;
  for (const [a, b] of [
    [B.DEAL.kinds, H.sunny.clauses],
    [B.SPY, H.wren.asks],
    [B.LAB, H.priya.things],
  ])
    if (Object.keys(a).sort().join() !== Object.keys(b).sort().join()) odd.push(Object.keys(a).join());
  // every line has its voice: tools/voice/cast.py records what is missing
  const { CAST } = await import('../src/cast-bank.js'),
    { execFileSync } = await import('node:child_process'),
    said = JSON.parse(execFileSync('node', [new URL('../tools/voice/cast.mjs', import.meta.url).pathname])),
    mute = said.filter(q => !CAST[q.join('|')]);
  check('everybody in the story has a voice', !mute.length, mute.slice(0, 3).join(' | '));
  check('the story holds together', !odd.length, odd.join());
};

/* ---------- quirks: what is special about a mech and about a pilot ---------- */
const quirks = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  // everybody has one good thing and one bad, and the lists say nothing the game doesn't know
  const lists = await page.evaluate(() => {
    const g = __g,
      { WHEN, quirkOf } = g.traits,
      all = [...g.STORY.crew, ...g.STORY.recruits],
      whens = l => l.map(q => q[2]?.split(':')[0]).filter(w => w && !WHEN[w]);
    return {
      mechs: Object.keys(g.KIND).filter(
        k => (g.KIND[k].mine || g.KIND[k].as) && !(quirkOf(k)?.good && quirkOf(k)?.bad),
      ),
      pilots: [
        all.length,
        all.filter(p => !(g.quirks.temper(p).good && g.quirks.temper(p).bad)).map(p => p.n),
      ],
      odd: [
        ...g.MINE.flatMap(k => whens(quirkOf(k).do)),
        ...all.flatMap(p => [...whens(g.quirks.temper(p).do), ...whens(g.quirks.temper(p).aura?.do ?? [])]),
      ],
      faces: all.filter(p => !document.createElement('template')).length,
    };
  });
  check(
    'every mech and all 31 pilots have something good and something bad about them',
    !lists.mechs.length && lists.pilots[0] === 31 && !lists.pilots[1].length && !lists.odd.length,
    JSON.stringify(lists),
  );
  // what they do in a fight, one at a time
  const does = await page.evaluate(() => {
    const g = __g,
      { trait, giveTraits } = g.traits,
      r = n => +n.toFixed(3);
    document.getElementById('go').click();
    g.step(1 / 30);
    const ride = k => {
        g.HG.kind = k;
        g.setMech();
        return g.me;
      },
      foe = g.send('goanna', g.me.p.x, g.me.p.z - 50),
      hit = (k, sec, turn) => {
        const m = ride(k);
        foe.p.set(m.p.x, m.p.y, m.p.z - 50);
        m.yaw = turn;
        const was = m.hp[sec];
        g.hurt(m, sec, 10, foe);
        return was - m.hp[sec];
      },
      out = {
        leg: r(hit('wren', 'LL', 0) / hit('kangaroo', 'LL', 0)),
        back: r(hit('blackrock', 'CT', Math.PI) / hit('blackrock', 'CT', 0)),
      };
    let m = ride('quoll');
    out.near = ['near', 'far'].map((q, i) => {
      foe.p.set(m.p.x, m.p.y, m.p.z - [40, 260][i]);
      return trait(m, 'dmg', { o: foe });
    });
    m = ride('cockatoo');
    out.gun = [trait(m, 'load', { w: 'cannon' }), trait(m, 'load', { w: 'laser' })];
    // somebody else's doing ends with them
    giveTraits(m, [['stray', 0.9]], foe, 100);
    foe.p.set(m.p.x, m.p.y, m.p.z - 50);
    out.with = [trait(m, 'stray')];
    foe.p.z -= 200;
    out.with.push(trait(m, 'stray'));
    // spines
    m = ride('echidna2');
    out.spines = g.traits.traits(m, 'thorns');
    // the last of its luck
    m = ride('bilby');
    m.lucky = true;
    g.hurt(m, 'CT', m.hp.CT * 1.5, foe);
    out.lucky = [m.alive];
    g.hurt(m, 'CT', 1e4, foe);
    out.lucky.push(m.alive);
    return out;
  });
  check(
    'quirks change what a hit does by where it lands, how far off it came from and with what',
    does.leg === 1.2 &&
      does.back === 1.471 &&
      does.near.join() === '1.15,0.85' &&
      does.gun.join() === '0.9,1' &&
      does.with.join() === '0.9,1' &&
      does.spines === 0.2 &&
      does.lucky.join() === 'true,false',
    JSON.stringify(does),
  );
  await page.close();

  // in a campaign: who won't come, what a fight leaves behind, and what Dot can do about it
  const camp = await open({ url: `${url}#sydney` }),
    P = camp.page,
    press = a => P.click(`[data-act="${a}"]`);
  await P.evaluate(() => document.getElementById('camp').click());
  await press('new');
  await P.click('#iskip');
  const life = await P.evaluate(() => {
    const g = __g,
      { C } = g.company,
      Q = g.quirks,
      who = n => C.d.pilots.find(p => p.name === n),
      hire = n => {
        C.d.recruits = [n];
        g.crew.hire(g.STORY.recruits.find(p => p.n === n));
        return who(n);
      },
      quiet = f => {
        g.rig(() => 0.1);
        try {
          return f();
        } finally {
          g.rig();
        }
      };
    C.d.money = 9000;
    const merle = hire('Merle'),
      lin = hire('Lin'),
      stan = hire('Old Stan');
    C.d.day = 4;
    const off = [!!Q.unwilling(merle, null)];
    C.d.day = 5;
    off.push(!!Q.unwilling(merle, null));
    C.d.standing.rust = -30;
    off.push(!!Q.unwilling(lin, { by: 'rust' }), !!Q.unwilling(lin, { by: 'port' }));
    // what a fight leaves behind: shot down by somebody with a name, three times over
    const kez = who('Kez'),
      bluey = who('Bluey'),
      down = { p: kez, what: 'out', down: true, by: { rival: { id: 'boyd', n: 'Boyd Marsh' } }, left: 0 },
      fine = { p: bluey, what: null, down: false, left: 0.9 },
      fight = (team, won = true, beaten = []) =>
        quiet(() => Q.afterwards(team, { won, how: won ? 'won' : 'lost', night: false, giants: 0, beaten }));
    const news = [
      fight([down, fine])
        .map(q => q.join(': '))
        .join(),
    ];
    for (let i = 0; i < 4; i++) fight([fine]);
    news.push(bluey.earned.map(q => q.k).join());
    fight([fine], false);
    news.push(bluey.earned.map(q => q.k).join());
    fight([{ ...down, down: false }], true, ['boyd']);
    news.push(kez.earned.map(q => q.k + q.left).join());
    // a mech out of a wreck, and what it costs to put right
    const m = C.d.mechs[1];
    for (const s in m.hp) m.hp[s] = 0;
    const said = quiet(() => g.company.mend(m)),
      cost = Q.fixing(m, m.own?.[0]),
      had = C.d.money;
    const shop = [said, m.own?.length, Q.fix(m, m.own?.[0]), had - C.d.money === cost, m.own.length];
    C.d.mechs[2].own = ['sight'];
    stan.in = true;
    return { off, news, shop, mend: g.company.mending(m) };
  });
  check(
    'Merle has Thursdays off, and Lin is picky about who pays',
    life.off.join() === 'true,false,true,false',
    JSON.stringify(life.off),
  );
  check(
    'a fight leaves its mark on a pilot: a grudge, a shake, too much of a good thing',
    life.news.join('|') === 'Kez: Grudge,Kez: Shaken|over||shaken2',
    JSON.stringify(life.news),
  );
  check(
    'a mech that was a wreck may never be the same, and Dot can put it right',
    typeof life.shop[0] === 'string' && life.shop.slice(1).join() === '1,true,true,0',
    JSON.stringify(life.shop),
  );
  // on the pages
  await press('page:crew');
  await P.evaluate(() => {
    const { C } = __g.company;
    document.querySelector(`[data-act="mate:${C.d.pilots.find(p => p.name === 'Kez').id}"]`).click();
  });
  const words = await P.textContent('.bench.file');
  await P.screenshot({ path: new URL('quirks-crew.png', shots).pathname });
  await press('page:mechs');
  await P.evaluate(() => document.querySelector(`[data-act="mech:${__g.company.C.d.mechs[2].id}"]`).click());
  const mech = await P.textContent('.bench');
  await P.screenshot({ path: new URL('quirks-mech.png', shots).pathname });
  check(
    'the Crew and Mechs pages say what is good and bad about them',
    words.includes('Hits do 12% less') &&
      words.includes('Shaken') &&
      mech.includes('Crooked sight') &&
      mech.includes('Fix it'),
    words.slice(0, 300) + mech.slice(0, 300),
  );
  // and into a fight, everybody with theirs
  const out = await P.evaluate(() => {
    const g = __g,
      c = g.company,
      { C } = c;
    c.take(c.offers()[0]);
    C.d.told = true;
    C.d.day = 5;
    while (C.d.mechs.length < 4) c.addMech('quoll');
    const ids = C.d.mechs.filter(m => m.hp.CT > 0).map(m => m.id);
    C.d.mine = ids[0];
    for (const m of C.d.mechs) delete m.until;
    C.d.pilots.forEach(p => Object.assign(p, { in: false, mech: null }));
    ['Merle', 'Old Stan'].forEach((n, i) =>
      Object.assign(
        C.d.pilots.find(p => p.name === n),
        { in: true, mech: ids[i + 1] },
      ),
    );
    c.launch();
    const aura = [
      g.me.traits.stray?.some(q => q.by),
      g.mates.map(q => !!q.m.traits.dmg?.some(t => t.by)),
    ].join();
    for (let i = 0; i < 60; i++) g.step(1 / 30);
    g.S.won = true;
    const R = c.debrief('won');
    return [
      aura,
      R.won,
      Array.isArray(R.quirks),
      g.crew.wellness(C.d.pilots.find(p => p.name === 'Old Stan')),
    ];
  });
  check(
    'they bring all of it into a fight, and Old Stan has a lie-down afterwards',
    out.join() === 'true,true,true,true,true,off',
    JSON.stringify(out),
  );
  check('quirks: no errors', !errors.length && !camp.errors.length, errors[0] || camp.errors[0]);
};

/* ---------- pilots who want some days off ---------- */
// a campaign with one life: no file, no second try, and no way out of a fight by closing the game
const oneLife = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  await page.evaluate(() => document.getElementById('camp').click());
  await page.check('[name=once]');
  await act('new');
  await page.click('#iskip');
  const before = await page.evaluate(() => {
    const g = __g,
      { C, launch } = g.company;
    C.d.money = 500;
    Object.assign((C.d.going = { id: 'x', n: 'A quiet look round', place: 'sydney' }), {
      kind: 'waves',
      job: true,
      days: 1,
      pay: 10,
      with: { waves: [] },
      says: {},
    });
    const o = { once: C.d.once };
    launch();
    g.S.mode = 'play';
    g.S.next = 1e9;
    g.hurt(g.me, 'LA', g.me.max.LA * 0.6);
    const m = g.mates[0]?.m;
    if (m) g.hurt(m, 'CT', 1e9);
    for (let i = 0; i < 120; i++) g.step(1 / 30);
    o.out = C.d.going.out?.length;
    o.mates = g.mates.length;
    return o;
  });
  // the game is closed, and opened again
  await page.reload();
  await page.waitForFunction('window.__ready');
  await page.evaluate(() => document.getElementById('camp').click());
  const words = await page.textContent('#bbody');
  await page.screenshot({ path: new URL('one-life.png', shots).pathname });
  await act('launch');
  const after = await page.evaluate(() => {
    __g.step(1 / 30);
    const { C } = __g.company,
      R = C.d.result;
    return {
      how: R?.how,
      la: C.d.mechs.find(m => m.id === C.d.mine).hp.LA,
      down: R?.squad.slice(1).map(q => q.alive ?? null),
      going: C.d.going,
      crew: R?.crew.map(q => q.what),
      wreck: R?.mechs.slice(1).map(q => q.wreck),
    };
  });
  check(
    'with one life, closing the game in a fight loses it, and everybody is as they were',
    before.once === 1 &&
      before.out === before.mates + 1 &&
      /left in the middle/.test(words) &&
      after.how === 'lost' &&
      Math.abs(after.la - 0.4) < 0.1 &&
      !after.going &&
      after.wreck.every(Boolean),
    JSON.stringify({ before, after }),
  );
  await page.click('#tobase');
  const pages = await page.evaluate(() => {
    const g = __g,
      { C } = g.company,
      has = a => !!document.querySelector(`#base [data-act="${a}"]`),
      o = {};
    C.d.result = null;
    g.openBase();
    document.querySelector('[data-act="page:books"]').click();
    document.querySelector('[data-act="pick:books:safe"]')?.click();
    o.books = [has('file'), has('open'), /one life/.test(document.getElementById('bbody').textContent)];
    document.querySelector('[data-act="page:work"]').click();
    C.d.over = true;
    g.openBase();
    o.end = [has('rewind'), has('again'), /in one life/.test(document.getElementById('bbody').textContent)];
    return o;
  });
  check(
    'it has no file to go back to, and no second try at the end',
    pages.books.join() === 'false,false,true' && pages.end.join() === 'false,true,true',
    JSON.stringify(pages),
  );
  check('one life: no errors', !errors.length, errors.join('\n'));
  await page.close();
};

// somebody with a name fights you alone, and whoever wins keeps the other's mech
const duel = async () => {
  const { page, errors } = await open({ url: `${url}#outback` }),
    act = a => page.click(`[data-act="${a}"]`);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  const offer = await page.evaluate(() => {
    const g = __g,
      { C, chores } = g.company,
      { d } = C;
    for (const q of g.STORY.scenes) (d.scenes ??= {})[q.id] = 1;
    for (const m of g.STORY.missions.filter(m => m.act === 1)) d.done[m.id] = 'won';
    d.flags.chosen = 1;
    d.money = 2000;
    const o = { none: !chores('outback').some(j => j.dare) };
    // nobody you haven't met asks
    for (let i = 0; i < 20; i++) g.company.pass(1);
    o.strangers = !chores('outback').some(j => j.dare);
    d.rivals = { halloran: { met: 1, last: 'again' } };
    for (let i = 0; i < 20 && !chores('outback').some(j => j.dare); i++) g.company.pass(1);
    d.dare.place = 'outback';
    d.mine = d.mechs.find(m => m.loan).id;
    g.openBase();
    const j = chores('outback').find(q => q.dare);
    o.job = [j?.dare, j?.kind];
    document.querySelector('.pin[data-act="job:dare"]').click();
    o.says = document.querySelector('.bench.job').innerText;
    return o;
  });
  await page.screenshot({ path: new URL('duel-offer.png', shots).pathname });
  await act('chore:dare');
  const loan = [await page.isDisabled('[data-act=launch]'), await page.textContent('.terms .off')];
  const fight = await page.evaluate(() => {
    const g = __g,
      { C } = g.company,
      { d } = C,
      m = d.mechs.find(m => !m.loan);
    d.mine = m.id;
    d.pilots.forEach(p => p.mech === m.id && (p.mech = null));
    window.was = d.mechs.length;
    g.openBase();
    document.querySelector('[data-act=launch]').click();
    for (let i = 0; i < 60; i++) {
      g.step(1 / 30);
      Object.assign(g.me.hp, g.me.max);
    }
    const f = g.mechs.filter(q => q !== g.me),
      o = { foes: f.map(q => q.kind), far: Math.round(f[0].p.distanceTo(g.me.p)), help: g.call('shells') };
    o.alone = g.mates.length;
    g.S.cock = false;
    g.draw();
    return o;
  });
  await page.screenshot({ path: new URL('duel.png', shots).pathname });
  const won = await page.evaluate(() => {
    const g = __g,
      { d } = g.company.C,
      f = g.mechs.find(q => q !== g.me);
    // down to nearly nothing, but not scrap
    for (const s in f.hp) f.hp[s] = f.max[s] * 0.2;
    for (let i = 0; i < 300 && g.S.mode === 'play'; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.step(1 / 30);
    }
    const R = d.result,
      got = d.mechs.at(-1);
    return {
      how: R?.how,
      alive: f.alive,
      n: d.mechs.length - was,
      k: got.k,
      hp: got.hp.CT,
      dare: R?.dare,
      salvage: R?.salvage,
      beaten: d.rivals.halloran.beaten,
      flags: Object.keys(d.flags).filter(k => /halloran/.test(k)),
    };
  });
  await page.click('#tobase');
  await page.evaluate(() => document.querySelector('[data-act=looked]')?.click());
  await page.screenshot({ path: new URL('duel-won.png', shots).pathname });
  // and the other way round, and back again
  const lost = await page.evaluate(() => {
    const g = __g,
      { d } = g.company.C,
      fight = (won, mine) => {
        d.result = null;
        d.mine = mine.id;
        Object.assign(mine.hp, Object.fromEntries(Object.keys(mine.hp).map(s => [s, 1])));
        mine.until = 0;
        d.dare = { id: 'sparrow', place: 'outback', until: d.day + 5 };
        g.company.take(g.company.chores('outback').find(j => j.dare));
        g.company.launch();
        g.S.mode = 'play';
        for (let i = 0; i < 30; i++) g.step(1 / 30);
        const f = g.mechs.find(q => q !== g.me),
          k = f.kind;
        if (won) for (const s in f.hp) f.hp[s] = f.max[s] * 0.2;
        else g.hurt(g.me, 'CT', 1e9);
        for (let i = 0; i < 300 && g.S.mode === 'play'; i++) g.step(1 / 30);
        return k;
      };
    d.rivals.sparrow = { met: 2, last: 'again' };
    const m = d.mechs.find(q => !q.loan),
      n = d.mechs.length;
    m.n = 'Old Faithful';
    m.kills = 9;
    fight(false, m);
    const o = {
      less: n - d.mechs.length,
      gone: !d.mechs.includes(m),
      took: d.rivals.sparrow.took?.n,
      how: d.result.how,
    };
    o.drives =
      fight(
        true,
        d.mechs.find(q => !q.loan),
      ) === m.k;
    const back = d.mechs.at(-1);
    o.back = [back.n, back.kills];
    o.took2 = !!d.rivals.sparrow.took;
    return o;
  });
  check(
    'somebody you have met offers a duel, and it has to be fought in a mech of your own',
    offer.none &&
      offer.strangers &&
      offer.job.join() === 'halloran,duel' &&
      /A mech/.test(offer.says) &&
      /Win, and their/.test(offer.says) &&
      loan[0] &&
      /on loan/.test(loan[1]),
    JSON.stringify([offer, loan]),
  );
  check(
    'it is one against one, with no help, and the winner gets the other’s mech as the fight left it',
    fight.foes.length === 1 &&
      fight.far > 150 &&
      !fight.help &&
      !fight.alone &&
      won.how === 'won' &&
      won.alive &&
      won.n === 1 &&
      won.hp > 0.05 &&
      won.hp < 0.4 &&
      won.beaten &&
      !won.salvage &&
      !won.flags.length,
    JSON.stringify([fight, won]),
  );
  check(
    'the loser’s mech is gone, until it is won back with its name and its tally',
    lost.less === 1 &&
      lost.gone &&
      lost.took === 'Old Faithful' &&
      lost.how === 'lost' &&
      lost.drives &&
      lost.back.join() === 'Old Faithful,9' &&
      !lost.took2,
    JSON.stringify(lost),
  );
  check('duel: no errors', !errors.length, errors.join('\n'));
  await page.close();
};

// Holsworthy: the range, two drills against the clock, and a mock fight. Nothing is broken, and nothing costs anything
const practice = async () => {
  const { page, errors } = await open({ url: `${url}#range` }),
    act = a => page.evaluate(a => document.querySelector(`[data-act="${a}"]`).click(), a),
    go = kind =>
      page.evaluate(kind => {
        __g.toHangar();
        __g.WANT.mission = kind;
        document.getElementById('go').click();
        __g.S.cock = false;
      }, kind);
  await page.evaluate(() => {
    // shoots at whatever stands nearest, from close by if `near`
    window.fire = (g, secs, near) => {
      const { me } = g;
      for (let i = 0; i < secs * 30 && g.S.mode === 'play'; i++) {
        const t = g.mechs
          .filter(m => m !== me && m.alive && !m.ally && !m.beat)
          .sort((a, b) => a.p.distanceTo(me.p) - b.p.distanceTo(me.p))[0];
        if (t) {
          if (near) me.p.set(t.p.x, g.terrain(t.p.x, t.p.z + 13), t.p.z + 13);
          const d = t.hs[0].w.clone().sub(g.cam.position);
          g.aim.y = me.ty = me.yaw = Math.atan2(-d.x, -d.z);
          g.aim.p = Math.atan2(d.y, Math.hypot(d.x, d.z));
          g.keys.KeyF = g.keys.KeyE = 1;
        }
        me.heat = 0;
        g.step(1 / 30);
      }
      g.keys.KeyF = g.keys.KeyE = 0;
    };
  });
  await go('shoot');
  const range = await page.evaluate(() => {
    const g = __g,
      out = {};
    g.step(1 / 30);
    const l = g.mechs.filter(m => m !== g.me);
    out.far = l.map(m => Math.round(m.p.distanceTo(g.me.p)));
    fire(g, 30);
    const p = l.map(m => m.p.clone());
    out.still = l.every((m, i) => !m.alive || m.p.distanceTo(p[i]) < 0.1);
    out.safe = g.me.hp.CT === g.me.max.CT;
    out.help = g.call('shells');
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('range-shoot.png', shots).pathname });
  const shoot = await page.evaluate(() => {
    const g = __g,
      out = {};
    // one falls, and another is put up in its place
    const t = g.mechs.find(m => m !== g.me && m.alive);
    g.hurt(t, 'CT', 1e9);
    for (let i = 0; i < 30 * 6; i++) g.step(1 / 30);
    out.again = g.mechs.filter(m => m !== g.me && m.alive).length;
    out.aims = document.getElementById('goals')?.innerText;
    g.callEvac();
    for (let i = 0; i < 10; i++) g.step(1 / 30);
    out.end = `${g.S.mode}: ${document.getElementById('et').textContent}`;
    return out;
  });
  const drill = {};
  for (const kind of ['drill', 'village']) {
    await go(kind);
    drill[kind] = await page.evaluate(() => {
      const g = __g;
      for (let i = 0; i < 150; i++) g.step(1 / 30);
      const some = g.mechs.filter(m => m !== g.me).length;
      // none of them inside a wall
      const stuck = g.mechs.filter(
        m =>
          m !== g.me &&
          g.solids.some(
            s =>
              Math.abs((m.p.x - s.x) * s.c - (m.p.z - s.z) * s.s) < s.w + 3 &&
              Math.abs((m.p.x - s.x) * s.s + (m.p.z - s.z) * s.c) < s.d + 3,
          ),
      ).length;
      g.draw();
      return { some, stuck };
    });
    await page.screenshot({ path: new URL(`range-${kind}.png`, shots).pathname });
    Object.assign(
      drill[kind],
      await page.evaluate(() => {
        const g = __g;
        fire(g, 200, true);
        return {
          end: `${g.S.mode}: ${document.getElementById('et').textContent}`,
          t: +g.S.practised?.t.toFixed(1),
          tale: document.getElementById('res').textContent,
        };
      }),
    );
  }
  // in the campaign: a pin on the map, a page, and nothing to pay
  await page.evaluate(() => {
    __g.toHangar();
    document.getElementById('camp').click();
  });
  await act('new');
  await page.click('#iskip');
  await page.evaluate(() => {
    const { d } = __g.company.C;
    d.told = true;
    for (const q of __g.STORY.scenes) (d.scenes ??= {})[q.id] = 1;
    __g.openBase();
    document.querySelector('.pin[data-act="job:range-shoot"]').click();
  });
  const offer = await page.evaluate(() => document.querySelector('.bench.job').innerText);
  check(
    'a trip to the range takes no days, on the map as well as on the card',
    await page.evaluate(
      () =>
        !document.querySelector('.atlas .far') &&
        /No days at all/.test(document.querySelector('#bbody').innerText),
    ),
  );
  await page.screenshot({ path: new URL('range-offer.png', shots).pathname });
  await act('job:range-mock');
  await act('practise:mock');
  const mock = await page.evaluate(() => {
    const g = __g,
      { C, launch } = g.company,
      { d } = C,
      out = { money: d.money, day: d.day };
    // with nobody to spare there is no fight
    const all = d.mechs;
    d.mechs = all.slice(0, 1);
    g.openBase();
    out.none = document.querySelector('[data-act=launch]').disabled;
    d.mechs = all;
    g.company.addMech('wombat');
    d.mine = d.mechs[0].id;
    out.xp = [d.pilots[0].xp, g.career.you().xp];
    g.openBase();
    out.who = g.holsworthy.spares().length;
    window.hp = JSON.stringify(d.mechs.map(m => m.hp));
    launch();
    g.S.mode = 'play';
    for (let i = 0; i < 120; i++) g.step(1 / 30);
    const foes = g.mechs.filter(m => m !== g.me && !m.ally);
    out.foes = foes.length;
    g.S.cock = false;
    g.draw();
    // all but done for: they power down, and live
    for (const m of foes) for (const s in m.hp) m.hp[s] = m.max[s] * 0.3;
    for (let i = 0; i < 200 && g.S.mode === 'play'; i++) g.step(1 / 30);
    out.alive = foes.every(m => m.alive && m.beat);
    return out;
  });
  await page.screenshot({ path: new URL('range-mock.png', shots).pathname });
  await page.click('#tobase');
  const after = await page.evaluate(() => {
    const g = __g,
      { d } = g.company.C;
    return {
      how: d.result?.how,
      days: d.day,
      hp: JSON.stringify(d.mechs.map(m => m.hp)) === hp,
      xp: [d.pilots[0].xp, g.career.you().xp],
      text: document.querySelector('#bbody').innerText,
      spent: d.money,
      costs: g.company.costs(),
    };
  });
  await page.screenshot({ path: new URL('range-after.png', shots).pathname });
  // a drill under Nan's time is worth something, once
  const nan = await page.evaluate(() => {
    const g = __g,
      { d } = g.company.C,
      run = t => {
        d.result = null;
        g.company.take(g.holsworthy.practices().find(m => m.kind === 'drill'));
        g.S.practised = { t };
        const was = g.career.you().xp;
        g.company.debrief('won');
        return g.career.you().xp - was;
      };
    return [run(90), run(25), run(20), d.best.drill.t, d.day];
  });
  check(
    'on the range there is a target at every distance, none of them shoots, and one that falls is replaced',
    range.far.join() === [150, 300, 450, 600, 800].map((d, i) => range.far[i]).join() &&
      range.far.every((d, i) => Math.abs(d - [150, 300, 450, 600, 800][i]) < 8) &&
      range.still &&
      range.safe &&
      !range.help &&
      shoot.again === 5 &&
      shoot.end === 'end: Enough for today',
    JSON.stringify([range, shoot]),
  );
  check(
    'both drills can be finished, and the clock is read out',
    drill.drill.some === 1 &&
      drill.village.some === 8 &&
      !drill.village.stuck &&
      drill.drill.end === 'end: All five down' &&
      drill.village.end === 'end: All eight down' &&
      /in \d+\.\d s/.test(drill.drill.tale),
    JSON.stringify(drill),
  );
  check(
    'a mock fight is against your own spare mechs, takes a day, teaches a little and breaks nothing',
    /No days at all/.test(offer) &&
      mock.none &&
      mock.who > 0 &&
      mock.foes === mock.who &&
      mock.alive &&
      after.how === 'won' &&
      after.days === mock.day + 1 &&
      after.hp &&
      after.xp[1] - mock.xp[1] === 20 &&
      /Nan Kelleher/.test(after.text) &&
      after.spent === mock.money - Math.round(after.costs),
    JSON.stringify([offer, mock, after]),
  );
  check(
    'beating Nan’s time is worth something once, and takes no days',
    nan.slice(0, 3).join() === '0,30,0' && nan[3] === 20 && nan[4] === after.days,
    nan.join(),
  );
  check('practice: no errors', !errors.length, errors.join('\n'));
  await page.close();
};
const scars = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  const r = await page.evaluate(() => {
    const g = __g,
      { C, debrief, mend, buy } = g.company,
      out = {},
      plates = m => {
        let n = 0;
        m.root.traverse(o => (n += !!o.userData.scar));
        return n;
      },
      mine = () => C.d.mechs.find(m => m.id === C.d.mine) ?? C.d.mechs[0];
    C.d.money = 5000;
    out.names = [new Set(C.d.mechs.map(m => m.n)).size === C.d.mechs.length, !!mine().n];
    const go = () => {
      C.d.going = {
        id: 'x',
        n: 'x',
        kind: 'waves',
        job: true,
        days: 1,
        pay: 10,
        place: 'sydney',
        with: { waves: [] },
      };
      g.company.launch();
      g.S.mode = 'play';
    };
    const m = mine();
    m.loan = 0;
    go();
    out.clean = plates(g.me);
    g.hurt(g.me, 'LA', g.me.max.LA * 0.8);
    g.hurt(g.me, 'RL', g.me.max.RL * 0.3);
    g.G1.kills = 7;
    const R = debrief('won');
    out.torn = Object.keys(m.torn ?? {});
    out.report = [R.squad[0].n === m.n, R.squad[0].marks.kills];
    C.d.result = null;
    out.mend = !!mend(m);
    out.scars = (m.scars ?? []).map(q => [q.s, q.at]);
    m.until = 0;
    go();
    // a patch with four bolts, a plate and seven strokes
    out.worn = plates(g.me);
    C.d.going = null;
    out.hp = m.hp.LA;
    m.scars.push(
      { s: 'CT', day: 3, at: 'outback' },
      { s: 'LT', day: 4, at: 'reef' },
      { s: 'LT', day: 9, at: 'reef' },
    );
    m.kills = 13;
    m.fights = 12;
    g.company.stand?.();
    g.toHangar();
    g.openBase();
    return out;
  });
  check(
    'a section nearly shot off is patched for good, and each kill is a stroke on the chest',
    r.clean === 0 &&
      r.torn.join() === 'LA' &&
      r.mend &&
      r.scars.join() === 'LA,sydney' &&
      r.worn === 5 + 8 &&
      r.hp === 1 &&
      r.report.join() === 'true,7',
    JSON.stringify(r),
  );
  await act('page:mechs');
  await page.waitForTimeout(900);
  const id = await page.evaluate(() => {
    const d = __g.company.C.d;
    return d.mine ?? d.mechs[0].id;
  });
  await page.evaluate(id => document.querySelector(`[data-act="mech:${id}"]`).click(), id);
  await page.evaluate(id => document.querySelector(`[data-act="name:${id}"]`).click(), id);
  await page.fill('#nick', 'Old <Mate>');
  await page.press('#nick', 'Enter');
  await page.waitForTimeout(900);
  const s = await page.evaluate(() => [
    __g.company.C.d.mechs.some(m => m.n === 'Old <Mate>'),
    document.querySelector('.bench').innerText.replace(/\s+/g, ' ').slice(0, 260),
    [...document.querySelectorAll('.bots')].some(e => e.innerText.includes('Old <Mate>')),
  ]);
  await page.screenshot({ path: new URL('scars.png', shots).pathname });
  check(
    'every mech has a name, which you can change, and its card says what it has been through',
    r.names.every(Boolean) && s[0] && s[2] && /Old <Mate>.*12 fights, 13 kills.*Patched/.test(s[1]),
    JSON.stringify(s),
  );
  check('scars: no errors', !errors.length, errors.join('\n'));
  await page.close();
};

const storm = place => async () => {
  const wet = place === 'reef',
    { page, errors } = await open({ url: `${url}#${place}` });
  const menu = await page.evaluate(() => {
    document.getElementById('fight')?.click();
    return document.querySelector('[data-weather=storm]')?.title;
  });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      said = () => document.getElementById('note').textContent,
      run = s => {
        for (let i = 0; i < s * 30; i++) {
          g.step(1 / 30);
          g.me.heat = 0;
          g.me.fuel = 1;
        }
      };
    g.toHangar();
    g.SQ.n = 0;
    g.WANT.weather = 'storm';
    document.getElementById('go').click();
    g.S.next = 1e9;
    const F = g.weather.front;
    F.at = 3;
    const fair = g.mySight();
    // how many of a few salvos hit somebody who stands still, 130 metres off
    const salvo = (way, shots = 6) => {
      const f = g.send('koala', g.me.p.x, g.me.p.z, 1);
      f.still = true;
      f.p.copy(g.me.p);
      f.p.x += Math.cos(way) * 130;
      f.p.z += Math.sin(way) * 130;
      f.p.y = g.me.p.y;
      run(0.1);
      let n = 0;
      for (const s in f.hp) f.hp[s] = f.max[s] = 1e5;
      const had = Object.values(f.hp).reduce((a, q) => a + q, 0);
      for (let i = 0; i < shots; i++) {
        g.me.cd = {};
        g.fireW(g.me, 'missile', f.hs[0].w.clone(), f, 1, 0, 'LT');
        run(3.5);
      }
      n = had - Object.values(f.hp).reduce((a, q) => a + q, 0);
      f.alive = false;
      return Math.round(n);
    };
    run(3.2);
    out.coming = [said(), F.i];
    F.t = -1e3;
    // across the wind, and with nothing in the way
    const way = [0, 3.14, 0.3, -0.3, 2.84, 3.44, 0.6, -0.6, 2.5, 3.7, 1, -1, 2.1, 4.1, 1.5, 4.6]
      .map(a => a - F.way)
      .find(a => salvo(a, 1) > 0);
    out.calm = salvo(way);
    F.t = 20;
    run(15);
    out.here = [F.i, +(g.mySight() / fair).toFixed(2), Math.abs(g.gust().x) + Math.abs(g.gust().z) > 0.3];
    out.them = +(g.theirSight() / fair).toFixed(2);
    out.air = [g.weather.cool, g.weather.sway, g.weather.grit].map(v => +v.toFixed(2));
    F.t = 3;
    out.wild = salvo(way);
    const parts = [];
    for (let i = 0; i < 140 && g.weather.front; i++) {
      run(1);
      parts.push(`${g.weather.front?.i}:${Math.round((g.mySight() / fair) * 10)}`);
    }
    out.parts = [...new Set(parts)];
    run(3);
    out.after = [g.weather.front, g.weather.over, g.weather.murk < 0.05, g.mySight() === fair];
    out.felled = g.trees.filter(t => t.down).length;
    out.bow = g.weather.bow > 0 || g.weather.left > 0;
    return out;
  });
  check(
    `${place}: you see the storm coming, it takes your sight and theirs, and then it is suddenly clear`,
    new RegExp(wet ? 'A cyclone coming in from the' : 'A dust storm coming in from the').test(r.coming[0]) &&
      r.here[0] === 0 &&
      r.here[1] < 0.35 &&
      r.here[2] &&
      r.them < 0.4 &&
      r.after.join() === ',,true,true' &&
      menu === `${wet ? 'Cyclone' : 'Dust storm'} on its way`,
    JSON.stringify({ ...r, menu }),
  );
  check(
    `${place}: missiles fly wild in it, most of them but not all`,
    r.calm > 0 && r.wild < r.calm * 0.7,
    `${r.wild} of ${r.calm}`,
  );
  check(
    `${place}: ${wet ? 'its gusts spoil everybody’s aim, and cool' : 'its dust jams guns, and keeps the heat in'}`,
    (wet ? [1.4, 1.6, 0] : [0.7, 1, 0.03]).every((v, i) => Math.abs(v - r.air[i]) < 0.02),
    r.air.join(),
  );
  if (wet)
    check(
      'a cyclone has an eye, takes trees down, and leaves a rainbow',
      r.parts.includes('1:10') && r.parts.includes('2:3') && r.felled > 2 && r.bow,
    );
  const none = await page.evaluate(() => {
    const g = __g;
    return ['sydney', 'forest', 'mountains', 'opal', 'jungle', 'reef', 'outback', 'plain'].map(
      p => g.stormy(p) ?? 0,
    );
  });
  check(
    `${place}: a cyclone only in the far north by the sea, dust only where it is dry`,
    none.slice(0, 4).every(q => !q) && none[4] === 'cyclone' && none[5] === 'cyclone' && none[6] === 'dust',
    none.join(),
  );
  check(`${place}: no errors in a storm`, !errors.length, errors.join('\n'));
  await page.close();
};

const strike = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      said = () => document.getElementById('note').textContent,
      whole = m => Object.values(m.hp).reduce((a, n) => a + n, 0),
      go = kind => {
        g.toHangar();
        g.SQ.n = 0;
        g.HG.kind = kind;
        g.setMech();
        document.getElementById('go').click();
        g.S.next = 1e9;
      },
      // one that stands still, straight ahead
      dummy = (kind, d) => {
        const f = g.send(kind, g.me.p.x, g.me.p.z, 1);
        f.still = true;
        f.p.copy(g.me.p);
        f.p.x -= Math.sin(g.me.yaw) * d;
        f.p.z -= Math.cos(g.me.yaw) * d;
        return f;
      },
      run = n => {
        for (let i = 0; i < n; i++) g.step(1 / 60);
      },
      // walk, jump for so long, and come down
      jump = (kind, d) => {
        const f = dummy(kind, d),
          had = whole(f);
        g.me.fuel = 1;
        g.keys.KeyW = true;
        run(30);
        g.keys.Space = true;
        run(36);
        g.keys.Space = false;
        let far = 0;
        for (let i = 0; i < 200 && g.me.air; i++) {
          if (g.me.boots && f.still) Object.assign(f, { still: false, K: { ...f.K, spd: 0.01, jv: 0 } });
          g.step(1 / 60);
          if (f.shove) far = Math.max(far, Math.hypot(f.shove.x, f.shove.z));
        }
        g.keys.KeyW = false;
        const l = [Math.round(had - whole(f)), Math.round(far)];
        f.alive = false;
        run(180);
        return l;
      },
      walk = (kind, d, n = 400) => {
        const f = dummy(kind, d),
          had = [whole(f), whole(g.me)];
        g.keys.KeyW = true;
        run(n);
        g.keys.KeyW = false;
        const l = [Math.round(had[0] - whole(f)), Math.round(had[1] - whole(g.me))];
        f.alive = false;
        run(180);
        return l;
      };
    go('kangaroo');
    out.kick = jump('dingo', 40);
    out.said = said();
    out.past = jump('dingo', 120);
    go('frilled');
    out.other = jump('dingo', 36);
    go('greatwhite');
    out.ram = walk('dingo', 50);
    out.big = walk('cassowary', 50);
    out.slow = walk('dingo', 11, 40);
    // theirs do it too, and say so
    g.reset();
    g.S.next = 1e9;
    g.level?.();
    const w = g.send('greatwhiteR', g.me.p.x, g.me.p.z - 60, 1);
    w.p.copy(g.me.p);
    w.p.z -= 50;
    w.p.x -= 20;
    for (const k in w.sl) if (w.sl[k] !== 'none') w.hp[k] = Math.min(w.hp[k], 1e9);
    let warned = false,
      hit = false;
    for (let i = 0; i < 60 * 40 && !hit; i++) {
      g.step(1 / 60);
      for (const s in g.me.hp) g.me.hp[s] = g.me.max[s];
      g.S.time = Math.max(g.S.time, 60);
      warned ||= /charging at you/.test(said());
      hit = /rammed you/.test(said());
    }
    out.theirs = [warned, hit];
    return out;
  });
  check(
    'the Kangaroo kicks whoever it comes down on, and throws them back',
    r.kick[0] > 15 && r.kick[1] > 4 && /Kicked/.test(r.said) && !r.past[0] && !r.other[0],
    JSON.stringify(r),
  );
  check(
    'the Great White rams at full speed, a lighter one harder, and feels it itself',
    r.ram[0] > 40 && r.ram[0] > r.big[0] && r.big[0] > 20 && r.ram[1] > 2 && r.ram[1] < 15 && !r.slow[0],
  );
  check(
    'a raider in a Great White says when it is coming, and comes',
    r.theirs.every(Boolean),
    r.theirs.join(),
  );
  check('strike: no errors', !errors.length, errors.join('\n'));
  await page.close();
};

// the airship shells a spot, drops a crate, and both cost money in the campaign
const support = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      run = s => {
        for (let i = 0; i < s * 30; i++) g.step(1 / 30);
      };
    g.SQ.n = 0;
    g.toHangar();
    document.getElementById('go').click();
    g.S.next = 1e9;
    g.S.cock = false;
    run(0.5);
    const at = far => {
      const m = g.send('goanna', g.me.p.x, g.me.p.z, 1);
      m.p.x = g.me.p.x - Math.sin(g.aim.y) * far;
      m.p.z = g.me.p.z - Math.cos(g.aim.y) * far;
      m.still = true;
      return m;
    };
    const all = m => Object.values(m.hp).reduce((a, b) => a + b, 0),
      m = at(170);
    run(0.1);
    const was = all(m);
    out.shells = g.call('shells');
    out.busy = g.call('crate');
    run(3.5);
    g.aim.p = -0.08;
    g.draw();
    out.ring = document.getElementById('note').textContent;
    window.run = run;
    window.m = m;
    window.all = all;
    window.was = was;
    return out;
  });
  await page.screenshot({ path: new URL('support-rings.png', shots).pathname });
  await page.evaluate(() => {
    run(1.7);
    __g.draw();
  });
  await page.screenshot({ path: new URL('support-shells.png', shots).pathname });
  Object.assign(
    r,
    await page.evaluate(() => {
      const g = __g;
      run(4);
      const o = { hurt: was - all(m), alive: m.alive };
      if (m.alive) g.hurt(m, 'CT', 1e9, g.me);
      g.me.hp.LT = g.me.max.LT * 0.2;
      g.me.hp.LA = 0;
      o.crate = g.call('crate');
      run(7.6);
      g.draw();
      return o;
    }),
  );
  await page.screenshot({ path: new URL('support-crate.png', shots).pathname });
  Object.assign(
    r,
    await page.evaluate(() => {
      const g = __g;
      run(5);
      const b = g.support().box;
      g.draw();
      g.me.heat = 70;
      const o = { down: b?.down };
      g.me.p.x = b.x;
      g.me.p.z = b.z;
      run(0.1);
      o.lt = g.me.hp.LT / g.me.max.LT;
      o.la = g.me.hp.LA;
      o.heat = g.me.heat;
      o.gone = !g.support().box;
      o.none = g.call('shells');
      o.note = document.getElementById('note').textContent;
      g.toHangar();
      document.getElementById('go').click();
      o.again = g.support().calls.length;
      return o;
    }),
  );
  check(
    'the airship shells the enemy you look at, with green rings where the shells land',
    r.shells && !r.busy && r.hurt > 30,
    JSON.stringify(r),
  );
  check(
    'its crate mends what is left, not what is gone, and takes the heat out',
    r.crate && r.down && Math.abs(r.lt - 0.5) < 0.02 && r.la === 0 && r.heat < 2 && r.gone,
    JSON.stringify(r),
  );
  check(
    'two calls a fight, and two more in the next',
    !r.none && /nothing left/.test(r.note) && r.again === 0,
  );
  // the campaign pays for them
  await page.evaluate(() => {
    __g.toHangar();
    document.getElementById('camp').click();
  });
  await page.click('[data-act="new"]');
  await page.click('#iskip');
  const c = await page.evaluate(() => {
    const g = __g,
      { C, debrief, launch } = g.company;
    C.d.money = 60;
    C.d.going = {
      id: 'x',
      n: 'x',
      kind: 'waves',
      job: true,
      days: 1,
      pay: 10,
      place: 'outback',
      with: { waves: [] },
    };
    launch();
    g.S.mode = 'play';
    g.S.next = 1e9;
    g.aim.p = -0.06;
    const o = { calls: [g.call('shells')] };
    for (let i = 0; i < 240; i++) g.step(1 / 30);
    C.d.money = 40;
    o.calls.push(g.call('crate'));
    o.note = document.getElementById('note').textContent;
    C.d.money = 60;
    const R = debrief('won');
    o.lines = R.lines.filter(q => /Shearwater|crate/.test(q[0]));
    return o;
  });
  check(
    'each call is in the books of the campaign, and none is sent that you can’t pay for',
    c.calls.join() === 'true,false' &&
      /\$20k/.test(c.note) &&
      c.lines.join() === 'Shells from the Shearwater,-30',
    JSON.stringify(c),
  );
  check('support: no errors', !errors.length, errors.join('\n'));
  await page.close();
};

const cause = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      text = () => document.querySelector('#aarb .cause')?.innerText.replace(/\s+/g, ' ') ?? '',
      begin = n => {
        document.getElementById('aar').open && document.getElementById('aar').close();
        g.toHangar();
        g.SQ.n = n;
        document.getElementById('go').click();
        g.S.next = 1e9;
      },
      run = s => {
        for (let i = 0; i < s * 30 && g.S.mode === 'play'; i++) g.step(1 / 30);
      };
    begin(0);
    const at = (kind, dx, dz) => {
      const m = g.send(kind, g.me.p.x + dx, g.me.p.z + dz, 1);
      m.still = true;
      return m;
    };
    g.me.yaw = 0;
    const a = at('redback', 0, 210),
      b = at('goanna', -120, 0),
      c = at('dingo', 90, -60);
    b.track = c.track = 1;
    a.track = 0;
    run(8);
    b.track = c.track = 1;
    a.track = 0;
    g.hurt(g.me, 'LA', 6, b, false, 'laser');
    g.hurt(g.me, 'LL', 4, c, false, 'mg');
    run(2);
    a.track = 0;
    g.hurt(g.me, 'CT', 1e4, a, false, 'cannon');
    run(6);
    out.you = text();
    out.ink = document.querySelector('#aarb .cause canvas').toDataURL().length;
    // somebody of the squad, by a mine, and you who got out of a whole mech
    begin(1);
    const m = g.mates[0].m;
    run(1);
    g.hurt(m, 'LL', 1e4, null, false, 'mine');
    g.hurt(m, 'RL', 1e4, null, false, 'mine');
    g.hurt(g.me, 'CT', 1e9, null, false, 'eject');
    run(6);
    out.mate = text();
    out.n = document.querySelectorAll('#aarb .cause').length;
    begin(0);
    run(1);
    g.finish?.(true);
    return out;
  });
  check(
    'the report says who brought you down, with what and from where, and what made it worse',
    /A Redback finished you with an autocannon, \d+ m away and behind/.test(r.you) &&
      /Goanna Heavy laser \d+ m, on the left/.test(r.you) &&
      /hardly moved for \d+ seconds/.test(r.you) &&
      /Three of them were shooting at once/.test(r.you) &&
      /Nobody had seen the Redback/.test(r.you) &&
      r.ink > 5000,
    JSON.stringify(r),
  );
  check(
    'so it does for the squad, for what nobody shot, and not for somebody who got out',
    r.n === 1 && /A mine finished/.test(r.mate) && /Both legs were gone/.test(r.mate),
  );
  await page.evaluate(() => {
    const g = __g;
    document.getElementById('aar').open && document.getElementById('aar').close();
    g.toHangar();
    g.SQ.n = 2;
    document.getElementById('go').click();
    g.S.next = 1e9;
    g.setRadio?.(false);
    const foe = (k, x, z) => g.send(k, g.me.p.x + x, g.me.p.z + z, 1);
    const l = [foe('redback', 30, 160), foe('goanna', -120, 20), foe('dingo', 90, -60)];
    for (let i = 0; i < 300; i++) {
      g.keys.KeyW = true;
      g.step(1 / 30);
      if (i % 40 === 0)
        g.hurt(g.me, 'LA', 3, l[(i / 40) % 3], false, ['laser', 'mg', 'missile'][(i / 40) % 3]);
    }
    g.keys.KeyW = false;
    g.hurt(g.me, 'CT', 1e4, l[1], false, 'missile');
    for (let i = 0; i < 200 && g.S.mode === 'play'; i++) g.step(1 / 30);
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: new URL('cause.png', shots).pathname });
  check('cause: no errors', !errors.length, errors.join('\n'));
  await page.close();
};

const leave = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  const r = await page.evaluate(() => {
    const g = __g,
      { C } = g.company,
      L = g.leave,
      who = n => C.d.pilots.find(p => p.name === n),
      out = {};
    C.d.money = 900;
    // nobody for the first week, and then somebody, whoever fights most the likeliest
    out.first = [C.d.day, L.leaves().next >= 9, L.leaves().next <= 21];
    who('Kez').since = 1e6;
    g.rig(() => 0.3);
    C.d.day = L.leaves().next;
    L.leaveStep();
    const q = L.asking();
    out.asks = [q.p.name, q.days >= 3 && q.days <= 6, !!q.why];
    // let go: away, out of reach, and home again in a better mood
    L.letThem();
    out.gone = [g.crew.wellness(who('Kez')), g.crew.ready(who('Kez')), L.away().length];
    C.d.day = who('Kez').until;
    L.leaveStep();
    out.back = [g.crew.wellness(who('Kez')), who('Kez').rested, L.leaves().news.length];
    L.read();
    // paid to stay, and the answer no
    const again = () => {
      C.d.day = L.leaves().next;
      who('Kez').since = 1e6;
      L.leaveStep();
      return L.asking();
    };
    again();
    const had = C.d.money,
      cost = L.bribe(who('Kez'));
    L.keep();
    out.paid = [had - C.d.money === cost, cost, L.away().length];
    again();
    L.refuse();
    out.sulk = [L.sulking(who('Kez')), L.keen(who('Kez')), L.moods(who('Kez')).join()];
    L.relent(who('Kez'));
    out.after = [L.sulking(who('Kez')), g.crew.wellness(who('Kez'))];
    g.rig();
    return out;
  });
  check(
    'somebody asks for days off now and then, and you can let them, pay them or say no',
    r.first.join() === '1,true,true' &&
      r.asks.join() === 'Kez,true,true' &&
      r.gone.join() === 'leave,false,1' &&
      r.back[0] === 'fit' &&
      r.back[1] === 2 &&
      r.back[2] === 1 &&
      r.paid.join() === 'true,25,0' &&
      r.sulk.join() === 'true,0.5,stray,1.1,slow,1' &&
      r.after.join() === 'false,leave',
    JSON.stringify(r),
  );
  // three years of it: never more than two away, never nobody left, and about as often as it should be
  const long = await page.evaluate(() => {
    const g = __g,
      { C } = g.company,
      L = g.leave;
    let days = 0,
      most = 0,
      least = 9,
      none = 0;
    for (let i = 0; i < 1000; i++) {
      C.d.day++;
      for (const p of C.d.pilots) if (p.ill && p.until <= C.d.day) delete p.ill;
      L.leaveStep();
      L.leaves().news = [];
      if (L.asking()) L.letThem();
      const n = L.away().length;
      days += n > 0;
      none += n === 0;
      most = Math.max(most, n);
      least = Math.min(least, C.d.pilots.filter(p => g.crew.wellness(p) === 'fit').length);
    }
    return { most, least, away: days / 1000 };
  });
  check(
    'never more than two are away, and somebody always stays',
    long.most === 2 && long.least >= 1 && long.away > 0.2 && long.away < 0.55,
    JSON.stringify(long),
  );
  // on the pages, and a job for you alone while they are away
  await page.evaluate(() => {
    const g = __g,
      { C } = g.company,
      L = g.leave;
    for (const p of C.d.pilots) for (const k of ['away', 'until', 'ill', 'sulk']) delete p[k];
    C.d.pilots[1].since = 1e6;
    g.rig(() => 0.3);
    C.d.day = L.leaves().next;
    L.leaveStep();
    g.rig();
    g.openBase();
  });
  const note = await page.textContent('#bbody .rarity');
  await act('talk');
  await page.screenshot({ path: new URL('leave-asks.png', shots).pathname });
  const card = await page.textContent('.asks');
  await act('let');
  await act('page:work');
  const jobs = await page.evaluate(() => {
    const { C, chores } = __g.company;
    C.d.board = null;
    C.d.tip = 'Jaz';
    const l = chores('sydney');
    return [l.filter(j => j.alone).length > 0, l.filter(j => j.tip).length];
  });
  check(
    'the Work page says that somebody wants a word, and while they are away there is a job for you alone',
    note.includes('Kez') && card.includes('days off') && card.includes('Say no') && jobs.join() === 'true,1',
    JSON.stringify([note, card, jobs]),
  );
  check('leave: no errors', !errors.length, errors[0]);
};

// mending away from Headquarters: plate and a locker on board, friends with a workshop, wrecks cut up, and the flight home
const fieldRepairs = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`#base [data-act="${a}"]`),
    shot = n => page.screenshot({ path: new URL(`${n}.png`, shots).pathname }),
    words = s => page.textContent(s);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  const home = await page.evaluate(() => {
    const g = __g,
      { C, addMech } = g.company,
      F = g.field;
    C.d.money = 2000;
    C.d.leave = { next: 999, ask: null, news: [] };
    for (const k of ['frilled', 'saltie']) addMech(k);
    const m = C.d.mechs.at(-1);
    m.hp.LA = 0;
    m.hp.CT = 0.5;
    C.d.store = { 'w:laser': 2, 'w:cannon': 1, 'm:sink': 1, 'f:frilled:legs': 1 };
    g.openBase();
    return {
      at: F.shopAt(),
      fix: F.mendable(m),
      bill: g.company.mending(m),
      pack: ['w:laser', 'w:laser', 'w:laser', 'w:cannon', 'm:sink', 'f:frilled:legs'].map(F.pack),
      aboard: { ...F.aboard() },
      fly: F.flyHome(),
    };
  });
  await act('page:mechs');
  await act('locker');
  const locker = await words('#bbody .wares');
  await shot('campaign-locker');
  // out west, where nobody knows us
  const out = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      { C } = c,
      F = g.field,
      r = {},
      [frill, salt] = C.d.mechs.slice(-2);
    C.d.at = 'pit';
    r.at = F.shopAt();
    salt.hp = c.whole();
    Object.assign(salt.hp, { LA: 0, CT: 0.5, RT: 0.9 });
    const q = F.mendable(salt),
      money = C.d.money,
      had = F.plates();
    r.fix = [q.cost, q.days, q.hp.LA, q.hp.CT, q.hp.RT, q.short];
    r.did = c.mend(salt);
    r.paid = money - C.d.money;
    r.used = Math.abs(had - F.plates() - q.plate) < 0.051 && q.plate > 0;
    r.again = [F.mendable(salt), c.mend(salt), salt.hp.LA];
    // a wreck stays one
    frill.hp.CT = 0;
    r.wreck = [F.mendable(frill), c.mend(frill), c.grounded(frill)];
    // not plate enough: as far as it goes
    C.d.plate = 1;
    salt.hp.CT = salt.hp.LT = salt.hp.RT = 0.1;
    r.short = F.mendable(salt).short && c.mend(salt) && salt.hp.CT > 0.1 && salt.hp.CT < 0.7;
    r.none = [F.plates(), F.mendable(salt).plate, c.mend(salt), F.loadPlate()];
    // pieces of wrecks are plate, when they are on board
    r.home = F.carve('f:frilled:legs');
    C.d.result = { salvage: ['f:saltie:core', 'w:flak'], picks: 2 };
    c.salvage('f:saltie:core');
    c.salvage('w:flak');
    C.d.result = null;
    r.stow = [F.aboard()['f:saltie:core'], F.aboard()['w:flak'] ?? 0, C.d.store['w:flak']];
    r.carve = [F.carve('f:saltie:core'), F.plates(), C.d.store['f:saltie:core'] ?? 0];
    C.d.store['f:saltie:legs'] = 1;
    F.stow('f:saltie:legs');
    // a refit has the locker, and nothing else
    const lo = (m, w) => {
        const f = JSON.parse(m.fit),
          s = g.KIND[m.k].slots.find(s => f[0][s] && f[0][s] !== 'none');
        f[0][s] = w;
        return JSON.stringify(f);
      },
      b = w => c.bill(salt, { ...salt, fit: lo(salt, w) });
    r.bill = [b('laser').none.length, b('flak').none.join(), b('none').full, b('laser').pool['w:laser'] ?? 0];
    const store = C.d.store['w:laser'];
    r.fit = [c.refit(salt, lo(salt, 'flak')), c.refit(salt, lo(salt, 'laser')), store - C.d.store['w:laser']];
    r.sizes = [F.stowed(F.aboard()), F.lockers()];
    r.build = c.assemble('frilled');
    g.openBase();
    return r;
  });
  await act('page:mechs');
  const west = await words('.aloft');
  await shot('campaign-field');
  // a piece is cut up where it is listed, and only when you have said so twice
  const saw = '[data-act="carve:f:saltie:legs"]',
    has = () => page.evaluate(() => [__g.company.C.d.store['f:saltie:legs'] ?? 0, __g.field.plates()].join()),
    set = o =>
      page.evaluate(o => {
        const { d } = __g.company.C;
        d.plate = o.plate;
        for (const q of ['core', 'torsos', 'arms'])
          if (o.full) d.store[`f:saltie:${q}`] = 1;
          else delete d.store[`f:saltie:${q}`];
        d.store['f:saltie:legs'] = d.aboard['f:saltie:legs'] = o.n ?? 1;
        __g.openBase();
      }, o),
    asks = async o => {
      await set(o);
      await act('page:mechs');
      await page.click(saw);
      return words('.frames-of .warn');
    },
    cut = {
      where: await page.locator(`.aloft ${saw}`).count(),
      lone: await asks({ plate: 2 }),
      had: await has(),
    };
  await shot('campaign-cut-up');
  await act('uncut');
  cut.off = [await page.locator('.frames-of .warn').count(), await has()];
  cut.two = await asks({ plate: 2, n: 2 });
  cut.set = await asks({ plate: 2, full: true });
  cut.lost = await asks({ plate: 11 });
  await set({ plate: 12 });
  await act('page:mechs');
  cut.full = await page.locator(saw).isDisabled();
  await asks({ plate: 2 });
  await page.click(saw);
  cut.done = await has();
  await set({ plate: 6.4 });
  // one button for all of them: yours, then those with a pilot, then the worst hit, until the plate is gone
  await page.evaluate(() => (window.was = structuredClone(__g.company.C.d.mechs.map(m => m.hp))));
  const line = plate =>
    page.evaluate(plate => {
      const c = __g.company,
        { C } = c,
        mine = C.d.mechs.find(m => m.id === C.d.mine),
        crew = C.d.mechs.find(m => m !== mine && C.d.pilots.some(p => p.mech === m.id)),
        [bad, worse] = C.d.mechs.slice(-2);
      for (const m of C.d.mechs) m.hp = c.whole();
      mine.hp.CT = crew.hp.CT = 0.6;
      bad.hp.CT = 0.5;
      worse.hp.CT = 0.1;
      worse.hp.LT = worse.hp.RT = 0.1;
      C.d.plate = plate;
      const need = [mine, crew, worse, bad].map(m => __g.field.mendable(m, 99).plate);
      __g.openBase();
      return { ids: [mine, crew, worse, bad].map(m => m.id), need, loan: !!crew?.loan };
    }, plate);
  const after = () =>
      page.evaluate(() => [__g.field.plates(), ...__g.company.C.d.mechs.map(m => [m.id, m.hp.CT])]),
    fixAll = async plate => {
      const q = await line(plate);
      await act('page:mechs');
      const said = [await words('[data-act="mendall"]'), await words('#bbody .dot p')];
      if (plate < 12) await shot('campaign-fix-all');
      await act('mendall');
      const [left, ...l] = await after();
      return { ...q, said, left, hp: q.ids.map(i => l.find(([id]) => id === i)[1]) };
    };
  const lots = await fixAll(12),
    sum = lots.need[0] + lots.need[1],
    few = await fixAll(Math.round((sum + 1) * 10) / 10);
  await page.evaluate(() => __g.company.C.d.mechs.forEach((m, i) => (m.hp = was[i])));
  // a mech in the workshop: wait a day at a time, before a job and with one already taken, and then go
  const idle = await page.evaluate(() => {
    const c = __g.company,
      { d } = c.C;
    window.kept = structuredClone(d);
    const m = d.mechs.find(m => m.id === d.mine);
    m.hp = c.whole();
    m.until = d.day + 2;
    __g.openBase();
    return [d.day, d.money, c.inShop(m)];
  });
  await act('page:work');
  const offered = await words('[data-act="wait"]');
  await act('wait');
  await page.locator('#base .pin:not(.main):not(.practice)').last().click();
  await page.click('.bench [data-act^="chore:"]');
  if (await page.$('[data-act="told"]')) await act('told');
  const stuck = /in the workshop, ready in 1 day/.test(await words('.terms .off'));
  await shot('campaign-wait');
  await act('wait');
  const free = await page.evaluate(() => {
    const { d } = __g.company.C;
    return [
      d.day,
      d.money,
      !!d.going,
      /in the workshop/.test(document.querySelector('.terms .off')?.textContent),
    ];
  });
  await page.evaluate(() => {
    const { C } = __g.company;
    for (const k in C.d) if (!(k in kept)) delete C.d[k];
    Object.assign(C.d, kept);
    __g.openBase();
  });
  await act('page:mechs');
  check(
    'you can wait a day at a time, before a job and with one already taken',
    idle[2] === 2 &&
      /^Wait a day, /.test(offered) &&
      stuck &&
      free[0] === idle[0] + 2 &&
      free[1] < idle[1] &&
      free[2] &&
      free[3] === false,
    JSON.stringify([idle, offered, stuck, free]),
  );
  // friends up north
  const friend = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      { C } = c,
      F = g.field,
      salt = C.d.mechs.at(-1),
      r = {};
    C.d.at = 'reef';
    C.d.standing.port = 0;
    r.cold = F.shopAt();
    C.d.standing.port = 5;
    r.warm = [F.shopAt(), F.host()];
    salt.hp = c.whole();
    Object.assign(salt.hp, { LA: 0, CT: 0.5 });
    const q = F.mendable(salt),
      money = C.d.money;
    r.fix = [q.hp.LA, q.hp.CT, q.days > 0, q.whole];
    r.did = [c.mend(salt), money - C.d.money === q.cost, c.inShop(salt) === q.days];
    r.wreck = F.mendable(C.d.mechs.at(-2));
    r.load = [F.loadPlate(5), F.loadPlate(), F.plates() === F.rack()];
    g.openBase();
    return r;
  });
  const north = await words('.aloft');
  await act('page:work');
  const marks = await page.locator('.spot .fixes').count();
  await shot('campaign-friendly-workshop');
  // in a hurry, and then home, without a dollar
  const back = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      { C } = c,
      F = g.field,
      r = {};
    C.d.at = 'pit';
    C.d.going = { now: 1 };
    r.rush = F.shopAt();
    C.d.going = { days: 2 };
    r.busy = F.flyHome();
    C.d.going = null;
    r.far = F.flight();
    C.d.home.lv.engine = 2;
    r.fast = F.flight();
    C.d.home.lv.engine = 0;
    C.d.money = 0;
    r.day = C.d.day;
    g.openBase();
    return r;
  });
  await act('fly');
  const last = await page.evaluate(() => {
    const g = __g,
      { C } = g.company,
      F = g.field,
      old = structuredClone(C.d);
    for (const k of ['plate', 'aboard']) delete old[k];
    old.going = null;
    return {
      day: C.d.day,
      at: C.d.at,
      money: C.d.money,
      shop: F.shopAt(),
      wreck: F.mendable(C.d.mechs.at(-2))?.whole,
      pieces: Object.keys(F.aboard()).filter(p => p[0] === 'f').length,
      old: [g.company.restore(JSON.stringify(old)), F.plates() === F.rack(), F.stowed(F.aboard())],
    };
  });
  check(
    'at Headquarters everything is mended, and the locker is packed there',
    home.at === 'home' &&
      home.fix.whole &&
      home.fix.cost === home.bill &&
      home.pack.join() === 'true,true,false,true,false,false' &&
      !home.fly &&
      /2 on board/.test(locker),
    JSON.stringify([home, locker]),
  );
  check(
    'away from it there is plate to patch with, and no more than that',
    out.at === 'field' &&
      out.fix.join() === '0,0,0,0.7,0.9,false' &&
      out.did &&
      out.paid === 0 &&
      out.used &&
      out.again.join() === ',false,0' &&
      out.wreck[0] === null &&
      out.wreck[1] === false &&
      /at Headquarters/.test(out.wreck[2]) &&
      out.short &&
      out.none.join() === '0,0,false,false' &&
      /No workshop|no workshop/.test(west),
    JSON.stringify([out, west]),
  );
  check(
    'one button fixes all of them: yours, those with a pilot, then the worst hit, until the plate is gone',
    /^Fix all, /.test(lots.said[0]) &&
      lots.hp.every(n => n === 0.7) &&
      /^Fix what we can, /.test(few.said[0]) &&
      / then /.test(few.said[1]) &&
      /short\. The Saltie legs would help\.|short\. The Saltie legs would cover it\./.test(few.said[1]) &&
      few.left === 0 &&
      few.hp[0] === 0.7 &&
      few.hp[1] === 0.7 &&
      few.hp[2] > 0.1 &&
      few.hp[2] < 0.7 &&
      few.hp[3] === 0.5,
    JSON.stringify([lots, few]),
  );
  check(
    'cutting one up asks first, on the piece, and says what you lose',
    cut.where === 0 &&
      /makes 3.5 t of plate. It’s the only piece/.test(cut.lone) &&
      cut.had === '1,2' &&
      cut.off.join() === '0,1,2' &&
      /keep another/.test(cut.two) &&
      /breaks up a mech/.test(cut.set) &&
      /Only 1 t fits.*2.5 t is lost/.test(cut.lost) &&
      cut.full &&
      cut.done === '0,5.5',
    JSON.stringify(cut),
  );
  check(
    'pieces of wrecks on board are cut up for plate',
    out.home === false &&
      out.stow.join() === '1,0,1' &&
      out.carve[0] &&
      out.carve[1] === 6.4 &&
      out.carve[2] === 0 &&
      /Cut up/.test(west),
    JSON.stringify([out.home, out.stow, out.carve]),
  );
  check(
    'a refit out there has the locker and nothing else',
    out.bill.join() === '0,w:flak,true,1' &&
      /^Not on board/.test(out.fit[0]) &&
      out.fit[1] === '' &&
      out.fit[2] === 1 &&
      out.sizes[0] <= out.sizes[1] &&
      out.build === null,
    JSON.stringify([out.bill, out.fit, out.sizes, out.build]),
  );
  check(
    'a faction that likes us has a workshop that does most things',
    friend.cold === 'field' &&
      friend.warm.join() === 'friend,port' &&
      friend.fix.join() === '0.9,0.9,true,false' &&
      friend.did.every(Boolean) &&
      friend.wreck === null &&
      friend.load.every(Boolean) &&
      /friendly workshop/.test(north) &&
      marks > 2,
    JSON.stringify([friend, north, marks]),
  );
  check(
    'there is always a way home, and a mission that won’t wait goes by way of it',
    back.rush === 'home' &&
      !back.busy &&
      back.far === 3 &&
      back.fast === 2 &&
      last.day === back.day + 3 &&
      last.at === 'sydney' &&
      last.money < 0 &&
      last.shop === 'home' &&
      last.wreck &&
      last.pieces === 0 &&
      last.old.join() === ',true,0',
    JSON.stringify([back, last]),
  );
  check('no errors with repairs away from home', !errors.length, errors[0]);
};

// a second crew on a job of its own, from picking them to their coming home
const secondCrew = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  await page.evaluate(() => {
    const g = __g,
      { C } = g.company;
    C.d.money = 900;
    C.d.leave = { next: 999, ask: null, news: [] };
    for (const k of ['goanna', 'frilled', 'koala']) g.company.addMech(g.SOLD.includes(k) ? k : g.SOLD[3]);
    const own = C.d.mechs.filter(m => !m.loan);
    C.d.mine = own[0].id;
    C.d.pilots.forEach((p, i) => Object.assign(p, { mech: own[i + 1]?.id ?? null, in: i < 2 }));
    C.d.board = {
      day: C.d.day,
      jobs: [
        { id: 'watch', place: 'sydney', weather: 'clear', time: 'day' },
        { id: 'bounty', place: 'outback', weather: 'clear', time: 'day' },
        { id: 'pianos', place: 'forest', weather: 'clear', time: 'day', solo: 1 },
      ],
    };
    g.openBase();
  });
  await act('job:pianos');
  const alone = await page.locator('[data-act^="second:"]').count();
  await act('job:bounty');
  await act('second:bounty');
  const card = await page.textContent('#bbody');
  await page.screenshot({ path: new URL('campaign-second-crew.png', shots).pathname });
  const before = await page.evaluate(() => {
    const g = __g,
      { C } = g.company,
      X = g.second,
      J = g.company.chores('sydney').find(j => j.id === 'bounty'),
      all = C.d.pilots
        .filter(p => p.mech)
        .slice(0, 2)
        .map(p => ({ p, m: g.company.byId(p.mech) })),
      hurt = structuredClone(all[1].m);
    for (const s in hurt.hp) hurt.hp[s] = 0.3;
    return {
      // two are better than one, and a battered mech is worse than a whole one
      odds: [all.slice(0, 1), [all[0], { p: all[1].p, m: hurt }], all].map(t => X.odds(t, J).win),
      none: X.odds([], J).win,
      twice: X.stuck([all[0], { p: all[1].p, m: all[0].m }], J),
      loan: X.mechsFor().some(m => m.loan || m.id === C.d.mine),
      money: C.d.money,
      cost: X.haulage(all),
    };
  });
  await act('send:bounty');
  const out = await page.evaluate(money => {
    const g = __g,
      { C } = g.company,
      o = g.second.out(),
      m = g.company.byId(o.team[0].m),
      p = C.d.pilots.find(q => q.id === o.team[0].p),
      n = C.d.mechs.length;
    g.company.sellMech(m);
    return {
      n: o.team.length,
      paid: money - C.d.money,
      board: g.company.chores('sydney').map(j => j.id),
      pilot: [g.crew.wellness(p), g.crew.ready(p)],
      mech: g.company.grounded(m),
      kept: C.d.mechs.length === n,
      crew: g.company.crew().length,
      second: g.second.noSecond({}),
      saved: JSON.parse(localStorage.getItem('sumi-mech-campaign')).second.J.id,
    };
  }, before.money);
  await act('page:crew');
  const crew = await page.textContent('#bbody');
  await act('page:mechs');
  await page.evaluate(() => {
    const { C } = __g.company;
    document.querySelector(`[data-act="mech:${C.d.second.team[0].m}"]`).click();
  });
  const bench = await page.textContent('.bench');
  await act('page:work');
  const away = await page.textContent('.second');
  await page.screenshot({ path: new URL('campaign-second-out.png', shots).pathname });
  const back = await page.evaluate(() => {
    const g = __g,
      { C, pass } = g.company,
      { days } = C.d.second.J,
      out = {};
    g.rig(() => 0.4);
    // a day short of it, nobody is back
    if (days > 1) pass(days - 1);
    out.early = !!C.d.second && !C.d.home2;
    // what you are on yourself doesn't make it longer for them
    C.d.going = { days: 50 };
    pass(1);
    C.d.going = null;
    g.rig();
    const R = C.d.home2;
    Object.assign(out, {
      late: !C.d.second,
      won: R.won,
      money: R.lines.every(([, n]) => n > 0),
      crew: R.crew.map(q => [q.what, q.xp?.all > 0]),
      mechs: R.mechs.every(q => q.after < q.before),
      standing: R.standing.length,
      bed: C.d.pilots.every(p => !(p.until > C.d.day + 20)),
    });
    g.openBase();
    return out;
  });
  const told = await page.textContent('.second');
  await page.screenshot({ path: new URL('campaign-second-home.png', shots).pathname });
  await act('home2');
  const read = await page.locator('.second').count();
  check(
    'a second crew can be sent to a job of its own, and takes its mechs with it',
    alone === 0 &&
      /in 100/.test(card) &&
      before.odds[0] < before.odds[1] &&
      before.odds[1] < before.odds[2] &&
      before.none === 0 &&
      /same mech/.test(before.twice) &&
      !before.loan &&
      out.n === 2 &&
      out.paid === before.cost &&
      !out.board.includes('bounty') &&
      out.pilot.join() === 'out,false' &&
      /^Out with/.test(out.mech) &&
      out.kept &&
      out.crew === 0 &&
      /out already/.test(out.second) &&
      out.saved === 'bounty',
    JSON.stringify({ alone, before, out }),
  );
  check(
    'every page says that they are out, and when they will be back',
    /Out with the second crew/.test(crew + bench) &&
      !/Refit|Sell,/.test(bench) &&
      /will be back in \d days?/.test(away),
    JSON.stringify([bench.slice(-120), away]),
  );
  check(
    'they come home when the job is done, with money, damage and something learned',
    back.early &&
      back.late &&
      back.money &&
      back.mechs &&
      back.standing > 0 &&
      back.bed &&
      /second crew is home/.test(told) &&
      read === 0,
    JSON.stringify({ back, told, read }),
  );
  // over and over: it goes as often well, and as many are lost, as it said it would
  const many = await page.evaluate(() => {
    const g = __g,
      { C } = g.company,
      X = g.second,
      text = JSON.stringify(C.d),
      n = 1500,
      got = { won: 0, win: 0, down: 0, downs: 0, dead: 0, deads: 0, bad: [] };
    g.rig(g.dicer(7));
    for (let i = 0; i < n; i++) {
      C.d = JSON.parse(text);
      const own = C.d.mechs.filter(m => !m.loan && m.id !== C.d.mine);
      for (const m of own) for (const s in m.hp) m.hp[s] = 1;
      for (const p of C.d.pilots) for (const k of ['ill', 'until']) delete p[k];
      const team = C.d.pilots.slice(0, 2).map((p, j) => ({ p, m: own[j] })),
        J = {
          id: 'bounty',
          n: 'x',
          by: 'port',
          kind: 'waves',
          place: 'outback',
          days: 2,
          pay: 200,
          job: true,
        },
        O = X.odds(team, J);
      C.d.money = 900;
      if (!X.send(J, team)) got.bad.push('not sent');
      C.d.day += 2;
      X.secondStep();
      const R = C.d.home2;
      got.won += R.won / n;
      got.win += O.win / n;
      got.downs += R.mechs.filter(q => q.wreck).length / n / 2;
      got.down += O.down / n;
      got.deads += R.crew.filter(q => q.what === 'dead').length / n / 2;
      got.dead += (O.dead[0] + O.dead[1]) / n / 2;
      if (team.some(({ m }) => Object.values(m.hp).some(k => !(k >= 0 && k <= 1)))) got.bad.push('hp');
      if (!Number.isInteger(C.d.money)) got.bad.push('money');
    }
    g.rig();
    C.d = JSON.parse(text);
    return got;
  });
  check(
    'the odds on the page are the odds',
    Math.abs(many.won - many.win) < 0.04 &&
      Math.abs(many.downs - many.down) < 0.03 &&
      Math.abs(many.deads - many.dead) < 0.015 &&
      !many.bad.length,
    JSON.stringify(many),
  );
  check('no errors with a second crew', !errors.length, errors.join('\n'));
  await page.close();
};

// any face can be looked at larger: the first press on a tile picks the pilot, and one more looks
const portraits = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    look = () =>
      page.evaluate(() => {
        const d = document.getElementById('likeness');
        return d?.open
          ? `${d.querySelector('h3').textContent},${d.querySelector('img').naturalWidth > 100}`
          : 'shut';
      }),
    seen = [];
  await page.evaluate(() => document.getElementById('camp').click());
  await page.click('[data-act=new]');
  await page.click('#iskip');
  await page.click('[data-act="page:crew"]');
  await page.click('.bot.pilot:has(img[alt="Kez"]) img.face');
  seen.push(await page.$eval('.bot.pilot[aria-pressed=true] b', b => b.textContent), await look());
  await page.click('.bot.pilot[aria-pressed=true] img.face');
  await page.waitForFunction(() => document.querySelector('#likeness img').naturalWidth);
  seen.push(await look());
  await page.keyboard.press('Escape');
  seen.push(await look(), await page.isVisible('#base'));
  const tile = await page.$eval('.bot.pilot img.face', e => e.getBoundingClientRect().height > 60);
  await page.click('[data-act="page:sick"]');
  await page.focus('.say img.face');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('#likeness img').naturalWidth);
  seen.push(await look());
  await page.click('#likeness img');
  seen.push(await look());
  check(
    'any face can be looked at larger, and on a tile the first press still picks',
    !errors.length && tile && `${seen}` === 'Kez,shut,Kez,true,shut,true,Dr Anh Pham,true,shut',
    `${seen},${tile},${errors}`,
  );
  await page.close();
};
// the company's pilots: hurt, mended or not, taught, hired, and better at it for what they know
const pilots = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`),
    id = n => page.evaluate(n => __g.company.C.d.pilots.find(p => p.name === n).id, n);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  const r = await page.evaluate(() => {
    const g = __g,
      { C } = g.company,
      who = n => C.d.pilots.find(p => p.name === n),
      // what happens to them after a fight, for a throw of the dice
      after = (n, down, dice) => {
        __g.rig(() => dice);
        try {
          return g.crew.wounds(who(n), down, 1);
        } finally {
          __g.rig();
        }
      };
    C.d.money = 900;
    const falls = [
      after('Kez', true, 0.2),
      after('Macca', true, 0.6),
      after('Jaz', true, 0.99),
      after('Jaz', true, 0.01),
    ];
    return {
      falls,
      gone: [C.d.pilots.length, C.d.fallen.map(p => p.n).join()],
      states: ['Kez', 'Macca'].map(n => g.crew.wellness(who(n))),
      hurt: g.crew.inFight(who('Macca')).guns,
      // experience: a point after enough of it, less for a loss, next to nothing for walking away
      unhurt: after('Bluey', false, 0.1),
      xp: (() => {
        const b = who('Bluey'),
          all = () => Object.values(b.skills).reduce((a, n) => a + n, 0),
          was = all(),
          gain = (kills, how) => g.crew.gain(b, { kills }, how),
          out = [gain(0, 'left').all, gain(0, 'lost').all, gain(2, 'won').all];
        out.push(g.crew.due(b), gain(4, 'won').up, g.crew.due(b), all() - was);
        return out.join();
      })(),
    };
  });
  // on offer for a job or in the sick bay, never both: Kez is badly hurt, Macca only bruised
  const beds = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.pilot h4, .stock .bot.pilot:not(.gone) .tag > b')]
          .map(e => e.firstChild.textContent)
          .join(),
      ),
    where = [];
  await act('page:sick');
  where.push(await beds());
  await page.screenshot({ path: new URL('campaign-sick.png', shots).pathname });
  await page.evaluate(() => {
    __g.rig(() => 0.5);
  });
  await act(`operate:${await id('Kez')}`);
  await page.evaluate(() => __g.rig());
  where.push(await beds());
  await page.evaluate(() => {
    const c = __g.company;
    c.take(c.offers()[0]);
    c.C.d.told = true;
  });
  await act('page:work');
  where.push(
    await page.evaluate(() =>
      [
        ...[...document.querySelectorAll('.hand > b')].map(e => e.textContent),
        document.querySelector('.absent')?.textContent.includes('Kez. Getting over an operation'),
      ].join(),
    ),
  );
  await page.screenshot({ path: new URL('campaign-absent.png', shots).pathname, fullPage: true });
  // a job for whoever comes along, kept until you change it. Without a jammer nobody can be told to jam
  await page.selectOption('#base [data-job]', 'scout');
  check(
    'a pilot in the campaign has a job too',
    await page.evaluate(() => {
      const e = document.querySelector('#base [data-job]'),
        p = __g.company.C.d.pilots.find(q => q.id === +e.dataset.job);
      return (
        p.job === 'scout' &&
        e.value === 'scout' &&
        e === document.activeElement &&
        e.querySelector('[value=jam]').disabled &&
        /tells you who is there/.test(e.closest('.hand').textContent)
      );
    }),
  );
  await page.mouse.move(5, 5);
  await page.hover('#base [data-job]');
  await page.screenshot({ path: new URL('campaign-job.png', shots).pathname });
  const card = () =>
    page.evaluate(() => {
      const e = document.getElementById('jtip'),
        r = e.getBoundingClientRect();
      return e.hidden
        ? ''
        : `${e.firstChild.textContent},${r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight},${e.contains(document.elementFromPoint(r.x + 20, r.y + 20)) || getComputedStyle(e).pointerEvents === 'none'}`;
    });
  const cards = [await card()];
  await page.selectOption('#base [data-job]', 'own');
  cards.push(await card());
  await page.mouse.move(5, 5);
  await page.evaluate(() => document.activeElement.blur());
  cards.push(await card());
  check(
    'a card says what the chosen job means, and goes away again',
    cards.join('|') === 'Scout,true,true|Own judgement,true,true|',
    cards.join('|'),
  );
  // two mechs of a kind: the list says whose each is, draws what is in it, and picks with a click or the keys
  const ids = await page.evaluate(() => {
    const { C, freshFit } = __g.company,
      d = C.d,
      whole = structuredClone(d.mechs[0].hp);
    for (const s in whole) whole[s] = 1;
    const more = [0, 1].map(n => ({
      id: d.next++,
      k: 'saltie',
      fit: freshFit('saltie', n),
      hp: { ...whole },
    }));
    more[1].hp.LT = 0;
    more[1].hp.RL = 0.3;
    window.before = d.pilots.map(q => [q.mech, q.in]);
    d.mechs.push(...more);
    const p = d.pilots.find(q => q.n === 'Bluey' || q.name === 'Bluey');
    p.mech = more[0].id;
    p.in = true;
    __g.openBase();
    return more.map(m => m.id);
  });
  const macca = page.locator('#base select[aria-label="Macca’s mech"]');
  await macca.click();
  const list = await page.evaluate(
    () =>
      document.getElementById('pick').hidden ||
      [...document.querySelectorAll('#pick li')].map(e => e.textContent),
  );
  const line = id => macca.evaluate((e, id) => [...e.options].findIndex(o => o.value === String(id)), id);
  const say = () =>
    page.evaluate(() => {
      const e = document.getElementById('jtip'),
        r = e.getBoundingClientRect(),
        q = document.getElementById('pick').getBoundingClientRect();
      return {
        t: e.hidden ? '' : e.textContent.replace(/\s+/g, ' '),
        drawn: e.querySelectorAll('.plan circle').length,
        gone: e.querySelectorAll('.plan .gone').length,
        low: e.querySelectorAll('.plan .low').length,
        fits: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
        clear: r.right <= q.left || r.left >= q.right || r.bottom <= q.top || r.top >= q.bottom,
      };
    });
  await page.hover(`#pick${await line(ids[0])}`);
  const busy = await say();
  await page.screenshot({ path: new URL('campaign-pick.png', shots).pathname });
  await page.hover(`#pick${await line(ids[1])}`);
  const free = await say();
  await page.screenshot({ path: new URL('campaign-pick-free.png', shots).pathname });
  await page.click(`#pick${await line(ids[1])}`);
  const got = () =>
    page.evaluate(() => [
      __g.company.C.d.pilots.find(q => q.name === 'Macca').mech,
      document.getElementById('pick').hidden,
    ]);
  const clicked = await got();
  // the same with the keys: up one, and Enter. Escape changes nothing
  await macca.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  const kept = await got();
  await macca.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  const none = await got();
  check(
    'the list of mechs says whose each one is, and shows what is in it',
    list.filter?.(t => /Saltie/.test(t)).length === 2 &&
      /With Bluey/.test(list.find(t => /Saltie/.test(t))) &&
      /Taken: Bluey has it/.test(busy.t) &&
      /Free to use/.test(free.t) &&
      /Brawler/.test(busy.t) &&
      busy.drawn > 1 &&
      !busy.gone &&
      free.gone === 1 &&
      free.low === 1 &&
      [busy, free].every(q => q.fits && q.clear) &&
      clicked.join() === `${ids[1]},true` &&
      kept.join() === clicked.join() &&
      none[0] === null,
    JSON.stringify({ list, busy, free, clicked, kept, none, ids }),
  );
  await page.evaluate(ids => {
    const d = __g.company.C.d;
    d.mechs = d.mechs.filter(m => !ids.includes(m.id));
    d.pilots.forEach((q, i) => ([q.mech, q.in] = window.before[i]));
    __g.openBase();
  }, ids);
  await page.evaluate(() => __g.company.drop());
  await act('page:crew');
  await page.screenshot({ path: new URL('campaign-xp.png', shots).pathname });
  const before = await page.evaluate(() => __g.company.C.d.pilots.find(p => p.name === 'Bluey').skills.aim);
  // a point given, taken back, and given again. Once the page is left it stays given
  const bluey = await id('Bluey'),
    look = () =>
      page.evaluate(id => {
        const p = __g.company.C.d.pilots.find(p => p.id === +id),
          n = a => document.querySelectorAll(`[data-act^="${a}:${id}:"]`).length;
        return [
          p.skills.aim,
          p.due,
          n('learn'),
          n('unlearn'),
          document.querySelectorAll('.pilot.ready .badge').length,
          Object.values(p.skills).filter(n => n >= 3).length,
        ].join();
      }, bluey),
    steps = [await look()];
  await act(`learn:${bluey}:aim`);
  steps.push(await look());
  await page.screenshot({ path: new URL('campaign-points.png', shots).pathname });
  await act(`unlearn:${bluey}:aim`);
  steps.push(await look());
  await act(`learn:${bluey}:aim`);
  await act('page:work');
  await act('page:crew');
  steps.push(await look());
  await page.evaluate(id => {
    const p = __g.company.C.d.pilots.find(p => p.id === +id);
    p.skills.aim--;
    p.due++;
  }, bluey);
  await act('page:crew');
  await act(`learn:${await id('Bluey')}:aim`);
  const taught = await page.evaluate(() => {
    const b = __g.company.C.d.pilots.find(p => p.name === 'Bluey');
    return [b.skills.aim, b.due, document.querySelectorAll('.pilot.ready').length].join();
  });
  await act(`train:${await id('Bluey')}:dodge`);
  const keen = await page.evaluate(() => __g.crew.recruits()[0].n);
  await act(`mate:${keen}`);
  await act(`hire:${keen}`);
  await page.screenshot({ path: new URL('campaign-crew.png', shots).pathname });
  // nobody in class or in bed goes out, and skills count once they do
  const f = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      { C } = c,
      who = n => C.d.pilots.find(p => p.name === n),
      out = { busy: ['Kez', 'Bluey'].map(n => g.crew.wellness(who(n))), team: C.d.pilots.length };
    out.money = C.d.money;
    c.take(c.offers()[0]);
    out.goes = c.crew().length;
    C.d.day += 9;
    g.crew.heal();
    // a save from when there were only four skills
    who('Bluey').skills = { aim: 3, dodge: 3, cool: 3, orders: 0 };
    g.crew.catchUp();
    who('Bluey').in = true;
    out.filled = Object.values(g.crew.inFight(who('Bluey'))).join('');
    // and from when there were ten: the best of what went into each, the rest to use again, and no more than 12
    const carry = (skills, due) => {
      const p = who('Kez'),
        was = [p.skills, p.due, p.path];
      Object.assign(p, { skills, due, path: ['cool', 'decoy'] });
      g.crew.catchUp();
      const got = [Object.values(p.skills).join(''), p.due, p.path.join()].join();
      [p.skills, p.due, p.path] = was;
      return got;
    };
    const all = n =>
      Object.fromEntries(
        'aim,dodge,cool,orders,guns,load,eyes,ew,hide,decoy'.split(',').map((s, i) => [s, i < 7 ? n : 0]),
      );
    out.carried = [
      carry({ aim: 0, dodge: 1, cool: 3, guns: 2, load: 2, ew: 1, decoy: 2 }, 3),
      carry(all(3), 0),
    ];
    C.d.told = true;
    document.querySelector('[data-act="page:work"]').click();
    document.querySelector('[data-act=launch]').click();
    const { m } = g.mates[0],
      slot = Object.keys(m.sl).find(s => m.sl[s] === 'llaser'),
      heat = () => {
        m.heat = m.cd[slot] = 0;
        g.fireW(m, 'llaser', g.me.p.clone(), g.me, 1, 0, slot);
        return m.heat;
      },
      was = m.hp.LL,
      { skills } = m;
    g.hurt(m, 'LL', 1);
    Object.assign(out, { aim: m.ai.skill, hit: was - m.hp.LL, heat: heat() });
    m.skills = null;
    out.heat /= heat();
    m.skills = skills;
    // guns that jam, load and see according to who has them
    {
      const gun = Object.keys(m.sl).find(s => m.sl[s] === 'llaser'),
        shoot = l => {
          Object.assign(m, { skills: { ...skills, ...l }, jam: {}, heat: 90, off: 0 });
          m.sl[gun] = 'cannon';
          m.cd[gun] = 0;
          g.fireW(m, 'cannon', g.me.p.clone(), g.me, 1, 0, gun);
          return m;
        },
        // the highest throw of the dice that still jams it
        risk = l => {
          let lo = 0,
            hi = 1;
          for (let i = 0; i < 20; i++) {
            const at = (lo + hi) / 2;
            __g.rig(() => at);
            if (shoot(l).jam[gun] > 0) lo = at;
            else hi = at;
          }
          __g.rig();
          return lo;
        },
        plain = risk({ guns: 0 });
      out.jam = [
        plain > 0,
        +(risk({ guns: 2 }) / plain).toFixed(2),
        +(risk({ guns: 4 }) / plain).toFixed(2),
      ].join();
      const slow = shoot({ guns: 0 }).cd[gun];
      out.load = +(shoot({ guns: 3 }).cd[gun] / slow).toFixed(2);
      Object.assign(m, { skills, jam: {}, heat: 0, off: 0 });
      m.sl[gun] = 'llaser';
      m.cd[gun] = 0;
    }
    // slow to come round to an order, and no slower for being who they are
    m.traits = null;
    m.rash = 0;
    g.give('hold');
    out.late = g.order(m).n;
    for (let i = 0; i < 30 * 3.5; i++) g.step(1 / 30);
    out.then = g.order(m).n;
    out.sees = +(g.sightOf({ ...m, skills: { eyes: 3 } }) / g.sightOf({ ...m, skills: null })).toFixed(2);
    return out;
  });
  check(
    'pilots get hurt, are mended, taught and hired, and what they know counts in a fight',
    r.falls.join() === 'grave,light,out,dead' &&
      r.gone.join() === '3,Jaz' &&
      r.states.join() === 'grave,light' &&
      r.hurt === 1 &&
      r.unhurt === null &&
      r.xp === '0,10,50,0,1,1,0' &&
      taught === `${before + 1},0,0` &&
      // aim, points, + and − on show, pilots marked
      steps.join(' ') ===
        `${before},1,6,0,1,0 ${before + 1},0,0,1,0,0 ${before},1,6,0,1,0 ${before + 1},0,0,0,0,0` &&
      where.join(' ') === 'Kez Kez You,Bluey,Macca,true' &&
      f.busy.join() === 'surgery,training' &&
      f.team === 4 &&
      f.money < 830 &&
      f.goes === 0 &&
      f.aim < 0.7 &&
      f.hit < 0.85 &&
      f.heat < 0.7 &&
      f.jam === 'true,0.34,0' &&
      f.load === 0.76 &&
      f.filled === '330300' &&
      f.carried.join(' ') === '020310,2,guns,dodge 333300,0,guns,dodge' &&
      f.sees === 1.45 &&
      f.late === 'With me' &&
      f.then === 'Hold here' &&
      !errors.length,
    errors[0] || JSON.stringify([r, f, before, taught, steps, where]),
  );
};

// calling a fight off, guns that jam, and what mechs stir up in the water
const wayOut = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  const r = await page.evaluate(() => {
    const g = __g,
      { S, me } = g,
      out = {};
    document.getElementById('go').click();
    for (let i = 0; i < 30 * 12; i++) g.step(1 / 30);
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX' }));
    const at = g.evacGoal();
    out.far = Math.round(Math.hypot(at[0] - g.me.p.x, at[1] - g.me.p.z));
    out.twice = g.callEvac();
    g.step(1 / 30);
    g.step(0.2);
    out.words = document.getElementById('lf').textContent;
    g.me.p.set(at[0], g.terrain(...at), at[1]);
    let n = 0;
    while (S.mode === 'play' && n++ < 900) {
      Object.assign(g.me.hp, g.me.max);
      g.step(1 / 30);
    }
    out.secs = Math.round(n / 30);
    out.end = document.getElementById('et').textContent;
    g.toHangar();
    out.gone = g.evacGoal();
    document.getElementById('go').click();
    out.quit = S.quit;
    // jams: never while cool and whole, never a laser, and it comes free again
    const m = g.me,
      gun = m.K.slots.find(q => m.sl[q] === 'cannon'),
      beam = m.K.slots.find(q => m.sl[q] === 'laser'),
      aimAt = m.p.clone().setY(60).setZ(-500),
      fire = (w, sl, heat, dice = 0.0001) => {
        m.jam = {};
        m.cd[sl] = 0;
        m.off = 0;
        m.heat = heat;
        __g.rig(() => dice);
        g.fireW(m, w, aimAt, null, 1, 0, sl);
        __g.rig();
        return m.jam[sl] > 0;
      };
    out.jams = [
      fire('cannon', gun, 10),
      fire('cannon', gun, 95, 0.9),
      fire('laser', beam, 70),
      fire('cannon', gun, 95),
    ];
    m.cd[gun] = 0;
    out.stuck = g.fireW(m, 'cannon', aimAt, null, 1, 0, gun);
    g.step(0.13);
    g.step(0.13);
    out.says = document.querySelector(`#w-${gun} span`).textContent;
    m.heat = 0;
    for (let i = 0; i < 30 * 5; i++) g.step(1 / 30);
    m.heat = m.cd[gun] = 0;
    out.free = g.fireW(m, 'cannon', aimAt, null, 1, 0, gun);
    g.step(0.13);
    out.back = document.querySelector(`#w-${gun} span`).textContent;
    // silt: behind you in the water, and gone after a while
    g.toHangar();
    document.getElementById('go').click();
    let spot = null;
    for (let x = -400; x < 400 && !spot; x += 20)
      for (let z = -600; z < 200 && !spot; z += 20)
        if ([0, 40, 80, 120].every(q => g.terrain(x, z - q) < -2 && g.terrain(x, z - q) > -12)) spot = [x, z];
    me.p.set(spot[0], g.terrain(...spot), spot[1]);
    g.me.p.set(spot[0], g.terrain(...spot), spot[1]);
    g.me.yaw = g.me.ty = g.aim.y = 0;
    g.keys.KeyW = 1;
    const from = [g.me.p.x, g.me.p.z];
    for (let i = 0; i < 30 * 5; i++) g.step(1 / 30);
    g.keys.KeyW = 0;
    out.walked = Math.round(Math.hypot(g.me.p.x - from[0], g.me.p.z - from[1]));
    out.murk = +g.murk((g.me.p.x + from[0]) / 2, (g.me.p.z + from[1]) / 2).toFixed(2);
    out.clear = g.murk(from[0] + 60, from[1]);
    g.setView();
    S.cock = false;
    g.aim.y = Math.PI * 0.12;
    g.aim.p = -0.3;
    for (let i = 0; i < 20; i++) g.step(1 / 30);
    g.draw();
    out.mid = [(g.me.p.x + from[0]) / 2, (g.me.p.z + from[1]) / 2];
    return out;
  });
  await page.screenshot({ path: new URL('silt.png', shots).pathname });
  await page.evaluate(([x, z]) => {
    const g = __g;
    g.cam.position.set(x + 55, 60, z + 70);
    g.cam.lookAt(x, 0, z);
    g.cam.updateMatrixWorld();
    g.draw();
  }, r.mid);
  await page.screenshot({ path: new URL('silt-above.png', shots).pathname });
  const later = await page.evaluate(([x, z]) => {
    for (let i = 0; i < 30 * 60; i++) {
      Object.assign(__g.me.hp, __g.me.max);
      // nobody else wades through it meanwhile
      for (const m of __g.mechs) if (m !== __g.me) m.alive = false;
      __g.step(1 / 30);
    }
    return __g.murk(x, z);
  }, r.mid);
  // the dial: legs a quarter turn to the right of where you look, then walking backwards
  const dial = await page.evaluate(() => {
    const g = __g,
      { me, aim } = g,
      out = [];
    if (g.S.mode !== 'play') document.getElementById('go').click();
    for (const [off, v] of [
      [0, 0],
      [Math.PI / 2, 10],
      [-Math.PI / 4, -5],
    ]) {
      g.step(0.13);
      aim.y = me.yaw + off;
      me.v = v;
      g.hud(0.13);
      out.push(['kmh', 'legw'].map(i => document.getElementById(i).textContent).join());
    }
    return out.join('|');
  });
  await page.screenshot({ path: new URL('legs.png', shots).pathname });
  // the buttons under the dial wrap as the window gets narrower
  const under = [];
  for (const width of [1440, 1290, 1000, 940, 800]) {
    await page.setViewportSize({ width, height: 700 });
    if (
      await page.evaluate(() => {
        const d = document.getElementById('gait').getBoundingClientRect();
        return [...document.querySelectorAll('#hud button, #left')].some(e => {
          const q = e.getBoundingClientRect();
          return q.width && d.left < q.right && q.left < d.right && d.top < q.bottom && q.top < d.bottom;
        });
      })
    )
      under.push(width);
  }
  check('the dial stays clear of the buttons in a narrow window', !under.length, under.join());
  const wharf = await page.evaluate(() => __g.tanks.map(t => Math.round(__g.sd(t.x, t.z))));
  check(
    'Sydney keeps its fuel at the wharves',
    wharf.length >= 10 && wharf.length <= 15 && wharf.every(d => d > 6 && d < 50),
    wharf.join(),
  );
  check(
    'a fight can be called off, hot guns jam and come free, and wading stirs up silt',
    r.far > 250 &&
      r.far < 600 &&
      !r.twice &&
      r.words.startsWith('Way out') &&
      r.secs >= 7 &&
      r.secs < 11 &&
      r.end === 'You got out' &&
      !r.gone &&
      !r.quit &&
      r.jams.join() === 'false,false,false,true' &&
      /^\d+ km\/h,Legs ahead\|36 km\/h,Legs 90° right\|18 km\/h back,Legs 45° left$/.test(dial) &&
      !r.stuck &&
      r.says === 'Jammed' &&
      r.free &&
      r.back === 'Autocannon' &&
      r.walked > 20 &&
      r.murk > 0.15 &&
      r.clear === 0 &&
      later < r.murk / 3 &&
      !errors.length,
    errors[0] || JSON.stringify([dial, r, later]),
  );
};

// the map, who holds what on it, what they remember, and what is built for the money
const atlas = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.evaluate(a => document.querySelector(`[data-act="${a}"]`).click(), a),
    text = q => page.evaluate(q => document.querySelector(q)?.textContent.replace(/\s+/g, ' ') ?? '', q),
    // as many jobs as there can be, some of them in one place
    full = where =>
      page.evaluate(where => {
        const { C, chores } = __g.company,
          { d } = C;
        d.going = null;
        d.board = {
          day: d.day,
          jobs: ['scrap', 'hill', 'quiet', 'market', 'early'].map((id, i) => ({
            id,
            place: where[i % where.length],
            weather: 'clear',
            time: 'day',
          })),
        };
        chores('sydney');
        __g.openBase();
      }, where);
  await page.evaluate(() => document.getElementById('camp').click());
  await page.click('[data-act=new]');
  await page.click('#iskip');
  await act('page:work');
  await page.evaluate(() => {
    for (const m of ['markings', 'ferries']) __g.company.C.d.done[m] = 'won';
    for (const q of __g.STORY.scenes) (__g.company.C.d.scenes ??= {})[q.id] = 1;
    __g.company.C.d.money = 2000;
  });
  // every pin can be pressed where it is, and none leaves the map
  const pins = () =>
    page.evaluate(() => {
      const box = document.querySelector('#base .map').getBoundingClientRect();
      return [...document.querySelectorAll('#base .pin')].map(e => {
        const r = e.getBoundingClientRect(),
          top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return e.contains(top) && r.right <= box.right + 8 && r.left >= box.left && r.top >= box.top;
      });
    });
  const spread = [];
  const towns = Object.keys((await import('../src/balance.js')).ATLAS.at);
  // all over the map, all in one place, and every two places with the jobs shared between them
  for (const w of [towns, ...towns.flatMap((a, i) => [[a], ...towns.slice(i + 1).map(b => [a, b])])]) {
    await full(w);
    spread.push(await pins());
  }
  await full(['reef', 'outback', 'yards', 'forest', 'mountains']);
  const said = [];
  for (const id of ['scrap', 'quiet']) {
    await page.click(`.pin[data-act="job:${id}"]`);
    said.push([
      await text('.bench h4'),
      await text('.bench .client'),
      await text('.atlas .far'),
      await page.evaluate(() => document.querySelectorAll('.atlas .way').length),
      await page.evaluate(() => document.activeElement?.className),
    ]);
  }
  // how many days it takes is never under a pin, whatever job you look at
  const shown = await page.evaluate(() => {
    const out = [];
    for (const a of [...document.querySelectorAll('#base .pin')].map(e => e.dataset.act)) {
      document.querySelector(`#base .pin[data-act="${a}"]`).click();
      const q = document.querySelector('.atlas .far')?.getBoundingClientRect();
      if (q)
        out.push(
          [...document.querySelectorAll('#base .map .spot')].every(e => {
            const b = e.getBoundingClientRect();
            return b.left >= q.right || b.right <= q.left || b.top >= q.bottom || b.bottom <= q.top;
          }),
        );
    }
    return out;
  });
  check('the days of a journey are never under a pin', shown.length > 2 && shown.every(Boolean), `${shown}`);
  await page.click('.pin[data-act="job:quiet"]');
  await page.screenshot({ path: new URL('campaign-map.png', shots).pathname });
  // the story can't be taken for an odd job: its pin says so
  const ranks = await page.evaluate(() =>
    [...document.querySelectorAll('#base .pin')].map(e => e.querySelector('em')?.textContent ?? ''),
  );
  const oddCard = await text('.bench .rank');
  await page.click('#base .pin.main');
  const mainCard = await text('.bench .rank');
  await page.screenshot({ path: new URL('campaign-map-story.png', shots).pathname });
  check(
    'the map has a pin for every job, and pressing one says who for, how far and what it does to whom',
    spread.every(l => l.length >= 5 && l.every(Boolean)) &&
      said.every(s => s[0] && /^For the? ?.+Win, and .+\+2.+−1/i.test(s[1])) &&
      // the easy one is where the airship is, so there is no way to it
      said[0][2] === '' &&
      said[0][3] === 0 &&
      /day/.test(said[1][2]) &&
      said[1][3] === 1 &&
      said[1][4] === 'pin' &&
      ranks.filter(q => q === 'Story').length === 1 &&
      // five odd jobs, and the practice ground
      ranks.filter(q => !q).length === 6 &&
      oddCard === 'Odd job' &&
      mainCard === 'Story' &&
      !errors.length,
    errors[0] || JSON.stringify([ranks, oddCard, mainCard, spread, said]),
  );
  // what they think of you, and what follows from it
  const f = await page.evaluate(() => {
    const g = __g,
      { C, chores, take, launch, debrief, price, tag, board, repairs } = g.company,
      F = g.factions,
      { d } = C,
      out = {},
      job = (id, by) => {
        d.going = null;
        d.result = null;
        d.board = { day: d.day, jobs: [{ id, place: 'forest', weather: 'clear', time: 'day' }] };
        return chores('sydney')[0];
      },
      play = (J, how) => {
        take(J);
        launch();
        debrief(how);
      };
    d.standing = {};
    const plain = job('quiet').pay,
      part = 'w:laser';
    play(job('quiet'), 'won');
    out.won = JSON.stringify(d.standing);
    out.told = d.result.standing.map(q => q.join()).join('|');
    out.at = d.at;
    play(job('quiet'), 'lost');
    out.lost = JSON.stringify(d.standing);
    // the same job and the same part, by what they think
    out.pay = [-3, 0, 4, 8]
      .map(n => ((d.standing.raid = n), job('quiet').pay / plain))
      .map(n => +n.toFixed(2));
    out.tag = [-6, -3, 0, 4, 8].map(n => ((d.standing.port = n), +(tag(part) / price(part)).toFixed(2)));
    // despised: no work from them but a way back, and their pilot may come along to somebody else's fight
    d.standing = { port: -6 };
    const by = id => g.STORY.jobs.find(j => j.id === id),
      seen = [];
    for (let i = 0; i < 20; i++) {
      d.day++;
      seen.push(...board().map(b => by(b.id)));
    }
    out.shut = seen.filter(j => j.by === 'port' && !j.peace && !j.here).length;
    out.way = seen.filter(j => j.peace && j.by === 'port').length;
    const J = job('quiet');
    out.grudge = J.grudge;
    __g.rig(() => 0.1);
    out.ace = (F.ambush(J) ?? []).map(q => q.id).join();
    __g.rig(() => 0.9);
    out.none = (F.ambush(J) ?? []).map(q => q.id).join();
    __g.rig();
    // a peace job, or money
    play(job('sorryPort'), 'won');
    out.peace = d.standing.port;
    d.standing.port = -8;
    const was = d.money;
    out.sorry = [F.sorry('port'), d.standing.port, was - d.money, F.sorry('port')].join();
    // their own things, and only when they trust you
    d.result = null;
    d.going = null;
    d.shop.until = d.day + 9;
    out.shut2 = F.buyGear('port', 'gun');
    d.standing.port = 10;
    const { gun, stim, mech } = F.gear('port');
    out.buy = ['gun', 'gun', 'stim', 'mech', 'mech'].map(w => F.buyGear('port', w));
    out.mine = [d.store[gun], d.stims[stim.slice(2)], d.mechs.filter(m => m.k === mech).length].join();
    out.unfit = g.unfit(mech);
    // the Understorey has no mech to sell, but everything else
    d.standing.root = 10;
    d.money = 5000;
    out.root = [
      F.gear('root').mech ?? 'none',
      ...['mech', 'gun', 'stim'].map(w => F.buyGear('root', w)),
    ].join();
    // never sold by anybody else
    out.yard =
      d.shop.mechs?.some(m => g.KIND[m.k].by) ||
      d.shop.items.some(p => /pilotfish|rivet|cutter|blunder|seedpod/.test(p));
    g.openBase();
    return out;
  });
  await act('page:factions');
  const tiles = await page.$$eval('.factions .bot.thing', l => l.length);
  await act('pick:factions:root');
  const root = await text('.factions .bench');
  await page.screenshot({ path: new URL('campaign-understorey.png', shots).pathname });
  await act('pick:factions:rust');
  const rust = await text('.factions .bench');
  await page.screenshot({ path: new URL('campaign-factions.png', shots).pathname });
  check(
    'factions remember who you worked for: pay, prices, work and what they sell follow',
    f.won === '{"raid":2,"port":-1}' &&
      f.told === 'raid,2,2|port,-1,2' &&
      f.at === 'forest' &&
      f.lost === '{"raid":1,"port":-1}' &&
      f.pay.every((n, i) => Math.abs(n - [0.9, 1, 1.1, 1.2][i]) < 0.03) &&
      f.tag.every((n, i) => Math.abs(n - [1.25, 1.1, 1, 0.93, 0.85][i]) < 0.02) &&
      f.shut === 0 &&
      f.way > 0 &&
      f.grudge === 'port' &&
      f.ace.includes('portAce') &&
      f.none === '' &&
      f.peace === -2 &&
      f.sorry === 'true,-5,150,false' &&
      f.shut2 === false &&
      f.buy.join() === 'true,false,true,true,false' &&
      f.mine === '1,1,1' &&
      f.root === 'none,false,true,true' &&
      !f.unfit &&
      !f.yard &&
      tiles === 5 &&
      /Tasmanian Devil/.test(rust) &&
      /Seed pods/.test(root) &&
      !/undefined|NaN/.test(rust + root) &&
      !errors.length,
    errors[0] || JSON.stringify([f, tiles, rust]),
  );
};

// headquarters: a room at a time, days later it is there, and it does what it says. And the airship
const slipway = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.evaluate(a => document.querySelector(`[data-act="${a}"]`).click(), a);
  await page.evaluate(() => document.getElementById('camp').click());
  await page.click('[data-act=new]');
  await page.click('#iskip');
  await page.evaluate(() => {
    __g.company.C.d.money = 9000;
    __g.openBase();
  });
  await act('page:home');
  await act('enter:bunks');
  await act('land:cliff');
  await act('raise:bunks');
  const half = await page.evaluate(() => [
      __g.home.state().job,
      __g.home.mates(),
      __g.company.C.d.money,
      __g.home.raise('ward'),
    ]),
    page1 = await page.evaluate(() => document.querySelector('#bbody').innerText);
  // the island, with a tag on every room that leads into it, and the airship beside it
  await act('enter:');
  await page.waitForSelector('.isle canvas');
  await page.screenshot({ path: new URL('campaign-home.png', shots).pathname });
  const print = await page.evaluate(() => {
    const box = document.querySelector('.isle').getBoundingClientRect(),
      l = [...document.querySelectorAll('.isle .berth')],
      inside = l.every(e => {
        const r = e.getBoundingClientRect(),
          top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return r.left >= box.left && r.right <= box.right && r.bottom <= box.bottom && e.contains(top);
      }),
      press = a => document.querySelector(`.isle [data-act="${a}"]`).click(),
      says = q => document.querySelector(q)?.textContent ?? '';
    press('pick:home:engine');
    const ship = says('.bench.room h4');
    press('enter:ward');
    const ward = [says('.raise h4'), says('.within')];
    document.querySelector('[data-act="enter:"]').click();
    return { n: l.length, inside, ship, ward, back: document.querySelectorAll('.isle .berth').length };
  });
  check(
    'headquarters is the island, and every room on it can be entered',
    print.n === 6 &&
      print.inside &&
      print.ship.length > 3 &&
      print.ward[0].startsWith('Ward') &&
      print.ward[1].includes('Dr Anh Pham') &&
      print.back === print.n,
    JSON.stringify(print),
  );
  const h = await page.evaluate(() => {
    const g = __g,
      { C, chores, take, debrief, board, offers } = g.company,
      { d } = C,
      H = g.home,
      out = { odd: [] },
      build = k => {
        const ok = H.raise(k);
        d.day += 9;
        H.builders();
        return ok;
      };
    d.day += 9;
    H.builders();
    out.mates = H.mates();
    // every room, all the way, with words for each step
    d.money = 2e4;
    for (const k of g.land.PIECES) g.land.buy(k, k);
    const rooms = Object.keys(g.STORY.rooms);
    for (const k of rooms) {
      while (H.plan(k)) if (!build(k)) return { stuck: k };
      for (let n = 1; n <= H.step(k); n++)
        if (/#|undefined|NaN/.test(H.does(k, n))) out.odd.push(`${k} ${n}: ${H.does(k, n)}`);
    }
    out.steps = rooms.map(k => H.step(k)).join('');
    // what is built on the airship shows from the first step, and with every second one some patches come off its bag
    const lv = d.home.lv,
      faces = o => {
        let n = 0;
        g.shearwater(o).g.traverse(q => {
          if (q.isMesh) n += (q.geometry.index ?? q.geometry.attributes.position).count / 3;
        });
        return n;
      },
      ship = ['engine', 'hoist', 'bay', 'hold', 'berth', 'lift'];
    out.fleet = [];
    d.home.lv = {};
    for (let n = 0; n <= 12; n++) {
      if (n) d.home.lv[ship[(n - 1) % 6]] = Math.ceil(n / 6);
      out.fleet.push(faces(H.outfit()));
    }
    out.looks = H.outfit();
    d.home.lv = lv;
    d.standing = {};
    d.board = null;
    out.jobs = board().length;
    // nearer, and quicker engines
    const J = { days: 5, place: 'reef' };
    d.at = 'sydney';
    const with2 = H.trip(J);
    d.home.lv.engine = 0;
    out.trip = [with2, H.trip(J), H.trip({ ...J, place: 'sydney' })].join();
    d.home.lv.engine = 2;
    // mended on the way, and more taken home
    const m = d.mechs[0];
    m.hp.LT = 0.5;
    d.board = { day: d.day, jobs: [{ id: 'scrap', place: 'sydney', weather: 'clear', time: 'day' }] };
    take(chores('sydney')[0]);
    out.days = d.going.days;
    g.openBase();
    d.told = true;
    d.teach = false;
    g.openBase();
    document.querySelector('[data-act="page:work"]').click();
    out.button = document.querySelector('[data-act=launch]')?.disabled;
    document.querySelector('[data-act=launch]')?.click();
    const up = g.airship();
    out.over = up && [
      up.what,
      up.at.y - g.me.p.y > 40,
      Math.round(Math.hypot(up.at.x - g.me.p.x, up.at.z - g.me.p.z)),
    ];
    for (let i = 0; i < 30 * 45; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.airshipStep(1 / 30);
    }
    out.gone = g.airship();
    // called off: it comes to the flag, sooner with the better hoist
    g.callEvac();
    const at = g.evacGoal();
    out.hoist = H.worth('hoist')[0];
    out.comes = g.airship()?.what;
    for (let i = 0; i < 30 * 12; i++) g.airshipStep(1 / 30);
    const there = g.airship()?.at;
    out.near = there && Math.round(Math.hypot(there.x - at[0], there.z - at[1]));
    g.toHangar();
    g.reset();
    out.cleared = g.airship();
    // a save from before any of this
    const old = structuredClone(d);
    for (const k of ['home', 'standing', 'at']) delete old[k];
    old.going = null;
    out.old = [g.company.restore(JSON.stringify(old)), JSON.stringify(C.d.standing), C.d.at, H.mates()];
    g.openBase();
    return out;
  });
  const pages = {};
  for (const p of ['work', 'sick', 'home', 'factions', 'books']) {
    await act(`page:${p}`);
    pages[p] = await page.evaluate(() =>
      /undefined|NaN|\[object/.test(document.querySelector('#bbody').textContent),
    );
  }
  check(
    'headquarters is built a room at a time, and every room does something',
    half[0] === 'bunks' &&
      half[2] === 8730 &&
      half[3] === false &&
      /Ready in 3 days/.test(page1) &&
      h.mates === half[1] + 2 &&
      !h.odd?.length &&
      h.steps === `${'2'.repeat(13)}1111` &&
      h.jobs === 6 &&
      h.trip === '4,5,4' &&
      h.days === 1 &&
      !h.old[0] &&
      h.old[1] === '{}' &&
      h.old[2] === 'sydney' &&
      h.old[3] === half[1] &&
      !Object.values(pages).some(Boolean) &&
      !errors.length,
    errors[0] || JSON.stringify([half, h, pages]),
  );
  check(
    'the airship shows what is built on it, and loses its patches in six goes',
    h.fleet.length === 13 &&
      h.fleet.every((n, i) => !i || (i <= 6 ? n > h.fleet[i - 1] : n < h.fleet[i - 1])) &&
      h.looks.mended === 6 &&
      h.looks.ups.length === 6,
    JSON.stringify([h.fleet, h.looks]),
  );
  check(
    'the airship drops you, leaves, and comes back for you',
    h.over?.join() === 'leave,true,70' &&
      !h.gone &&
      h.comes === 'come' &&
      h.near < 3 &&
      !h.cleared &&
      h.hoist === 3,
    JSON.stringify(h),
  );
};

// what the airship can carry, jobs that want less, and heavy mechs that cost more and take days to mend
const lifts = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  const r = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      { C } = c,
      d = C.d,
      out = {},
      go = () => document.querySelector('[data-act=launch]'),
      show = J => {
        c.take(J);
        d.told = true;
        d.teach = false;
        d.at = J.place;
        g.openBase();
        document.querySelector('[data-act="page:work"]').click();
      },
      job = id => {
        d.board = { day: d.day, jobs: [{ id, place: 'sydney', weather: 'clear', time: 'day' }] };
        return c.chores('sydney')[0];
      };
    d.money = 9000;
    c.addMech('saltie');
    c.addMech('greatwhite');
    const [salt, shark] = d.mechs.slice(-2);
    const [me, mate] = [d.mine, d.pilots[0].mech];
    // the two heaviest together are too much, until there is more gas
    d.mine = salt.id;
    Object.assign(d.pilots[0], { mech: shark.id, in: true });
    show(job('scrap'));
    out.over = [
      c.tonnes(),
      c.lift(d.going),
      go().disabled,
      /195 of 170 tonnes/.test(document.querySelector('.load').textContent),
    ];
    d.home.lv.lift = 1;
    show(job('scrap'));
    out.more = [c.lift(d.going), go().disabled];
    // a job that wants less says so, whatever the airship can do
    show(job('recipe'));
    out.quiet = [
      c.lift(d.going),
      go().disabled,
      /of 110 tonnes/.test(document.querySelector('.load').textContent),
    ];
    d.pilots[0].in = false;
    show(job('recipe'));
    out.alone = [c.tonnes(), go().disabled];
    // nobody is ever without something light enough
    out.least = Math.min(...g.STORY.jobs.filter(j => j.tons).map(j => j.tons[0]));
    out.light = d.mechs.some(m => m.loan && g.KIND[m.k].t <= 30);
    c.drop();

    // a heavy one is dear to mend, and in the workshop for days
    const hurt = m => (Object.keys(m.hp).forEach(s => (m.hp[s] = 0.5)), c.mending(m)),
      frill = d.mechs.find(m => m.k === 'frilled');
    out.bills = [hurt(frill), hurt(salt)];
    out.days = [c.workdays(frill), c.workdays(salt)];
    c.mend(salt);
    out.shut = [c.grounded(salt), c.health(salt), c.inShop(salt)];
    g.openBase();
    document.querySelector('[data-act="page:mechs"]').click();
    out.tile = document.querySelector(`[data-act="mech:${salt.id}"]`).textContent;
    // nobody waits for it when there is no time
    d.going = { now: 1 };
    out.now = c.grounded(salt);
    d.going = null;
    d.day += 3;
    out.open = c.grounded(salt);
    // a light one is mended while you wait
    const wren = d.mechs.find(m => m.k === 'bilby');
    for (const s in wren.hp) wren.hp[s] = 0.5;
    c.mend(wren);
    out.quick = c.grounded(wren);
    // what the yard asks, per tonne
    out.worth = [c.worth(salt) / 100, c.worth(d.mechs.find(m => m.k === 'bilby')) / 30];
    Object.assign(d, { mine: me });
    Object.assign(d.pilots[0], { mech: mate, in: true });
    show(job('recipe'));
    return out;
  });
  await page.screenshot({ path: new URL('lift.png', shots).pathname });
  check(
    'the airship lifts only so much, and more with more gas',
    r.over.join() === '195,170,true,true' && r.more.join() === '240,false',
    JSON.stringify([r.over, r.more]),
  );
  check(
    'some jobs want less than that, and there is always a mech light enough',
    r.quiet.join() === '110,true,true' && r.alone.join() === '100,false' && r.least >= 100 && r.light,
    JSON.stringify(r),
  );
  check(
    'a heavy mech is dearer to mend and to buy, and days in the workshop',
    r.bills[1] / 100 > (r.bills[0] / 55) * 1.15 &&
      r.days[1] === 2 &&
      r.days[0] < 2 &&
      /In the workshop, ready in 2 days/.test(r.shut[0]) &&
      r.shut[1] === 1 &&
      /Ready in 2 days/.test(r.tile) &&
      !r.now &&
      !r.open &&
      !r.quick &&
      r.worth[0] > r.worth[1] * 1.3 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  await page.close();
};

// what the port has for sale: little, never the same for long, and nothing else can be ordered
const shop = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  const odds = await page.evaluate(() => {
    const { C, price, restock, rare } = __g.company,
      n = 4000,
      sum = { w: 0, e: 0, m: 0, c: 0 },
      seen = new Set();
    let guns = true,
      two = true,
      few = 0;
    // how many of a thing there are, by what it is worth
    const lots = {};
    for (let i = 0; i < n; i++) {
      restock();
      for (const p of C.d.shop.items) {
        const k = rare(p) ? 'rare' : [50, 90, 140, Infinity].find(to => price(p) <= to);
        (lots[k] ??= new Set()).add(C.d.shop.left[p]);
      }
      const l = C.d.shop.items,
        plain = l.filter(p => !rare(p));
      guns &&= plain.filter(p => p[0] === 'w').length === 3 && new Set(l).size === l.length;
      few += l.length - plain.length;
      const jet = p => /^m:(hop|glide|kick)/.test(p);
      two &&= plain.filter(jet).length === 2;
      for (const p of plain) (jet(p) || sum[p[0]]++, seen.add(p));
    }
    // each as a share of all there are: six engines, fifteen extras, two countermeasures
    return {
      guns,
      two,
      few: few / n,
      e: sum.e / n / 6,
      m: sum.m / n / 15,
      c: sum.c / n / 2,
      kinds: seen.size,
      lots: Object.entries(lots)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, l]) => `${k}:${[...l].sort().join('')}`)
        .join(' '),
    };
  });
  const r = await page.evaluate(() => {
    const { C, bill, refit, save } = __g.company,
      m = C.d.mechs.find(m => m.k === 'frilled');
    C.d.money = 3000;
    C.d.shop = { until: C.d.day + 4, items: ['w:mg', 'w:flak', 'w:laser', 'e:brumby', 'm:pad', 'w:longarm'] };
    C.d.shop.left = { 'w:mg': 2, 'w:flak': 1, 'w:laser': 1, 'e:brumby': 1, 'm:pad': 3, 'w:longarm': 1 };
    save();
    // one that isn't for sale is refused, whoever asks
    const to = x => JSON.stringify(JSON.parse(m.fit).map(q => (q?.RA ? { ...q, RA: x } : q))),
      had = m.fit;
    const no = refit(m, to('rail')),
      kept = m.fit === had && C.d.money === 3000;
    // two of something the port has one of can't be bought, and one of them takes it off the shelf
    const two = JSON.stringify(
        JSON.parse(to('laser')).map(q => (q?.RA ? { ...q, LA: 'laser', LT: 'laser' } : q)),
      ),
      over = bill({ ...m, fit: to('none') }, { ...m, fit: two }).none.join();
    const spare = { ...C.d.shop, items: [...C.d.shop.items], left: { ...C.d.shop.left } },
      rest = [m.fit, C.d.money, { ...C.d.store }];
    const went = refit(m, to('flak')) + C.d.shop.items.includes('w:flak');
    [m.fit, C.d.money, C.d.store] = rest;
    C.d.shop = spare;
    save();
    return { id: m.id, over, went, no, kept, none: bill(m, { ...m, fit: to('longarm') }).none.join() };
  });
  await act('page:store');
  await act('stall:port');
  await page.evaluate(() => document.querySelector('.shop').scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: new URL('campaign-shop.png', shots).pathname });
  for (const p of ['w:mg', 'w:mg', 'w:longarm']) await act(`order:${p}`);
  const bought = await page.evaluate(() => {
    const { C } = __g.company;
    return [C.d.store['w:mg'], C.d.store['w:longarm'], C.d.shop.items.length, C.d.money < 3000].join();
  });
  await act('page:mechs');
  await act(`mech:${r.id}`);
  await act(`fit:${r.id}`);
  const bay = await page.evaluate(() => {
    const $ = i => document.getElementById(i),
      says = p => document.querySelector(`#bin [data-it="${p}"]`),
      out = [
        says('w:rail').textContent,
        says('w:rail').classList.contains('full'),
        says('w:laser').textContent,
      ];
    // a fit with something in it that nobody sells can be looked at, not taken
    __g.HG.lo.frilled.RA = 'swarm';
    __g.setMech();
    __g.paintHangar();
    __g.paintBill?.();
    out.push(
      $('wbill').textContent,
      $('bok').disabled,
      document.querySelectorAll('#cards .cost.none').length,
    );
    return out;
  });
  await page.screenshot({ path: new URL('campaign-shop-bay.png', shots).pathname });
  await page.click('#bno');
  // four days later there are other things
  const later = await page.evaluate(() => {
    const { C, load, save } = __g.company;
    // a campaign from before there was a shop gets one
    delete C.d.shop;
    save();
    load();
    return C.d.shop.items.length >= 3 && C.d.shop.until === C.d.day + 4;
  });
  const near = (a, b, by) => Math.abs(a - b) < by;
  check(
    'the port sells three kinds of gun and a fifth of the rest, a rare gun once in fifty, and the bay nothing else',
    odds.guns &&
      // two kinds of jump jets, out of the three for each weight among your mechs
      odds.two &&
      odds.kinds === 45 &&
      near(odds.e, 0.2, 0.02) &&
      near(odds.m, 0.2, 0.02) &&
      near(odds.c, 0.2, 0.03) &&
      near(odds.few, 0.02, 0.012) &&
      r.no.includes('Nobody is selling this now') &&
      r.kept &&
      r.none === 'w:longarm' &&
      r.over === 'w:laser' &&
      r.went === 'false' &&
      odds.lots === '140:12 50:345 90:23 Infinity:1 rare:1' &&
      // both machine guns and the rare one are gone
      bought === '2,1,4,true' &&
      bay[0].includes('Not for sale now') &&
      bay[1] &&
      bay[2].includes('$') &&
      bay[3].startsWith('Not for sale now') &&
      bay[4] &&
      bay[5] === 1 &&
      later &&
      !errors.length,
    errors[0] || JSON.stringify([odds, r, bought, bay, later]),
  );
};
// what you learn yourself in a campaign: points, ranks and what they open, three paths, and one quirk for good
const yourself = async () => {
  const { page, errors } = await open({
      url: `${url}#sydney`,
      context: { viewport: { width: 1280, height: 720 } },
    }),
    act = a => page.click(`[data-act="${a}"]`);
  await fresh(page);
  const r = await page.evaluate(() => {
    const { YOU, career, company } = __g,
      { C, board, tag } = company,
      out = {},
      y = career.you();
    // wins with four kills to each rank
    const pace = [];
    let n = 0;
    while (!career.done() && n < 99) {
      const was = career.grade().n,
        q = career.learnt({ kills: 4 }, 'won');
      n++;
      if (career.grade().n !== was) pace.push(n);
      if (q.all !== 70) out.odd = q;
    }
    out.pace = pace.join();
    out.full = [y.due, y.xp].join();
    // it stops there, a loss teaches less, and going alone twice as much
    out.top = career.learnt({ kills: 4 }, 'won').all;
    C.d.you = null;
    delete C.d.you;
    out.lost = career.learnt({ kills: 1 }, 'lost').all;
    out.alone = career.learnt({ kills: 1, giants: 1, alone: true }, 'won').all;
    out.left = career.learnt({ kills: 0 }, 'left').all;
    // what every step does adds up, and no path goes past its end
    const Y = career.you();
    Y.due = 99;
    for (const p of career.PATHS) for (let i = 0; i < 9; i++) career.advance(p);
    out.steps = JSON.stringify(Y.path);
    out.craft = Object.fromEntries(Object.entries(career.craft()).map(([k, v]) => [k, +v.toFixed(3)]));
    Y.due = 0;
    Y.path = { gunner: 0, driver: 0, leader: 0 };
    // a job for you alone, from the second rank, and only then
    const boards = () => {
      let solo = 0,
        most = 0;
      for (let i = 0; i < 20; i++) {
        C.d.board = null;
        solo += board().filter(b => b.solo).length;
        most = Math.max(most, board().length);
      }
      return [solo, most];
    };
    const none = boards();
    Y.due = 2;
    const some = boards();
    Y.due = 8;
    const more = boards();
    out.boards = [none[0], some[0], more[1] - none[1]].join();
    // the quirk is for good, and prices follow it
    Y.due = 0;
    const gun = 'w:flak',
      was = tag(gun);
    out.picked = career.become('haggler') && !career.become('foot') && Y.quirk === 'haggler';
    out.price = +(tag(gun) / was).toFixed(2);
    Y.quirk = null;
    return out;
  });
  // in a fight: the same hit, the same gun, with and without what you have learned
  const fight = await page.evaluate(() => {
    const g = __g,
      { C, chores, launch, take } = g.company;
    C.d.going = null;
    C.d.board = null;
    for (const p of C.d.pilots) p.in = false;
    take(chores('sydney')[0]);
    const Y = g.career.you();
    Y.path = { gunner: 5, driver: 5, leader: 5 };
    launch();
    const me = g.me,
      craft = me.craft;
    const hit = s => {
      const was = me.hp[s];
      g.hurt(me, s, 4, null);
      return was - me.hp[s];
    };
    me.v = 0;
    const legs = hit('LL');
    me.craft = null;
    const plain = hit('LL');
    me.craft = craft;
    const fast = g.loads(me, 'cannon', 'RA');
    me.craft = null;
    const slow = g.loads(me, 'cannon', 'RA');
    return { legs: +(legs / plain).toFixed(2), load: +(fast / slow).toFixed(3) };
  });
  await page.reload();
  await page.waitForFunction(() => window.__g?.company);
  await page.evaluate(() => {
    const { company, career, openBase } = __g,
      Y = ((company.C.d.you = null), delete company.C.d.you, career.you());
    Object.assign(Y, { due: 2, xp: 40, fights: 6, kills: 14 });
    company.C.d.going = null;
    company.save();
    openBase();
  });
  await act('page:crew');
  await act('mate:you');
  await act('path:driver');
  await act('path:driver');
  await act('back:driver');
  await act('path:leader');
  await page.screenshot({ path: new URL('campaign-you.png', shots).pathname });
  const tall = await page.evaluate(() => document.getElementById('base').scrollHeight);
  await act('become:foot');
  const sure = await page.evaluate(() => __g.career.you().quirk);
  await act('become:foot');
  await page.screenshot({ path: new URL('campaign-you-quirk.png', shots).pathname });
  const ui = await page.evaluate(() => {
    const y = __g.career.you();
    return [JSON.stringify(y.path), y.due, y.quirk, document.querySelectorAll('.paths .has').length].join();
  });
  check(
    'you learn by fighting: ranks, three paths and one quirk, and a fight feels it',
    r.pace === '3,6,12,19,28,39' &&
      r.full === '12,0' &&
      !r.odd &&
      r.top === 0 &&
      r.lost === 20 &&
      r.alone === 140 &&
      r.left === 0 &&
      r.steps === '{"gunner":5,"driver":5,"leader":5}' &&
      r.craft.load === 0.922 &&
      r.craft.heat === 0.883 &&
      r.craft.clear === -1.5 &&
      r.craft.squad === 0.922 &&
      /^0,(19|20),1$/.test(r.boards) &&
      r.picked &&
      r.price === 0.92 &&
      fight.legs === 0.92 &&
      fight.load === 0.922 &&
      sure === null &&
      ui === '{"gunner":0,"driver":1,"leader":1},0,foot,2' &&
      tall <= 880 &&
      !errors.length,
    errors[0] || JSON.stringify([r, fight, sure, ui, tall]),
  );
};
// the company's mechs, its crew and its work, each on about one screen
const slip = async () => {
  const { page, errors } = await open({
      url: `${url}#sydney`,
      context: { viewport: { width: 1280, height: 720 } },
    }),
    act = a => page.click(`[data-act="${a}"]`),
    tall = () => page.evaluate(() => document.getElementById('base').scrollHeight),
    text = q => page.textContent(q);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  // seven mechs, three of them hurt, and money for the first two
  const ids = await page.evaluate(() => {
    const { C, freshFit, mending } = __g.company,
      { d } = C;
    ['possum', 'brolga', 'saltie', 'wombat'].forEach(k =>
      d.mechs.push({
        id: d.next++,
        k,
        fit: freshFit(k),
        hp: Object.fromEntries(Object.keys(d.mechs[0].hp).map(s => [s, 1])),
      }),
    );
    const [mine, crew] = d.mechs,
      wreck = d.mechs.at(-1);
    mine.hp.LA = 0.5;
    crew.hp.LA = 0.5;
    wreck.hp.CT = 0;
    d.money = mending(mine) + mending(crew) + 1;
    d.store = { 'w:laser': 2, 'm:sink': 4, 'f:brolga:legs': 1 };
    d.counter = ['s:ice'];
    d.flags.sunny = 1;
    __g.openBase();
    return { mine: mine.id, crew: crew.id, wreck: wreck.id, yard: d.yard[0].id };
  });
  const work = [await tall(), await page.evaluate(() => document.querySelectorAll('.bot.work .ic').length)];
  // press an odd job, and it is the one in full
  const odd = page.locator('#base .pin:not(.main):not(.practice)').last();
  work.push((await text('.bench .task')).length > 20, (await odd.getAttribute('title')).split(': ')[1]);
  await odd.click();
  work.push(await text('.bench h4'), await page.$$eval('.bench .facts li', l => l.length));
  await page.screenshot({ path: new URL('campaign-work.png', shots).pathname });
  // taken, it shows who goes beside what was agreed, on about a screen
  await page.click('.bench [data-act^="chore:"]');
  if (await page.$('[data-act="told"]')) await act('told');
  work.push(await tall(), await page.evaluate(() => document.querySelectorAll('.hand').length));
  await page.screenshot({ path: new URL('campaign-before.png', shots).pathname });
  await act('drop');
  await act('page:mechs');
  const says = await text('#bbody .dot');
  await page.screenshot({ path: new URL('campaign-slip.png', shots).pathname });
  await act('mendall');
  const mended = await page.evaluate(ids => {
    const { C, mending } = __g.company;
    return [ids.mine, ids.crew, ids.wreck].map(i => mending(C.d.mechs.find(m => m.id === i)) > 0).join();
  }, ids);
  // any of them in full, and those for sale beside our own
  await act(`mech:${ids.wreck}`);
  const full = [await text('.bench'), await page.evaluate(() => document.activeElement.dataset.act)];
  const high = [];
  const does = [];
  await act('page:store');
  for (const s of ['store', 'port', 'counter', 'yard']) {
    await act(`stall:${s}`);
    high.push(await tall());
    // each shelf is under what you do there, and has buttons for nothing else
    does.push(
      await page.evaluate(
        () =>
          `${document.querySelector('.trade [aria-pressed="true"]').parentNode.querySelector('h3').textContent}:${[...new Set([...document.querySelectorAll('.stock :is(.shelf, .wares) li > button:last-child')].map(b => `${b.textContent.split(',')[0]} ${b.className}`))]}`,
      ),
    );
  }
  await act(`mech:${ids.yard}`);
  full.push(await page.evaluate(id => !!document.querySelector(`.bench [data-act="buy:${id}"]`), ids.yard));
  // the crew: a full one, somebody with points, and what Nan would choose for them
  const team = await page.evaluate(() => {
    const { C } = __g.company,
      { d } = C;
    while (d.pilots.length < 7)
      d.pilots.push({ ...structuredClone(d.pilots[1]), id: d.next++, name: `Extra ${d.pilots.length}` });
    d.pilots[2].due = 1;
    Object.assign(d.pilots[2], { mech: d.mechs[3].id, job: 'jam' });
    __g.openBase();
    return d.pilots.map(p => p.id);
  });
  await act('page:crew');
  // the one with a point first. Their job is jamming, so scouting
  const crew = [await tall(), await text('.bench h4'), await text('.learned .pick b')];
  await page.screenshot({ path: new URL('campaign-crew-full.png', shots).pathname });
  await act(`learn:${team[2]}:eyes`);
  // nobody else jumps in when the last point is used, and it can be taken back after a look at another
  crew.push(await text('.bench h4'));
  await act(`mate:${team[0]}`);
  await act(`mate:${team[2]}`);
  await act(`unlearn:${team[2]}:eyes`);
  crew.push(await page.evaluate(i => __g.company.C.d.pilots.find(p => p.id === i).due, team[2]));
  await page.setViewportSize({ width: 390, height: 844 });
  crew.push(
    await page.evaluate(() => {
      const b = document.getElementById('base');
      return b.scrollWidth <= b.clientWidth;
    }),
  );
  await page.screenshot({ path: new URL('campaign-crew-phone.png', shots).pathname });
  await act('page:mechs');
  // on a phone the one you press comes into view
  await page.setViewportSize({ width: 390, height: 844 });
  await act(`mech:${ids.mine}`);
  const phone = await page.evaluate(() => {
    const r = document.querySelector('.bench').getBoundingClientRect(),
      b = document.getElementById('base');
    return r.top >= -1 && r.bottom <= innerHeight + 1 && b.scrollWidth <= b.clientWidth;
  });
  await page.screenshot({ path: new URL('campaign-slip-phone.png', shots).pathname });
  check(
    'the company’s mechs, crew and work fit on about a screen each, and jobs say what sort they are',
    work[0] <= 830 &&
      work[1] >= 4 &&
      work[2] &&
      work[3] === work[4] &&
      [4, 5].includes(work[5]) &&
      work[6] <= 940 &&
      work[7] >= 4 &&
      says.includes('I’d start with the Frilled Lizard, then the Bilby') &&
      mended === 'false,false,true' &&
      full[0].includes('Wombat') &&
      full[0].includes('Can’t go') &&
      full[1] === `mech:${ids.wreck}` &&
      full[2] &&
      high.every(h => h <= 800) &&
      does.join() === 'Sell:Sell sell,Buy:Buy buy,Buy:Buy buy,Buy:' &&
      crew[0] <= 830 &&
      crew.slice(1).join() === 'Macca,Scouting,Macca,1,true' &&
      phone &&
      !errors.length,
    errors[0] || JSON.stringify([work, says, mended, full, high, does, crew, phone]),
  );
};
// what was saved before some mechs and giants were renamed or taken out
const oldSaves = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  await page.evaluate(() => document.getElementById('camp').click());
  const r = await page.evaluate(async () => {
    const { renewed } = await import(location.origin + '/src/saves.js'),
      c = __g.company,
      out = {};
    c.begin();
    // the names of now, turned back into those of then
    const back = { frilled: 'currawong', bilby: 'wagtail', saltie: 'bunyip' },
      d = JSON.parse(JSON.stringify(c.C.d).replace(/\b(frilled|bilby|saltie)\b/g, k => back[k]));
    const own = c.C.d.mechs.map(m => m.k);
    // it had a gun on each arm then
    const fit = JSON.parse(c.freshFit('saltie'));
    fit[0].LA = 'cannon';
    const cannons = d.store['w:cannon'] ?? 0;
    d.mechs.push({
      ...structuredClone(d.mechs[0]),
      id: 901,
      k: 'bunyip',
      fit: JSON.stringify(fit),
      loan: null,
    });
    // and a Missile storm could be in an arm: with room above it they change places, and without it goes to the store
    const storm = (id, lo) => {
      const f = JSON.parse(c.freshFit('greatwhite'));
      f[0] = { ...f[0], ...lo };
      return { ...structuredClone(d.mechs[0]), id, k: 'greatwhite', fit: JSON.stringify(f), loan: null };
    };
    const storms = d.store['w:swarm'] ?? 0;
    d.mechs.splice(
      -1,
      0,
      storm(902, { LA: 'swarm', LT: 'laser' }),
      storm(903, { LA: 'swarm', LT: 'hornet' }),
    );
    d.going = { id: 'built', kind: 'devil', place: 'outback' };
    out.no = c.restore(JSON.stringify(d));
    out.same = c.C.d.mechs.slice(0, own.length).every((m, i) => m.k === own[i]);
    out.last = c.C.d.mechs.at(-1).k;
    // where it has a claw now, the gun is in the store
    out.gun = [JSON.parse(c.C.d.mechs.at(-1).fit)[0].LA ?? 'none', c.C.d.store['w:cannon'] - cannons];
    out.storm = [902, 903]
      .map(id => JSON.parse(c.C.d.mechs.find(m => m.id === id).fit)[0])
      .flatMap(l => [l.LA, l.LT])
      .concat(c.C.d.store['w:swarm'] - storms)
      .join();
    out.going = [c.C.d.going.id, c.C.d.going.kind];
    // a Bilby that was chosen is the mech, and a mission by that name is the digger
    out.now = [renewed('{"kind":"bilby"}').kind, renewed('{"mission":"bilby"}').mission, renewed('null')];
    return out;
  });
  check(
    'a campaign saved before the mechs were renamed goes on with those that took their place',
    r.no === '' &&
      r.same &&
      r.last === 'saltie' &&
      r.gun.join() === 'none,1' &&
      r.storm === 'laser,swarm,none,hornet,1' &&
      r.going.join() === 'built,crab' &&
      r.now.join() === 'bilby,diprotodon,' &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};
// rare guns and things for pilots, under Sunny's counter
const counter = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  // outside a campaign nobody has heard of rare guns
  await page.evaluate(() => __g.openBay());
  const hidden = await page.evaluate(() => document.querySelectorAll('#bin [data-it="w:longarm"]').length);
  await page.evaluate(() => __g.closeBay());
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  await page.evaluate(() => {
    const { C } = __g.company;
    C.d.flags.sunny = 1;
    C.d.money = 2000;
    C.d.counter = ['w:longarm', 'w:shearer', 's:ice', 's:bushfire', 's:drops'];
    // now and then the ordinary store has a rare gun too, which would be counted with these
    C.d.shop.items = C.d.shop.items.filter(p => !__g.company.rare(p));
  });
  await act('page:store');
  await act('stall:counter');
  await page.evaluate(() => document.querySelector('.counter').scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: new URL('campaign-counter.png', shots).pathname });
  // rare guns are stamped, and nothing else is
  const marks = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('#base li, #bin .it')]
        .filter(e => e.offsetParent && (e.matches('.rare') || e.querySelector('mark')))
        .map(e => `${e.matches('.rare')}:${e.querySelector('mark')?.textContent}`)
        .join(),
    );
  const marked = [await marks()];
  const versus = [
    await page.evaluate(() =>
      [...document.querySelectorAll('.counter li')]
        .map(e => e.querySelectorAll('small em').length > 1)
        .join(),
    ),
  ];
  for (const p of ['w:longarm', 's:ice', 's:drops']) await act(`counter:${p}`);
  await page.evaluate(() => (__g.company.C.d.store['w:laser'] = 1));
  await act('stall:store');
  await act('spec:w:longarm');
  marked.push(await page.evaluate(() => document.querySelectorAll('.shelf .rare mark, .spec mark').length));
  marked.push(await page.evaluate(() => document.querySelectorAll('.shelf mark').length));
  versus.push(
    await page.evaluate(() =>
      [...document.querySelectorAll('.spec .versus em')].map(e => `${e.textContent}${e.className}`).join(),
    ),
  );
  await page.evaluate(() => document.querySelector('.shelf .on').scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: new URL('campaign-rare-store.png', shots).pathname });
  await act('spec:w:longarm');
  const bought = await page.evaluate(() => {
    const { C } = __g.company;
    return [C.d.money < 2000, C.d.store['w:longarm'], JSON.stringify(C.d.stims), C.d.counter.length].join();
  });
  // into the bay with it: one can be fitted, and not a second
  const mine = await page.evaluate(() => __g.company.C.d.mechs.find(m => m.k === 'frilled').id);
  await act('page:mechs');
  await act(`mech:${mine}`);
  await act(`fit:${mine}`);
  marked.push(await marks());
  await page.evaluate(() => {
    document.querySelector('#bin [data-it="w:longarm"]').click();
    document.querySelector('#cards [data-sec=RA] .sh').click();
  });
  const fitted = await page.evaluate(() => {
    const row = document.querySelector('#bin [data-it="w:longarm"]');
    return [
      __g.HG.lo.frilled.RA,
      document.getElementById('bok').textContent,
      row?.classList.contains('full'),
      document.querySelectorAll('#bin [data-it="w:shearer"]').length,
    ].join();
  });
  // the cards find their places on the mech as time passes
  await page.evaluate(() => {
    document.querySelector('#bin [data-it="w:longarm"]').scrollIntoView({ block: 'center' });
    for (let i = 0; i < 60; i++) __g.step(0.04);
    __g.render?.();
  });
  await page.screenshot({ path: new URL('campaign-rare.png', shots).pathname });
  // the one with the most to say about it still fits on the screen
  await page.evaluate(() => {
    __g.company.C.d.store['w:shearer'] = 1;
    document.querySelector('[data-tab=e]').click();
    document.querySelector('[data-tab=w]').click();
    document.querySelector('#bin [data-it="w:shearer"]').scrollIntoView({ block: 'center' });
  });
  await page.hover('#bin [data-it="w:shearer"]');
  await page.waitForTimeout(700);
  await page.screenshot({ path: new URL('campaign-rare-tip.png', shots).pathname });
  const tip = await page.evaluate(() => {
    const r = document.querySelector('#tip:has(.versus)')?.getBoundingClientRect();
    return !!r && r.top >= 0 && r.bottom <= innerHeight;
  });
  await page.evaluate(() => {
    const { HG } = __g;
    document.getElementById('fill').click();
    return HG.kind;
  });
  await page.evaluate(() => document.getElementById('bok').click());
  // a dose for a pilot: it counts in the fight, is used up, and has its price
  await page.evaluate(() => {
    const { C, offers, take } = __g.company;
    take(offers()[0]);
    C.d.told = true;
    __g.openBase();
  });
  await act('page:work');
  // each says what it would do for that pilot
  const said = () => page.evaluate(() => document.getElementById('tell').textContent),
    seat = page.locator('[data-seat]').first(),
    says = [];
  for (const k of ['ice', 'drops']) {
    await page.click(`[data-dose=${k}]`);
    await seat.hover();
    says.push(await said());
  }
  await page.click('[data-dose=ice]');
  await seat.click();
  await page.screenshot({ path: new URL('campaign-stim.png', shots).pathname, fullPage: true });
  const r = await page.evaluate(() => {
    const g = __g,
      { C, debrief } = g.company,
      p = C.d.pilots[0],
      out = { cool: g.crew.inFight(p).guns - p.skills.guns };
    document.querySelector('[data-act=launch]').click();
    out.gun = g.me.sl.RA;
    const shot = g.fireW(g.me, 'longarm', g.me.p.clone().setZ(-900), null, 1, 0, 'RA');
    out.shot = shot;
    __g.rig(() => 0.2);
    debrief('won');
    __g.rig();
    out.left = JSON.stringify(C.d.stims);
    out.xp = p.xp;
    out.took = p.stim ?? null;
    g.toHangar();
    document.querySelector('[data-act=looked]').click();
    out.says = document.getElementById('bbody').textContent.includes('nothing between');
    return out;
  });
  check(
    'Sunny sells rare guns, one of each, and things for pilots that can go wrong',
    hidden === 0 &&
      /Gunnery 0 to 1: guns load in 8% less time, make 14% less heat and jam 30% less often.*35 in 100/.test(
        says[0],
      ) &&
      /Aim 1 to 2: shots stray 40% less.*No side effects/.test(says[1]) &&
      tip &&
      versus.join('|') === 'true,true,false,false,false|+28%good,+28%good,+49%good,−50%good,+19%bad' &&
      marked.join('|') === 'true:Rare,true:Rare|2|1|true:Rare' &&
      bought === 'true,1,{"ice":1,"drops":1},2' &&
      fitted === 'longarm,Fit it,true,0' &&
      r.cool === 1 &&
      r.gun === 'longarm' &&
      r.shot &&
      r.left === '{"drops":1}' &&
      r.xp === 0 &&
      r.took === null &&
      r.says &&
      !errors.length,
    errors[0] || JSON.stringify([hidden, says, tip, versus, marked, bought, fitted, r]),
  );
};

// sights that see further, through fog, smoke and the dark, and the smoke that hides both sides
// the film when Sunny is found: with your own mech, to its end or skipped, and only after a win
const films = async () => {
  let page = null;
  const errors = [],
    // the autopilot begins a campaign once on a page
    begin = async (kind, won = true) => {
      await page?.close();
      const o = await open({ url: `${url}#reef` });
      page = o.page;
      errors.push(o.errors);
      await page.evaluate(player);
      return page.evaluate(
        ([kind, won]) => {
          const g = __g;
          playGame({
            kind,
            squad: 1,
            mission: 'c:boat',
            hand: 0.5,
            level: 'easy',
            safe: true,
            watch: () => g.S.time > 1,
          });
          // over at once
          g.S.failed = !won;
          g.S.fin = 0.01;
          g.step(1 / 30);
          return [g.S.mode, !!g.films.now(), !document.getElementById('film').hidden].join();
        },
        [kind, won],
      );
    };
  const out = { lost: await begin('bilby', false), kinds: [] };
  for (const kind of ['saltie', 'funnelweb', 'frilled']) {
    out.kinds.push(await begin(kind));
    out[kind] = await page.evaluate(() => {
      const g = __g,
        me = g.me,
        said = [],
        faces = new Set();
      let n = 0,
        out = 0,
        seated = false,
        last = null;
      while (g.films.now() && n++ < 30 * 90) {
        g.step(1 / 30);
        const F = g.films.now();
        if (!F) break;
        const t = document.querySelector('#fsub p')?.textContent;
        if (t && t !== last) said.push((last = t));
        for (const i of document.querySelectorAll('#fface img'))
          if (!document.getElementById('fface').hidden && i.style.visibility === 'visible')
            faces.add(i.dataset.k);
        // your mech stays in the picture whenever it should be there
        if (!F.Q.near && F.t > 1) {
          g.cam.updateMatrixWorld();
          const p = me.hs[0].w.clone().project(g.cam);
          if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) out++;
        }
        if (F.rider) seated = !!F.rider.parent;
      }
      return {
        kind: me.kind,
        secs: Math.round(n / 30),
        said: said.length,
        you: said.filter(t => t.startsWith('You')).length,
        faces: faces.size,
        out,
        seated,
        after: [
          document.getElementById('film').hidden,
          document.body.classList.contains('filming'),
          document.getElementById('tobase').hidden,
          g.S.mode,
        ].join(),
      };
    });
  }
  // Esc ends it, and nothing under it hears the key
  await begin('bilby');
  await page.evaluate(() => {
    const g = __g;
    while (g.films.now().p.shot !== 'face') g.step(1 / 30);
    for (let i = 0; i < 40; i++) g.step(1 / 30);
    g.draw();
  });
  await page.waitForFunction(() =>
    [...document.querySelectorAll('#fface img')].every(i => i.complete && i.naturalWidth),
  );
  await page.screenshot({ path: new URL('film.png', shots).pathname });
  await page.keyboard.press('Escape');
  out.skipped = await page.evaluate(() =>
    [!!__g.films.now(), document.getElementById('film').hidden, document.activeElement.id].join(),
  );
  check(
    'finding Sunny ends in a film with your own mech, which can be skipped',
    out.lost === 'end,false,false' &&
      out.kinds.every(k => k === 'end,true,true') &&
      ['saltie', 'funnelweb', 'frilled'].every(k => {
        const q = out[k];
        return (
          q.kind === k &&
          q.secs > 40 &&
          q.secs < 55 &&
          q.said === 9 &&
          q.you === 3 &&
          q.faces === 3 &&
          q.out === 0 &&
          q.seated &&
          q.after === 'true,false,false,end'
        );
      }) &&
      out.skipped === 'false,true,tobase' &&
      !errors.flat().length,
    JSON.stringify([out, errors.flat()]),
  );
  await page.close();
};
const glasses = async () => {
  const { page, errors } = await open();
  await page.click('#go');
  // a dry, open strip that runs north
  await page.evaluate(() => {
    const g = __g;
    window.__dry = () => {
      for (let z = -100; z < 700; z += 20)
        for (let x = -500; x < 500; x += 20) {
          let ok = true;
          for (let d = 0; ok && d <= 120; d += 8)
            ok =
              g.sd(x, z - d) > 12 &&
              Math.abs(g.terrain(x, z - d) - g.terrain(x, z)) < 3 &&
              !g.solids.some(s => !s.dead && Math.hypot(s.x - x, s.z - z + d) < s.w + s.d + 6);
          const at = d => ({ x, y: g.terrain(x, z - d) + 9, z: z - d });
          if (ok && g.veil(at(0), at(110), 1) < 0.1) return [x, z];
        }
      throw Error('nowhere dry');
    };
  });
  const r = await page.evaluate(() => {
    const g = __g,
      { screens } = g,
      out = {},
      X = 330,
      Z = -150;
    let foe;
    const stand = (mod, far = 300, weather = 'clear', time = 'day', view = 'plain') => {
      document.getElementById('std').click();
      for (const s in mod) Object.assign(g.HG.mod.frilled[s], mod[s]);
      g.setMech();
      g.reset();
      g.S.mode = 'play';
      g.startWave();
      g.mechs.length = 2;
      foe = g.mechs[1];
      for (const [m, z] of [
        [g.me, Z],
        [foe, Z - far],
      ]) {
        m.p.set(X, g.ground(X, z, 60), z);
        m.v = 0;
        g.pose(m, 0);
      }
      Object.assign(g.WANT, { weather, time });
      g.turn(true);
      g.settle();
      g.setSight(view);
      g.aim.y = 0;
      g.setZoom(1);
    };
    const far = (x, ...w) => {
      stand(x ? { HD: { [x]: 1 } } : {}, 300, ...w);
      return Math.round(g.mySight());
    };
    const each = (...w) => ['', 'fogeye', 'cooled', 'owl', 'barn'].map(x => far(x, ...w));
    out.day = each('clear', 'day');
    out.fog = each('fog', 'day');
    out.dark = each('clear', 'dark');
    out.heat = each('rain', 'day', 'heat');
    // is it on the map? A scope only helps zoomed in, and the way you look
    const seen = () => {
      foe.track = 0;
      g.contactStep(0.3);
      return +foe.seen;
    };
    out.scope = [];
    // some way off with nothing solid in between
    let to = 0;
    const away = mod => {
      stand(mod);
      for (; to < 6.3; to += 0.1) {
        const x = X - Math.sin(to) * 560,
          z = Z - Math.cos(to) * 560;
        foe.p.set(x, g.ground(x, z, 60), z);
        g.pose(foe, 0);
        if (g.contacts.clearTo(g.me, foe, 600)) break;
      }
      g.aim.y = to;
    };
    away({ HD: { scope: 1 } });
    out.scope.push(seen());
    g.setZoom(2);
    out.scope.push(seen());
    g.aim.y = to + 1.5;
    out.scope.push(seen());
    away({});
    g.setZoom(2);
    out.scope.push(seen());
    // the wall: three of them, some seconds apart. It hides you from each other
    const eyes = () => {
      const [a, b] = [g.me, foe].map(m => m.hs[0].w);
      return [+screens.smoked(g.me, a, b), +screens.smoked(foe, b, a)].join('');
    };
    const age = t => {
      for (let i = 0; i < t * 20; i++) screens.screenStep(0.05);
    };
    stand({ LT: { smoke: 1 } }, 200);
    out.wall = [eyes(), seen()];
    out.lay = [screens.lay(g.me, 0), screens.lay(g.me, 0)];
    age(3);
    out.wall.push(eyes(), seen());
    g.setSight('heat');
    out.wall.push(eyes());
    age(14);
    g.setSight('plain');
    out.wall.push(eyes(), screens.banks.length);
    for (let i = 0; i < 3; i++) {
      g.me.cd.sm = 0;
      out.lay.push(screens.lay(g.me, 0));
    }
    for (const x of ['cooled', 'barn']) {
      stand({ HD: { [x]: 1 }, LT: { smoke: 1 } }, 200);
      screens.lay(g.me, 0);
      age(3);
      const plain = eyes();
      g.setSight('heat');
      out[x] = [plain, eyes()].join();
    }
    // nobody has any in the next fight, and none was fitted
    g.reset();
    out.gone = screens.banks.length;
    stand({}, 200);
    out.none = screens.lay(g.me, 0);
    // a wreck hides who is behind it for a while, then only smokes
    const [x, z] = __dry();
    [
      [g.me, 0],
      [foe, -110],
    ].forEach(([m, d]) => {
      m.p.set(x, g.ground(x, z + d, 60), z + d);
      g.pose(m, 0);
    });
    g.send('dingo', x, z - 45);
    const w = g.mechs.at(-1);
    w.p.set(x, g.ground(x, z - 45, 60), z - 45);
    w.alive = false;
    w.cold = 0;
    out.wreck = [eyes()];
    age(4);
    out.wreck.push(eyes());
    w.cold = 99;
    age(30);
    out.wreck.push(eyes());
    // one sight to a head, in the bay
    document.getElementById('std').click();
    g.toHangar();
    return out;
  });
  const shot = async (n, mod, weather, time, view, then) => {
    await page.evaluate(
      ([mod, weather, time, view, then]) => {
        const g = __g;
        document.getElementById('std').click();
        for (const s in mod) Object.assign(g.HG.mod.frilled[s], mod[s]);
        g.setMech();
        g.reset();
        g.S.mode = 'play';
        document.getElementById('hud').hidden = false;
        document.getElementById('start').hidden = true;
        g.startWave();
        g.mechs.length = 1;
        Object.assign(g.WANT, { weather, time });
        g.turn(true);
        g.settle();
        g.setSight(view);
        g.aim.y = g.me.yaw = g.me.ty = 0;
        g.aim.p = 0.02;
        g.me.p.set(-100, g.ground(-100, 100, 60), 100);
        g.send('goanna', -112, 10);
        g.mechs.at(-1).ai = { ...g.mechs.at(-1).ai, foe: null };
        if (then === 'wall') g.screens.lay(g.me, 0);
        if (then === 'wreck') {
          const [x, z] = __dry();
          g.me.p.set(x, g.ground(x, z, 60), z);
          g.mechs.at(-1).p.set(x - 8, g.ground(x - 8, z - 100, 60), z - 100);
          g.send('dingo', x + 2, z - 50);
          g.mechs.at(-1).p.set(x + 2, g.ground(x + 2, z - 50, 60), z - 50);
          g.hurt(g.mechs.at(-1), 'CT', 1e5, g.me);
        }
        g.me.max.CT = g.me.hp.CT = 1e6;
        for (let i = 0; i < (then ? 110 : 20); i++) g.step(1 / 30);
        g.draw();
      },
      [mod, weather, time, view, then],
    );
    await page.screenshot({ path: new URL(`sights-${n}.png`, shots).pathname });
  };
  await shot('fog', {}, 'fog', 'day', 'plain');
  await shot('fog-glass', { HD: { fogeye: 1 } }, 'fog', 'day', 'plain');
  await shot('dark', {}, 'clear', 'dark', 'plain');
  await shot('dark-owl', { HD: { owl: 1 } }, 'clear', 'dark', 'plain');
  await shot('wall', { LT: { smoke: 1 } }, 'clear', 'day', 'plain', 'wall');
  await shot('wall-heat', { LT: { smoke: 1 } }, 'clear', 'day', 'heat', 'wall');
  await shot('wall-cooled', { HD: { cooled: 1 }, LT: { smoke: 1 } }, 'clear', 'day', 'heat', 'wall');
  await shot('wreck', {}, 'clear', 'day', 'plain', 'wreck');
  // a second sight takes the place of the first
  const bay = await page.evaluate(() => {
    const g = __g;
    document.getElementById('std').click();
    g.toHangar();
    g.HG.mod.frilled.HD = { optics: 1 };
    g.setMech();
    g.openBay();
    document.querySelector('[data-tab=h]').click();
    const rows = [...document.querySelectorAll('#bin .it')].map(e => e.dataset.it).join(' ');
    document.querySelector('#bin [data-it="m:owl"]').click();
    document.querySelector('#cards [data-sec=HD] .sh').click();
    return [rows, JSON.stringify(g.HG.mod.frilled.HD)];
  });
  await page.screenshot({ path: new URL('sights-bay.png', shots).pathname });
  check(
    'sights help in the fog, the dark and smoke, one to a head, and smoke hides both sides',
    r.day.join() === '484,484,484,484,484' &&
      r.fog.join() === '155,310,155,155,248' &&
      r.dark.join() === '193,193,193,387,310' &&
      r.heat.join() === '252,252,470,252,402' &&
      r.scope.join() === '0,1,0,0' &&
      r.wall.join() === '00,1,11,0,11,00,0' &&
      r.lay.join() === 'true,false,true,true,false' &&
      r.cooled === '11,01' &&
      r.barn === '11,01' &&
      !r.gone &&
      !r.none &&
      r.wreck.join() === '00,11,00' &&
      bay[0] === 'm:optics m:scope m:fogeye m:cooled m:owl m:computer m:scanner' &&
      bay[1] === '{"owl":1}' &&
      !errors.length,
    errors[0] || JSON.stringify([r, bay]),
  );
};
// something rare from Sunny every few missions, and less often the more of them you have
const finds = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  const r = await page.evaluate(() => {
    const g = __g,
      { C, begin, debrief, offers, rare, rares, take } = g.company,
      gap = (store, met = true) => {
        begin();
        C.d.flags.sunny = met ? 1 : 0;
        C.d.store = store;
        let n = 0,
          at = 0,
          longest = 0;
        for (let i = 1; i <= 3000; i++) {
          if (!g.deals.find()) continue;
          n++;
          longest = Math.max(longest, i - at);
          at = i;
        }
        return { n: n && 3000 / n, longest };
      },
      out = {
        none: gap({}),
        some: gap({ 'w:longarm': 1, 'w:shearer': 1 }),
        many: gap({ 'w:longarm': 2, 'w:shearer': 1, 'w:cold': 1, 'm:hush': 2 }),
        unmet: gap({}, false).n,
      };
    // lose the search for Sunny, walk away from the next one, and Sunny still turns up
    begin();
    const quit = (id, how) => {
      C.d.money = 3000;
      take(offers().find(m => m.id === id));
      C.d.told = true;
      // the flight there is left out: it would load the page again
      C.d.going.place = 'sydney';
      g.openBase();
      document.querySelector('[data-act="page:work"]').click();
      document.querySelector('[data-act=launch]').click();
      debrief(how);
      C.d.result = null;
      g.toHangar();
      return +!!C.d.flags.sunny;
    };
    C.d.done.markings = 'won';
    C.d.scenes = { crate: 1, first: 1 };
    out.walks = [quit('boat', 'lost'), quit('timber', 'left')].join();
    // those on a mech count too, and what you have doesn't turn up again
    begin();
    C.d.flags.sunny = 1;
    const m = C.d.mechs.find(m => m.k === 'frilled');
    m.fit = JSON.stringify(
      JSON.parse(m.fit).map(q => (typeof q?.RA === 'string' ? { ...q, RA: 'longarm' } : q)),
    );
    C.d.store = { 'w:cold': 1 };
    out.have = rares();
    const seen = new Set();
    for (let i = 0; i < 1500; i++) seen.add(g.deals.find());
    out.again = seen.has('w:longarm') || seen.has('w:cold');
    out.one = C.d.counter.filter(rare).length;
    // it stays when the rest of the counter is new
    const kept = C.d.counter.find(rare);
    g.deals.smuggle();
    out.stays = C.d.counter.includes(kept) && C.d.counter.length === 5;
    // after a fight the page says so, and walking away earns nothing
    C.d.dry = 50;
    const go = () => {
      take(offers()[0]);
      C.d.told = true;
      g.openBase();
      document.querySelector('[data-act="page:work"]').click();
      document.querySelector('[data-act=launch]').click();
    };
    go();
    debrief('left');
    out.left = C.d.result.found ?? null;
    C.d.result = null;
    g.toHangar();
    C.d.money = 3000;
    go();
    debrief('lost');
    out.found = C.d.result.found;
    g.toHangar();
    document.querySelector('[data-act=looked]')?.click();
    out.says = document.getElementById('bbody').textContent.includes('put something aside');
    return out;
  });
  await page.evaluate(() =>
    [...document.querySelectorAll('#bbody .say')]
      .find(e => e.textContent.includes('put something aside'))
      ?.scrollIntoView({ block: 'center' }),
  );
  await page.screenshot({ path: new URL('campaign-found.png', shots).pathname });
  check(
    'Sunny finds something rare every few missions, and less often the more you have',
    r.none.n > 2 &&
      r.none.n < 3 &&
      r.none.longest <= 5 &&
      r.some.n > r.none.n + 0.2 &&
      r.many.n > r.some.n + 0.3 &&
      r.many.n < 5 &&
      r.unmet === 0 &&
      r.walks === '0,1' &&
      r.have === 2 &&
      !r.again &&
      r.one === 1 &&
      r.stays &&
      !r.left &&
      !!r.found &&
      r.says &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};
// every rare gun fires like the one it is made from, and the page says when Sunny has one
const rarities = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      bad = [];
    let n = 0;
    for (const w of Object.keys(g.WP).filter(q => g.WP[q].of)) {
      const D = g.WP[w],
        sl = ['missile', 'swarm', 'hornet'].includes(D.of) ? 'LT' : 'RA',
        // heavy enough, and with no gun of its own there
        k = ['greatwhite', 'python', 'lorikeet', 'thylacine'].find(q => {
          if (!g.fits2(sl, q).includes(w)) return false;
          g.toHangar();
          g.HG.kind = q;
          g.HG.lo[q] = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', [sl]: w };
          g.setMech();
          return g.KIND[q].t >= (D.min ?? 0) && (g.me.moulds?.[sl] || g.me.lithos?.[sl]);
        });
      n++;
      if (!k) {
        bad.push(`${w} goes on nobody`);
        continue;
      }
      document.getElementById('go').click();
      g.S.next = 1e9;
      g.S.cock = false;
      const m = g.me,
        at = m.p.clone().add({ x: 0, y: 5, z: -300 }),
        moves = m.moulds?.[sl]?.w ?? (m.lithos?.[sl] && 'litho');
      for (let i = 0; i < 20; i++) g.step(1 / 30);
      const fired = g.fireW(m, w, at, null, 1, 0, sl),
        hot = m.heat;
      for (let i = 0; i < 120; i++) g.step(1 / 60);
      if (!fired || !(hot > 0) || ![m.heat, m.cd[sl]].every(Number.isFinite))
        bad.push(`${w} ${fired} ${hot}`);
      if (moves !== D.of) bad.push(`${w} looks like ${moves}`);
    }
    // the Firehawk burns somebody 55 metres away, and the Furnace doesn't
    const burns = w => {
      g.toHangar();
      g.HG.kind = 'greatwhite';
      g.HG.lo.greatwhite = { RA: w, LA: 'none', LT: 'none', RT: 'none', CM: 'none' };
      g.setMech();
      document.getElementById('go').click();
      g.S.next = 1e9;
      g.S.cock = false;
      const m = g.me,
        t = g.send('goanna', m.p.x, m.p.z - 60, 1),
        armour = () => Object.values(t.hp).reduce((a, q) => a + q, 0),
        was = armour();
      for (let i = 0; i < 90; i++) {
        t.off = 9;
        t.p.set(m.p.x, g.terrain(m.p.x, m.p.z - 60), m.p.z - 60);
        g.step(1 / 60);
        m.heat = 0;
        m.cd.RA = 0;
        g.fireW(m, w, t.hs[0].w.clone(), t, 1, 0, 'RA');
      }
      const lost = was - armour();
      t.alive = false;
      return lost > 1;
    };
    return { n, bad, burns: [burns('furnace'), burns('firehawk')].join() };
  });
  await page.close();
  const two = await open({ url: `${url}#sydney` }),
    p = two.page;
  await p.evaluate(() => document.getElementById('camp').click());
  await p.click('[data-act=new]');
  await p.click('#iskip');
  const seen = () =>
      p.evaluate(() => [
        !!document.querySelector('#bbody .rarity'),
        !!document.querySelector('#btabs [data-act="page:store"] .badge'),
        !!document.querySelector('.stalls [data-act="stall:counter"] .badge'),
      ]),
    put = l =>
      p.evaluate(l => {
        const { C } = __g.company;
        Object.assign(C.d.flags, { sunny: 1 });
        Object.assign(C.d, { counter: l, money: 2000 });
        __g.openBase();
      }, l),
    out = [];
  // after the talk of the first day, if there is any
  await p.evaluate(() => {
    const { C, offers } = __g.company;
    C.d.scenes = { crate: 1, first: 1 };
    return offers().length;
  });
  await put(['w:laser', 's:ice']);
  out.push(await seen());
  await put(['w:kingfisher', 'w:laser', 's:ice']);
  out.push(await seen());
  await p.screenshot({ path: new URL('campaign-rarity.png', shots).pathname });
  await p.click('.rarity');
  await p.waitForTimeout(100);
  out.push(await seen());
  const there = await p.evaluate(() => {
    const q = document.querySelector('.counter .rare').getBoundingClientRect();
    return q.top >= 0 && q.bottom <= innerHeight;
  });
  await p.screenshot({ path: new URL('campaign-rarity-counter.png', shots).pathname });
  await p.click('[data-act="counter:w:kingfisher"]');
  out.push(await seen());
  // nobody is offered a gun that none of their mechs could carry
  const light = await p.evaluate(() => {
    const { C } = __g.company,
      l = new Set();
    C.d.mechs = C.d.mechs.filter(m => __g.KIND[m.k].t < 55);
    for (let i = 0; i < 600; i++) l.add(__g.deals.find());
    return [C.d.mechs.length > 0, [...l].filter(q => q && __g.WP[q.slice(2)]?.min).length, l.size];
  });
  check(
    'every rare gun fits, fires and looks like the one it is made from',
    r.n > 20 && !r.bad.length && r.burns === 'false,true' && !errors.length,
    errors[0] || r.bad.join('; ') || `${r.n}, burns: ${r.burns}`,
  );
  check(
    'the campaign says when Sunny has something rare, leads there, and stops when it is sold',
    JSON.stringify(out) === '[[false,false,false],[true,true,false],[false,true,true],[false,false,false]]' &&
      there &&
      light[0] &&
      light[1] === 0 &&
      light[2] > 5 &&
      !two.errors.length,
    two.errors[0] || JSON.stringify([out, there, light]),
  );
  await p.close();
};
// the biscuit tin before a fight: dragging, pressing, the keyboard, and what Sunny would do
const biscuits = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  await page.evaluate(() => document.getElementById('camp').click());
  await page.click('[data-act=new]');
  await page.click('#iskip');
  const ids = await page.evaluate(() => {
    const { C, freshFit, offers, take } = __g.company,
      { d } = C;
    // a jammer, two who shoot from afar, and one who gets close
    ['possum', 'brolga', 'saltie', 'wombat'].forEach((k, i) => {
      const m = {
        id: d.next++,
        k,
        fit: freshFit(k),
        hp: Object.fromEntries(Object.keys(d.mechs[0].hp).map(s => [s, 1])),
      };
      d.mechs.push(m);
      Object.assign(d.pilots[i], { mech: m.id, in: true });
    });
    d.pilots[0].job = 'jam';
    d.pilots[1].job = 'far';
    d.pilots[3].job = 'push';
    d.stims = { salts: 1, drops: 2, ice: 1, magpie: 1, bushfire: 1 };
    take(offers()[0]);
    d.told = true;
    __g.openBase();
    return d.pilots.map(p => p.id);
  });
  const has = () => page.evaluate(() => __g.company.C.d.pilots.map(p => p.stim ?? '-').join()),
    mid = async q => {
      const b = await page.locator(q).boundingBox();
      return [b.x + b.width / 2, b.y + b.height / 2];
    },
    drag = async (a, b, shot) => {
      await page.mouse.move(...(await mid(a)));
      await page.mouse.down();
      await page.mouse.move(...(await mid(b)), { steps: 5 });
      if (shot) await page.screenshot({ path: new URL(shot, shots).pathname });
      const text = await page.evaluate(() => document.getElementById('tell').textContent);
      await page.mouse.up();
      return text;
    },
    slot = i => `[data-slot="${ids[i]}"]`,
    out = {};
  await page.locator('.tin').scrollIntoViewIfNeeded();
  await page.screenshot({ path: new URL('campaign-tin.png', shots).pathname });
  out.size = await page.evaluate(() => {
    const r = document.querySelector('.tin').getBoundingClientRect();
    return [
      Math.round(r.height),
      [...document.querySelectorAll('.tin *')].filter(
        e => !e.closest('svg') && e.clientWidth && e.scrollWidth > e.clientWidth + 1,
      ).length,
      [...document.querySelectorAll('.tin *')].filter(e => parseFloat(getComputedStyle(e).fontSize) < 13)
        .length,
    ];
  });
  const none = await has();
  out.told = await drag('[data-dose=ice]', slot(1), 'campaign-tin-drag.png');
  out.steps = [none, await has()];
  // onto somebody else, onto somebody who has one, and off into nowhere
  await drag(slot(1), slot(2));
  out.steps.push(await has());
  await drag('[data-dose=drops]', slot(1));
  await drag(slot(1), slot(2));
  out.steps.push(await has());
  await drag(slot(2), '#bname');
  out.steps.push(await has());
  // pressing instead, and the same with the keys
  await page.click('[data-dose=magpie]');
  await page.click(slot(3));
  await page.click(slot(1));
  out.steps.push(await has());
  await page.focus('[data-dose=salts]');
  await page.keyboard.press('Enter');
  await page.focus(slot(0));
  await page.keyboard.press('Enter');
  out.steps.push(await has());
  // the last one is gone, and can't be given twice
  out.gone = await page.evaluate(() => document.querySelector('[data-dose=salts]').disabled);
  await page.click('[data-tin=advice]');
  out.advice = await has();
  out.done = await page.evaluate(() => !document.querySelector('[data-tin=advice]'));
  await page.screenshot({ path: new URL('campaign-tin-full.png', shots).pathname });
  await page.click('[data-tin=none]');
  out.back = await has();
  out.why = await page.evaluate(() => [...document.querySelectorAll('.seat p')].map(e => e.textContent));
  await page.setViewportSize({ width: 390, height: 780 });
  await page.locator('.tin').scrollIntoViewIfNeeded();
  await page.screenshot({ path: new URL('campaign-tin-phone.png', shots).pathname });
  out.phone = await page.evaluate(
    () => document.querySelector('.tin').getBoundingClientRect().right <= innerWidth,
  );
  const plan = out.advice.split(',');
  check(
    'the biscuit tin is small, and gives with a drag, a press or the keys',
    out.size[0] < 260 &&
      !out.size[1] &&
      !out.size[2] &&
      /Blue ice for Kez.*make 14% less heat.*35 in 100/.test(out.told) &&
      out.steps.slice(0, 5).join(' ') === '-,-,-,- -,ice,-,- -,-,ice,- -,ice,drops,- -,ice,-,-' &&
      out.steps[5] === '-,-,-,magpie' &&
      out.steps[6] === 'salts,-,-,magpie' &&
      out.gone &&
      out.back === '-,-,-,-' &&
      out.phone,
    JSON.stringify(out),
  );
  check(
    'Sunny has advice, never gives more than there is, and says why',
    plan.length === 4 &&
      ['drops', 'bushfire'].includes(plan[1]) &&
      plan.filter(k => k !== '-').length > 1 &&
      ['salts', 'ice', 'magpie', 'bushfire'].every(k => plan.filter(q => q === k).length < 2) &&
      out.done &&
      /^(Steady drops|Bushfire), to hit more/.test(out.why[1]) &&
      !errors.length,
    errors[0] || JSON.stringify([plan, out.why]),
  );
};

// Wren, Sunny and Priya: what they sell, and what it does
const deals = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`);
  await page.evaluate(() => document.getElementById('camp').click());
  await act('new');
  await page.click('#iskip');
  const early = await page.evaluate(() => {
    const { C, offers, take } = __g.company;
    take(offers()[0]);
    return [
      __g.deals.clauses(C.d.going).length,
      __g.deals.favours(C.d.going).length,
      [...document.querySelectorAll('#btabs button')].some(b => b.textContent === 'Laboratory'),
    ];
  });
  await page.evaluate(() => {
    const g = __g,
      { d } = g.company.C;
    for (const m of g.STORY.missions.filter(m => m.act < 3 || m.id === 'lastout')) {
      // the far north is only met, or the next one wouldn't wait and there would be no odd jobs
      if (m.act < 3) d.done[m.id] = 'won';
      d.flags[`${m.id}Met`] = 1;
    }
    d.flags.sunny = 1;
    d.scenes = Object.fromEntries(g.STORY.scenes.map(q => [q.id, 1]));
    d.money = 900;
    d.going = null;
    d.rivals = { halloran: { met: 1, last: 'chased' } };
    g.openBase();
  });
  // a prototype: ordered, finished, and on a mech
  await act('page:lab');
  await act('build:blood');
  await page.evaluate(() => {
    __g.company.C.d.day += 9;
    __g.deals.tinker();
    __g.openBase();
  });
  await page.selectOption('[data-proto="blood"]', { index: 1 });
  await page.screenshot({ path: new URL('campaign-lab.png', shots).pathname });
  // a job that somebody you know wants too
  await page.evaluate(() => {
    const { C, chores, take } = __g.company;
    C.d.day = 18;
    C.d.board = { day: 18, jobs: [{ id: 'bounty', place: 'sydney', weather: 'clear', time: 'day' }] };
    take({ ...chores('sydney').find(j => j.id === 'bounty'), place: 'sydney' });
    C.d.told = true;
  });
  await act('page:work');
  await page.click('.deal:nth-of-type(2) input');
  const money = await page.evaluate(() => __g.company.C.d.money);
  // each favour says what it does, with the figures the fight uses
  const told = await page.$$eval('.favours small', l => l.map(q => q.textContent).join(' '));
  await page.locator('.favours').scrollIntoViewIfNeeded();
  await page.screenshot({ path: new URL('campaign-wren.png', shots).pathname });
  await act('wren:count');
  await page.screenshot({ path: new URL('campaign-deals.png', shots).pathname, fullPage: true });
  const r = await page.evaluate(money => {
    const g = __g,
      c = g.company,
      { d } = c.C,
      J = d.going,
      { S } = g,
      out = { spent: money - d.money, seen: J.wren.seen.length, who: J.wren.who.join(), deal: J.deal.kind };
    out.one = g.deals.favours(J).length;
    document.querySelector('[data-act="launch"]').click();
    const [first] = J.with.waves;
    for (let i = 0; i < 900 && !S.wave; i++) g.step(1 / 30);
    out.same = first.length === 1;
    out.rival = g
      .plan()
      .foes.map(f => f.id)
      .join();
    out.heat = g.me.proto.heat;
    g.closeBase();
    out.clean = !g.me.proto && !g.plan();
    // every contract, won, lost and walked away from
    const pay = (kind, won, team, more = {}) => {
      Object.assign(g.S, { time: 100 }, more);
      Object.assign(g.G1, { crushed: 2, felled: 1 });
      return g.deals
        .wages({ n: 'x', pay: 100, deal: kind && { kind, nine: more.nine } }, won, team)
        .reduce((a, [, n]) => a + n, 0);
    };
    out.pay = [
      pay(null, true, 1),
      pay(null, false, 1),
      pay(null, null, 1),
      pay('nofee', true, 1),
      pay('nofee', false, 1),
      pay('breakages', true, 1),
      pay('quick', true, 1),
      pay('quick', true, 1, { time: 900 }),
      pay('alone', true, 0),
      pay('alone', true, 1),
      pay('finders', true, 1),
      pay('nofee', true, 1, { nine: true }),
    ].join();
    return out;
  }, money);
  check(
    'Sunny’s contracts, Wren’s favours and Priya’s prototypes do what they say',
    early.join() === '0,0,false' &&
      /which mechs.*13% less.*Keeps Halloran away.*12% more/.test(told) &&
      r.spent === 20 &&
      r.seen === 3 &&
      r.who === 'Halloran' &&
      r.one === 0 &&
      r.same &&
      r.rival === 'halloran' &&
      r.heat < 1 &&
      r.clean &&
      r.pay === '100,30,0,145,0,104,140,60,135,50,75,100' &&
      !errors.length,
    errors[0] || JSON.stringify([early, told, r]),
  );
};

// the other ways it can end: bought, beaten and brought back, and the fortress flattened
const endings = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.click(`[data-act="${a}"]`),
    title = () => page.textContent('#bbody h3');
  await page.evaluate(() => document.getElementById('camp').click());
  // everything up to the last night is behind you, with these flags
  const night = async flags => {
      await page.evaluate(flags => {
        const g = __g,
          c = g.company;
        c.begin();
        const { d } = c.C,
          desk = flags.desk;
        for (const m of g.STORY.missions)
          if (!m.last && (!desk || m.act < 4)) {
            d.done[m.id] = 'won';
            d.flags[`${m.id}Met`] = 1;
          }
        d.scenes = Object.fromEntries(g.STORY.scenes.map(q => [q.id, 1]));
        Object.assign(d.flags, flags);
        g.openBase();
      }, flags);
      await act('page:work');
      return page.$$eval('.board .bots .main', l => l.map(b => b.dataset.act.slice(4)).join());
    },
    fight = async (id, how) => {
      await act(`job:${id}`);
      await act(`take:${id}`);
      await act('told');
      if (await page.$('[data-act="travel"]')) {
        await act('travel');
        await page.waitForFunction(() => window.__ready && __g.MAP.id === 'outback');
      }
      await act('launch');
      await page.evaluate(how => {
        const g = __g;
        for (let i = 0; i < 30 * 900 && g.S.mode === 'play'; i++) {
          if (how === 'lost') g.hurt(g.me, 'CT', 1e3);
          else {
            Object.assign(g.me.hp, g.me.max);
            g.me.heat = 0;
            if (i % 30 === 0)
              for (const m of g.mechs)
                if (m !== g.me && !m.ally && !m.town && m.alive) {
                  for (const s in m.hp) if (m.boss && m.alive) g.hurt(m, s, 1e6, g.me);
                  g.hurt(m, 'CT', 1e6, g.me);
                }
            // nobody's water: it takes the pumps with it
            if (how === 'dry' && i === 20) for (const k of g.keeps().slice(0, 5)) k.s.hit(1e6);
          }
          g.step(1 / 30);
        }
      }, how);
      await page.click('#tobase');
      await act('looked');
      await act('on');
      return title();
    };
  const claims = 'menindee tanks quench cutler spring harbour'.split(' '),
    kept = n => Object.fromEntries(claims.map((id, i) => [`${id}${i < n ? 'Kept' : 'Cashed'}`, 1])),
    offers = [await night({}), await night({ desk: 1 })],
    bought = await fight('cockatoo', 'won');
  await night(kept(6));
  const fell = await fight('sum', 'lost');
  await act('rewind');
  const again = await page.$$eval('[data-act^="job:"].main', l => l.map(b => b.dataset.act).join());
  const again2 = async (flags, how = 'won') => {
      await night(flags);
      return fight('sum', how);
    },
    dry = await again2(kept(6), 'dry'),
    short = await again2(kept(0)),
    table = await again2({ ...kept(6), tanksWhole: 1, published: 1 });
  await page.screenshot({ path: new URL('campaign-table.png', shots).pathname, fullPage: true });
  check(
    'the campaign can end in five ways, and the last day be fought again',
    offers.join() === 'sum,cockatoo' &&
      bought === 'A window that opens' &&
      fell === 'Half' &&
      again.includes('job:sum') &&
      dry === 'Nobody’s water' &&
      short === 'A short table' &&
      table === 'Page nine' &&
      !errors.length,
    errors[0] || JSON.stringify([offers, bought, fell, again, dry, short, table]),
  );
};

// what a claim is worth and who gets it, what is owed, and who sits down with whom
const claims = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  await fresh(page);
  const r = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      k = g.claims,
      { STORY, CLAIMS } = g,
      out = {},
      begin = flags => {
        c.begin();
        Object.assign(c.C.d.flags, flags);
        c.C.d.money = 1000;
      },
      met = Object.fromEntries(Object.values(STORY.claims).map(q => [q.from, 1])),
      all = how => k.IDS.forEach(id => k.settle(id, how));
    // the first claim is yours before Sunny is found, and nobody you haven't met has anything to say yet
    const press = a => document.querySelector(`#base [data-act="${a}"]`)?.click(),
      named = flags => {
        begin(flags);
        g.openBase();
        return ['page:work', 'page:home', 'page:store', 'page:factions', 'page:books'].map(a => {
          press(a);
          const words = document.querySelector('#base').textContent;
          return (
            +/Sunny|Marchetti|Wren’s/.test(words) + document.querySelectorAll('[data-act="page:tin"]').length
          );
        });
      };
    out.early = named({ markingsMet: 1 }).join();
    out.found = named({ markingsMet: 1, sunny: 1 }).join();
    press('page:work');
    g.closeBase();
    // one of each: into the tin, into the till, and off the debt
    begin(met);
    out.held = k.held().length;
    k.settle('menindee', 'kept');
    k.settle('tanks', 'cashed');
    k.settle('quench', 'sold');
    out.money = c.C.d.money - 1000 === CLAIMS.worth.tanks;
    out.off = k.due('first') === Math.max(0, CLAIMS.due.first - CLAIMS.worth.quench);
    out.states = ['menindee', 'tanks', 'quench', 'cutler'].map(k.state).join();
    // a claim from a mission that went wrong is worth less
    const full = k.value('cutler');
    c.C.d.done[STORY.claims.cutler.at] = 'lost';
    out.less = k.value('cutler') < full;
    // paid with money, and what can't be paid is taken in things or stands over, but you are never stopped
    begin(met);
    c.C.d.money = CLAIMS.due.first + 10;
    let [[, , , pays]] = k.payment('first');
    pays();
    out.paid = [c.C.d.money, k.next()].join();
    begin(met);
    c.C.d.money = 20;
    out.poor = k.payment('first').length > 0;
    k.payment('first')[0][3]();
    out.on = [k.next(), c.C.d.money >= 0, c.C.d.mechs.length > 0].join();
    // the table: nobody for nothing, a quarrel empties a chair, and settling it fills it again
    begin(met);
    out.none = k.table().length;
    all('kept');
    const q = k.quarrels();
    out.quarrels = q.length;
    out.some = k.table().length;
    for (const o of q) for (const f of [o.settled].flat()) c.C.d.flags[f.split('|')[0]] = 1;
    out.all = [k.table().length, k.quarrels().length].join();
    c.C.d.flags.raided = 1;
    out.burnt = k.table().includes('raid');
    // one claim comes back, once, for more than it was worth
    k.settle('menindee', 'sold');
    k.settle('tanks', 'sold');
    c.C.d.money = 5000;
    out.back = [k.putBack('menindee'), k.state('menindee'), k.putBack('tanks')].join();
    out.dear = 5000 - c.C.d.money > k.value('menindee');
    return out;
  });
  check(
    'a claim is kept, collected or sold, a payment always finds an answer, and quarrels empty chairs',
    r.held === 6 &&
      r.early === '0,0,0,0,0' &&
      r.found === '1,1,1,1,1' &&
      r.money &&
      r.off &&
      r.states === 'kept,cashed,sold,held' &&
      r.less &&
      r.paid === '10,second' &&
      r.poor &&
      r.on === 'second,true,true' &&
      r.none === 0 &&
      r.quarrels > 0 &&
      r.some < 6 &&
      r.all === '6,0' &&
      !r.burnt &&
      r.back === 'true,kept,false' &&
      r.dear &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// the lamps of Tallwood: put out, the hall is burnt by somebody else. Stood under, everything turns round
const tallwood = async () => {
  const { page, errors } = await open({ url: `${url}#forest` });
  await fresh(page);
  const r = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      { S } = g,
      go = how => {
        c.begin();
        c.C.d.teach = false;
        c.C.d.going = c.storyMission('client');
        c.C.d.told = true;
        g.openBase();
        // nothing gives it away
        const page = document.getElementById('bbody').textContent,
          { door, hp } = g.town();
        document.querySelector('[data-act=launch]').click();
        let words = '';
        for (let i = 0; i < 30 * 500 && S.mode === 'play'; i++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.heat = 0;
          if (how === 'door' && i > 30 && !g.mechs.some(m => m.town)) {
            g.me.p.set(door[0], g.terrain(...door), door[1]);
            g.me.v = 0;
          }
          if (i % 20 === 0)
            for (const m of g.mechs)
              if (
                m !== g.me &&
                !m.ally &&
                !m.town &&
                m.alive &&
                (how === 'lamps' || g.mechs.some(q => q.town))
              )
                g.hurt(m, 'CT', 1e6, g.me);
          g.step(1 / 30);
          if (i === 20) words = [...g.mission().aims()].join() + document.getElementById('hud').textContent;
        }
        const { flags } = c.C.d;
        return {
          won: S.won,
          flags: ['raided', 'turned', 'hallGone'].filter(f => flags[f]).join(),
          hint: /door|hall|stand|Tallwood/i.test(words) || /the door|Tallwood/i.test(page),
          friends: g.mechs.filter(m => m.town).length > 0,
          hall: g.town().hp / hp,
          money: c.C.d.result.lines.some(([, n]) => n === c.storyMission('client').pay),
        };
      };
    return { lamps: go('lamps'), door: go('door') };
  });
  check(
    'the lamps of Tallwood can be put out, or stood under, and nobody says so',
    r.lamps.won &&
      r.lamps.flags === 'raided' &&
      r.lamps.money &&
      !r.lamps.hint &&
      r.door.won &&
      r.door.flags === 'turned' &&
      !r.door.money &&
      r.door.friends &&
      r.door.hall > 0 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// ten pumps and a digger: what comes down beside a pump hurts it, and every chair sends somebody
const pumping = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  await fresh(page);
  const r = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      { S } = g,
      go = flags => {
        c.begin();
        Object.assign(c.C.d.flags, flags);
        c.C.d.teach = false;
        c.C.d.going = c.storyMission('sum');
        c.C.d.told = true;
        g.openBase();
        document.querySelector('[data-act=launch]').click();
        for (let i = 0; i < 60; i++) g.step(1 / 30);
      },
      up = () => g.keeps().filter(k => !k.dead).length,
      out = {};
    go({});
    out.whole = up();
    // away from them it does no harm, and beside one it does
    const [k] = g.keeps(),
      hp = k.hp;
    g.quake(k.x + 400, k.z, 'slam');
    out.far = k.hp === hp;
    g.quake(k.x + 6, k.z, 'slam');
    out.near = k.hp < hp;
    // they stand on flat, dry ground, and not in one another
    out.apart = g.keeps().every(a => g.keeps().every(b => a === b || Math.hypot(a.x - b.x, a.z - b.z) > 40));
    for (let i = 0; i < 30 * 260 && S.mode === 'play'; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.step(1 / 30);
    }
    out.against = g.plan().foes.filter(f => f.m && f.at === 'chair').length;
    out.friends = g.mechs.filter(m => m.town).length;
    g.closeBase();
    g.toHangar();
    const all = Object.fromEntries(
      'menindee tanks quench cutler spring harbour'.split(' ').map(q => [q + 'Kept', 1]),
    );
    go({ ...all, published: 1, tanksWhole: 1, elevenLost: 1 });
    out.fewer = up();
    const sat = g.claims.table().length;
    for (let i = 0; i < 30 * 260 && S.mode === 'play'; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.step(1 / 30);
    }
    out.beside = [sat, g.plan().comers.filter(f => f.friend).length].join();
    out.town = g.mechs.some(m => m.town);
    return out;
  });
  check(
    'the pumps can be hurt by what lands beside them, and an empty chair sends somebody against you',
    r.whole === 10 &&
      r.far &&
      r.near &&
      r.apart &&
      r.against >= 4 &&
      r.friends === 0 &&
      r.fewer === 8 &&
      r.beside.split(',')[0] === r.beside.split(',')[1] &&
      +r.beside[0] >= 4 &&
      r.town &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// the river at Menindee, with water in it and without
// the map in the corner: lines where the land has them, and hilltops with their true height
const heights = async () => {
  const { page, errors } = await open({ url: `${url}#forest` });
  const r = await page.evaluate(async () => {
    const { survey } = await import(`${location.origin}/src/topo.js`),
      // a round hill of 100 metres with a lake round it, and flat land
      hill = survey(
        (x, z) => Math.max(-20, 100 - Math.hypot(x, z) / 4),
        (x, z) => Math.hypot(x, z) > 400,
        [-600, -600, 1200],
      ),
      flat = survey(
        () => 9,
        () => false,
        [-600, -600, 1200],
      ),
      c = document.createElement('canvas').getContext('2d'),
      on = (p, x) => {
        c.lineWidth = 3;
        return c.isPointInStroke(p, x, 3);
      };
    document.getElementById('go').click();
    __g.step(1 / 30);
    __g.draw();
    return {
      step: hill.step,
      top: hill.tops.map(t => t[2]).join(),
      // 75 metres up is a thick line, 80 a thin one, and between them there is none
      at: [on(hill.thick, 100), on(hill.thin, 80), on(hill.thin, 90), on(hill.deep, 412)],
      flat: flat.tops.length,
    };
  });
  await page.screenshot({ path: new URL('map-heights.png', shots).pathname });
  check(
    'the map in the corner has lines of height, and the heights of the hilltops',
    r.step === 5 && r.top === '100' && r.at.join() === 'true,true,false,true' && !r.flat && !errors.length,
    errors[0] || JSON.stringify(r),
  );
};
const river = async () => {
  const out = [];
  let bad;
  for (const at of ['menindee', 'menindee.dry']) {
    const { page, errors } = await open({ url: `${url}#${at}` });
    out.push(
      await page.evaluate(() => {
        const g = __g,
          { mid, inBed } = g.river,
          x = 400,
          z = mid(x);
        // nobody can pick the dry river for a fight of its own, so the button would soon fly somewhere else
        const later = window.setTimeout;
        window.setTimeout = () => 0;
        document.getElementById('go').click();
        window.setTimeout = later;
        g.me.p.set(x, g.terrain(x, z) + 1, z);
        for (let i = 0; i < 60; i++) g.step(1 / 30);
        const seen = new Set();
        for (const t of g.trees) if (inBed(t.x ?? t[0], t.z ?? t[1])) seen.add('tree');
        for (const h of g.houses) if (inBed(h.x, h.z)) seen.add('house');
        return {
          dry: !!g.MAP.dry,
          wet: g.me.p.y < 0 || !!g.me.wet,
          floor: g.terrain(x, z) < 0,
          in: [...seen].join(),
        };
      }),
    );
    await page.evaluate(() => __g.draw());
    await page.screenshot({ path: new URL(`${at.replace('.', '-')}.png`, shots).pathname });
    bad ??= errors[0];
  }
  check(
    'the river at Menindee can be full or dry, and nothing is built or grows in it',
    !out[0].dry && out[1].dry && out[0].floor && !out[0].in && !out[1].in && !bad,
    bad || JSON.stringify(out),
  );
};

// enemy pilots with a name: they talk, break off, can be let go or not, and remember it
const rivals = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  const r = await page.evaluate(() => {
    const g = __g,
      { S } = g,
      c = g.company,
      out = {},
      heard = [],
      named = id => g.mechs.find(m => m.rival?.id === id),
      hail = () => {
        const e = document.getElementById('hail');
        if (!e.hidden && heard.at(-1) !== e.textContent.trim()) heard.push(e.textContent.trim());
      },
      // runs until `until`, with you unhurt and everybody without a name gone
      run = (secs, until = () => false) => {
        for (let i = 0; i < secs * 30 && S.mode === 'play' && !until(); i++) {
          if (!out.weak) Object.assign(g.me.hp, g.me.max);
          g.me.heat = 0;
          if (i % 15 === 0)
            for (const m of g.mechs)
              if (m !== g.me && !m.ally && !m.rival && m.alive) g.hurt(m, 'CT', 1e6, g.me);
          g.step(1 / 30);
          hail();
        }
        return S.mode;
      },
      go = (id, flags = {}) => {
        const J = { ...c.storyMission(id), place: 'sydney' };
        // all of them here, to save the journey
        if (J.kind === 'town') J.kind = 'waves';
        Object.assign(c.C.d.flags, flags);
        c.C.d.result = null;
        c.C.d.going = J;
        c.C.d.told = true;
        c.C.d.scenes = Object.fromEntries(g.STORY.scenes.map(q => [q.id, 1]));
        // a mate's mech wrecked last time would keep everybody at home
        for (const m of c.C.d.mechs) for (const q in m.hp) m.hp[q] = 1;
        g.openBase();
        document.querySelector('[data-act=launch]').click();
        heard.length = 0;
      },
      beat = (m, k) => ['CT', 'LT', 'RT', 'LL', 'RL'].forEach(s => g.hurt(m, s, m.hp[s] * k, g.me)),
      home = () => document.getElementById('tobase').click(),
      know = id => ({ ...c.C.d.rivals[id] });
    c.enter();
    c.begin();
    // a gentleman holds fire once, breaks off, and is let go
    go('timber');
    run(200, () => named('halloran'));
    const h = named('halloran');
    out.instead = g.mechs.filter(m => !m.ally && m !== g.me && m.alive).length;
    // the title goes first, then the greeting
    run(5);
    out.weak = true;
    g.me.hp.CT = g.me.max.CT * 0.2;
    run(2);
    out.holds = h.ai.calm > 0;
    out.weak = false;
    g.draw();
    beat(h, 0.75);
    run(1);
    out.flees = h.ai.flee;
    run(90);
    out.spared = [S.won, know('halloran').last, !!c.C.d.flags.halloranSpared];
    out.said = heard.slice();
    home();
    // this one is shot in the back, and the next time comes with something else
    go('water', { halloranSpared: 0 });
    run(200, () => named('halloran'));
    out.held = named('halloran').rival.hold;
    out.fit = named('halloran').fit.n;
    const by = named('halloran').p;
    g.me.p.set(by.x + 60, g.terrain(by.x + 60, by.z), by.z);
    beat(named('halloran'), 0.75);
    run(4);
    beat(named('halloran'), 0.3);
    run(90);
    out.chased = know('halloran');
    home();
    // twins: one down, and the other goes home, to come back with a score to settle
    go('bed');
    run(200, () => named('mai'));
    g.hurt(named('mai'), 'CT', 1e6, g.me);
    run(1);
    out.alone = named('minh').ai.flee;
    run(90);
    out.bounty = c.C.d.log.some(l => l[1].includes('Bounty'));
    home();
    // what learns from you comes back, and brings what beats you
    c.C.d.flags.sparrowMet = 1;
    go('joss');
    out.nine = g.plan().foes.find(f => f.id === 'nine').k === g.me.kind;
    home();
    // the twins again, on an odd job: no Mai, and an angry Minh
    const angry = {
      ...c.storyMission('water'),
      rivals: [
        { id: 'mai', at: 1 },
        { id: 'minh', at: 1 },
      ],
      place: 'sydney',
    };
    c.C.d.result = null;
    c.C.d.going = angry;
    c.C.d.told = true;
    g.openBase();
    document.querySelector('[data-act=launch]').click();
    out.foes = g
      .plan()
      .foes.map(f => f.id)
      .join();
    out.grudge = g.plan().foes.find(f => f.id === 'minh').breaks;
    return out;
  });
  check(
    'enemy pilots with a name talk, spare you, can be spared, and remember what you did',
    r.instead <= 5 &&
      r.holds &&
      r.flees &&
      r.spared.join() === 'true,spared,true' &&
      r.said.length >= 3 &&
      r.held === false &&
      r.fit !== 'duelling lasers' &&
      r.chased.last === 'chased' &&
      r.chased.met === 2 &&
      r.alone &&
      r.bounty &&
      r.nine &&
      r.foes === 'minh' &&
      r.grudge === 0 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// bridges carry so much and no more, fuel goes up, and a big crater stops shots
const hazards = async () => {
  const { page, errors } = await open({ url: `${url}#forest` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      st = s => {
        for (let i = 0; i < s * 30; i++) g.step(1 / 30);
      },
      b = g.spans[0],
      begin = kind => {
        g.toHangar();
        g.HG.kind = kind;
        g.setMech();
        document.getElementById('go').click();
        g.S.next = 1e9;
      },
      cross = kind => {
        begin(kind);
        const m = g.me,
          s = b.secs[0].s0 - 8;
        m.p.set(b.at[0] + b.dir[0] * s, 0, b.at[1] + b.dir[1] * s);
        m.p.y = g.terrain(m.p.x, m.p.z);
        m.yaw = m.ty = g.aim.y = Math.atan2(-b.dir[0], -b.dir[1]);
        g.keys.KeyW = 1;
        let low = 99;
        const end = b.secs.at(-1).s1;
        for (let i = 0; i < 2400; i++) {
          g.step(1 / 30);
          const at = (m.p.x - b.at[0]) * b.dir[0] + (m.p.z - b.at[1]) * b.dir[1];
          if (at > end + 5 || b.secs.some(k => k.dead)) break;
          if (at > b.secs[1].s0 && at < b.secs.at(-2).s1) low = Math.min(low, m.p.y);
        }
        g.keys.KeyW = 0;
        st(2);
        return [b.secs.filter(k => k.dead).length, Math.round(low), m.hp.LL < m.max.LL, m.alive];
      };
    // every solid thing is really in the way
    out.ghosts = g.solids.filter(
      s => !g.cast({ x: s.x, y: s.y1 + 20, z: s.z }, { x: 0, y: -1, z: 0 }, 60).hit?.s,
    ).length;
    out.light = cross('quoll');
    out.heavy = cross('saltie');
    begin('frilled');
    out.mended = b.secs.every(k => !k.dead);
    // a tank: the one beside it goes too, and so does whoever is close
    const t = g.tanks[0],
      foe = g.send('magpie', t.x + 14, t.z);
    foe.p.set(t.x + 14, g.terrain(t.x + 14, t.z), t.z);
    const hp = m => Object.values(m.hp).reduce((a, q) => a + q, 0),
      was = hp(foe);
    g.me.p.set(t.x + 200, g.terrain(t.x + 200, t.z), t.z);
    g.hitSolid(t.s, 100, null, g.me);
    st(2);
    out.fuel = [g.tanks.filter(q => q.s.dead).length, Math.round(was - hp(foe))];
    g.draw();
    // behind its crater, a shot at the legs hits the rim, and one at the chest goes over. From one side at least: on
    // others the slope of the land may be in the way
    const c = g.craters.reduce((a, q) => (q.r > a.r ? q : a)),
      shoot = (h, a) => {
        const x = Math.cos(a),
          z = Math.sin(a);
        return Math.round(
          g.cast({ x: c.x + x * 60, y: c.y + h, z: c.z + z * 60 }, { x: -x, y: 0, z: -z }, 60).t,
        );
      },
      sides = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [shoot(1.5, k * 0.785), shoot(9, k * 0.785)]);
    out.rim = [c.r.toFixed(1), ...(sides.find(([lo, hi]) => lo > 45 && lo < 58 && hi >= 60) || [0, 0])];
    begin('frilled');
    out.again = g.tanks.every(q => !q.s.dead);
    return out;
  });
  await page.screenshot({ path: new URL('hazards.png', shots).pathname });
  check('nothing solid can be walked or shot through', r.ghosts === 0, `${r.ghosts} ghosts`);
  check(
    'a bridge carries a light mech, breaks under a heavy one, and is mended for the next game',
    r.light[0] === 0 && r.light[1] >= 3 && r.heavy[0] > 0 && r.heavy[2] && r.heavy[3] && r.mended,
    JSON.stringify([r.light, r.heavy, r.mended]),
  );
  check(
    'fuel tanks set each other off, hurt whoever is near, and leave a crater to hide behind',
    r.fuel[0] >= 2 && r.fuel[1] > 30 && r.rim[1] > 45 && r.again && !errors.length,
    errors[0] || JSON.stringify([r.fuel, r.rim, r.again]),
  );
};

// the Harbour Bridge: each section of the road takes its hangers along, the arch holds for four of them and not for five,
// and then only its feet stay up. Shooting the steel itself works too, and a new game has it whole again
const collapse = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      { bridge: B } = g,
      st = s => {
        for (let i = 0; i < s * 30; i++) {
          g.S.next = 1e9;
          g.step(1 / 30);
        }
      },
      gone = l => l.map((k, i) => (k.dead ? i + 1 : 0)).filter(Boolean),
      torn = () => Object.values(B.torn).map(l => l.reduce((a, I) => a + I.count, 0)),
      hit = (k, d = 1e4) => g.hitSolid(k.solids[0], d, null, g.me);
    document.getElementById('go').click();
    st(0.1);
    // the road is where it looks to be, all the way, and nothing but the arch is in the way of a shot across it
    out.level = B.road.every(k => {
      const [x, z] = [k.home[0].x, k.home[0].z];
      return Math.abs(g.ground(x, z, 60) - 57) < 0.1;
    });
    const at = B.arch[4].solids.at(-1),
      over = (y, x = at.x - at.c * 60, z = at.z + at.s * 60) =>
        g.cast({ x, y, z }, { x: at.c, y: 0, z: -at.s }, 120).hit?.s?.sec === B.arch[4];
    out.steel = [over((at.y0 + at.y1) / 2), over(75)];
    hit(B.road[4]);
    st(6);
    out.one = [gone(B.road), gone(B.hangers), gone(B.arch), torn()];
    for (const i of [2, 3, 6]) hit(B.road[i]);
    st(6);
    out.four = [gone(B.road).length, gone(B.arch).length];
    hit(B.road[5]);
    st(12);
    out.five = [gone(B.arch), gone(B.road), B.arch[4].o.position.y < 15, B.arch[4].solids.every(s => s.dead)];
    const c = B.arch[2].home[0];
    g.cam.position.set(c.x + 330, 45, c.z + 90);
    g.cam.lookAt(c.x + 40, 45, c.z - 90);
    g.cam.updateMatrixWorld();
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('collapse.png', shots).pathname });
  Object.assign(
    r,
    await page.evaluate(() => {
      const g = __g,
        { bridge: B } = g,
        out = {},
        all = () => [...B.arch, ...B.road, ...B.hangers],
        begin = () => {
          g.toHangar();
          document.getElementById('go').click();
          g.step(1 / 30);
        };
      begin();
      out.whole =
        all().every(k => !k.dead && k.o.position.distanceTo(k.home[0]) < 0.01) &&
        Object.values(B.torn).every(l => l.every(I => !I.count));
      // the steel at one foot: everything from there to the other foot goes
      g.hitSolid(B.arch[7].solids[0], g.SPAN.arch.hp - 1, null, g.me);
      out.holds = !B.arch[7].dead;
      g.hitSolid(B.arch[7].solids[0], 2, null, g.me);
      for (let i = 0; i < 360; i++) {
        g.S.next = 1e9;
        g.step(1 / 30);
      }
      out.foot = B.arch.map(k => +k.dead).join('');
      begin();
      out.again = all().every(k => !k.dead);
      return out;
    }),
  );
  check(
    'the road over the harbour is level, and the arch stops shots',
    r.level && r.steel.join() === 'true,false',
    JSON.stringify(r),
  );
  check(
    'a section of the road takes its hangers along, and leaves torn ends',
    JSON.stringify(r.one) === '[[5],[5],[],[2,0,0,4]]',
    JSON.stringify(r.one),
  );
  check(
    'the arch holds when four sections are gone, and its middle falls with the fifth',
    r.four.join() === '4,0' && r.five[0].join() === '4,5,6,7' && r.five[2] && r.five[3],
    JSON.stringify([r.four, r.five]),
  );
  check('enough shots at the steel bring it down as well', r.holds && r.foot === '0001111100', r.foot);
  check('the bridge is whole again for the next game', r.whole && r.again && !errors.length, errors[0]);
};

// birds, traffic and passers-by clear out at the first shot, and come back with a new game
const life = place => async () => {
  const { page, errors } = await open({ url: `${url}#${place}` });
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      run = s => {
        for (let i = 0; i < s * 30; i++) g.step(1 / 30);
      },
      start = () => {
        g.reset();
        g.S.next = 999;
      },
      gone = () => ({
        birds: g.flocks.filter(f => f.cried).length,
        cars: g.cars.filter(c => c.k > 0).length,
        walkers: g.walkers.filter(w => w.k > 0).length,
        // how far off the nearest boat is
        boats: Math.round(
          Math.min(9999, ...[...g.boats, ...g.ferries].map(b => b.g.position.distanceTo(g.me.p))),
        ),
      });
    start();
    run(5);
    const before = gone();
    g.fireW(g.me, 'cannon', g.me.p.clone().setY(g.me.p.y + 90), null, 1, 0, 'RA');
    run(1.5);
    g.draw();
    run(60);
    const after = gone();
    start();
    run(1);
    return { before, after, again: gone(), flocks: g.flocks.length };
  });
  await page.screenshot({ path: new URL(`flee-${place}.png`, shots).pathname });
  const { before, after, again, flocks } = r;
  check(
    `${place}: birds, traffic and passers-by flee the first shot`,
    !before.birds &&
      before.cars &&
      before.walkers &&
      after.birds === flocks &&
      after.cars < before.cars * 0.2 &&
      after.walkers < before.walkers * 0.2 &&
      after.boats >= Math.min(before.boats, 300) &&
      !again.birds &&
      again.cars === before.cars &&
      again.walkers === before.walkers &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// cars keep to roads: where they run, what they are clear of, and the track the enemy's trucks have worn
const traffic =
  (...places) =>
  async () => {
    for (const place of places) {
      const { page, errors } = await open({ url: `${url}#${place}` });
      await page.waitForFunction('__g.phy', null, { timeout: 60000 });
      await page.click('#go');
      const r = await page.evaluate(() => {
        const g = __g,
          out = {
            roads: g.roads.length,
            km: 0,
            cars: g.cars.length,
            off: 0,
            wet: 0,
            hit: 0,
            steep: 0,
            trees: 0,
          },
          wide = g.ROAD.wide[g.MAP.id];
        for (const p of g.roads) out.km += ((p.length - 1) * g.ROAD.step) / 1000;
        out.km = Math.round(out.km * 10) / 10;
        g.reset();
        g.S.next = 999;
        const inside = c =>
          g.solids.some(s => {
            if (s.deck || s.dead) return false;
            const dx = c.x - s.x,
              dz = c.z - s.z;
            return Math.abs(dx * s.c - dz * s.s) < s.w + 1 && Math.abs(dx * s.s + dz * s.c) < s.d + 1;
          });
        for (let i = 0; i < 90 * 30; i++) {
          g.lifeStep(1 / 30, i / 30);
          if (i % 15) continue;
          for (const c of g.cars) {
            if (c.over) continue;
            if (g.toRoad(c.x, c.z) > wide) out.off++;
            if (g.sd(c.x, c.z) < 0 && g.deckAt(c.x, c.z) == null) out.wet++;
            if (i % 60 === 0 && inside(c)) out.hit++;
          }
        }
        for (const p of g.roads)
          for (let i = 1; i < p.length; i++)
            if (g.sd(...p[i]) > 4 && g.sd(...p[i - 1]) > 4)
              out.steep = Math.max(
                out.steep,
                Math.abs(g.terrain(...p[i]) - g.terrain(...p[i - 1])) / g.ROAD.step,
              );
        out.steep = Math.round(out.steep * 100) / 100;
        out.trees = g.trees.filter(t => g.toRoad(t.x, t.z) < wide).length;
        return out;
      });
      // from above, and from behind a car
      const view = (n, from) =>
        page
          .evaluate(from => {
            const g = __g,
              c = g.cars.find(c => !c.over && g.sd(c.x, c.z) > 60) ?? g.cars[0];
            document.getElementById('hud').hidden = true;
            if (from === 'top') {
              g.cam.position.set(g.MAP.huts?.[0] ?? -300, 1150, (g.MAP.huts?.[1] ?? 700) + 350);
              g.cam.lookAt(g.MAP.huts?.[0] ?? -300, 0, g.MAP.huts?.[1] ?? 700);
            } else {
              const a = c.p[Math.floor(c.u)],
                b = c.p[Math.min(c.p.length - 1, Math.floor(c.u) + 1)],
                l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
                [x, z] = [c.x - ((b[0] - a[0]) / l) * 26 * c.way, c.z - ((b[1] - a[1]) / l) * 26 * c.way];
              g.cam.position.set(x, g.terrain(c.x, c.z) + 11, z);
              g.cam.lookAt(c.x, g.terrain(c.x, c.z), c.z);
            }
            g.U.uFar.value = from === 'top' ? 9000 : 2500;
            g.cam.updateMatrixWorld();
            g.draw();
          }, from)
          .then(() => page.screenshot({ path: new URL(n, shots).pathname }));
      await view(`roads-${place}.png`, 'top');
      await view(`road-${place}.png`, 'car');
      // the trucks have a track of their own, for as long as they are here
      const t = await page.evaluate(() => {
        const g = __g,
          S = g.S;
        g.toHangar();
        g.WANT.mission = 'trucks';
        document.getElementById('go').click();
        for (let i = 0; i < 30 * 8; i++) g.step(1 / 30);
        const l = g.mechs.filter(m => m.still),
          on = l.map(m => g.toRoad(m.p.x, m.p.z)),
          at = l.map(m => [m.p.x, m.p.z]);
        g.toHangar();
        g.WANT.mission = 'waves';
        document.getElementById('go').click();
        return {
          n: l.length,
          on: Math.max(...on),
          after: Math.max(...at.map(p => g.toRoad(...p))),
          mode: S.mode,
        };
      });
      check(
        `${place}: cars and trucks keep to roads`,
        r.roads >= 3 &&
          r.km > 2 &&
          r.cars >= 3 &&
          !r.off &&
          !r.wet &&
          !r.hit &&
          r.steep < 0.6 &&
          !r.trees &&
          // no trucks come to Sydney
          (place === 'sydney' || (t.n === 5 && t.on < 3 && t.after > 3)) &&
          !errors.length,
        errors[0] || JSON.stringify([r, t]),
      );
    }
  };

// Tall timber rolls gently, and you don't begin at the bottom of anything
const lie = async () => {
  const { page, errors } = await open({ url: `${url}#forest` });
  const r = await page.evaluate(() => {
    const g = __g,
      [sx, sz] = g.MAP.start,
      l = [];
    let steep = 0;
    for (let x = -1300; x <= 1200; x += 25)
      for (let z = -1150; z <= 1350; z += 25) {
        if (g.sd(x, z) < 20) continue;
        const h = g.terrain(x, z);
        l.push([h, Math.hypot(x - sx, z - sz)]);
        steep = Math.max(steep, Math.hypot(g.terrain(x + 12, z) - h, g.terrain(x, z + 12) - h) / 12);
      }
    const all = l.map(q => q[0]).sort((a, b) => a - b),
      near = l.filter(q => q[1] < 450).map(q => q[0]),
      here = g.terrain(sx, sz);
    return {
      lift: Math.round(all[(all.length * 0.98) | 0] - all[(all.length * 0.02) | 0]),
      here: Math.round(here),
      above: Math.round((near.filter(h => h > here + 8).length / near.length) * 100),
      steep: Math.round(steep * 100) / 100,
    };
  });
  check(
    'Tall timber is rolling country, and you start level with it',
    r.lift < 32 && r.above < 12 && r.steep < 0.5 && !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// the Rust yards: into a hall, under its roof, hunted in there, and a giant that has to find a way round
const works = async () => {
  const { page, errors } = await open({ url: `${url}#yards` });
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      { me, keys } = g,
      out = {},
      [hx, hz, long] = g.YARDS.halls[0],
      put = (m, x, z, yaw) => {
        m.p.set(x, g.ground(x, z, 9), z);
        Object.assign(m, { yaw, ty: yaw, v: 0, vy: 0, air: false });
      };
    g.S.next = 1e9;
    out.halls = g.YARDS.halls.length;
    // in from the avenue, all the way through and out at the back
    put(me, hx + long / 2 + 40, hz, Math.PI / 2);
    g.aim.y = Math.PI / 2;
    keys.KeyW = 1;
    let t = 0;
    for (; t < 30 * 60 && me.p.x > hx - long / 2 - 25; t++) g.step(1 / 30);
    keys.KeyW = 0;
    out.through = [Math.round(t / 30), Math.round(Math.abs(me.p.z - hz))];
    // a jump in the middle ends at the roof, and nobody is thrown outside
    put(me, hx + 20, hz, Math.PI / 2);
    let top = 0;
    for (let i = 0; i < 150; i++) {
      keys.Space = i < 100 ? 1 : 0;
      me.fuel = 1;
      g.step(1 / 30);
      top = Math.max(top, me.p.y);
    }
    keys.Space = 0;
    out.jump = [Math.round(top), Math.round(Math.hypot(me.p.x - hx - 20, me.p.z - hz))];
    out.under = g.ground(hx + 20, hz, 9) < 9;
    // from above, a roof is something to stand on. The first bay that still has one
    out.on = g.solids.filter(s => s.roof && !s.dead).some(s => g.ground(s.x, s.z, s.y1 + 1) === s.y1);
    // out of sight in a hall: do they come in?
    const hunt = (kind, secs) => {
      for (const m of g.mechs) if (m !== me) m.alive = false;
      put(me, hx, hz, 0);
      const m = g.send(kind, hx - 40, hz - 420);
      let near = 1e9,
        seen = 0;
      // until they have come and looked for five seconds: how long the slow ones take is luck
      for (let i = 0; i < secs * 30 && !(near < 259 && seen >= 150); i++) {
        Object.assign(me.hp, me.max);
        me.heat = 0;
        me.v = 0;
        g.step(1 / 30);
        near = Math.min(near, m.p.distanceTo(me.p));
        if (m.ai.see) seen++;
      }
      return [Math.round(near), Math.round(seen / 30)];
    };
    out.hunt = ['magpie', 'goanna', 'cassowary'].map(k => hunt(k, 240));
    // every mount of a half-built mech, and everything else that stands here, is on dry ground
    out.wet = g.solids.filter(s => !s.deck && g.sd(s.x, s.z) < 2).length;
    // nothing solid stands on the way in
    out.clear = g.solids.filter(s => !s.roof && Math.abs(s.x) < 40 && s.z > -300 && s.z < 700).length;
    out.trees = g.trees.filter(t =>
      g.YARDS.halls.some(([x, z, l, w, , turn]) => {
        const [a, b] = turn ? [w, l] : [l, w];
        return Math.abs(t.x - x) < a / 2 && Math.abs(t.z - z) < b / 2;
      }),
    ).length;
    return out;
  });
  await page.evaluate(() => {
    const g = __g,
      [x, z] = g.YARDS.halls[6];
    g.toHangar();
    document.getElementById('go').click();
    g.S.next = 1e9;
    g.me.p.set(x, g.terrain(x, z), z + 150);
    g.me.yaw = g.me.ty = g.aim.y = 0;
    for (let i = 0; i < 20; i++) g.step(1 / 30);
    for (const i of ['hud', 'keys']) if (document.getElementById(i)) document.getElementById(i).hidden = true;
    g.draw();
  });
  await page.screenshot({ path: new URL('works-hall.png', shots).pathname });
  check(
    'you can walk into the halls and fight there',
    r.halls >= 20 &&
      r.through[0] < 30 &&
      r.through[1] < 12 &&
      r.jump[0] > 14 &&
      r.jump[0] < 50 &&
      r.jump[1] < 3 &&
      r.under &&
      r.on &&
      r.hunt.every(([near, seen]) => near < 260 && seen > 4) &&
      !r.wet &&
      !r.clear &&
      !r.trees &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  // beside a hall with you in the open in front of it, they don't push into the wall with their back to you
  const pinned = await page.evaluate(() => {
    const g = __g,
      { me } = g,
      halls = [g.YARDS.halls[0], g.YARDS.halls[2]],
      put = (m, x, z, yaw) => {
        m.p.set(x, g.ground(x, z, 9), z);
        Object.assign(m, { yaw, ty: yaw, v: 0, vy: 0, air: false });
      },
      out = {};
    g.S.next = 1e9;
    g.S.time = 100;
    for (const kind of ['koala', 'cassowary']) {
      let sum = 0,
        gap = 1e9;
      for (let n = 0; n < 8; n++) {
        for (const m of g.mechs) if (m !== me) m.alive = false;
        const [hx, hz, , wide] = halls[n % 2],
          wall = hz + wide / 2,
          m = g.send(kind, hx + 50, wall + 7);
        put(m, hx + 38 + n * 3, wall + 7, n < 4 ? 0 : Math.PI / 2);
        for (let i = 0; i < 30 * 30; i++) {
          Object.assign(me.hp, me.max);
          Object.assign(m.hp, m.max);
          me.heat = 0;
          put(me, hx + 50, wall + 66, 0);
          g.step(1 / 30);
          const off = m.p.z - wall,
            to = Math.atan2(m.p.x - me.p.x, m.p.z - me.p.z) - m.yaw;
          if (Math.abs(m.p.x - hx) > 75 || off < 0 || m.p.y > 12) continue;
          gap = Math.min(gap, off);
          // a heavy one needs a few seconds to turn round at first
          if (i > 150 && off < 8 && Math.cos(to) < 0) sum += 1 / 30;
        }
      }
      out[kind] = [+(sum / 8).toFixed(1), +gap.toFixed(1)];
    }
    return out;
  });
  check(
    'an enemy beside a wall turns to you, and its arms stay out of the wall',
    pinned.koala[0] < 1.5 && pinned.cassowary[0] < 1.5 && pinned.koala[1] > 6.2 && !errors.length,
    errors[0] || JSON.stringify(pinned),
  );
  const d = await page.evaluate(() => {
    const g = __g,
      go = kind => {
        g.toHangar();
        g.WANT.mission = kind;
        document.getElementById('go').click();
        const [x, z] = g.YARDS.halls[0];
        g.step(1 / 30);
        // the hall is between you
        const m = g.S.boss?.m ?? g.mechs.find(m => m.boss);
        g.me.p.set(x, 7, z + 90);
        m.p.x = x;
        m.p.z = z - 260;
        let near = 1e9;
        // in sight, it keeps its distance and shoots
        for (let i = 0; i < 30 * 300 && !(near < 160 && m.ai?.see); i++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.p.set(x, 7, z + 90);
          g.me.v = 0;
          g.me.heat = 0;
          g.step(1 / 30);
          near = Math.min(near, Math.hypot(m.p.x - g.me.p.x, m.p.z - g.me.p.z));
        }
        return Math.round(near);
      };
    return [go('crab'), go('fox')];
  });
  check(
    'the giants find their way round a hall',
    d[0] < 200 && d[1] < 160 && !errors.length,
    errors[0] || d.join(),
  );
};

// the Nullarbor: the armoured train, the goods train, the cliffs and the holes that breathe
const rails = async () => {
  const { page, errors } = await open({ url: `${url}#plain` });
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      { me, S } = g,
      out = {},
      go = kind => {
        g.toHangar();
        g.WANT.mission = kind;
        document.getElementById('go').click();
        S.next = 1e9;
        g.step(1 / 30);
      },
      put = (m, x, z) => {
        m.p.set(x, g.ground(x, z, 200), z);
        Object.assign(m, { v: 0, vy: 0, air: false });
      },
      secs = (n, f) => {
        for (let i = 0; i < n * 30 && !f?.(); i++) {
          Object.assign(me.hp, me.max);
          g.step(1 / 30);
        }
      },
      find = k => g.mechs.filter(m => m.kind === k && m.alive),
      title = () => document.getElementById('et').textContent;
    go('waves');
    // the goods train doesn't stop for anybody
    const wagon = () => g.solids.find(s => Math.abs(s.z - 60) < 5 && s.w === 9 && Math.abs(s.x) < 700);
    secs(120, wagon);
    const w = wagon(),
      from = w.x;
    secs(2);
    out.goods = Math.round(w.x - from);
    put(me, w.x + 60, w.z);
    const legs = me.max.LL;
    let least = legs;
    for (let i = 0; i < 30 * 40 && least === legs; i++) {
      Object.assign(me.hp, me.max);
      if (Math.abs(me.p.x - w.x) > 200) break;
      g.step(1 / 30);
      least = Math.min(least, me.hp.LL);
    }
    out.hit = Math.round(legs - least);
    // cooler over a hole that breathes
    const cools = (x, z) => {
      put(me, x, z);
      me.heat = 60;
      for (let i = 0; i < 45; i++) g.step(1 / 30);
      return 60 - me.heat;
    };
    out.cool = cools(-60, 130) / cools(-60, 330);
    // enemies stop at the edge. You don't
    const m = g.send('dingo', 0, 600);
    let far = 0;
    for (let i = 0; i < 30 * 40; i++) {
      Object.assign(me.hp, me.max);
      put(me, 0, 760);
      Object.assign(m.ai, { gx: 0, gz: 1400, mem: 0, path: [[0, 1400]] });
      g.step(1 / 30);
      far = Math.max(far, m.p.z);
    }
    out.edge = [Math.round(g.sd(0, far)), m.alive];
    m.alive = false;
    out.wave = 0;
    for (let i = 0; i < 12; i++) {
      const q = g.send('magpie', 100 * i - 600, 1100);
      if (g.sd(q.p.x, q.p.z) < 30) out.wave++;
      q.alive = false;
    }
    put(me, 0, 800);
    me.yaw = me.ty = g.aim.y = Math.PI;
    g.keys.KeyW = 1;
    let note = '';
    for (let i = 0; i < 30 * 40 && S.mode === 'play'; i++) {
      g.step(1 / 30);
      if (!note && /edge/.test(document.getElementById('note').textContent)) note = 'warned';
    }
    g.keys.KeyW = 0;
    out.fall = [note, S.mode, me.alive];
    // the train: four passes, and it is gone
    go('train');
    out.still = find('van').length + find('engine').length;
    put(me, 0, 700);
    secs(1000, () => S.mode !== 'play');
    out.lost = title();
    // a wagon broken in the middle leaves the rest behind, and the engine is easier to hurt on its own
    go('train');
    const [e] = find('engine'),
      hp = () => e.hp.CT,
      shoot = () => {
        const was = hp();
        g.hurt(e, 'CT', 100, me);
        return Math.round(was - hp());
      };
    secs(3);
    out.armour = [shoot()];
    g.hurt(find('van')[2], 'CT', 1e5, me);
    secs(12);
    out.gap = Math.round(find('van')[2].p.distanceTo(find('van')[1].p));
    const v = () => {
        const x = e.p.x;
        secs(1);
        return Math.abs(e.p.x - x);
      },
      slow = v();
    g.hurt(find('van')[0], 'CT', 1e5, me);
    secs(8);
    out.faster = v() / slow;
    out.armour.push(shoot());
    // it lets mechs out when it gets to you
    put(me, 0, 200);
    secs(120, () => g.mechs.some(q => q !== me && q.alive && !q.still && !q.K.fixed));
    out.off = g.mechs.filter(q => q !== me && q.alive && !q.still && !q.K.fixed).length;
    g.hurt(e, 'CT', 1e6, me);
    secs(10, () => S.mode !== 'play');
    out.won = title();
    out.tale = document.getElementById('res').textContent;
    // and with its troop wagons on, it does
    go('train');
    put(me, 0, 200);
    secs(130, () => g.mechs.some(q => q !== me && q.alive && !q.still && !q.K.fixed));
    out.on = g.mechs.filter(q => q !== me && q.alive && !q.still && !q.K.fixed).length;
    return out;
  });
  await page.evaluate(() => {
    const g = __g;
    g.me.p.set(0, g.terrain(0, 130), 130);
    for (let i = 0; i < 900 && Math.abs(g.mechs.find(m => m.kind === 'engine').p.x) > 40; i++) {
      Object.assign(g.me.hp, g.me.max);
      g.step(1 / 30);
    }
    g.me.yaw = g.me.ty = g.aim.y = 0;
    g.step(1 / 30);
    g.draw();
  });
  await page.screenshot({ path: new URL('train.png', shots).pathname });
  check(
    'trains run on the Nullarbor, and the armoured one can be broken up and stopped',
    r.goods > 15 &&
      r.hit > 20 &&
      r.still === 6 &&
      r.lost === 'The train got away' &&
      r.armour[0] === 15 &&
      r.armour[1] === 100 &&
      r.gap > 60 &&
      r.faster > 1.1 &&
      !r.off &&
      r.on >= 2 &&
      r.won === 'The train is stopped' &&
      /Stopped on pass 1 of 4/.test(r.tale) &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  check(
    'only you can walk off the cliffs, and it is the end of you. Holes that breathe cool you',
    r.edge[0] >= 8 &&
      r.edge[0] < 60 &&
      r.edge[1] &&
      !r.wave &&
      r.fall[0] === 'warned' &&
      r.fall[1] === 'end' &&
      !r.fall[2] &&
      r.cool > 1.8,
    JSON.stringify(r),
  );
};

// the Pilbara: trucks that stop for nobody, the hut that steers them, blasting, the pool and the oven. And what the
// digger does to whoever is near it, and far from it
const mine = async () => {
  const { page, errors } = await open({ url: `${url}#pit` });
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      { me, S } = g,
      { blast, trucks } = g.pit,
      out = {},
      go = kind => {
        g.toHangar();
        g.WANT.mission = kind;
        document.getElementById('go').click();
        S.next = 1e9;
        g.step(1 / 30);
      },
      put = (x, z) => {
        me.p.set(x, g.ground(x, z, 200), z);
        Object.assign(me, { v: 0, vy: 0, air: false });
      },
      secs = (n, f) => {
        for (let i = 0; i < n * 30 && !f?.(); i++) {
          Object.assign(me.hp, me.max);
          g.step(1 / 30);
        }
      };
    go('waves');
    // they go round, keep apart, tip at the crusher, and climb out of the pit
    const low = trucks.map(t => t.g.position.y),
      high = [...low];
    let near = 1e9;
    out.tipped = 0;
    secs(150, () => {
      trucks.forEach((t, i) => {
        low[i] = Math.min(low[i], t.g.position.y);
        high[i] = Math.max(high[i], t.g.position.y);
        if (t.tip > 0) out.tipped = 1;
        for (const o of trucks) if (o !== t) near = Math.min(near, o.g.position.distanceTo(t.g.position));
      });
    });
    out.near = Math.round(near);
    out.climb = Math.round(Math.max(...high.map((h, i) => h - low[i])));
    // one hits you, and pushes you out of its way
    const t = trucks.find(t => t.v > 9) ?? trucks[0];
    secs(20, () => t.v > 9);
    const { x, z } = t.g.position;
    put(x - Math.sin(t.way) * 30, z - Math.cos(t.way) * 30);
    let legs = me.max.LL;
    for (let i = 0; i < 200; i++) {
      Object.assign(me.hp, me.max);
      g.step(1 / 30);
      legs = Math.min(legs, me.hp.LL);
    }
    out.hit = Math.round(me.max.LL - legs);
    // no hut, nobody steers
    const hut = g.solids.find(s => s.hit);
    put(150, 330);
    S.hut = 1e3;
    S.wild = 0;
    secs(12);
    out.stopped = Math.max(...trucks.map(t => t.v));
    S.wild = 1;
    secs(12);
    out.wild = Math.min(...trucks.map(t => t.v));
    go('waves');
    out.mended = S.hut;
    hut.hit(1e3, me);
    out.shot = S.hut > 90;
    // a blast hurts whoever is on it, and leaves rocks
    go('waves');
    blast.t = 1;
    secs(3, () => blast.at);
    const at = blast.at.slice(),
      rocks = () => g.solids.filter(s => Math.hypot(s.x - at[0], s.z - at[1]) < 70).length,
      was = rocks();
    put(at[0], at[1]);
    let core = me.max.CT;
    for (let i = 0; i < 30 * 15 && blast.at; i++) {
      Object.assign(me.hp, me.max);
      g.step(1 / 30);
      core = Math.min(core, me.hp.CT);
    }
    out.blast = [Math.round(me.max.CT - core), rocks() - was];
    // hot at the bottom, cold in the pool
    const cools = (x, z) => {
      put(x, z);
      me.heat = 60;
      for (let i = 0; i < 45; i++) g.step(1 / 30);
      return 60 - me.heat;
    };
    const top = cools(150, 330);
    out.oven = +(cools(520, -420) / top).toFixed(2);
    out.pool = +(cools(-420, 800) / top).toFixed(2);
    out.deep = Math.round(g.terrain(520, -420));
    return out;
  });
  check(
    'the mine goes about its work, whoever is in the way',
    r.near > 15 &&
      r.climb > 60 &&
      r.tipped &&
      r.hit > 20 &&
      r.stopped < 0.5 &&
      r.wild > 15 &&
      r.mended === 0 &&
      r.shot &&
      r.blast[0] > 10 &&
      r.blast[1] > 0 &&
      r.oven < 0.75 &&
      r.pool > 1.3 &&
      r.deep < 15 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// Gondwana: trunks that nothing fells, leaves over every mech, a biolab with two floors that everybody can get into,
// tanks, and showers
const grove = async () => {
  const { page, errors } = await open({ url: `${url}#gondwana` });
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      { me, S } = g,
      out = {},
      [hx, hz] = g.GROVE.hall,
      put = (x, z, y = 8) => {
        me.p.set(x, g.ground(x, z, y), z);
        Object.assign(me, { v: 0, vy: 0, air: false });
      },
      secs = (n, f) => {
        for (let i = 0; i < n * 30 && !f?.(); i++) {
          Object.assign(me.hp, me.max);
          me.heat = 0;
          g.step(1 / 30);
        }
      },
      walk = (x, z, yaw, n) => {
        put(x, z);
        me.yaw = me.ty = g.aim.y = yaw;
        g.keys.KeyW = 1;
        secs(n);
        g.keys.KeyW = 0;
      };
    S.next = 1e9;
    const { trunks } = g.gondwana,
      low = Math.min(...trunks.map(t => t.h)),
      thick = Math.max(...trunks.map(t => t.r));
    out.trunks = [trunks.length, Math.round(low), Math.round(thick * 2)];
    // none in water, on a road or in the way of a door
    out.wrong = trunks.filter(
      t => g.sd(t.x, t.z) < 4 || (g.toRoad(t.x, t.z) < 5 && Math.hypot(t.x - hx, t.z - hz) > 190),
    ).length;
    // walk into one: it stands, and you stop
    const [t] = trunks
      .filter(t => Math.hypot(t.x + 50, t.z - 100) < 800)
      .sort((a, b) => Math.hypot(a.x + 330, a.z - 330) - Math.hypot(b.x + 330, b.z - 330));
    walk(t.x, t.z + t.r + 12, 0, 4);
    out.stopped = Math.round((me.p.z - t.z - t.r) * 10) / 10;
    // up the stairs to the upper floor, and across the bridge
    walk(hx - 110, hz - 76, -Math.PI / 2, 9);
    out.up = Math.round(me.p.y - g.terrain(hx, hz));
    put(hx - 53, hz - 70, 40);
    walk(hx - 53, hz - 70, Math.PI, 0);
    put(hx - 53, hz - 70, 40);
    g.keys.KeyW = 1;
    secs(9);
    g.keys.KeyW = 0;
    out.over = [Math.round(me.p.y - g.terrain(hx, hz)), me.p.z > hz + 40];
    // and under it
    walk(hx - 90, hz, -Math.PI / 2, 4);
    out.under = [me.p.x > hx - 45, Math.round(me.p.y - g.terrain(hx, hz))];
    // enemies find the doors, and the stairs
    // from ten seconds to fifty, by luck
    const come = (y, up) => {
      g.reset();
      S.next = 1e9;
      const m = g.send('dingo', hx + 40, hz - 190);
      let got = false;
      for (let i = 0; i < 30 * 120 && !got; i++) {
        put(hx - 25, up ? hz - 76 : hz + 6, y);
        Object.assign(me.hp, me.max);
        Object.assign(m.hp, m.max);
        me.heat = m.heat = 0;
        m.ai.kx = me.p.x;
        m.ai.kz = me.p.z;
        m.ai.lost = 0;
        g.step(1 / 30);
        got =
          Math.abs(m.p.x - hx) < 115 && Math.abs(m.p.z - hz) < 90 && (!up || m.ai.see || m.p.y > me.p.y - 5);
      }
      return got;
    };
    out.come = [come(8, false), come(40, true)];
    // a tank breaks, and lets out what is in it
    g.reset();
    S.next = 1e9;
    put(-50, 350);
    const J = g.jungle;
    J.vats[0].s.hit(1e3, me);
    out.vats = [J.vats.length, J.clouds.length > 0, J.vats[0].full.visible];
    // showers, one after another
    let times = 0,
      was = false;
    secs(260, () => {
      if (J.rain.on && !was) times++;
      was = J.rain.on;
      return false;
    });
    out.showers = times;
    g.reset();
    S.next = 1e9;
    g.WANT.weather = 'clear';
    put(hx - 5, hz + 80);
    me.yaw = me.ty = g.aim.y = 0.35;
    secs(0.5);
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('grove-hall.png', shots).pathname });
  check(
    'Gondwana: great trunks stand, everybody finds the way into the biolab and up its stairs, and it showers',
    r.trunks[0] > 1200 &&
      r.trunks[1] > 45 &&
      r.trunks[2] >= 10 &&
      !r.wrong &&
      r.stopped > 0 &&
      r.up === 21 &&
      r.over.join() === '21,true' &&
      r.under.join() === 'true,0' &&
      r.come.join() === 'true,true' &&
      r.vats.join() === '5,true,false' &&
      r.showers >= 2 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
};

// up north: crocodiles that take your leg, spores out of the tanks, bats on the map, rain, and the last scientist
const wet = async () => {
  const { page, errors } = await open({ url: `${url}#jungle` });
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      { me, S } = g,
      J = g.jungle,
      out = {},
      go = kind => {
        g.toHangar();
        g.WANT.mission = kind;
        document.getElementById('go').click();
        S.next = 1e9;
        g.step(1 / 30);
      },
      put = (x, z) => {
        me.p.set(x, g.ground(x, z, 8), z);
        Object.assign(me, { v: 0, vy: 0, air: false });
      },
      secs = (n, f) => {
        for (let i = 0; i < n * 30 && !f?.(); i++) {
          Object.assign(me.hp, me.max);
          g.step(1 / 30);
        }
      },
      // the bank next to where one lives
      bank = c => {
        const [x, z] = c.home;
        for (let r = 0; r < 200; r += 2) if (g.sd(x, z + r) > 3) return [x, z + r];
      };
    go('waves');
    const [big] = J.crocs;
    // on dry land they leave you alone
    put(-60, 1160);
    secs(20);
    out.calm = J.crocs.every(c => c.state === 'lurk');
    // by the water one takes your leg, and pulls you in
    put(...bank(big));
    secs(30, () => big.state === 'hold');
    out.held = [big.state, big.prey === me];
    const dry = g.sd(me.p.x, me.p.z);
    let legs = me.max.LL;
    for (let i = 0; i < 60; i++) {
      g.step(1 / 30);
      legs = Math.min(legs, me.hp.LL, me.hp.RL);
    }
    out.legs = Math.round(me.max.LL - legs);
    out.pulled = Math.round(dry - g.sd(me.p.x, me.p.z));
    // shoot it, and it lets go. Shoot it enough, and it doesn't come back
    big.s.hit(g.WET.croc.letGo + 1, me);
    out.free = [big.state, !me.held];
    big.s.hit(1e4, me);
    out.gone = big.state;
    // spores heat you, for as long as there are tanks
    put(g.WET.lab[0], g.WET.lab[1] + 60);
    secs(60, () => J.clouds.length);
    const c = J.clouds[0];
    put(c.x, c.z);
    me.heat = 20;
    for (let i = 0; i < 30; i++) g.step(1 / 30);
    out.heat = me.heat > 22;
    for (const t of J.vats) t.s.hit(1e3, me);
    put(-60, 1160);
    secs(60);
    out.clean = J.clouds.length;
    go('waves');
    g.step(1 / 30);
    out.mended = [big.state, J.vats.every(t => t.hp > 0 && t.full.visible)];
    // bats spoil the map, for a while
    const { x, z } = J.roosts[0];
    put(x + 20, z);
    secs(2, () => S.bats);
    out.bats = S.bats;
    secs(14);
    out.quiet = !S.bats;
    // rain comes and goes by itself
    let wetTime = 0,
      times = 0,
      was = false;
    put(-60, 1160);
    secs(200, () => {
      if (J.rain.on) wetTime += 1 / 30;
      if (J.rain.on && !was) times++;
      was = J.rain.on;
      return false;
    });
    out.rain = [times, Math.round(wetTime)];
    // the last one out, with two tanks left for the buyer
    go('samples');
    const stay = f => {
      for (let i = 0; i < 30 * 30 && !f(); i++) {
        const p = g.samplesGoal();
        if (p) put(...p);
        for (const m of g.mechs) if (m !== me && m.alive) g.hurt(m, 'CT', 1e6);
        Object.assign(me.hp, me.max);
        me.heat = 0;
        g.step(1 / 30);
      }
    };
    secs(1);
    g.draw();
    out.aims = [...document.querySelectorAll('#aims li')].length;
    J.vats[0].s.hit(1e3, me);
    let n = 0;
    while (n++ < 8 && !S.won && S.mode === 'play') stay(() => S.won || S.mode !== 'play');
    secs(6);
    out.end = [
      S.won,
      document.getElementById('et').textContent,
      /2 of 3 tanks/.test(document.getElementById('end').textContent),
    ];
    // the Landlord opens his mouth before he comes, and that is where it hurts
    go('croc');
    const { m } = S.boss;
    for (const q of g.mechs) if (q !== me && q !== m) q.alive = false;
    const hit = () => {
      const [h] = m.hs.filter(h => h.head);
      return h.r;
    };
    m.p.set(-60, g.ground(-60, 1090, 8), 1090);
    put(-60, 1160);
    m.yaw = m.ty = Math.PI;
    m.cd.stomp = 99;
    m.cd.lunge = 0;
    out.shut = hit();
    secs(6, () => m.lunge > 0.7);
    out.open = hit();
    let v = 0,
      hurt = 0;
    for (let i = 0; i < 90; i++) {
      Object.assign(me.hp, me.max);
      g.step(1 / 30);
      v = Math.max(v, m.v);
      hurt += Object.keys(me.hp).reduce((n, s) => n + me.max[s] - me.hp[s], 0);
    }
    out.rush = [Math.round(v), Math.round(hurt)];
    go('waves');
    put(...bank(J.crocs[0]));
    secs(12, () => J.crocs[0].state === 'hold');
    secs(0.6);
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('croc-leg.png', shots).pathname });
  check(
    'a crocodile takes your leg, and lets go if you shoot it',
    r.calm &&
      r.held.join() === 'hold,true' &&
      r.legs > 10 &&
      r.pulled > 3 &&
      r.free.join() === 'rest,true' &&
      r.gone === 'gone' &&
      r.mended.join() === 'lurk,true' &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  check(
    'spores, bats and rain come and go',
    r.heat && !r.clean && r.bats && r.quiet && r.rain[0] >= 1 && r.rain[1] > 15 && r.rain[1] < 110,
    JSON.stringify(r),
  );
  check(
    'the scientist gets out, and the Landlord opens his mouth first',
    r.aims >= 3 &&
      r.end.join() === 'true,She is out,true' &&
      r.shut < 1 &&
      r.open > 2 &&
      r.rush[0] > 40 &&
      r.rush[1] > 10,
    JSON.stringify(r),
  );
};

// under Coober Pedy: a roof, opal that sends lasers back and comes down, false marks on the map, and what happened there
const caves = async () => {
  const { page, errors } = await open({ url: `${url}#opal` });
  await page.click('#go');
  const r = await page.evaluate(() => {
    const g = __g,
      { me, S, opal } = g,
      out = {},
      V = (x, y, z) => new me.p.constructor(x, y, z),
      go = kind => {
        g.toHangar();
        g.WANT.mission = kind;
        document.getElementById('go').click();
        S.next = 1e9;
        g.step(1 / 30);
      },
      put = (x, z) => {
        me.p.set(x, g.ground(x, z, 8), z);
        Object.assign(me, { v: 0, vy: 0, air: false });
      },
      secs = (n, f) => {
        for (let i = 0; i < n * 30 && !f?.(); i++) {
          Object.assign(me.hp, me.max);
          me.heat = 0;
          g.step(1 / 30);
        }
      };
    go('waves');
    // a shot at the roof stops there, and one at a hole goes on into the sky
    const [hx, hz] = g.PLACE.opal.start,
      up = (x, z) => g.cast(V(x, g.terrain(x, z) + 10, z), V(0, 1, 0), 900);
    out.up = [!!up(-60, 330).hit?.roof, Math.round(up(-60, 330).t), !!up(hx, hz).hit];
    // so does a jump
    put(-60, 330);
    let top = 0;
    g.keys.Space = 1;
    secs(9, () => {
      me.fuel = 1;
      top = Math.max(top, me.p.y + 13 * me.K.sc - opal.roof(me.p.x, me.p.z));
      return false;
    });
    g.keys.Space = 0;
    out.head = +top.toFixed(1);
    secs(4);
    // walls stop you, all the way round
    out.out = 0;
    for (let a = 0; a < 6.28; a += 0.52) {
      put(hx, hz);
      g.aim.y = me.yaw = a;
      g.keys.KeyW = 1;
      secs(25);
      if (g.terrain(me.p.x, me.p.z) > g.MAP.level + 20) out.out++;
    }
    g.keys.KeyW = 0;
    // a laser goes on from a column, weaker, and hits what stands round the corner
    const c = opal.columns.find(c => c.x === -110),
      n = opal.bounce(c.s, V(c.x + c.r, 20, c.z), V(-0.8, 0, 0.6));
    out.off = [n.x > 0.7, +n.length().toFixed(2), opal.bounce({}, V(0, 0, 0), n)];
    // guns bring it down, and the roof after it, on whoever is there
    put(c.x + 22, c.z);
    let core = me.max.CT;
    c.s.hit(1e3, me);
    out.gone = [c.o.visible, c.stump.visible, c.s.y1 < c.y + 8];
    secs(3, () => {
      core = Math.min(core, me.hp.CT);
      return false;
    });
    for (let i = 0; i < 60; i++) core = Math.min(core, me.hp.CT);
    go('waves');
    c.s.hit(1e3, me);
    put(c.x + 22, c.z);
    for (let i = 0; i < 60; i++) {
      Object.assign(me.hp, me.max);
      g.step(1 / 30);
      core = Math.min(core, me.hp.CT);
    }
    out.fell = Math.round(me.max.CT - core);
    go('waves');
    g.step(1 / 30);
    out.mended = [c.o.visible, c.hp > 50];
    // false marks come and go
    out.echo = 0;
    secs(60, () => (out.echo = Math.max(out.echo, opal.echoes.length)) > 0);
    secs(6);
    out.quiet = opal.echoes.length;
    // the story, once each
    for (const { at } of g.OPAL.tales) {
      put(at[0] + 12, at[1] + 12);
      secs(1);
    }
    out.tales = S.tales.slice().sort().join('');
    // the airship has a hole to come through
    put(-60, 330);
    secs(1);
    g.callEvac();
    const at = g.evacGoal();
    out.way = !!at && g.OPAL.holes.some(([x, z]) => Math.hypot(x - at[0], z - at[1]) < 5);
    // the Mole goes under, comes up where you are, and hurts. Without claws it stays up
    go('mole');
    const { m } = S.boss;
    for (const q of g.mechs) if (q !== me && q !== m) q.alive = false;
    put(-50, 780);
    m.p.set(-50, g.ground(-50, 690, 8), 690);
    for (const s of ['GL', 'GR', 'RACK', 'WHEEL']) m.hp[s] = 0;
    m.cd.up = 0;
    let deep = 0,
      worst = 0;
    const seen = new Set();
    for (let i = 0; i < 30 * 14; i++) {
      Object.assign(me.hp, me.max);
      g.step(1 / 30);
      if (m.dig) seen.add(m.dig);
      deep = Math.max(deep, g.terrain(m.p.x, m.p.z) - m.p.y);
      worst = Math.max(worst, me.max.CT - me.hp.CT);
    }
    out.dug = [[...seen].join(), Math.round(deep), Math.round(worst)];
    secs(4, () => !m.dig);
    // nor can you hide from it in the lake: it gives up, and comes out on the shore
    const lake = [230, 40];
    m.cd.up = 0;
    out.lake = g.terrain(...lake) < -1;
    // from the nearest dry ground, so that it is under the lake long before it has to come up
    for (let i = 0, a = 0; i < 4000; i++, a += 2.4) {
      const x = lake[0] + Math.cos(a) * i * 0.1,
        z = lake[1] + Math.sin(a) * i * 0.1;
      if (g.terrain(x, z) < 0) continue;
      m.p.set(x, g.terrain(x, z), z);
      break;
    }
    secs(60, () => {
      put(...lake);
      return m.dig === 'out';
    });
    out.ashore = [m.dig, g.terrain(m.p.x, m.p.z) > -1];
    secs(4, () => !m.dig);
    m.hp.L1 = m.hp.R1 = 0;
    m.cd.up = 0;
    seen.clear();
    secs(6, () => void (m.dig && seen.add(m.dig)));
    out.stuck = seen.size;
    go('waves');
    put(-60, 330);
    secs(0.5);
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('caves.png', shots).pathname });
  check(
    'the caves have a roof, and walls',
    r.up[0] && r.up[1] > 25 && !r.up[2] && r.head < 1 && r.head > -8 && !r.out && r.way && !errors.length,
    errors[0] || JSON.stringify(r),
  );
  check(
    'opal turns lasers, holds up the roof, and fools the map',
    r.off.join() === 'true,1,' &&
      r.gone.join() === 'false,true,true' &&
      r.fell > 5 &&
      r.mended.join() === 'true,true' &&
      r.echo > 0 &&
      !r.quiet &&
      r.tales === '01234',
    JSON.stringify(r),
  );
  check(
    'the Blind Mole comes up under you, unless it has no claws',
    r.dug[0] === 'in,along,warn,out' &&
      r.dug[1] > 15 &&
      r.dug[2] > 10 &&
      !r.stuck &&
      r.lake &&
      r.ashore.join() === 'out,true',
    JSON.stringify(r),
  );
};

// no house stands in the ground, and none in another. Each place has the kind it should, near the middle and far from it
const homes = async () => {
  const { VILLAGE } = await import('../src/balance.js'),
    KIND = {
      forest: 'cottage',
      outback: 'station',
      mountains: 'cottage',
      front: 'cottage',
      reef: 'queenslander',
      yards: 'cottage',
      plain: 'station',
      pit: 'station',
      opal: 'cottage',
      jungle: 'queenslander',
      gondwana: 'queenslander',
      tasman: 'cottage',
    };
  for (const place in KIND) {
    const { page, errors } = await open({ url: `${url}#${place}` });
    const r = await page.evaluate(() => {
      const g = __g,
        out = {
          n: g.houses.length,
          sunk: 0,
          close: 999,
          drop: 0,
          kinds: [...new Set(g.homes.map(q => q.n.split('_')[0]))],
        };
      for (const [x, y, z, w, , d, a] of g.houses) {
        let lo = 1e9;
        for (const i of [-0.5, 0, 0.5])
          for (const j of [-0.5, 0, 0.5]) {
            const h = g.terrain(
              x + i * w * Math.cos(a) + j * d * Math.sin(a),
              z - i * w * Math.sin(a) + j * d * Math.cos(a),
            );
            out.sunk = Math.max(out.sunk, h - y);
            lo = Math.min(lo, h);
          }
        out.drop = Math.max(out.drop, y - lo);
        for (const q of g.houses)
          if (q[0] !== x) out.close = Math.min(out.close, Math.hypot(q[0] - x, q[2] - z));
      }
      const [x, y, z] = g.houses.reduce((a, b) =>
        Math.abs(g.terrain(b[0] + 9, b[2]) - g.terrain(b[0] - 9, b[2])) >
        Math.abs(g.terrain(a[0] + 9, a[2]) - g.terrain(a[0] - 9, a[2]))
          ? b
          : a,
      );
      document.getElementById('start').hidden = true;
      g.cam.position.set(x + 45, y + 24, z + 45);
      g.cam.lookAt(x, y, z);
      g.cam.updateMatrixWorld();
      g.draw();
      return out;
    });
    await page.screenshot({ path: new URL(`homes-${place}.png`, shots).pathname });
    check(
      `${place}: its houses stand on the ground, not in it`,
      r.n === VILLAGE[place].length &&
        r.kinds.includes(KIND[place]) &&
        r.sunk < 1 &&
        r.drop < 6 &&
        r.close > 20 &&
        !errors.length,
      errors[0] || JSON.stringify(r),
    );
  }
};

// looking for the lost pilot: each place is marked on the ground, on the screen and on the map, and can be walked to
const searching = async () => {
  const { page, errors } = await open({ url: `${url}#mountains` });
  const at = n => page.screenshot({ path: new URL(`search-${n}.png`, shots).pathname });
  await page.evaluate(() => {
    const g = __g;
    g.WANT.mission = 'search';
    document.getElementById('go').click();
    for (let i = 0; i < 20; i++) g.step(1 / 30);
  });
  const read = () =>
    page.evaluate(() => {
      const $ = i => document.getElementById(i);
      return [
        $('ptr').style.display,
        $('pd').textContent,
        $('pp').getAttribute('d'),
        $('wv').textContent,
        // 0 is ahead, and 180 behind
        Math.abs(parseFloat($('pp').getAttribute('transform')?.slice(7)) || 0),
      ];
    });
  const face = back =>
    page.evaluate(back => {
      const g = __g,
        p = g.mission().goal(),
        m = g.me;
      g.aim.y = m.yaw = Math.atan2(m.p.x - p[0], m.p.z - p[1]) + back;
      g.aim.p = 0;
      for (let i = 0; i < 40; i++) g.step(1 / 30);
      g.draw();
    }, back);
  await face(Math.PI);
  const behind = await read();
  await at('behind');
  await face(Math.PI / 2);
  const left = (await read())[4];
  await face(0);
  const ahead = await read();
  await at('ahead');
  // walked the whole way, straight at it but for what stands between
  const walk = until =>
    page.evaluate(until => {
      const g = __g,
        m = g.me,
        p = g.mission().goal(),
        away = () => Math.hypot(m.p.x - p[0], m.p.z - p[1]);
      let t = 0,
        side = 0,
        last = 1e9;
      while (g.mission().goal() === p && away() > until && t < 30 * 150) {
        if (t % 60 === 0) {
          side = last - away() < 3 ? (side > 0 ? -1.2 : 1.2) : 0;
          last = away();
        }
        const w = Math.atan2(m.p.x - p[0], m.p.z - p[1]) + side,
          off = Math.atan2(Math.sin(w - m.yaw), Math.cos(w - m.yaw));
        Object.assign(g.keys, { KeyA: off > 0.1, KeyD: off < -0.1, KeyW: true });
        Object.assign(m.hp, m.max);
        m.heat = 0;
        g.step(1 / 30);
        t++;
      }
      Object.assign(g.keys, { KeyA: false, KeyD: false, KeyW: false });
      return Math.round(t / 30);
    }, until);
  const r = { walked: [await walk(80)] };
  await face(0);
  await at('near');
  for (let i = 0; i < 3; i++) r.walked.push(await walk(0));
  r.goal = await page.evaluate(() => __g.mission().goal());
  check(
    'the places to search are marked, and can be walked to',
    behind[0] === '' &&
      ahead[0] === '' &&
      behind[2] !== ahead[2] &&
      behind[4] > 165 &&
      left > 60 &&
      left < 120 &&
      /^\d+ m$/.test(behind[1]) &&
      /^\d+ m$/.test(ahead[1]) &&
      /^Search: place 1 of 3, \d+ m [NESW]{1,2}$/.test(ahead[3]) &&
      r.walked.every(t => t < 149) &&
      !r.goal &&
      !errors.length,
    errors[0] || JSON.stringify([behind, ahead, r]),
  );
};

const phone = async () => {
  const phone = await open({
    context: { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true },
  });
  await phone.page.click('#fit');
  await phone.page.evaluate(() => {
    for (let i = 0; i < 20; i++) __g.step(0.04);
    __g.draw();
  });
  await phone.page.screenshot({ path: new URL('phone.png', shots).pathname });
  const wide = await phone.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('fits a phone screen', wide <= 0 && !phone.errors.length);
  // the busiest the screen gets: a giant, a squad and the list of orders
  const over = await phone.page.evaluate(() => {
    const g = __g,
      $ = i => document.getElementById(i);
    g.closeBay();
    g.toHangar();
    g.SQ.n = 4;
    g.WANT.mission = 'crab';
    $('go').click();
    for (let i = 0; i < 40; i++) g.step(0.04);
    $('ordn').click();
    g.draw();
    const box = [...document.querySelectorAll('#info, #boss, #map, #left, #gait, #hud button')].filter(
        e => e.offsetWidth,
      ),
      bad = [];
    const rect = e => e.getBoundingClientRect();
    // nor may the dial lie over anything
    const d = rect($('gait'));
    for (const e of box) {
      const q = rect(e);
      if (e.id !== 'gait' && d.left < q.right && q.left < d.right && d.top < q.bottom && q.top < d.bottom)
        bad.push(`dial on ${e.id || e.textContent}`);
    }
    for (const a of box) {
      const p = rect($('boss')),
        q = rect(a);
      if (
        a.id !== 'boss' &&
        !a.closest('#orders') &&
        p.left < q.right &&
        q.left < p.right &&
        p.top < q.bottom &&
        q.top < p.bottom
      )
        bad.push(a.id || a.textContent);
    }
    return [box.length, bad];
  });
  await phone.page.screenshot({ path: new URL('phone-giant.png', shots).pathname });
  // on its side, with the giant and the list of orders out of the way
  await phone.page.setViewportSize({ width: 780, height: 390 });
  const side = await phone.page.evaluate(async () => {
    await new Promise(r => setTimeout(r, 300));
    const $ = i => document.getElementById(i),
      d = $('gait').getBoundingClientRect();
    if (!$('ordl').hidden && $('ordl').offsetWidth) $('ordn').click();
    $('note').textContent = 'Field repairs done';
    $('note').style.opacity = 1;
    __g.draw();
    return [...document.querySelectorAll('#map, #left, #note, #hud button')]
      .filter(e => e.offsetWidth)
      .filter(e => {
        const q = e.getBoundingClientRect();
        return d.left < q.right && q.left < d.right && d.top < q.bottom && q.top < d.bottom;
      })
      .map(e => e.id || e.textContent);
  });
  await phone.page.screenshot({ path: new URL('phone-side.png', shots).pathname });
  check('the dial has its own place on a phone on its side', !side.length, side.join(', '));
  check(
    'a giant’s panel has its own place on a phone',
    over[0] > 4 && !over[1].length && !phone.errors.length,
    phone.errors[0] || JSON.stringify(over),
  );
};

// the Possum: hiding, striking from behind, jamming, and the drone everybody sees through
const ewar = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const pic = n => page.screenshot({ path: new URL(`${n}.png`, shots).pathname });
  await page.click('#fit');
  await page.click('[data-mech=possum]');
  await page.evaluate(() => {
    for (let i = 0; i < 60; i++) __g.step(0.04);
    __g.draw();
  });
  await pic('possum-bay');
  const bay = await page.evaluate(() => {
    const g = __g,
      parts = () => {
        document.querySelector('[data-tab=x]').click();
        return [...document.querySelectorAll('#bin .it')].map(e => e.dataset.it).join(' ');
      },
      out = { stop: g.unfit('possum'), load: g.load('possum'), parts: parts() };
    document.querySelector('[data-mech=frilled]').click();
    out.others = parts();
    document.querySelector('[data-mech=possum]').click();
    return out;
  });
  const r = await page.evaluate(() => {
    const g = __g,
      E = g.ewar,
      out = {};
    g.reset();
    g.S.mode = 'play';
    document.getElementById('hud').hidden = false;
    document.getElementById('start').hidden = document.getElementById('bay').hidden = true;
    g.S.wave = 9;
    g.S.time = 99;
    const m = g.me,
      home = m.p.clone(),
      foe = (far, face = Math.PI) => {
        for (const o of g.mechs.splice(1)) g.scene?.remove(o.root);
        const o = g.send('goanna', home.x, home.z - far);
        o.p.set(home.x, g.ground(home.x, home.z - far, 99), home.z - far);
        o.yaw = o.ty = face;
        g.pose(o, 0);
        return o;
      },
      back = () => {
        m.p.copy(home);
        Object.assign(m, { v: 0, heat: 0, off: 0, air: false });
        Object.assign(m.hp, m.max);
      };
    // hiding: still, at a run, and after a shot
    const hide = v => {
      for (let i = 0; i < 90; i++) {
        back();
        m.v = v * m.K.spd;
        E.ewarStep(1 / 30);
      }
      return +m.hide.toFixed(2);
    };
    out.hide = [hide(0), hide(0.3), hide(1)];
    hide(0);
    g.fireW(m, 'mg', home.clone().setZ(home.z - 50), null, 1, 0, 'RA');
    E.ewarStep(1 / 4);
    out.hide.push(+m.hide.toFixed(2));
    // the same enemy at the same distance on open ground, looking for ten seconds
    const looks = v => {
      let n = 0;
      m.shown = 0;
      const o = foe(260);
      for (let i = 0; i < 300; i++) {
        back();
        m.v = v * m.K.spd;
        o.p.set(home.x, g.ground(home.x, home.z - 260, 99), home.z - 260);
        E.ewarStep(1 / 30);
        // it starts looking once you are out of sight
        if (i > 60) g.think(o, 1 / 30);
        if (o.ai.see) n++;
      }
      return n;
    };
    out.looks = [looks(0), looks(1)];
    // the same shot from behind, from in front of somebody who knows you, and from too far away
    const stab = (far, behind, knows) => {
      const o = foe(far, behind ? 0 : Math.PI),
        was = o.hp.CT;
      o.ai.foe = m;
      o.ai.mem = knows ? 5 : 0;
      g.hurt(o, 'CT', 4, m);
      return was - o.hp.CT;
    };
    const plain = stab(30, false, true);
    out.stab = [stab(30, true, true), stab(30, false, false), stab(90, true, true)].map(
      d => +(d / plain).toFixed(2),
    );
    // jamming: how much of what is shot at you still lands
    const taken = on => {
      // a good pilot who knows the mech, so that chance can't hide the difference
      Object.assign(m, { skills: { eyes: 3, dodge: 0, guns: 0, orders: 0 }, knows: 3 });
      let n = 0;
      const o = foe(200);
      for (const s in o.sl) o.sl[s] = 'none';
      o.sl.RA = 'cannon';
      for (let i = 0; i < 5000; i++) {
        back();
        m.jamOn = on;
        o.p.set(home.x, g.ground(home.x, home.z - 200, 99), home.z - 200);
        o.heat = 0;
        o.ai.dodge = o.ai.back = o.ai.jump = 0;
        g.pose(o, 0);
        g.pose(m, 0);
        o.ai.see = true;
        o.ai.t = 1;
        o.ai.mem = 9;
        o.ai.foe = m;
        g.think(o, 1 / 30);
        for (const k in o.cd) o.cd[k] -= 1 / 30;
        g.shotStep(1 / 30);
        n += Object.keys(m.hp).reduce((a, s) => a + (m.hp[s] < m.max[s] ? 1 : 0), 0);
      }
      Object.assign(m, { jamOn: false, skills: null, knows: 0 });
      return n;
    };
    out.taken = [taken(false), taken(true)];
    const s0 = E.jamming(m);
    Object.assign(m, { skills: { eyes: 3 }, knows: 3 });
    const s1 = E.jamming(m);
    m.mod.LT = { hush: 1 };
    out.jam = [s0, s1, E.jamming(m)].map(v => +v.toFixed(3));
    m.mod.LT = { jammer: 1 };
    Object.assign(m, { skills: null, knows: 0 });
    // a pilot's own skills count without any of it: how far off they are seen, and salvoes sent astray
    m.hide = 0;
    m.skills = { hide: 3, dodge: 3 };
    let gone = 0;
    for (let i = 0; i < 4000; i++) if (E.misled(m)) gone++;
    out.knack = [E.faint(m), gone / 4000];
    m.skills = null;
    out.knack.push(E.faint(m), E.misled(m));
    // it runs hot, stops by itself, and goes with its shoulder
    back();
    out.on = E.switchJam(m);
    for (let i = 0; i < 40; i++) E.ewarStep(1);
    out.hot = [m.jamOn, Math.round(m.heat)];
    back();
    m.hp.LT = 0;
    out.gone = E.switchJam(m, true);
    back();
    // the drone: two of them, one at a time
    const o = foe(330);
    out.flights = [E.launch(m, 0), E.launch(m, 0)];
    const d = E.drones[0];
    let far = 0,
      ticks = 0;
    // a wall of rock round you: only what flies can see it
    const eyes = () => {
      g.contactStep(0.3);
      return [o.seen, !!o.above, o.track > 0].join();
    };
    while (d.alive && ticks++ < 2000) {
      E.ewarStep(1 / 30);
      far = Math.max(far, d.p.y - Math.max(0, g.terrain(d.p.x, d.p.z)));
      if (ticks === 300) {
        m.p.y -= 900;
        m.hs.forEach(h => (h.w.y -= 900));
        out.sees = eyes();
        g.pose(m, 0);
        back();
        g.pose(m, 0);
      }
    }
    out.flew = [Math.round(far), Math.round(ticks / 30)];
    out.flights.push(E.launch(m, 0), E.drones.length);
    const e = E.drones[0];
    for (let i = 0; i < 200; i++) E.ewarStep(1 / 30);
    e.sport.set(o, true);
    for (const s in o.sl) o.sl[s] = 'none';
    o.sl.RA = 'cannon';
    let t = 0;
    while (e.alive && t++ < 1500) {
      o.hp.CT = o.max.CT;
      o.heat = 0;
      o.p.set(e.p.x + 200, g.ground(e.p.x + 200, e.p.z, 99), e.p.z);
      for (const k in o.cd) o.cd[k] -= 1 / 30;
      g.pose(o, 0);
      g.think(o, 1 / 30);
      g.shotStep(1 / 30);
      E.ewarStep(1 / 30);
    }
    out.shot = [e.alive, e.hp.CT <= 0];
    out.flights.push(E.launch(m, 0));
    g.reset();
    out.again = [E.launch(m, 0), E.drones.length];
    g.reset();
    out.clean = E.drones.length;
    return out;
  });
  // pictures: out in the open at a run, then still, and the drone above
  const shot = async (n, set) => {
    await page.evaluate(set);
    await pic(n);
  };
  await shot('possum-run', () => {
    const g = __g;
    if (g.S.cock) g.setView();
    g.keys.KeyW = 1;
    for (let i = 0; i < 90; i++) g.step(1 / 30);
    g.keys.KeyW = 0;
    g.draw();
  });
  await shot('possum-still', () => {
    const g = __g;
    for (let i = 0; i < 120; i++) g.step(1 / 30);
    g.draw();
  });
  await shot('possum-drone', () => {
    const g = __g;
    g.send('goanna', g.me.p.x + 60, g.me.p.z - 260);
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' }));
    // a lucky shot would take it out of the picture
    g.ewar.drones[0].hp.CT = 1e6;
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }));
    g.aim.p = 0.45;
    for (let i = 0; i < 45; i++) g.step(1 / 30);
    g.draw();
  });
  const hud = await page.evaluate(() =>
    [...document.querySelectorAll('.w.ew')].map(
      e => e.firstChild.textContent + '|' + e.children[1].textContent,
    ),
  );
  check(
    'the Possum hides, strikes from behind, jams and sends up drones',
    !bay.stop &&
      bay.load <= 40 &&
      bay.parts === 'c:flare c:ams m:loader m:jammer m:drone m:smoke' &&
      bay.others === 'c:flare c:ams m:loader m:smoke' &&
      r.hide[0] > 0.8 &&
      r.hide[1] > 0.45 &&
      r.hide[2] < 0.25 &&
      r.hide[3] < 0.05 &&
      r.looks[0] === 0 &&
      r.looks[1] > 100 &&
      r.stab.join() === '2.5,2.5,1' &&
      r.taken[1] < r.taken[0] * 0.8 &&
      r.jam.join() === '0.2,0.485,0.5' &&
      Math.abs(r.knack[0] - 0.64) < 0.001 &&
      Math.abs(r.knack[1] - 0.45) < 0.04 &&
      r.knack[2] === 1 &&
      !r.knack[3] &&
      r.on &&
      !r.hot[0] &&
      !r.gone &&
      r.flights.join() === 'true,false,true,1,false' &&
      r.sees === 'false,true,true' &&
      Math.abs(r.flew[0] - 150) < 12 &&
      r.flew[1] === 30 &&
      r.shot.join() === 'false,true' &&
      r.again.join() === 'true,1' &&
      r.clean === 0 &&
      // the fourth is the Shearwater's shells and crates
      hud.length === 4 &&
      /^Jamming, 20%\|J$/.test(hud[1]) &&
      /^Drone, 2\d s\|B$/.test(hud[2]) &&
      !errors.length,
    errors[0] || JSON.stringify([bay, r, hud]),
  );
  // two squadmates in one, left to themselves for a minute and a half
  const mates = await page.evaluate(() => {
    const g = __g,
      E = g.ewar;
    g.toHangar();
    g.SQ.n = 2;
    for (const q of g.SQ.list) Object.assign(q, { k: 'possum', f: 'std' });
    g.reset();
    g.deploy();
    g.S.mode = 'play';
    const l = g.mates.map(q => q.m),
      out = { jam: 0, hid: 0, up: 0, near: 999, role: l[0].fit.role };
    for (let i = 0; i < 30 * 90; i++) {
      Object.assign(g.me.hp, g.me.max);
      for (const m of l) Object.assign(m.hp, m.max);
      g.step(1 / 30);
      for (const m of l) {
        if (m.jamOn) out.jam++;
        if (m.hide > 0.4) out.hid++;
        for (const o of g.mechs)
          if (!o.ally && o !== g.me && o.alive) out.near = Math.min(out.near, o.p.distanceTo(m.p));
      }
    }
    out.near = Math.round(out.near);
    out.kills = l.reduce((a, m) => a + m.kills, 0);
    // somebody too far off for anyone to see: up goes a drone, towards them
    for (const m of g.mechs) if (m !== g.me && !m.ally) m.alive = false;
    g.S.next = 1e9;
    // they may have used theirs in the fight, so each starts again with a full set
    for (const m of l) m.drones = null;
    const o = g.send('goanna', g.me.p.x + 900, g.me.p.z);
    o.ai.home = [o.p.x, o.p.z];
    for (let i = 0; i < 30 * 8 && !(out.up > 0); i++) {
      g.step(1 / 30);
      out.up = E.drones.filter(d => d.alive).length;
    }
    return out;
  });
  check(
    'squadmates in a Possum hide, jam and get in close by themselves',
    mates.jam > 60 &&
      mates.hid > 60 &&
      mates.near < 60 &&
      mates.up > 0 &&
      mates.role === 'brawl' &&
      !errors.length,
    errors[0] || JSON.stringify(mates),
  );
  // in a campaign you all get to know a mech by fighting in it, and a rare jammer is one of a kind
  await page.evaluate(() => __g.toHangar());
  const known = await page.evaluate(() => {
    const g = __g,
      c = g.company,
      { C } = c;
    c.begin();
    const p = C.d.pilots[0],
      out = [g.crew.knows(p, 'bilby')];
    for (let i = 0; i < 8; i++) g.crew.flew(p, 'bilby');
    out.push(g.crew.knows(p, 'bilby'), g.crew.knows(p, 'quoll'), g.crew.knows(C.d, 'bilby'));
    const odd = new Set();
    for (let i = 0; i < 3000; i++) odd.add(c.oneOff());
    out.push(odd.has('m:hush'), odd.size, c.price('m:hush') > c.price('m:jammer') * 2);
    return out.join();
  });
  check(
    'pilots get to know a mech, and rare extras are one of a kind',
    known === '0,2,0,0,true,18,true',
    known,
  );
  const small = await open({
    url: `${url}#outback`,
    context: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  });
  const over = await small.page.evaluate(() => {
    const g = __g;
    g.HG.kind = 'possum';
    g.setMech();
    g.reset();
    g.S.mode = 'play';
    document.getElementById('hud').hidden = false;
    document.getElementById('start').hidden = true;
    g.step(0.03);
    g.draw();
    const l = [...document.querySelectorAll('#pad button')].filter(b => b.offsetWidth),
      box = l.map(b => b.getBoundingClientRect()),
      round = q => [q.left + q.width / 2, q.top + q.height / 2, q.width / 2];
    return [
      l.length,
      l
        .filter((b, i) =>
          box.some((q, j) => {
            if (i === j) return false;
            const [x, y, r] = round(box[i]),
              [X, Y, R] = round(q);
            return Math.hypot(x - X, y - Y) < r + R - 1;
          }),
        )
        .map(b => b.textContent),
    ];
  });
  await small.page.screenshot({ path: new URL('possum-phone.png', shots).pathname });
  check(
    'its buttons have a place of their own on a phone',
    over[0] >= 6 && !over[1].length && !small.errors.length,
    small.errors[0] || JSON.stringify(over),
  );
};

// with a mouse the row of buttons is only there while the game is paused. On a phone it stays. Pink is the enemy's, so your
// weapon keys are green, and heat is yellow, orange or red
const clearFight = async () => {
  const look = page =>
    page.evaluate(async () => {
      const g = __g,
        $ = i => document.getElementById(i),
        there = i => $(i).getClientRects().length > 0,
        P = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })),
        low = () => Math.round(innerHeight - $('gait').getBoundingClientRect().bottom),
        rgb = e => getComputedStyle(e).backgroundColor;
      $('go').click();
      g.step(1 / 60);
      const fight = [there('sys'), low()];
      P();
      const paused = [there('sys'), low()],
        cut = $('gait').getBoundingClientRect().bottom > $('sys').getBoundingClientRect().top;
      P();
      const on = there('sys'),
        heat = [10, 60, 90].map(h => {
          g.game.me.heat = h;
          g.step(1 / 60);
          return rgb($('heat'));
        }),
        key = document.querySelector('.w b');
      g.draw();
      return { fight, paused, cut, on, heat, key: key && getComputedStyle(key).color };
    });
  const desk = await open({ url: `${url}#outback` }),
    d = await look(desk.page);
  await desk.page.screenshot({ path: new URL('clear-fight.png', shots).pathname });
  await desk.page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })));
  await desk.page.screenshot({ path: new URL('clear-paused.png', shots).pathname });
  const phone = await open({
      url: `${url}#outback`,
      context: { viewport: { width: 780, height: 390 }, hasTouch: true, isMobile: true },
    }),
    p = await look(phone.page);
  check(
    'the row of buttons is there when you pause, and on a phone always',
    !d.fight[0] && d.paused[0] && !d.on && !d.cut && d.fight[1] < d.paused[1] && p.fight[0] && p.on,
    desk.errors[0] || phone.errors[0] || JSON.stringify([d, p]),
  );
  check(
    'heat goes from yellow to orange to red, and your weapon keys are green',
    d.heat.join() === 'rgb(219, 162, 28),rgb(210, 102, 26),rgb(163, 40, 26)' && d.key === 'rgb(45, 99, 68)',
    JSON.stringify([d.heat, d.key]),
  );
};

// everything is a woodblock print. Only the harbour can go back to wash ink, with K, a button or the start screen
const woodblock = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  const r = await page.evaluate(() => {
    const g = __g,
      $ = i => document.getElementById(i),
      out = [],
      see = () => (g.step(1 / 60), g.draw(), out.push(g.U.uWood.value)),
      K = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK' }));
    const shown = !$('drawn').hidden && !$('look').hidden;
    see();
    document.querySelector('[data-drawn=ink]').click();
    see();
    $('go').click();
    see();
    const says = [$('look').textContent];
    K();
    see();
    says.push($('look').textContent);
    $('look').click();
    see();
    return {
      out,
      says,
      shown,
      kept: localStorage.getItem('sumi-mech-drawn'),
      menu: document.querySelector('[data-drawn][aria-pressed=true]').dataset.drawn,
    };
  });
  await page.screenshot({ path: new URL('wash-ink.png', shots).pathname });
  const bay = await page.evaluate(() => {
    const g = __g;
    g.toHangar();
    g.openBay();
    g.step(1 / 60);
    g.draw();
    return g.U.uWood.value;
  });
  await page.reload();
  await page.waitForFunction('window.__ready');
  const again = await page.evaluate(() => (__g.draw(), __g.U.uWood.value));
  const bush = await open({ url: `${url}#forest` }),
    there = await bush.page.evaluate(() => {
      dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK' }));
      __g.draw();
      const hidden = ['look', 'drawn'].every(i => document.getElementById(i).hidden);
      return [__g.U.uWood.value, hidden].join();
    });
  check(
    'everything is a woodblock print, and only the harbour can go back to wash ink',
    r.out.join() === '1,0,0,1,0' &&
      r.says.join() === 'Woodblock (K),Wash ink (K)' &&
      r.shown &&
      r.kept === 'ink' &&
      r.menu === 'ink' &&
      bay === 1 &&
      again === 0 &&
      there === '1,true' &&
      !errors.length &&
      !bush.errors.length,
    errors[0] || bush.errors[0] || JSON.stringify([r, bay, again, there]),
  );
};

// Sydney's houses: those by the water have their jetties in it, near ones are drawn in full and none is drawn twice, and
// a shed is part of its house. Where a town has only a few houses each takes more
const suburb = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  await page.evaluate(() => document.getElementById('go').click());
  const r = await page.evaluate(async () => {
    const g = __g,
      { HOMES, outOf } = await import(`${location.origin}/src/homes.js`),
      out = {},
      shore = g.homes.filter(q => q.jetty);
    out.shore = [shore.length, shore.filter(q => g.sd(...outOf(q.x, q.z, q.a, 0, 31)) > -5).length];
    // side by side: how far it is from the middle of each to the next
    const gaps = shore
      .map(q => Math.min(...shore.map(p => (p === q ? 1e9 : Math.hypot(p.x - q.x, p.z - q.z)))))
      .sort((a, b) => a - b);
    out.gap = Math.round(gaps[gaps.length >> 1]);
    // trees between the houses, and none in a wall
    const near = (l, x, z, r) => l.filter(s => Math.abs(s.x - x) < r && Math.abs(s.z - z) < r);
    const some = g.homes.filter((_, i) => i % 25 === 0);
    out.green = some.filter(q => near(g.trees, q.x, q.z, 45).length > 2).length / some.length;
    out.inside = g.trees
      .filter((_, i) => i % 7 === 0)
      .filter(t =>
        near(g.solids, t.x, t.z, 30).some(s => {
          const dx = t.x - s.x,
            dz = t.z - s.z;
          return !s.deck && Math.abs(dx * s.c - dz * s.s) < s.w && Math.abs(dx * s.s + dz * s.c) < s.d;
        }),
      ).length;
    g.S.next = 1e9;
    g.step(1 / 30);
    g.draw();
    const drawn = () =>
      g.scene.children
        .filter(o => o.isInstancedMesh && o.visible && o.material === g.HS.material)
        .reduce((n, o) => n + o.count, 0);
    out.drawn = [drawn(), g.homes.length];
    // the garage is hit, and the house comes down
    const shed = g.solids.find(s => s.of && Math.hypot(s.x - g.me.p.x, s.z - g.me.p.z) < 900);
    g.hitSolid(shed, 1e4, new g.me.p.constructor(1, 0, 0));
    for (let i = 0; i < 40; i++) g.step(1 / 30);
    g.draw();
    out.fell = [shed.dead, shed.of.dead, drawn(), g.ruins[0].count + g.ruins[1].count];
    g.reset();
    g.draw();
    out.back = [shed.dead, drawn()];
    out.sheds =
      g.homes.reduce((n, q) => n + HOMES[q.n].boxes.length - 1, 0) === g.solids.filter(s => s.of).length;
    return out;
  });
  const quay = await page.evaluate(() => {
    const g = __g,
      old = g.homes.filter(q => q.n.startsWith('terrace')),
      // the hill, and the grass from there to the water
      hill = [...g.houses, ...g.towers].filter(
        ([x, , z]) => Math.hypot(x + 592, z + 111) < 80 || (z < 0 && x < -400 && x > -640 - z * 0.45),
      ).length;
    return {
      terraces: old.length,
      // how many touch another, end to end
      joined:
        old.filter(q => old.some(p => p !== q && Math.hypot(p.x - q.x, p.z - q.z) < 11.5)).length /
        old.length,
      other: g.homes.filter(q => q.x > -1150 && q.x < -450 && q.z < 520 && q.z > -290 && !old.includes(q))
        .length,
      towers: g.towers.filter(([x, , z]) => x > -280 && x < -20 && z > 150 && z < 530).length,
      hill,
      up: Math.round(g.terrain(-592, -111)),
    };
  });
  check(
    'The Rocks are terraces, towers line the quay, and nobody lives on the hill under the bridge',
    quay.terraces > 800 && quay.joined > 0.9 && !quay.other && quay.towers > 15 && !quay.hill && quay.up > 14,
    JSON.stringify(quay),
  );
  const cove = await page.evaluate(
    () =>
      [...__g.houses, ...__g.towers].filter(([x, , z]) => x > -30 && x < 640 && z > -150 && z < 1200).length,
  );
  check('nobody lives by the Opera House or round Farm Cove', cove === 0, `${cove} buildings`);
  check(
    'houses by the harbour stand close together with jetties and trees, each is drawn once, and falls with its garage',
    r.shore[0] > 150 &&
      r.gap < 45 &&
      r.green > 0.9 &&
      !r.inside &&
      !r.shore[1] &&
      r.drawn[0] === r.drawn[1] &&
      r.fell.join() === `true,true,${r.drawn[1] - 1},1` &&
      r.back.join() === `false,${r.drawn[1]}` &&
      r.sheds &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  await page.close();
  const town = await open({ url: `${url}#outback` });
  const t = await town.page.evaluate(() => {
    const g = __g;
    g.WANT.mission = 'town';
    document.getElementById('go').click();
    for (let i = 0; i < 10; i++) g.step(1 / 30);
    return g.solids.filter(s => s.kind === 'h' && s.firm).map(s => s.full);
  });
  check(
    'a town is only its middle, and three houses take more than eight',
    t.length === 3 && t.every(n => n === 1800) && !town.errors.length,
    town.errors[0] || JSON.stringify(t),
  );
};
// no house or tower stands on a road, in water, or in another
const lots = async () => {
  const bad = [];
  for (const place of [
    'sydney',
    'forest',
    'outback',
    'mountains',
    'front',
    'reef',
    'yards',
    'plain',
    'pit',
    'opal',
    'jungle',
    'gondwana',
    'menindee',
    'menindee.dry',
    'tasman',
    'range',
  ]) {
    const { page, errors } = await open({ url: `${url}#${place}` });
    const r = await page.evaluate(place => {
      const g = __g,
        wide = g.U.uRoadG.value.w,
        out = { road: 0, wet: 0, into: 0 },
        all = [...g.houses, ...g.towers],
        // the walls, at every few metres
        rim = ([x, , z, w, , d, a]) => {
          const l = [];
          for (let i = 0; i <= 6; i++)
            for (let j = 0; j <= 6; j++) {
              const p = (i / 6 - 0.5) * w,
                q = (j / 6 - 0.5) * d;
              l.push([x + p * Math.cos(a) + q * Math.sin(a), z - p * Math.sin(a) + q * Math.cos(a)]);
            }
          return l;
        };
      for (const e of all) {
        const l = rim(e);
        if (l.some(p => g.toRoad(...p) < wide - 0.5)) out.road++;
        if (l.some(p => g.sd(...p) < 1 || g.terrain(...p) < 0.3)) out.wet++;
        for (const q of all) {
          if (q === e || Math.hypot(q[0] - e[0], q[2] - e[2]) > 60) continue;
          const [x, , z, w, , d, a] = q;
          if (
            // terraces share a wall, so touching is allowed
            l.some(([px, pz]) => {
              const dx = px - x,
                dz = pz - z;
              return (
                Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < w / 2 - 0.1 &&
                Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < d / 2 - 0.1
              );
            })
          )
            out.into++;
        }
      }
      // from above, over the houses
      if (place === 'sydney') {
        document.getElementById('start').hidden = true;
        g.cam.position.set(-640, 260, 330);
        g.cam.lookAt(-620, 0, 200);
        g.cam.updateMatrixWorld();
        g.draw();
      }
      return { ...out, n: all.length };
    }, place);
    if (place === 'sydney') {
      await page.screenshot({ path: new URL('streets.png', shots).pathname });
      if (r.n < 4000) bad.push(`only ${r.n} buildings`);
    }
    if (r.road || r.wet || r.into || !r.n || errors.length)
      bad.push(`${place} ${errors[0] || JSON.stringify(r)}`);
    await page.close();
  }
  check('no house stands on a road, in water or in another', !bad.length, bad.join(', '));
};

// the sun throws shadows by day, and their edges stay put while you walk
const shadows = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      R = g.R,
      gl = R.getContext(),
      out = { k: {} };
    g.WANT.time = 'day';
    g.WANT.weather = 'clear';
    g.turn(true);
    g.settle();
    document.getElementById('go').click();
    g.S.next = 1e9;
    const m = g.send('goanna', g.me.p.x - 40, g.me.p.z - 10);
    m.still = true;
    g.S.cock = false;
    for (let i = 0; i < 20; i++) g.step(1 / 30);
    g.draw();
    g.step(1 / 60);
    // how strong they are while the field is drawn, seen from the last thing drawn before it is over
    const see = () => {
      let k = 0;
      const was = R.render;
      R.render = function (...a) {
        k = Math.max(k, g.U.uShade.value);
        return was.apply(this, a);
      };
      g.draw();
      R.render = was;
      return k;
    };
    const sum = () => {
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight,
        px = new Uint8Array(w * h * 4);
      g.draw();
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px;
    };
    out.k.day = see();
    out.after = g.U.uShade.value;
    out.disc = m.disc.visible;
    const lit = sum();
    g.shadows.off = true;
    out.k.off = see();
    const bare = sum();
    let darker = 0,
      lighter = 0;
    for (let i = 0; i < lit.length; i += 4) {
      const d = lit[i] + lit[i + 1] + lit[i + 2] - bare[i] - bare[i + 1] - bare[i + 2];
      if (d < -40) darker++;
      if (d > 40) lighter++;
    }
    out.darker = darker / (lit.length / 4);
    out.lighter = lighter / (lit.length / 4);
    g.step(1 / 60);
    // without a shadow it is dark under each foot, and there is no disc unless it is in the air
    out.discOff = m.disc.visible;
    out.feet = [g.darks.count];
    g.shadows.off = false;
    // a spot on the ground keeps its place between the dots of the map, however you move
    const V = g.me.p.constructor,
      at = [];
    for (let i = 0; i < 12; i++) {
      g.me.p.x += 0.37;
      g.aim.y += 0.05;
      g.step(1 / 60);
      g.draw();
      const dots = 1 / g.U.uShR.value.z,
        q = new V(g.me.p.x * 0 + 200, 12, 180).applyMatrix4(g.U.uShM.value[0]).multiplyScalar(dots);
      at.push([q.x, q.y]);
    }
    out.crawl = Math.max(
      ...at.flatMap(p => [0, 1].map(j => p[j] - at[0][j])).map(d => Math.abs(d - Math.round(d))),
    );
    out.moved = Math.hypot(at[11][0] - at[0][0], at[11][1] - at[0][1]);
    for (const [name, time, weather] of [
      ['moon', 'night', 'clear'],
      ['dark', 'dark', 'clear'],
      ['rain', 'day', 'rain'],
      ['fog', 'day', 'fog'],
    ]) {
      g.WANT.time = time;
      g.WANT.weather = weather;
      g.turn(true);
      g.settle();
      g.step(1 / 60);
      out.k[name] = see();
    }
    g.WANT.time = 'day';
    g.WANT.weather = 'clear';
    g.turn(true);
    g.settle();
    g.step(1 / 60);
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('shadows.png', shots).pathname });
  const cave = await open({ url: `${url}#opal` }),
    under = await cave.page.evaluate(() => {
      let k = 0;
      const { R, U } = __g,
        was = R.render;
      R.render = function (...a) {
        k = Math.max(k, U.uShade.value);
        return was.apply(this, a);
      };
      __g.step(1 / 60);
      __g.draw();
      return k;
    });
  check(
    'the sun throws shadows, the moon fainter ones, and nothing does on a dark night, in rain, fog or a cave',
    r.k.day === 1 &&
      !r.k.off &&
      r.k.moon > 0.4 &&
      r.k.moon < 1 &&
      !r.k.dark &&
      !r.k.rain &&
      !r.k.fog &&
      !under &&
      r.after === 0 &&
      r.darker > 0.01 &&
      r.lighter < 0.004 &&
      !r.disc &&
      !r.discOff &&
      r.feet.join() === '4' &&
      !errors.length &&
      !cave.errors.length,
    errors[0] || cave.errors[0] || JSON.stringify(r),
  );
  check(
    'edges of shadows don’t crawl as you walk',
    r.crawl < 0.02 && r.moved > 5,
    JSON.stringify([r.crawl, r.moved]),
  );
};

// rain leaves puddles that show the mechs and dry up slowly, and feet leave prints on soft ground
const puddles = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      sky = weather => {
        Object.assign(g.WANT, { weather, time: 'day' });
        g.turn(true);
        g.settle();
        g.step(1 / 30);
        g.draw();
        return [g.U.uWet.value > 0.99, g.U.uPondR.value.z];
      };
    document.getElementById('go').click();
    g.S.next = 1e9;
    g.S.cock = false;
    out.dry = sky('clear').join();
    out.rain = sky('rain').join();
    // the rain is long over, and the ground still wet
    g.WANT.weather = 'clear';
    g.turn(true);
    const wet = [];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 30 * 40; j++) g.step(1 / 30);
      wet.push(g.U.uWet.value);
    }
    out.wet = wet.map(v => +v.toFixed(2));
    out.over = g.U.uRain.value < 0.05;
    const was = g.prints.I.count;
    for (let i = 0; i < 150; i++) {
      g.keys.KeyW = true;
      g.step(1 / 30);
    }
    g.keys.KeyW = false;
    out.prints = g.prints.I.count - was;
    sky('rain');
    const kids = g.me.root.parent === g.scene;
    out.kept = kids;
    // more of the ground is under water the harder it has rained
    out.pools = ['drizzle', 'rain', 'pour'].map(k => {
      g.weather.wet = 0;
      sky(k);
      let n = 0;
      for (let x = -600; x < 600; x += 10) for (let z = -600; z < 600; z += 10) n += g.pooled(x, z);
      return n;
    });
    // walk through a wide one
    sky('rain');
    const wide = (x, z) => {
      for (let i = -12; i <= 12; i += 4)
        for (let j = -12; j <= 12; j += 4) if (!g.pooled(x + i, z + j)) return false;
      return !g.solids.some(s => Math.hypot(s.x - x, s.z - z) < 40);
    };
    find: for (let x = -800; x < 800; x += 6)
      for (let z = -800; z < 800; z += 6)
        if (wide(x, z)) {
          g.me.p.set(x, g.terrain(x, z), z + 8);
          g.me.yaw = g.me.ty = g.aim.y = 0;
          break find;
        }
    const since = g.game.time,
      steps = () => g.U.uStep.value.filter(q => q.z > since);
    for (let i = 0; i < 90 && !steps().length; i++) {
      g.keys.KeyW = true;
      g.step(1 / 30);
    }
    g.keys.KeyW = false;
    out.splash = steps().length;
    g.step(1 / 30);
    g.draw();
    return out;
  });
  await page.screenshot({ path: new URL('puddles.png', shots).pathname });
  const gone = await page.evaluate(() => {
    __g.toHangar();
    document.getElementById('go').click();
    return __g.prints.I.count;
  });
  // none in the water, and no puddles under a roof
  const cave = await open({ url: `${url}#opal` }),
    under = await cave.page.evaluate(() => {
      __g.weather.rain = __g.weather.wet = 1;
      __g.step(1 / 30);
      __g.draw();
      return __g.U.uWet.value;
    });
  check(
    'rain leaves puddles that dry up slowly, and feet leave prints until the fight is over',
    r.dry === 'false,0' &&
      r.rain === 'true,1' &&
      r.wet[0] > 0.4 &&
      r.wet[0] > r.wet[1] &&
      r.wet[3] === 0 &&
      r.over &&
      r.prints > 4 &&
      r.kept &&
      r.pools[0] * 2 < r.pools[1] &&
      r.pools[1] < r.pools[2] &&
      r.splash > 0 &&
      gone < r.prints &&
      !under &&
      !errors.length &&
      !cave.errors.length,
    errors[0] || cave.errors[0] || JSON.stringify([r, gone, under]),
  );
};

// clouds, the rainbow, what is left of a house, and the cockpit
const skies = async () => {
  const { page, errors } = await open({ url: `${url}#reef` }),
    refused = [];
  page.on('console', m => /GL_INVALID/.test(m.text()) && refused.push(m.text()));
  // a game with no shadows from the first picture, as one from the campaign can be
  await page.evaluate(() =>
    localStorage.setItem('sumi-mech-brief', JSON.stringify({ time: 'dark', weather: 'clear' })),
  );
  await page.reload();
  await page.waitForFunction('window.__ready');
  // graphics cards refuse to draw with a shadow map that isn't there yet. The one used for tests may put up with it
  const ready = await page.evaluate(() => {
    const had = !!__g.R.properties.get(__g.U.uShMap.value).__webglTexture;
    document.getElementById('go').click();
    __g.S.next = 1e9;
    __g.S.cock = false;
    for (let i = 0; i < 5; i++) __g.step(1 / 30);
    __g.draw();
    return had;
  });
  await page.evaluate(() => {
    __g.WANT.time = 'night';
    __g.turn(true);
    __g.settle();
    __g.step(1 / 30);
    __g.draw();
  });
  await page.screenshot({ path: new URL('moonlight.png', shots).pathname });
  check('a game that starts on a dark night draws its ground', ready && !refused.length, refused[0]);
  const r = await page.evaluate(() => {
    const g = __g,
      W = g.WANT,
      sky = g.weather,
      out = {},
      set = (time, weather) => {
        W.time = time;
        W.weather = weather;
        g.turn();
      },
      run = s => {
        for (let i = 0; i < s * 10; i++) g.step(0.1);
      };
    out.looks = new Set(
      Array.from({ length: 30 }, () => {
        g.turn(true);
        return `${sky.look} ${g.U.uDrift.value}`;
      }),
    ).size;
    // rain, then sun. And the same again after dark
    set('day', 'rain');
    g.settle();
    run(2);
    out.wet = sky.bow;
    set('day', 'clear');
    run(20);
    out.bow = sky.bow;
    run(80);
    out.gone = sky.bow;
    set('dark', 'rain');
    run(30);
    set('dark', 'clear');
    let most = 0;
    for (let i = 0; i < 30; i++) {
      run(1);
      most = Math.max(most, sky.bow);
    }
    out.night = most;
    set('day', 'clear');
    g.settle();
    // a camera backed into every hill
    out.under = 0;
    for (let i = 0; i < 150; i++) {
      const a = i * 2.4,
        q = Math.sqrt(i / 150) * 900,
        x = -50 + Math.cos(a) * q,
        z = 100 + Math.sin(a) * q;
      g.me.p.set(x, g.terrain(x, z), z);
      g.aim.y = g.me.yaw = i;
      g.step(1 / 30);
      const c = g.cam.position;
      if (c.y < g.terrain(c.x, c.z) + 0.4) out.under++;
    }
    return out;
  });
  check('no two clear skies are alike', r.looks > 25, r.looks);
  check(
    'a rainbow follows rain by day, for a while, and never at night',
    !r.wet && r.bow === 1 && !r.gone && !r.night,
    JSON.stringify(r),
  );
  check('the view from outside stays above the ground', !r.under, r.under);
  const h = await page.evaluate(() => {
    const g = __g,
      s = g.solids.find(q => q.kind === 'h'),
      at = [s.x + 26, s.z + 26];
    g.me.p.set(at[0], g.terrain(...at), at[1]);
    g.aim.y = g.me.yaw = Math.PI / 4;
    g.aim.p = -0.1;
    g.kill(s, g.me.p);
    for (let i = 0; i < 60; i++) g.step(1 / 30);
    const y = g.HS.instanceMatrix.array[s.ref * 16 + 13],
      n = g.ruins.map(I => I.count);
    g.draw();
    return { y, n, s: s.ref };
  });
  await page.screenshot({ path: new URL('ruin.png', shots).pathname });
  await page.evaluate(() => {
    __g.reset();
    __g.S.next = 1e9;
  });
  const back = await page.evaluate(
    i => [__g.HS.instanceMatrix.array[i * 16 + 13], ...__g.ruins.map(I => I.count)],
    h.s,
  );
  check(
    'a house that comes down leaves a ruin, and stands again in the next game',
    h.y < -200 && h.n[0] + h.n[1] === 1 && back[0] > -20 && !back[1] && !back[2],
    JSON.stringify([h, back]),
  );
  const c = await page.evaluate(() => {
    const g = __g,
      out = {};
    g.S.cock = true;
    g.send('goanna', g.me.p.x + 60, g.me.p.z - 90).still = true;
    for (let i = 0; i < 60; i++) g.step(1 / 30);
    const { hands, lamps, cracks, blips } = g.dash;
    out.cool = hands[0][1].rotation.z;
    out.whole = cracks.filter(o => o.visible).length;
    out.blips = blips[0].count;
    g.draw();
    g.me.heat = 90;
    g.me.hp.CT = g.me.max.CT * 0.1;
    for (let i = 0; i < 20; i++) {
      g.me.heat = 90;
      g.step(1 / 30);
    }
    out.hot = hands[0][1].rotation.z;
    out.lamp = lamps[0][0].material.uniforms.uCol.value.r > 0.5;
    out.cracked = cracks.filter(o => o.visible).length;
    // the dashboard says it all, so the page doesn't say it again. Zoomed in or from outside there is no dashboard
    const box = i => document.getElementById(i).getBoundingClientRect(),
      panel = () => (box('left').width > 0 ? 'panel' : 'dash');
    out.shows = [panel()];
    out.named = ['speed', 'heat', 'jets', 'plate'].every(n => {
      const r = box('d-' + n);
      return (
        r.width > 5 && r.left > 0 && r.right < innerWidth && r.top > innerHeight / 2 && r.bottom < innerHeight
      );
    });
    const col = s => {
      const c = g.dash.figure.children.find(o => o.userData.sec === s).material.uniforms.uCol.value;
      return c.r > c.g && c.r > c.b ? 'pink' : 'other';
    };
    out.figure = [col('CT'), col('LL')].join();
    g.setZoom(2);
    for (let i = 0; i < 20; i++) g.step(1 / 30);
    out.shows.push(panel());
    g.setZoom(1);
    for (let i = 0; i < 40; i++) g.step(1 / 30);
    out.shows.push(panel());
    g.setView();
    g.step(1 / 30);
    out.shows.push(panel());
    g.setView();
    g.step(1 / 30);
    out.shows = out.shows.join();
    return out;
  });
  await page.screenshot({ path: new URL('cockpit.png', shots).pathname });
  check(
    'dials, lamps, scope and glass in the cockpit show how you are doing',
    c.hot < c.cool - 1 && c.lamp && !c.whole && c.cracked === 3 && c.blips === 1 && !errors.length,
    errors[0] || JSON.stringify(c),
  );
  check(
    'in the cockpit the dashboard shows armour, heat, jets and speed, and the page only when it is out of sight',
    c.shows === 'dash,panel,dash,panel' && c.named && c.figure === 'pink,other',
    JSON.stringify(c),
  );
};

// how far the lowest corner of a foot is off the ground its mech stands on. Runs in the page
const SOLE = `(m, l) => {
  let y = Infinity;
  (l.an ?? l.sh).traverse(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position,
      e = o.matrixWorld.elements;
    for (let i = 0; i < p.count; i++)
      y = Math.min(y, e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13]);
  });
  return y - m.p.y;
}`;

// Sydney by night: lamps stand on dry ground beside the streets, light whoever is under them, and break
const lit = async () => {
  const { page, errors } = await open();
  const r = await page.evaluate(() => {
    const g = __g,
      { streets: s, me } = g,
      out = {},
      go = time => {
        g.toHangar();
        Object.assign(g.WANT, { mission: 'waves', time, weather: 'clear' });
        document.getElementById('go').click();
        g.S.next = 1e9;
        g.step(1 / 60);
      },
      under = l => Object.assign(me.p, { x: l.hx, y: l.y, z: l.hz });
    go('dark');
    const on = s.lamps.filter(l => l.on);
    out.n = [s.lamps.length > 800, on.length > s.lamps.length / 2, on.length < s.lamps.length];
    out.wet = s.lamps.filter(l => g.sd(l.x, l.z) < 4).length;
    out.inside = s.lamps.filter(l =>
      g.solids.some(q => {
        const a = l.x - q.x,
          b = l.z - q.z;
        return (
          !q.dead &&
          !q.deck &&
          q.y1 > l.y + 3 &&
          Math.abs(a * q.c - b * q.s) < q.w &&
          Math.abs(a * q.s + b * q.c) < q.d
        );
      }),
    ).length;
    // seen from further off in the light, and not on the water
    const l = on.find(l => l.x < -500 && l.z > 600);
    under(l);
    out.shown = +s.shown(me).toFixed(2);
    Object.assign(me.p, { x: 150, y: 0, z: -420 });
    out.water = s.shown(me);
    // an explosion takes the lamp, and the light with it
    s.blastLamps({ x: l.x, y: l.y, z: l.z });
    under(l);
    out.broken = [l.on, l.down, s.lampAt(l.hx, l.hz, l.y) < 0.6];
    // so does a shot through the lantern, which leaves the post
    const k = on.find(q => q.on && q.x > 300),
      V = me.p.constructor;
    s.snuff(new V(k.hx - 50, k.y + 8.7, k.hz), new V(1, 0, 0), 100);
    out.shot = [k.on, k.down];
    // and a foot
    const f = on.find(q => q.on && q.z < -900);
    s.treadLamps(f.x + 0.5, f.z, 2);
    out.trodden = [f.on, f.down];
    // a tower that is badly hit goes dark before it falls
    const t = g.solids.find(q => q.kind === 't' && !q.dead && q.h > 100);
    g.hitSolid(t, 45);
    out.tower = [!!t.out, !!t.dead];
    // all of it is mended for the next fight, and by day nobody minds a lamp
    go('day');
    under(l);
    out.mended = [l.on, l.down, k.on, f.on, !!t.out];
    out.day = s.shown(me);
    return out;
  });
  check(
    'the lamps of Sydney stand beside dry streets, show who is under them, break, and are mended',
    JSON.stringify(r) ===
      JSON.stringify({
        n: [true, true, true],
        wet: 0,
        inside: 0,
        shown: 1.45,
        water: 1,
        broken: [false, true, true],
        shot: [false, false],
        trodden: [false, true],
        tower: [true, false],
        mended: [true, false, true, true, false],
        day: 1,
      }),
    JSON.stringify(r),
  );
  check('no errors among the street lamps', !errors.length, errors.join(' '));
  await page.close();
};

// every mech that comes as a 3D model, yours and theirs: feet on the ground, guns pointing ahead, all its sections there
const modelled = async () => {
  const kinds = fs
      .readdirSync(new URL('src/models/mechs/', root))
      .map(f => f.replace('.js', ''))
      // the giants are put together in giants.js
      // and the scorpion in scorpion.js: see `scorpion` below
      .filter(k => !['crab', 'croc', 'diprotodon', 'blindmole', 'blackrock'].includes(k)),
    { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(
    async ([kinds, SOLE]) => {
      const g = __g,
        sole = (0, eval)(SOLE),
        { mk, free } = await import(`${location.origin}/src/mechs.js`),
        out = { n: 0, bad: [] };
      document.getElementById('go').click();
      g.S.next = 1e9;
      g.S.cock = false;
      g.step(1 / 60);
      for (const k of kinds) {
        // with everything there is inside it too, which must not show
        const { eng, mod = {} } = g.KIND[k],
          // the Litho-Strike goes on instead of the model's own gun
          def = g.KIND[k].def ?? g.KIND[k].fits[0],
          m = mk(k, def.RA === 'litho' ? { ...def, RA: 'cannon' } : def, false, undefined, {
            eng: eng ?? 'none',
            pl: 'none',
            mod: {
              ...mod,
              HD: { optics: 1, computer: 1, scanner: 1 },
              LT: { sink: 1, jammer: 1 },
              RT: { sink: 1, drone: 1 },
              LA: { sink: 1 },
              LL: { sink: 1 },
            },
          }),
          feet = () => m.legs.flatMap(l => l.six ?? l).map(l => sole(m, l)),
          wrong = (what, ys) => {
            out.n++;
            // the claw of a spider is as long as its shin, and its point digs in a little as the shin leans
            if (!ys.every(y => Math.abs(y) < (g.KIND[k].stand ? 0.3 : 0.15)))
              out.bad.push(`${k} ${what} ${ys.map(y => y.toFixed(2))}`);
          },
          pose = dt => {
            g.pose(m, dt);
            m.root.updateMatrixWorld(true);
          };
        // but for a launcher on its shoulder it is the model and nothing else: as many triangles, with one leg drawn twice
        const { parts } = (await import(`${location.origin}/src/models/mechs/${k}.js`)).default,
          // but a grapple, which is only there while it is thrown
          want = Object.entries(parts)
            .filter(([p]) => !/^(hook|prong)\./.test(p))
            .reduce(
              (n, [p, [, , l]]) => n + (l / 3) * (/^(thigh|knee|shin|foot|coxa|femur)\d?\./.test(p) ? 2 : 1),
              0,
            );
        let have = 0;
        const bolted = new Set();
        for (const { g: pod } of Object.values(m.pods)) pod.traverse(o => bolted.add(o));
        m.root.traverseVisible(o => {
          const q = o.geometry;
          if (o.isMesh && o !== m.disc && !bolted.has(o))
            have += (q.index ?? q.attributes.position).count / 3;
        });
        out.n++;
        if (have !== want) out.bad.push(`${k} shows ${have} triangles, its model has ${want}`);
        m.act ??= {};
        m.p.copy(g.me.p);
        m.p.x += 30;
        m.g = m.p.y;
        m.yaw = m.ty = 0;
        m.v = 0;
        pose(0);
        wrong('standing', feet());
        for (const s of ['RA', 'LA']) {
          const at = o => m.torso.worldToLocal(o.getWorldPosition(m.p.clone())),
            end = at(m.arms[s].mz);
          out.n++;
          // a launcher ends at the front of its box, a gun much further out
          if (end.z > -0.1 || Math.sign(end.x) !== (s === 'RA' ? 1 : -1))
            out.bad.push(`${k} ${s} fires from ${end.x.toFixed(1)}, ${end.z.toFixed(1)}`);
        }
        m.land = 3.2;
        pose(0);
        wrong('crouching', feet());
        m.land = 0;
        m.v = m.K.spd * 0.6;
        for (let i = 0; i < 40; i++) {
          pose(1 / 15);
          wrong('walking', [Math.min(...feet())]);
        }
        free(m);
      }
      return out;
    },
    [kinds, SOLE],
  );
  check(
    'mechs made from 3D models show all of the model and nothing else, walk on the ground, and point their guns ahead',
    kinds.length > 10 && r.n === kinds.length * 45 && !r.bad.length && !errors.length,
    errors[0] || `${r.n}: ${r.bad.slice(0, 6).join('; ')}`,
  );
};

// the Palm Cockatoo, which is built from a 3D model: its feet meet the ground, its barrels turn, and its missiles are on
// the arm that carries them
// the island is bought a piece at a time, and the bank takes a piece when nobody pays
const island = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` }),
    act = a => page.evaluate(a => document.querySelector(`[data-act="${a}"]`).click(), a),
    text = () => page.evaluate(() => document.querySelector('#bbody').innerText),
    picture = async name => {
      await page.waitForSelector('.isle canvas');
      await page.screenshot({ path: new URL(`island-${name}.png`, shots).pathname, fullPage: true });
    };
  await page.setViewportSize({ width: 1280, height: 1150 });
  await page.evaluate(() => document.getElementById('camp').click());
  await page.click('[data-act=new]');
  await page.click('#iskip');
  const day = () => page.evaluate(() => __g.company.costs() - 2 * __g.company.C.d.pilots.length);
  await page.evaluate(() => {
    __g.company.C.d.money = 250;
    __g.openBase();
  });
  await act('page:home');
  await picture('rented');
  const out = { rent: await day() };
  // on ground that isn't ours nothing can be built, but it works
  out.no = await page.evaluate(() => [__g.home.raise('ward'), __g.land.buy('yard', 'x')]);
  await act('enter:ward');
  out.first = await page.evaluate(() => [
    !!document.querySelector('[data-act="raise:ward"]'),
    !!document.querySelector('[data-act="land:cliff"]'),
  ]);
  await act('land:cliff');
  out.then = await page.evaluate(() => [
    !!document.querySelector('[data-act="raise:ward"]'),
    __g.company.C.d.money,
  ]);
  out.less = await day();
  const r = await page.evaluate(() => {
    const g = __g,
      { C, pass, restore } = g.company,
      { d } = C,
      L = g.land,
      o = {};
    o.fun = g.home.raise('rods');
    d.money = 9000;
    for (const k of L.PIECES) L.buy(k, k);
    o.all = L.whole();
    for (const k of ['rods', 'boats', 'swim', 'gym']) {
      g.home.raise(k);
      // Headquarters is there to look at while the builders are busy with it
      document.querySelector('[data-act="page:home"]').click();
      o.busy = (o.busy ?? 0) + /The builders are at it/.test(document.querySelector('#bbody').innerText);
      d.day += 9;
      g.home.builders();
    }
    // somebody back from leave, somebody who was told no, and somebody in bed
    const [p, q] = d.pilots;
    d.leave = { next: 1e9, ask: { id: q.id, days: 3, why: 'x', back: 'x' }, news: [] };
    Object.assign(p, { away: { back: 'Home.' }, until: d.day, left: 1, xp: 0 });
    g.leave.refuse();
    o.sulk = q.sulk - d.day;
    g.leave.leaveStep();
    o.calm = p.rested;
    o.xp = p.xp >= 20;
    q.ill = 'grave';
    g.crew.rest(q);
    o.bed = q.until - d.day;
    return o;
  });
  out.less2 = await day();
  await act('page:home');
  await picture('ours');
  const b = await page.evaluate(() => {
    const g = __g,
      { C, pass } = g.company,
      { d } = C,
      o = {};
    d.money = -40;
    pass(1);
    o.warned = g.land.notice();
    pass(3);
    o.still = g.land.whole();
    pass(4);
    o.took = [d.land.lost, d.money > 0, g.land.notice(), d.land.mine.length];
    // one that is paid in time is left alone
    d.money = -40;
    pass(1);
    d.money = 500;
    pass(9);
    o.left = d.land.mine.length;
    return o;
  });
  await act('page:work');
  out.word = /The bank has taken the north shore/.test(await text());
  await act('rung');
  out.gone = !/The bank has taken/.test(await text());
  // a campaign from before keeps the ground it has built on
  const old = await page.evaluate(() => {
    const { C, restore } = __g.company,
      o = structuredClone(C.d);
    delete o.land;
    o.home.lv = { shop: 1, ward: 2 };
    restore(JSON.stringify(o));
    return __g.land.land().mine.join();
  });
  check(
    'the island is bought a piece at a time, and only our own ground can be built on',
    out.rent === 7 &&
      !out.no[0] &&
      !out.no[1] &&
      out.first.join() === 'false,true' &&
      out.then.join() === 'true,50' &&
      out.less === 6 &&
      out.less2 === 4 &&
      !r.fun &&
      r.busy === 4 &&
      r.all &&
      old === 'cliff,yard' &&
      !errors.length,
    errors[0] || JSON.stringify([out, r, old]),
  );
  check(
    'fishing, boats, a swim and the gym each do one thing for pilots',
    r.calm === 4 && r.xp && r.sulk === 10 && r.bed === 13,
    JSON.stringify(r),
  );
  check(
    'the bank takes a piece after a week of owing it, and says so first',
    b.warned === 7 && b.still && b.took.join() === 'north,true,,4' && b.left === 4 && out.word && out.gone,
    JSON.stringify([b, out.word, out.gone]),
  );
};

const cockatoo = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(SOLE => {
    const g = __g,
      racks = s => ['missile', 'swarm'].filter(w => g.fits2(s).includes(w)).length;
    g.HG.kind = 'wombat';
    const other = racks('LA');
    g.HG.kind = 'cockatoo';
    const out = { racks: [other, racks('LA'), racks('RA')] };
    g.setMech();
    g.paintHangar();
    document.getElementById('go').click();
    g.S.next = 1e9;
    g.S.cock = false;
    const m = g.me,
      step = n => {
        for (let i = 0; i < n; i++) g.step(1 / 60);
      },
      foot = (0, eval)(SOLE),
      sole = l => foot(m, l);
    step(60);
    out.stand = m.legs.map(sole);
    // as low as it goes, which is how a wreck is drawn
    m.land = 3.2;
    g.pose(m, 0);
    out.stand.push(...m.legs.map(sole));
    step(60);
    out.walk = [];
    g.keys.KeyW = 1;
    for (let i = 0; i < 80; i++) {
      step(4);
      out.walk.push(Math.min(...m.legs.map(sole)));
    }
    g.keys.KeyW = 0;
    const was = m.rotors[0].g.rotation.z;
    g.keys.KeyF = 1;
    step(30);
    g.keys.KeyF = 0;
    out.turned = m.rotors[0].g.rotation.z - was;
    step(120);
    out.still = m.rotors[0].v;
    // where the shots leave: the end of the barrels, and the front of the pod
    out.from = ['RA', 'LA'].map(k => {
      const w = m.torso.worldToLocal(m.arms[k].mz.getWorldPosition(m.p.clone()));
      return [w.x, w.z];
    });
    g.draw();
    return out;
  }, SOLE);
  await page.screenshot({ path: new URL('cockatoo.png', shots).pathname });
  check(
    'the Palm Cockatoo stands on the ground, and one foot is always on it',
    [...r.stand, ...r.walk].every(y => Math.abs(y) < 0.15) && !errors.length,
    errors[0] || `${Math.min(...r.walk).toFixed(2)} to ${Math.max(...r.walk).toFixed(2)}`,
  );
  check('its barrels turn while it fires, and stop', r.turned > 5 && r.still === 0, r.turned.toFixed(1));
  check(
    'it takes missiles on its left arm, and a Wombat does not, and shots leave from the ends of its guns',
    r.racks.join() === '0,1,0' &&
      r.from[0][0] > 4 &&
      r.from[0][1] < -6 &&
      r.from[1][0] < -4 &&
      r.from[1][1] < -0.5,
    JSON.stringify([r.racks, r.from]),
  );
};

// the Echidna, which fights with a claw that is part of it
const claws = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(SOLE => {
    const g = __g,
      out = {};
    g.HG.kind = 'echidna2';
    g.setMech();
    g.paintHangar();
    // nothing in the bay takes the claw off or puts a gun in its place
    document.getElementById('strip').click();
    out.bare = [g.unfit('echidna2'), g.me.sl.LA];
    document.getElementById('std').click();
    document.getElementById('go').click();
    for (const m of g.mechs) if (m !== g.me) g.hurt(m, 'CT', 1e6);
    g.S.next = 1e9;
    g.S.cock = false;
    const m = g.me,
      foot = (0, eval)(SOLE),
      step = n => {
        for (let i = 0; i < n; i++) g.step(1 / 60);
      },
      // somebody who takes anything and does nothing, so many metres in front
      dummy = (kind, d) => {
        const f = g.send(kind, 300, 300);
        f.still = true;
        for (const s in f.hp) f.hp[s] = f.max[s] = 5000;
        f.p.set(m.p.x - Math.sin(m.yaw) * d, f.p.y, m.p.z - Math.cos(m.yaw) * d);
        g.aim.y = m.yaw;
        g.aim.p = 0;
        return f;
      },
      lost = f => Object.keys(f.hp).reduce((a, s) => a + f.max[s] - f.hp[s], 0);
    step(60);
    out.stand = m.legs.map(l => foot(m, l));
    const rest = m.torso.quaternion.clone();
    // too far away: it swings, goes nowhere and hits nobody
    let f = dummy('goanna', 70);
    const from = m.p.clone();
    g.btn.laser = 1;
    step(20);
    g.btn.laser = 0;
    out.far = [m.p.distanceTo(from), lost(f)];
    g.hurt(f, 'CT', 1e6);
    step(90);
    // near enough to leap, and then one blow after another
    f = dummy('goanna', 34);
    const was = m.p.clone(),
      moves = [];
    g.btn.laser = 1;
    for (let i = 0; i < 260; i++) {
      step(1);
      if (m.blow && moves.at(-1) !== m.blow.move) moves.push(m.blow.move);
      if (i === 40) out.leap = m.p.distanceTo(was);
    }
    g.btn.laser = 0;
    out.moves = moves;
    out.hurt = lost(f);
    out.blow = g.WP.claw.dmg;
    out.heat = m.heat;
    step(240);
    // the body is back where it was, however often it swung
    out.drift = m.torso.quaternion.angleTo(rest);
    g.hurt(f, 'CT', 1e6);
    // without the arm there is no claw
    f = dummy('goanna', 12);
    g.hurt(m, 'LA', 1e6);
    g.btn.laser = 1;
    step(120);
    g.btn.laser = 0;
    out.gone = [lost(f), !!m.blow];
    g.draw();
    return out;
  }, SOLE);
  check(
    'the Echidna’s claw stays on in the bay',
    r.bare[0] !== 'No weapons fitted' && r.bare[1] === 'claw',
    r.bare.join(),
  );
  check(
    'it stands on the ground',
    r.stand.every(y => Math.abs(y) < 0.15),
    r.stand.join(),
  );
  check('nobody near: it goes nowhere and hits nobody', r.far[0] < 1 && r.far[1] === 0, r.far.join());
  check(
    'it leaps at somebody near, then swipes, punches and uppercuts, and stays cool',
    r.leap > 12 &&
      r.moves.slice(0, 4).join() === 'SpikeCharge,ClawSwipe,PistonPunch,Uppercut' &&
      r.hurt > r.blow * 5 &&
      r.heat < 1,
    JSON.stringify([r.leap, r.moves, r.hurt, r.heat]),
  );
  check('its body comes back to where it was', r.drift < 0.05, `${r.drift}`);
  check('a lost arm takes the claw with it', r.gone[0] === 0 && !r.gone[1], r.gone.join());
  // the Saltie has a bigger one, a belt to its gun, and moves for the whole body
  const b = await page.evaluate(SOLE => {
    const g = __g,
      out = {},
      foot = (0, eval)(SOLE);
    g.toHangar();
    g.HG.kind = 'saltie';
    g.SQ.n = 0;
    // the belt feeds the gun it was built with
    g.HG.lo.saltie = { ...g.KIND.saltie.def, RA: 'cannon' };
    g.setMech();
    document.getElementById('go').click();
    for (const m of g.mechs) if (m !== g.me) g.hurt(m, 'CT', 1e6);
    g.S.next = 1e9;
    g.S.cock = false;
    const m = g.me,
      step = n => {
        for (let i = 0; i < n; i++) g.step(1 / 60);
      },
      // where the last link of the belt is, beside the end of the gun it runs to
      gap = () => {
        const { o, gun, J } = m.belt,
          at = o.instanceMatrix.array.slice((J.links - 1) * 16 + 12, J.links * 16),
          p = m.p.clone().set(at[0], at[1], at[2]).applyMatrix4(o.matrixWorld),
          q = m.p.clone().fromArray(J.to).applyMatrix4(gun.matrixWorld);
        return p.distanceTo(q);
      };
    step(60);
    out.stand = m.legs.map(l => foot(m, l));
    out.sl = m.sl.LA;
    out.gaps = [0, 1.2, -1.2].map(a => {
      g.aim.y = m.yaw + a;
      step(120);
      return gap();
    });
    g.aim.y = m.yaw;
    step(120);
    // it goes down on its knees with the shot, and comes up again
    const high = m.hip.position.y;
    m.cd.RA = 0;
    // it braces only for the slow ones, and this one has to charge first
    m.sl.RA = 'litho';
    g.btn.cannon = 1;
    step(4);
    g.btn.cannon = 0;
    step(126);
    g.btn.cannon = 1;
    step(10);
    g.btn.cannon = 0;
    out.kneel = high - m.hip.position.y;
    step(120);
    out.up = Math.abs(high - m.hip.position.y);
    m.sl.RA = 'cannon';
    const f = g.send('goanna', 300, 300),
      moves = [];
    f.still = true;
    for (const s in f.hp) f.hp[s] = f.max[s] = 5000;
    f.p.set(m.p.x - Math.sin(m.yaw) * 24, f.p.y, m.p.z - Math.cos(m.yaw) * 24);
    g.aim.p = 0;
    g.btn.laser = 1;
    let was = null;
    for (let i = 0; i < 420; i++) {
      step(1);
      if (m.blow && m.blow.t < (was ?? 1e9)) moves.push(m.blow.move);
      was = m.blow?.t;
    }
    g.btn.laser = 0;
    out.moves = moves;
    out.hurt = Object.keys(f.hp).reduce((a, s) => a + f.max[s] - f.hp[s], 0);
    out.blow = g.WP.maul.dmg;
    // without the gun there is no belt
    g.hurt(m, 'RA', 1e6);
    step(2);
    out.links = m.belt.o.count;
    g.draw();
    return out;
  }, SOLE);
  check(
    'the Saltie stands on the ground, and its belt runs to its gun wherever it looks',
    b.stand.every(y => Math.abs(y) < 0.15) && b.gaps.every(d => d < 0.6) && b.links === 0,
    JSON.stringify([b.stand, b.gaps, b.links]),
  );
  check('it kneels as it fires standing still', b.kneel > 0.2 && b.up < 0.05, `${b.kneel}, ${b.up}`);
  check(
    'it lunges, swings twice and shoves',
    b.sl === 'maul' &&
      b.moves.slice(0, 4).join() === 'Breach,TwistStrike,TwistStrike,Breach' &&
      b.hurt > b.blow * 4,
    JSON.stringify([b.sl, b.moves, b.hurt]),
  );
  // one in the squad uses its claw too, and a giant feels it
  const s = await page.evaluate(() => {
    const g = __g,
      { S } = g;
    g.toHangar();
    g.HG.kind = 'frilled';
    g.SQ.n = 1;
    Object.assign(g.SQ.list[0], { k: 'echidna2', f: 'std' });
    g.setMech();
    g.paintHangar();
    document.getElementById('go').click();
    const all = {};
    let hits = 0;
    const m = g.mechs.find(x => x.ally);
    // you stay with it, so that it needn't come back
    for (let i = 0; i < 60 * 60 && S.mode === 'play'; i++) {
      Object.assign(g.me.hp, g.me.max);
      Object.assign(m.hp, m.max);
      const b = m.landed;
      g.me.p.x = m.p.x + 40;
      g.me.p.z = m.p.z;
      g.step(1 / 30);
      if (m.landed !== b) hits++;
      if (m.blow) all[m.blow.move] = 1;
    }
    return { hits, all: Object.keys(all), kind: m.kind };
  });
  check('one in your squad fights with its claw', s.kind === 'echidna2' && s.hits > 5, JSON.stringify(s));
  check('no errors in a fight with claws', !errors.length, errors.join(' | '));
};

// the Wolf Spider, which hauls people in on a hook, or itself to them
// the rail cannon: one press charges it, and the next one fires it, but not before it is full
const litho = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      step = (n, on) => {
        for (let i = 0; i < n; i++) {
          g.btn.cannon = on;
          g.step(1 / 60);
        }
        return m.wind?.RA?.k ?? 0;
      };
    g.HG.kind = 'greatwhite';
    g.HG.lo.greatwhite = { RA: 'litho', LA: 'none', LT: 'none', CM: 'none' };
    g.setMech();
    g.paintHangar();
    document.getElementById('go').click();
    g.S.next = 1e9;
    g.S.cock = false;
    const m = g.me,
      paint = () => m.lithos.RA.coils.map(c => c[0].material.uuid).join(),
      { cd, charge, dmg } = g.WP.litho;
    step(30, 0);
    const cold = paint();
    // one short press is enough
    step(4, 1);
    out.half = step(Math.round(charge * 30) - 4, 0);
    const warm = paint();
    // another one too soon changes nothing
    step(4, 1);
    out.full = step(Math.round(charge * 40), 0);
    out.glows = cold !== warm && warm !== paint();
    // full, it doesn't fire by itself, but it makes heat
    const heat = m.heat;
    step(60, 0);
    out.kept = [m.cd.RA > 0, m.heat > heat || m.heat > 0];
    // and it goes off at once, as the trigger goes down
    step(2, 1);
    out.fired = [
      m.cd.RA > 0,
      m.lithos.RA.slug.visible,
      m.lithos.RA.barrel.position.z > m.lithos.RA.barrel.userData.home.z,
    ];
    // as many shots a minute as before: the charge is part of the loading
    let shots = 0,
      was = 0;
    const from = g.S.time;
    step(1, 0);
    while (g.S.time - from < cd * 5) {
      m.heat = 0;
      const c = m.wind.RA;
      step(1, !c.down && (!c.on || c.k >= 1));
      if (m.cd.RA > was + 0.5) shots++;
      was = m.cd.RA;
    }
    out.shots = shots;
    // what it has begun to charge would glow for as long as it waits
    m.wind.RA.on = false;
    step(300, 0);
    out.cold = paint() === cold && m.lithos.RA.slug.visible;
    // a raider charges where you can see it, and then hits
    const f = g.send('cassowary', m.p.x - Math.sin(m.yaw) * 150, m.p.z - Math.cos(m.yaw) * 150);
    f.sl.RA = 'litho';
    f.sl.LA = f.sl.LT = 'none';
    f.cd.RA = 0;
    let most = 0,
      early = false;
    g.S.wave = 2;
    for (let i = 0; i < 60 * 25 && !(f.cd.RA > 1); i++) {
      Object.assign(m.hp, m.max);
      step(1, 0);
      const k = f.wind?.RA?.k ?? 0;
      if (f.cd.RA > 1 && most < 1) early = true;
      most = Math.max(most, k);
    }
    out.raider = [most, f.cd.RA > 1, early];
    out.dmg = dmg;
    g.btn.cannon = 0;
    return out;
  });
  check(
    'one press charges a Litho-Strike, and its coils glow',
    r.half > 0.4 && r.half < 0.6 && r.full === 1 && r.glows,
    JSON.stringify([r.half, r.full, r.glows]),
  );
  check(
    'full, it waits, and the next press fires it at once',
    r.kept.join() === 'false,true' && r.fired.join() === 'true,false,true',
    JSON.stringify([r.kept, r.fired]),
  );
  check('charging takes nothing off its pace', r.shots === 5, `${r.shots} shots`);
  check('it cools down and loads the next slug', r.cold);
  check('a raider has to charge too', r.raider.join() === '1,true,false', JSON.stringify(r.raider));
  // only for the heaviest, one to a mech, and better on two of them
  const b = await page.evaluate(() => {
    const g = __g,
      out = {};
    out.arms = g.MINE.filter(k => ['RA', 'LA', 'LT', 'RT'].some(s => g.fits2(s, k).includes('litho')));
    out.light = out.arms.filter(k => g.KIND[k].t < 80);
    // the Black Rock has a rail of its own, and takes light guns
    out.all = g.MINE.filter(k => g.KIND[k].t >= 80 && !g.KIND[k].only).length;
    out.other = out.arms.filter(k => ['LA', 'LT', 'RT'].some(s => g.fits2(s, k).includes('litho')));
    out.rail = g.fits2('RA', 'brolga').includes('rail') && !g.WP.rail.charge;
    out.saltie = [g.unfit('saltie'), g.KIND.saltie.def.RA];
    // half a second of charging, and the heat of one shot
    const go = (k, v) => {
      g.toHangar();
      g.HG.kind = k;
      g.HG.lo[k] = { ...g.KIND[k].def, RA: 'litho', CM: 'none' };
      g.setMech();
      g.paintHangar();
      const m = g.me;
      m.wind = {};
      m.v = v;
      m.cd = {};
      m.off = m.heat = 0;
      g.fireW(m, 'litho', m.p.clone().setZ(-900), null, 1, 0, 'RA');
      return m.heat;
    };
    out.heat = go('python', 0) / go('greatwhite', 0);
    return out;
  });
  check(
    'a Litho-Strike is for mechs of 80 t and up, on the right arm only',
    !b.light.length && b.arms.length === b.all && !b.other.length && b.rail,
    JSON.stringify(b),
  );
  check('the Saltie comes with one and can carry it', b.saltie.join() === ',litho', b.saltie.join());
  check('it runs cooler on a Diamond Python', Math.abs(b.heat - 0.67) < 0.01, `${b.heat}`);
  check('no errors with a Litho-Strike', !errors.length, errors.join(' '));
  await page.close();
};

// the two heavy guns: one has to spin up, and the shell of the other goes off beside whoever it passes
const heavies = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(async () => {
    const g = __g,
      out = {},
      flies = (await import(`${location.origin}/src/menders.js`)).menders,
      go = (k, lo) => {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', ...lo };
        g.setMech();
        g.paintHangar();
        document.getElementById('go').click();
        g.S.next = 1e9;
        g.S.cock = false;
        for (let i = 0; i < 30; i++) g.step(1 / 60);
        return g.me;
      },
      total = m => Object.values(m.hp).reduce((a, n) => a + n, 0);
    // who can carry them, and where
    for (const w of ['rotary', 'burst'])
      out[w] = [
        g.MINE.filter(k => g.KIND[k].t < 55 && ['RA', 'LA'].some(s => g.fits2(s, k).includes(w))).length,
        g.fits2('RA', 'frilled').includes(w) && g.fits2('LA', 'frilled').includes(w),
        g.MINE.some(k => ['LT', 'RT'].some(s => g.fits2(s, k).includes(w))),
      ];
    // as many shots a second on a slow computer as on a fast one, and none before it is up to speed
    let m = go('frilled', { RA: 'rotary' });
    out.rate = [30, 60, 144].map(f => {
      m.works = {};
      m.cd.RA = 0;
      let first = 0;
      for (let i = 0; i < f * 3; i++) {
        g.btn.cannon = 1;
        m.heat = 0;
        g.step(1 / f);
        if (!first && m.works.RA.fired) first = (i + 1) / f;
      }
      const n = m.works.RA.fired,
        z = m.moulds.RA.by.rotor.rotation.z;
      g.btn.cannon = 0;
      g.step(1 / f);
      const turns = m.moulds.RA.by.rotor.rotation.z !== z;
      for (let i = 0; i < f * 5; i++) g.step(1 / f);
      return [
        n,
        first >= g.WP.rotary.spin && first < g.WP.rotary.spin + 0.1,
        turns,
        m.works.RA.k,
        m.works.RA.fired,
      ];
    });
    // the shell: straight at them, near them, and too far away
    m = go('frilled', { RA: 'burst' });
    const f = [-Math.sin(m.yaw), -Math.cos(m.yaw)],
      side = [Math.cos(m.yaw), -Math.sin(m.yaw)],
      e = g.send('koala', m.p.x + f[0] * 90, m.p.z + f[1] * 90);
    e.still = true;
    out.near = [0, 5, 11, 40].map(off => {
      Object.assign(e.hp, e.max);
      const at = e.hs.find(h => h.sec === 'CT').w.clone(),
        was = total(e);
      at.x += side[0] * off;
      at.z += side[1] * off;
      at.y += off / 3;
      m.cd.RA = 0;
      g.fireW(m, 'burst', at, e, 1, 0, 'RA');
      for (let i = 0; i < 100; i++) {
        e.v = 0;
        g.step(1 / 60);
      }
      return +(was - total(e)).toFixed(1);
    });
    out.gone = g.shots.length;
    out.own = total(m) === Object.values(m.max).reduce((a, n) => a + n, 0);
    // one shell in the middle of somebody's repair drones
    e.sl.LT = 'hornet';
    e.used = {};
    e.cd.LT = 0;
    g.fireW(e, 'hornet', m.hs[0].w, m, 1, 0, 'LT');
    for (let i = 0; i < 50; i++) g.step(1 / 60);
    const some = flies.filter(h => h.alive),
      h = some[2];
    m.cd.RA = 0;
    g.fireW(
      m,
      'burst',
      h.p.clone().addScaledVector(h.d, h.p.distanceTo(m.p) / g.WP.burst.v),
      null,
      1,
      0,
      'RA',
    );
    for (let i = 0; i < 40; i++) g.step(1 / 60);
    out.swarm = [some.length, flies.filter(h => h.alive).length];
    g.hurt(e, 'CT', 1e6);
    // raiders use both
    g.S.wave = 2;
    out.raiders = [
      ['koala', 'rotary'],
      ['cassowary', 'burst'],
    ].map(([k, w]) => {
      const o = g.send(k, m.p.x + f[0] * 120, m.p.z + f[1] * 120);
      o.sl = { RA: w, LA: 'none', LT: 'none' };
      o.cd.RA = 0;
      m.took = 0;
      let early = false;
      for (let i = 0; i < 60 * 20 && !(m.took > 20); i++) {
        Object.assign(m.hp, m.max);
        g.step(1 / 60);
        if (w === 'rotary' && o.works?.RA?.t === 0 && o.works.RA.k < 1) early = true;
      }
      g.hurt(o, 'CT', 1e6);
      return m.took > 5 && !early;
    });
    // on a left arm the belt is on the outside
    m = go('python', { LA: 'rotary', RA: 'rotary' });
    const x = s =>
      m.moulds[s].by.body.children.reduce(
        (a, q) => {
          q.geometry.computeBoundingBox();
          return [Math.min(a[0], q.geometry.boundingBox.min.x), Math.max(a[1], q.geometry.boundingBox.max.x)];
        },
        [0, 0],
      );
    out.sides = [x('LA'), x('RA')];
    return out;
  });
  check(
    'the Caliber-Storm and the Flak-Strike go on the arms of mechs of 55 t and up',
    r.rotary.join() === '0,true,false' && r.burst.join() === '0,true,false',
    JSON.stringify([r.rotary, r.burst]),
  );
  check(
    'a Caliber-Storm spins up, and then fires as fast on any computer',
    r.rate.every(([n, first]) => first && Math.abs(n - 34) <= 1),
    JSON.stringify(r.rate),
  );
  check(
    'its barrels run on, stop, and cool',
    r.rate.every(q => q[2] && q[3] === 0 && q[4] === 0),
    JSON.stringify(r.rate),
  );
  check(
    'the shell of a Flak-Strike hurts whoever it passes, less from further away',
    r.near[0] > 40 &&
      r.near[1] > 25 &&
      r.near[2] > 0 &&
      r.near[2] < r.near[1] &&
      r.near[3] === 0 &&
      !r.gone &&
      r.own,
    JSON.stringify([r.near, r.gone, r.own]),
  );
  check(
    'one shell clears most of a flight of drones',
    r.swarm[0] === 4 && r.swarm[1] <= 2,
    r.swarm.join(' to '),
  );
  check('raiders use both, and have to spin up too', r.raiders.join() === 'true,true', r.raiders.join());
  check(
    'a belt hangs on the outside of either arm',
    -r.sides[0][0] > r.sides[0][1] + 0.3 && r.sides[1][1] > 0.3 - r.sides[1][0],
    JSON.stringify(r.sides),
  );
  // how they load can be seen in the bay
  const b = await page.evaluate(() => {
    const g = __g,
      $ = id => document.getElementById(id);
    g.toHangar();
    g.HG.kind = 'frilled';
    g.HG.lo.frilled = { RA: 'burst', LA: 'rotary', LT: 'none', CM: 'none' };
    g.setMech();
    g.paintHangar();
    $('fit').click();
    for (let i = 0; i < 45; i++) g.step(0.04);
    $('mv').click();
    for (let i = 0; i < 3; i++) g.step(0.04);
    const names = [...$('moves').children].map(q => q.textContent).filter(n => /^Fire/.test(n)),
      G = g.B.m.moulds.RA.by,
      seen = new Set();
    [...$('moves').children].find(q => /Flak/.test(q.textContent)).click();
    for (let i = 0; i < 70; i++) {
      g.step(1 / 30);
      if (G.case.visible) seen.add('case');
      if (Math.abs(G.port.quaternion.z) > 0.5) seen.add('door');
      if (G.bolt.position.z > G.bolt.userData.home.z + 0.5) seen.add('bolt');
      if (G.barrel.position.z > G.barrel.userData.home.z + 0.2) seen.add('kick');
    }
    $('mv').click();
    return { names, seen: [...seen].sort().join() };
  });
  check(
    'the bay shows how a Flak-Strike loads',
    b.names.join() === 'Fire: Flak-Strike,Fire: Caliber-Storm' && b.seen === 'bolt,case,door,kick',
    JSON.stringify(b),
  );
  check('no errors with the heavy guns', !errors.length, errors.join(' '));
  await page.close();
};

// the two pulse lasers: two beams to a shot, the second where you aim by then
const pulses = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      go = (k, lo) => {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', ...lo };
        g.setMech();
        g.paintHangar();
        document.getElementById('go').click();
        g.S.next = 1e9;
        g.S.cock = false;
        for (let i = 0; i < 30; i++) g.step(1 / 60);
        return g.me;
      },
      total = m => Object.values(m.hp).reduce((a, n) => a + n, 0),
      light = g.MINE.filter(k => g.KIND[k].t < 55);
    out.fits = [
      g.MINE.every(k => g.fits2('LT', k).includes('micron') && !g.fits2('LT', k).includes('dual')),
      light.every(k =>
        ['RA', 'LA'].every(s => g.fits2(s, k).includes('micron') && !g.fits2(s, k).includes('dual')),
      ),
      g.fits2('RA', 'frilled').includes('dual') && g.fits2('LA', 'frilled').includes('dual'),
    ];
    out.hit = {};
    for (const w of ['micron', 'dual']) {
      const m = go('frilled', { RA: w }),
        f = [-Math.sin(m.yaw), -Math.cos(m.yaw)],
        side = [Math.cos(m.yaw), -Math.sin(m.yaw)],
        e = g.send('koala', m.p.x + f[0] * 90, m.p.z + f[1] * 90),
        chest = () => e.hs.find(h => h.sec === 'CT').w.clone(),
        // one shot, with the aim `off` metres to the side for the second beam. stop: what happens in between
        shot = (frames, off = 0, stop) => {
          Object.assign(e.hp, e.max);
          m.heat = m.cd.RA = 0;
          m.off = 0;
          const at = chest(),
            was = total(e);
          g.fireW(m, w, at, e, 1, 0, 'RA');
          const one = was - total(e),
            { heat } = m;
          at.x += side[0] * off;
          at.z += side[1] * off;
          stop?.(m);
          for (let i = 0; i < frames; i++) {
            e.v = 0;
            g.step(1 / frames);
          }
          return [one, was - total(e), heat].map(n => +n.toFixed(1));
        };
      e.still = true;
      const slow = shot(20),
        quick = shot(144),
        missed = shot(60, 60),
        shut = shot(60, 0, m => (m.off = 2));
      m.off = 0;
      // it kicks, glows and lets out its heat
      m.heat = m.cd.RA = 0;
      const G = m.moulds.RA.by,
        seen = new Set();
      g.fireW(m, w, chest(), e, 1, 0, 'RA');
      for (let i = 0; i < 60 * 6; i++) {
        g.step(1 / 60);
        const t = i / 60;
        if (t < 0.1 && G.barrel.position.z > G.barrel.userData.home.z + 0.05) seen.add('kick');
        if (t < 0.1 && G.lens1.children.some(q => q.userData.cold && q.material !== q.userData.cold))
          seen.add('lens1');
        if (G.lens2?.children.some(q => q.userData.cold && q.material !== q.userData.cold)) seen.add('lens2');
        if (Math.abs(G.vent1.quaternion.z) > 0.3) seen.add('vents');
        if (G.ring && Math.abs(G.ring.rotation.z) > 0.5) seen.add('ring');
      }
      const rest = [...G.lens1.children].every(q => !q.userData.cold || q.material === q.userData.cold);
      out.hit[w] = { slow, quick, missed, shut, seen: [...seen].sort().join(), rest, D: g.WP[w] };
      g.hurt(e, 'CT', 1e6);
    }
    // on a shoulder, and in the hands of raiders
    let m = go('frilled', { LT: 'micron' });
    out.shoulder = !!m.moulds.LT && m.moulds.LT.w === 'micron';
    g.S.wave = 2;
    const f = [-Math.sin(m.yaw), -Math.cos(m.yaw)];
    out.raiders = [
      ['kookaburra', 'micron'],
      ['koala', 'dual'],
    ].map(([k, w]) => {
      const o = g.send(k, m.p.x + f[0] * 120, m.p.z + f[1] * 120);
      o.sl = { RA: w, LA: 'none', LT: 'none' };
      o.cd.RA = 0;
      m.took = 0;
      let both = false;
      for (let i = 0; i < 60 * 20; i++) {
        Object.assign(m.hp, m.max);
        g.step(1 / 60);
        if (o.pulses?.length) both = true;
      }
      g.hurt(o, 'CT', 1e6);
      return both && m.took > 5;
    });
    return out;
  });
  check(
    'a Micron-Pulse goes on anybody, and a Dual-Pulse on the arms of mechs of 55 t and up',
    r.fits.every(Boolean),
    r.fits.join(),
  );
  for (const [w, q] of Object.entries(r.hit)) {
    const { dmg, heat, n } = q.D,
      near = (a, b) => Math.abs(a - b) < 0.6;
    check(
      `a ${n} fires two beams, on a slow computer too, for the heat of one shot`,
      [q.slow, q.quick].every(l => near(l[0], dmg) && near(l[1], 2 * dmg) && near(l[2], heat)),
      JSON.stringify([q.slow, q.quick]),
    );
    check(
      `the second beam of a ${n} goes where you aim by then, and nowhere once you are shut down`,
      near(q.missed[1], dmg) && near(q.shut[1], dmg),
      JSON.stringify([q.missed, q.shut]),
    );
    check(
      `a ${n} kicks, glows, opens its vents and cools`,
      q.seen === (w === 'dual' ? 'kick,lens1,lens2,vents' : 'kick,lens1,ring,vents') && q.rest,
      JSON.stringify([q.seen, q.rest]),
    );
  }
  check(
    'a Micron-Pulse goes on a shoulder, and raiders use both',
    r.shoulder && r.raiders.every(Boolean),
    JSON.stringify([r.shoulder, r.raiders]),
  );
  const names = await page.evaluate(() => {
    const g = __g,
      $ = id => document.getElementById(id);
    g.toHangar();
    g.HG.kind = 'frilled';
    g.HG.lo.frilled = { RA: 'dual', LA: 'micron', LT: 'none', CM: 'none' };
    g.setMech();
    g.paintHangar();
    $('fit').click();
    for (let i = 0; i < 45; i++) g.step(0.04);
    $('mv').click();
    for (let i = 0; i < 3; i++) g.step(0.04);
    const out = [...$('moves').children].map(q => q.textContent).filter(n => /^Fire/.test(n)),
      G = g.B.m.moulds.RA.by;
    [...$('moves').children].find(q => /Dual/.test(q.textContent)).click();
    let up = 0;
    for (let i = 0; i < 30 * 6; i++) {
      g.step(1 / 30);
      up = Math.max(up, G.core.position.y - G.core.userData.home.y);
    }
    $('mv').click();
    return [...out, up > 0.03];
  });
  check(
    'the bay shows the crystal core of a pulse laser',
    names.join() === 'Fire: Dual-Pulse,Fire: Micron-Pulse,true',
    names.join(),
  );
  check('no errors with the pulse lasers', !errors.length, errors.join(' '));
  await page.close();
};

// the rocket launcher: a dozen, one after the other, that fly where you aim
const rockets = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      go = (k, lo) => {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', ...lo };
        g.setMech();
        g.paintHangar();
        document.getElementById('go').click();
        g.S.next = 1e9;
        g.S.cock = false;
        for (let i = 0; i < 30; i++) g.step(1 / 60);
        return g.me;
      },
      hold = (s, f = 60, on = 1) => {
        for (let i = 0; i < s * f; i++) {
          g.btn.cannon = on;
          g.step(1 / f);
        }
        g.btn.cannon = 0;
      },
      total = m => Object.values(m.hp).reduce((a, n) => a + n, 0),
      W = g.WP.typhoon;
    out.fits = [
      g.MINE.every(k => g.fits2('RA', k).includes('typhoon') === (g.KIND[k].t >= 55 && !g.KIND[k].only)),
      g.MINE.some(k => g.fits2('LT', k).includes('typhoon')),
    ];
    let m = go('frilled', { RA: 'typhoon' });
    // a full load, on a slow computer and on a fast one
    out.volley = [30, 144].map(f => {
      m.works = {};
      m.heat = m.cd.RA = 0;
      g.msl.length = 0;
      let n = 0,
        first = 0,
        last = 0;
      for (let i = 0; i < f * 3; i++) {
        g.btn.cannon = 1;
        const was = m.works.RA?.fired ?? 0;
        g.step(1 / f);
        const now = m.works.RA.fired;
        if (now > was) {
          n += now - was;
          first ||= i / f;
          last = i / f;
        }
      }
      g.btn.cannon = 0;
      return [n, +first.toFixed(2), +(last - first).toFixed(2), m.works.RA.dry, m.works.RA.left];
    });
    // nothing more until it is full again, with the doors shut
    out.doors = [m.works.RA.k, m.moulds.RA.by.rocket5.visible];
    let wait = 3;
    while (m.works.RA.dry && wait < 20) {
      hold(0.1, 60, 0);
      wait += 0.1;
    }
    out.full = [+wait.toFixed(1), m.works.RA.left];
    // let go early, keep the rest, and it fills up again by and by
    hold(0.6);
    const kept = m.works.RA.left;
    hold(1, 60, 0);
    const still = m.works.RA.left;
    hold(9, 60, 0);
    out.kept = [kept, still, m.works.RA.left];
    // rockets fly to where you aim by then
    const f = [-Math.sin(m.yaw), -Math.cos(m.yaw)],
      side = [Math.cos(m.yaw), -Math.sin(m.yaw)],
      e = g.send('koala', m.p.x + f[0] * 180, m.p.z + f[1] * 180),
      chest = () => e.hs.find(h => h.sec === 'CT').w.clone(),
      one = (from, to) => {
        Object.assign(e.hp, e.max);
        m.works = {};
        m.cd.RA = 0;
        const at = chest(),
          was = total(e);
        at.x += side[0] * from;
        at.z += side[1] * from;
        g.fireW(m, 'typhoon', at, e, 1, 0, 'RA');
        at.x += side[0] * (to - from);
        at.z += side[1] * (to - from);
        for (let i = 0; i < 240 && g.msl.length; i++) {
          e.v = 0;
          g.step(1 / 60);
        }
        return +(was - total(e)).toFixed(1);
      };
    e.still = true;
    e.cm = 'none';
    out.aim = [one(0, 0), one(35, 0), one(0, 60)];
    // somebody beside whoever is hit gets some of it
    const by = g.send('magpie', e.p.x + side[0] * 7, e.p.z + side[1] * 7);
    by.still = true;
    by.p.x = e.p.x + side[0] * 7;
    by.p.z = e.p.z + side[1] * 7;
    g.step(1 / 60);
    Object.assign(by.hp, by.max);
    one(0, 0);
    out.beside = +(total({ hp: by.max }) - total(by)).toFixed(1);
    out.own = total(m) === total({ hp: m.max });
    g.hurt(by, 'CT', 1e6);
    g.hurt(e, 'CT', 1e6);
    // a raider with one
    g.S.wave = 2;
    const o = g.send('cassowary', m.p.x + f[0] * 130, m.p.z + f[1] * 130);
    o.sl = { RA: 'typhoon', LA: 'none', LT: 'none' };
    o.cd.RA = 0;
    m.took = 0;
    let dry = false;
    for (let i = 0; i < 60 * 25; i++) {
      Object.assign(m.hp, m.max);
      g.step(1 / 60);
      dry ||= !!o.works?.RA?.dry;
    }
    out.raider = [+m.took.toFixed(0), dry];
    g.hurt(o, 'CT', 1e6);
    // on a left arm its lenses are on the outside
    m = go('python', { LA: 'typhoon', RA: 'typhoon' });
    const x = s =>
      m.moulds[s].by.body.children.reduce(
        (a, q) => {
          q.geometry.computeBoundingBox();
          return [Math.min(a[0], q.geometry.boundingBox.min.x), Math.max(a[1], q.geometry.boundingBox.max.x)];
        },
        [0, 0],
      );
    out.sides = [x('LA'), x('RA')];
    return { ...out, W };
  });
  check('a Typhoon goes on the arms of mechs of 55 t and up', r.fits.join() === 'true,false', r.fits.join());
  check(
    'it opens its doors and fires twelve rockets, as fast on any computer',
    r.volley.every(
      ([n, first, long, dry, left]) =>
        n === 12 &&
        first >= r.W.spin - 0.05 &&
        first < 0.4 &&
        Math.abs(long - 11 * r.W.gap) < 0.1 &&
        dry &&
        !left,
    ),
    JSON.stringify(r.volley),
  );
  check(
    'then its doors shut until all twelve are loaded',
    r.doors.join() === '0,false' && Math.abs(r.full[0] - r.W.cd) < 0.7 && r.full[1] === 12,
    JSON.stringify([r.doors, r.full]),
  );
  check(
    'let go early and you keep the rest, and it fills up by itself',
    r.kept[0] > 5 && r.kept[0] < 11 && r.kept[1] === r.kept[0] && r.kept[2] === 12,
    r.kept.join(),
  );
  check(
    'a rocket swings round to where you aim by then, and follows nobody',
    r.aim[0] >= r.W.dmg && r.aim[1] >= r.W.dmg && r.aim[2] < r.W.dmg,
    r.aim.join(),
  );
  check(
    'its blast hurts whoever stands beside them, and not you',
    r.beside > 0 && r.beside <= r.W.dmg / 2 && r.own,
    JSON.stringify([r.beside, r.own]),
  );
  check('a raider fires a full load and loads again', r.raider[0] > 5 && r.raider[1], r.raider.join());
  check(
    'its lenses are on the outside of either arm',
    -r.sides[0][0] > r.sides[0][1] + 0.05 && r.sides[1][1] > 0.05 - r.sides[1][0],
    JSON.stringify(r.sides),
  );
  const b = await page.evaluate(() => {
    const g = __g,
      $ = id => document.getElementById(id);
    g.toHangar();
    g.HG.kind = 'frilled';
    g.HG.lo.frilled = { RA: 'typhoon', LA: 'none', LT: 'none', CM: 'none' };
    g.setMech();
    g.paintHangar();
    $('fit').click();
    for (let i = 0; i < 45; i++) g.step(0.04);
    $('mv').click();
    for (let i = 0; i < 3; i++) g.step(0.04);
    const go = [...$('moves').children].find(q => /Typhoon/.test(q.textContent)),
      G = g.B.m.moulds.RA.by,
      seen = new Set();
    go.click();
    for (let i = 0; i < 30 * 8; i++) {
      g.step(1 / 30);
      if (G.door2.rotation.x > 2.5) seen.add('doors');
      if (!G.rocket12.visible) seen.add('empty');
      if (Math.abs(G.hatch.quaternion.z) > 0.5) seen.add('hatch');
      if (G.spare2.visible && Math.abs(G.rack.position.x - G.rack.userData.home.x) > 0.6) seen.add('tray');
      if (Math.abs(G.vent1.rotation.x) > 0.8) seen.add('louvres');
    }
    $('mv').click();
    return [go.textContent, [...seen].sort().join()];
  });
  check(
    'the bay shows how a Typhoon fires and loads',
    b[0] === 'Fire: Typhoon' && b[1] === 'doors,empty,hatch,louvres,tray',
    JSON.stringify(b),
  );
  check('no errors with the Typhoon', !errors.length, errors.join(' '));
  await page.close();
};

// the flamethrower
const flamer = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      go = (k, lo) => {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', ...lo };
        g.setMech();
        g.paintHangar();
        document.getElementById('go').click();
        g.S.next = 1e9;
        g.S.cock = false;
        for (let i = 0; i < 30; i++) g.step(1 / 60);
        return g.me;
      },
      total = m => Object.values(m.hp).reduce((a, n) => a + n, 0),
      W = g.WP.furnace;
    out.fits = [
      g.MINE.every(k => !!g.KIND[k].only || g.fits2('RA', k).includes('furnace')),
      g.MINE.some(k => g.fits2('LT', k).includes('furnace')),
    ];
    let m = go('dingo2', { RA: 'furnace' });
    const f = [-Math.sin(m.yaw), -Math.cos(m.yaw)],
      e = g.send('koala', m.p.x + f[0] * 26, m.p.z + f[1] * 26);
    e.still = true;
    e.cm = 'none';
    // so many seconds of flame at somebody so far away, on a slow computer or a fast one
    const burn = (far, s, fps = 60) => {
      e.p.x = m.p.x + f[0] * far;
      e.p.z = m.p.z + f[1] * far;
      g.step(1 / 60);
      Object.assign(e.hp, e.max);
      e.heat = e.off = m.heat = m.cd.RA = 0;
      m.works = {};
      g.flames.length = 0;
      let most = 0,
        off = 0,
        shot = 0;
      for (let i = 0; i < s * fps; i++) {
        e.v = 0;
        const at = e.hs.find(h => h.sec === 'CT').w.clone();
        if (g.fireW(m, 'furnace', at, e, 1, 0, 'RA')) shot++;
        g.step(1 / fps);
        most = Math.max(most, e.heat);
        if (e.off > 0 && !off) off = i / fps;
      }
      return {
        hurt: +(total({ hp: e.max }) - total(e)).toFixed(1),
        most: +most.toFixed(0),
        off: +off.toFixed(1),
        own: +m.heat.toFixed(0),
        shot,
      };
    };
    out.near = burn(26, 2);
    out.slow = burn(26, 2, 30);
    out.far = burn(70, 2);
    out.long = burn(26, 12);
    const glow = m.works.RA.glow;
    for (let i = 0; i < 60 * 4; i++) g.step(1 / 60);
    out.glow = [glow, m.works.RA.glow, m.works.RA.lit];
    g.hurt(e, 'CT', 1e6);
    // theirs heats you up, but can't shut you down by itself
    const o = g.send('dingo', m.p.x + f[0] * 25, m.p.z + f[1] * 25);
    o.still = true;
    o.p.x = m.p.x + f[0] * 25;
    o.p.z = m.p.z + f[1] * 25;
    m.heat = 90;
    m.off = 0;
    let top = 0,
      off = 0;
    for (let i = 0; i < 60 * 6; i++) {
      o.cd.RA = o.heat = 0;
      Object.assign(m.hp, m.max);
      o.sl.RA = 'furnace';
      g.fireW(o, 'furnace', m.hs[0].w.clone(), m, 1, 0, 'RA');
      g.step(1 / 60);
      top = Math.max(top, m.heat);
      off = Math.max(off, m.off || 0);
    }
    out.you = [+top.toFixed(0), off];
    g.hurt(o, 'CT', 1e6);
    // a tree catches fire
    const t = g.trees
      .filter(t => t.h && !t.down && !t.burnt)
      .sort((a, b) => Math.hypot(a.x - m.p.x, a.z - m.p.z) - Math.hypot(b.x - m.p.x, b.z - m.p.z))[0];
    m.p.x = t.x + 18;
    m.p.z = t.z;
    m.heat = 0;
    for (let i = 0; i < 20; i++) g.step(1 / 60);
    const at = m.p.clone().set(t.x, t.y + 3, t.z);
    for (let i = 0; i < 120 && t.fire == null && !t.burnt; i++) {
      m.heat = 0;
      g.fireW(m, 'furnace', at, null, 1, 0, 'RA');
      g.step(1 / 60);
    }
    out.tree = t.fire != null || !!t.burnt;
    return { ...out, W };
  });
  check(
    'a Furnace goes on either arm of any mech but the Black Rock',
    r.fits.join() === 'true,false',
    r.fits.join(),
  );
  check(
    'its flames burn whoever stands near, the same on any computer, and reach no further than 45 metres',
    r.near.hurt > 20 && Math.abs(r.near.hurt - r.slow.hurt) < r.near.hurt * 0.2 && r.far.hurt === 0,
    JSON.stringify([r.near, r.slow, r.far]),
  );
  check(
    'they shut down whoever stays in them, and heat you up as well',
    r.long.off > 2 && r.long.off < 6 && r.near.most > 10 && r.near.own > 5,
    JSON.stringify(r.long),
  );
  check(
    'its nozzle glows, and cools down again',
    r.glow[0] > 0.5 && r.glow[1] === 0 && r.glow[2] === 0,
    r.glow.join(),
  );
  check(
    "a raider's flames can't shut you down by themselves",
    r.you[0] >= 95 && r.you[0] < 100 && !r.you[1],
    r.you.join(),
  );
  check('they set trees alight', r.tree);
  const b = await page.evaluate(() => {
    const g = __g,
      $ = id => document.getElementById(id);
    g.toHangar();
    g.HG.kind = 'dingo2';
    g.HG.lo.dingo2 = { RA: 'furnace', LA: 'none', LT: 'none', CM: 'none' };
    g.setMech();
    g.paintHangar();
    $('fit').click();
    for (let i = 0; i < 45; i++) g.step(0.04);
    $('mv').click();
    for (let i = 0; i < 3; i++) g.step(0.04);
    const go = [...$('moves').children].find(q => /Furnace/.test(q.textContent)),
      G = g.B.m.moulds.RA.by,
      seen = new Set();
    go.click();
    for (let i = 0; i < 30 * 9; i++) {
      g.step(1 / 30);
      if (G.barrel.position.distanceTo(G.barrel.userData.home) > 0.02) seen.add('kick');
      if (Math.abs(G.vent2.quaternion.x) > 0.6) seen.add('vents');
      if (G.tank1.position.distanceTo(G.tank1.userData.home) > 0.5) seen.add('tanks');
      if (Math.abs(G.cover.rotation.x) > 1) seen.add('cover');
    }
    $('mv').click();
    return [go.textContent, [...seen].sort().join()];
  });
  check(
    'the bay shows how a Furnace burns and is filled up',
    b[0] === 'Fire: Furnace' && b[1] === 'cover,kick,tanks,vents',
    JSON.stringify(b),
  );
  check('no errors with the Furnace', !errors.length, errors.join(' '));
  await page.close();
};

// the ordinary rail cannon has a model of its own, which kicks and glows
const etch = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      go = (k, lo) => {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', ...lo };
        g.setMech();
        g.paintHangar();
        document.getElementById('go').click();
        g.S.next = 1e9;
        g.S.cock = false;
        for (let i = 0; i < 30; i++) g.step(1 / 60);
        return g.me;
      },
      shot = (w, sl) => {
        const m = go('wombat', { [sl]: w }),
          G = m.moulds[sl],
          { barrel, vent1, coil1, coil3 } = G.by,
          lit = o => o.children.filter(q => q.userData.coil && q.material !== q.userData.cold).length,
          z = barrel.position.z;
        let kick = 0,
          open = 0;
        g.fireW(m, w, m.p.clone().add({ x: 0, y: 5, z: -300 }), null, 1, 0, sl);
        g.step(1 / 60);
        const hot = [lit(coil1), lit(coil3)];
        let late = null;
        for (let i = 0; i < 60 * 4; i++) {
          g.step(1 / 60);
          kick = Math.max(kick, barrel.position.z - z);
          open = Math.max(open, Math.abs(vent1.quaternion.x));
          if (i === 90) late = [lit(coil1) > 0, lit(coil3) > 0];
        }
        return {
          kick: +kick.toFixed(2),
          back: Math.abs(barrel.position.z - z) < 0.002,
          open: open > 0.3 && Math.abs(vent1.quaternion.x) < 0.01,
          hot: hot[0] > 0 && hot[1] > 0,
          late,
          cold: lit(coil1) + lit(coil3),
          side: Math.sign(G.by.coil1.position.x) || 0,
        };
      };
    out.right = shot('rail', 'RA');
    out.left = shot('rail', 'LA');
    out.rare = shot('dropbear', 'RA');
    out.same = [g.WP.rail.t, g.WP.rail.dmg, g.WP.rail.cd, g.WP.rail.slots];
    return out;
  });
  for (const k of ['right', 'left', 'rare'])
    check(
      `a rail cannon kicks, glows and cools: ${k}`,
      r[k].kick > 0.1 &&
        r[k].back &&
        r[k].open &&
        r[k].hot &&
        r[k].late.join() === 'true,false' &&
        !r[k].cold,
      JSON.stringify(r[k]),
    );
  check('it is as heavy and as strong as before', r.same.join() === '15,90,4.5,4', r.same.join());
  const b = await page.evaluate(() => {
    const g = __g,
      $ = i => document.getElementById(i);
    g.toHangar();
    g.HG.kind = 'wombat';
    g.HG.lo.wombat = { RA: 'rail', LA: 'none', LT: 'none', RT: 'none', CM: 'none' };
    g.setMech();
    g.paintHangar();
    $('fit').click();
    for (let i = 0; i < 45; i++) g.step(0.04);
    $('mv').click();
    for (let i = 0; i < 3; i++) g.step(0.04);
    const go = [...$('moves').children].find(q => /rail/i.test(q.textContent)),
      G = g.B.m.moulds.RA.by,
      seen = new Set();
    go.click();
    for (let i = 0; i < 30 * 5; i++) {
      g.step(1 / 30);
      if (Math.abs(G.hatch.quaternion.x) > 0.3) seen.add('hatch');
      if (G.slug.position.distanceTo(G.slug.userData.home) > 0.3) seen.add('slug');
    }
    $('mv').click();
    return [go.textContent, [...seen].sort().join()];
  });
  check('the bay shows how it loads', b[1] === 'hatch,slug', JSON.stringify(b));
  // taken apart in the bay, and from outside right after a shot
  await page.evaluate(() => {
    for (let i = 0; i < 40; i++) __g.step(0.04);
    __g.draw();
  });
  await page.screenshot({ path: new URL('etch-bay.png', shots).pathname });
  await page.evaluate(() => {
    const g = __g;
    g.toHangar();
    g.HG.lo.wombat = { RA: 'rail', LA: 'llaser', LT: 'none', RT: 'none', CM: 'flare' };
    g.setMech();
    document.getElementById('go').click();
    g.S.next = 1e9;
    g.S.cock = false;
    for (let i = 0; i < 30; i++) g.step(1 / 30);
    g.fireW(g.me, 'rail', g.me.p.clone().add({ x: 0, y: 5, z: -300 }), null, 1, 0, 'RA');
    for (let i = 0; i < 24; i++) g.step(1 / 60);
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    if (__g.game.paused) document.getElementById('pause').click();
    __g.step(1 / 60);
    __g.draw();
  });
  await page.screenshot({ path: new URL('etch.png', shots).pathname });
  check('no errors with the rail cannon', !errors.length, errors.join(' '));
  await page.close();
};

// the five plain guns have models of their own: they kick, break open, or rise and empty their tubes, and come to rest again
const workhorses = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      go = (k, lo) => {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', ...lo };
        g.setMech();
        g.paintHangar();
        document.getElementById('go').click();
        g.S.next = 1e9;
        g.S.cock = false;
        for (let i = 0; i < 30; i++) g.step(1 / 60);
        return g.me;
      },
      // where every part of it is, and whether it is there
      pose = by =>
        Object.entries(by).map(([n, o]) => [
          n,
          [...o.position.toArray(), ...o.quaternion.toArray()],
          o.visible,
        ]),
      // the gun turns its drum and looks about with its eye, so those may be anywhere
      differs = (a, b) =>
        a
          .filter(
            ([n, p, on], i) =>
              !['drum', 'eye'].includes(n) &&
              (on !== b[i][2] || (on && p.some((v, j) => Math.abs(v - b[i][1][j]) > 0.004))),
          )
          .map(([n]) => n),
      shot = (w, sl) => {
        const m = go('lorikeet', { [sl]: w }),
          G = m.moulds?.[sl];
        if (!G) return { none: Object.keys(m.moulds ?? {}).join() };
        const D = g.WP[w],
          rest = pose(G.by),
          moved = new Set(),
          rockets = Object.keys(G.by).filter(n => n.startsWith('rocket')),
          was = g.msl?.length;
        g.fireW(m, w, m.p.clone().add({ x: 0, y: 5, z: -300 }), null, 1, 0, sl);
        const cd = m.cd[sl],
          mouths = g.msl
            ? new Set(
                g.msl.slice(was).map(q =>
                  q.o
                    .toArray()
                    .map(v => v.toFixed(2))
                    .join(),
                ),
              ).size
            : 0;
        let left = rockets.length,
          full = 0,
          up = g.msl ? Math.min(...g.msl.slice(was).map(q => q.d.y)) : 0,
          t = 0,
          still = null;
        for (; t < cd + 1.5; t += 1 / 60) {
          g.step(1 / 60);
          for (const n of differs(pose(G.by), rest)) moved.add(n);
          if (rockets.length) {
            const n = rockets.filter(q => G.by[q].visible).length;
            left = Math.min(left, n);
            full = Math.max(full, n / rockets.length);
          }
          // the last look before it can fire again
          if (still === null && m.cd[sl] <= 1 / 60) still = differs(pose(G.by), rest);
        }
        return {
          cd: D.cd,
          moved: [...moved].sort().join(),
          still,
          rest: differs(pose(G.by), rest),
          left,
          full,
          up,
          mouths,
        };
      };
    for (const [w, ...at] of [
      ['cannon', 'RA', 'LA'],
      ['longarm', 'RA'],
      ['mg', 'RA', 'LA', 'LT'],
      ['rivet', 'LT'],
      ['flak', 'RA', 'LA'],
      ['blunder', 'RA'],
      ['missile', 'LT', 'RT'],
      ['bullant', 'LT'],
      ['swarm', 'LT', 'RT'],
      ['southerly', 'LT'],
    ])
      for (const sl of at) out[`${w} ${sl}`] = shot(w, sl);
    return out;
  });
  const kick = {
    cannon: 'barrel',
    longarm: 'barrel',
    mg: 'barrel1',
    rivet: 'barrel1',
    flak: 'break',
    blunder: 'break',
  };
  for (const [k, v] of Object.entries(r)) {
    const w = k.split(' ')[0],
      moved = v.moved?.split(',') ?? [];
    check(
      `it moves when it fires and comes to rest: ${k}`,
      !v.none &&
        !v.rest?.length &&
        (kick[w]
          ? moved.includes(kick[w])
          : // one opens its flaps, the other its lid, and only that one fires straight up
            moved.includes(/swarm|southerly/.test(w) ? 'lid' : 'flap1') &&
            v.up > 0.9 === /swarm|southerly/.test(w) &&
            v.left === 0 &&
            v.full > 0.6 &&
            v.mouths > 1 &&
            !v.still.some(n => n.startsWith('rocket'))) &&
        (!/flak|blunder/.test(w) || !v.still.length),
      JSON.stringify(v),
    );
  }
  // all of them in one fight, right after they fired
  await page.evaluate(() => {
    const g = __g;
    g.toHangar();
    g.HG.kind = 'kangaroo';
    g.HG.lo.kangaroo = { RA: 'flak', LA: 'cannon', LT: 'swarm', RT: 'missile', CM: 'none' };
    g.setMech();
    document.getElementById('go').click();
    g.S.next = 1e9;
    g.S.cock = false;
    for (let i = 0; i < 30; i++) g.step(1 / 30);
    const at = g.me.p.clone().add({ x: 0, y: 5, z: -300 });
    for (const [w, sl] of [
      ['cannon', 'LA'],
      ['flak', 'RA'],
      ['swarm', 'LT'],
      ['missile', 'RT'],
    ])
      g.fireW(g.me, w, at, null, 1, 0, sl);
    for (let i = 0; i < 30; i++) g.step(1 / 60);
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    if (__g.game.paused) document.getElementById('pause').click();
    __g.step(1 / 60);
    __g.draw();
  });
  await page.screenshot({ path: new URL('workhorses.png', shots).pathname });
  // in the bay you see each one being loaded, and it stops when it is full
  const b = await page.evaluate(() => {
    const g = __g,
      $ = i => document.getElementById(i),
      out = {};
    for (const [w, sl] of [
      ['cannon', 'RA'],
      ['mg', 'RA'],
      ['flak', 'RA'],
      ['missile', 'LT'],
      ['swarm', 'LT'],
    ]) {
      g.toHangar();
      g.HG.kind = 'lorikeet';
      g.HG.lo.lorikeet = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', [sl]: w };
      g.setMech();
      g.paintHangar();
      $('fit').click();
      for (let i = 0; i < 45; i++) g.step(0.04);
      $('mv').click();
      for (let i = 0; i < 3; i++) g.step(0.04);
      const go = [...$('moves').children].find(q =>
          q.textContent.toLowerCase().endsWith(g.WP[w].n.toLowerCase()),
        ),
        G = g.B.m.moulds[sl].by,
        seen = new Set();
      go?.click();
      for (let i = 0; i < 30 * 6; i++) {
        g.step(1 / 30);
        for (const [n, o] of Object.entries(G))
          if (o.visible && (o.position.distanceTo(o.userData.home) > 0.25 || Math.abs(o.quaternion.w) < 0.8))
            seen.add(n.replace(/\d+$/, ''));
      }
      out[w] = go ? [...seen].sort().join() : [...$('moves').children].map(q => q.textContent).join('/');
      $('mv').click();
      $('fit').click();
    }
    return out;
  });
  const loads = { cannon: 'row', mg: 'lid', flak: 'latch', missile: 'rocket', swarm: 'lid' };
  for (const [w, part] of Object.entries(loads))
    check(`the bay shows how it is loaded: ${w}`, b[w].split(',').includes(part), b[w]);
  check('no errors with the plain guns', !errors.length, errors.join(' '));
  await page.close();
};

// what is bolted on a shoulder stands on the mech, whatever its shape
const seats = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(async () => {
    const { model } = await import('/src/model.js');
    const g = __g,
      bad = [];
    let n = 0;
    for (const k of g.MINE)
      for (const w of ['mg', 'hornet', 'missile', 'swarm']) {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: 'none', LA: 'none', LT: w, RT: 'none', CM: 'ams' };
        // a second one on the other side must not get in the way either
        if (w === 'swarm' && g.KIND[k].slots?.includes('RT')) g.HG.lo[k].RT = w;
        g.setMech();
        const m = g.me;
        m.root.updateMatrixWorld(true);
        // where others have a shoulder, the Black Rock has its tail
        for (const mount of g.KIND[k].spine ? [m.cmg] : [m.pods.LT.g, m.cmg]) {
          n++;
          const back = m.torso.matrixWorld.clone().invert(),
            points = (o, out, but) => {
              if (!o.visible || o === but) return out;
              const P = o.isMesh && o.geometry.attributes.position;
              if (P) {
                const M = back.clone().multiply(o.matrixWorld),
                  I = o.geometry.index;
                for (let i = 0; i < (I ?? P).count; i++)
                  out.push(
                    m.p
                      .clone()
                      .fromBufferAttribute(P, I ? I.getX(i) : i)
                      .applyMatrix4(M),
                  );
              }
              for (const c of o.children) points(c, out, but);
              return out;
            },
            foot = Math.min(...points(mount, []).map(v => v.y)),
            // its hull is no part of what turns
            T = points(g.KIND[k].spine ? m.root : m.torso, [], mount),
            { x, z } = g.KIND[k].spine
              ? mount.getWorldPosition(m.p.clone()).applyMatrix4(back)
              : mount.position;
          // the highest armour under the middle of it, or close by
          let top = -Infinity;
          for (const [dx, dz] of [
            [0, 0],
            [0.5, 0],
            [-0.5, 0],
            [0, 0.5],
            [0, -0.5],
          ])
            for (let i = 0; i < T.length; i += 3) {
              const [a, b, c] = [T[i], T[i + 1], T[i + 2]],
                area = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
              if (Math.abs(area) < 1e-9) continue;
              const u = ((b.z - c.z) * (x + dx - c.x) + (c.x - b.x) * (z + dz - c.z)) / area,
                v = ((c.z - a.z) * (x + dx - c.x) + (a.x - c.x) * (z + dz - c.z)) / area;
              if (u >= 0 && v >= 0 && u + v <= 1) top = Math.max(top, u * a.y + v * b.y + (1 - u - v) * c.y);
            }
          // some launch missiles from a rack of their own, and carry nothing up here
          if (foot === Infinity && /missile|swarm/.test(w) && model(k).joints.rack) continue;
          if (!(foot < top)) bad.push(`${k} ${mount === m.cmg ? 'ams' : w} ${(foot - top).toFixed(2)}`);
          // and nothing of the mech comes up through the tubes of a storm, but perhaps an aerial
          if (w !== 'swarm' || mount === m.cmg) continue;
          const tubes = model('swarm').joints.tubes.map(q =>
              m.pods.LT.g.children
                .find(o => o.userData.moulds)
                .localToWorld(m.p.clone().fromArray(q))
                .applyMatrix4(back),
            ),
            blocked = tubes.filter(q => {
              for (let i = 0; i < T.length; i += 3) {
                const [a, b, c] = [T[i], T[i + 1], T[i + 2]],
                  area = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
                if (Math.abs(area) < 1e-9) continue;
                const u = ((b.z - c.z) * (q.x - c.x) + (c.x - b.x) * (q.z - c.z)) / area,
                  v = ((c.z - a.z) * (q.x - c.x) + (a.x - c.x) * (q.z - c.z)) / area;
                if (u >= 0 && v >= 0 && u + v <= 1 && u * a.y + v * b.y + (1 - u - v) * c.y > q.y + 0.05)
                  return true;
              }
              return false;
            }).length;
          if (blocked > 1) bad.push(`${k} has ${blocked} tubes blocked`);
        }
      }
    return { n, bad };
  });
  check(
    'guns, launchers, drones and laser turrets stand on the mech, and never hang over it',
    r.n > 100 && !r.bad.length,
    r.bad.join('; ') || `${r.n}`,
  );
  check('no errors with what stands on a shoulder', !errors.length, errors.join(' '));
  await page.close();
};

// every gun in an arm is held by that arm
const gripped = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(() => {
    const g = __g,
      bad = [];
    let n = 0;
    // on the Black Rock they lie on top of the claws
    for (const k of g.MINE.filter(k => !g.KIND[k].spine))
      for (const w of [
        'cannon',
        'mg',
        'flak',
        'llaser',
        'laser',
        'micron',
        'dual',
        'rail',
        'rotary',
        'burst',
        'furnace',
      ]) {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: w, LA: w, LT: 'none', RT: 'none', CM: 'none' };
        g.setMech();
        const m = g.me;
        m.root.updateMatrixWorld(true);
        for (const sl of ['RA', 'LA']) {
          const G = m.moulds?.[sl];
          // some have a gun of their own there
          if (!G) continue;
          n++;
          const back = G.g.matrixWorld.clone().invert(),
            points = (o, out, but) => {
              if (!o.visible || o === but) return out;
              const P = o.isMesh && o.geometry.attributes.position;
              if (P) {
                const M = back.clone().multiply(o.matrixWorld),
                  I = o.geometry.index;
                for (let i = 0; i < (I ?? P).count; i++)
                  out.push(
                    m.p
                      .clone()
                      .fromBufferAttribute(P, I ? I.getX(i) : i)
                      .applyMatrix4(M),
                  );
              }
              for (const c of o.children) points(c, out, but);
              return out;
            },
            end = points(G.g, []),
            z = Math.max(...end.map(v => v.z)),
            l = end.filter(v => v.z > z - 0.08),
            [x0, x1, y0, y1] = [
              Math.min(...l.map(v => v.x)),
              Math.max(...l.map(v => v.x)),
              Math.min(...l.map(v => v.y)),
              Math.max(...l.map(v => v.y)),
            ],
            T = points(m.arms[sl].g, [], G.g);
          // some of the arm lies inside the outline of the gun's back end, and is not behind it but at it
          let held = false;
          for (let i = 0; i < T.length && !held; i += 3) {
            const [a, b, c] = [T[i], T[i + 1], T[i + 2]],
              area = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
            if (Math.abs(area) < 1e-9) continue;
            for (const p of [0.12, 0.3, 0.5, 0.7, 0.88])
              for (const q of [0.12, 0.3, 0.5, 0.7, 0.88]) {
                const x = x0 + p * (x1 - x0),
                  y = y0 + q * (y1 - y0),
                  u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / area,
                  v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / area,
                  at = u * a.z + v * b.z + (1 - u - v) * c.z;
                if (u >= 0 && v >= 0 && u + v <= 1 && at < z + 0.01 && at > z - 1.2) held = true;
              }
          }
          if (!held) bad.push(`${k} ${sl} ${w}`);
        }
      }
    return { n, bad };
  });
  const q = await page.evaluate(async () => {
    const { model } = await import('/src/model.js');
    const g = __g,
      out = {},
      // how many pieces of mech and gun there are in that arm
      arm = (k, sl, w) => {
        g.toHangar();
        g.HG.kind = k;
        g.HG.lo[k] = { RA: 'none', LA: 'none', LT: 'none', RT: 'none', CM: 'none', [sl]: w };
        g.setMech();
        let n = 0;
        const G = g.me.moulds?.[sl]?.g;
        const count = o => {
          if (o === G) return;
          if (o.isMesh) n++;
          o.children.forEach(count);
        };
        count(g.me.arms[sl].g);
        return n;
      };
    out.fists = g.MINE.filter(k => model(k).has?.('handR').length).map(k => [
      k,
      arm(k, 'RA', 'none') > arm(k, 'RA', 'rotary'),
    ]);
    out.arms = g.MINE.flatMap(k =>
      ['LA', 'RA'].filter(s => g.fits2(s, k).some(w => (g.WP[w].of ?? w) === 'swarm')),
    );
    out.unfit = g.MINE.filter(k => {
      g.standard?.(k);
      return ['LA', 'RA'].some(s => g.KIND[k].def[s] === 'swarm');
    });
    const { elbowL: l, elbowR: r } = model('greatwhite').joints;
    out.level = Math.abs(l[0] + r[0]) < 0.01 && Math.abs(l[1] - r[1]) < 0.01;
    return out;
  });
  check(
    'a gun takes the place of a fist, and an empty hand stays',
    q.fists.length === 2 && q.fists.every(f => f[1]),
    JSON.stringify(q.fists),
  );
  check('no arm takes a Missile storm', !q.arms.length && !q.unfit.length, JSON.stringify([q.arms, q.unfit]));
  check('both arms of the Great White are as long', q.level);
  check('every gun in an arm is held by it', r.n > 300 && !r.bad.length, r.bad.join('; ') || `${r.n}`);
  check('no errors with guns in arms', !errors.length, errors.join(' '));
  await page.close();
};

const grapple = async () => {
  const { page, errors } = await open({ url: `${url}#outback` });
  const r = await page.evaluate(SOLE => {
    const g = __g,
      out = {};
    g.HG.kind = 'wolfspider';
    g.setMech();
    g.paintHangar();
    out.fit = g.unfit('wolfspider');
    document.getElementById('go').click();
    for (const m of g.mechs) if (m !== g.me) g.hurt(m, 'CT', 1e6);
    g.S.next = 1e9;
    g.S.cock = false;
    const m = g.me,
      step = n => {
        for (let i = 0; i < n; i++) g.step(1 / 60);
      },
      gap = f => Math.hypot(f.p.x - m.p.x, f.p.z - m.p.z),
      // throws at somebody so many metres in front who takes anything, and holds the key for `n` steps
      go = (kind, d, n) => {
        step(60);
        const f = g.send(kind, 300, 300);
        for (const s in f.hp) f.hp[s] = f.max[s] = 5000;
        f.p.set(m.p.x - Math.sin(m.yaw) * d, f.p.y, m.p.z - Math.cos(m.yaw) * d);
        Object.assign(m.hp, m.max);
        m.threw = -1e3;
        g.aim.y = m.yaw;
        g.aim.p = 0;
        const from = [m.p.clone(), f.p.clone()],
          r = { states: [], moves: [], near: 1e3 };
        g.btn.laser = 1;
        for (let i = 0; i < n; i++) {
          step(1);
          if (m.hook && r.states.at(-1) !== m.hook.state) r.states.push(m.hook.state);
          if (m.blow && r.moves.at(-1) !== m.blow.move) r.moves.push(m.blow.move);
          // who moved, by the time it lets go
          if (m.hook?.state === 'back' && !r.went)
            r.went = [m.p.distanceTo(from[0]), f.p.distanceTo(from[1])];
          // somebody who walks off has to be followed
          g.keys.KeyW = +(!!r.went && gap(f) > 12);
          r.near = Math.min(r.near, gap(f));
        }
        g.keys.KeyW = 0;
        g.btn.laser = 0;
        r.hurt = Object.keys(f.hp).reduce((a, s) => a + f.max[s] - f.hp[s], 0);
        g.hurt(f, 'CT', 1e6);
        return r;
      };
    step(60);
    out.stand = m.legs.map(l => (0, eval)(SOLE)(m, l));
    out.light = go('goanna', 65, 330);
    out.heavy = go('koala', 65, 330);
    out.far = go('goanna', 130, 60);
    // the arm is lost while it hauls
    m.threw = -1e3;
    step(60);
    const f = g.send('goanna', 300, 300);
    f.p.set(m.p.x - Math.sin(m.yaw) * 60, f.p.y, m.p.z - Math.cos(m.yaw) * 60);
    g.btn.laser = 1;
    for (let i = 0; i < 120 && m.hook?.state !== 'haul'; i++) step(1);
    out.held = m.hook?.state;
    g.hurt(m, 'LA', 1e6);
    step(2);
    g.btn.laser = 0;
    out.gone = [!!m.hook, !!m.blow, m.line.g.visible];
    g.hurt(f, 'CT', 1e6);
    // it looks nearly straight up, and nobody else does
    g.aim.p = 0;
    g.keys.ArrowUp = 1;
    step(200);
    out.up = [g.aim.p];
    g.toHangar();
    g.HG.kind = 'frilled';
    g.setMech();
    document.getElementById('go').click();
    g.keys.ArrowUp = 1;
    step(200);
    g.keys.ArrowUp = 0;
    out.up.push(g.aim.p);
    g.draw();
    return out;
  }, SOLE);
  check(
    'the Wolf Spider stands on the ground, ready to go',
    !r.fit && r.stand.every(y => Math.abs(y) < 0.15),
    `${r.fit} ${r.stand}`,
  );
  check(
    'it hauls in somebody lighter, and then uses its claw',
    r.light.states.slice(0, 4).join() === 'wind,out,haul,back' &&
      r.light.went[0] < 2 &&
      r.light.went[1] > 35 &&
      r.light.moves.slice(0, 4).join() === 'Grapple,ClawStrike,FangRam,Breach' &&
      r.light.hurt > 50,
    JSON.stringify(r.light),
  );
  check(
    'it is hauled to somebody heavier',
    r.heavy.went[0] > 25 && r.heavy.near < 16 && r.heavy.hurt > 20,
    JSON.stringify(r.heavy),
  );
  check('it throws at nobody too far away', !r.far.states.length && r.far.hurt === 0, JSON.stringify(r.far));
  check(
    'without the arm there is no hook',
    r.held === 'haul' && !r.gone.some(Boolean),
    `${r.held} ${r.gone}`,
  );
  check('it can aim nearly straight up, and others can’t', r.up[0] > 1.3 && r.up[1] <= 0.9, r.up.join());
  // one in your squad
  const s = await page.evaluate(() => {
    const g = __g,
      { S } = g;
    g.toHangar();
    g.HG.kind = 'frilled';
    g.SQ.n = 1;
    Object.assign(g.SQ.list[0], { k: 'wolfspider', f: 'std' });
    g.setMech();
    g.paintHangar();
    document.getElementById('go').click();
    const all = {};
    let throws = 0;
    const m = g.mechs.find(x => x.ally);
    for (let i = 0; i < 60 * 60 && S.mode === 'play'; i++) {
      Object.assign(g.me.hp, g.me.max);
      Object.assign(m.hp, m.max);
      const t = m.threw;
      // you stand on the side of whoever is nearest, or it would follow you away from the fight
      const [foe] = g.mechs
          .filter(x => x !== g.me && !x.ally && x.alive)
          .sort((a, b) => a.p.distanceTo(m.p) - b.p.distanceTo(m.p)),
        way = foe ? Math.atan2(foe.p.x - m.p.x, foe.p.z - m.p.z) : 0;
      g.me.p.x = m.p.x + Math.sin(way) * 40;
      g.me.p.z = m.p.z + Math.cos(way) * 40;
      g.step(1 / 30);
      if (m.threw !== t) throws++;
      if (m.hook) all[m.hook.state] = 1;
    }
    return { throws, all: Object.keys(all), kind: m.kind };
  });
  check(
    'one in your squad throws its hook too',
    s.kind === 'wolfspider' && s.throws > 1 && s.all.includes('haul'),
    JSON.stringify(s),
  );
  check('no errors in a fight with a hook', !errors.length, errors.join(' | '));
};

// games nobody would think of, by the bug hunter: always the same few here, each played twice to see that the same seed
// gives the same game. `npm run hunt` plays others
// one odd game out of the hunt, played twice
const odd = seed => async () => {
  opened.getStore().unsure = true;
  const tool = new URL('tools/hunt.mjs', root).pathname,
    said = await new Promise(done =>
      execFile(
        process.execPath,
        [tool, '--seed', `${seed}`, '--runs', '1', '--twice', 'yes'],
        (e, out, err) => done([!e, out + err]),
      ),
    );
  check(`odd game ${seed} goes well, and comes out the same twice`, said[0], said[0] ? '' : said[1]);
};
const chances = async () => {
  opened.getStore().unsure = true;
  // chance that a seed can't repeat is only for what is seen and heard
  const free = ['ambience', 'core', 'effects', 'physics', 'sound', 'underfoot'].map(f => `${f}.js`),
    loose = fs
      .readdirSync(new URL('src/', root))
      .filter(
        f =>
          f.endsWith('.js') &&
          !free.includes(f) &&
          /Math\.random|\brandom\b[^;]*\} = Math/.test(fs.readFileSync(new URL(`src/${f}`, root), 'utf8')),
      );
  check('the game takes its chances from dice()', !loose.length, loose.join(', '));
};

// the first page has two doors. Behind one is the map: every place on it can be chosen, and is flown to
const startPage = async () => {
  const { page, errors } = await open({ url: `${url}#sydney`, home: true });
  await page.evaluate(() => (__g.step(1 / 30), __g.draw()));
  await page.waitForFunction(() => document.getElementById('poster').naturalWidth > 0);
  await page.screenshot({ path: new URL('start.png', shots).pathname });
  await page.click('#fight .sign');
  const all = await page.evaluate(async () => {
    const $ = i => document.getElementById(i),
      out = [];
    for (const p of Object.keys(__g.PLACE)) {
      document.querySelector(`.dest[data-place=${p}]`).click();
      await $('pview')
        .decode()
        .catch(() => out.push(`${p} has no picture`));
      const jobs = [...$('omission').children].map(b => b.dataset.duty),
        name = $('pname').textContent,
        go = $('go').textContent;
      if (name !== __g.PLACE[p].n) out.push(`${p} says ${name}`);
      if (go !== (p === 'sydney' ? 'Power up' : `Fly to ${name}`)) out.push(`${p}: ${go}`);
      if (jobs.length < 8) out.push(`${p} has ${jobs.length} missions`);
      if ($('drawn').hidden !== (p !== 'sydney')) out.push(`${p}: drawn as`);
      // names and pins don't cover each other, and nothing runs out of the page
      const l = [...document.querySelectorAll('#pmap .pin')].map(e => e.getBoundingClientRect());
      l.forEach((a, i) =>
        l.slice(i + 1).forEach(b => {
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1)
            if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(`${p}: pins meet`);
        }),
      );
      const { scrollHeight: h, clientHeight: H, scrollWidth: w, clientWidth: W } = $('plan');
      if (h > H + 1 || w > W + 1) out.push(`${p} runs out of the page: ${[h, H, w, W]}`);
    }
    return out;
  });
  // a pin is a place and what to do there, and that mission is always at night
  await page.click('.pin[data-duty=samples]');
  await page.click('.duty[data-duty=lamps]');
  const dark = await page.evaluate(() => [
    document.querySelector('#otime [aria-pressed=true]').dataset.time,
    document.querySelectorAll('#otime :disabled').length,
  ]);
  await page.click('.pin[data-duty=samples]');
  await page.screenshot({ path: new URL('start-map.png', shots).pathname });
  await page.click('#go');
  await page.waitForFunction(() => window.__ready && __g.MAP.id === 'jungle');
  await page.evaluate(() => (__g.step(1 / 30), __g.draw()));
  const there = await page.evaluate(() => [
    document.getElementById('start').dataset.at,
    document.getElementById('here').textContent,
    document.getElementById('herem').textContent,
  ]);
  await page.screenshot({ path: new URL('start-ready.png', shots).pathname });
  await page.click('#now');
  const on = await page.evaluate(() => {
    const was = [__g.S.mode, __g.mission().n];
    __g.toHangar();
    return [...was, document.getElementById('start').dataset.at];
  });
  await page.keyboard.press('Escape');
  const home = await page.evaluate(() => document.getElementById('start').dataset.at);
  // on a phone nothing is wider than the screen
  const small = await open({ url: `${url}#reef`, context: { viewport: { width: 390, height: 844 } } });
  const wide = await small.page.evaluate(() => {
    const p = document.getElementById('plan');
    return p.scrollWidth - p.clientWidth;
  });
  await small.page.screenshot({ path: new URL('start-phone.png', shots).pathname });
  check(
    'the first page leads to the campaign or to the map, and from there to every place',
    !all.length &&
      dark.join() === 'dark,4' &&
      there.join() === 'ready,Far north,The last one out' &&
      on.join() === 'play,The last one out,fight' &&
      home === 'home' &&
      wide <= 0 &&
      !errors.length &&
      !small.errors.length,
    errors[0] || small.errors[0] || JSON.stringify([all, dark, there, on, home, wide]),
  );
  // pink is the enemy's: nothing on your own mechs has it, and theirs keep it
  const paints = await page.evaluate(() => {
    const g = __g,
      pinks = m => {
        let n = 0;
        m.root.traverse(o => {
          const c = o.material?.uniforms?.uCol?.value?.getHSL?.({});
          if (c && c.s > 0.3 && c.h > 0.88) n++;
        });
        return n;
      },
      bad = [];
    for (const k of g.MINE) {
      g.HG.kind = k;
      g.setMech();
      if (pinks(g.me)) bad.push(k);
    }
    return [bad, pinks(g.send('goanna', 300, 300)) > 0];
  });
  check('none of your mechs has any pink on it', !paints[0].length && paints[1], JSON.stringify(paints));
};

// the parts don't depend on each other, so a few run at once. Name some to run only those: npm test -- phone
// how warm it is, jump jets as parts, and what both do in a fight
const heat = async () => {
  const { page, errors } = await open();
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      step = s => {
        for (let i = 0; i < s * 30; i++) {
          g.S.next = 1e9;
          g.step(1 / 30);
        }
      },
      fight = (k, jets, more = {}) => {
        g.toHangar();
        g.SQ.n = 0;
        Object.assign(g.WANT, { mission: 'waves', weather: 'clear', time: 'day' }, more);
        g.HG.kind = k;
        for (const s of ['LL', 'RL']) g.HG.mod[k][s] = jets[s] ? { [jets[s]]: 1 } : {};
        g.setMech();
        g.paintHangar();
        document.getElementById('go').click();
        step(1);
        return g.me;
      },
      both = x => ({ LL: x, RL: x }),
      // how high it gets, how hot, and whether the jets cut out
      jump = (m, heat = 0) => {
        step(2);
        Object.assign(m, { heat, fuel: 1 });
        const from = m.p.y;
        let high = 0,
          hot = 0;
        g.keys.Space = 1;
        for (let i = 0; i < 90; i++) {
          step(1 / 30);
          high = Math.max(high, m.p.y - from);
          hot = Math.max(hot, m.heat);
        }
        const cut = !!m.scorched;
        g.keys.Space = 0;
        step(6);
        return { high: Math.round(high), hot: Math.round(hot), cut, off: m.off > 0 };
      };
    for (const x of ['hopM', 'glideM', 'kickM']) out[x] = jump(fight('frilled', both(x)));
    out.one = jump(fight('frilled', { LL: 'hopM' }));
    const m = fight('frilled', both('hopM'));
    out.hot = jump(m, 85);
    m.hp.LL = 0;
    out.lame = g.jets(m).lift;
    const none = fight('frilled', {});
    out.none = jump(none);
    out.bar = document.getElementById('fl').hidden;
    out.pilots = [g.canJump(none, 0), g.canJump(Object.assign(m, { heat: 10, fuel: 1 }), 0.5)];
    m.heat = 80;
    out.pilots.push(g.canJump(m, 0.5), g.canJump(m, 0.5, true));
    // what it weighs, and what goes where
    const l = g.load('frilled');
    g.HG.mod.frilled.LL = { hopM: 1 };
    out.weighs = +(g.load('frilled') - l).toFixed(1);
    out.wrong = [
      ['m:hopM', 'RL'],
      ['m:hopL', 'RL'],
      ['m:kickH', 'RL'],
      ['m:hopM', 'CT'],
      ['m:glideM', 'LL'],
    ].map(q => g.refuse(...q));
    // degrees
    out.air = ['day', 'dusk', 'dark'].map(t => g.forecast('outback', 'clear', t));
    out.air.push(g.forecast('opal', 'clear', 'day'), g.forecast('jungle', 'rain', 'day'));
    fight('frilled', both('hopM'));
    out.cool = [g.soak()];
    fight('frilled', both('hopM'), { time: 'dark' });
    out.cool.push(g.soak());
    out.says = document.getElementById('wx').textContent;
    // a fit from before jets were parts gets them back
    const old = JSON.parse(g.copyFit('frilled'));
    old[6].LL = {};
    old[6].RL = { sink: 1 };
    g.rejet('frilled', old[6]);
    out.old = old[6];
    // missiles turn harder after a hot one
    out.scent = [0, 100].map(h => +g.scent({ tgt: { heat: h } }).toFixed(2));
    return out;
  });
  check(
    'each sort of jump jets does what it says, and a single set gives half a jump',
    r.glideM.high > r.hopM.high &&
      r.glideM.hot < r.hopM.hot &&
      r.kickM.hot > r.hopM.hot + 8 &&
      r.hopM.hot > 15 &&
      r.one.high < r.hopM.high * 0.7 &&
      r.one.high > 5 &&
      r.lame === 0.5,
    JSON.stringify([r.hopM, r.glideM, r.kickM, r.one, r.lame]),
  );
  check('too hot, the jets cut out before the mech would', r.hot.cut && !r.hot.off, JSON.stringify(r.hot));
  check(
    'without jets it stays on the ground, weighs less, and no pilot tries',
    r.none.high < 2 && r.bar && r.weighs === 1 && r.pilots.join() === 'false,true,false,true',
    JSON.stringify([r.none, r.bar, r.weighs, r.pilots]),
  );
  check(
    'jets go in the legs, one set to each, for a mech of the right weight',
    !r.wrong[0] &&
      /up to 45/.test(r.wrong[1]) &&
      /80 t and up/.test(r.wrong[2]) &&
      /only in the legs/.test(r.wrong[3]) &&
      /One set/.test(r.wrong[4]),
    r.wrong.join(' | '),
  );
  check(
    'a desert is hot by day and mild at night, a cave never changes, and you are told',
    r.air.join(' | ') ===
      '45°, cooling −40% | 35°, cooling −20% | 25° | 27°, cooling −4% | 33°, humid, cooling −19%' &&
      r.cool[0] < r.cool[1] &&
      /°/.test(r.says),
    JSON.stringify([r.air, r.cool, r.says]),
  );
  check(
    'an old fit gets its jets back, and missiles follow the heat',
    r.old.LL.hopM === 1 && r.old.RL.hopM === 1 && r.old.RL.sink === 1 && r.scent.join() === '0.88,1.2',
    JSON.stringify([r.old, r.scent]),
  );
  check('no errors among the jets', !errors.length, errors.join('\n'));
  await page.close();
};
// giving up, clubs, tides, paint, photo mode, keys and fits
const answers = async () => {
  const { page, errors } = await open();
  const r = await page.evaluate(async () => {
    const { danger } = await import('/src/danger.js');
    const g = __g,
      out = {},
      note = () => document.getElementById('note').textContent,
      step = (s, f) => {
        for (let i = 0; i < s * 30; i++) {
          g.S.next = 1e9;
          f?.();
          g.step(1 / 30);
        }
      },
      fight = () => {
        g.toHangar();
        g.SQ.n = 0;
        Object.assign(g.WANT, { mission: 'waves', weather: 'clear', time: 'day' });
        document.getElementById('go').click();
        step(1);
        return g.me;
      },
      key = code => dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })),
      // the last one standing, badly hurt, beside you
      begs = () => {
        const me = fight(),
          m = g.send('dingo', me.p.x + 20, me.p.z - 20);
        g.rig(() => 0.1);
        for (const s in m.hp) m.hp[s] *= 0.3;
        step(0.2, () => m.p.set(me.p.x + 20, me.p.y, me.p.z - 20));
        return m;
      };
    // take it
    let m = begs();
    out.asks = [m.mercy, m.still, g.mercy.waiting(), /given up/.test(note())];
    key('KeyY');
    out.took = [g.mercy.deeds().took.length, g.mechs.includes(m), g.G1.kills];
    // let it go
    m = begs();
    key('KeyI');
    out.freed = [g.mercy.deeds().freed, m.mercy, m.ai.flee];
    step(3);
    out.safe = g.mechs.filter(o => o === m && o.alive).length;
    // nothing that was on its way hurts it
    m = begs();
    step(3);
    g.hurt(m, 'CT', 1e5, g.me);
    step(0.2);
    out.spared = [m.alive, g.mercy.deeds().shot, g.mercy.safe(), danger(m)];
    // a trigger that was down all along does nothing, and neither does a short press, or one beside it
    const ready = () => Object.values(g.me.cd).some(n => n > 0),
      hold = (s, at) => {
        for (let t = 0; t < s; t += 1 / 30) g.mercy.trigger(1 / 30, true, at);
      },
      release = () => g.mercy.trigger(1 / 30, false, null);
    step(3);
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', bubbles: true }));
    step(0.5);
    out.locked = [ready(), m.spared];
    dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', bubbles: true }));
    step(0.1);
    hold(0.5, m);
    const half = g.mercy.meant();
    release();
    out.short = [m.spared, half > 0.4 && half < 0.6, g.mercy.meant()];
    hold(2, null);
    hold(2, m);
    release();
    out.beside = m.spared;
    // somebody else turns up: your guns are free, and this one is still spared
    const other = g.send('dingo', g.me.p.x + 200, g.me.p.z);
    out.free = [g.mercy.trigger(1 / 30, true, null), m.spared];
    release();
    g.mechs.splice(g.mechs.indexOf(other), 1);
    // and then you mean it
    hold(1.2, m);
    out.meant = [!m.spared, g.mercy.trigger(1 / 30, true, m)];
    release();
    g.hurt(m, 'CT', 1e5, g.me);
    step(0.2);
    out.shot = [g.mercy.deeds().shot, m.alive, g.mercy.waiting()];
    // no answer, and it walks off by itself
    m = begs();
    step(40);
    out.silent = [g.mercy.waiting(), g.mercy.deeds().shot];
    // a full one never gives up
    const me = fight(),
      w = g.send('dingo', me.p.x + 60, me.p.z);
    g.rig(() => 0.1);
    step(1);
    out.proud = !!w.mercy;
    g.rig();

    // a tree for a club
    g.HG.lo[g.me.kind].RA = 'none';
    g.setMech();
    fight();
    const t = g.trees
      .filter(t => t.h > 6 && !t.down)
      .sort(
        (a, b) => Math.hypot(a.x - g.me.p.x, a.z - g.me.p.z) - Math.hypot(b.x - g.me.p.x, b.z - g.me.p.z),
      )[0];
    g.me.p.set(t.x + 8, g.ground(t.x + 8, t.z, 60), t.z);
    step(0.5);
    key('KeyU');
    out.club = [!!g.me.club, !!t.down];
    const face = g.aim.y,
      q = g.send('dingo', g.me.p.x - Math.sin(face) * 15, g.me.p.z - Math.cos(face) * 15);
    q.still = true;
    step(1);
    const sum = () => Object.values(q.hp).reduce((a, b) => a + b, 0),
      had = sum();
    step(0.2, () => q.p.set(g.me.p.x - Math.sin(g.aim.y) * 15, g.me.p.y, g.me.p.z - Math.cos(g.aim.y) * 15));
    key('KeyU');
    step(1.5, () => q.p.set(g.me.p.x - Math.sin(g.aim.y) * 15, g.me.p.y, g.me.p.z - Math.cos(g.aim.y) * 15));
    out.swing = [had - sum() > 15, !!g.me.club];
    return out;
  });
  check(
    'the last raider, badly hurt, gives up, and you can take it, let it go or shoot it',
    r.asks.join() === 'asks,true,true,true' &&
      r.took.join() === '1,false,1' &&
      r.freed.join() === '1,free,true' &&
      r.shot.join() === '1,false,false',
    JSON.stringify(r),
  );
  check(
    'one that gets no answer stops waiting, and one that is whole never asks',
    r.silent.join() === 'false,0' && !r.proud,
    JSON.stringify([r.silent, r.proud]),
  );
  check(
    'whoever gives up is safe from stray shots, and from you until you hold the trigger on them',
    r.spared.join() === 'true,0,true,0' &&
      r.locked.join() === 'false,true' &&
      r.short.join() === 'true,true,0' &&
      r.beside &&
      r.free.join() === 'true,true' &&
      r.meant.join() === 'true,true',
    JSON.stringify([r.spared, r.locked, r.short, r.beside, r.free, r.meant]),
  );
  check(
    'an empty arm pulls up a tree, and it hits hard, once',
    r.club.join() === 'true,true' && r.swing.join() === 'true,false',
    JSON.stringify([r.club, r.swing]),
  );
  // keys
  const keys = await page.evaluate(() => {
    const g = __g,
      out = {},
      press = (code, type = 'keydown') =>
        document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
    const ask = k => document.querySelector(`#keys [data-key="${k}"]`).click();
    const shown = k => document.querySelector(`#keys [data-key="${k}"]`).textContent;
    ask('KeyW');
    press('KeyC');
    out.swapped = [shown('KeyW'), shown('KeyC')];
    for (const k in g.keys) g.keys[k] = 0;
    press('KeyC');
    out.walks = [g.keys.KeyW, g.keys.KeyC | 0];
    press('KeyC', 'keyup');
    out.stops = g.keys.KeyW;
    ask('KeyF');
    press('F5');
    out.fixed = shown('KeyF');
    document.getElementById('keyback').click();
    out.back = [shown('KeyW'), shown('KeyC')];
    return out;
  });
  check(
    'a key can be changed, whoever had it gets the other, and the usual ones come back',
    keys.swapped.join() === 'C,W' &&
      keys.walks.join() === '1,0' &&
      !keys.stops &&
      keys.fixed === 'F' &&
      keys.back.join() === 'W,C',
    JSON.stringify(keys),
  );
  // a gamepad walks, aims and fires
  const pad = await page.evaluate(() => {
    const g = __g,
      buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
    const p = { connected: true, mapping: 'standard', axes: [0, -1, 0.5, 0], buttons };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [p] });
    const was = g.aim.y;
    buttons[7].value = 1;
    g.remap.padStep(0.1, false);
    const out = [g.remap.pad.y, g.aim.y < was, g.btn.cannon];
    buttons[7].value = 0;
    p.axes = [0.1, 0.05, 0, 0];
    g.remap.padStep(0.1, false);
    out.push(g.remap.pad.x, g.btn.cannon);
    p.connected = false;
    g.remap.padStep(0.1, false);
    return [...out, g.remap.pad.on];
  });
  check(
    'a gamepad walks, aims and fires, and does nothing at rest',
    pad.join() === '-1,true,1,0,0,false',
    JSON.stringify(pad),
  );
  // photo mode
  const photo = await page.evaluate(async () => {
    const g = __g,
      P = await import('/src/photo.js');
    g.photo = P;
    if (!g.game.paused) document.getElementById('pause').click();
    const was = g.cam.position.clone(),
      clock = g.game.time;
    document.getElementById('photo').click();
    const out = { on: P.photo.on, moved: was.distanceTo(g.cam.position) > 5 };
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
    for (let i = 0; i < 900; i++) P.photoStep(1 / 30);
    out.tied = Math.hypot(g.cam.position.x - g.me.p.x, g.cam.position.z - g.me.p.z) < 131;
    out.high = g.cam.position.y > g.ground(g.cam.position.x, g.cam.position.z, 0);
    dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
    out.still = [g.game.time === clock, g.keys.KeyW | 0];
    const c = P.print('A test');
    const px = c.getContext('2d').getImageData(4, 4, 1, 1).data;
    out.paper = px[0] > 180 && px[3] === 255 && c.height > document.getElementById('c').height;
    return out;
  });
  await page.evaluate(() => __g.draw());
  await page.screenshot({ path: new URL('photo.png', shots).pathname });
  await page.keyboard.press('Escape');
  const after = await page.evaluate(() => [
    __g.photo.photo.on,
    __g.game.paused,
    document.getElementById('shot').hidden,
  ]);
  check(
    'photo mode flies near your mech while time stands still, and prints on paper',
    photo.on &&
      photo.moved &&
      photo.tied &&
      photo.high &&
      photo.still.join() === 'true,0' &&
      photo.paper &&
      after.join() === 'false,true,true',
    JSON.stringify([photo, after]),
  );
  // paint
  const paint = await page.evaluate(async () => {
    const P = await import('/src/paint.js'),
      { mats } = await import('/src/mechs.js'),
      g = __g;
    g.toHangar();
    P.setCoat('e', 'anchor');
    P.setCoat('a', 'harbour');
    P.setCoat('a', 'pink');
    g.setMech();
    let n = 0;
    g.me.root.traverse(o => (n += +!!o.userData.scar));
    const foe = g.send('dingo', 400, 400);
    let bad = 0;
    foe.root.traverse(o => (bad += +!!o.userData.scar));
    const hex = mats.mine.uniforms.uCol.value.getHexString(),
      kept = localStorage.getItem('sumi-mech-paint');
    P.openCoat();
    return { n, bad, hex, kept, open: document.getElementById('coat').open };
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: new URL('paint.png', shots).pathname });
  await page.evaluate(() => document.getElementById('coatx').click());
  check(
    'the company’s paint and emblem go on your mechs and nobody else’s, and never in pink',
    paint.n === 2 && !paint.bad && /harbour/.test(paint.kept) && /anchor/.test(paint.kept) && paint.open,
    JSON.stringify(paint),
  );
  // fits
  const fits = await page.evaluate(async () => {
    const g = __g,
      wait = () => new Promise(f => setTimeout(f, 30)),
      b = i => document.querySelector(`#fits [data-fit="${i}"]`);
    g.openBay();
    const first = g.copyFit(g.HG.kind);
    document.getElementById('fits2').click();
    b(1).click();
    document.getElementById('fitn').value = 'Desert';
    document.getElementById('fits2').click();
    await wait();
    const out = { named: b(1).textContent, on: b(1).getAttribute('aria-pressed') };
    g.HG.lo[g.HG.kind].LA = 'none';
    g.setMech();
    out.other = g.copyFit(g.HG.kind) !== first;
    b(1).click();
    out.back = g.copyFit(g.HG.kind) === first;
    return out;
  });
  check(
    'a fit can be put away under a name, and put on again',
    fits.named === 'Desert' && fits.on === 'true' && fits.other && fits.back,
    JSON.stringify(fits),
  );
  check('no errors among the answers', !errors.length, errors.join('\n'));
  await page.close();
};
// the tide, in both places that have one
const tides = async () => {
  for (const at of ['sydney', 'reef']) {
    const { page, errors } = await open({ url: `${url}#${at}` });
    const r = await page.evaluate(async () => {
      const { G, drowned } = await import('/src/geography.js'),
        Ti = await import('/src/tide.js'),
        g = __g,
        out = {},
        fight = time => {
          g.toHangar();
          g.SQ.n = 0;
          Object.assign(g.WANT, { mission: 'waves', weather: 'clear', time });
          document.getElementById('go').click();
          for (let i = 0; i < 30; i++) ((g.S.next = 1e9), g.step(1 / 30));
        };
      fight('day');
      out.start = Math.abs(G.sea) < 0.05;
      // ground that is only wet until the tide is out
      let p = null;
      for (let x = -700; x < 700 && !p; x += 6)
        for (let z = -700; z < 700; z += 6)
          if (g.terrain(x, z) < -0.9 && g.terrain(x, z) > -1.4) {
            p = [x, z];
            break;
          }
      out.wet = [drowned(...p)];
      g.S.time = 420;
      g.step(1 / 30);
      out.low = +G.sea.toFixed(2);
      out.wet.push(drowned(...p));
      out.says = document.getElementById('wx').textContent;
      // what a shot meets there
      const h = g.cast(new g.me.p.constructor(p[0], 30, p[1]), new g.me.p.constructor(0, -1, 0), 90);
      out.hit = [!!h.hit.land, Math.abs(30 - h.t - g.terrain(...p)) < 0.5];
      out.turns = Math.abs(Ti.levelAt(840)) < 0.01;
      fight('night');
      g.S.time = 420;
      g.step(1 / 30);
      out.high = +G.sea.toFixed(2);
      fight('day');
      out.again = Math.abs(G.sea) < 0.05;
      return out;
    });
    check(
      `the tide goes out by day and comes in at night, ${at}`,
      r.start &&
        r.low < -1 &&
        r.high > 1 &&
        r.turns &&
        r.again &&
        r.wet.join() === 'true,false' &&
        r.hit.join() === 'true,true' &&
        /tide/.test(r.says),
      JSON.stringify(r),
    );
    check(`no errors with the tide, ${at}`, !errors.length, errors.join('\n'));
    await page.close();
  }
};
// loads to carry home
const hauling = async () => {
  const { page, errors } = await open({ url: `${url}#mountains` });
  const r = await page.evaluate(() => {
    const g = __g,
      out = {},
      key = code => dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })),
      step = n => {
        for (let i = 0; i < n; i++) {
          g.me.hp.CT = 999;
          g.step(1 / 30);
        }
      },
      go = q => g.me.p.set(q[0] + 6, g.ground(q[0] + 6, q[1], 60), q[1]);
    g.SQ.n = 0;
    g.WANT.mission = 'haul';
    document.getElementById('go').click();
    step(30);
    const first = g.mission().goal();
    go(first);
    step(5);
    key('KeyU');
    step(3);
    out.hooked = g.me.haul < 1;
    out.goal = Math.hypot(g.mission().goal()[0] - first[0], g.mission().goal()[1] - first[1]) > 50;
    // no jumping with it
    Object.assign(g.me, { heat: 0, fuel: 1 });
    g.keys.Space = 1;
    step(10);
    out.stays = !g.me.air;
    g.keys.Space = 0;
    key('KeyU');
    step(3);
    out.dropped = !g.me.haul;
    for (let n = 0; n < 12 && !g.S.won; n++) {
      const q = g.mission().goal();
      if (q) go(q);
      step(6);
      if (!g.me.haul) key('KeyU');
      step(6);
    }
    step(60);
    out.won = !!g.S.won;
    return out;
  });
  check(
    'loads are hooked, slow you down and can be let go, and all of them home wins it',
    r.hooked && r.goal && r.stays && r.dropped && r.won,
    JSON.stringify(r),
  );
  check('no errors with a load', !errors.length, errors.join('\n'));
  await page.close();
};
// habits, tuned guns, the paper, a heatwave, and what becomes of those who give up
const lessons = async () => {
  const { page, errors } = await open({ url: `${url}#sydney` });
  const r = await page.evaluate(async () => {
    const g = __g,
      C = g.company,
      out = {};
    C.begin('normal');
    g.openBase();
    C.C.d.scenes = Object.fromEntries(g.STORY.scenes.map(s => [s.id, 1]));
    C.C.d.money = 3000;
    // habits
    C.C.d.style = ['far', 'near', 'far', 'far', 'far'];
    out.habit = [C.counter(), C.watched({ dare: 1 }), C.watched({ practice: 1 })];
    C.C.d.style = ['far', 'far', 'far', 'near', 'near'];
    out.broken = C.counter();
    C.C.d.style = ['far', 'far', 'far', 'far'];
    // a heatwave pays, and is hotter
    const job = () => C.chores('sydney')[0],
      b = C.board()[0];
    Object.assign(b, { weather: 'clear', time: 'day' });
    delete b.spell;
    const plain = job().pay;
    b.spell = 'heat';
    out.spell = [job().pay > plain, job().spell];
    C.take(job());
    C.C.d.told = true;
    g.openBase();
    const text = document.getElementById('bbody').innerText;
    out.warned = [/heatwave/i.test(text), /long shot/.test(text)];
    // tuning
    C.C.d.store['w:cannon'] = 1;
    const money = C.C.d.money,
      done = g.tuning.tune('cannon', 'spare', 'cool');
    out.tuned = [done, C.C.d.store['w:cannon'] | 0, C.C.d.store['w:cannon-cool'], C.C.d.money < money];
    out.cooler = g.WP['cannon-cool'].heat < g.WP.cannon.heat;
    out.undone = g.tuning.tune('cannon-cool', 'spare', 'plain');
    out.never = g.tuning.guns().some(q => g.WP[q.w].of && !g.WP[q.w].tune);
    document.querySelector('#bbody [data-act=launch]').click();
    for (let i = 0; i < 300; i++) g.step(1 / 30);
    const foes = g.mechs.filter(m => m.ai && !m.ally);
    out.quick = foes.length > 0 && foes.every(m => m.bonus > 1);
    out.air = document.getElementById('wx').textContent;
    // one of them gives up, and is taken home
    for (const m of foes.slice(1)) g.hurt(m, 'CT', 1e5, g.me);
    const m = foes[0];
    g.rig(() => 0.1);
    for (const s in m.hp) m.hp[s] *= 0.3;
    for (let i = 0; i < 5; i++) {
      m.p.set(g.me.p.x + 20, g.me.p.y, g.me.p.z);
      g.step(1 / 30);
    }
    out.took = g.mercy.take();
    g.rig();
    g.G1.kills = 12;
    const R = C.debrief('won');
    out.paper = [!!R.paper, R.paper?.head, R.paper?.text.length > 1];
    out.style = C.C.d.style.length;
    const n = C.C.d.mechs.length;
    out.offer = R.took?.length;
    C.keepWhole(0);
    out.kept = [C.C.d.mechs.length - n, R.picks];
    R.looked = 1;
    g.openBase();
    document.querySelector('#bbody [data-act=paper]').click();
    out.open = document.getElementById('gaz').open;
    return out;
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: new URL('campaign-paper.png', shots).pathname });
  await page.evaluate(() => {
    document.getElementById('gazx').click();
    const { d } = __g.company.C;
    d.result = null;
    d.store['w:laser-hard'] = 1;
    __g.openBase();
    document.querySelector('[data-act="page:store"]').click();
    document.querySelector('[data-act="stall:tune"]').click();
  });
  await page.screenshot({ path: new URL('campaign-tuning.png', shots).pathname });
  check(
    'fight the same way four times of five, and raiders come for it, but not to a duel or to practice',
    r.habit.join() === 'far,,' && !r.broken && r.warned[1] && r.quick && r.style === 5,
    JSON.stringify(r),
  );
  check(
    'a heatwave pays more, says so, and is hot',
    r.spell.join() === 'true,heat' && r.warned[0] && /heatwave/.test(r.air),
    JSON.stringify([r.spell, r.warned, r.air]),
  );
  check(
    'Dot tunes a gun, once, for money, and puts it back',
    r.tuned.join() === 'cannon-cool,0,1,true' && r.cooler && r.undone === 'cannon' && !r.never,
    JSON.stringify([r.tuned, r.cooler, r.undone, r.never]),
  );
  check(
    'a raider who gave up can come home whole, and then nothing else does',
    r.took && r.offer === 1 && r.kept.join() === '1,0',
    JSON.stringify([r.took, r.offer, r.kept]),
  );
  check('a big fight is in the paper', r.paper[0] && r.paper[2] && r.open, JSON.stringify(r.paper));
  check('no errors among the lessons', !errors.length, errors.join('\n'));
  await page.close();
};
const parts = {
  heat,
  answers,
  tides,
  hauling,
  lessons,
  bayAndFights,
  startPage,
  light: later([
    'wren',
    'lorikeet',
    'stingray',
    'gecko',
    'quoll',
    'possum',
    'wallaby',
    'brolga',
    'funnelweb',
  ]),
  heavy: later([
    'wolfspider',
    'cockatosaurus',
    'wombat',
    'echidna2',
    'cockatoo',
    'pelican',
    'kangaroo',
    'greatwhite',
    'saltie',
  ]),
  ambience,
  squad,
  orders,
  thieves,
  scouts,
  duties,
  aftermath,
  portraits,
  byRoad,
  crab: giant('crab', 'sydney'),
  fox: giant('fox', 'outback'),
  diprotodon: giant('diprotodon', 'pit'),
  mole: giant('mole', 'opal'),
  croc: giant('croc', 'jungle'),
  landlord,
  tunneller,
  newMissions,
  lesson,
  levels,
  jobsCity: jobs('sydney', false, [1, 2]),
  jobsCity3: jobs('sydney', false, [3]),
  jobsBush: jobs('outback', false, [1, 2]),
  jobsBush3: jobs('outback', false, [3]),
  // the three long ones go to different machines on GitHub
  jobsReef: jobs('reef', false, [1, 2]),
  jobsReef3: jobs('reef', false, [3]),
  jobsPlain: jobs('plain', false, [1, 2]),
  jobsPlain3: jobs('plain', false, [3]),
  jobsPit: jobs('pit', true),
  jobsOpal: jobs('opal', true),
  newYear,
  sunset,
  jobsGrove: jobs('gondwana', true),
  jobsRiver: jobs('menindee', true),
  jobsFront,
  bridge: harbour('bridge'),
  collapse,
  ferries: harbour('ferries'),
  wilds,
  campaign,
  rivals,
  pilots,
  quirks,
  scars,
  dustStorm: storm('outback'),
  cyclone: storm('reef'),
  strike,
  support,
  oneLife,
  duel,
  cause,
  leave,
  secondCrew,
  fieldRepairs,
  deals,
  shop,
  counter,
  finds,
  rarities,
  glasses,
  films,
  oldSaves,
  slip,
  yourself,
  atlas,
  slipway,
  island,
  biscuits,
  wayOut,
  endings,
  claims,
  tallwood,
  pumping,
  river,
  heights,
  fullGame,
  front,
  objectives,
  jobsJungle: jobs('jungle', true),
  clearFight,
  woodblock,
  shadows,
  puddles,
  skies,
  suburb,
  modelled,
  lit,
  cockatoo,
  claws,
  grapple,
  litho,
  heavies,
  pulses,
  rockets,
  flamer,
  etch,
  workhorses,
  seats,
  gripped,
  lots,
  compared,
  ewar,
  redback,
  welders,
  fineline,
  teamwork,
  tactics,
  heads,
  pack,
  strangers,
  scorpion,
  legless,
  broken: wild('front'),
  forest: wild('forest'),
  outback: wild('outback'),
  mountains: wild('mountains'),
  reef: wild('reef'),
  yards: wild('yards'),
  plain: wild('plain'),
  rails,
  pit: wild('pit'),
  opal: wild('opal'),
  jungle: wild('jungle'),
  gondwana: wild('gondwana'),
  menindee: wild('menindee'),
  tasman: wild('tasman'),
  rangeWild: wild('range'),
  practice,
  tasmanCoast,
  grove,
  wet,
  caves,
  mine,
  works,
  lie,
  sight,
  extras,
  combat,
  hazards,
  homes,
  lifts,
  searching,
  roadsCity: traffic('sydney'),
  roadsWild: traffic('forest', 'outback', 'mountains', 'reef', 'yards', 'plain', 'pit', 'opal'),
  roadsNorth: traffic('jungle', 'gondwana', 'menindee', 'tasman', 'range'),
  fleeSydney: life('sydney'),
  fleeOutback: life('outback'),
  bare,
  single,
  phone,
  digger,
  chances,
  odd21: odd(21),
  odd22: odd(22),
  odd23: odd(23),
  odd24: odd(24),
  odd25: odd(25),
};
const args = process.argv.slice(2),
  changed = args.includes('--changed'),
  wanted = args.filter(a => a !== '--changed');
// SHARE=2/16 runs the second of sixteen shares, so that several computers can split the work. The longest parts are dealt
// out first, each to the share with the least to do so far
const [share, shares] = (process.env.SHARE || '1/1').split('/').map(Number);
if (!(share >= 1 && share <= shares))
  throw new Error(`SHARE should look like 2/16, not ${process.env.SHARE}`);
const long = name => TOOK[name] ?? 60,
  load = Array(shares).fill(0),
  dealt = new Set();
for (const name of Object.keys(parts).sort((a, b) => long(b) - long(a))) {
  const i = load.indexOf(Math.min(...load));
  load[i] += long(name);
  if (i === share - 1) dealt.add(name);
}
const left = [];
const queue = Object.entries(parts)
  .filter(([name]) => !wanted.length || wanted.includes(name))
  .filter(([name]) => dealt.has(name))
  .filter(([name]) => !changed || !same(name) || void left.push(name))
  // the longest first, so that nothing long is left for the end
  .sort(([a], [b]) => (shares > 1 ? long(b) - long(a) : 0));
if (left.length) console.log(`Not touched since they passed: ${left.join(', ')}\n`);
const worker = async () => {
  for (let next; (next = queue.shift());) {
    const mine = { pages: [], seen: [], failed: false, unsure: false, done: false },
      from = Date.now();
    await opened.run(mine, () => next[1]().catch(e => check(`${next[0]} ran to the end`, false, e.message)));
    mine.done = true;
    // for took.mjs
    if (process.env.CI) console.log(`time  ${next[0]} ${Math.round((Date.now() - from) / 1000)}`);
    if (!process.env.CI && !mine.failed) {
      const seen = mine.unsure
        ? null
        : [...mine.seen, ...(await Promise.all(mine.pages.map(p => p.coverage.stopJSCoverage()))).flat()];
      // the packed game can't be followed either
      const ours = seen?.filter(s => s.url.startsWith(`${url}src/`));
      // now and then the browser has lost the text of a file, and then it can't tell either
      remember(next[0], ours?.length && ours.every(s => s.source) ? ours : null);
    }
    await Promise.all(mine.pages.map(p => p.context().close()));
  }
};
try {
  // GitHub's computers have no graphics card, and two heavy pages at once take far longer than one after the other
  await Promise.all(Array.from({ length: process.env.CI ? 1 : 3 }, worker));
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `\n${failed} failed` : '\nAll good. Pictures are in tests/shots.');
process.exit(failed ? 1 : 0);
