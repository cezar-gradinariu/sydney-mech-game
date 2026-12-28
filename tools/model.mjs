// Turns the 3D model of the Palm Cockatoo into src/palm-cockatoo.js, which the game can build a mech from at once.
// Run with: node tools/model.mjs
//
// The model has a joint for every limb, but its armour, drums and guns are welded together inside each. Here they are
// taken apart again, so that the bay can explode them and another gun can go on an arm. Left out: its outlines, because
// the game draws its own, its bolts, and its right leg, which is the left one in a mirror.
import fs from 'node:fs';

const FROM = new URL('models/palm-cockatoo.glb', import.meta.url),
  TO = new URL('../src/palm-cockatoo.js', import.meta.url),
  // from the model's metres to the game's
  SIZE = 1.35,
  // a loose piece of armour smaller than this is a bolt
  BOLT = 0.16,
  // shapes with this many triangles are turned on a lathe: drums, barrels, rams and thrusters
  ROUND = new Set([108, 156, 188, 312, 392]),
  // where both elbows are, from the shoulder
  ELBOW = { L: [0, -1.555, 0.07], R: [0, -1.64, 0.445] };

const file = fs.readFileSync(FROM),
  head = file.readUInt32LE(12),
  gltf = JSON.parse(file.subarray(20, 20 + head)),
  bin = file.subarray(28 + head),
  node = n => gltf.nodes.find(q => q.name === n);
const read = i => {
  const a = gltf.accessors[i],
    v = gltf.bufferViews[a.bufferView],
    at = (v.byteOffset || 0) + (a.byteOffset || 0),
    [get, size] = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2] }[
      a.componentType
    ];
  return Array.from({ length: a.count * (a.type === 'VEC3' ? 3 : 1) }, (_, k) => bin[get](at + k * size));
};
// the loose pieces a mesh is made of: triangles that share corners
const pieces = name => {
  const out = [];
  for (const p of gltf.meshes[node(`${name}_mesh`).mesh].primitives) {
    const P = read(p.attributes.POSITION),
      ids = new Map(),
      spots = [],
      up = [],
      root = k => (up[k] === k ? k : (up[k] = root(up[k]))),
      id = Array.from({ length: P.length / 3 }, (_, i) => {
        const q = P.slice(i * 3, i * 3 + 3),
          key = q.map(n => Math.round(n * 1000)).join();
        if (!ids.has(key)) {
          ids.set(key, spots.length);
          up.push(spots.length);
          spots.push(q);
        }
        return ids.get(key);
      }),
      I = p.indices === undefined ? id : read(p.indices).map(i => id[i]);
    for (let i = 0; i < I.length; i += 3) for (const q of [1, 2]) up[root(I[i + q])] = root(I[i]);
    const by = new Map();
    for (let i = 0; i < I.length; i += 3) {
      const r = root(I[i]);
      if (!by.has(r)) by.set(r, []);
      by.get(r).push(...I.slice(i, i + 3).map(k => spots[k]));
    }
    for (const l of by.values()) {
      const lo = [0, 1, 2].map(a => Math.min(...l.map(q => q[a]))),
        hi = [0, 1, 2].map(a => Math.max(...l.map(q => q[a]))),
        armour = gltf.materials[p.material].name === 'armor';
      if (armour && Math.max(...lo.map((n, a) => hi[a] - n)) < BOLT) continue;
      const paint = !armour ? 'dark' : ROUND.has(l.length / 3) ? 'drum' : 'plate';
      out.push({ l, lo, hi, mid: lo.map((n, a) => (n + hi[a]) / 2), paint });
    }
  }
  return out;
};

const parts = {};
const add = (name, paint, l) => (parts[`${name}.${paint}`] ??= []).push(...l);
// sorts a mesh into parts. `move` puts each corner where its part turns
const sort = (mesh, name, move = q => q) => {
  for (const c of pieces(mesh)) {
    const n = typeof name === 'function' ? name(c) : name;
    add(n, c.paint, c.l.map(move));
  }
};
const from = o => q => q.map((n, a) => n - o[a]);

// the hips stand turned, in the middle of a step. Here they face forward
const hip = node('thigh_L').translation,
  turn = Math.atan2(hip[2], hip[0]),
  [c, s] = [Math.cos(turn), Math.sin(turn)];
sort('pelvis', 'hips', ([x, y, z]) => [x * c + z * s, y - hip[1], z * c - x * s]);
sort('torso', ({ mid: [x, y], lo, hi }) => {
  const S = x < 0 ? 'R' : 'L';
  if (hi[1] < 0.95 && hi[2] < -0.5 && Math.abs(x) > 1.1) return `jets${S}`;
  if (hi[2] > 2.15 && Math.abs(x) < 0.9) return 'prow';
  return Math.abs(x) > 0.9 && lo[1] > 0.4 ? `flank${S}` : 'core';
});
sort('head', ({ mid: [x, y], lo, hi }) =>
  hi[1] > 1.8 || (lo[2] < -0.3 && Math.abs(x) < 1 && lo[1] > 0.2) || (lo[1] > 0.45 && hi[2] < 0.85)
    ? 'crest'
    : 'head',
);
const upper = ({ mid: [, y], lo }) => (y > 0.8 ? 'top' : lo[1] > -0.8 ? 'pad' : lo[1] > -1.55 ? 'arm' : '');
const armR = c => upper(c) || (c.lo[2] > 0.97 || c.hi[1] < -2.5 ? 'cannon' : 'fore'),
  armL = c => upper(c) || (c.paint === 'dark' || (c.paint === 'plate' && c.lo[1] < -2.05) ? 'pod' : 'elbow');
for (const [S, name] of [
  ['R', armR],
  ['L', armL],
])
  for (const q of pieces(`arm_${S}`)) {
    const n = name(q),
      low = /cannon|fore|pod|elbow/.test(n);
    add(low ? n : n + S, q.paint, low ? q.l.map(from(ELBOW[S])) : q.l);
  }
sort('barrels', 'barrels');
for (const n of ['thigh', 'knee', 'shin', 'foot']) sort(`${n}_L`, n);

// it looks along +z and the game along -z, so everything turns half a turn
const game = ([x, y, z]) => [-x, y, -z].map(n => +(n * SIZE).toFixed(4)),
  // the furthest any corner is, which is what the largest number stands for
  far =
    Object.values(parts)
      .flat(2)
      .reduce((a, n) => Math.max(a, Math.abs(n)), 0) *
    SIZE *
    1.001;
const list = {},
  spots = [],
  tris = [];
for (const [n, l] of Object.entries(parts)) {
  const seen = new Map(),
    from = [spots.length / 3, tris.length];
  for (const q of l) {
    const p = game(q).map(v => Math.round((v / far) * 32767)),
      key = p.join();
    if (!seen.has(key)) {
      seen.set(key, seen.size);
      spots.push(...p);
    }
    tris.push(seen.get(key));
  }
  list[n] = [...from, tris.length - from[1]];
}
const data = Buffer.concat([Int16Array.from(spots), Uint16Array.from(tris)].map(a => Buffer.from(a.buffer))),
  at = n => game(node(n).translation),
  barrels = game(node('barrels').translation.map((n, a) => n - ELBOW.R[a])),
  joints = {
    // from the middle of the hips
    hip: [-Math.hypot(hip[0], hip[2]) * SIZE, 0, 0].map(n => +n.toFixed(4)),
    torso: +((node('torso').translation[1] - hip[1]) * SIZE).toFixed(4),
    head: at('head'),
    knee: at('knee_L'),
    shin: at('shin_L'),
    foot: at('foot_L'),
    arm: at('arm_L'),
    elbowL: game(ELBOW.L),
    elbowR: game(ELBOW.R),
    barrels,
  };
fs.writeFileSync(
  TO,
  `// Made by tools/model.mjs out of tools/models/palm-cockatoo.glb. Don't edit it here.
// joints: where each limb is held by the one before. far: what the largest number stands for. spots: how many numbers
// are corners, three to a corner. parts: first corner, first index, how many indices
export default ${JSON.stringify({ joints, far: +far.toFixed(5), spots: spots.length, parts: list, data: data.toString('base64') })};
`,
);
console.log(`${Object.keys(list).length} parts, ${tris.length / 3} triangles, ${(data.length / 1e3) | 0} kB`);
for (const n in list) console.log(`  ${n}: ${list[n][2] / 3}`);
