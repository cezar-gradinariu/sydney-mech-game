// Turns the 3D models of houses in tools/models/houses into src/models/houses, one file for each family.
// Run with: node tools/house.mjs, or with the names of the families that changed
//
// Every loose piece of a model is sorted by what it is, so that the game can leave out the jetty of a house away from the
// water and the trees of one under the ground, and can draw one far off from its large pieces alone. The models' own
// outlines are left out, because the game draws its own.
import fs from 'node:fs';
import { PALETTES as HOMES } from './models/houses/paint.js';
import { PALETTES as ROWS } from './models/houses/Sydney Terraces/paint.js';

const PALETTES = { ...HOMES, terrace: ROWS.terrace },
  // where the models of a family are, if not in a folder with its name
  FOLDER = { terrace: 'Sydney Terraces' },
  // terraces stand wall to wall, so each is only as wide as its list says: a sill or a gutter may reach over the line
  WIDTH = Object.fromEntries(
    JSON.parse(fs.readFileSync(new URL('models/houses/Sydney Terraces/terraces.json', import.meta.url))).map(
      q => [`${FOLDER.terrace}/${q.file}`, q.width],
    ),
  ),
  DIR = new URL('models/houses/', import.meta.url),
  OUT = new URL('../src/models/houses/', import.meta.url),
  // a piece whose box has a side of this many square metres can be seen from far away
  LARGE = 11,
  // walls at least this high and this big, in metres and square metres, belong to a building you can bump into
  WALL = [1.9, 9];

const read = (gltf, bin, i) => {
  const a = gltf.accessors[i],
    v = gltf.bufferViews[a.bufferView],
    at = (v.byteOffset || 0) + (a.byteOffset || 0),
    [get, size] = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2] }[
      a.componentType
    ];
  return Array.from({ length: a.count * (a.type === 'VEC3' ? 3 : 1) }, (_, k) => bin[get](at + k * size));
};
const edges = l => {
  const lo = [0, 1, 2].map(a => l.reduce((m, q) => Math.min(m, q[a]), Infinity)),
    hi = [0, 1, 2].map(a => l.reduce((m, q) => Math.max(m, q[a]), -Infinity));
  return { lo, hi };
};
// triangles that share corners
const pieces = (P, I) => {
  const ids = new Map(),
    up = [],
    root = k => {
      while (up[k] !== k) k = up[k] = up[up[k]];
      return k;
    },
    spots = [],
    id = Array.from({ length: P.length / 3 }, (_, i) => {
      const q = P.slice(i * 3, i * 3 + 3),
        key = q.map(n => Math.round(n * 100)).join();
      if (!ids.has(key)) {
        ids.set(key, spots.length);
        up.push(spots.length);
        spots.push(q);
      }
      return ids.get(key);
    });
  for (let i = 0; i < I.length; i += 3) for (const q of [1, 2]) up[root(id[I[i + q]])] = root(id[I[i]]);
  const by = new Map();
  for (let i = 0; i < I.length; i += 3) {
    const r = root(id[I[i]]);
    if (!by.has(r)) by.set(r, []);
    by.get(r).push(...[0, 1, 2].map(k => spots[id[I[i + k]]]));
  }
  return [...by.values()];
};

const convert = name => {
  const file = fs.readFileSync(new URL(name, DIR)),
    head = file.readUInt32LE(12),
    gltf = JSON.parse(file.subarray(20, 20 + head)),
    bin = file.subarray(28 + head),
    all = [];
  let hub = null;
  const visit = (n, off) => {
    const q = gltf.nodes[n],
      at = off.map((v, a) => v + (q.translation?.[a] ?? 0));
    if (q.rotation || q.scale || q.matrix) throw new Error(`${name}: ${q.name} is turned or scaled`);
    if (q.name === 'windmill_rotor') hub = at.map(v => +v.toFixed(2));
    if (q.mesh !== undefined && !q.name.endsWith('_ink'))
      for (const p of gltf.meshes[q.mesh].primitives) {
        const P = read(gltf, bin, p.attributes.POSITION),
          I = p.indices === undefined ? [...Array(P.length / 3).keys()] : read(gltf, bin, p.indices);
        for (const l of pieces(P, I)) {
          const moved = l.map(v => v.map((n, a) => n + at[a]));
          all.push({
            slot: gltf.materials[p.material].name,
            l: moved,
            ...edges(moved),
            turns: q.name.startsWith('windmill_rotor'),
          });
        }
      }
    for (const c of q.children ?? []) visit(c, at);
  };
  gltf.scenes[gltf.scene ?? 0].nodes.forEach(n => visit(n, [0, 0, 0]));
  const harbour = name.startsWith('harbour'),
    leaves = all.filter(p => p.slot === 'leaves'),
    // a trunk stands under its leaves, and a branch runs up into them
    under = p =>
      p.slot === 'wood' &&
      p.hi[1] > 3.4 &&
      leaves.some(
        q => [0, 2].every(a => p.hi[a] > q.lo[a] - 0.4 && p.lo[a] < q.hi[a] + 0.4) && p.hi[1] > q.lo[1] - 1,
      );
  // where the terrace of a house by the water ends
  const front = Math.max(
    ...all
      .filter(p => p.slot === 'paving' && (p.hi[0] - p.lo[0]) * (p.hi[2] - p.lo[2]) > 90)
      .map(p => p.hi[2]),
  );
  for (const p of all) {
    const size = p.hi.map((v, a) => v - p.lo[a]);
    p.size = size;
    p.sort = p.turns
      ? 'turn'
      : p.slot === 'leaves' || (under(p) && Math.max(size[0], size[2]) < 4)
        ? 'tree'
        : // the jetty, and the boat shed at the end of it
          harbour && p.lo[2] > front - 0.2 && p.slot !== 'paving'
          ? 'jetty'
          : 'home';
    p.large =
      Math.max(size[0] * size[2], size[0] * size[1], size[1] * size[2]) > LARGE &&
      p.slot !== 'door' &&
      p.l.length > 3;
  }
  // the piles of a jetty reach the bed of the harbour
  for (const p of all) if (p.sort === 'jetty') for (const q of p.l) if (q[1] < -2) q[1] = -7;
  // the buildings: walls that touch belong together. A terrace is part of what stands on it
  // of a terrace it is every wall higher than a person, and the walls of its yard are not
  let boxes = all
    .filter(
      p =>
        p.sort === 'home' &&
        ((WIDTH[name] && /^walls/.test(p.slot) && p.size[1] > 2.2) ||
          (/^walls/.test(p.slot) && p.size[1] > WALL[0] && p.size[0] * p.size[2] > WALL[1]) ||
          (harbour && p.slot === 'paving' && p.size[0] * p.size[2] > 90) ||
          (p.slot === 'wood' && p.size[0] * p.size[2] > 50 && p.size[1] < 1)),
    )
    .map(p => ({ lo: [...p.lo], hi: [...p.hi] }));
  if (WIDTH[name] && boxes.length) {
    const { lo, hi } = edges(boxes.flatMap(b => [b.lo, b.hi]));
    [lo[0], hi[0]] = [-WIDTH[name] / 2, WIDTH[name] / 2];
    boxes = [{ lo, hi }];
  }
  for (let hit = true; hit;) {
    hit = false;
    for (let i = 0; i < boxes.length && !hit; i++)
      for (let j = i + 1; j < boxes.length && !hit; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        if (![0, 2].every(k => a.lo[k] < b.hi[k] + 0.3 && b.lo[k] < a.hi[k] + 0.3)) continue;
        for (let k = 0; k < 3; k++) {
          a.lo[k] = Math.min(a.lo[k], b.lo[k]);
          a.hi[k] = Math.max(a.hi[k], b.hi[k]);
        }
        boxes.splice(j, 1);
        hit = true;
      }
  }
  // each as high as its roof, and the largest first
  const roofs = all.filter(p => p.sort === 'home' && /^(roof|walls)/.test(p.slot));
  boxes = boxes
    .map(({ lo, hi }) => {
      const mid = [0, 2].map(a => (lo[a] + hi[a]) / 2),
        top = roofs
          .filter(p => p.lo[0] < mid[0] + 2 && p.hi[0] > mid[0] - 2 && p.lo[2] < hi[2] && p.hi[2] > lo[2])
          .reduce((m, p) => Math.max(m, p.hi[1]), hi[1]);
      return [...mid, hi[0] - lo[0], hi[2] - lo[2], top].map(v => +v.toFixed(2));
    })
    // stockyards aren't buildings
    .filter(b => b[4] > 2.2)
    .sort((a, b) => b[2] * b[3] - a[2] * a[3]);
  if (!boxes.length) throw new Error(`${name} has no walls`);
  // how much room it needs, without its trees and its jetty
  const { lo, hi } = edges(all.filter(p => p.sort === 'home').flatMap(p => p.l));
  if (WIDTH[name]) [lo[0], hi[0]] = [-WIDTH[name] / 2, WIDTH[name] / 2];
  // corners in centimetres, and triangles in runs of one paint and one sort
  const spots = [],
    tris = [],
    runs = [],
    seen = new Map(),
    key = p => [p.slot, p.sort, +p.large].join();
  all.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  for (const p of all) {
    if (runs.at(-1)?.key !== key(p)) runs.push({ key: key(p), from: tris.length });
    for (const q of p.l) {
      const c = q.map((v, a) => Math.round((v - (p.turns ? hub[a] : 0)) * 100)),
        k = c.join();
      if (!seen.has(k)) {
        seen.set(k, seen.size);
        spots.push(...c);
      }
      tris.push(seen.get(k));
    }
  }
  const data = Buffer.concat(
      [Int16Array.from(spots), Uint16Array.from(tris)].map(a => Buffer.from(a.buffer)),
    ),
    out = {
      n: name.split('/')[1].replace('.glb', ''),
      room: [lo[0], hi[0], lo[2], hi[2]].map(v => +v.toFixed(2)),
      boxes,
      ...(hub ? { hub } : {}),
      runs: runs.map(({ key, from }, i) => {
        const [slot, sort, large] = key.split(',');
        return [slot, sort, +large, from, (runs[i + 1]?.from ?? tris.length) - from];
      }),
      spots: spots.length,
      data: data.toString('base64'),
    };
  const count = f => all.filter(f).reduce((n, p) => n + p.l.length / 3, 0);
  console.log(
    `  ${out.n}: ${tris.length / 3} triangles, ${count(p => p.large && p.sort === 'home')} from afar, room ${out.room}, ${boxes.length} buildings, first ${boxes[0]}`,
  );
  return out;
};

const families = Object.keys(PALETTES),
  asked = process.argv.slice(2);
for (const f of asked.length ? asked : families) {
  const list = fs
      .readdirSync(new URL(`${FOLDER[f] ?? f}/`, DIR))
      .filter(n => n.endsWith('.glb'))
      .sort()
      .map(n => convert(`${FOLDER[f] ?? f}/${n}`)),
    // what a palette leaves out keeps the colour of the model
    first = fs.readdirSync(new URL(`${FOLDER[f] ?? f}/`, DIR)).filter(n => n.endsWith('.glb')),
    base = {};
  for (const n of first) {
    const file = fs.readFileSync(new URL(`${FOLDER[f] ?? f}/${n}`, DIR)),
      gltf = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));
    for (const m of gltf.materials) {
      const c = m.pbrMetallicRoughness?.baseColorFactor;
      if (c && m.name !== 'ink')
        base[m.name] ??= `#${c
          .slice(0, 3)
          .map(v =>
            Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255)
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')}`;
    }
  }
  fs.writeFileSync(
    new URL(`${f}.js`, OUT),
    `// Made by tools/house.mjs out of tools/models/houses/${FOLDER[f] ?? f}. Don't edit it here.
// base, paints: the colours of its parts, and the sets to choose from. room: the lowest and highest x, then z. boxes: each
// building's middle x and z, width, depth and height, the house first. hub: the middle of the windmill. runs: paint, sort, whether it can be
// seen from afar, first corner, how many
export default ${JSON.stringify({ base, paints: PALETTES[f], homes: list })};
`,
  );
}
