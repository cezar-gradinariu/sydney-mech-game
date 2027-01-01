// The cockpit around your view: canopy, dashboard with working dials, warning lamps, cracks, rain on the glass, and a
// koala on a string. It rides with the camera, 1.8 m in front of the eye.
import * as T from 'three';
import { $, V, clamp, lerp, wrap, dice } from './core.js';
import { COCKPIT, HEAT } from './balance.js';
import { S, aim, foes, game } from './state.js';
import { C, U, cam, ink, scene } from './ink.js';
import { boxG, weld } from './geometry.js';
import { known } from './contacts.js';
import { mates } from './squad.js';
import { msl } from './weapons.js';
import { jets } from './kit.js';
import { weather } from './weather.js';
import { shape } from './shapes.js';
import { shade } from './damage.js';

const cock = new T.Group();
const DARK = C('#2b2b2b'),
  STEEL = C('#77797a'),
  PALE = C('#b9b9b9'),
  MINE = C('#6d8f76'),
  MINED = C('#486a53'),
  HIDE = C('#5f4431'),
  FACE = C('#20242c'),
  PAPER = C('#e8dcc0');
const coat = ink({ c: C('#ffffff'), vc: 1, id: 0.85, lo: 0.5, hi: 0.92, ink: 0.3, flat: 1, mech: 1 });
// what gives light, dimmer at night so that it doesn't blind you
const lights = [],
  light = (c, o = {}) => {
    const base = C(c),
      m = ink({ c: base.clone(), id: 0.3, lo: 0.95, hi: 1, ink: 0.02, glow: 1, two: 1, ...o });
    lights.push([m, base]);
    return m;
  };
const lit = {
  paper: light('#e8dcc0'),
  sky: light('#6f9dab'),
  land: light('#7d5f3e'),
  green: light('#7fc08f'),
  dim: light('#3f6350'),
  pink: light('#ef6b95'),
  off: ink({ c: C('#4a4d52'), id: 0.5, lo: 0.6, hi: 0.95, ink: 0.3, flat: 1, mech: 1 }),
};
const put = (g, m, p = [0, 0, 0], to = cock) => {
  const o = new T.Mesh(g, m);
  o.position.set(...p);
  // no shadow, and never left out of the picture for being so close
  o.small = true;
  o.frustumCulled = false;
  to.add(o);
  return o;
};
const aimed = new T.Object3D(),
  // a bar from one point to another
  bar = (a, b, w, h, c) => {
    const A = V(...a),
      B = V(...b);
    aimed.position.copy(A);
    aimed.lookAt(B);
    const { x, y, z } = aimed.rotation;
    return [boxG, c, A.clone().lerp(B, 0.5).toArray(), [x, y, z], [w, h, A.distanceTo(B)]];
  },
  box = (p, s, c, r) => [boxG, c, p, r, s],
  bolt = (p, r = 0.022) => [new T.CylinderGeometry(r, r, 0.03, 6), PALE, p, [Math.PI / 2, 0, 0]];

/* ---------- the canopy: thin bars in a light mech, armour in a heavy one ---------- */
const canopy = k => {
  const l = [];
  for (const s of [-1, 1]) {
    const foot = [s * 2.25, -1.25, -1.7],
      head = [s * 1.42, 1.35, -1.9],
      at = (t, out = 0, near = 0) => [
        lerp(foot[0], head[0], t) + s * out,
        lerp(foot[1], head[1], t),
        lerp(foot[2], head[2], t) + near,
      ];
    l.push(bar(foot, head, 0.17 * k, 0.2, DARK));
    // a lighter edge towards the glass, bolted on, and a cable up the other side
    l.push(bar(at(0.02, -0.1 * k, 0.05), at(0.98, -0.1 * k, 0.05), 0.045, 0.1, MINED));
    l.push(bar(at(0, 0.03, 0.11), at(1, 0.03, 0.11), 0.03, 0.03, STEEL));
    for (let i = 0; i < 7; i++) l.push(bolt(at(0.14 + i * 0.12, -0.035 * k, 0.11)));
    // something to hold on to
    l.push(
      bar(at(0.5, 0, 0.1), at(0.5, 0, 0.2), 0.04, 0.04, HIDE),
      bar(at(0.7, 0, 0.1), at(0.7, 0, 0.2), 0.04, 0.04, HIDE),
      bar(at(0.49, 0, 0.2), at(0.71, 0, 0.2), 0.05, 0.05, HIDE),
    );
    l.push(bar([s * 1.42, 1.3, -1.9], [s * 2.6, 1.1, -0.9], 0.1 * k, 0.12, DARK));
    if (k > 1.1) {
      // plates across the upper corners, and a second bar down the side window
      l.push(bar([s * 1.0, 1.2, -1.92], [s * 1.75, 0.62, -1.84], 0.1, 0.1, DARK));
      l.push(bar([s * 1.13, 1.14, -1.9], [s * 1.62, 0.76, -1.85], 0.14, 0.05, MINED));
      l.push(bar(at(0.42), [s * 2.7, 0.1, -1.1], 0.12, 0.12, DARK));
    }
    // the side consoles, under your armour and your weapons
    l.push(box([s * 1.78, -0.93, -1.72], [1.24, 0.5, 0.2], DARK, [-0.45, 0, 0]));
    l.push(box([s * 1.78, -0.69, -1.79], [1.24, 0.05, 0.22], HIDE, [-0.2, 0, 0]));
    for (let i = 0; i < 5; i++)
      l.push(box([s * (1.34 + i * 0.1), -0.77, -1.68], [0.03, 0.1, 0.03], STEEL, [-0.45, 0, 0]));
  }
  // overhead: a beam with switches
  l.push(box([0, 1.2, -1.9], [3, 0.16 * k, 0.14], DARK));
  l.push(box([0, 1.115 - (k - 1) * 0.08, -1.84], [1.16, 0.075, 0.1], MINED, [0.35, 0, 0]));
  for (let i = 0; i < 9; i++) {
    const x = -0.48 + i * 0.12,
      y = 1.1 - (k - 1) * 0.08;
    l.push(box([x, y, -1.785], [0.05, 0.05, 0.02], STEEL, [0.35, 0, 0]));
    l.push(
      box([x, y + (i % 3 ? 0.012 : -0.014), -1.76], [0.016, 0.034, 0.03], i % 4 ? PAPER : HIDE, [
        i % 3 ? 0.9 : -0.3,
        0,
        0,
      ]),
    );
  }
  for (const x of [-1.2, -0.75, 0.75, 1.2]) l.push(bolt([x, 1.16, -1.82]));
  // the sill
  l.push(box([0, -1.4, -1.93], [3.4, 1.02, 0.14], DARK));
  l.push(box([0, -0.88, -1.92], [2.5, 0.045, 0.2], HIDE));
  return weld(l);
};
const canopies = [0.72, 1, 1.32].map(k => put(canopy(k), coat));

/* ---------- the dashboard: one pod on each side of the compass ---------- */
const DIAL = 0.098,
  SWING = 2.2,
  needle = new T.BoxGeometry(0.012, 1, 0.006).translate(0, 0.4, 0),
  lampG = new T.CylinderGeometry(0.021, 0.024, 0.03, 10).rotateX(Math.PI / 2);
const dialParts = (x, y) => {
  const l = [
    [new T.CylinderGeometry(DIAL + 0.018, DIAL + 0.022, 0.03, 20), STEEL, [x, y, 0.065], [Math.PI / 2, 0, 0]],
    [new T.CylinderGeometry(DIAL, DIAL, 0.034, 20), FACE, [x, y, 0.067], [Math.PI / 2, 0, 0]],
  ];
  for (let i = 0; i <= 8; i++) {
    const a = SWING - (i / 8) * SWING * 2,
      big = i % 4 === 0;
    l.push([
      boxG,
      PAPER,
      [x - Math.sin(a) * DIAL * 0.82, y + Math.cos(a) * DIAL * 0.82, 0.086],
      [0, 0, a],
      [big ? 0.012 : 0.007, big ? 0.03 : 0.02, 0.004],
    ]);
  }
  return l;
};
const pod = s => {
  const g = new T.Group(),
    // the screen is on the outside, the dials towards the middle
    sx = s * 0.225,
    at = [-s * 0.095, -s * 0.33],
    l = [
      box([0, 0, 0], [0.98, 0.36, 0.1], DARK),
      box([0, 0, 0.04], [0.94, 0.32, 0.04], STEEL),
      // a leather hood keeps the sun off
      box([0, 0.19, 0.06], [1.02, 0.04, 0.2], HIDE),
      box([0, -0.155, 0.065], [0.94, 0.018, 0.02], MINE),
      box([sx, 0.012, 0.062], [0.43, 0.285, 0.03], DARK),
      box([sx, 0.012, 0.066], [0.39, 0.245, 0.032], FACE),
      ...dialParts(at[0], 0.045),
      ...dialParts(at[1], 0.045),
    ];
  for (const [x, y] of [
    [-0.45, 0.14],
    [0.45, 0.14],
    [-0.45, -0.13],
    [0.45, -0.13],
  ])
    l.push(bolt([x, y, 0.065], 0.014));
  put(weld(l), coat, [0, 0, 0], g);
  g.position.set(s * 0.68, -0.79, -1.8);
  g.rotation.x = -0.28;
  cock.add(g);
  const hands = at.map(x => {
      const o = put(needle, lit.paper, [x, 0.045, 0.094], g);
      o.scale.y = DIAL * 0.78;
      put(new T.CircleGeometry(0.014, 10), lit.off, [x, 0.045, 0.1], g);
      return o;
    }),
    lamps = [0, 1, 2, 3].map(i => put(lampG, lit.off, [-s * (0.075 + i * 0.09), -0.115, 0.07], g));
  return { g, sx, at, hands, lamps };
};
const left = pod(-1),
  right = pod(1);
const W = 0.19,
  TALL = 0.117;

// how hot is too hot, round the edge of its dial: yellow, orange and red, as on the bar
{
  const [hot, worst] = HEAT.bar.map(n => n / 100);
  for (const [from, to, c] of [
    [0, hot, '#dba21c'],
    [hot, worst, '#d2661a'],
    [worst, 1, '#a3281a'],
  ])
    put(
      new T.RingGeometry(
        DIAL * 0.86,
        DIAL * 0.99,
        16,
        1,
        Math.PI / 2 + SWING - to * SWING * 2,
        (to - from) * SWING * 2,
      ),
      light(c),
      [left.at[1], 0.045, 0.0865],
      left.g,
    );
}

/* ---------- left screen: your own mech from behind, in the colours of its armour ---------- */
const figure = new T.Group(),
  paints = {};
figure.position.set(left.sx, 0.012, 0.084);
left.g.add(figure);
// a path of straight lines, cut up for drawing. Each piece is a little smaller than it should be, so that a dark line is
// left between it and the next. to: a corner of it, on the screen
const cut = (d, to) =>
  new T.ShapeGeometry(
    d
      .split('M')
      .filter(Boolean)
      .map(l => {
        const all = l
            .replace('z', '')
            .split('L')
            .map(p => new T.Vector2(...to(p.split(' ').map(Number)))),
          { min, max } = new T.Box2().setFromPoints(all),
          mid = min.add(max).multiplyScalar(0.5);
        return new T.Shape(all.map(p => p.lerp(mid, 0.08)));
      }),
  );
const drawFigure = kind => {
  if (figure.userData.kind === kind) return;
  figure.userData.kind = kind;
  for (const o of [...figure.children]) {
    figure.remove(o);
    o.geometry.dispose();
  }
  const f = shape(kind),
    [x, y, w, h] = f.box,
    k = (TALL * 1.86) / Math.max(h, w * 0.7),
    to = ([a, b]) => [(x + w / 2 - a) * k, (y + h / 2 - b) * k];
  f.sec.forEach((s, i) => (put(cut(f.d[s], to), lit.off, [0, 0, i * 0.0006], figure).userData.sec = s));
};
const paintFigure = m => {
  drawFigure(m.kind);
  for (const o of figure.children) {
    const c = shade(share(m, o.userData.sec), true);
    o.material = c ? (paints[c] ??= light(c)) : lit.off;
  }
};

/* ---------- right screen: who is about, the way you look at the top ---------- */
const scope = new T.Group();
scope.position.set(right.sx, 0.012, 0.084);
right.g.add(scope);
const R0 = TALL * 0.93;
for (const r of [R0, R0 * 0.5]) put(new T.RingGeometry(r - 0.004, r, 28), lit.dim, [0, 0, 0], scope);
put(new T.PlaneGeometry(0.003, R0 * 2), lit.dim, [0, 0, 0], scope);
put(new T.PlaneGeometry(R0 * 2, 0.003), lit.dim, [0, 0, 0], scope);
const sweep = put(new T.CircleGeometry(R0, 5, Math.PI / 2, 0.45), lit.dim, [0, 0, 0.001], scope);
const blips = [lit.pink, lit.green].map(m => {
  const I = new T.InstancedMesh(new T.CircleGeometry(0.0085, 8), m, COCKPIT.blips);
  I.small = true;
  I.frustumCulled = false;
  I.count = 0;
  I.position.z = 0.003;
  scope.add(I);
  return I;
});

/* ---------- the glass: cracks as you are hit, and rain running down ---------- */
const cracks = [
  [1.12, 0.38, 3],
  [-1.2, -0.05, 8],
  [0.62, 0.8, 5],
].map(([x, y, seed]) => {
  const l = [],
    r = i => Math.abs(Math.sin(seed * 12.9 + i * 78.2) * 437.5) % 1;
  for (let i = 0; i < 8; i++) {
    let p = [0, 0, 0],
      a = (i / 8) * 6.283 + r(i) * 0.6;
    for (let j = 0; j < 3; j++) {
      const n = 0.05 + r(i * 5 + j) * 0.11,
        q = [p[0] + Math.cos(a) * n, p[1] + Math.sin(a) * n, 0];
      l.push(bar(p, q, 0.008 - j * 0.002, 0.004, PAPER));
      if (j === 0) {
        const b = a + 1.9;
        l.push(bar(q, [q[0] + Math.cos(b) * 0.06, q[1] + Math.sin(b) * 0.06, 0], 0.005, 0.004, PAPER));
      }
      p = q;
      a += (r(i * 7 + j + 40) - 0.5) * 1.1;
    }
  }
  return put(weld(l), light('#dfe8ea'), [x, y, -1.78]);
});
const O = new T.Object3D(),
  drops = Array.from({ length: COCKPIT.drops }, () => ({ x: 0, y: -9, s: 0.01, v: 0, hold: 0 })),
  wet = new T.InstancedMesh(new T.CircleGeometry(1, 8), light('#a9c3cd'), drops.length);
wet.small = true;
wet.frustumCulled = false;
cock.add(wet);
const rainOn = dt => {
  const n = Math.round(drops.length * clamp(weather.rain * 1.2 - 0.1, 0, 1));
  wet.count = n;
  if (!n) return;
  for (let i = 0; i < n; i++) {
    const d = drops[i];
    if (d.y < -0.75) {
      d.x = (dice() - 0.5) * 3.5;
      d.y = dice() * 1.7 - 0.55;
      d.s = 0.004 + dice() * 0.007;
      d.v = 0;
      d.hold = dice() * 3;
    }
    // it clings, then runs, and wind on the move pushes it on
    if ((d.hold -= dt) < 0) d.v = Math.min(0.9, d.v + dt * (0.35 + Math.abs(game.me.v) * 0.02));
    d.y -= d.v * dt;
    O.position.set(d.x, d.y, -1.74);
    O.scale.set(d.s, d.s * (1 + d.v * 5), 1);
    O.updateMatrix();
    wet.setMatrixAt(i, O.matrix);
  }
  wet.instanceMatrix.needsUpdate = true;
};

/* ---------- a koala on a string. Everybody needs one ---------- */
const charm = new T.Group();
{
  const ball = new T.IcosahedronGeometry(1, 1),
    grey = C('#9a9c9e');
  put(
    weld([
      box([0, -0.085, 0], [0.008, 0.17, 0.008], HIDE),
      [ball, grey, [0, -0.22, 0], [0, 0, 0], [0.066, 0.06, 0.056]],
      [ball, grey, [-0.062, -0.185, 0], [0, 0, 0], [0.034, 0.034, 0.018]],
      [ball, grey, [0.062, -0.185, 0], [0, 0, 0], [0.034, 0.034, 0.018]],
      [ball, PALE, [-0.062, -0.186, 0.012], [0, 0, 0], [0.02, 0.02, 0.012]],
      [ball, PALE, [0.062, -0.186, 0.012], [0, 0, 0], [0.02, 0.02, 0.012]],
      [ball, DARK, [0, -0.228, 0.052], [0, 0, 0], [0.015, 0.023, 0.014]],
      [ball, DARK, [-0.028, -0.206, 0.05], [0, 0, 0], [0.008, 0.008, 0.006]],
      [ball, DARK, [0.028, -0.206, 0.05], [0, 0, 0], [0.008, 0.008, 0.006]],
      [ball, grey, [0, -0.3, 0], [0, 0, 0], [0.05, 0.055, 0.042]],
      [ball, PALE, [0, -0.3, 0.02], [0, 0, 0], [0.03, 0.038, 0.027]],
      ...[-1, 1].flatMap(s => [
        [ball, grey, [s * 0.052, -0.28, 0.022], [0, 0, s * 0.7], [0.016, 0.034, 0.017]],
        [ball, grey, [s * 0.036, -0.345, 0.024], [0, 0, s * 0.5], [0.02, 0.026, 0.024]],
      ]),
    ]),
    coat,
    [0, 0, 0],
    charm,
  );
  charm.position.set(-0.92, 1.12, -1.75);
  cock.add(charm);
}
const hang = { x: 0, z: 0, vx: 0, vz: 0, v: 0, y: 0 };
const swing = dt => {
  const { v } = game.me,
    pull =
      clamp((v - hang.v) / dt, -20, 20) * 0.35 + Math.sin(game.me.ph * 2) * Math.min(3, Math.abs(v) * 0.3),
    turn = clamp(wrap(aim.y - hang.y) / dt, -4, 4);
  hang.v = v;
  hang.y = aim.y;
  hang.vx += (-32 * hang.x - 1.6 * hang.vx + pull) * dt;
  hang.vz += (-32 * hang.z - 1.6 * hang.vz + turn * 3 + (dice() - 0.5) * game.shake * 60) * dt;
  hang.x = clamp(hang.x + hang.vx * dt, -0.9, 0.9);
  hang.z = clamp(hang.z + hang.vz * dt, -0.9, 0.9);
  charm.rotation.set(hang.x, 0, hang.z);
};

const at = [0, 0, 0, 0];
const share = (m, k) => m.hp[k] / (m.max[k] || 1);
const instruments = dt => {
  const m = game.me,
    now = [
      Math.abs(m.v) / (m.K.spd * 1.3),
      m.heat / 100,
      jets(m).lift ? m.fuel : 0,
      Object.keys(m.max).reduce((a, k) => a + Math.max(0, m.hp[k]), 0) /
        Object.values(m.max).reduce((a, b) => a + b, 0),
    ];
  now.forEach((v, i) => (at[i] = lerp(at[i], clamp(v, 0, 1), 1 - Math.exp(-dt * 8))));
  [...left.hands, ...right.hands].forEach((o, i) => (o.rotation.z = SWING - at[i] * SWING * 2));
  paintFigure(m);
  // lamps: pink for trouble, green for good news
  const blink = game.time % 0.5 < 0.28,
    off = m.off > 0,
    list = [
      [left, 0, m.heat > COCKPIT.hot && lit.pink],
      [left, 1, blink && msl.some(s => s.tgt === m) && lit.pink],
      [left, 2, (m.hp.LL <= 0 || m.hp.RL <= 0) && lit.pink],
      [left, 3, off && blink && lit.pink],
      [right, 0, blink && Math.min(share(m, 'CT'), share(m, 'HD')) < COCKPIT.hurt && lit.pink],
      [right, 1, jets(m).lift && m.fuel > 0.98 && !off && lit.green],
      [right, 2, S.lock >= 1 && lit.green],
      [right, 3, !off && lit.green],
    ];
  for (const [p, i, on] of list) p.lamps[i].material = on || lit.off;
  // and the scope
  sweep.rotation.z = -game.time * 2.4;
  const c = Math.cos(aim.y),
    s = Math.sin(aim.y);
  [foes().filter(known), mates.filter(q => q.alive)].forEach((l, j) => {
    let n = 0;
    for (const q of l) {
      const dx = (q.p.x - m.p.x) / COCKPIT.range,
        dz = (q.p.z - m.p.z) / COCKPIT.range;
      if (n >= COCKPIT.blips || Math.hypot(dx, dz) > 1 || off) continue;
      O.position.set((dx * c - dz * s) * R0, (-dx * s - dz * c) * R0, 0);
      O.scale.set(1, 1, 1);
      O.updateMatrix();
      blips[j].setMatrixAt(n++, O.matrix);
    }
    blips[j].count = n;
    blips[j].instanceMatrix.needsUpdate = true;
  });
  scope.visible = figure.visible = !off;
};
// once a step while you sit in it
const cockStep = dt => {
  const { me } = game,
    k = me.K.sc,
    wide = cam.aspect / 1.75,
    tall = cam.aspect < 1;
  cock.position.copy(cam.position);
  cock.quaternion.copy(cam.quaternion);
  cock.scale.set(wide * (tall ? 1.25 : 1), 1, 1);
  cock.translateY(Math.sin(me.ph * 2) * 0.012 * clamp(Math.abs(me.v) / 8, 0, 1));
  canopies.forEach((o, i) => (o.visible = i === (k < COCKPIT.light ? 0 : k < COCKPIT.heavy ? 1 : 2)));
  // dials stay round, whatever the shape of the screen. Held upright, there is no room for them
  const fit = Math.min(1, wide);
  for (const p of [left, right]) {
    p.g.visible = !tall;
    p.g.scale.set(fit / wide, fit, fit);
  }
  charm.scale.x = 1 / cock.scale.x;
  const hurt = Math.min(share(me, 'HD'), share(me, 'CT'));
  cracks.forEach((o, i) => (o.visible = hurt < COCKPIT.cracks[i]));
  const dim = 1 - COCKPIT.dim * U.uNight.value;
  for (const [m, base] of lights) m.uniforms.uCol.value.copy(base).multiplyScalar(dim);
  rainOn(dt);
  if (dt > 0) swing(dt);
  if (!tall) instruments(dt);
};
scene.add(cock);

/* ---------- the names on the dials. They are words of the page, so they can be read at any size ---------- */
const names = ['speed', 'heat', 'jets', 'plate'].map(n => $('d-' + n)),
  mid = V(0, 0, 0);
// is the dashboard there to be read? Not from outside, zoomed in, or on a screen held upright
const reading = () => cock.visible && left.g.visible && cam.zoom < COCKPIT.zoom;
const nameDials = () => {
  const on = reading();
  document.body.classList.toggle('dials', on);
  if (!on) return;
  cock.updateMatrixWorld();
  [left, right].forEach((p, i) =>
    p.at.forEach((x, j) => {
      p.g.localToWorld(mid.set(x, COCKPIT.name, 0.1)).project(cam);
      names[i * 2 + j].style.transform =
        `translate(${((mid.x + 1) / 2) * innerWidth}px,${((1 - mid.y) / 2) * innerHeight}px) translate(-50%,-50%)`;
    }),
  );
  names[0].textContent = `${Math.round(Math.abs(game.me.v) * 3.6)} km/h`;
};

// for the tests
const dash = {
  figure,
  reading,
  hands: [left.hands, right.hands],
  lamps: [left.lamps, right.lamps],
  cracks,
  blips,
};

export { cock, cockStep, dash, nameDials };
