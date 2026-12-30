// Packs the whole game into sumi-mech.html, which opens straight from disk with no server and no network.
// Run with: npm run build
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const root = new URL('../', import.meta.url);
const at = p => fileURLToPath(new URL(p, root));
const read = p => fs.readFileSync(at(p), 'utf8');
const version = lib => JSON.parse(read(`node_modules/${lib}/package.json`)).version;

const three = 'three/build/three.module.min.js';
const rapier = '@dimforge/rapier3d-compat';

// swap one exact piece of text, and stop if it isn't there: the game changed, or a library version doesn't agree
const swap = (text, from, to, where) => {
  if (text.split(from).length !== 2)
    throw new Error(`tools/build.mjs expected this exactly once in ${where}: ${from}`);
  return text.replace(from, () => to);
};

// what the game loads over the network, and the packed copy that takes its place
const packed = {
  'physics.js': [
    [`import(CDN + '${rapier}@${version(rapier)}/rapier.mjs')`, `import('packed:${rapier}/rapier.mjs')`],
  ],
  'radio.js': [[`fetch('assets/radio.mp3')`, `fetch(TAPE)`]],
  'voices.js': [[`fetch('assets/cast.mp3')`, `fetch(CAST_TAPE)`]],
  'brief.js': [['const view = k => `assets/views/${k}.webp`;', 'const view = k => window.VIEWS[k];']],
  'comic.js': [
    ['const art = k => `assets/comic/${k}.webp`;', 'const art = k => SCENES[k];'],
    ['const head = k => `assets/faces/${k}.webp`;', 'const head = k => FACES[k];'],
  ],
  'intro.js': [['const art = k => `assets/intro/${k}.webp`;', 'const art = k => PICS[k];']],
  'film.js': [['const art = k => `assets/film/${k}.webp`;', 'const art = k => FACES[k];']],
};
// a folder of pictures, as something to import
const pictures = (folder, name) => {
  const all = fs
    .readdirSync(at(`assets/${folder}`))
    .filter(f => f.endsWith('.webp'))
    .map(f => f.slice(0, -5));
  return (
    all.map((k, i) => `import ${name}${i} from '../assets/${folder}/${k}.webp';\n`).join('') +
    `const ${name} = { ${all.map((k, i) => `'${k}': ${name}${i}`).join(', ')} };\n`
  );
};
const dataUrl = p => `data:image/webp;base64,${fs.readFileSync(at(p), 'base64')}`;
const views = () =>
  Object.fromEntries(
    fs
      .readdirSync(at('assets/views'))
      .filter(f => f.endsWith('.webp') && f !== 'poster.webp')
      .map(f => [f.slice(0, -5), dataUrl(`assets/views/${f}`)]),
  );
const imports = {
  'radio.js': `import TAPE from '../assets/radio.mp3';\n`,
  'voices.js': `import CAST_TAPE from '../assets/cast.mp3';\n`,
  'comic.js': pictures('comic', 'SCENES') + pictures('faces', 'FACES'),
  'intro.js': pictures('intro', 'PICS'),
  'film.js': pictures('film', 'FACES'),
};

const pack = {
  name: 'pack',
  setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: at(`node_modules/${three}`) }));
    b.onResolve({ filter: /^packed:/ }, a => ({ path: at(`node_modules/${a.path.slice(7)}`) }));
    b.onLoad({ filter: /[\\/]src[\\/](brief|comic|film|intro|physics|radio|voices)\.js$/ }, a => {
      const name = a.path.split(/[\\/]/).pop();
      const code = packed[name].reduce(
        (text, [from, to]) => swap(text, from, to, `src/${name}`),
        fs.readFileSync(a.path, 'utf8'),
      );
      return { contents: (imports[name] || '') + code, loader: 'js' };
    });
  },
};

export const build = async () => {
  const { outputFiles, warnings } = await esbuild.build({
    entryPoints: [at('src/main.js')],
    bundle: true,
    write: false,
    format: 'esm',
    target: 'es2022',
    minify: true,
    charset: 'utf8',
    loader: { '.mp3': 'dataurl', '.webp': 'dataurl' },
    plugins: [pack],
    logLevel: 'warning',
  });
  // a warning is nearly always a mistake, such as a setting named twice
  if (warnings.length) throw new Error(`Not packed: ${warnings.map(w => w.text).join(', ')}`);
  const js = outputFiles[0].text;
  // either of these would end the script early, or hide its end
  if (/<\/script|<!--/i.test(js))
    throw new Error('The packed code contains text that breaks an inline script');

  const page = 'index.html';
  let html = read(page);
  html = swap(
    html,
    '<link rel="stylesheet" href="./styles.css" />',
    `<style>\n${read('styles.css')}</style>`,
    page,
  );
  const map = html.match(/ *<script type="importmap">[\s\S]*?<\/script>\n/)?.[0];
  if (!map?.includes(`three@${version('three')}/`))
    throw new Error('The three.js version in index.html and package.json must agree');
  html = swap(html, map, '', page);
  html = swap(
    html,
    '<script type="module" src="./src/main.js"></script>',
    `<script type="module">\n${js}</script>`,
    page,
  );
  // the pictures of the places come first, so that one of them can be shown at once
  html = swap(
    html,
    '      <script>\n        // the page is up',
    `      <script>window.VIEWS = ${JSON.stringify(views())};</script>\n      <script>\n        // the page is up`,
    page,
  );
  html = swap(
    html,
    'const view = k => `./assets/views/${k}.webp`;',
    'const view = k => window.VIEWS[k];',
    page,
  );
  // the picture on the start page is up before the script has been read
  html = swap(html, './assets/views/poster.webp', dataUrl('assets/views/poster.webp'), page);
  html = swap(
    html,
    '<!doctype html>\n',
    '<!doctype html>\n<!-- Made by npm run build. Edit src, index.html or styles.css instead. -->\n',
    page,
  );
  const out = new URL('sumi-mech.html', root);
  fs.writeFileSync(out, html);
  return out;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = await build();
  console.log(`Packed ${fileURLToPath(out)}  (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
}
