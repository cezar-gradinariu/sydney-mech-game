// The lie of the land. Sydney Harbour comes from latitude and longitude: coastline, parks, hills, bridge
// line. The other places are described in maps.js. Both end up in the same grid.
import { clamp, lerp, sm } from './core.js';
import { MAP, roofShape, shape } from './maps.js';
import { OPAL, SUBURB, TIDE } from './balance.js';

/* ---------- geography: real latitude/longitude, 1 unit = 1 metre, origin at the Opera House ---------- */
const LAT0 = -33.8568,
  LON0 = 151.2153;
const ll = (la, lo) => [(lo - LON0) * 92500, -(la - LAT0) * 110900];
// pairs are thousandths: [33.xxxx -> latitude south, 151.xxxx -> longitude east]
const coast = s =>
  s
    .trim()
    .split(/\s+/)
    .map(p => {
      const [a, b] = p.split(',');
      return ll(-33 - a / 1e4, 151 + b / 1e4);
    });
const SOUTH = coast(
  `8850,1800 8490,1800 8520,1880 8555,1935 8572,1962 8600,1920 8625,1870 8660,1850 8640,1900 8632,1935 8650,1965 8690,1985 8720,1992 8738,2015 8715,2025 8660,2022 8620,2012 8592,2005 8568,2005 8555,2022 8556,2040 8553,2065 8542,2088 8547,2102 8556,2104 8566,2096 8573,2096 8575,2104 8598,2104 8610,2105 8613,2128 8598,2135 8582,2143 8570,2143 8557,2147 8557,2158 8572,2163 8590,2164 8608,2170 8622,2184 8622,2200 8608,2212 8594,2226 8605,2232 8640,2225 8690,2205 8700,2215 8670,2235 8640,2245 8605,2262 8590,2290 8620,2300 8680,2280 8700,2290 8715,2330 8690,2370 8655,2395 8715,2430 8700,2480 8640,2520 8700,2550 8850,2550`,
);
const NORTH = coast(
  `8250,1800 8450,1800 8475,1955 8440,1985 8450,2010 8502,2037 8470,2052 8435,2070 8440,2090 8470,2098 8500,2106 8513,2113 8509,2135 8505,2150 8520,2180 8528,2195 8520,2203 8485,2190 8460,2185 8410,2200 8430,2215 8475,2235 8440,2255 8420,2262 8500,2300 8440,2310 8395,2345 8430,2370 8480,2400 8500,2430 8537,2466 8480,2490 8400,2540 8250,2550`,
);
const ell = (la, lo, a, b, r = 0) => {
  const [x, z] = ll(la, lo),
    o = [];
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * 6.283,
      u = Math.cos(t) * a,
      v = Math.sin(t) * b;
    o.push([x + u * Math.cos(r) - v * Math.sin(r), z + u * Math.sin(r) + v * Math.cos(r)]);
  }
  return o;
};
const LANDS = [SOUTH, NORTH, ell(-33.8522, 151.1965, 125, 75, 0.3), ell(-33.8549, 151.2256, 48, 20, 0.25)];
const GREEN = [
  // the Botanic Garden and the Domain, from the steps of the Opera House round Farm Cove to Mrs Macquaries Point.
  // Nobody has a house there
  coast(
    `8583,2151 8579,2168 8590,2168 8608,2174 8619,2186 8619,2199 8606,2210 8588,2224 8590,2240 8606,2236 8640,2230 8690,2210 8702,2206 8715,2202 8715,2136 8613,2137 8600,2143`,
  ),
  // Dawes Point: open grass from the bridge down to the water
  [
    [-500, -320],
    [-425, -320],
    [-425, 5],
    [-645, 5],
  ],
  // the hill under the southern end of the bridge
  ell(-33.8558, 151.2089, 82, 74),
  coast(`8513,2110 8513,2140 8490,2135 8490,2120`),
  coast(`8566,2003 8553,2022 8560,2030 8585,2012 8585,2003`),
  coast(`8500,2290 8500,2305 8440,2305 8440,2290`),
  coast(`8540,2466 8480,2400 8395,2380 8395,2540`),
  coast(`8480,1950 8440,1950 8440,1985`),
  ell(-33.8522, 151.1965, 95, 55, 0.3),
  ell(-33.848, 151.2222, 150, 90),
  ell(-33.8505, 151.204, 90, 60),
];
const inP = (P, x, z) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i],
      b = P[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
};
const segD = (x, z, a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
// metres to the nearest of all the shores. It is asked for every point of the grid, so it is written to be quick: one
// square root for the lot
const SHORES = Float64Array.from(
  LANDS.flatMap(P =>
    P.flatMap((a, k) => {
      const b = P[k ? k - 1 : P.length - 1],
        dx = b[0] - a[0],
        dz = b[1] - a[1];
      return [a[0], a[1], dx, dz, dx * dx + dz * dz];
    }),
  ),
);
const toShore = (x, z) => {
  let d = Infinity;
  for (let k = 0; k < SHORES.length; k += 5) {
    const px = x - SHORES[k],
      pz = z - SHORES[k + 1],
      dx = SHORES[k + 2],
      dz = SHORES[k + 3];
    let t = (px * dx + pz * dz) / SHORES[k + 4];
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const u = px - dx * t,
      v = pz - dz * t,
      q = u * u + v * v;
    if (q < d) d = q;
  }
  return Math.sqrt(d);
};
// signed distance to shore (+ inland), greenery and mud, baked to one grid used by terrain, sea and map.
// Wild places also bake their height, as `hi`
const G = MAP.city
  ? { n: 400, x0: -3200, z0: -3100, w: 6600, h: 6000 }
  : MAP.wide
    ? { n: 320, x0: -50 - MAP.wide / 2, z0: 100 - MAP.wide / 2, w: MAP.wide, h: MAP.wide }
    : { n: 320, x0: -4050, z0: -3900, w: 8000, h: 8000 };
// how high the sea stands, in metres over where it was drawn: see tide.js
G.sea = 0;
G.sd = new Float32Array(G.n * G.n);
G.gr = new Float32Array(G.n * G.n);
G.mud = new Float32Array(G.n * G.n);
if (!MAP.city) G.hi = new Float32Array(G.n * G.n);
// underground, the roof as well
if (MAP.under) G.lo = new Float32Array(G.n * G.n);
for (let j = 0; j < G.n; j++)
  for (let i = 0; i < G.n; i++) {
    const x = G.x0 + (i / (G.n - 1)) * G.w,
      z = G.z0 + (j / (G.n - 1)) * G.h,
      k = j * G.n + i;
    if (!MAP.city) {
      const q = shape(x, z);
      G.sd[k] = q.d;
      G.hi[k] = q.h;
      G.gr[k] = q.green;
      G.mud[k] = q.mud;
      if (G.lo) G.lo[k] = roofShape(x, z);
      continue;
    }
    const d = toShore(x, z),
      land = LANDS.some(P => inP(P, x, z));
    G.sd[k] = land ? d : -d;
    G.gr[k] = land && GREEN.some(P => inP(P, x, z)) ? 1 : 0;
  }
const samp = (A, x, z) => {
  const u = clamp((x - G.x0) / G.w, 0, 0.9999) * (G.n - 1),
    v = clamp((z - G.z0) / G.h, 0, 0.9999) * (G.n - 1),
    i = u | 0,
    j = v | 0,
    f = u - i,
    g = v - j,
    k = j * G.n + i;
  return lerp(lerp(A[k], A[k + 1], f), lerp(A[k + G.n], A[k + G.n + 1], f), g);
};
const sd = (x, z) => samp(G.sd, x, z),
  park = (x, z) => samp(G.gr, x, z),
  mud = (x, z) => samp(G.mud, x, z);
// where Sydney has pavements and not gardens
const stony = (x, z) =>
  SUBURB.paved.city.some(([w, e, n, s]) => x > w && x < e && z > n && z < s) ||
  SUBURB.paved.round.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
const hill = (x, z) => {
  const d = sd(x, z);
  if (d < 35) return 0;
  const n = 0.6 + 0.4 * Math.sin(x * 0.004 + 1) * Math.cos(z * 0.0047);
  const [a, b, r, up] = SUBURB.knoll;
  return (
    sm(35, 520, d) * (z < -600 ? 58 : x < -1900 ? 30 : 26) * n +
    up * sm(r, r * 0.15, Math.hypot(x - a, z - b))
  );
};
// height of the ground, or of the bed under water. Wild ground is read off the same triangles that are drawn
const terrain = (x, z) => {
  if (G.hi) {
    const u = clamp((x - G.x0) / G.w, 0, 0.9999) * (G.n - 1),
      v = clamp((z - G.z0) / G.h, 0, 0.9999) * (G.n - 1),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      k = j * G.n + i,
      A = G.hi;
    return f + g < 1
      ? A[k] + f * (A[k + 1] - A[k]) + g * (A[k + G.n] - A[k])
      : A[k + G.n + 1] + (1 - f) * (A[k + G.n] - A[k + G.n + 1]) + (1 - g) * (A[k + 1] - A[k + G.n + 1]);
  }
  const d = sd(x, z);
  return d > 0 ? 3 + hill(x, z) : -Math.min(8.2, -d * 0.25);
};
// is there water over the ground here? Where there is a tide that changes, and the shore goes with it
const tidal = !!TIDE.places[MAP.id],
  drowned = (x, z) => (tidal ? terrain(x, z) < G.sea : sd(x, z) < 0),
  // how high something is over the sea, or how far under
  overSea = p => p.y - G.sea;
// how high the roof is over a point: as good as endless where there is none
const roof = (x, z) =>
  !G.lo || OPAL.holes.some(([a, b, r]) => Math.hypot(a - x, b - z) < r) ? 1e4 : samp(G.lo, x, z);
// underground: rock from floor to roof, or too low to stand in
const walled = (x, z) => !!G.lo && (terrain(x, z) > MAP.level + 14 || roof(x, z) - terrain(x, z) < 38);
const H = (x, z) => (sd(x, z) > 0 ? terrain(x, z) : 0);
/* bridge line, south pylons to north pylons */
const BS = [-522, -270],
  BN = [-317, -728],
  BL = Math.hypot(BN[0] - BS[0], BN[1] - BS[1]),
  BD = [(BN[0] - BS[0]) / BL, (BN[1] - BS[1]) / BL];
const onB = (s, o) => [BS[0] + BD[0] * s - BD[1] * o, BS[1] + BD[1] * s + BD[0] * o];
const BA = onB(-640, 0),
  BB = onB(BL + 600, 0);

export {
  BA,
  BB,
  BD,
  BL,
  BS,
  G,
  GREEN,
  drowned,
  overSea,
  H,
  LANDS,
  hill,
  ll,
  mud,
  onB,
  park,
  roof,
  sd,
  walled,
  segD,
  stony,
  terrain,
};
