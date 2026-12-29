// The mechs that nobody finished, in the Rust yards: the game's own machines with parts left off, rusted, and joined
// into one shape for each part of the map, so that dozens of them cost little to draw. Where they stand is in yards.js.
import * as T from 'three';
import { rnd } from './core.js';
import { YARDS } from './balance.js';
import { C, RUST, ink, scene } from './ink.js';
import { free, mats, mk } from './mechs.js';
import './weapon-models.js';
import { hulks } from './yards.js';

const OLD = ['#8a4a2e', '#75503c', '#7f7466', '#5f6d6b', '#94693c'].map(C),
  DARK = C('#2c2622'),
  BLOCK = 700;
// the corners of a shape, three for each triangle, without the triangles too small to matter on a wreck. Corners in one
// little box of space become the first of them. The models have thousands of narrow edges, and there are dozens of wrecks
const coarse = new Map();
const plain = (g, size) => {
  const key = `${g.uuid} ${size}`,
    // a giant wreck shows more
    grain = YARDS.grain / size;
  if (coarse.has(key)) return coarse.get(key);
  const p = g.attributes.position,
    n = g.index?.count ?? p.count,
    boxes = new Map(),
    out = [],
    first = i => {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v / grain)).join();
      if (!boxes.has(k)) boxes.set(k, i);
      return boxes.get(k);
    };
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => first(g.index ? g.index.getX(i + j) : i + j));
    if (a !== b && b !== c && c !== a) for (const q of [a, b, c]) out.push(p.getX(q), p.getY(q), p.getZ(q));
  }
  coarse.set(key, out);
  return out;
};
const blocks = new Map();
const bake = h => {
  const m = mk(h.k);
  free(m);
  const { root, torso, headg, arms, side, legs, pods } = m,
    leg = s => legs.find(l => l.key === s).h,
    part = {
      HD: headg,
      LA: arms.LA?.g,
      RA: arms.RA?.g,
      LT: side[-1],
      RT: side[1],
      LL: leg('LL'),
      RL: leg('RL'),
      top: torso,
    };
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  m.hip.position.y = 7.6 * m.K.leg;
  root.updateMatrixWorld(true);
  let from = root;
  const to = new T.Matrix4();
  if (h.limb) {
    // one leg, lying down
    from = leg('LL');
    to.makeRotationFromEuler(new T.Euler(Math.PI / 2, h.ry, 0, 'YXZ'))
      .setPosition(h.x, h.y, h.z)
      .multiply(new T.Matrix4().makeTranslation(0, 3.6, 0))
      .multiply(from.matrixWorld.clone().invert());
  } else {
    for (const s of h.lacks) if (part[s]) part[s].visible = false;
    for (const s of h.lacks) if (pods[s]?.g) pods[s].g.visible = false;
    to.compose(
      new T.Vector3(h.x, h.y, h.z),
      new T.Quaternion().setFromEuler(new T.Euler(0, h.ry, 0)),
      new T.Vector3(h.size, h.size, h.size),
    );
  }
  const key = `${Math.floor(h.x / BLOCK)},${Math.floor(h.z / BLOCK)}`;
  if (!blocks.has(key)) blocks.set(key, { p: [], c: [] });
  const B = blocks.get(key),
    coat = OLD[(rnd() * OLD.length) | 0],
    v = new T.Vector3(),
    col = new T.Color(),
    at = new T.Matrix4();
  const walk = o => {
    if (!o.visible) return;
    if (o.isMesh) {
      const p = plain(o.geometry, h.size);
      at.multiplyMatrices(to, o.matrixWorld);
      // bare primer here, old paint there, and glass long gone
      const own =
          o.material === mats.glass
            ? DARK
            : // pink is for enemies that can still shoot
              o.material === mats.pink
              ? coat
              : o.material.uniforms.uCol.value,
        rust = o.material === mats.frame ? 0.25 : 0.35 + rnd() * 0.6;
      col.copy(own).lerp(rnd() < 0.3 ? RUST : coat, rust);
      for (let i = 0; i < p.length; i += 3) {
        v.fromArray(p, i).applyMatrix4(at);
        B.p.push(v.x, v.y, v.z);
        B.c.push(col.r, col.g, col.b);
      }
    }
    o.children.forEach(walk);
  };
  walk(from);
};
if (hulks.length) {
  hulks.forEach(bake);
  const mat = ink({ c: C('#ffffff'), vc: 1, id: 0.85, lo: 0.42, hi: 0.92, ink: 0.36, flat: 1 });
  for (const { p, c } of blocks.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    scene.add(new T.Mesh(g, mat));
  }
  blocks.clear();
  coarse.clear();
}
