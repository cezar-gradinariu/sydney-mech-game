// What stays on the ground for the rest of the fight: scrap, clods, splinters and oil. Once a piece lies still it is
// written down here once and costs nothing more, so there can be thousands.
import * as T from 'three';
import { V } from './core.js';
import { scene } from './ink.js';

const beds = [];
// room for `n` pieces of one shape. When it is full the oldest makes way
const bed = (n, g, m) => {
  const I = new T.InstancedMesh(g, m, n);
  I.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  I.frustumCulled = false;
  I.count = 0;
  // too small to throw a shadow worth drawing
  I.small = true;
  let next = 0;
  scene.add(I);
  const b = {
    I,
    lay(matrix, c) {
      const i = next++ % n;
      I.setMatrixAt(i, matrix);
      I.instanceColor.setXYZ(i, c?.r ?? 1, c?.g ?? 1, c?.b ?? 1);
      I.count = Math.min(next, n);
      I.instanceMatrix.addUpdateRange(i * 16, 16);
      I.instanceColor.addUpdateRange(i * 3, 3);
      I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = true;
    },
    clear() {
      next = I.count = 0;
    },
  };
  beds.push(b);
  return b;
};

/* ---------- things made of many meshes ---------- */
// the same ink, for corners that carry their own shape and place with them
const baked = new Map();
const still = m => {
  if (!baked.has(m)) {
    const k = m.clone();
    k.uniforms = m.uniforms;
    k.defines = { ...m.defines, BAKED: 1 };
    baked.set(m, k);
  }
  return baked.get(m);
};
const nm = new T.Matrix3(),
  p = V(0, 0, 0);
// joins meshes that won't move again into one for each ink, where they stand, and gives those back
const bake = list => {
  const by = new Map();
  for (const o of list) {
    o.updateWorldMatrix(true, false);
    const { geometry: g, matrixWorld: w } = o,
      { position, normal, color } = g.attributes,
      uv = g.attributes.uv,
      size = V(0, 0, 0).setFromMatrixScale(w),
      n = (g.index ?? position).count;
    nm.getNormalMatrix(w);
    for (const { start, count, materialIndex } of Array.isArray(o.material)
      ? g.groups
      : [{ start: 0, count: n, materialIndex: 0 }]) {
      const m = Array.isArray(o.material) ? o.material[materialIndex] : o.material;
      if (!by.has(m)) by.set(m, { position: [], normal: [], aO: [], aM: [], uv: [], color: [] });
      const to = by.get(m);
      for (let i = start; i < Math.min(n, start + count); i++) {
        const v = g.index ? g.index.getX(i) : i;
        p.fromBufferAttribute(position, v);
        to.aO.push(p.x * size.x, p.y * size.y, p.z * size.z);
        p.applyMatrix4(w);
        to.position.push(p.x, p.y, p.z);
        p.fromBufferAttribute(normal, v);
        to.aM.push(p.x, p.y, p.z);
        p.applyMatrix3(nm).normalize();
        to.normal.push(p.x, p.y, p.z);
        to.uv.push(uv?.getX(v) ?? 0, uv?.getY(v) ?? 0);
        to.color.push(color?.getX(v) ?? 1, color?.getY(v) ?? 1, color?.getZ(v) ?? 1);
      }
    }
  }
  return [...by].map(([m, l]) => {
    const g = new T.BufferGeometry();
    for (const k in l)
      if (k !== 'color' || m.vertexColors)
        g.setAttribute(k, new T.Float32BufferAttribute(l[k], k === 'uv' ? 2 : 3));
    const o = new T.Mesh(g, still(m));
    o.matrixAutoUpdate = false;
    scene.add(o);
    return o;
  });
};
const unbake = l => {
  for (const o of l) {
    scene.remove(o);
    o.geometry.dispose();
  }
  l.length = 0;
};
/* ---------- wrecks ---------- */
// what is left of the waves before this one: where each lies, and its meshes
const hulks = [];
// everything of it that can be seen
const seen = root => {
  const l = [];
  root.traverseVisible(o => o.isMesh && l.push(o));
  return l;
};
const hulk = (m, ...loose) =>
  hulks.push({ x: m.p.x, y: m.p.y, z: m.p.z, cold: m.felled, l: bake([m.root, ...loose].flatMap(seen)) });
const sweep = () => {
  beds.forEach(b => b.clear());
  for (const h of hulks) unbake(h.l);
  hulks.length = 0;
};

export { bake, bed, hulk, hulks, sweep, unbake };
