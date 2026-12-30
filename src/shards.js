// Buildings in pieces: thin walls and floors that crack along random lines, as a real one is hollow. physics.js lets them fall.
import * as T from 'three';

// a small chance of its own, so that the pieces are always the same
const roll = seed => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
// what is left of a flat piece on the near side of the line halfway between a and b
const nearer = (poly, a, b) => {
  const nx = b[0] - a[0],
    ny = b[1] - a[1],
    at = (nx * (a[0] + b[0]) + ny * (a[1] + b[1])) / 2,
    off = p => p[0] * nx + p[1] * ny - at,
    out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length],
      d = off(p),
      e = off(q);
    if (d <= 0) out.push(p);
    if (d < 0 !== e < 0 && d !== e) {
      const k = d / (d - e);
      out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
    }
  });
  return out;
};
const area = p =>
  Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) /
  2;
const middle = p => [0, 1].map(k => p.reduce((s, q) => s + q[k], 0) / p.length);
// cracks a flat piece round some points
const crack = (poly, seeds) =>
  seeds
    .map((a, i) => seeds.reduce((p, b, j) => (i === j || p.length < 3 ? p : nearer(p, a, b)), poly))
    .filter(p => p.length > 2 && area(p) > 0.05);
// about n points spread over w by h, none in line with its neighbours
const spread = (w, h, n, dice) => {
  const cols = Math.max(1, Math.round(Math.sqrt((n * w) / h))),
    rows = Math.max(1, Math.round(n / cols)),
    l = [];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      l.push([((i + 0.1 + dice() * 0.8) / cols - 0.5) * w, ((j + 0.1 + dice() * 0.8) / rows - 0.5) * h]);
  return l;
};
// a flat piece made solid. put: from a point on it, and how far out of it, to the block. The face on the outside of the
// building comes first, with a paint of its own
const plate = (poly, t, put, flat) => {
  const [cx, cy] = middle(poly),
    c = put(cx, cy, 0),
    at = (p, s) => put(p[0], p[1], (s * t) / 2).map((v, i) => v - c[i]),
    out = poly.map(p => at(p, 1)),
    back = poly.map(p => at(p, -1)),
    pos = [],
    nor = [];
  const tri = (a, b, d) => {
    const u = b.map((v, i) => v - a[i]),
      w = d.map((v, i) => v - a[i]),
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      l = Math.hypot(...n);
    if (l < 1e-6) return;
    // it bulges nowhere, so its outside is away from its middle
    const s = n[0] * a[0] + n[1] * a[1] + n[2] * a[2] < 0 ? -1 : 1;
    pos.push(...a, ...(s > 0 ? [...b, ...d] : [...d, ...b]));
    for (let i = 0; i < 3; i++) nor.push(...n.map(v => (v * s) / l));
  };
  for (let i = 2; i < poly.length; i++) tri(out[0], out[i - 1], out[i]);
  const first = pos.length / 3;
  for (let i = 2; i < poly.length; i++) tri(back[0], back[i - 1], back[i]);
  poly.forEach((_, i) => {
    const j = (i + 1) % poly.length;
    tri(out[i], out[j], back[j]);
    tri(out[i], back[j], back[i]);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.addGroup(0, first, 0);
  g.addGroup(first, pos.length / 3 - first, 1);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return { g, p: new T.Vector3(...c), v: g.attributes.position.array, flat };
};
// a flat side of w by h in about n pieces, and each of those in three more, for when it lands hard
const side = (w, h, t, n, put, dice, flat = false) => {
  const whole = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ];
  return crack(whole, spread(w, h, n, dice)).map(poly => {
    const q = plate(poly, t, put, flat),
      [x, y] = middle(poly),
      r = Math.sqrt(area(poly)) * 0.3,
      a = dice() * 6.28;
    q.kids = crack(
      poly,
      [0, 1, 2].map(i => [
        x + Math.cos(a + i * 2.1) * r,
        y + Math.sin(a + i * 2.1) * r * (0.6 + dice() * 0.6),
      ]),
    ).map(k => {
      const kid = plate(k, t, put, flat);
      // from the middle of the piece it was part of
      kid.p.sub(q.p);
      return kid;
    });
    return q;
  });
};
// a hollow block: four walls in `walls` pieces, `floors` floors of `each` pieces, and a roof like them. t: how thick
const shell = ({ w, h, d, t, walls, floors, each, seed }) => {
  const dice = roll(seed),
    k = walls / (2 * (w + d)),
    x = w / 2 - t / 2,
    z = d / 2 - t / 2,
    W = w - 2 * t,
    D = d - 2 * t;
  return [
    ...side(w, h, t, k * w, (u, v, s) => [u, v, z + s], dice),
    ...side(w, h, t, k * w, (u, v, s) => [u, v, -z - s], dice),
    ...side(D, h, t, k * d, (u, v, s) => [x + s, v, u], dice),
    ...side(D, h, t, k * d, (u, v, s) => [-x - s, v, u], dice),
    ...Array.from({ length: floors + 1 }, (_, i) => {
      const y = ((i + 1) / (floors + 1) - 0.5) * h - t / 2 - (i === floors ? 0 : t);
      return side(W, D, t, each, (u, v, s) => [u, y + s, v], dice, true);
    }).flat(),
  ];
};
// a wall is solid, and cracks right through. It runs along x
const slab = ({ w, h, d, n, seed }) => side(w, h, d, n, (u, v, s) => [u, v, s], roll(seed));

export { shell, slab };
