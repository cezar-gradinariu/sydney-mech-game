// The faces that talk in the game: everybody in the campaign, in four moods, into assets/faces.
// node docs/comic/faces.mjs [who ...]     then docs/comic/faces.py makes the webp files
import fs from 'node:fs';
const R = new URL('../../', import.meta.url).pathname,
  O = R + 'tests/shots/faces/';
fs.mkdirSync(O, { recursive: true });
const { chromium } = await import(R + 'node_modules/playwright/index.mjs');
const gltf = fs
  .readFileSync(R + 'node_modules/three/examples/jsm/loaders/GLTFLoader.js', 'utf8')
  .replace("from '../utils/", "from '/nm/three/examples/jsm/utils/")
  // expressions come out wrong unless this is off while sparse values go in
  .replace(
    '				for ( let i = 0, il = sparseIndices.length;',
    '				const keepN = bufferAttribute.normalized; bufferAttribute.normalized = false;\n				for ( let i = 0, il = sparseIndices.length;',
  )
  .replace(
    /(if \( itemSize >= 5 \) throw new Error\([^\n]*\n\s*\})/,
    '$1\n bufferAttribute.normalized = keepN;',
  );
if (!gltf.includes('normalized = keepN')) throw 'GLTFLoader has changed';
// the ones who have no head of their own are put together from parts of the others
const { MADE, MOOD, TURN } = JSON.parse(fs.readFileSync(new URL('faces.json', import.meta.url)));
const all = [
    ...fs
      .readdirSync(R + 'tools/models/faces')
      .map(f => f.match(/^(\w+)\.glb$/)?.[1])
      .filter(Boolean),
    ...Object.keys(MADE),
  ],
  want = process.argv.slice(2),
  list = want.length ? want : all;
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--ignore-gpu-blocklist', '--use-angle=metal'],
});
const type = f =>
  /\.m?js$/.test(f) ? 'text/javascript' : /html$/.test(f) ? 'text/html' : 'application/octet-stream';
const one = async who => {
  const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', who, e.message));
  await p.route('**/*', r => {
    const u = new URL(r.request().url()).pathname;
    if (u === '/GLTFLoader.js') return r.fulfill({ contentType: 'text/javascript', body: gltf });
    const f =
      u === '/'
        ? R + 'docs/comic/heads.html'
        : u.startsWith('/nm/')
          ? R + 'node_modules/' + u.slice(4)
          : R + 'tools/models/faces/' + u.slice(3);
    return fs.existsSync(f)
      ? r.fulfill({ contentType: type(f), body: fs.readFileSync(f) })
      : r.fulfill({ status: 404, body: '' });
  });
  await p.goto('http://comic.test/');
  await p.waitForFunction('window.ready');
  await p.evaluate(f => load(f), MADE[who] ?? who + '.glb');
  for (const [mood, usual] of Object.entries(MOOD)) {
    const d = await p.evaluate(
      ([yaw, f]) => {
        U.st.value = 1;
        U.bgOn.value = 0;
        face(f);
        shot(yaw, 'x');
        shot(yaw, 'x');
        return document.querySelector('canvas').toDataURL('image/png');
      },
      [TURN, { ...usual, ...MADE[who]?.mood?.[mood] }],
    );
    fs.writeFileSync(`${O}${who}-${mood}.png`, Buffer.from(d.split(',')[1], 'base64'));
  }
  await p.close();
};
// a few at a time
const left = [...list];
await Promise.all(
  [1, 2, 3, 4].map(async () => {
    while (left.length) await one(left.shift());
  }),
);
await b.close();
