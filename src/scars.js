// What a mech of the company's has been through, on its armour: a plate welded over, or a gouge nobody filled in, where a
// section once came home in pieces, and a stroke for each kill on a pale plate. They sit on the model itself, wherever its
// armour is. When a mech gets one, company.js says. The numbers are SCARS in balance.js.
import * as T from 'three';
import { V } from './core.js';
import { SCARS } from './balance.js';
import { FL, tg } from './mechs.js';
import { mesh } from './geometry.js';

const ray = new T.Raycaster(),
  from = V(0, 0, 0),
  way = V(0, 0, 0),
  at = V(0, 0, 0),
  OUT = V(0, 0, 1);
let inks = null;
const colours = () =>
  (inks ??= {
    plate: FL('#a39d8e', 0.62, 0.3, 0.8, 0.3),
    dull: FL('#6a7076', 0.66, 0.35, 0.85, 0.3),
    cut: FL('#26282a', 0.9, 0.6, 0.95, 0.2),
    cream: FL('#e9dcb9', 0.6, 0.1, 0.6, 0.1),
  });
// what of a mech each section is, and where on it: x, y as seen from ahead, from the side if `side`
const parts = m => {
  const W = m.K.w ?? 1,
    leg = k => m.legs.find(l => l.key === k),
    limb = k =>
      leg(k)?.h
        ? [
            [leg(k).h, 0, -1.1],
            [leg(k).sh, 0, -1.3],
            [leg(k).sh, 0.2, -0.6],
          ]
        : [],
    arm = k =>
      m.arms[k]
        ? [
            [m.arms[k].g, 0, 0.1],
            [m.arms[k].g, 0.25, -0.9],
            [m.arms[k].g, -0.2, 0.6],
          ]
        : [],
    half = s => [
      [m.torso, s * 1.7 * W, 2.3],
      [m.torso, s * 2.1 * W, 1.5],
      [m.torso, s * 1.4 * W, 2.9],
    ];
  return {
    CT: [
      [m.torso, 0.55, 1],
      [m.torso, -0.6, 1.7],
      [m.torso, 0.1, 0.5],
    ],
    LT: half(-1),
    RT: half(1),
    LA: arm('LA'),
    RA: arm('RA'),
    LL: limb('LL'),
    RL: limb('RL'),
  };
};
// where a line from ahead (or from the left) first meets the armour of `par`: a place and a way out of it, both in the
// space of `par`. Guns, racks and, on the torso, the arms are not armour
const touch = (m, par, x, y, side) => {
  const no = new Set([
    ...Object.values(m.wg ?? {}),
    ...Object.values(m.pods ?? {}).map(p => p?.g),
    ...(par === m.torso ? Object.values(m.arms).map(q => q.g) : []),
    ...(m.rotors ?? []),
  ]);
  par.updateWorldMatrix(true, true);
  const M = par.matrixWorld;
  ray.set(
    (side ? from.set(-14, y, x) : from.set(x, y, -14)).applyMatrix4(M),
    (side ? way.set(1, 0, 0) : way.set(0, 0, 1)).transformDirection(M),
  );
  ray.far = 60;
  const hit = ray.intersectObject(par, true).find(h => {
    if (!h.face || h.object.userData.scar || h.object.isInstancedMesh) return false;
    for (let o = h.object; o && o !== par; o = o.parent) if (no.has(o) || !o.visible) return false;
    return true;
  });
  if (!hit) return null;
  const p = par.worldToLocal(at.copy(hit.point)).clone(),
    n = hit.face.normal
      .clone()
      .transformDirection(hit.object.matrixWorld)
      .transformDirection(M.clone().invert());
  // seen from behind, if the model is inside out there
  if ((side ? n.x : n.z) > 0) n.negate();
  return { p, n };
};
// every mech of a kind has the same armour, so each place is looked for once
const found = new Map();
const place = (m, key, par, x, y, side) => {
  const id = `${m.kind} ${key}`;
  if (!found.has(id)) {
    let q = touch(m, par, x, y, side);
    // nothing there, so it looks round about, further and further off
    for (let i = 0; !q && i < 24; i++) {
      const r = 0.25 * (1 + ((i / 8) | 0)),
        a = i * 0.7854;
      q = touch(m, par, x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 2, side);
    }
    found.set(id, q);
  }
  return found.get(id);
};
const put = (par, g, c, { p, n }, turn, more = [0, 0]) => {
  const o = mesh(g, c, null, 0, null, par);
  o.userData.scar = true;
  o.quaternion.setFromUnitVectors(OUT, n).multiply(new T.Quaternion().setFromAxisAngle(OUT, turn));
  o.position.copy(p).add(at.set(...more, 0).applyQuaternion(o.quaternion));
  return o;
};
// a fixed bit of chance for each place, so that a mech always looks the same
const luck = (i, s) => {
  const v = Math.sin(i * 12.9 + s.charCodeAt(0) * 7.1 + s.charCodeAt(1) * 3.7) * 43758.5;
  return v - Math.floor(v);
};
// the flattest place on its chest, for the plate with the kills: where the four points round it lie in one plane. A little
// to one side and high up is best
const flat = (m, not) => {
  const key = m.kind + (not ? ' other' : '');
  if (found.has(key)) return found.get(key);
  const { grid, wide, tall } = SCARS.tally,
    W = m.K.w ?? 1,
    at = new Map(),
    hit = (i, j) => {
      const id = `${i} ${j}`;
      if (!at.has(id)) at.set(id, touch(m, m.torso, i * grid * W, j * grid));
      return at.get(id);
    };
  let best = null;
  for (let i = -7; i <= 7; i++)
    for (let j = 1; j <= 9; j++) {
      const c = hit(i, j);
      if (!c || (not && way.copy(c.p).sub(not.p).length() < SCARS.tally.apart)) continue;
      let cost =
        Math.abs(Math.abs(i * grid) - wide) * 0.12 +
        Math.abs(j * grid - tall) * 0.1 +
        (i < 0 ? 0 : 0.05) -
        c.n.z * -0.5;
      for (const q of [hit(i - 1, j), hit(i + 1, j), hit(i, j - 1), hit(i, j + 1)])
        cost += q ? Math.abs(way.copy(q.p).sub(c.p).dot(c.n)) * 1.5 + (1 - q.n.dot(c.n)) : 1.5;
      if (!best || cost < best.cost) best = { ...c, cost };
    }
  found.set(key, best);
  return best;
};
// kills in bundles of five, as on the wall of a cell, on a pale plate of their own
const tally = (m, n) => {
  const q = flat(m),
    C = colours(),
    { most, per, step, high, size } = SCARS.tally;
  if (!q) return;
  n = Math.min(most, n);
  const rows = Math.ceil(n / per),
    w = per * step + 0.05;
  put(m.torso, tg(w, rows * high + 0.15, 0.16), C.cream, q, 0);
  for (let i = 0; i < n; i++) {
    const c = i % per,
      five = c % 5 === 4,
      x = ((five ? c - 2.5 : c) - (per - 2) / 2) * step,
      y = ((rows - 1) / 2 - ((i / per) | 0)) * high;
    // seen from ahead, left is right
    put(
      m.torso,
      tg(size[0], five ? step * 4.4 : size[1], 0.1),
      C.cut,
      q,
      five ? 1.15 : 0,
      [0, 0],
    ).position.add(at.set(-x, y, 0.09).applyQuaternion(new T.Quaternion().setFromUnitVectors(OUT, q.n)));
  }
};
// marks: { scars: [{ s }], kills }, as the campaign keeps them
const dress = (m, marks) => {
  if (!marks || !(marks.kills || marks.scars?.length)) return m;
  const C = colours(),
    of = parts(m),
    had = {},
    root = m.root.rotation.y;
  m.root.rotation.y = 0;
  for (const { s } of marks.scars ?? []) {
    const i = (had[s] = (had[s] ?? -1) + 1),
      spot = of[s]?.[i];
    if (!spot) continue;
    const q = place(m, s + i, ...spot);
    if (!q) continue;
    const a = (luck(i, s) - 0.5) * 0.7;
    if (i % 2 === 0) {
      const w = 0.75 + luck(i + 3, s) * 0.35;
      put(spot[0], tg(w, w * 0.72, 0.14), luck(i + 5, s) < 0.5 ? C.plate : C.dull, q, a);
      // four bolts
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        put(spot[0], tg(0.09, 0.09, 0.1), C.cut, q, a, [x * w * 0.38, y * w * 0.24]).translateZ(0.06);
    } else
      for (let k = -1; k < 2; k++)
        put(spot[0], tg(0.07, 0.95 - Math.abs(k) * 0.25, 0.08), C.cut, q, a + 0.6, [k * 0.2, 0]);
  }
  if (marks.kills) tally(m, marks.kills);
  m.root.rotation.y = root;
  return m;
};

// a second flat place on its chest, clear of the kills, and how to put a shape there
const chest = m => {
  const root = m.root.rotation.y;
  m.root.rotation.y = 0;
  const q = flat(m, flat(m));
  m.root.rotation.y = root;
  return q && { ...q, on: (g, c) => put(m.torso, g, c, q, 0) };
};

export { chest, dress };
