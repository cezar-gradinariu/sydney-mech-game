// Sydney's land, towers and houses, and the few houses elsewhere.
import * as T from 'three';
import { V, rnd, sm } from './core.js';
import { MAP, inBed, onTrack } from './maps.js';
import { ROAD, SUBURB, VILLAGE } from './balance.js';
import { BA, BB, G, H, LANDS, hill, ll, park, sd, segD, stony, terrain, walled } from './geography.js';
import { C, GRN, PINK, TINT, ink, scene } from './ink.js';
import { weld, boxG, inst, mesh, paint, solid, solids, surf } from './geometry.js';
import { FAMILY, HOMES, awayFrom, homeShape, mHome, meet, outOf, roomOf, spread } from './homes.js';

/* ---------- land ---------- */
if (MAP.city) {
  const mLand = ink({ mode: 3, c: C(TINT.ground), id: 0.3, ink: 0.12 });
  for (const P of LANDS) {
    const s = new T.Shape(P.map(([x, z]) => new T.Vector2(x, -z)));
    const g = new T.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    mesh(g, mLand, [0, -3, 0]);
  }
  // the mud at the foot of the quays, which shows when the tide is out: as steep as `terrain` has it, and out to where
  // no tide goes. A strip along every side, and a fan round every corner
  {
    const { out, fall } = SUBURB.foot,
      p = [],
      tri = (a, b, c) => p.push(...a, ...b, ...c),
      at = ([x, z], t, r) => [x + Math.sin(t) * r, -r * fall, z + Math.cos(t) * r];
    for (const P of LANDS) {
      // round it with the land on the left, or on the right
      const side = Math.sign(
          P.reduce((a, [x, z], i) => a + x * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * z, 0),
        ),
        ways = P.map(([x, z], i) => {
          const [u, v] = P[(i + 1) % P.length];
          return Math.atan2((v - z) * side, -(u - x) * side);
        });
      P.forEach((a, i) => {
        const b = P[(i + 1) % P.length],
          t = ways[i],
          [a0, b0, a1, b1] = [at(a, t, 0), at(b, t, 0), at(a, t, out), at(b, t, out)];
        tri(a0, a1, b0);
        tri(b0, a1, b1);
        const from = ways.at(i - 1),
          turn = Math.atan2(Math.sin(t - from), Math.cos(t - from)),
          n = Math.ceil(Math.abs(turn) / 0.35);
        for (let k = 0; k < n; k++)
          tri(a0, at(a, from + (turn * k) / n, out), at(a, from + (turn * (k + 1)) / n, out));
      });
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    const m = ink({ c: C(TINT.mud), id: 0.3, lo: 0.3, hi: 0.8, ink: 0.16, two: 1 });
    mesh(g, m);
  }
  {
    const g = new T.PlaneGeometry(G.w, G.h, 300, 272);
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
  // x, y, z, width, height, depth and turn of each house itself, without its sheds and its garden
  houses = [],
  // for each of them, which model it is, its colours, and whether it has a jetty
  models = [],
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
      // the railway above Circular Quay
      [-330, 538, 168, 14, 0],
      // yards for the fuel at the wharves, where houses would leave it no room
      ...MAP.fuel.map(([x, z]) => [x, z, 18, 18, 0]),
    ]
  : [];
// every building stands square to the streets, so in their own directions they are plain boxes: u, v, half sizes
const lots = new Map(),
  plotKey = (i, j) => (i + 500) * 1000 + j + 500,
  cs = Math.cos(ROAD.askew),
  sn = Math.sin(ROAD.askew);
// houses on the water stand along the shore instead, as turned boxes
const shore = new Map(),
  square = (x, z) => `${Math.floor(x / 60)},${Math.floor(z / 60)}`,
  // in every square from which it can be reached
  moor = q => {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const k = square(q[0] + i * 60, q[1] + j * 60);
        shore.has(k) ? shore.get(k).push(q) : shore.set(k, [q]);
      }
  },
  moored = (x, z) => shore.get(square(x, z)) ?? [];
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
    const cell = p.map(a => Math.floor(a / 60)),
      hits = q => Math.abs(q[0] - p[0]) < q[2] + half[0] + 2 && Math.abs(q[1] - p[1]) < q[3] + half[1] + 2;
    let full = false;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) full ||= lots.get(plotKey(cell[0] + i, cell[1] + j))?.some(hits);
    if (full) continue;
    if (TAKEN.some(q => Math.abs(X - q[0]) < q[2] + reach && Math.abs(Z - q[1]) < q[3] + reach)) continue;
    const box = [X, Z, ...half, -ROAD.askew];
    if (moored(X, Z).some(q => meet(q, box, 2))) continue;
    const key = plotKey(...cell);
    lots.has(key) || lots.set(key, []);
    lots.get(key).push([...p, ...half]);
    return [X, Z];
  }
  return null;
};
// puts up a house at x, z that faces `a`: what is drawn, what stands in the way, and stone under it on a slope
const build = (n, x, z, a, tint, jetty = false) => {
  const { boxes } = HOMES[n],
    corners = ([u, v, w, d]) =>
      [-0.5, 0, 0.5].flatMap(i => [-0.5, 0, 0.5].map(j => terrain(...outOf(x, z, a, u + w * i, v + d * j)))),
    // the floor is level with the highest ground the house itself touches, and stone fills the gap on the low side
    y = Math.max(...corners(boxes[0])) - (MAP.city ? 0.35 : 0.15);
  let home = null;
  boxes.forEach(([u, v, w, d, top], i) => {
    const [X, Z] = outOf(x, z, a, u, v),
      l = corners([u, v, w, d]),
      floor = i && !MAP.city ? Math.max(...l) - 0.15 : y,
      lo = Math.min(...l);
    if (floor - lo > 0.4)
      footings.push([X, (lo - 1.5 + floor) / 2 + 0.03, Z, w + 0.6, floor - lo + 1.5, d + 0.6, a]);
    solid(X, Z, w, d, a, Math.min(floor, lo) - 1, y + top);
    const s = solids.at(-1);
    if (i) {
      // a shed is part of its house: what hits one hits the other, and they come down together
      s.of = home;
      Object.defineProperty(s, 'dead', { get: () => home.dead });
      return;
    }
    home = s;
    // two thirds of the height is wall and the rest is roof, which is how they come apart
    houses.push([X, y, Z, w, top / 1.5, d, a]);
    models.push({ n, tint, jetty, x, z, a });
    Object.assign(s, { ref: houses.length - 1, h: top / 1.5, kind: 'h' });
  });
};
const HARBOUR = FAMILY.harbour.homes.map(q => q.n);
// a house in a street of Sydney, somewhere near x, z, with its front to one of the streets
const suburb = (x, z, A) => {
  const n = HARBOUR[(rnd() * HARBOUR.length) | 0],
    [x0, x1, z0, z1] = HOMES[n].room,
    q = (rnd() * 4) | 0,
    a = -A + q * (Math.PI / 2),
    size = [x1 - x0 + 1, z1 - z0 + 1],
    at = q % 2 ? lot(x, z, size[1], size[0]) : lot(x, z, ...size),
    // the shapes start from different colours, so that two sets for each are enough
    tint = HARBOUR.indexOf(n) + ((rnd() * SUBURB.tints) | 0);
  // no villas on pavements
  if (!at || stony(...at)) return;
  const [u, v] = outOf(0, 0, a, (x0 + x1) / 2, (z0 + z1) / 2);
  build(n, at[0] - u, at[1] - v, a, tint);
};
const within = ([w, e, n, s], x, z) => x > w && x < e && z > n && z < s,
  // each as often as it is listed
  TERRACE = SUBURB.old.row.map(n => `terrace_${n}`),
  SHOP = 'terrace_07',
  // where the fence of every terrace stands, in front of its middle
  FENCE = 4.2;
let next = '';
// puts up a terrace where `at` says one of its width would stand, if there is room. Never the same one twice running
const joinRow = (at, shop) => {
  const first = (rnd() * TERRACE.length) | 0;
  for (let i = 0; i < (shop ? 1 : TERRACE.length); i++) {
    const n = shop ? SHOP : TERRACE[(first + i) % TERRACE.length],
      p = n !== next && at(HOMES[n].room);
    if (!p) continue;
    const box = roomOf(n, ...p),
      [a, b, r] = SUBURB.knoll;
    if (moored(box[0], box[1]).some(q => meet(q, box, -0.05))) continue;
    if (TAKEN.some(([x, z, w, d]) => meet([x, z, w, d, 0], box, 3))) continue;
    if (
      spread(n, ...p).some(
        ([x, z]) =>
          sd(x, z) < 3 || park(x, z) > 0.05 || nearB(x, z) < 30 || Math.hypot(x - a, z - b) < r * 0.85,
      )
    )
      continue;
    moor(box);
    const { paints } = SUBURB.old;
    build(n, ...p, paints[(TERRACE.indexOf(n) + 1 + ((rnd() * 3) | 0)) % paints.length]);
    next = n;
    return HOMES[n].room[1] - HOMES[n].room[0];
  }
  return 0;
};
// The Rocks: terraces round every block, back to back, with a corner shop at the end of a row
const rocks = () => {
  const { at: R, line } = SUBURB.old,
    [gu, gv] = ROAD.grid,
    A = ROAD.askew;
  for (let i = -20; i < 5; i++)
    for (let j = -8; j < 12; j++) {
      const u = (i + 0.5) * gu,
        v = (j + 0.5) * gv;
      // the two long sides first, then the short ones between them
      for (const [a, half, off, long] of [
        [Math.PI / 2 - A, gv / 2 - line, gu / 2 - line, true],
        [-Math.PI / 2 - A, gv / 2 - line, gu / 2 - line, true],
        [-A, gu / 2 - line - 22.5, gv / 2 - line],
        [Math.PI - A, gu / 2 - line - 22.5, gv / 2 - line],
      ]) {
        const at =
          s =>
          ([x0, x1]) => {
            if (s + x1 - x0 > half + 0.3) return null;
            const p = outOf(0, 0, a + A, s - x0, off - FENCE),
              x = (u + p[0]) * cs - (v + p[1]) * sn,
              z = (u + p[0]) * sn + (v + p[1]) * cs;
            return within(R, x, z) ? [x, z, a] : null;
          };
        // the shop only where a row leads up to it
        let s = -half,
          last = 0;
        while (s < half - (long ? 10.5 : 4.5)) s += (last = joinRow(at(s))) || 2.5;
        if (long && last) joinRow(at(s), true);
      }
    }
};
// houses along the harbour, wall by wall, most of them with a jetty in the water
const waterfront = () => {
  const S = SUBURB.shore,
    some = ([a, b]) => a + rnd() * (b - a);
  for (const P of LANDS.slice(0, 2))
    P.forEach((p, k) => {
      const q = P[(k + 1) % P.length],
        long = Math.hypot(q[0] - p[0], q[1] - p[1]),
        t = [(q[0] - p[0]) / long, (q[1] - p[1]) / long],
        // towards the water, whichever way round the coast is drawn
        out = sd((p[0] + q[0]) / 2 - t[1] * 20, (p[1] + q[1]) / 2 + t[0] * 20) < 0 ? 1 : -1,
        w = [-t[1] * out, t[0] * out],
        a = Math.atan2(w[0], w[1]),
        // which way along the shore is a house's right
        right = Math.cos(a) * t[0] - Math.sin(a) * t[1];
      for (let at = 1; at < long;) {
        const here = [p[0] + t[0] * at, p[1] + t[1] * at];
        if (within(SUBURB.tall.at, ...here) && w[0] < 0) {
          // two rows of towers with hardly a gap
          const { rows, wide, deep, high } = SUBURB.tall,
            size = some(wide);
          rows.forEach((back, i) => {
            const x = here[0] + (t[0] * size) / 2 - w[0] * (back + deep / 2),
              z = here[1] + (t[1] * size) / 2 - w[1] * (back + deep / 2),
              box = [x, z, size / 2, deep / 2, a],
              h = some(high) * (i ? 1 : 0.75),
              y = H(x, z);
            if (park(x, z) > 0.6 || moored(x, z).some(b => meet(b, box))) return;
            moor(box);
            towers.push([x, y + h / 2 - 3, z, size, h + 6, deep, a]);
            solid(x, z, size, deep, a, 0, y + h);
            Object.assign(solids.at(-1), { ref: towers.length - 1, h, kind: 't' });
          });
          at += size + 1.2;
          continue;
        }
        if (within(SUBURB.old.at, ...here)) {
          at +=
            joinRow(([x0, x1]) => {
              const mid = at + (right > 0 ? -x0 : x1),
                back = FENCE + SUBURB.old.back;
              return at + x1 - x0 > long
                ? null
                : [p[0] + t[0] * mid - w[0] * back, p[1] + t[1] * mid - w[1] * back, a];
            }) || 3;
          continue;
        }
        if (rnd() < S.park) at += S.wide;
        const first = (rnd() * HARBOUR.length) | 0,
          done = HARBOUR.some((_, i) => {
            const n = HARBOUR[(first + i) % HARBOUR.length],
              [x0, x1, , z1] = HOMES[n].room,
              mid = at + (right > 0 ? -x0 : x1),
              x = p[0] + t[0] * mid - w[0] * (z1 + S.back),
              z = p[1] + t[1] * mid - w[1] * (z1 + S.back),
              box = roomOf(n, x, z, a);
            if (at + x1 - x0 > long || moored(box[0], box[1]).some(b => meet(b, box, 0.6))) return false;
            if (SUBURB.quay.some(([u, v, r]) => Math.hypot(u - x, v - z) < r) || nearB(x, z) < 90)
              return false;
            if (Math.hypot(x - MAP.start[0], z - MAP.start[1]) < 90 || Math.hypot(x + 100, z + 250) > 2900)
              return false;
            if (x < G.x0 + 100 || x > G.x0 + G.w - 100 || z < G.z0 + 100 || z > G.z0 + G.h - 300)
              return false;
            if (sd(...outOf(x, z, a, 0, z1 - S.deep)) < S.deep / 2) return false;
            if (spread(n, x, z, a).some(b => sd(...b) < 1.2 || park(...b) > 0.05 || terrain(...b) > S.high))
              return false;
            // a jetty needs deep water at its end, and nothing in its way
            const pier = [...outOf(x, z, a, 0, z1 + 11), 3.5, 11, a],
              jetty =
                sd(...outOf(x, z, a, 0, 31)) < -6 &&
                sd(...outOf(x, z, a, 0, 23)) < -1 &&
                !moored(pier[0], pier[1]).some(b => meet(b, pier));
            moor(box);
            if (jetty) moor(pier);
            build(n, x, z, a, HARBOUR.indexOf(n) + ((rnd() * SUBURB.tints) | 0), jetty);
            at += x1 - x0 + some(S.gap);
            return true;
          });
        if (!done) at += 4;
      }
    });
};
// the houses of a place outside Sydney: where VILLAGE puts them, or on the nearest ground that will do
const village = () => {
  const [cx, cz] = MAP.huts;
  for (const [n, dx, dz, a, tint] of VILLAGE[MAP.id]) {
    const alone = Math.hypot(dx, dz) > 145;
    let best = null;
    for (let k = 0; k < (alone ? 500 : 160); k++) {
      const x = cx + dx + Math.cos(k * 2.4) * Math.sqrt(k) * (alone ? 7 : 3),
        z = cz + dz + Math.sin(k * 2.4) * Math.sqrt(k) * (alone ? 7 : 3),
        l = spread(n, x, z, a);
      if (l.some(p => sd(...p) < 12 || inBed(...p) || walled(...p) || onTrack(...p, ROAD.wide.plain + 5)))
        continue;
      if (awayFrom(n, x, z, a, MAP.start[0], MAP.start[1]) < 40) continue;
      if (awayFrom(n, x, z, a, ...MAP.fort) < 170) continue;
      // clear of the others, garden and all
      if (models.some(q => l.some(p => awayFrom(q.n, q.x, q.z, q.a, ...p) < 4))) continue;
      const h = l.map(p => terrain(...p)),
        drop = Math.max(...h) - Math.min(...h),
        bad = Math.max(0, drop - 1) + Math.sqrt(k) * (alone ? 0.02 : 0.3);
      if (!best || bad < best.bad) best = { x, z, bad };
    }
    if (!best) continue;
    build(n, best.x, best.z, a, tint);
  }
};
if (MAP.city) {
  const A = ROAD.askew;
  waterfront();
  rocks();
  for (let i = -60; i < 60; i++)
    for (let j = -45; j < 68; j++) {
      const u = i * 48 + rnd() * 10,
        v = j * 48 + rnd() * 10,
        x = u * Math.cos(A) - v * Math.sin(A) - 300,
        z = u * Math.sin(A) + v * Math.cos(A) + 900;
      const cbd = z > 560 && x > -1160 && x < -190 && z < 2000,
        ns = Math.hypot(x + 720, z + 1930) < 420;
      if ((cbd || ns) && fits(x, z, 26) && Math.hypot(x + 600, z - 1510) > 45 && rnd() > 0.1) {
        const w = 26 + rnd() * 18,
          d = 26 + rnd() * 18,
          k = cbd ? sm(520, 900, z) * 0.5 + 0.5 : 0.55,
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
  const by = SUBURB.apart;
  for (let i = Math.ceil(-3240 / by); i < 3240 / by; i++)
    for (let j = Math.ceil(-2880 / by); j < 2880 / by; j++) {
      const x = i * by + rnd() * 15 + 200,
        z = j * by + rnd() * 15 - 100;
      if (x < G.x0 + 100 || x > G.x0 + G.w - 100 || z < G.z0 + 100 || z > G.z0 + G.h - 300) continue;
      if (within(SUBURB.old.at, x, z) || within(SUBURB.tall.at, x, z)) continue;
      if ((z > 540 && x > -1180 && x < -170) || Math.hypot(x + 720, z + 1930) < 440) continue;
      if (
        !fits(x, z, 20) ||
        rnd() < SUBURB.empty ||
        Math.hypot(x + 100, z + 250) > 2900 ||
        (Math.abs(x + 330) < 190 && Math.abs(z - 530) < 50)
      )
        continue;
      const t = rnd() < SUBURB.tower,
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
      } else suburb(x, z, A);
    }
} else village();
// concrete, sandstone, blue and green glass, and brick
const TOWER = ['#8d8a86', '#b59668', '#4f7f9e', '#5d8f94', '#a0614a', '#6f7f93', '#c2b49c'].map(C),
  towerCol = i => TOWER[(i * 3 + ((i / 5) | 0)) % TOWER.length],
  ROOF = C('#b5583a'),
  WALL = ['#efe6d4', '#e9d3ae', '#d9c3b0', '#c7d3d8', '#f2efe9', '#d8b59a'].map(C);
const mTow = ink({
  mode: 1,
  panes: [5, 4.2],
  c: C('#ffffff'),
  id: 0.7,
  lo: 0.12,
  hi: 0.62,
  ink: 0.42,
  mist: 95,
});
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
const PLAIN = C('#ffffff');
// where every house is and how far it has come down. It is never drawn: showHomes() draws the models from it
const HS = inst(
  boxG,
  mHome,
  houses,
  models.map(({ n, tint }) => {
    const { base, paints } = HOMES[n].of;
    return C(paints[tint % paints.length].walls ?? base.walls);
  }),
);
HS.visible = false;
// from the box of a house to its model
const fromBox = models.map(({ n }, i) => {
  const [u, v] = HOMES[n].boxes[0],
    [, , , w, h, d] = houses[i];
  return new T.Matrix4().makeScale(1 / w, 1 / h, 1 / d).multiply(new T.Matrix4().makeTranslation(-u, 0, -v));
});
const M = new T.Matrix4(),
  spin = new T.Matrix4(),
  // in Sydney a few shapes many times over, in full near you and simpler far away. Elsewhere each house is its own
  crowd = new Map(),
  own = [],
  sails = [];
if (MAP.city)
  models.forEach(({ n, tint, jetty }, i) => {
    const key = [n, tint, jetty].join();
    if (!crowd.has(key)) crowd.set(key, { n, tint, jetty, ids: [] });
    crowd.get(key).ids.push(i);
  });
for (const q of crowd.values()) {
  const want = sort => sort === 'home' || sort === 'tree' || (q.jetty && sort === 'jetty');
  [q.full, q.far] = [false, true].map(far => {
    const I = new T.InstancedMesh(homeShape(q.n, { tint: q.tint, want, far }), mHome, q.ids.length);
    I.count = 0;
    I.frustumCulled = false;
    scene.add(I);
    return I;
  });
}
if (!MAP.city)
  models.forEach(({ n, tint, x, z, a }, i) => {
    const under = houses[i][1],
      want = sort => sort === 'home' || (sort === 'tree' && !MAP.under),
      put = g => {
        const o = new T.Mesh(g, mHome);
        o.matrixAutoUpdate = false;
        scene.add(o);
        return o;
      };
    own[i] = put(homeShape(n, { tint, want, lift: (u, v) => terrain(...outOf(x, z, a, u, v)) - under }));
    const { hub } = HOMES[n];
    if (!hub) return;
    const [u, , v] = hub,
      up = terrain(...outOf(x, z, a, u, v)) - under;
    sails.push({
      i,
      at: [hub[0], hub[1] + up, hub[2]],
      o: put(homeShape(n, { tint, want: sort => sort === 'turn' })),
    });
  });
// the furthest of all, in the colour of their roofs, which is most of what can be seen of them
const roofs = models.map(({ n, tint }) => {
  const { base, paints } = HOMES[n].of;
  return C(paints[tint % paints.length].roof ?? base.roof);
});
const dots =
  MAP.city &&
  inst(
    weld([
      [boxG, PLAIN, [0, 0.66, 0], [0, 0, 0], [0.92, 1.32, 0.92]],
      [boxG, C('#8f8f8d'), [0, 1.41, 0], [0, 0, 0], [1, 0.18, 1]],
    ]),
    mHome,
    houses,
    houses.map(() => PLAIN),
  );
const NEAR = matchMedia('(pointer:coarse)').matches ? SUBURB.small : SUBURB.near;
let seen = null;
// draws them again after one has come down
const stale = () => {
  seen = null;
};
const showHomes = (at, t) => {
  for (const q of sails) {
    HS.getMatrixAt(q.i, M);
    q.o.matrix.multiplyMatrices(M, fromBox[q.i]).multiply(spin.makeTranslation(...q.at));
    q.o.matrix.multiply(spin.makeRotationZ(t * 0.8 + q.i));
    q.o.matrixWorldNeedsUpdate = true;
  }
  if (seen && (!MAP.city || Math.hypot(seen[0] - at.x, seen[1] - at.z) < SUBURB.step)) return;
  seen = [at.x, at.z];
  own.forEach((o, i) => {
    HS.getMatrixAt(i, M);
    o.matrix.multiplyMatrices(M, fromBox[i]);
    o.matrixWorldNeedsUpdate = true;
  });
  if (dots) dots.count = 0;
  for (const { ids, full, far } of crowd.values()) {
    full.count = far.count = 0;
    for (const i of ids) {
      const e = houses[i],
        d = Math.hypot(e[0] - at.x, e[2] - at.z),
        I = d < NEAR ? full : far;
      HS.getMatrixAt(i, M);
      // one that is gone
      if (M.elements[13] < -200) continue;
      if (d > SUBURB.far) {
        dots.setColorAt(dots.count, roofs[i]);
        dots.setMatrixAt(dots.count++, M);
      } else I.setMatrixAt(I.count++, M.multiply(fromBox[i]));
    }
    full.instanceMatrix.needsUpdate = far.instanceMatrix.needsUpdate = true;
  }
  if (dots) dots.instanceMatrix.needsUpdate = dots.instanceColor.needsUpdate = true;
};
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
// benches on the hill under the bridge, each looking out over the water
const benches = [];
if (MAP.city) {
  const [a, b, r] = SUBURB.knoll,
    wood = C('#8a6440'),
    iron = C('#3b4144');
  for (let i = 0; i < SUBURB.benches; i++) {
    const way = i * 2.4,
      far = r * 0.78 * Math.sqrt((i + 1.5) / SUBURB.benches),
      x = a + Math.sin(way) * far,
      z = b + Math.cos(way) * far;
    benches.push([x, H(x, z), z, 1, 1, 1, way]);
  }
  inst(
    weld([
      [boxG, wood, [0, 0.95, 0.1], [0, 0, 0], [4, 0.2, 1.1]],
      [boxG, wood, [0, 1.7, -0.5], [-0.15, 0, 0], [4, 0.9, 0.16]],
      [boxG, iron, [-1.6, 0.45, 0], [0, 0, 0], [0.2, 0.95, 1.1]],
      [boxG, iron, [1.6, 0.45, 0], [0, 0, 0], [0.2, 0.95, 1.1]],
    ]),
    ink({ c: PLAIN, vc: 1, id: 0.7, lo: 0.4, hi: 0.85, ink: 0.35 }),
    benches,
  ).small = true;
}
// Sydney Tower and the tall curve at Barangaroo
if (MAP.city) {
  {
    const [x, z] = ll(-33.8704, 151.2088),
      y = H(x, z);
    mesh(new T.CylinderGeometry(4, 5, 240, 10), mDark, [x, y + 120, z]);
    mesh(new T.CylinderGeometry(20, 9, 14, 20), mStone, [x, y + 242, z]);
    mesh(new T.CylinderGeometry(15, 20, 12, 20), mInk, [x, y + 255, z]);
    // the turret has a ring of windows, and a lamp on its tip
    const mTop = ink({ c: C('#f0c66e'), id: 0.5, lo: 0.3, hi: 0.8, ink: 0.3, bulb: 1 });
    for (const [r, h] of [
      [19.4, 247],
      [18.9, 252],
    ])
      mesh(new T.CylinderGeometry(r, r, 1.1, 20), mTop, [x, y + h, z]);
    mesh(boxG, mTop, [x, y + 305, z], 0, [1.6, 1.6, 1.6]);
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
    mesh(
      g,
      ink({
        mode: 1,
        panes: [5, 4.2],
        c: C('#4a4a4a'),
        id: 0.75,
        lo: 0.12,
        hi: 0.66,
        ink: 0.35,
        mist: 95,
        two: 1,
      }),
      [x, 2, z],
    );
    solid(x, z, 46, 46, 0, 0, 262);
  }
}

export {
  benches,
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
  models,
  nearB,
  showHomes,
  stale,
  towers,
};
