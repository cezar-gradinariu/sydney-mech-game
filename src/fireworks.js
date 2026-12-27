// New Year's Eve on the harbour: shells over the water, fans off the bridge's arch and a curtain of sparks from its
// deck. Only light and noise. Nothing here can hit anybody.
import * as T from 'three';
import { V, lerp, mdev } from './core.js';
import { SHOW } from './balance.js';
import { S, game } from './state.js';
import { C, U, cam, ink, scene } from './ink.js';
import { boxG } from './geometry.js';
import { BL, onB, sd } from './geography.js';
import { onSpan } from './works.js';
import { weather } from './weather.js';
import { distant } from './ambience.js';
import { blast, tone } from './sound.js';

// no pink and no green among them: those say who is who
const HUES = ['#ffd27a', '#ff8a4a', '#6fb6ff', '#a58bff', '#f4f6ff', '#ff5a3c', '#6fe0ea'].map(C),
  GOLD = HUES[0],
  SILVER = HUES[4];
const I = new T.InstancedMesh(boxG.clone(), ink({ burn: 1, spark: 1, hue: 1, hot: 1 }), SHOW.most);
Object.assign(I.material, {
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.ZeroFactor,
  blendEquationAlpha: T.MaxEquation,
});
I.frustumCulled = false;
I.renderOrder = 2;
I.count = 0;
I.visible = false;
I.instanceColor = new T.InstancedBufferAttribute(new Float32Array(SHOW.most * 3).fill(1), 3);
const age = new T.InstancedBufferAttribute(new Float32Array(SHOW.most * 2), 2);
I.geometry.setAttribute('age', age);
scene.add(I);

const stars = Array.from({ length: SHOW.most }, () => ({ l: 0 })),
  // shells on their way up
  rising = [];
let at = 0,
  next = 0,
  grand = 0,
  wait = 0,
  was = false,
  won = false;
// trail: seconds of its way that each one draws behind it
const star = (x, y, z, vx, vy, vz, l, s, c, { drag = 1.5, g = 9, trail = 0.1, late = 0 } = {}) =>
  Object.assign(stars[at++ % SHOW.most], { x, y, z, vx, vy, vz, l, L: l, s, c, drag, g, trail, late });
const any = l => l[(Math.random() * l.length) | 0],
  some = n => Math.round(n * (game.smooth ? 1 : 0.5));
// evenly over a ball, with a little disorder
const ball = (n, f) => {
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996 + Math.random() * 0.25;
    f(Math.cos(a) * r, y, Math.sin(a) * r, i);
  }
};
const KINDS = {
  // a ball, often with a heart of another colour
  chrysanthemum: (p, c, v) => {
    const heart = any(HUES);
    ball(some(150), (x, y, z) =>
      star(p.x, p.y, p.z, x * v, y * v, z * v, 2 + Math.random() * 0.7, 1.5, c, { trail: 0.3 }),
    );
    ball(some(34), (x, y, z) =>
      star(p.x, p.y, p.z, x * v * 0.45, y * v * 0.45, z * v * 0.45, 1.7, 1.4, heart),
    );
  },
  // long golden branches that hang down over the water
  willow: (p, c, v) =>
    ball(some(100), (x, y, z) =>
      star(p.x, p.y, p.z, x * v * 0.8, y * v * 0.7 + 14, z * v * 0.8, 3.6 + Math.random(), 1.3, GOLD, {
        drag: 1.1,
        g: 15,
        trail: 0.5,
      }),
    ),
  ring: (p, c, v) => {
    const a = Math.random() * 3.14,
      tilt = 0.5 + Math.random() * 0.7;
    for (let i = 0, n = some(84); i < n; i++) {
      const b = (i / n) * 6.283,
        x = Math.cos(b),
        h = Math.sin(b);
      star(
        p.x,
        p.y,
        p.z,
        (x * Math.cos(a) - h * Math.cos(tilt) * Math.sin(a)) * v,
        h * Math.sin(tilt) * v,
        (x * Math.sin(a) + h * Math.cos(tilt) * Math.cos(a)) * v,
        2.2,
        1.7,
        c,
      );
    }
    ball(some(24), (x, y, z) => star(p.x, p.y, p.z, x * v * 0.4, y * v * 0.4, z * v * 0.4, 1.8, 1.5, SILVER));
  },
  // a burst, and a moment later every star of it twinkles
  crackle: (p, c, v) =>
    ball(some(120), (x, y, z) => {
      const k = 0.5 + Math.random() * 0.5;
      star(p.x, p.y, p.z, x * v * k, y * v * k, z * v * k, 2.9, 1.5, c, { late: 1, trail: 0.2 });
    }),
};
/* ---------- where they go up ---------- */
const SITES = SHOW.sites.filter(([x, z]) => sd(x, z) < -20),
  ahead = V(0, 0, 0);
// mostly where you are looking, and never on top of you
const site = () => {
  cam.getWorldDirection(ahead);
  const far = SITES.filter(([x, z]) => Math.hypot(x - cam.position.x, z - cam.position.z) > SHOW.near),
    seen = far.filter(([x, z]) => {
      const dx = x - cam.position.x,
        dz = z - cam.position.z;
      return (dx * ahead.x + dz * ahead.z) / (Math.hypot(dx, dz) * Math.hypot(ahead.x, ahead.z) || 1) > 0.75;
    });
  return any(seen.length && Math.random() < SHOW.ahead ? seen : far.length ? far : SITES);
};
const thump = (p, k) => {
  if (S.mode !== 'play') return;
  const d = p.distanceTo(cam.position),
    v = k * Math.exp(-d / SHOW.heard);
  distant(() => {
    blast(230, 42, 1.6, v, 0.7, 'lowpass', d / 343);
    tone('sine', 62, 26, 0.9, v * 0.7, d / 343);
  });
};
const send = () => {
  const s = site();
  if (!s) return;
  const y = lerp(...SHOW.high, Math.random()),
    x = s[0] + (Math.random() - 0.5) * 110,
    z = s[1] + (Math.random() - 0.5) * 110;
  rising.push({
    x,
    z,
    y: 0,
    to: y,
    v: y / SHOW.rise,
    t: SHOW.rise,
    c: any(HUES),
    kind: any(Object.keys(KINDS)),
  });
};
const burst = r => {
  const p = V(r.x, r.to, r.z);
  KINDS[r.kind](p, r.c, lerp(...SHOW.wide, Math.random()));
  // it lights the harbour, but not for eyes that flashes trouble
  if (!mdev) {
    U.uShow.value.set(p.x, p.y, p.z, 1);
    U.uShowC.value.copy(r.kind === 'willow' ? GOLD : r.c);
  }
  thump(p, 1);
};
/* ---------- the bridge ---------- */
const curtain = dt => {
  for (let i = some(SHOW.curtain * dt + Math.random()); i--;) {
    const s = Math.random() * BL,
      [x, z] = onB(s, Math.random() < 0.5 ? -15 : 15),
      // what has fallen into the harbour throws no sparks
      on = onSpan(...onB(s, 0));
    if (on)
      star(x, on.y - 3, z, (Math.random() - 0.5) * 3, -4, (Math.random() - 0.5) * 3, 2.3, 0.75, GOLD, {
        drag: 0.5,
        g: 13,
        trail: 0.2,
      });
  }
};
const fan = () => {
  const c = any(HUES),
    side = Math.random() < 0.5 ? -1 : 1;
  for (let i = 0; i < 9; i++) {
    const k = i / 8,
      [x, z] = onB(BL * (0.1 + 0.8 * k), 0),
      [x1, z1] = onB(BL * (0.1 + 0.8 * k) + 1, 0),
      lean = (k - 0.5) * 95 + side * 14;
    for (let j = 0; j < 4; j++)
      star(
        x,
        SHOW.arch[0] + SHOW.arch[1] * 4 * k * (1 - k),
        z,
        (x1 - x) * lean + (Math.random() - 0.5) * 9,
        105 + j * 9,
        (z1 - z) * lean + (Math.random() - 0.5) * 9,
        1.5 + Math.random() * 0.4,
        1.5,
        j % 2 ? SILVER : c,
        { drag: 1.2, g: 22, trail: 0.22 },
      );
  }
  const [x, z] = onB(BL / 2, 0);
  thump(V(x, 130, z), 0.5);
};
/* ---------- the show ---------- */
let fans = 0;
const clearShow = () => {
  for (const q of stars) q.l = 0;
  rising.length = 0;
  next = 0;
  // it opens with everything
  grand = SHOW.grand;
  wait = SHOW.every;
  fans = 0;
  U.uShow.value.w = 0;
};
const showStep = dt => {
  if (S.mode === 'bay') {
    I.visible = false;
    U.uShow.value.w = 0;
    return;
  }
  U.uShow.value.w *= Math.exp(-dt * 2.4);
  if (weather.show !== was) {
    was = weather.show;
    clearShow();
  }
  if (weather.show) {
    if (S.won && !won) grand = SHOW.grand;
    won = S.won;
    if (grand > 0) {
      grand -= dt;
      curtain(dt);
      if ((fans -= dt) <= 0) {
        fans = 1.1;
        fan();
      }
    } else if ((wait -= dt) <= 0) {
      wait = SHOW.every;
      grand = SHOW.grand;
    }
    if ((next -= dt) <= 0) {
      next = lerp(...SHOW.gap, Math.random()) * (grand > 0 ? 0.5 : 1);
      send();
      if (Math.random() < 0.25) send();
    }
    for (let i = rising.length - 1; i >= 0; i--) {
      const r = rising[i];
      // slower and slower to the top
      const k = 1 - (r.t -= dt) / SHOW.rise;
      r.y = r.to * (1 - (1 - Math.min(1, k)) ** 2);
      star(r.x, r.y, r.z, 0, r.v * (1 - k), 0, 0.5, 1, GOLD, { trail: 0.1, g: 2 });
      if (r.t > 0) continue;
      rising.splice(i, 1);
      burst(r);
    }
  }
  draw(dt);
};
const m = new T.Matrix4(),
  X = V(0, 0, 0),
  Y = V(0, 0, 0),
  Z = V(0, 0, 0);
const draw = dt => {
  let n = 0;
  for (const q of stars) {
    if (!(q.l > 0) || (q.l -= dt) <= 0) continue;
    const f = Math.exp(-q.drag * dt);
    q.vx *= f;
    q.vz *= f;
    q.vy = q.vy * f - q.g * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    if (q.y < 0) {
      q.l = 0;
      continue;
    }
    const u = 1 - q.l / q.L;
    // crackling: on and off, until it burns out
    if (q.late && u > 0.45 && Math.random() < 0.55) continue;
    const v = Math.hypot(q.vx, q.vy, q.vz) || 1,
      // never thinner than a brush can draw, however far off
      far = Math.max(1, Math.hypot(q.x - cam.position.x, q.z - cam.position.z) / 380),
      s = q.s * SHOW.star * far * (1 - u * u * 0.75),
      long = Math.max(s * 1.6, v * q.trail * Math.min(1, u * 9));
    Z.set(q.vx / v, q.vy / v, q.vz / v);
    X.set(Z.z, 0, -Z.x);
    if (X.lengthSq() < 1e-6) X.set(1, 0, 0);
    X.normalize();
    Y.crossVectors(Z, X);
    m.makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(long));
    m.setPosition(
      q.x - (q.vx / v) * long * 0.5,
      q.y - (q.vy / v) * long * 0.5,
      q.z - (q.vz / v) * long * 0.5,
    );
    I.setMatrixAt(n, m);
    I.instanceColor.setXYZ(n, q.c.r, q.c.g, q.c.b);
    age.setXY(n++, u, 0);
  }
  I.count = n;
  I.visible = n > 0;
  if (n) I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = age.needsUpdate = true;
};

// for the tests: how many stars are up, and whether the bridge is at it
const showNow = () => [I.count, grand > 0];

export { SITES as showSites, clearShow, showNow, showStep };
