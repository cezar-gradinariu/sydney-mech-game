// What the company's mechs are painted in: two colours, one for the plates and one for what is under and between them, and
// an emblem on the chest. Glass and lenses stay green, and pink belongs to the enemy. The colours are COAT in balance.js.
import * as T from 'three';
import { $ } from './core.js';
import { COAT } from './balance.js';
import { C } from './ink.js';
import { FL, mats, onBuilt } from './mechs.js';
import { chest } from './scars.js';
import { HG } from './hangar.js';
import { copy, show } from './layouts.js';
import { picture } from './pictures.js';
import { shop } from './sound.js';

/* ---------- emblems ---------- */
// each is a few shapes, in lists of x, y from -1 to 1
const star = (x, y, r, n = 7, k = 0.45) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n,
      q = i % 2 ? r * k : r;
    return [x + Math.sin(a) * q, y + Math.cos(a) * q];
  });
const arc = (r, from, to, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [Math.sin(a) * r, Math.cos(a) * r];
  });
const band = (y, h) => {
  const at = (x, up) => [x, y + Math.sin(x * 4.4) * 0.17 + up],
    xs = Array.from({ length: 17 }, (_, i) => -0.95 + (i / 16) * 1.9);
  return [...xs.map(x => at(x, h / 2)), ...xs.reverse().map(x => at(x, -h / 2))];
};
const leaf = (turn, k) => {
  const l = Array.from({ length: 9 }, (_, i) => i / 8),
    at = (t, s) => {
      const x = (Math.sin(t * Math.PI) ** 0.8 * 0.24 * s + (t - 0.5) ** 2 * 0.9) * k,
        y = -t * 1.5 * k;
      return [x * Math.cos(turn) - y * Math.sin(turn), 0.75 + x * Math.sin(turn) + y * Math.cos(turn)];
    };
  return [...l.map(t => at(t, 1)), ...l.reverse().map(t => at(t, -1))];
};
const EMBLEMS = {
  none: { n: 'No emblem', l: [] },
  stars: {
    n: 'Southern stars',
    l: [
      star(0, 0.7, 0.34),
      star(0.05, -0.7, 0.38),
      star(-0.66, 0.06, 0.33),
      star(0.64, 0.2, 0.32),
      star(0.34, -0.24, 0.17, 5),
    ],
  },
  anchor: {
    n: 'Anchor',
    l: [
      [...arc(0.3, -2.9, 2.9, 12), ...arc(0.15, 2.9, -2.9, 12)].map(([x, y]) => [x, y + 0.68]),
      [
        [-0.1, 0.42],
        [0.1, 0.42],
        [0.1, -0.8],
        [-0.1, -0.8],
      ],
      [
        [-0.42, 0.28],
        [0.42, 0.28],
        [0.42, 0.1],
        [-0.42, 0.1],
      ],
      [
        ...arc(0.86, 1.75, 4.53, 14),
        [-1, 0.04],
        [-0.62, -0.02],
        ...arc(0.62, 4.45, 1.83, 14),
        [0.62, -0.02],
        [1, 0.04],
      ].map(([x, y]) => [x, y - 0.08]),
    ],
  },
  waves: { n: 'Waves', l: [band(0.55, 0.26), band(0, 0.26), band(-0.55, 0.26)] },
  leaf: { n: 'Gum leaves', l: [leaf(0.75, 1), leaf(0, 1.1), leaf(-0.75, 1)] },
  stripes: {
    n: 'Chevrons',
    l: [0.45, -0.05, -0.55].map(y => [
      [-0.8, y - 0.3],
      [0, y + 0.3],
      [0.8, y - 0.3],
      [0.8, y - 0.02],
      [0, y + 0.58],
      [-0.8, y - 0.02],
    ]),
  },
  bolt: {
    n: 'Bolt',
    l: [
      [
        [0.25, 1],
        [-0.55, -0.12],
        [-0.05, -0.12],
        [-0.3, -1],
        [0.58, 0.22],
        [0.08, 0.22],
      ],
    ],
  },
  gull: {
    n: 'Gull',
    l: [
      [
        [-1, 0.28],
        [-0.55, 0.52],
        [-0.14, 0.2],
        [0, 0.3],
        [0.14, 0.2],
        [0.55, 0.52],
        [1, 0.28],
        [0.5, 0.24],
        [0.16, -0.2],
        [0, -0.5],
        [-0.16, -0.2],
        [-0.5, 0.24],
      ],
    ],
  },
};
const shapes = l => l.map(p => new T.Shape(p.map(([x, y]) => new T.Vector2(x, y))));

/* ---------- what was chosen ---------- */
const KEY = 'sumi-mech-paint',
  coat = { a: 'bush', b: 'steel', e: 'none' };
try {
  const d = JSON.parse(localStorage.getItem(KEY)) ?? {};
  if (COAT.a[d.a]) coat.a = d.a;
  if (COAT.b[d.b]) coat.b = d.b;
  if (EMBLEMS[d.e]) coat.e = d.e;
} catch {}
const cream = FL('#eadfbf', 0.6, 0.1, 0.6, 0.1),
  dark = FL('#2b2f33', 0.9, 0.55, 0.95, 0.2);
const colour = () => {
  for (const [k, hex] of [
    ['mine', COAT.a[coat.a].is[0]],
    ['mineD', COAT.a[coat.a].is[1]],
    ['mineG', COAT.b[coat.b].is[1]],
    ['mineL', COAT.b[coat.b].is[0]],
  ])
    mats[k].uniforms.uCol.value.copy(C(hex));
};
// on the other side of the chest from the kills
const sign = m => {
  const { l } = EMBLEMS[coat.e];
  if (!l.length || !m.torso) return;
  const q = chest(m);
  if (!q) return;
  // on a dark badge, so it shows on any paint. Ahead is towards -z, so from there it is seen the right way round
  const r = COAT.size,
    g = new T.ExtrudeGeometry(shapes(l), { depth: 0.24, bevelEnabled: false, curveSegments: 1 });
  g.scale(r * 0.78, r * 0.78, 1);
  q.on(new T.CylinderGeometry(r, r, 0.3, 20).rotateX(Math.PI / 2), dark);
  q.on(g, cream);
};
onBuilt(sign);
colour();
// for whoever keeps pictures of mechs
const coatKey = () => `${coat.a} ${coat.b} ${coat.e}`;

/* ---------- choosing ---------- */
const icon = l =>
  `<svg viewBox="-1.15 -1.15 2.3 2.3" aria-hidden="true">${l.map(p => `<path d="M${p.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join('L')}Z"/>`).join('')}</svg>`;
const row = (k, title, list, art) =>
  `<div role="group" aria-label="${title}"><h3>${title} <small>${list[coat[k]].n}</small></h3>${Object.entries(
    list,
  )
    .map(
      ([v, q]) =>
        `<button data-coat="${k}:${v}" aria-pressed="${coat[k] === v}" title="${q.n}" aria-label="${q.n}">${art(q)}</button>`,
    )
    .join('')}</div>`;
const swatch = q => `<i style="background:linear-gradient(135deg, ${q.is[0]} 55%, ${q.is[1]} 55%)"></i>`;
const paint = () => {
  $('coatr').innerHTML =
    row('a', 'Plates', COAT.a, swatch) +
    row('b', 'Between them', COAT.b, swatch) +
    row('e', 'Emblem', EMBLEMS, q => (q.l.length ? icon(q.l) : '<span>None</span>'));
  const k = HG.kind,
    c = picture({ k, fit: copy(k), hp: {}, alive: true }, 560, 448);
  $('coatp').replaceChildren(c);
};
let was = '';
const openCoat = () => {
  was = coatKey();
  paint();
  $('coat').showModal();
};
const setCoat = (k, v) => {
  if (!{ a: COAT.a, b: COAT.b, e: EMBLEMS }[k]?.[v]) return;
  coat[k] = v;
  try {
    localStorage.setItem(KEY, JSON.stringify(coat));
  } catch {}
  colour();
};
$('coatr').addEventListener('click', e => {
  const at = e.target.closest('[data-coat]')?.dataset.coat;
  if (!at) return;
  setCoat(...at.split(':'));
  shop.fit();
  paint();
  document.querySelector(`#coat [data-coat="${at}"]`).focus({ preventScroll: true });
});
$('coatx').onclick = () => $('coat').close();
// the mech that is standing there is built again, with its emblem
$('coat').addEventListener('close', () => was !== coatKey() && show());
for (const b of document.querySelectorAll('.topaint')) b.onclick = openCoat;

export { coat, coatKey, openCoat, setCoat };
