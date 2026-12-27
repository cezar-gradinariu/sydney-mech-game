// Sydney's land, towers and houses, and the few huts elsewhere.
import * as T from 'three';
import { V, rnd, sm } from './core.js';
import { MAP } from './maps.js';
import { BA, BB, G, H, LANDS, hill, ll, park, sd, segD } from './geography.js';
import { C, GRN, PINK, TINT, ink } from './ink.js';
import { boxG, inst, mesh, paint, solid, solids, surf } from './geometry.js';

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
if (MAP.city) {
  const A = 0.2;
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
          y = H(x, z);
        towers.push([x, y + h / 2 - 3, z, w, h + 6, d, -A]);
        solid(x, z, w, d, -A, 0, y + h);
        const so = solids.at(-1);
        Object.assign(so, { ref: towers.length - 1, h, kind: 't' });
        if (h > 90 && rnd() > 0.35) {
          crowns.push([x, y + h + 5, z, w * 0.62, 12 + rnd() * 10, d * 0.62, -A]);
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
      const y = H(x, z),
        t = rnd() < 0.045,
        a = rnd() * 0.5 - 0.25;
      if (t) {
        const h = 28 + rnd() * 34;
        towers.push([x, y + h / 2 - 3, z, 17, h + 6, 17, a]);
        solid(x, z, 17, 17, a, 0, y + h);
        Object.assign(solids.at(-1), { ref: towers.length - 1, h, kind: 't' });
      } else if (hc++ < 4200) {
        const h = 7 + rnd() * 8;
        houses.push([x, y - 1, z, 13 + rnd() * 9, h, 12 + rnd() * 8, a + (rnd() < 0.5 ? 1.57 : 0)]);
        solid(x, z, 17, 16, a, 0, y + h * 1.4);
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
      const [lo, hi] = around(x, z, reach),
        // sooner a gentle slope here than level ground a long way off
        // and never on top of a neighbour
        next = Math.min(28, ...houses.map(q => Math.hypot(q[0] - x, q[2] - z))),
        bad = Math.max(0, hi - lo - 1) + Math.sqrt(k) * 0.12 + (28 - next);
      if (!best || bad < best.bad) best = { x, z, lo, hi, bad };
    }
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
