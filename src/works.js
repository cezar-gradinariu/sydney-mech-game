// Things people built out in the open that a fight can break: bridges in sections, and fuel tanks. Only their shapes
// and places. What happens to them is in hazards.js.
import * as T from 'three';
import { V, lerp } from './core.js';
import { MAP, darling, inBed } from './maps.js';
import { FUEL, SPAN } from './balance.js';
import { H, sd as water, terrain } from './geography.js';
import { C, PINK, ink, scene } from './ink.js';
import { beams, boxG, inst, solid, solids } from './geometry.js';

/* ---------- bridges ---------- */
// each runs from a point in a direction, and is cut into sections: where one starts and ends along it, and how high.
// limit: tonnes it carries, if it matters. A section with no `hp` never breaks
const spans = [];
// draw: makes what a section looks like, from one end to the other. Without it, each is a plain box of `mat`
const span = ({ at, dir, wide, thick = 4, mat, limit = 0, secs, draw }) => {
  const b = { at, dir, half: wide / 2, limit, secs: [], strain: 0 },
    ry = Math.atan2(dir[0], dir[1]),
    P = (s, y) => V(at[0] + dir[0] * s, y, at[1] + dir[1] * s);
  for (const [i, [s0, s1, y0, y1, hp]] of secs.entries()) {
    const a = P(s0, y0),
      e = P(s1, y1),
      o = draw ? draw(a, e, i) : new T.Mesh(boxG, mat),
      k = { b, s0, s1, y0, y1, hp, full: hp, o, solids: [], dead: false };
    if (!draw) {
      o.position.copy(a).lerp(e, 0.5);
      o.lookAt(e);
      o.scale.set(wide, thick, a.distanceTo(e) + 0.5);
      scene.add(o);
    }
    k.home = [o.position.clone(), o.quaternion.clone()];
    const n = Math.ceil((s1 - s0) / 30);
    for (let i = 0; i < n; i++) {
      const m = a.clone().lerp(e, (i + 0.5) / n);
      solid(m.x, m.z, wide, a.distanceTo(e) / n, ry, m.y - thick * 0.75, m.y + thick / 2);
      const s = solids.at(-1);
      s.deck = 1;
      if (hp) Object.assign(s, { kind: 'b', ref: 0, sec: k });
      k.solids.push(s);
    }
    k.top = thick / 2;
    b.secs.push(k);
  }
  spans.push(b);
  return b;
};
// the section under a point, and how high its top is there
const onSpan = (x, z) => {
  for (const b of spans) {
    const dx = x - b.at[0],
      dz = z - b.at[1];
    if (Math.abs(-dx * b.dir[1] + dz * b.dir[0]) > b.half) continue;
    const s = dx * b.dir[0] + dz * b.dir[1];
    for (const k of b.secs)
      if (!k.dead && s >= k.s0 && s <= k.s1)
        return { k, y: lerp(k.y0, k.y1, (s - k.s0) / (k.s1 - k.s0)) + k.top };
  }
  return null;
};
// a timber bridge over the narrowest stretch of water near a point
const cross = (x, z) => {
  // a bridge doesn't go when the river does
  const sd = MAP.dry ? darling : water;
  let best = null;
  for (let q = -420; q <= 420; q += 4) {
    const d = sd(x, z + q);
    if (!best || d < best[0]) best = [d, z + q];
  }
  const c = [x, best[1]],
    reach = (a, w) => {
      let r = 0;
      while (r < 240 && sd(c[0] + Math.sin(a) * r * w, c[1] + Math.cos(a) * r * w) < 7) r += 2;
      return r;
    };
  let way = 0,
    least = 1e9;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI,
      l = reach(a, 1) + reach(a, -1);
    if (l < least) [least, way] = [l, a];
  }
  const s0 = -reach(way, -1) - 7,
    s1 = reach(way, 1) + 7,
    dir = [Math.sin(way), Math.cos(way)],
    y = s => H(c[0] + dir[0] * s, c[1] + dir[1] * s),
    top = Math.max(y(s0), y(s1), 3) + 1.4,
    n = Math.max(3, Math.round((s1 - s0) / SPAN.section)),
    ramp = 16,
    secs = [[s0 - ramp, s0, y(s0 - ramp) - 1.2, top]];
  for (let i = 0; i < n; i++)
    secs.push([lerp(s0, s1, i / n), lerp(s0, s1, (i + 1) / n), top, top, SPAN.timber]);
  secs.push([s1, s1 + ramp, top, y(s1 + ramp) - 1.2]);
  const wood = ink({ c: C('#8a6a44'), id: 0.8, lo: 0.35, hi: 0.85, ink: 0.45, two: 1 });
  span({ at: c, dir, wide: 17, thick: 1.6, mat: wood, limit: SPAN.limit, secs });
  // trestles stay standing when the deck goes
  const legs = [];
  for (let i = 0; i <= n; i++)
    for (const o of [-6, 6]) {
      const s = lerp(s0, s1, i / n),
        X = c[0] + dir[0] * s - dir[1] * o,
        Z = c[1] + dir[1] * s + dir[0] * o;
      legs.push([V(X, terrain(X, Z) - 2, Z), V(X, top - 0.9, Z), 1.1]);
    }
  beams(wood, legs);
};
for (const [x, z] of MAP.bridges || []) cross(x, z);

// keeps rocks and trees off bridges and the ways onto them
const byBridge = (x, z, r) =>
  spans.some(b => {
    const dx = x - b.at[0],
      dz = z - b.at[1],
      s = dx * b.dir[0] + dz * b.dir[1];
    return (
      Math.abs(-dx * b.dir[1] + dz * b.dir[0]) < b.half + r &&
      s > b.secs[0].s0 - r - 25 &&
      s < b.secs.at(-1).s1 + r + 25
    );
  });

/* ---------- fuel tanks ---------- */
const tanks = [];
let tankI = [];
// a group where somebody would keep fuel, on the nearest flat, open ground to each of the map's places for it. Called
// once everything else is standing
const stockFuel = () => {
  // far enough from the huts that one going up leaves them standing
  const clear = s => (s.kind === 'h' && !MAP.city ? FUEL.reach : 13),
    free = (x, z) =>
      water(x, z) > 14 &&
      !inBed(x, z) &&
      Math.hypot(H(x + 9, z) - H(x - 9, z), H(x, z + 9) - H(x, z - 9)) < 3.4 &&
      !byBridge(x, z, 10) &&
      !solids.some(s => Math.hypot(s.x - x, s.z - z) < Math.hypot(s.w, s.d) + clear(s));
  MAP.fuel.forEach(([cx, cz], n) => {
    for (let i = 0; i < 900; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i) * 6,
        x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r;
      if (!free(x, z)) continue;
      for (let k = 0; k < 3 - (n % 2); k++) {
        const X = x + Math.cos(a + k * 2.1) * 6.5,
          Z = z + Math.sin(a + k * 2.1) * 6.5;
        tanks.push({ x: X, z: Z, y: terrain(X, Z), r: 3.4, h: 8 });
      }
      break;
    }
  });
  const round = new T.CylinderGeometry(1, 1, 1, 16),
    put = (mat, y, r, h) =>
      inst(
        round,
        mat,
        tanks.map(t => [t.x, t.y + y, t.z, t.r * r, h, t.r * r]),
      );
  tankI = [
    put(ink({ c: C('#d9d4c8'), id: 0.7, lo: 0.1, hi: 0.6, ink: 0.35 }), 3.6, 1, 9),
    // a band in the colour of warnings
    put(ink({ c: PINK, id: 0.55, lo: 0.5, hi: 0.9, ink: 0.12 }), 5.6, 1.03, 1.3),
    put(ink({ c: C('#4b4740'), id: 0.9, lo: 0.45, hi: 0.9, ink: 0.4 }), 8.4, 0.55, 0.9),
  ];
  tanks.forEach((t, i) => {
    t.at = tankI.map(I => {
      const m = new T.Matrix4();
      I.getMatrixAt(i, m);
      return m;
    });
    solid(t.x, t.z, t.r * 1.8, t.r * 1.8, 0, t.y - 2, t.y + 8.8);
    t.s = Object.assign(solids.at(-1), { kind: 'f', ref: i });
  });
};
const gone = new T.Matrix4().makeScale(0, 0, 0);
const showTank = (i, on) =>
  tankI.forEach((I, k) => {
    I.setMatrixAt(i, on ? tanks[i].at[k] : gone);
    I.instanceMatrix.needsUpdate = true;
  });

export { byBridge, onSpan, showTank, span, spans, stockFuel, tanks };
