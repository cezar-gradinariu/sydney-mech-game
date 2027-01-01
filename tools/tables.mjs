// Browser pages for tools that play many games: one game to a page, each with a seed, so that any of them can be played
// again exactly. There is no physics in them: it only changes how rubble falls, takes most of the time, and is the one
// thing that would not come out the same twice.
import fs from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import { noMouse } from './no-mouse.mjs';
import { player } from './player.mjs';

const root = new URL('../', import.meta.url);
// numbers: what to use instead of src/balance.js
export const tables = async ({ place = 'sydney', numbers } = {}) => {
  const server = await serve(0),
    three = fs.readFileSync(new URL('node_modules/three/build/three.module.min.js', root)),
    open = () =>
      chromium.launch({
        executablePath: process.env.CHROME_PATH || undefined,
        args: [
          '--use-gl=angle',
          '--use-angle=swiftshader',
          '--enable-unsafe-swiftshader',
          '--ignore-gpu-blocklist',
          '--disable-renderer-backgrounding',
        ],
      }),
    browser = await open();
  const stop = async e => {
    if (e) console.log(e.message ?? e);
    await browser.close();
    server.close();
    process.exit(e ? 1 : 0);
  };
  process.on('unhandledRejection', stop);
  process.on('uncaughtException', stop);
  // a new page, once the game is ready. Every world that is loaded in it has a seed of its own, which follows from `seed`.
  // errors: a list to put the page's errors in, instead of printing them. apart: in a browser of its own. The pages of one
  // browser draw one after another, so those that draw a lot hold each other up
  const sit = async (seed, { at = place, errors, apart } = {}) => {
    const own = apart && (await open()),
      context = await (own || browser).newContext({ viewport: { width: 320, height: 200 } }),
      page = await context.newPage(),
      ready = () => page.waitForFunction('window.__ready', null, { timeout: 180000 });
    page.on('pageerror', e => {
      const said = (e.stack || e.message).slice(0, 400);
      errors ? errors.push(said) : console.log('ERROR', said);
    });
    await page.addInitScript(noMouse);
    await page.addInitScript(n => {
      const nth = +(sessionStorage.getItem('worlds') ?? 0);
      sessionStorage.setItem('worlds', nth + 1);
      Object.assign(window, { __stop: true, __seed: n + nth * 1e6 });
    }, seed);
    await page.addInitScript(player);
    await page.route(/^https?:/, r => {
      const u = r.request().url();
      if (u.endsWith('three.module.min.js'))
        return r.fulfill({
          contentType: 'text/javascript',
          headers: { 'access-control-allow-origin': '*' },
          body: three,
        });
      if (!u.startsWith('http://127.0.0.1')) return r.abort();
      if (numbers && u.endsWith('/src/balance.js'))
        return r.fulfill({ contentType: 'text/javascript', body: numbers });
      return r.continue();
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/#${at}`, { timeout: 180000 });
    await ready();
    return { page, ready, close: () => (own || context).close() };
  };
  // `f` runs in a page of its own
  const play = async (seed, f, arg, o) => {
    const { page, close } = await sit(seed, o);
    try {
      return await page.evaluate(f, arg);
    } finally {
      await close();
    }
  };
  return { play, sit, stop, ask: code => play(1, code) };
};
