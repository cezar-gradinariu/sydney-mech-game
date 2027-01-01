// Takes the pictures of the start page from the game itself: one of every place, and the campaign's poster. Run it after
// changing how the world looks: `npm run views`, or `npm run views -- reef poster` for some of them.
import fs from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { noMouse } from './no-mouse.mjs';

const root = new URL('../', import.meta.url),
  out = new URL('assets/views/', root);
// how each is seen. from, to: metres east of, above and south of where you begin there
const VIEWS = {
  sydney: { from: [-690, 48, 220], to: [-520, 30, -230] },
  forest: { from: [90, 34, 90], to: [-60, 22, -80] },
  outback: { from: [-60, 40, 150], to: [40, 32, -60] },
  mountains: { from: [90, 62, 110], to: [-60, 40, -80] },
  front: { from: [-90, 26, -90], to: [-200, 14, -250] },
  reef: { from: [90, 80, 100], to: [20, 52, -60] },
  yards: { from: [60, 44, 90], to: [-10, 26, -80] },
  plain: { from: [-60, 34, -40], to: [60, 26, 40] },
  pit: { from: [40, 60, 90], to: [-10, 44, -80] },
  opal: { from: [90, 20, 90], to: [-60, 12, -80] },
  jungle: { from: [90, 44, 90], to: [-60, 28, -80] },
  gondwana: { from: [40, 16, 70], to: [-40, 22, -80] },
  range: { from: [150, 40, 90], to: [-40, 12, -90] },
  tasman: { from: [-360, 49, 570], to: [40, -6, 370] },
  menindee: { from: [345, 22, -366], to: [170, 8, -360] },
};
const SIZE = { place: [960, 400], poster: [1200, 1200] },
  QUALITY = 0.82;

const libs = {
  'three.module.min.js': 'three/build/three.module.min.js',
  'rapier.mjs': '@dimforge/rapier3d-compat/rapier.mjs',
};
const server = await serve(0),
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  });
const take = async (name, place, [width, height], stand, arg, drawn = 'wood') => {
  const context = await browser.newContext({ viewport: { width, height } }),
    page = await context.newPage();
  page.on('pageerror', e => console.log('ERROR', name, e.message));
  await page.addInitScript(noMouse);
  await page.addInitScript(() => Object.assign(window, { __stop: true, __seed: 1 }));
  await page.addInitScript(d => localStorage.setItem('sumi-mech-drawn', d), drawn);
  await page.route(
    u => /^http/.test(u.protocol) && u.hostname !== '127.0.0.1',
    r => {
      const l = Object.keys(libs).find(k => r.request().url().endsWith(`/${k}`));
      return l
        ? r.fulfill({
            contentType: 'text/javascript',
            headers: { 'access-control-allow-origin': '*' },
            body: fs.readFileSync(new URL(`node_modules/${libs[l]}`, root)),
          })
        : r.abort();
    },
  );
  await page.goto(`http://127.0.0.1:${server.address().port}/#${place}`, { timeout: 90000 });
  await page.waitForFunction('window.__ready', null, { timeout: 90000 });
  await page.evaluate(stand, arg);
  const url = await page.evaluate(q => {
    __g.draw();
    return __g.R.domElement.toDataURL('image/webp', q);
  }, QUALITY);
  const data = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(new URL(`${name}.webp`, out), data);
  console.log(name.padEnd(10), `${Math.round(data.length / 1024)} KB`);
  await context.close();
};
const looking = ({ from, to }) => {
  const g = __g,
    [x, z] = g.MAP.start,
    at = ([a, b, c]) => [x + a, g.terrain(x, z) + b, z + c];
  for (let i = 0; i < 20; i++) g.step(1 / 30);
  g.me.root.visible = g.me.disc.visible = false;
  g.cam.position.set(...at(from));
  g.cam.lookAt(...at(to));
  g.cam.updateMatrixWorld();
};
// the company on its way to work, with the Shearwater over it
const company = async () => {
  const g = __g,
    { dropOff } = await import('/src/airship.js');
  g.HG.kind = 'wombat';
  g.setMech();
  Object.assign(g.SQ, {
    n: 4,
    list: ['frilled', 'cockatoo', 'kangaroo', 'lorikeet'].map(k => ({ k, f: 0, j: 'own' })),
  });
  document.getElementById('go').click();
  g.S.cock = false;
  g.step(1 / 30);
  const [x, z] = g.MAP.start,
    // into the sun. right and away: metres from the one in front
    way = 0.62,
    at = (right, away) => [
      x + right * Math.cos(way) - away * Math.sin(way),
      z - right * Math.sin(way) - away * Math.cos(way),
    ],
    put = (m, right, away, ph) => {
      const [a, b] = at(right, away);
      m.p.set(a, g.terrain(a, b), b);
      // towards whoever looks
      m.yaw = m.ty = way + Math.PI + right * 0.006;
      m.v = 5;
      m.ph = ph;
      g.pose(m, 0);
      for (const o of [m.root, ...m.torso.children, ...m.hip.children]) o.visible = true;
    },
    mates = g.mechs.filter(m => m.ally),
    low = g.terrain(x, z);
  put(g.me, 0, 0, 0.6);
  [
    [-19, 12, 2],
    [17, 8, 3.6],
    [-40, 32, 5],
    [-7, 44, 1],
  ].forEach(([right, away, ph], i) => put(mates[i], right, away, ph));
  dropOff();
  const ship = g.airship(),
    [a, b] = at(6, 100);
  ship.at.set(a, low + 62, b);
  g.scene.traverse(o => {
    if (o.position === ship.at) o.rotation.y = way + 2.2;
  });
  const [cx, cz] = at(-2, -42),
    [lx, lz] = at(-12, 0);
  g.cam.position.set(cx, low + 6, cz);
  g.cam.lookAt(lx, low + 14, lz);
  g.cam.updateMatrixWorld();
};

const only = process.argv.slice(2),
  jobs = [
    ...Object.entries(VIEWS).map(([k, v]) => [k, k, SIZE.place, looking, v]),
    // the harbour again, in its other look
    ['sydneyInk', 'sydney', SIZE.place, looking, VIEWS.sydney, 'ink'],
    ['poster', 'outback', SIZE.poster, company],
  ].filter(([k]) => !only.length || only.includes(k));
fs.mkdirSync(out, { recursive: true });
// a few at a time: each is a whole world
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let j; (j = jobs.shift());) await take(...j);
  }),
);
await browser.close();
server.close();
