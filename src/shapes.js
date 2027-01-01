// A mech's profile, the one on its tile and on the map, cut into sections. Wherever a mech is drawn by section it has
// its own shape, never a general one.
import { KIND } from './balance.js';

// which section each piece of the drawing (`#i-…` in index.html) belongs to, in the order they are drawn there. It is
// seen from the front, as in the mech bay, so its right side is on the left. Small letters are on the left of the picture.
// T: the chest, cut into the core and both side torsos. N: the same with the head in it, for those with only horns or ears
const CUTS = {
  wren: 'ThhhhhhaaaAAAcgggGGG',
  bilby: 'ThhhhhaaaAAAcgggGGG',
  lorikeet: 'ThhhhhhhaaaAAAcgggGGG',
  stingray: 'ThaaAAcgggGGG',
  gecko: 'ThaaaAAAcgggGGG',
  quoll: 'ThaaaAAAcgggGGG',
  possum: 'ThaaaAAAcgggGGG',
  wallaby: 'ThaaaAAAcgggGGG',
  brolga: 'ThhaaaAAAcgggGGG',
  funnelweb: 'ThaAcggggggGGGGGG',
  frilled: 'ThhaaaAAAcgggGGG',
  wolfspider: 'ThaaaaAAAAAcggggGGGG',
  cockatosaurus: 'ThhhhhhhhhaaaAAAcgggGGG',
  wombat: 'ThhaaaAAAcgggGGG',
  echidna2: 'ThSsSsSsaaaaaAAAAAAAAAAcgggGGG',
  cockatoo: 'ThhhhaAaaAAAcgG',
  pelican: 'ThaaaAAAcgggGGG',
  kangaroo: 'ThaaaAAAAcgggGGG',
  greatwhite: 'ThhaaaAAAcgggGGG',
  // the tail stands for its left torso, and the back of the hull for the right one
  blackrock: 'chsSSSSSSSSSSSaaaagggggggggAAAAGGGGGGGGG',
  saltie: 'ThsSaaaaAAAAAAAAcgggGGG',
  thylacine: 'ThhaaaAAAcgggGGG',
  tassie: 'ThaaaAAAcgggGGG',
  redbelly: 'ThaaaAAAcgggGGG',
  python: 'ThaaaAAAcgggGGG',
  magpie: 'ThaaaAAAcgggGGG',
  dingo: 'TsShaaaAAAcgggGGG',
  goanna: 'ThaaaAAAcgggGGG',
  kookaburra: 'ThaaaAAAcgggGGG',
  redback: 'ThhhhaAcggggggGGGGGG',
  koala: 'TShhhaaaAAAcgggGGG',
  cassowary: 'ThhaaaAAAcgggGGG',
};
// a raider's mech in your hands is drawn as it was in theirs
for (const [k, { as }] of Object.entries(KIND))
  if (as) {
    const e = document.querySelector(`#i-${as}`).cloneNode(true);
    e.id = `i-${k}`;
    document.querySelector(`#i-${as}`).after(e);
    CUTS[k] = CUTS[as];
  }
// giants are drawn from above, nose up, with their own names for their parts
const PARTS = {
  // the backs of these two lie over their legs
  crab: ['L1', 'L2', 'L3', 'R1', 'R2', 'R3', 'GL', 'GR', 'CT', 'GUN', 'RACK'],
  fox: ['CT', 'GUN', 'EL', 'ER', 'PL', 'PR'],
  diprotodon: ['L1', 'L2', 'R1', 'R2', 'CT', 'WHEEL', 'GUN'],
  croc: ['CT', 'WHEEL', 'TAIL', 'SLING', 'PL', 'PR', 'L1', 'L2', 'R1', 'R2'],
  mole: ['CT', 'WHEEL', 'RACK', 'GL', 'GR', 'L1', 'L2', 'R1', 'R2'],
};
const OF = { h: 'HD', c: 'CT', s: 'RT', S: 'LT', a: 'RA', A: 'LA', g: 'RL', G: 'LL' };
// how much of the chest is the core, and how far down the head goes in it
const CORE = 0.46,
  FACE = [0.3, 0.32];

// the corners of one piece. The drawings of mechs have straight lines only
const corners = d => {
  const l = [];
  let x = 0,
    y = 0;
  for (const [, c, nums] of d.matchAll(/([MLHVlhv])([^A-Za-z]*)/g)) {
    const n = (nums.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).map(Number),
      pair = !/[hv]/i.test(c);
    for (let i = 0; i < n.length; i += pair ? 2 : 1) {
      const from = c === c.toLowerCase() ? [x, y] : [0, 0];
      if (pair) [x, y] = [from[0] + n[i], from[1] + n[i + 1]];
      else if (/h/i.test(c)) x = from[0] + n[i];
      else y = from[1] + n[i];
      l.push([x, y]);
    }
  }
  return l;
};
// what is left of a piece on one side of a line: axis 0 for x, 1 for y, and side 1 for more than `at`, -1 for less
const trim = (l, axis, at, side) =>
  l.flatMap((p, i) => {
    const q = l[(i + 1) % l.length],
      a = (p[axis] - at) * side,
      b = (q[axis] - at) * side,
      out = a >= 0 ? [p] : [];
    if (a * b < 0) {
      const t = a / (a - b);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
    return out;
  });
const span = (l, axis) => {
  const n = l.map(p => p[axis]);
  return [Math.min(...n), Math.max(...n)];
};
const line = l => `M${l.map(p => p.map(n => +n.toFixed(2)).join(' ')).join('L')}z`;

const made = {};
// a truck, a gun or a lamp has no sections, only a hull
const whole = kind => {
  const e = document.querySelector(`#i-${kind}`);
  return (
    e && {
      sec: ['CT'],
      d: { CT: e.firstElementChild.getAttribute('d') },
      mid: { CT: [24, 28] },
      box: [0, 0, 48, e.viewBox.baseVal.height],
      above: true,
    }
  );
};
// a mech's sections as paths, the middle of each, and the box round it all
const shape = kind => {
  if (kind in made) return made[kind];
  const cuts = PARTS[kind] ?? CUTS[kind];
  if (!cuts) return (made[kind] = whole(kind));
  const all = document
      .querySelector(`#i-${kind} path`)
      .getAttribute('d')
      .match(/M[^M]*/g)
      .map(corners),
    parts = {};
  if (all.length !== cuts.length) throw new Error(`${kind} has ${all.length} pieces, not ${cuts.length}`);
  all.forEach((l, i) => {
    const put = (s, q) => (parts[s] ??= []).push(q);
    if (PARTS[kind]) return put(cuts[i], l);
    if (!/[TN]/.test(cuts[i])) return put(OF[cuts[i]], l);
    const [x0, x1] = span(l, 0),
      [y0, y1] = span(l, 1),
      mid = (x0 + x1) / 2,
      at = k => [mid - ((x1 - x0) * k) / 2, mid + ((x1 - x0) * k) / 2],
      [a, b] = at(CORE);
    put('RT', trim(l, 0, a, -1));
    put('LT', trim(l, 0, b, 1));
    const core = trim(trim(l, 0, a, 1), 0, b, -1);
    put('CT', core);
    if (cuts[i] === 'N') {
      const [c, d] = at(FACE[0]);
      put('HD', trim(trim(trim(core, 0, c, 1), 0, d, -1), 1, y0 + (y1 - y0) * FACE[1], -1));
    }
  });
  const flat = all.flat(),
    [x0, x1] = span(flat, 0),
    [y0, y1] = span(flat, 1);
  return (made[kind] = {
    // side torsos last but for the head: what stands on them lies over the arms
    sec: PARTS[kind]
      ? Object.keys(parts)
      : ['CT', 'RA', 'LA', 'RL', 'LL', 'RT', 'LT', 'HD'].filter(s => parts[s]),
    above: !!PARTS[kind],
    d: Object.fromEntries(Object.entries(parts).map(([s, l]) => [s, l.map(line).join('')])),
    // on the last piece of a side torso, which is what stands on it. Otherwise the middle of everything in the section
    mid: Object.fromEntries(
      Object.entries(parts).map(([s, l]) => {
        const q = /T/.test(s) ? l.at(-1) : l.flat();
        return [s, [0, 1].map(axis => span(q, axis).reduce((a, b) => a + b) / 2)];
      }),
    ),
    box: [x0, y0, x1 - x0, y1 - y0],
  });
};
// the box with room for the lines round it
const frame = (kind, room = 1) => {
  const [x, y, w, h] = shape(kind).box;
  return [x - room, y - room, w + 2 * room, h + 2 * room].join(' ');
};

export { CUTS, PARTS, frame, shape };
