// Turns the 3D models in tools/models/landmarks into src/models/landmarks. So far that is the Harbour Bridge.
// Run with: node tools/landmark.mjs
//
// A landmark comes in parts that can fall one by one. Each keeps its name and its place, and its triangles are sorted by
// paint. Where it stands in the world, and what makes it fall, is up to the game.
import fs from 'node:fs';

const DIR = new URL('models/landmarks/', import.meta.url),
  OUT = new URL('../src/models/landmarks/', import.meta.url);

const read = (gltf, bin, i) => {
  const a = gltf.accessors[i],
    v = gltf.bufferViews[a.bufferView],
    at = (v.byteOffset || 0) + (a.byteOffset || 0),
    [get, size] = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2] }[
      a.componentType
    ];
  return Array.from({ length: a.count * (a.type === 'VEC3' ? 3 : 1) }, (_, k) => bin[get](at + k * size));
};
const convert = name => {
  const file = fs.readFileSync(new URL(`${name}.glb`, DIR)),
    head = file.readUInt32LE(12),
    gltf = JSON.parse(file.subarray(20, 20 + head)),
    bin = file.subarray(28 + head),
    root = gltf.nodes[gltf.scenes[gltf.scene ?? 0].nodes[0]],
    spots = [],
    tris = [],
    parts = {};
  for (const n of root.children) {
    const part = gltf.nodes[n],
      first = spots.length / 3,
      seen = new Map(),
      paints = {};
    for (const q of [part, ...part.children.map(c => gltf.nodes[c])])
      if (q.rotation || q.scale || q.matrix) throw new Error(`${q.name} is turned or scaled`);
    for (const c of part.children)
      for (const p of gltf.meshes[gltf.nodes[c].mesh].primitives) {
        const P = read(gltf, bin, p.attributes.POSITION),
          l = (paints[gltf.materials[p.material].name] ??= []);
        for (const i of read(gltf, bin, p.indices)) {
          // in centimetres, and every corner once
          const at = [0, 1, 2].map(a => Math.round(P[i * 3 + a] * 100)),
            k = at.join();
          if (!seen.has(k)) {
            seen.set(k, seen.size);
            spots.push(...at);
          }
          l.push(seen.get(k));
        }
      }
    parts[part.name] = {
      at: (part.translation ?? [0, 0, 0]).map(v => +v.toFixed(3)),
      first,
      runs: Object.entries(paints).map(([paint, l]) => {
        const from = tris.length;
        for (const i of l) tris.push(i);
        return [paint, from, l.length];
      }),
    };
  }
  const data = Buffer.concat(
    [Int16Array.from(spots), Uint16Array.from(tris)].map(a => Buffer.from(a.buffer)),
  ).toString('base64');
  fs.writeFileSync(
    new URL(`${name}.js`, OUT),
    `// Made by tools/landmark.mjs out of tools/models/landmarks/${name}.glb. Don't edit it here.
// parts: where the middle of each is, its first corner, and its runs of triangles: paint, first, how many
export default ${JSON.stringify({ spots: spots.length, parts, data })};
`,
  );
  console.log(`  ${name}: ${Object.keys(parts).length} parts, ${tris.length / 3} triangles`);
};
for (const f of fs.readdirSync(DIR)) if (f.endsWith('.glb')) convert(f.replace('.glb', ''));
