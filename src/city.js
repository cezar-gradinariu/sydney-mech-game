// Sydney's land, towers and houses, and the few huts elsewhere.
import * as T from 'three';
import { V, rnd, sm } from './core.js';
import { MAP, onTrack } from './maps.js';
import { ROAD } from './balance.js';
import { BA, BB, G, H, LANDS, hill, ll, park, sd, segD } from './geography.js';
import { C, GRN, PINK, TINT, ink } from './ink.js';
import { weld, boxG, inst, mesh, paint, solid, solids, surf } from './geometry.js';

/* ---------- land ---------- */
if (MAP.city) {
  const mLand = ink({ mode: 3, c: C(TINT.ground), id: 0.3, ink: 0.12 });
  for (const P of LANDS) {
    const s = new T.Shape(P.map(([x, z]) => new T.Vector2(x, -z)));
    const g = new T.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    mesh(g, mLand, [0, -3, 0]);
  }
  {
    const g = new T.PlaneGeometry(G.w, G.h, 150, 136);
    g.rotateX(-Math.PI / 2);
    g.translate(G.x0 + G.w / 2, 0, G.z0 + G.h / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const h = hill(p.getX(i), p.getZ(i));
      p.setY(i, h > 0 ? 3 + h : -4);
    }
    g.computeVertexNormals();
    mesh(g, mLand);
  }
}
/* ---------- city ---------- */
const nearB = (x, z) => segD(x, z, BA, BB);
const towers = [],
  houses = [],
  crowns = [],
  footings = [];
const fits = (x, z, r) =>
  !(Math.abs(x) < 105 && z > -140 && z < 150) && sd(x, z) > r && park(x, z) < 0.05 && nearB(x, z) > r + 30;
// what stands in Sydney already: x, z, half its width and depth, and which way it faces
const TAKEN = MAP.city
  ? [
      [...ll(-33.8704, 151.2088), 16, 16, 0],
      [...ll(-33.8615, 151.2022), 25, 25, 0],
      // the ferry terminal, the wharf beside it, and a pylon of the bridge
      [-480, 205, 17, 97, 0],
      [-428, 190, 17, 120, 0],
      [-425, -987, 6, 6, 0],
    ]
  : [];
// every building stands square to the streets, so in their own directions they are plain boxes: u, v, half sizes
const lots = new Map(),
  cs = Math.cos(ROAD.askew),
  sn = Math.sin(ROAD.askew);
// the nearest place to x, z that is off the streets, dry, and clear of whatever stands there, or null
const lot = (x, z, w, d) => {
  const half = [w / 2, d / 2],
    from = [x * cs + z * sn, z * cs - x * sn];
  for (let k = 0; k < 24; k++) {
    const p = from.map((q, i) => {
      const a = q + (k ? (i ? Math.sin(k * 2.4) : Math.cos(k * 2.4)) * Math.sqrt(k) * 5 : 0),
        g = ROAD.grid[i],
        street = Math.round(a / g) * g,
        need = half[i] + ROAD.wide.sydney + 2;
      return Math.abs(a - street) < need ? street + (a < street ? -need : need) : a;
    });
    const X = p[0] * cs - p[1] * sn,
      Z = p[0] * sn + p[1] * cs,
      reach = Math.hypot(...half);
    if (!fits(X, Z, reach + 3)) continue;
    if (TAKEN.some(([a, b, i, j]) => Math.abs(X - a) < i + reach && Math.abs(Z - b) < j + reach)) continue;
    const cell = p.map(a => Math.floor(a / 60)),
      near = [];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) near.push(...(lots.get(`${cell[0] + i},${cell[1] + j}`) ?? []));
    if (near.some(q => [0, 1].every(i => Math.abs(q[i] - p[i]) < q[i + 2] + half[i] + 2))) continue;
    const key = cell.join();
    lots.has(key) || lots.set(key, []);
    lots.get(key).push([...p, ...half]);
    return [X, Z];
  }
  return null;
};
if (MAP.city) {
  const A = ROAD.askew;
  for (let i = -40; i < 40; i++)
    for (let j = -30; j < 45; j++) {
      const u = i * 72 + rnd() * 10,
        v = j * 72 + rnd() * 10,
        x = u * Math.cos(A) - v * Math.sin(A) - 300,
        z = u * Math.sin(A) + v * Math.cos(A) + 900;
      const cbd = z > 560 && x > -1160 && x < -190 && z < 2000,
        ns = Math.hypot(x + 720, z + 1930) < 420;
      if ((cbd || ns) && fits(x, z, 26) && Math.hypot(x + 600, z - 1510) > 45 && rnd() > 0.1) {
        const w = 26 + rnd() * 18,
          d = 26 + rnd() * 18,
          k = cbd ? sm(520, 900, z) * 0.7 + 0.3 : 0.55,
          h = (34 + Math.pow(rnd(), 1.4) * 205) * k,
          crown = h > 90 && rnd() > 0.35 && 12 + rnd() * 10,
          at = lot(x, z, w, d);
        if (!at) continue;
        const y = H(...at);
        towers.push([at[0], y + h / 2 - 3, at[1], w, h + 6, d, -A]);
        solid(...at, w, d, -A, 0, y + h);
        const so = solids.at(-1);
        Object.assign(so, { ref: towers.length - 1, h, kind: 't' });
        if (crown) {
          crowns.push([at[0], y + h + 5, at[1], w * 0.62, crown, d * 0.62, -A]);
          so.cr = crowns.length - 1;
        }
      }
    }
  let hc = 0;
  for (let i = -90; i < 90; i++)
    for (let j = -80; j < 80; j++) {
      const x = i * 36 + rnd() * 15 + 200,
        z = j * 36 + rnd() * 15 - 100;
      if (x < G.x0 + 100 || x > G.x0 + G.w - 100 || z < G.z0 + 100 || z > G.z0 + G.h - 300) continue;
      if ((z > 540 && x > -1180 && x < -170) || Math.hypot(x + 720, z + 1930) < 440) continue;
      if (
        !fits(x, z, 20) ||
        rnd() < 0.3 ||
        Math.hypot(x + 100, z + 250) > 2900 ||
        (Math.abs(x + 330) < 190 && Math.abs(z - 530) < 50)
      )
        continue;
      const t = rnd() < 0.045,
        // square to the street, or very nearly
        a = (rnd() - 0.5) * 0.1 - A;
      if (t) {
        const h = 28 + rnd() * 34,
          at = lot(x, z, 18, 18);
        if (!at) continue;
        const y = H(...at);
        towers.push([at[0], y + h / 2 - 3, at[1], 17, h + 6, 17, a]);
        solid(...at, 17, 17, a, 0, y + h);
        Object.assign(solids.at(-1), { ref: towers.length - 1, h, kind: 't' });
      } else if (hc++ < 4200) {
        const h = 7 + rnd() * 8,
          w = 13 + rnd() * 9,
          d = 12 + rnd() * 8,
          turned = rnd() < 0.5,
          // the eaves reach further than the walls
          at = turned ? lot(x, z, d + 1, w * 1.25 + 1) : lot(x, z, w * 1.25 + 1, d + 1);
        if (!at) continue;
        const y = H(...at);
        houses.push([at[0], y - 1, at[1], w, h, d, a + (turned ? 1.57 : 0)]);
        solid(...at, 17, 16, a, 0, y + h * 1.4);
        Object.assign(solids.at(-1), { ref: houses.length - 1, h, kind: 'h' });
      }
    }
} else {
  // a few huts in a loose cluster, each on the flattest ground near its place
  const [cx, cz, n] = MAP.huts,
    around = (x, z, r) => {
      const l = [H(x, z)];
      for (let k = 0; k < 8; k++) l.push(H(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r));
      return [Math.min(...l), Math.max(...l)];
    };
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rnd(),
      r = 22 + Math.sqrt(i) * 34,
      x0 = cx + Math.cos(a) * r,
      z0 = cz + Math.sin(a) * r,
      h = 6 + rnd() * 3,
      ry = rnd() * 3;
    if (sd(x0, z0) < 20) continue;
    const w = 12 + rnd() * 8,
      d = 10 + rnd() * 5,
      reach = Math.hypot(w, d) / 2;
    let best = null;
    for (let k = 0; k < 90; k++) {
      const x = x0 + Math.cos(k * 2.4) * Math.sqrt(k) * 5,
        z = z0 + Math.sin(k * 2.4) * Math.sqrt(k) * 5;
      if (k && (sd(x, z) < 20 || Math.hypot(x - cx, z - cz) < 22)) continue;
      if (onTrack(x, z, reach + ROAD.wide.plain + 4)) continue;
      const [lo, hi] = around(x, z, reach),
        // sooner a gentle slope here than level ground a long way off
        // and never on top of a neighbour
        next = Math.min(28, ...houses.map(q => Math.hypot(q[0] - x, q[2] - z))),
        bad = Math.max(0, hi - lo - 1) + Math.sqrt(k) * 0.12 + (28 - next);
      if (!best || bad < best.bad) best = { x, z, lo, hi, bad };
    }
    if (!best) continue;
    // the floor is level with the highest ground it touches, and stone fills the gap on the low side
    const { x, z, lo, hi } = best;
    houses.push([x, hi - 0.4, z, w, h, d, ry]);
    footings.push([x, (lo - 1.5 + hi) / 2, z, w + 0.8, hi - lo + 1.5, d + 0.8, ry]);
    solid(x, z, 16, 14, ry, 0, hi + h * 1.4);
    Object.assign(solids.at(-1), { ref: houses.length - 1, h, kind: 'h' });
  }
}
// concrete, sandstone, blue and green glass, and brick
const TOWER = ['#8d8a86', '#b59668', '#4f7f9e', '#5d8f94', '#a0614a', '#6f7f93', '#c2b49c'].map(C),
  towerCol = i => TOWER[(i * 3 + ((i / 5) | 0)) % TOWER.length],
  ROOF = C('#b5583a'),
  WALL = ['#efe6d4', '#e9d3ae', '#d9c3b0', '#c7d3d8', '#f2efe9', '#d8b59a'].map(C);
const mTow = ink({ mode: 1, c: C('#ffffff'), id: 0.7, lo: 0.12, hi: 0.62, ink: 0.42, mist: 95 });
const TW = inst(
    boxG,
    mTow,
    towers,
    towers.map((_, i) => towerCol(i)),
  ),
  crownOf = [];
solids.forEach(s => s.cr != null && (crownOf[s.cr] = towerCol(s.ref)));
const CR = inst(
  boxG,
  mTow,
  crowns,
  crowns.map((_, i) => crownOf[i] || TOWER[0]),
);
const hg = (() => {
  const s = new T.Shape(
    [
      [-0.5, 0],
      [0.5, 0],
      [0.5, 1],
      [0.62, 0.95],
      [0, 1.5],
      [-0.62, 0.95],
      [-0.5, 1],
    ].map(p => new T.Vector2(...p)),
  );
  const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
})();
// walls keep the house's own colour, and the roof is tiles
const PLAIN = C('#ffffff'),
  homeG = paint(hg.clone(), (x, y) => (y > 1.01 || Math.abs(x) > 0.51 ? ROOF : PLAIN));
const HS = inst(
  homeG,
  ink({ c: C('#ffffff'), vc: 1, id: 0.65, lo: 0.4, hi: 0.85, ink: 0.3 }),
  houses,
  houses.map(() => WALL[(rnd() * WALL.length) | 0]),
);
// what is left of a house: walls broken off at all heights, the roof in pieces on top of what was inside. Two of them,
// in the measure of a house that is 1 wide, high and deep
const RUIN = {
    floor: C('#54463a'),
    beam: C('#4d3626'),
    dark: C('#6d6257'),
  },
  ruinG = seed => {
    const r = i => {
        const x = Math.sin(seed * 91.7 + i * 47.3) * 9173.1;
        return x - Math.floor(x);
      },
      parts = [[boxG, RUIN.floor, [0, 0.02, 0], [0, 0, 0], [1.04, 0.05, 1.04]]];
    // each wall in a few stretches, tall at the corners. Some of it is gone altogether
    for (let w = 0; w < 4; w++) {
      const a = (w * Math.PI) / 2,
        n = 5;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n - 0.5,
          k = r(w * 9 + i),
          h = i === 0 || i === n - 1 ? 0.45 + k * 0.4 : k < 0.3 ? 0 : 0.12 + k * 0.38;
        if (!h) continue;
        const s = new T.Shape(
          [
            [-0.5 / n, 0],
            [0.5 / n, 0],
            [0.5 / n, h * (0.7 + 0.3 * r(w * 9 + i + 50))],
            [0.1 / n, h],
            [-0.5 / n, h * (0.6 + 0.4 * r(w * 9 + i + 70))],
          ].map(p => new T.Vector2(...p)),
        );
        parts.push([
          new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }),
          PLAIN,
          [Math.cos(a) * u + Math.sin(a) * 0.45, 0, -Math.sin(a) * u + Math.cos(a) * 0.45],
          [0, a, 0],
        ]);
      }
    }
    // slabs of roof, leaning where they fell
    for (let i = 0; i < 4; i++)
      parts.push([
        boxG,
        ROOF,
        [(r(i + 100) - 0.5) * 0.7, 0.13 + r(i + 110) * 0.16, (r(i + 120) - 0.5) * 0.7],
        [(r(i + 130) - 0.5) * 0.9, r(i + 140) * 3, (r(i + 150) - 0.5) * 1.1],
        [0.32 + r(i + 160) * 0.22, 0.05, 0.3 + r(i + 170) * 0.2],
      ]);
    for (let i = 0; i < 5; i++)
      parts.push([
        boxG,
        RUIN.beam,
        [(r(i + 200) - 0.5) * 0.6, 0.22 + r(i + 210) * 0.12, (r(i + 220) - 0.5) * 0.6],
        [(r(i + 230) - 0.5) * 1.3, r(i + 240) * 3, 0],
        [0.035, 0.045, 0.6 + r(i + 250) * 0.4],
      ]);
    // rubble, inside and spilled round it
    for (let i = 0; i < 16; i++) {
      const a = r(i + 300) * 6.283,
        q = i < 8 ? r(i + 310) * 0.42 : 0.5 + r(i + 310) * 0.22,
        s = 0.05 + r(i + 320) * 0.09;
      parts.push([
        new T.IcosahedronGeometry(1, 0),
        i % 3 ? RUIN.dark : i % 2 ? ROOF : PLAIN,
        [Math.cos(a) * q, i < 8 ? 0.08 : 0.0, Math.sin(a) * q],
        [r(i + 330) * 3, r(i + 340) * 3, 0],
        [s, s * 0.8, s],
      ]);
    }
    return weld(parts);
  },
  // nothing is drawn until a house comes down
  ruins = [1, 2].map(k => {
    const I = inst(
      ruinG(k),
      ink({ c: C('#ffffff'), vc: 1, id: 0.6, lo: 0.4, hi: 0.85, ink: 0.3, two: 1 }),
      houses,
    );
    I.count = 0;
    return I;
  });
const mStone = ink({ c: C('#7a7a7a'), id: 0.8, lo: 0.18, hi: 0.6, ink: 0.25 }),
  mSand = ink({ c: C('#c79a5c'), id: 0.8, lo: 0.2, hi: 0.66, ink: 0.25 }),
  mInk = ink({ c: C('#262626'), id: 0.95, lo: 0.62, hi: 0.95, ink: 0.4 }),
  mGreen = ink({ c: GRN, id: 0.5, lo: 0.55, hi: 0.95, ink: 0.25 }),
  mWhite = ink({ c: C('#c9c9c9'), id: 0.4, lo: 0.05, hi: 0.6, ink: 0.14 }),
  mPink = ink({ c: PINK, id: 0.55, lo: 0.6, hi: 0.95, ink: 0.12 }),
  mDark = ink({ c: C('#3c3c3c'), id: 0.9, lo: 0.5, hi: 0.9, ink: 0.4 });
if (footings.length) inst(boxG, mStone, footings);
// Sydney Tower and the tall curve at Barangaroo
if (MAP.city) {
  {
    const [x, z] = ll(-33.8704, 151.2088),
      y = H(x, z);
    mesh(new T.CylinderGeometry(4, 5, 240, 10), mDark, [x, y + 120, z]);
    mesh(new T.CylinderGeometry(20, 9, 14, 20), mStone, [x, y + 242, z]);
    mesh(new T.CylinderGeometry(15, 20, 12, 20), mInk, [x, y + 255, z]);
    mesh(new T.CylinderGeometry(0.6, 2.5, 44, 6), mDark, [x, y + 282, z]);
    solid(x, z, 28, 28, 0, 0, y + 262);
  }
  {
    const [x, z] = ll(-33.8615, 151.2022);
    const g = surf(24, 40, (i, j) => {
      const a = i * 6.2832 + j * 1.05,
        r = (22 + 6 * Math.cos(3 * (i * 6.2832))) * (1 - 0.45 * j * j) * (1 + 0.12 * Math.sin(j * 3.1));
      return V(Math.cos(a) * r, j * 268, -Math.sin(a) * r);
    });
    mesh(g, ink({ mode: 1, c: C('#4a4a4a'), id: 0.75, lo: 0.12, hi: 0.66, ink: 0.35, mist: 95, two: 1 }), [
      x,
      2,
      z,
    ]);
    solid(x, z, 46, 46, 0, 0, 262);
  }
}

export {
  CR,
  HS,
  ruins,
  ROOF,
  TOWER,
  WALL,
  towerCol,
  TW,
  crowns,
  hg,
  houses,
  mDark,
  mGreen,
  mInk,
  mPink,
  mSand,
  mStone,
  mWhite,
  nearB,
  towers,
};
