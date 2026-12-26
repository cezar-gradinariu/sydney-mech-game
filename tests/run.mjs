// Plays the game in a real browser, much faster than real time, and checks that nothing is broken.
// Run with: npm test
import fs from 'node:fs';
import { chromium } from 'playwright';
import { build } from '../tools/build.mjs';
import { serve } from '../tools/serve.mjs';

const root = new URL('../', import.meta.url);
const shots = new URL('tests/shots/', root);
fs.mkdirSync(shots, { recursive: true });

// the same library versions the game loads, served from node_modules so tests need no network
const libs = {
  'three.module.min.js': 'three/build/three.module.min.js',
  'rapier.mjs': '@dimforge/rapier3d-compat/rapier.mjs',
  'three-pinata.es.js': '@dgreenheck/three-pinata/build/three-pinata.es.js',
  'Tone.js': 'tone/build/Tone.js',
};

// an autopilot with perfect aim, added to every page
const autopilot = () => {
  window.pilot = (g, i) => {
    const m = g.me;
    const foe = g.mechs
      .filter(x => x !== m && x.alive)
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
      (n, x) => (x === m ? n : n + Object.values(x.hp).reduce((a, b) => a + b, 0)),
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
  if (!ok) failed++;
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

const open = async (options = {}) => {
  const page = await (
    await browser.newContext({ viewport: { width: 1200, height: 700 }, ...options.context })
  ).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push((e.stack || e.message).split('\n').slice(0, 8).join(' ')));
  // stop the live loop: the tests step the game by hand
  await page.addInitScript(() => (window.__stop = true));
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
  await page.goto(options.url || url);
  await page.waitForFunction('window.__ready', null, { timeout: 90000 });
  return { page, errors };
};

const bayAndFights = async () => {
  const { page, errors } = await open();
  await page.waitForFunction('__g.phy', null, { timeout: 60000 });
  check('game starts, physics loads', true);
  await page.screenshot({ path: new URL('start.png', shots).pathname });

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
    for (const k of ['wagtail', 'currawong', 'bunyip']) {
      g.HG.kind = k;
      g.HG.lo[k] = { ...g.KIND[k].def };
      g.view2(false);
      look(k);
    }
    for (const slot of ['RA', 'LT'])
      for (const w of g.fits2(slot)) {
        if (w === 'none') continue;
        g.HG.lo.bunyip[slot] = w;
        g.B.slot = slot;
        g.view2(true);
        look(w);
      }
    g.HG.kind = 'currawong';
    for (const w of g.fits2('CM')) {
      if (w === 'none') continue;
      g.HG.lo.currawong.CM = w;
      g.B.slot = 'CM';
      g.view2(true);
      look(w);
      g.view2(false);
      look(w);
    }
    g.HG.lo.currawong = { ...g.KIND.currawong.def };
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
      if (b && g.S.wave < 3) bad.push('split too early');
      last = a;
      seen.add(a);
      for (const m of g.mechs)
        if (m !== g.me) {
          const d = Math.hypot(m.p.x - g.me.p.x, m.p.z - g.me.p.z);
          if (d < 250 || Math.hypot(m.p.x + 50, m.p.z - 100) > 1750) bad.push(`${m.K.name} at ${d | 0} m`);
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
      g.HG.kind = 'bunyip';
      g.HG.lo.bunyip = lo;
      g.setMech();
      g.paintHangar();
      document.getElementById('go').click();
      for (let i = 0; i < 4; i++) g.setZoom(g.zoom + 1);
      for (let i = 0; i < 40; i++) g.step(0.033);
      out[name] = g.cam.zoom;
    }
    g.setZoom(1);
    g.HG.lo.bunyip = { ...g.KIND.bunyip.def };
    g.toHangar();
    g.HG.kind = 'currawong';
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
    g.HG.kind = 'wagtail';
    g.HG.lo.wagtail = { RA: 'rail', LA: 'rail', LT: 'swarm' };
    g.paintHangar();
    const blocked = document.getElementById('bgo').disabled;
    g.HG.lo.wagtail = { ...g.KIND.wagtail.def };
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
    g.HG.kind = 'currawong';
    g.setMech();
    const slow = sprint();
    g.openBay();
    document.querySelector('[data-sl=AC]').click();
    const load = () => parseFloat(document.getElementById('wn').textContent),
      was = load();
    for (const a of ['spd', 'acc', 'turn']) document.querySelector(`[data-s=${a}] [data-d="1"]`).click();
    out.tonnes = +(load() - was).toFixed(1);
    out.saved = Object.values(JSON.parse(localStorage.getItem('sumi-mech-hangar')).ac.currawong).join('');
    const fast = sprint();
    out.speed = +(fast[0] / slow[0]).toFixed(2);
    out.turn = +(fast[1] / slow[1]).toFixed(2);
    g.toHangar();
    document.getElementById('std').click();
    out.reset = Object.values(g.HG.ac.currawong).join('');
    return out;
  });
  check(
    'actuators add speed and agility for their weight',
    motors.tonnes === 3.3 &&
      motors.saved === '111' &&
      motors.speed > 1.15 &&
      motors.turn > 1.1 &&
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
    sway[0] < 0.1 && sway[1] > 2 && sway[1] < 10,
    sway.join(', '),
  );

  // armour steps change weight and armour together, and are saved
  await page.evaluate(() => {
    __g.HG.kind = 'currawong';
    __g.setMech();
    __g.openBay();
    document.querySelector('[data-sl=AR]').click();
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
    page.evaluate(([s, d]) => document.querySelector(`[data-s=${s}] [data-d="${d}"]`).click(), [sec, d]);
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
    // open water off the Opera House, and the Gardens
    for (const [name, x, z] of [
      ['land', 100, 500],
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

  for (const kind of ['wagtail', 'currawong', 'bunyip']) {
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
    // enemies vary, so now and then even perfect aim loses: about one Wagtail fight in a hundred
    let r,
      goes = 0;
    do r = await page.evaluate(fight, kind);
    while (++goes < 3 && r.sane && r.kills < 5);
    check(`${kind} fights`, r.sane && r.kills >= 5, `${r.kills} kills, top speed ${r.top} km/h, go ${goes}`);
  }

  // finer pieces when there is time to spare, bigger ones when frames are slow
  await page.waitForFunction('Object.values(__g.phy.cuts).every(c => c.fine)', null, { timeout: 60000 });
  const tower = await page.evaluate(() => {
    const g = __g;
    return [false, true].map(smooth => {
      g.reset();
      g.smooth = smooth;
      g.kill(g.solids.find(t => t.kind === 't' && !t.dead && t.h > 90));
      const chunks = g.phy.chunks.length;
      for (let i = 0; i < 200; i++) g.step(1 / 60);
      return chunks;
    });
  });
  check(
    'towers break into chunks, and finer ones on a fast computer',
    tower[0] > 10 && tower[1] >= tower[0] * 2,
    `${tower[0]} and ${tower[1]} chunks`,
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
      out[name] = g.stains.length;
      out[name + ' slicks'] = g.stains.filter(s => s.wet).length;
    }
    g.reset();
    out.after = g.stains.length;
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
    const names = ['Magpie', 'Goanna', 'Cassowary', 'Dingo', 'Kookaburra', 'Echidna'],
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
    need.push(...__g.WAVES.flat().map(w => w.call));
    need.push(
      'Fortress ahead. Flatten it, or pinch their flag and bring it home.',
      "You've got the flag! Back to the landing zone!",
      "That's a turret gone.",
      "The wall's doon. In you go.",
      "Fortress is ours. Cracking work, lad. First pint's on me.",
      "That's all of them. Cracking work, lad. First pint's on me.",
    );
    for (const n of ['Wagtail', 'Currawong', 'Bunyip'])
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

const music = async () => {
  // a busy page makes beats arrive late and in a bunch, which must not upset the music
  const stall = await open();
  await stall.page.click('#go');
  await stall.page.waitForFunction("__g.music && __g.music.T0.state === 'started'", null, { timeout: 30000 });
  // the busiest score: calm music has too few beats to collide
  await stall.page.evaluate(() => (__g.music.want = 2));
  await stall.page.waitForFunction('__g.music.level() === 2', null, { timeout: 30000 });
  const pieces = await stall.page.evaluate(async () => {
    const heard = [__g.music.piece()];
    for (let i = 0; i < 4; i++) {
      __g.music.turn = true;
      for (let n = 0; n < 500 && __g.music.turn; n++) await new Promise(r => setTimeout(r, 50));
      heard.push(__g.music.piece());
    }
    return heard;
  });
  check(
    'the music changes, never to the same piece',
    pieces.every((p, i) => !i || p !== pieces[i - 1]),
    pieces.join(', '),
  );
  const beats = await stall.page.evaluate(async () => {
    const ctx = __g.music.N.getContext(),
      from = ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      const end = performance.now() + 700;
      while (performance.now() < end);
      await new Promise(r => setTimeout(r, 60));
    }
    return ctx.currentTime - from;
  });
  check(
    'music survives a stalling page',
    beats > 1 && !stall.errors.length,
    stall.errors[0] || `${beats.toFixed(1)} s of music`,
  );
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
      const foes = g.mechs.filter(m => m !== g.me).map(m => m.K.name);
      if (foes.length) waves[g.S.wave] ||= foes.sort().join(' ');
    };
    const end = () => document.getElementById('et').textContent;
    document.getElementById('go').click();
    g.setRadio(true);
    for (let i = 0; i < 50000 && g.S.mode === 'play'; i++) step(i);
    const won = `${g.S.mode} at wave ${g.S.wave}, ${g.G1.kills} kills: ${end()}`;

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
      endless,
      warnings: warnings(),
      lost: `${g.S.mode}: ${end()}`,
      heard: [...heard],
      missing: [...heard].filter(t => !g.BANK[t]),
    };
  });
  check(
    'all five waves can be fought and won',
    game.won === 'end at wave 5, 14 kills: The harbour holds',
    game.won,
  );
  const line = [
    ['Magpie Magpie', 'Dingo Dingo'],
    ['Goanna Magpie Magpie', 'Dingo Dingo Kookaburra'],
    ['Goanna Goanna Magpie', 'Echidna Magpie Magpie'],
    ['Cassowary Magpie Magpie', 'Dingo Echidna Kookaburra'],
    ['Cassowary Cassowary Goanna', 'Cassowary Echidna Kookaburra'],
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
  check('still plays without physics or music', plain && !bare.errors.length, bare.errors.join(' | '));
};

const single = async () => {
  // the packed game, opened straight from disk with the network cut off
  const single = await open({ url: (await build()).href, offline: true });
  await single.page.waitForFunction('__g.phy', null, { timeout: 60000 });
  await single.page.click('#go');
  await single.page.waitForFunction("__g.music && __g.music.T0.state === 'started'", null, {
    timeout: 30000,
  });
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
    return { kills: g.G1.kills, chunks, tape: g.tape?.duration >= end };
  });
  await single.page.screenshot({ path: new URL('single.png', shots).pathname });
  check(
    'sumi-mech.html plays from disk, offline',
    alone.kills >= 2 && alone.chunks > 10 && alone.tape && !single.errors.length,
    single.errors[0] ||
      `${alone.kills} kills, ${alone.chunks} chunks, radio ${alone.tape ? 'loaded' : 'missing'}`,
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
    // standing still, a mech sheds heat at the rate the place allows
    g.S.next = 99;
    g.me.heat = 80;
    for (let i = 0; i < 60; i++) g.step(1 / 30);
    out.cooled = Math.round((80 - g.me.heat) * 10) / 10;
    // a trunk stops a shell, gives way in the end, and burns
    // one on level ground, or the shell would start inside the hill
    const t = g.trees.find(t => t.h > 5 && !t.down && t.trunk && Math.abs(g.terrain(t.x - 6, t.z) - t.y) < 1);
    for (let i = 0; i < 400 && !t.down; i++) {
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
    out.felled = t.down === true;
    const b = g.trees.find(t => t.h > 5 && !t.down);
    g.light(b);
    out.lit = g.burning.length;
    for (let i = 0; i < 900; i++) g.step(1 / 30);
    out.burnt = b.burnt === true;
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
      r.trees > 500 &&
      !r.wet &&
      r.felled &&
      r.lit &&
      r.burnt &&
      r.kills >= 2 &&
      r.sunk < 4 &&
      !errors.length,
    errors[0] || JSON.stringify(r),
  );
  const [lo, hi] = { forest: [14, 17], outback: [8, 10], mountains: [17, 20] }[where];
  check(`${where} cools mechs as it should`, r.cooled > lo && r.cooled < hi, `${r.cooled} in two seconds`);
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
      out[name + 'Skulls'] = document.querySelectorAll('#skulls svg').length;
    }
    // how far each load-out usually stands, starting too close and starting too far
    out.stand = {};
    for (const kind of ['magpie', 'dingo', 'goanna', 'kookaburra', 'echidna', 'cassowary'])
      g.KIND[kind].fits.forEach((f, i) => {
        const m = foe(kind, i, 260);
        const far = [];
        for (let k = 0; k < 900; k++) {
          Object.assign(g.me.hp, g.me.max);
          g.me.v = 0;
          g.me.p.set(200, g.ground(200, 180, 60), 180);
          g.step(1 / 20);
          if (k > 450 && m.ai.see) far.push(Math.hypot(m.p.x - 200, m.p.z - 180));
        }
        out.stand[`${kind} ${f.n}`] = [
          f.role,
          f.range,
          Math.round(far.sort((a, b) => a - b)[far.length >> 1]),
        ];
      });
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
    for (const m of g.mechs) if (m !== g.me && m.alive) g.hurt(m, 'CT', 1e6);
    for (let i = 0; i < 120; i++) g.step(0.033);
    out.end = `${g.S.mode}: ${document.getElementById('et').textContent}`;
    document.getElementById('again').click();
    for (let i = 0; i < 5; i++) g.step(0.033);
    out.rebuilt =
      g.S.fort.parts.length === parts && g.S.fort.parts.every(s => !s.dead) && g.mechs.length === 13;
    return out;
  });
  check(
    'headshots hurt more and earn a skull',
    r.head > r.core * 1.4 && r.coreSkulls === 0 && r.headSkulls === 1,
    `core ${r.core}, head ${r.head}`,
  );
  const odd = Object.entries(r.stand).filter(
    ([, [role, range, d]]) =>
      !(role === 'standoff' ? d > range * 0.55 && d < range * 1.35 : d < Math.max(150, range * 1.3)),
  );
  check(
    'enemies keep the distance their weapons want',
    !odd.length,
    JSON.stringify(odd.length ? odd : r.stand),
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
    out.night = far('clear', 'night', 'plain');
    out.goggles = far('clear', 'night', 'night');
    out.glare = far('clear', 'day', 'night');
    out.fogHeat = far('fog', 'day', 'heat');
    out.them = [far('fog', 'day', 'plain') && g.theirSight(), far('clear', 'day', 'plain') && g.theirSight()];
    // one mech, first in the open, then on the far side of a tower
    g.startWave();
    g.mechs.length = 2;
    const m = g.mechs[1],
      t =
        g.solids.find(
          s =>
            s.kind === 't' &&
            s.h > 90 &&
            !g.solids.some(o => o !== s && Math.hypot(o.x - s.x, o.z - s.z) < 55 && o.y1 > 30),
        ) || g.solids.find(s => s.kind === 't' && s.h > 90);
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
    r.day > r.rain &&
      r.rain > r.fog &&
      r.night < r.day * 0.5 &&
      r.goggles > r.night * 2 &&
      r.glare < r.day &&
      r.fogHeat > r.fog &&
      r.them[0] < r.them[1],
    JSON.stringify(r),
  );
  check(
    'behind cover, contacts are tracked and then lost, both ways',
    r.open === '111' && r.hidden === '011' && r.lost === '000' && r.back === '111' && !errors.length,
    errors[0] || [r.open, r.hidden, r.lost, r.back].join(' '),
  );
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
};

// the parts don't depend on each other, so a few run at once. Name some to run only those: npm test -- phone
const parts = {
  bayAndFights,
  music,
  fullGame,
  forest: wild('forest'),
  outback: wild('outback'),
  mountains: wild('mountains'),
  sight,
  combat,
  fleeSydney: life('sydney'),
  fleeOutback: life('outback'),
  bare,
  single,
  phone,
};
const wanted = process.argv.slice(2);
const queue = Object.entries(parts).filter(([name]) => !wanted.length || wanted.includes(name));
const worker = async () => {
  for (let next; (next = queue.shift());)
    await next[1]().catch(e => check(`${next[0]} ran to the end`, false, e.message));
};
try {
  await Promise.all([worker(), worker(), worker()]);
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `\n${failed} failed` : '\nAll good. Pictures are in tests/shots.');
process.exit(failed ? 1 : 0);
