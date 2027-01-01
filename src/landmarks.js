// Opera House, Circular Quay, Fort Denison, Luna Park wheel and boats.
import * as T from 'three';
import { V, lerp, rnd } from './core.js';
import { MAP } from './maps.js';
import { ll, sd } from './geography.js';
import { C, FADE, GRN, HEAD, PINK, U, ink, scene } from './ink.js';
import { block, boxG, mesh, solid, solids, surf } from './geometry.js';
import './harbourbridge.js';
import { hg, mDark, mGreen, mInk, mPink, mSand, mStone, mWhite } from './city.js';

const shellMeshes = [],
  boats = [],
  ferries = [];
const wheel = new T.Group();
if (MAP.city) {
  /* ---------- Opera House: every sail is cut from one sphere, as Utzon did ---------- */
  const opera = new T.Group();
  opera.position.set(-2, 0, -14);
  opera.rotation.y = -0.1;
  scene.add(opera);
  const mSail = ink({ mode: 2, flood: 1, c: C('#efe4cc'), id: 0.42, lo: 0.0, hi: 0.4, ink: 0.05, two: 1 }),
    mGlass = ink({ mode: 4, c: C('#2c2c2c'), id: 0.98, ink: 0.1, two: 1 }),
    mPod = ink({ c: C('#c2a088'), id: 0.7, lo: 0.18, hi: 0.62, ink: 0.18 });
  const RAD = 75;
  const sail = (par, z, dir, w, h, back, lean) => {
    // z: feet, dir -1 mouth faces the harbour (north), +1 city
    const y0 = 13,
      f = dir;
    const Pk = V(0, y0 + h, z + f * lean),
      Q = V(0, y0 + h * 0.42, z - f * back);
    for (const s of [1, -1]) {
      const B = V(s * w, y0, z);
      const a = B.clone().sub(Q),
        b = Pk.clone().sub(Q),
        n = a.clone().cross(b),
        n2 = n.lengthSq();
      const cc = n
        .clone()
        .cross(a)
        .multiplyScalar(b.lengthSq())
        .add(b.clone().cross(n).multiplyScalar(a.lengthSq()))
        .divideScalar(2 * n2);
      const off = Math.sqrt(Math.max(0, RAD * RAD - cc.lengthSq())),
        nn = n.normalize();
      if (nn.x * s > 0) nn.negate();
      const O = Q.clone().add(cc).addScaledVector(nn, off);
      const m = V(0, O.y, O.z),
        r = Math.hypot(Pk.y - m.y, Pk.z - m.z);
      let a0 = Math.atan2(Pk.y - m.y, Pk.z - m.z),
        a1 = Math.atan2(Q.y - m.y, Q.z - m.z);
      if (a1 - a0 > Math.PI) a1 -= 2 * Math.PI;
      if (a0 - a1 > Math.PI) a1 += 2 * Math.PI;
      const e0 = B.clone().sub(O),
        pt = (i, j) => {
          const t = lerp(a0, a1, i),
            e = V(0, m.y + Math.sin(t) * r, m.z + Math.cos(t) * r).sub(O);
          const an = e0.angleTo(e) || 1e-4,
            S = Math.sin(an);
          return e0
            .clone()
            .multiplyScalar(Math.sin((1 - j) * an) / S)
            .addScaledVector(e, Math.sin(j * an) / S)
            .add(O);
        };
      shellMeshes.push(mesh(surf(20, 18, pt), mSail, null, 0, null, par));
      if (s > 0) {
        const rib = [];
        for (let j = 0; j <= 18; j++) rib.push(pt(0.07, j / 18));
        mesh(
          surf(20, 18, (i, j) => {
            const q = rib[Math.round(j * 18)];
            return V(lerp(-q.x, q.x, i) * 0.99, q.y - 0.4, q.z - f * (1 - Math.pow(2 * i - 1, 2)) * -2.5);
          }),
          mGlass,
          null,
          0,
          null,
          par,
        );
      }
      // side infill shell, closing the gap to the next sail
      shellMeshes.push(
        mesh(
          surf(8, 8, (i, j) => {
            const e = pt(1, j);
            return V(
              lerp(e.x, s * w * 0.86 * (1 - j * 0.999), i),
              lerp(e.y, y0, i),
              lerp(e.z, z - f * back * 1.02, i),
            );
          }),
          mSail,
          null,
          0,
          null,
          par,
        ),
      );
    }
  };
  const hall = (x, ry, k) => {
    const g = new T.Group();
    g.position.set(x, 0, 0);
    g.rotation.y = ry;
    opera.add(g);
    sail(g, -44 * k, -1, 16 * k, 27 * k, 22 * k, 17 * k);
    sail(g, -22 * k, -1, 21 * k, 41 * k, 27 * k, 17 * k);
    sail(g, 5 * k, -1, 24 * k, 54 * k, 30 * k, 15 * k);
    sail(g, 42 * k, 1, 17 * k, 29 * k, 20 * k, 13 * k);
  };
  hall(-27, 0.06, 1);
  hall(29, -0.07, 0.84);
  {
    const g = new T.Group();
    g.position.set(-38, -1, 78);
    g.rotation.y = 0.1;
    opera.add(g);
    sail(g, -4, -1, 8, 13, 9, 6);
    sail(g, 7, 1, 8, 12, 8, 5);
  }
  block(mPod, 0, 0, -8, 114, 8, 176, 0, false, opera);
  block(mPod, 0, 8, -8, 106, 5.4, 164, 0, false, opera);
  for (let i = 0; i < 9; i++) block(mPod, 0, 0, 82 + i * 3.2, 92, 12.4 - i * 1.35, 3.4, 0, false, opera);
  solid(-2, -22, 114, 176, -0.1, 0, 13.4);
  {
    const at = (x, z, w, d, r, y0, y1) => {
      const c = Math.cos(-0.1),
        s = Math.sin(-0.1);
      solid(-2 + x * c + z * s, -14 - x * s + z * c, w, d, -0.1 + r, y0, y1);
      return solids.at(-1);
    };
    for (let i = 0; i < 9; i++) at(0, 82 + i * 3.2, 92, 3.6, 0, 0, 12.4 - i * 1.35);
    for (const a of [
      [-27, -6, 38, 112, 0.06, 13, 48],
      [29, -5, 32, 94, -0.07, 13, 42],
      [-38, 78, 14, 22, 0.1, 11, 24],
    ])
      at(...a).mv = 1;
  }
  /* ---------- Circular Quay ---------- */
  for (let i = 0; i < 5; i++) {
    const x = -405 + i * 42;
    block(mStone, x, 0, 452, 13, 2.4, 100, 0);
    block(mWhite, x, 2.4, 455, 10, 5, 82, 0, false);
    mesh(hg, mGreen, [x, 6.2, 455], 0, [12, 2.6, 84]);
  }
  block(mStone, -330, 13, 536, 330, 3, 24, -0.03);
  block(mWhite, -330, 5, 540, 190, 8, 18, -0.03, false);
  block(mWhite, -330, 16, 536, 328, 2.2, 1.2, -0.03, false);
  for (let i = 0; i < 14; i++) block(mStone, -485 + i * 24, 0, 536 - (i - 6.5) * -0.7, 3, 13, 16, 0, false);
  block(mWhite, -480, 3, 205, 30, 14, 190, 0);
  mesh(hg, mDark, [-480, 14, 205], 0, [32, 4, 194]);
  // passenger terminal
  {
    const s = (x, z, y = 0) => {}; // liner at the terminal
    const g = new T.Group();
    g.position.set(-428, 0, 190);
    scene.add(g);
    const hull = surf(24, 10, (i, j) => {
      const t = i * 2 - 1,
        w = 15 * Math.pow(1 - Math.pow(Math.abs(t), t < 0 ? 3.4 : 7), 0.6) * (0.8 + 0.2 * j),
        a = j * 2 - 1;
      return V(a * w, 0, t * 118 * (1 + (t < 0 ? 0.03 : 0)));
    });
    const side = q =>
      surf(30, 6, (i, j) => {
        const t = i * 2 - 1,
          w = 15 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t < 0 ? 3 : 8)), 0.6) * (0.72 + 0.28 * j);
        return V(q * w, -2 + j * 16, t * 118 - (t < -0.6 ? j * 8 * (-t - 0.6) * 2.5 : 0));
      });
    const m = ink({ c: C('#303030'), id: 0.85, lo: 0.55, hi: 0.9, ink: 0.3, two: 1 });
    mesh(side(1), m, null, 0, null, g);
    mesh(side(-1), m, null, 0, null, g);
    hull.translate(0, 13.8, 0);
    mesh(hull, mWhite, null, 0, null, g);
    for (let k = 0; k < 5; k++)
      block(
        ink({ mode: 1, panes: [3.2, 4.4], c: C('#8c8c8c'), id: 0.45, lo: 0.05, hi: 0.5, ink: 0.1 }),
        0,
        14 + k * 4.4,
        8 + k * 3,
        27 - k * 1.5,
        4.4,
        184 - k * 17,
        0,
        false,
        g,
      );
    mesh(new T.CylinderGeometry(5, 6.5, 14, 12), mPink, [0, 42, 52], 0, [0.8, 1, 1.4], g);
    solid(-428, 190, 30, 236, 0, 0, 37);
  }
  /* ---------- Fort Denison, Luna Park-side wheel ---------- */
  {
    const [x, z] = ll(-33.8549, 151.2256);
    block(mSand, x - 8, 0, z, 62, 8, 17, -0.25);
    mesh(new T.CylinderGeometry(9, 10.5, 17, 18), mSand, [x + 28, 8.5, z + 6]);
    mesh(new T.CylinderGeometry(9.8, 9.8, 2.2, 18), mDark, [x + 28, 17.6, z + 6]);
    mesh(new T.CylinderGeometry(0.3, 0.4, 16, 5), mInk, [x + 28, 26, z + 6]);
    solid(x + 28, z + 6, 19, 19, 0, 0, 19);
  }
  {
    const [x, z] = ll(-33.8462, 151.2103);
    wheel.position.set(x, 27, z);
    wheel.rotation.y = 1.2;
    scene.add(wheel);
    const w = new T.Group();
    wheel.add(w);
    wheel.w = w;
    mesh(new T.TorusGeometry(20, 0.7, 6, 40), mPink, null, 0, null, w);
    mesh(new T.TorusGeometry(14, 0.4, 6, 36), mPink, null, 0, null, w);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      const b = mesh(boxG, mInk, [Math.cos(a) * 10, Math.sin(a) * 10, 0], 0, [20, 0.4, 0.4], w);
      b.rotation.z = a;
      mesh(boxG, i % 2 ? mGreen : mWhite, [Math.cos(a) * 20, Math.sin(a) * 20, 0], 0, [3, 3, 3], w);
    }
    for (const q of [-1, 1]) {
      const b = mesh(boxG, mInk, [q * 6, -12, 2], 0, [1, 26, 1], wheel);
      b.rotation.z = q * 0.45;
    }
    const [lx, lz] = ll(-33.8478, 151.2107);
    for (const q of [-11, 11]) {
      block(mWhite, lx, 3, lz + q, 8, 24, 8);
      mesh(new T.ConeGeometry(6, 12, 8), mPink, [lx, 33, lz + q]);
    }
    block(mGreen, lx, 17, lz, 6, 5, 20, 0, false);
  }
  /* ---------- boats ---------- */
  const loft = (rings, seg = 14) =>
    surf(rings.length - 1, seg, (i, j) => {
      const r = rings[Math.round(i * (rings.length - 1))],
        a = -j * 6.2832;
      return V(Math.cos(a) * r[2], r[1] + Math.sin(a) * r[3], r[0]);
    });
  const wakeM = new T.ShaderMaterial({
    uniforms: U,
    blending: T.NoBlending,
    side: T.DoubleSide,
    vertexShader: `varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:
      HEAD +
      FADE +
      `varying vec2 vU;varying vec3 vW;void main(){float e=abs(vU.x-.5)*2.;float n=ns(vec2(vU.x*22.,vU.y*9.-uT*1.6));if(n*(1.-vU.y)*(.35+e)<.17)discard;vec3 c=mix(vec3(1.),cI,step(.93,e)*.5);gl_FragColor=vec4(fade(c,distance(cameraPosition,vW),20.),.12);}`,
  });
  const wakeG = surf(6, 12, (i, j) => V((i - 0.5) * (9 + j * 34), 1.3, 18 + j * 95));
  const mkFerry = () => {
    const g = new T.Group();
    const hs = q =>
      surf(20, 4, (i, j) => {
        const t = i * 2 - 1,
          w = 5.6 * Math.pow(1 - Math.pow(Math.abs(t), 3), 0.6) * (0.8 + 0.2 * j);
        return V(q * w, -1.5 + j * 5, t * 23);
      });
    const m = ink({ c: GRN, id: 0.5, lo: 0.75, hi: 1, ink: 0.25, two: 1 });
    mesh(hs(1), m, null, 0, null, g);
    mesh(hs(-1), m, null, 0, null, g);
    mesh(
      surf(20, 2, (i, j) => {
        const t = i * 2 - 1;
        return V((j * 2 - 1) * 5.6 * Math.pow(1 - Math.pow(Math.abs(t), 3), 0.6), 3.4, t * 23);
      }),
      mWhite,
      null,
      0,
      null,
      g,
    );
    const mw = ink({
      mode: 1,
      local: 1,
      panes: [2.4, 3.6],
      c: C('#e3c47c'),
      id: 0.35,
      lo: 0.06,
      hi: 0.45,
      ink: 0.08,
    });
    block(mw, 0, 3.4, 0, 9.4, 3.6, 34, 0, false, g);
    block(mGreen, 0, 7, 0, 10, 0.6, 36, 0, false, g);
    block(mw, 0, 7.6, 0, 8.4, 3, 24, 0, false, g);
    block(mGreen, 0, 10.6, 0, 9, 0.5, 25, 0, false, g);
    block(mw, 0, 11.1, -9, 4, 2.6, 3.4, 0, false, g);
    block(mw, 0, 11.1, 9, 4, 2.6, 3.4, 0, false, g);
    mesh(new T.CylinderGeometry(1.2, 1.5, 5, 10), mGreen, [0, 13.4, 0], 0, null, g);
    mesh(new T.CylinderGeometry(1.25, 1.25, 1.2, 10), mInk, [0, 16, 0], 0, null, g);
    mesh(wakeG, wakeM, null, 0, null, g);
    scene.add(g);
    return g;
  };
  [
    [
      [-345, 370],
      [-310, 150],
      [-200, -130],
      [100, -250],
      [700, -380],
      [1500, -300],
      [1700, -60],
      [900, -40],
      [400, -190],
      [-60, -190],
      [-260, 100],
    ],
    [
      [-300, 380],
      [-240, 60],
      [-320, -250],
      [-440, -540],
      [-900, -640],
      [-1500, -560],
      [-1250, -430],
      [-720, -430],
      [-400, -430],
      [-190, -120],
      [-250, 180],
    ],
  ].forEach((p, k) => {
    const c = new T.CatmullRomCurve3(
      p.map(q => V(q[0], 0, q[1])),
      true,
    );
    const L = c.getLength();
    for (let i = 0; i < 2; i++) ferries.push({ g: mkFerry(), c, L, o: i * 0.5 + k * 0.21 });
  });
  {
    const mS = ink({ c: C('#b5b5b5'), id: 0.3, lo: 0.02, hi: 0.5, ink: 0.06, two: 1 }),
      mP = ink({ c: PINK, id: 0.3, lo: 0.5, hi: 0.9, ink: 0.06, two: 1 });
    const main = surf(8, 8, (i, j) =>
        V(Math.sin(i * 3.14) * 1.1 * (1 - j), 2 + j * 15, i * 6.5 * (1 - j) + 0.2),
      ),
      jib = surf(8, 8, (i, j) =>
        V(Math.sin(i * 3.14) * 1.3 * (1 - j), 1.8 + j * 12.5, -5.6 * (1 - j) + i * 5 * (1 - j) - 0.4),
      );
    const hul = loft(
      [
        [-6, 1.2, 0.05, 0.05],
        [-4, 0.8, 0.9, 0.8],
        [0, 0.5, 1.7, 1.2],
        [4, 0.7, 1.4, 1],
        [5.5, 0.9, 1, 0.7],
      ],
      10,
    );
    for (let i = 0; i < 34 && boats.length < 17; i++) {
      const x = -1500 + rnd() * 3300,
        z = -800 + rnd() * 900;
      if (sd(x, z) > -75) continue;
      const g = new T.Group();
      mesh(hul, mWhite, null, 0, null, g);
      mesh(main, mS, null, 0, null, g);
      mesh(jib, boats.length % 4 === 0 ? mP : mS, null, 0, null, g);
      block(mInk, 0, 1, 0, 0.22, 16.5, 0.22, 0, false, g);
      g.scale.setScalar(1.35);
      scene.add(g);
      boats.push({ g, x, z, a: rnd() * 6.28 });
    }
  }
}

export { boats, ferries, shellMeshes, wheel };
