// Shape builders, and the list of solid things you can bump into.
import * as T from 'three';
import { scene } from './ink.js';

/* ---------- geometry kit ---------- */
const boxG = new T.BoxGeometry(1, 1, 1);
const solids = [];
const mesh = (g, m, p, ry = 0, s, par = scene) => {
  const o = new T.Mesh(g, m);
  p && o.position.set(...p);
  o.rotation.y = ry;
  s && o.scale.set(...s);
  par.add(o);
  return o;
};
// told about every new one: the grid in collision.js, once it has loaded
const solidMade = { tell: null };
const solid = (x, z, w, d, ry, y0, y1) => {
  const s = { x, z, w: w / 2, d: d / 2, c: Math.cos(ry), s: Math.sin(ry), y0, y1 };
  solids.push(s);
  solidMade.tell?.(s);
};
const block = (m, x, y, z, w, h, d, ry = 0, hit = true, par = scene) => {
  const o = mesh(boxG, m, [x, y + h / 2, z], ry, [w, h, d], par);
  if (hit && par === scene) solid(x, z, w, d, ry, y, y + h);
  return o;
};
const inst = (g, m, list, cols) => {
  const I = new T.InstancedMesh(g, m, Math.max(1, list.length)),
    o = new T.Object3D();
  I.count = list.length;
  list.forEach((e, i) => {
    o.position.set(e[0], e[1], e[2]);
    o.rotation.set(0, e[6] || 0, 0);
    o.scale.set(e[3], e[4], e[5]);
    o.updateMatrix();
    I.setMatrixAt(i, o.matrix);
    cols && I.setColorAt(i, cols[i]);
  });
  I.frustumCulled = false;
  scene.add(I);
  return I;
};
const beams = (m, list) => {
  const I = new T.InstancedMesh(boxG, m, list.length),
    o = new T.Object3D();
  list.forEach(([a, b, w, h], i) => {
    o.position.copy(a).lerp(b, 0.5);
    o.up.set(0, 1, 0);
    o.lookAt(b);
    o.scale.set(w, h || w, a.distanceTo(b) + w * 0.5);
    o.updateMatrix();
    I.setMatrixAt(i, o.matrix);
  });
  I.frustumCulled = false;
  scene.add(I);
  return I;
};
const surf = (nu, nv, f) => {
  const p = [],
    uv = [],
    ix = [];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const v = f(i / nu, j / nv);
      p.push(v.x, v.y, v.z);
      uv.push(i / nu, j / nv);
      if (i < nu && j < nv) {
        const a = i * (nv + 1) + j,
          b = a + nv + 1;
        ix.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
};
const paint = (g, f) => {
  const p = g.attributes.position,
    a = [];
  for (let i = 0; i < p.count; i++) {
    const c = f(p.getX(i), p.getY(i), p.getZ(i));
    a.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(a, 3));
  return g;
};

// many small things in one, so they cost as much to draw as one. Each is [geometry, colour, place, turn, size]
const weld = list => {
  const out = { position: [], normal: [], color: [], uv: [] },
    o = new T.Object3D();
  for (const [g0, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    o.position.set(...p);
    o.rotation.set(...r);
    o.scale.set(...s);
    o.updateMatrix();
    g.applyMatrix4(o.matrix);
    out.position.push(...g.attributes.position.array);
    out.normal.push(...g.attributes.normal.array);
    out.uv.push(...g.attributes.uv.array);
    for (let i = 0; i < g.attributes.position.count; i++) out.color.push(c.r, c.g, c.b);
    g.dispose();
  }
  const g = new T.BufferGeometry();
  for (const k in out) g.setAttribute(k, new T.Float32BufferAttribute(out[k], k === 'uv' ? 2 : 3));
  return g;
};

export { weld, beams, block, boxG, inst, mesh, paint, solid, solidMade, solids, surf };
