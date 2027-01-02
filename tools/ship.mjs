// Turns the 3D models in tools/models/ships into src/models/ships. So far that is the Shearwater, the company's airship.
// Run with: node tools/ship.mjs
//
// Every part keeps its name, and its triangles are sorted by paint. The model's nose points to +z and the game's to -z,
// so all of it is turned round here. The patches come as one part, and are taken apart into patch_1, patch_2 and so on,
// each with its own stitches, so that they can be mended one at a time.
import fs from 'node:fs';

const DIR = new URL('models/ships/', import.meta.url),
  OUT = new URL('../src/models/ships/', import.meta.url);

const read = (gltf, bin, i) => {
  const a = gltf.accessors[i],
    v = gltf.bufferViews[a.bufferView],
    at = (v.byteOffset || 0) + (a.byteOffset || 0),
    [get, size] = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2] }[
      a.componentType
    ];
  return Array.from({ length: a.count * (a.type === 'VEC3' ? 3 : 1) }, (_, k) => bin[get](at + k * size));
};
// what hangs together, as lists of triangles: a triangle is its paint and three corners in whole centimetres
const pieces = tris => {
  const up = new Map(),
    top = k => {
      while (up.get(k) !== k) k = up.get(k);
      return k;
    };
  for (const [, ...p] of tris) {
    const k = p.map(String);
    for (const q of k) if (!up.has(q)) up.set(q, q);
    for (const q of k) up.set(top(q), top(k[0]));
  }
  const l = new Map();
  for (const t of tris) {
    const k = top(String(t[1]));
    l.set(k, [...(l.get(k) ?? []), t]);
  }
  return [...l.values()];
};
const middle = tris =>
  [0, 1, 2].map(a => {
    const l = tris.flatMap(([, ...p]) => p.map(q => q[a]));
    return (Math.min(...l) + Math.max(...l)) / 2;
  });
// a patch is a piece of cloth, and the stitches nearest to it
const patches = tris => {
  const all = pieces(tris),
    cloth = all.filter(l => l[0][0] !== 'dark').map(l => ({ at: middle(l), l: [...l], own: l })),
    gap = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
  for (const l of all.filter(l => l[0][0] === 'dark')) {
    const at = middle(l),
      // from its edge and not its middle, as some are much larger than others
      far = c => Math.min(...c.own.flatMap(([, ...p]) => p.map(q => gap(q, at))));
    cloth.reduce((a, b) => (far(b) < far(a) ? b : a)).l.push(...l);
  }
  // from the nose to the tail
  return cloth.sort((a, b) => a.at[2] - b.at[2]).map(c => c.l);
};
const convert = name => {
  const file = fs.readFileSync(new URL(`${name}.glb`, DIR)),
    head = file.readUInt32LE(12),
    gltf = JSON.parse(file.subarray(20, 20 + head)),
    bin = file.subarray(28 + head),
    spots = [],
    tris = [],
    parts = {};
  const keep = (name, at, list) => {
    const first = spots.length / 3,
      seen = new Map(),
      paints = {};
    for (const [paint, ...p] of list)
      for (const q of p) {
        const k = q.join();
        if (!seen.has(k)) {
          seen.set(k, seen.size);
          spots.push(...q);
        }
        (paints[paint] ??= []).push(seen.get(k));
      }
    parts[name] = {
      at: at.map(v => +v.toFixed(3)),
      first,
      runs: Object.entries(paints).map(([paint, l]) => {
        const from = tris.length;
        for (const i of l) tris.push(i);
        return [paint, from, l.length];
      }),
    };
  };
  const walk = (i, [x, y, z]) => {
    const n = gltf.nodes[i],
      [a, b, c] = n.translation ?? [0, 0, 0],
      at = [x + a, y + b, z + c],
      list = [];
    if (n.matrix || n.scale?.some(v => Math.abs(v - 1) > 1e-4) || Math.abs(n.rotation?.[3] ?? 1) < 0.9999)
      throw new Error(`${n.name} is turned or scaled`);
    for (const p of n.mesh === undefined ? [] : gltf.meshes[n.mesh].primitives) {
      const P = read(gltf, bin, p.attributes.POSITION),
        I = p.indices === undefined ? P.slice(0, P.length / 3).map((_, i) => i) : read(gltf, bin, p.indices),
        spot = i => [-P[i * 3], P[i * 3 + 1], -P[i * 3 + 2]].map(v => Math.round(v * 100) + 0);
      for (let i = 0; i < I.length; i += 3)
        list.push([gltf.materials[p.material].name, ...I.slice(i, i + 3).map(spot)]);
    }
    const here = [-at[0], at[1], -at[2]];
    if (n.name === 'patches') patches(list).forEach((l, i) => keep(`patch_${i + 1}`, here, l));
    else if (list.length) keep(n.name, here, list);
    for (const c of n.children ?? []) walk(c, at);
  };
  for (const i of gltf.scenes[gltf.scene ?? 0].nodes) walk(i, [0, 0, 0]);
  const data = Buffer.concat(
    [Int16Array.from(spots), Uint16Array.from(tris)].map(a => Buffer.from(a.buffer)),
  ).toString('base64');
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(
    new URL(`${name}.js`, OUT),
    `// Made by tools/ship.mjs out of tools/models/ships/${name}.glb. Don't edit it here.
// parts: where each is, its first corner, and its runs of triangles: paint, first, how many
export default ${JSON.stringify({ spots: spots.length, parts, data })};
`,
  );
  console.log(`  ${name}: ${Object.keys(parts).length} parts, ${tris.length / 3} triangles`);
  for (const k in parts)
    if (k.startsWith('patch_')) {
      const { first, runs } = parts[k],
        n = runs.reduce((a, r) => a + r[2], 0) / 3;
      console.log(
        `    ${k}: ${runs.map(r => r[0]).join(' and ')}, ${n} triangles, at ${spots.slice(first * 3, first * 3 + 3).map(v => v / 100)}`,
      );
    }
};
for (const f of fs.readdirSync(DIR)) if (f.endsWith('.glb')) convert(f.replace('.glb', ''));
