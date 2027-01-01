// The places you can fight in: which one is chosen, and the shape of the ones that aren't Sydney.
import { clamp, lerp, sm } from './core.js';
import {
  FRONT,
  GROVE,
  OPAL,
  PIT,
  PRACTICE,
  RANGE,
  WET,
  PLACE,
  PLAIN,
  RIVER,
  TASMAN,
  YARDS,
} from './balance.js';

// the place is part of the address, so choosing another one reloads the page and rebuilds the world. One with a river
// that can run dry says so there as well: `menindee.dry`
const DRY = '.dry',
  bare = k => k.replace(DRY, ''),
  known = k => !!k && !!PLACE[bare(k)];
const chosen = () => {
  const h = location.hash.slice(1);
  if (known(h)) return h;
  try {
    const k = localStorage.getItem('sumi-mech-place');
    if (known(k)) return k;
  } catch {}
  return 'sydney';
};
const at = chosen(),
  id = bare(at),
  MAP = { id, city: id === 'sydney', ...PLACE[id], dry: !!PLACE[id].river && at.endsWith(DRY) };
// whether the world that is loaded is the one to be in
const here = (k, dry) => k === MAP.id && !!(MAP.river && dry) === MAP.dry;
// true when `k` needs a reload
const goTo = (k, dry) => {
  if (!PLACE[k] || here(k, dry)) return false;
  const to = PLACE[k].river && dry ? k + DRY : k;
  try {
    localStorage.setItem('sumi-mech-place', to);
  } catch {}
  location.hash = to;
  location.reload();
  return true;
};

/* ---------- noise ---------- */
// the land asks for the same corners over and over, so the last few thousand are kept
const KEPT = 1 << 14,
  keptI = new Int32Array(KEPT).fill(1 << 30),
  keptJ = new Int32Array(KEPT),
  kept = new Float64Array(KEPT);
const hash = (i, j) => {
  const k = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & (KEPT - 1);
  if (keptI[k] === i && keptJ[k] === j) return kept[k];
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  keptI[k] = i;
  keptJ[k] = j;
  return (kept[k] = s - Math.floor(s));
};
const ns = (x, z) => {
  const i = Math.floor(x),
    j = Math.floor(z),
    f = x - i,
    g = z - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const fb = (x, z) =>
  ns(x, z) * 0.55 + ns(x * 2.1 + 7, z * 2.1 + 3) * 0.3 + ns(x * 4.3 + 3, z * 4.3 + 9) * 0.15;

/* ---------- the shape of each wild place ---------- */
// metres to a line of points, less its half width
const river = (pts, w) => (x, z) => {
  let d = 1e9;
  for (let k = 1; k < pts.length; k++) {
    const [ax, az] = pts[k - 1],
      [bx, bz] = pts[k],
      dx = bx - ax,
      dz = bz - az,
      t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return d - w - (ns(x * 0.012, z * 0.012) - 0.5) * w;
};
const lake = (cx, cz, a, b) => (x, z) =>
  (Math.hypot((x - cx) / a, (z - cz) / b) - 1) * Math.min(a, b) + (ns(x * 0.01, z * 0.01) - 0.5) * 40;
const curve = (f, from, to, by) => {
  const o = [];
  for (let x = from; x <= to; x += by) o.push([x, f(x)]);
  return o;
};
// steep-sided tablelands: x, z, radius, height
const MESAS = [
  [-420, -330, 150, 74],
  [-760, 380, 210, 96],
  [330, -760, 190, 88],
  [820, 120, 120, 62],
  [180, 820, 230, 104],
  [-240, 1000, 110, 58],
  [980, 860, 180, 90],
  [-1250, -500, 260, 120],
  [-900, -1150, 220, 100],
  [1320, -620, 240, 116],
  [60, -330, 46, 44],
  [-150, 420, 40, 38],
  [520, 420, 52, 46],
];
// metres up or down for each one walked in the forest's hills
const steep = (x, z, d) => {
  const { high } = SHAPE.forest,
    h = high(x, z, d);
  return Math.hypot(high(x + 12, z, d) - h, high(x, z + 12, d) - h) / 12;
};
// the coral coast: sea to the north, hills to the south, and islands between. Metres inland, or less than nothing at sea
const isle = (cx, cz, a, b) => (x, z) =>
  (1 - Math.hypot((x - cx) / a, (z - cz) / b)) * Math.min(a, b) + (ns(x * 0.01, z * 0.01) - 0.5) * 60;
const ISLES = [
    // the big one, and a cape that is part of the shore
    isle(-140, -620, 370, 280),
    isle(770, -150, 200, 160),
    isle(420, -560, 120, 90),
    isle(-810, -430, 160, 110),
    isle(230, -1040, 140, 100),
    isle(900, -800, 180, 130),
    isle(-680, -1000, 190, 130),
  ],
  shore = (x, z) =>
    Math.max(
      z + 60 - Math.sin(x * 0.0042 + 0.6) * 70 - (ns(x * 0.006 + 11, z * 0.006) - 0.5) * 90,
      ...ISLES.map(f => f(x, z)),
    ),
  creek = river(
    [
      [-430, -260],
      [-470, 150],
      [-560, 420],
      [-440, 760],
      [-520, 1200],
      [-700, 1900],
      [-600, 4200],
    ],
    28,
  );
const dune = (x, z) =>
  PLAIN.dunes.reduce((a, [p, q, r]) => Math.max(a, sm(r, r * 0.45, Math.hypot(x - p, z - q))), 0);
// metres to a line of points that have heights, and how high the nearest point of it is
const trail = pts => (x, z) => {
  let d = 1e9,
    y = 0;
  for (let k = 1; k < pts.length; k++) {
    const [ax, az, ay] = pts[k - 1],
      [bx, bz, by] = pts[k],
      dx = bx - ax,
      dz = bz - az,
      t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1),
      q = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (q < d) [d, y] = [q, lerp(ay, by, t)];
  }
  return [d, y];
};
// the way the trucks go: over the floor of the pit, half way round it on the way up, and out to the crusher
const haul = (() => {
  const { at, wide, floor } = PIT,
    { level } = PLACE.pit,
    l = [[at[0] - 60, at[1] + 90, floor]];
  for (let i = 0; i <= 26; i++) {
    const k = i / 26,
      a = 0.35 - k * 3.35,
      q = 0.3 + k * 0.78;
    l.push([
      at[0] + Math.cos(a) * wide[0] * q,
      at[1] + Math.sin(a) * wide[1] * q,
      lerp(floor, level, sm(0.02, 0.98, k) * 0.4 + clamp(k * 1.05 - 0.03, 0, 1) * 0.6),
    ]);
  }
  return [...l, [-130, -385, level], [-225, -385, level]];
})();
const byHaul = trail(haul),
  gorge = trail(PIT.gorge),
  inPit = (x, z) => Math.hypot((x - PIT.at[0]) / PIT.wide[0], (z - PIT.at[1]) / PIT.wide[1]);
// the Nullarbor's highway, the track to the lookout and the one over the railway: x along the first, and x of the
// others so many metres from it
const tracks = [a => -300 + Math.sin(a * 0.012) * 14, a => 430 - Math.sin(a * 0.004) * 30],
  // whether somewhere is within `r` metres of one
  onTrack = (x, z, r) =>
    MAP.id === 'plain' &&
    (Math.abs(z - PLAIN.road) < r || Math.abs(x - tracks[+(z < PLAIN.road)](Math.abs(z - PLAIN.road))) < r);
// under the ground: metres of open cave from here to the nearest wall, or less than nothing inside the rock
const hollow = (x, z) => {
  const wob = (ns(x * 0.011 + 3, z * 0.011) - 0.5) * 60 + (ns(x * 0.04, z * 0.04 + 7) - 0.5) * 16;
  return Math.min(
    MAP.edge - 14 - Math.hypot(x + 50, z - 100) + wob * 0.9,
    ...OPAL.rocks.map(([a, b, r]) => Math.hypot(x - a, z - b) - r + wob * 0.5),
  );
};
// how high the roof is, or a long way up under a hole
const roofShape = (x, z) => {
  const d = hollow(x, z);
  let h = OPAL.roof + (fb(x * 0.008 + 4, z * 0.008 + 6) - 0.5) * 34 + (ns(x * 0.05, z * 0.05) - 0.5) * 7;
  // higher over the lake, lower along the walls
  h += 26 * sm(300, 60, Math.hypot(x - 230, z - 40));
  return lerp(h * 0.62, h, sm(0, 60, d));
};
// the far north: metres inland from the river, the creek, the pool under the falls and the sea
const WETS = [
  river(WET.river.slice(1), WET.river[0]),
  river(WET.creek.slice(1), WET.creek[0]),
  lake(...WET.pool),
  (x, z) => z - WET.shore + Math.sin(x * 0.003) * 90 + (ns(x * 0.008, z * 0.008) - 0.5) * 110,
];
// Gondwana: its river, and pools you can wade through
const slow = river(GROVE.river.slice(1), GROVE.river[0]),
  // metres from the biolab, and how much of a marsh it is here
  toHall = (x, z) => Math.hypot(x - GROVE.hall[0], z - GROVE.hall[1]),
  marsh = (x, z) => sm(0.53, 0.63, fb(x * 0.0085 + 13, z * 0.0085 + 31)) * sm(170, 235, toHall(x, z));
// the Darling at Menindee: metres from its bank, less than nothing in the bed, and the line down the middle of it
const mid = x =>
    RIVER.swing[0] * Math.cos((x - RIVER.weir) * 0.0026) +
    RIVER.swing[1] * Math.cos((x - RIVER.weir) * 0.0071) +
    RIVER.z,
  darling = river(curve(mid, -4200, 4200, 60), RIVER.half),
  // whether somewhere is in the bed of a river that has gone
  inBed = (x, z) => MAP.dry && darling(x, z) < 8;
// the Tasman coast: metres to the edge of the cliffs, with the clefts the sea has cut in them
const cliffs = [
  (x, z) =>
    Math.min(
      TASMAN.south +
        Math.sin(x * 0.0043 + 2) * 60 +
        Math.sin(x * 0.013) * 22 +
        (ns(x * 0.02, 4) - 0.5) * 46 -
        z,
      TASMAN.east +
        Math.sin(z * 0.0047) * 55 +
        Math.sin(z * 0.0121 + 1) * 24 +
        (ns(5, z * 0.02) - 0.5) * 46 -
        x,
    ),
  ...TASMAN.clefts.map(([w, ...l]) => river(l, w)),
];
// how black the ground is with coal
const soot = (x, z) =>
  TASMAN.heaps.reduce((a, [p, q, w]) => Math.max(a, sm(0.95, 0.6, Math.hypot(x - p, z - q) / w)), 0);
// metres from what was levelled at Holsworthy: the lane, the camp at its end, and the village
const levelled = (x, z) => {
  const { lane } = RANGE,
    [a, b] = PRACTICE.village.mid;
  return Math.max(
    0,
    Math.min(
      Math.hypot(Math.max(0, Math.abs(x) - lane.wide), Math.max(0, z - lane.from, lane.to - z)),
      Math.hypot(Math.max(0, Math.abs(x) - 250), Math.max(0, 300 - z, z - 400)),
      Math.hypot(x - a, z - b) - 130,
    ),
  );
};
const SHAPE = {
  range: {
    // one creek, the far side of the camp
    water: [
      river(
        [
          [-4200, 560],
          [-900, 660],
          [-400, 620],
          [60, 720],
          [460, 690],
          [900, 800],
          [4200, 640],
        ],
        13,
      ),
    ],
    // sandstone ridges, and the bank behind the last board
    high: (x, z, d) => {
      const { lane, hills, bank } = RANGE,
        back = lane.to - 24;
      return (
        LEVEL +
        (fb(x * 0.0052 + 21, z * 0.0052 + 4) - 0.38) * hills * sm(0, 210, levelled(x, z)) * sm(4, 110, d) +
        bank * sm(40, 12, Math.abs(z - back)) * sm(lane.wide + 34, lane.wide, Math.abs(x))
      );
    },
    green: (x, z) =>
      clamp(0.2 + fb(x * 0.008 + 7, z * 0.008 + 19) * 1.1, 0, 0.95) * (levelled(x, z) ? 1 : 0.6),
    mud: (x, z, d) => sm(20, 6, d) * 0.7,
  },
  tasman: {
    water: cliffs,
    high: (x, z, d) => {
      // moor that climbs to bare hills in the north and west, and dips a little before the edge
      const back = sm(300, -1300, z) * 0.7 + sm(-300, -1400, x) * 0.6,
        r = 1 - Math.abs(2 * fb(x * 0.0023 + 6, z * 0.0023 + 2) - 1);
      let h =
        LEVEL +
        (fb(x * 0.005 + 3, z * 0.005 + 7) - 0.45) * 26 * sm(10, 160, d) +
        r ** 1.6 * 150 * back * sm(60, 400, d);
      for (const [a, b, w, deep] of TASMAN.pits)
        h -= deep * sm(w, w * 0.45, Math.hypot(x - a, z - b) + (ns(x * 0.02, z * 0.02) - 0.5) * w * 0.3);
      for (const [a, b, w, t] of TASMAN.heaps)
        h += t * sm(1, 0.1, Math.hypot(x - a, z - b) / w + (ns(x * 0.03, z * 0.03) - 0.5) * 0.3);
      // level where people built
      for (const [a, b, w] of [
        [TASMAN.tower[0] + 28, TASMAN.tower[1], 60],
        [...TASMAN.barracks, 34],
        [...TASMAN.light, 30],
        [MAP.huts[0], MAP.huts[1] + 40, 120],
      ])
        h = lerp(LEVEL, h, sm(w, w + 70, Math.hypot(x - a, z - b)));
      return h;
    },
    // straight down, and far down further out
    bed: (x, z, d) => -8.2 - 60 * sm(80, 500, -d),
    green: (x, z) => clamp(0.25 + fb(x * 0.007 + 11, z * 0.007 + 23), 0, 0.95) * (1 - soot(x, z)),
    // black peat in the hollows, and coal on the heaps
    mud: (x, z, d) =>
      Math.max(sm(0.75, 0.8, fb(x * 0.015 + 33, z * 0.015 + 12)) * sm(30, 60, d), soot(x, z) * 0.49),
  },
  // flat to the horizon, with a river cut into it. When it is full its bed is deep, and when it has gone you can walk
  // along the bottom, well below everybody else
  menindee: {
    water: MAP.dry
      ? [(x, z) => Math.hypot((x - RIVER.pool[0]) / 2.2, z - RIVER.pool[1]) - RIVER.pool[2]]
      : [darling],
    high: (x, z, d) => {
      const e = darling(x, z),
        h = LEVEL + (fb(x * 0.0032 + 3, z * 0.0032 + 8) - 0.45) * 12 * sm(70, 260, e);
      return MAP.dry
        ? lerp(0.4 + fb(x * 0.03, z * 0.03) * 1.6, h, sm(-RIVER.half * 0.62, 46, e))
        : h * sm(1, 78, d);
    },
    green: (x, z) => {
      const e = darling(x, z);
      return (
        clamp(sm(130, 20, e) * 0.75 + fb(x * 0.007 + 5, z * 0.007 + 9) * 1.3 - 0.5, 0, 0.9) *
        (MAP.dry ? sm(4, 30, e) * 0.75 : 1)
      );
    },
    // the bed, cracked all over
    mud: (x, z) => {
      const e = darling(x, z);
      return MAP.dry ? 0.62 * sm(12, -8, e) : 0.7 * sm(26, 8, e);
    },
  },
  gondwana: {
    water: [slow, ...GROVE.pools.map(p => lake(...p))],
    // low ridges, with flat wet ground between them
    high: (x, z, d) =>
      lerp(
        LEVEL * sm(4, 80, d),
        lerp(4 + fb(x * 0.0045 + 2, z * 0.0045 + 5) ** 1.4 * 46, 1.2, marsh(x, z)) * sm(2, 110, d) + 1.5,
        sm(170, 270, toHall(x, z)),
      ),
    bed: (x, z, d) => (slow(x, z) < 0 ? Math.max(-6.5, d * 0.4) : Math.max(-2.8, d * 0.13)),
    green: (x, z) => clamp(0.3 + fb(x * 0.008 + 20, z * 0.008) * 1.1, 0, 1) * sm(120, 190, toHall(x, z)),
    mud: (x, z, d) => Math.max(marsh(x, z), 0.9 * sm(34, 12, d)) * sm(150, 200, toHall(x, z)),
  },
  jungle: {
    water: WETS,
    high: (x, z, d) => {
      const wob = (ns(x * 0.012, z * 0.012) - 0.5) * 70,
        // a tableland in the west, with a bite out of it where the falls come down
        up = sm(WET.cliff + 8, WET.cliff - 26, x + wob * sm(60, 170, Math.abs(z - WET.pool[1]))),
        lab = Math.hypot(x - WET.lab[0], z - WET.lab[1]),
        h =
          (LEVEL + (fb(x * 0.0032 + 7, z * 0.0032 + 2) - 0.4) * 74) * sm(4, 210, d) +
          // flat and wet towards the sea
          2;
      return Math.max(
        1,
        lerp(LEVEL * sm(4, 90, d), lerp(lerp(h, 5, sm(-900, -1500, z)), WET.top, up), sm(105, 210, lab)),
      );
    },
    green: (x, z) => clamp(0.55 + fb(x * 0.006 + 20, z * 0.006) * 0.9, 0, 1),
    // vines and roots
    mud: (x, z, d) =>
      Math.max(sm(0.74, 0.8, fb(x * 0.013 + 40, z * 0.013 + 11)), 0.8 * sm(20, 9, d)) *
      sm(90, 130, Math.hypot(x - WET.lab[0], z - WET.lab[1])),
  },
  opal: {
    // still water, clear to the bottom
    water: [lake(230, 40, 170, 105), lake(-620, -760, 90, 50)],
    high: (x, z, d) => {
      const e = hollow(x, z);
      return (
        lerp(LEVEL, LEVEL + (fb(x * 0.009, z * 0.009) - 0.42) * 22, sm(5, 90, d)) * sm(0, 40, d) +
        // the foot of a wall, and then rock all the way up
        9 * sm(26, 2, e) +
        130 * sm(5, -12, e)
      );
    },
    green: () => 0,
    mud: () => 0,
  },
  pit: {
    // a long pool at the bottom of the gorge
    water: [river(PIT.gorge.slice(2, 7), 24)],
    high: (x, z) => {
      const { floor, steps, ore } = PIT,
        // low ranges further out
        out = sm(620, 1500, Math.hypot(x + 50, z - 100)),
        r = 1 - Math.abs(2 * fb(x * 0.0021 + 3, z * 0.0021 + 8) - 1);
      let h = LEVEL + (fb(x * 0.006, z * 0.006 + 2) - 0.45) * 12 + r * r * 120 * out;
      for (const [a, b, w, t] of ore) h += t * sm(1, 0.1, Math.hypot(x - a, z - b) / w);
      const q = inPit(x, z) + (ns(x * 0.008, z * 0.008) - 0.5) * 0.09;
      if (q < 1) {
        const t = clamp((q - 0.42) / 0.58, 0, 1) * steps,
          n = Math.floor(t);
        h = lerp(
          floor + (fb(x * 0.02, z * 0.02) - 0.5) * 3,
          h,
          Math.min(1, (n + sm(0.72, 1, t - n)) / steps),
        );
      }
      const [d, y] = byHaul(x, z);
      h = lerp(y, h, sm(24, 52, d));
      const [e, f] = gorge(x, z),
        edge = e + (ns(x * 0.013 + 5, z * 0.013) - 0.5) * 40;
      return lerp(Math.min(f, h), h, sm(42, 100, edge) * 0.8 + sm(60, 190, edge) * 0.2);
    },
    // spinifex, but not in the pit, and thick by the pool
    green: (x, z) => {
      const [e, f] = gorge(x, z);
      return Math.max(
        sm(60, 25, e) * sm(30, 8, f),
        clamp(fb(x * 0.012 + 5, z * 0.012 + 9) * 1.9 - 0.62, 0, 0.8) * sm(0.98, 1.1, inPit(x, z)),
      );
    },
    mud: (x, z) =>
      PIT.ore.reduce((a, [p, q, w]) => Math.max(a, sm(0.95, 0.65, Math.hypot(x - p, z - q) / w)), 0),
  },
  forest: {
    water: [
      river(
        curve(x => -230 + Math.sin(x * 0.0031) * 210 + Math.sin(x * 0.009) * 40, -4200, 4200, 90),
        26,
      ),
    ],
    high: (x, z, d) => {
      const h = Math.pow(fb(x * 0.0024 + 5, z * 0.0024 + 1), 1.5) * 40 + fb(x * 0.009, z * 0.009) * 9;
      return h * sm(10, 260, d);
    },
    green: (x, z) => clamp(0.35 + fb(x * 0.006 + 20, z * 0.006) * 1.1, 0, 1),
    // the river flats, and here and there a small puddle in the hills, where the ground is level enough to hold water
    mud: (x, z, d) => {
      const puddle = sm(0.76, 0.82, fb(x * 0.02 + 40, z * 0.02 + 11));
      return Math.max(sm(70, 25, d), puddle && puddle * sm(0.22, 0.12, steep(x, z, d)));
    },
  },
  outback: {
    water: [lake(520, -250, 95, 46), lake(-560, 720, 70, 60)],
    high: (x, z, d) => {
      let h = fb(x * 0.004, z * 0.004) * 12;
      // long dunes to the west and south
      h += Math.pow(Math.abs(Math.sin((x * 0.35 + z) * 0.011 + ns(x * 0.004, z * 0.004) * 3)), 1.6) * 9;
      for (const [a, b, r, t] of MESAS) {
        const q = Math.hypot(x - a, z - b) + (ns(x * 0.013, z * 0.013) - 0.5) * r * 0.55;
        // a cliff on top, and a skirt of fallen rock below
        h += t * (0.72 * sm(r + 14, r - 22, q) + 0.28 * sm(r + 95, r, q));
      }
      return h * sm(5, 90, d);
    },
    green: (x, z, d) => sm(70, 10, d) * 0.8 + sm(0.62, 0.8, fb(x * 0.01, z * 0.01)) * 0.35,
    mud: (x, z, d) => sm(26, 8, d),
  },
  mountains: {
    water: [
      lake(-330, -300, 250, 130),
      river(
        curve(x => -300 + Math.sin(x * 0.0035) * 150 + (x + 330) * 0.12, -330, 4200, 90),
        17,
      ),
    ],
    high: (x, z, d) => {
      // a broad valley that wanders east and west, with ridges climbing away on both sides
      const v = Math.abs(z + 60 - Math.sin(x * 0.0022) * 260),
        r = 1 - Math.abs(2 * fb(x * 0.0019 + 9, z * 0.0019 + 4) - 1),
        spur = 1 - Math.abs(2 * ns(x * 0.0052 + 2, z * 0.0052) - 1);
      return (
        (Math.pow(r, 1.5) * 330 * sm(170, 1000, v) +
          spur * 60 * sm(90, 420, v) +
          fb(x * 0.008, z * 0.008) * 16) *
        sm(5, 150, d)
      );
    },
    green: (x, z) => clamp(0.15 + fb(x * 0.006, z * 0.006 + 30) * 0.9, 0, 1),
    mud: (x, z, d) => sm(34, 10, d) * 0.8,
  },
  front: {
    // flooded hollows
    water: [lake(-700, 300, 80, 44), lake(620, 560, 70, 52), lake(-190, 330, 46, 34)],
    high: (x, z, d) => {
      const { from, to, high } = FRONT.ridge,
        // the ridge comes and goes a little, and three spurs run down from it
        edge = (ns(x * 0.006 + 3, 7) - 0.5) * 90,
        up = sm(from + edge, to + edge, z);
      return (
        (fb(x * 0.007, z * 0.007) * 13 + ns(x * 0.03, z * 0.03) * 3) * lerp(1, 0.45, up) * sm(5, 80, d) +
        up * high
      );
    },
    green: (x, z) => clamp(fb(x * 0.007 + 14, z * 0.007 + 2) * 1.5 - 0.35, 0, 0.8),
    mud: (x, z, d) => sm(24, 6, d),
  },
  reef: {
    water: [shore, creek],
    high: (x, z, d) =>
      (Math.pow(fb(x * 0.0026 + 15, z * 0.0026 + 3), 1.6) * 210 * sm(90, 620, shore(x, z)) +
        fb(x * 0.01, z * 0.01) * 10) *
      sm(4, 90, d),
    // a lagoon you can walk across, with sandbars, a few deep holes, and the open sea beyond
    bed: (x, z, d) => {
      const s = shore(x, z);
      if (s > 0) return Math.max(-8.2, d * 0.4);
      const flat = -4 + 4.4 * fb(x * 0.009 + 3, z * 0.009 + 21),
        hole = sm(0.62, 0.7, fb(x * 0.005 + 50, z * 0.005 + 9));
      return Math.max(lerp(lerp(flat, -7.4, hole), -8.2, sm(230, 330, -s)), d * 0.22);
    },
    green: (x, z, d) => sm(26, 80, d) * clamp(0.5 + fb(x * 0.006 + 8, z * 0.006) * 0.8, 0, 1),
    // mangrove mud along the creek
    mud: (x, z) => sm(46, 14, creek(x, z)) * sm(-10, 20, shore(x, z)),
  },
  yards: {
    // a canal, and a flooded pit out west
    water: [
      river(
        [
          [980, -4200],
          [980, 4200],
        ],
        30,
      ),
      lake(-1250, -1350, 130, 80),
    ],
    high: (x, z, d) => {
      const r = Math.hypot(x + 50, z - 100),
        // the railway runs level all the way
        line = sm(50, 200, Math.abs(x - 356)),
        q = (ns(x * 0.015, z * 0.015) - 0.5) * 0.5;
      let h = LEVEL + (fb(x * 0.004 + 9, z * 0.004) - 0.4) * 70 * sm(YARDS.flat, YARDS.flat + 700, r) * line;
      for (const [a, b, w, t] of YARDS.heaps) h += t * sm(1, 0.12, Math.hypot(x - a, z - b) / w + q) * line;
      return Math.max(1, h) * sm(2, 60, d);
    },
    green: (x, z) => clamp(fb(x * 0.009 + 4, z * 0.009 + 17) * 1.9 - 0.75, 0, 0.75),
    // oily puddles
    mud: (x, z) => sm(0.77, 0.83, fb(x * 0.018 + 21, z * 0.018 + 5)),
  },
  plain: {
    // the ocean, below the cliffs
    water: [
      (x, z) =>
        PLAIN.cliff +
        Math.sin(x * 0.0021 + 1) * 70 +
        Math.sin(x * 0.0067) * 24 +
        (ns(x * 0.011, 3) - 0.5) * 60 -
        z,
    ],
    high: (x, z) => {
      // nearly flat, except where the ground fell in, and where sand has blown up against the old station
      let h = LEVEL + (fb(x * 0.004 + 3, z * 0.004) - 0.45) * 5;
      for (const [a, b, r, deep] of PLAIN.holes)
        h -= deep * sm(r, r * 0.5, Math.hypot(x - a, z - b) + (ns(x * 0.02, z * 0.02) - 0.5) * r * 0.3);
      return h + dune(x, z) * (9 + 5 * Math.sin(x * 0.045 + z * 0.02));
    },
    // far down once you are out from the shore
    bed: (x, z, d) => -8.2 - 90 * sm(80, 500, -d),
    green: (x, z) => clamp(fb(x * 0.007 + 5, z * 0.007 + 9) * 1.7 - 0.35, 0, 0.85) * (1 - dune(x, z)),
    // soft sand, which is no better to walk in
    mud: (x, z) => dune(x, z),
  },
};
// level ground for the fortress and the landing zone
const LEVEL = MAP.level ?? 9;
const shape = (x, z) => {
  const s = SHAPE[MAP.id];
  const d = Math.min(...s.water.map(f => f(x, z)));
  let h = s.high(x, z, d);
  for (const [p, r] of [
    [MAP.fort, 135],
    [MAP.start, 40],
  ])
    h = lerp(LEVEL, h, sm(r, r + 130, Math.hypot(x - p[0], z - p[1])));
  // banks slope gently into the water
  h =
    d > 0
      ? MAP.sheer
        ? h
        : Math.min(3, 0.4 + d * 0.13) + h * sm(0, 24, d)
      : (s.bed?.(x, z, d) ?? Math.max(-8.2, d * 0.4));
  return { d, h, green: s.green(x, z, d), mud: s.mud(x, z, d) };
};

export { MAP, darling, fb, goTo, haul, here, inBed, mid, ns, onTrack, roofShape, shape, tracks };
