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
    if (e) console.log(e.message ?? e);
    await browser.close();
    server.close();
    process.exit(e ? 1 : 0);
  };
  process.on('unhandledRejection', stop);
  process.on('uncaughtException', stop);
  // `f` runs in a new page once the game is ready. errors: a list to put the page's errors in, instead of printing them
  const play = async (seed, f, arg, { at = place, errors } = {}) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 200 } });
    try {
      const page = await context.newPage();
      page.on('pageerror', e => {
        const said = (e.stack || e.message).slice(0, 400);
        errors ? errors.push(said) : console.log('ERROR', said);
      });
      await page.addInitScript(noMouse);
      await page.addInitScript(n => Object.assign(window, { __stop: true, __seed: n }), seed);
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
      await page.goto(`http://127.0.0.1:${server.address().port}/#${at}`, { timeout: 90000 });
      await page.waitForFunction('window.__ready', null, { timeout: 90000 });
      return await page.evaluate(f, arg);
    } finally {
      await context.close();
    }
  };
  return { play, stop, ask: code => play(1, code) };
};
