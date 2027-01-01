// The Harbour Bridge: its parts, and where they stand. The model is tools/models/landmarks/harbourbridge.glb, and
// tools/landmark.mjs makes the data. What happens when it is shot at is in hazards.js and collapse.js.
//
// In the model z runs along the bridge from its middle, north is up the scale, and x is to the west. Everything over the
// water is cut by the same planes into ten sections, each with its piece of the road, of the arch and of the hangers.
import * as T from 'three';
import { V, lerp } from './core.js';
import { MAP } from './maps.js';
import { SPAN } from './balance.js';
import { BD, BL, BS, H, onB, terrain } from './geography.js';
import { C, PINK, ink, scene } from './ink.js';
import { inst, mesh, solid, solids, surf } from './geometry.js';
import { span } from './works.js';
import { mInk, mSand, mStone } from './city.js';
import DATA from './models/landmarks/harbourbridge.js';

const N = 10,
  // where the first cut is, and how long a section
  FROM = -30,
  LONG = (BL + 60) / N,
  // the road's surface, and how far from the middle the two sides of the arch are
  ROAD = 57,
  SIDE = 15,
  // the two chords of the arch, `t` from -1 at its southern foot to 1 at its northern one
  lower = t => 9 + 107 * (1 - t * t),
  upper = t => 64 + 70 * (1 - Math.abs(t) ** 2.1),
  cut = i => FROM + LONG * i,
  // along the bridge from its southern foot, as a `t`
  along = s => (s / BL) * 2 - 1;
const PAINTS = {
  Steel: C('#4d565e'),
  Girder: C('#3f464c'),
  Road: C('#3c3c3c'),
  Rail: C('#8b9093'),
  Torn: C('#1d1f22'),
  // these two come in one colour, which their ink has
  Stone: C('#ffffff'),
  Pier: C('#ffffff'),
};
let spots, tris;
// one part as a shape. flip: with north and south the other way round
const shape = (name, flip = false) => {
  if (!spots) {
    const bytes = Uint8Array.from(atob(DATA.data), c => c.charCodeAt(0));
    spots = new Int16Array(bytes.buffer, 0, DATA.spots);
    tris = new Uint16Array(bytes.buffer, DATA.spots * 2);
  }
  const { first, runs } = DATA.parts[name],
    n = runs.reduce((a, r) => a + r[2], 0),
    p = new Float32Array(n * 3),
    col = new Float32Array(n * 3);
  let k = 0;
  for (const [paint, from, count] of runs)
    for (let i = 0; i < count; i++, k++) {
      // a mirror turns every triangle inside out, so its corners go the other way round
      const at = (first + tris[from + (flip ? i - (i % 3) + 2 - (i % 3) : i)]) * 3;
      for (let a = 0; a < 3; a++) p[k * 3 + a] = (spots[at + a] / 100) * (flip && a === 2 ? -1 : 1);
      PAINTS[paint].toArray(col, k * 3);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
  g.computeVertexNormals();
  return g;
};

// the sections, or nothing outside Sydney. b: the road, as in works.js. arch, hangers: a piece for each section
let bridge = null;
// whether the arch still stands so far along
const archAt = s => !bridge?.arch[Math.min(N - 1, Math.max(0, Math.floor((s - FROM) / LONG)))].dead;

if (MAP.city) {
  const turn = Math.atan2(BD[0], BD[1]),
    mBridge = ink({ c: C('#ffffff'), vc: 1, id: 0.95, lo: 0.6, hi: 0.96, ink: 0.45 }),
    num = i => String(i + 1).padStart(2, '0'),
    put = (name, mat = mBridge) => {
      const [x, y, z] = DATA.parts[name].at,
        [X, Z] = onB(BL / 2 + z, -x);
      return mesh(shape(name), mat, [X, y, Z], turn);
    },
    // a solid thing `s` along the bridge and `o` to the side
    stop = (s, o, wide, long, y0, y1) => {
      const [x, z] = onB(s, o);
      solid(x, z, wide, long, turn, y0, y1);
      return solids.at(-1);
    };
  /* ---------- the road ---------- */
  // over land it is one piece again and again, each as long as it has to be
  const ways = [],
    way = (a, e) => {
      const o = new T.Object3D(),
        n = Math.max(1, Math.round(a.distanceTo(e) / 60));
      o.position.copy(a).lerp(e, 0.5);
      o.lookAt(e);
      for (let i = 0; i < n; i++) {
        const q = o.clone();
        q.position.copy(a).lerp(e, (i + 0.5) / n);
        q.translateY(2);
        q.scale.z = a.distanceTo(e) / n / 60;
        q.updateMatrix();
        ways.push(q.matrix.clone());
      }
      return o;
    },
    b = span({
      at: BS,
      dir: BD,
      wide: 46,
      secs: [
        [-640, -420, H(...onB(-640, 0)) - 0.5, 42],
        [-420, -60, 42, 55],
        [-60, FROM, 55, 55],
        // the part over the water can be shot away. The ways onto it stay
        ...Array.from({ length: N }, (_, i) => [cut(i), cut(i + 1), 55, 55, SPAN.steel]),
        [cut(N), BL + 60, 55, 55],
        [BL + 60, BL + 380, 55, 50],
        [BL + 380, BL + 600, 50, H(...onB(BL + 600, 0)) - 0.5],
      ],
      draw: (a, e, i) => (i > 2 && i < 3 + N ? put(`deck_${num(i - 3)}`) : way(a, e)),
    });
  const wayI = new T.InstancedMesh(shape('approach'), mBridge, ways.length);
  ways.forEach((m, i) => wayI.setMatrixAt(i, m));
  wayI.frustumCulled = false;
  scene.add(wayI);
  const piers = [];
  for (const s of [-60, -120, -180, -240, -300, BL + 60, BL + 120, BL + 180, BL + 240])
    for (const o of [-14, 14]) {
      const [x, z] = onB(s, o),
        foot = Math.max(0, terrain(x, z)) - 1,
        k = b.secs.find(q => s >= q.s0 && s <= q.s1),
        // up to the girders under the road
        top = lerp(k.y0, k.y1, (s - k.s0) / (k.s1 - k.s0)) - 1.6;
      piers.push([x, foot, z, 1, (top - foot) / 48, 1, turn]);
    }
  inst(shape('pier'), mStone, piers);
  /* ---------- the stone ---------- */
  for (const n of ['pylon_SW', 'pylon_SE', 'pylon_NW', 'pylon_NE', 'abutment_S', 'abutment_N']) put(n, mSand);
  for (const s of [-12, BL + 12]) {
    for (const o of [-27, 27]) {
      stop(s, o, 19, 26, -3, 57);
      stop(s, o, 15, 21, 55, 83);
      stop(s, o, 17, 23, 83, 86);
      stop(s, o, 11, 16, 86, 90);
    }
    stop(s, 0, 74, 34, -3, 11);
  }
  /* ---------- the steel ---------- */
  const piece = (kind, i) => {
    const o = put(`${kind}_${num(i)}`);
    return { i, o, home: [o.position.clone(), o.quaternion.clone()], solids: [], dead: false };
  };
  const arch = Array.from({ length: N }, (_, i) => {
      const k = Object.assign(piece('arch', i), { hp: SPAN.arch.hp, full: SPAN.arch.hp }),
        s0 = Math.max(0, cut(i)),
        s1 = Math.min(BL, cut(i + 1));
      k.high = k.o.geometry.boundingBox ?? (k.o.geometry.computeBoundingBox(), k.o.geometry.boundingBox);
      k.high = k.high.max.y - k.high.min.y;
      // what shots hit: both chords on both sides, in short boxes because they slope. What is below the road stays out
      // of it, because whoever shoots up at the road means the road
      for (let j = 0; j < SPAN.arch.boxes; j++) {
        const a = lerp(s0, s1, j / SPAN.arch.boxes),
          e = lerp(s0, s1, (j + 1) / SPAN.arch.boxes);
        for (const f of [lower, upper]) {
          const l = [f(along(a)), f(along(e))],
            y0 = Math.min(...l) - 1.7;
          if (y0 < ROAD + 2) continue;
          for (const o of [-SIDE, SIDE]) {
            const s = stop((a + e) / 2, o, 3.2, e - a, y0, Math.max(...l) + 1.7);
            // nobody stands on it or bumps into it
            Object.assign(s, { deck: 1, kind: 'b', ref: 0, sec: k });
            k.solids.push(s);
          }
        }
      }
      return k;
    }),
    hangers = arch.map((_, i) => piece('hangers', i));
  // two flags at the top, one on each side of the middle cut
  for (const [i, o] of [-6, 6].entries()) {
    const [x, z] = onB(BL / 2 + (i ? 1 : -1), o),
      pole = mesh(new T.CylinderGeometry(0.35, 0.5, 18, 5), mInk, [x, 143, z]),
      flag = mesh(
        surf(8, 3, (i, j) => V(i * 11, j * 5.5, Math.sin(i * 6) * 1.1)),
        ink({ c: PINK, id: 0.2, lo: 0.7, hi: 0.95, ink: 0.1, two: 1 }),
        [x, 146, z],
        0.5,
      );
    for (const q of [pole, flag]) arch[N / 2 - 1 + i].o.attach(q);
  }
  /* ---------- torn ends ---------- */
  // laid out in the bridge's own measure. Each comes in two: torn towards the north, and towards the south
  const frame = new T.Group(),
    [mx, mz] = onB(BL / 2, 0),
    pool = (name, n, flip) => {
      const I = new T.InstancedMesh(shape(name, flip), mBridge, n);
      I.count = 0;
      I.frustumCulled = false;
      frame.add(I);
      return I;
    },
    both = (name, n) => [pool(name, n, false), pool(name, n, true)];
  frame.position.set(mx, 0, mz);
  frame.rotation.y = turn;
  scene.add(frame);
  bridge = {
    b,
    road: b.secs.filter(k => k.full),
    arch,
    hangers,
    torn: {
      deck: both('torn_deck', N),
      upper: both('torn_chord_upper', N * 2),
      lower: both('torn_chord_lower', N * 2),
      hanger: [pool('torn_hanger', N * 4, false)],
    },
  };
}
const spot = new T.Object3D();
// puts a torn end on whatever still stands beside a gap
const tear = () => {
  const { arch, road, torn } = bridge,
    lay = (I, x, y, z, tilt = 0) => {
      spot.position.set(x, y, z);
      spot.rotation.set(tilt, 0, 0);
      spot.updateMatrix();
      I.setMatrixAt(I.count++, spot.matrix);
      I.instanceMatrix.needsUpdate = true;
    },
    // beyond both ends of the road is the land, and beyond those of the arch nothing tears
    there = (l, i) => !l[i]?.dead;
  for (const l of Object.values(torn)) for (const I of l) I.count = 0;
  for (let i = 0; i <= N; i++) {
    const z = cut(i) - BL / 2,
      t = (z / BL) * 2;
    if (there(road, i - 1) !== there(road, i)) lay(torn.deck[+there(road, i)], 0, ROAD, z);
    if (i && i < N && there(arch, i - 1) !== there(arch, i))
      for (const [f, l] of [
        [lower, torn.lower],
        [upper, torn.upper],
      ]) {
        const rise = ((f(t + 0.01) - f(t - 0.01)) / 0.02) * (2 / BL);
        for (const x of [-SIDE, SIDE]) lay(l[+there(arch, i)], x, f(t), z, -Math.atan(rise));
      }
    // what is left of the hangers, where the arch has outlived the road
    if (i < N && road[i].dead && !arch[i].dead)
      for (const k of [1, 2]) {
        const q = z + (LONG * k) / 3,
          y = lower((q / BL) * 2) - 1.5;
        if (y > ROAD + 8) for (const x of [-SIDE, SIDE]) lay(torn.hanger[0], x, y, q, Math.PI / 2);
      }
  }
};

export { archAt, bridge, tear };
