// Ground, rocks and landmarks outside the city.
import * as T from 'three';
import { V, rnd } from './core.js';
import { MAP, inBed } from './maps.js';
import { G, H, sd } from './geography.js';
import { C, TINT, ink, scene } from './ink.js';
import { beams, block, boxG, mesh, solid } from './geometry.js';
import './landmarks.js';
import { byBridge, stockFuel } from './works.js';
import { digIn } from './trenches.js';
import { buildYards, paved } from './yards.js';
import { buildPlain } from './plain.js';
import { buildPit } from './pit.js';
import { buildOpal } from './opal.js';
import { buildJungle } from './jungle.js';
import { buildGrove } from './gondwana.js';
import { buildTasman } from './tasman.js';
import { buildRange } from './range.js';
import { buildWeir } from './weir.js';
import { buildHall } from './hall.js';
import { mDark, mInk, mSand, mStone, mWhite } from './city.js';

// boulders match the ground they came from: rusty sandstone, mossy river stone, or bare granite
const ROCK = {
  outback: ['#bd6433', '#c5773f', '#a95628'],
  forest: ['#7f7a5f', '#6c7558', '#8d7c60'],
  mountains: ['#8b8b8b', '#77797a', '#9b968e'],
  front: ['#7c7264', '#8b8172', '#69614f'],
  reef: ['#8d877a', '#6f7470', '#a99d86'],
  menindee: ['#b08860', '#9c7452', '#c4a076'],
  plain: ['#d8c09a', '#c9a678', '#b9875c'],
  pit: ['#a4482c', '#7c3428', '#bf6a42'],
  opal: ['#c99a70', '#d8b088', '#a87552'],
  jungle: ['#5f6a55', '#73745f', '#4f5d4c'],
  gondwana: ['#5a6450', '#4c5646', '#6d6c58'],
  range: ['#a98a62', '#bd9c70', '#8d7352'],
  tasman: ['#666d70', '#565d61', '#787d7a'],
}[MAP.id]?.map(C);
let sails = null;
const mBand = ink({ c: C('#a4532b'), id: 0.6, lo: 0.3, hi: 0.8, ink: 0.4 }),
  mLight = ink({ c: C('#ffe9a8'), id: 0.2, lo: 0.95, hi: 1, ink: 0.02, glow: 1, hot: 0.8 });
if (!MAP.city) {
  const dry = MAP.id === 'outback';
  {
    const g = new T.PlaneGeometry(G.w, G.h, G.n - 1, G.n - 1);
    g.rotateX(-Math.PI / 2);
    g.translate(G.x0 + G.w / 2, 0, G.z0 + G.h / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, G.hi[i]);
    g.computeVertexNormals();
    mesh(g, ink({ mode: 6, c: C(TINT.ground), id: 0.3, lo: 0.5, ink: 0.16 }));
  }
  /* ---------- rocks: cover that nothing breaks ---------- */
  {
    const g = new T.IcosahedronGeometry(1, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k = 1 + 0.2 * Math.sin(x * 4 + y * 5) * Math.cos(z * 4 - y * 2);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    const list = [];
    for (let i = 0; i < 6000 && list.length < MAP.rocks; i++) {
      const a = rnd() * 6.283,
        r = Math.sqrt(rnd()) * MAP.edge,
        x = -50 + Math.cos(a) * r,
        z = 100 + Math.sin(a) * r,
        s = 4 + Math.pow(rnd(), 2) * 11;
      if (
        sd(x, z) < 12 ||
        inBed(x, z) ||
        byBridge(x, z, s) ||
        paved(x, z, s * 1.6) ||
        Math.hypot(x - MAP.start[0], z - MAP.start[1]) < 50 ||
        Math.hypot(x - MAP.fort[0], z - MAP.fort[1]) < 150 ||
        Math.hypot(x - MAP.huts[0], z - MAP.huts[1]) < 130
      )
        continue;
      const y = H(x, z),
        w = s * (0.8 + rnd() * 0.5),
        h = s * (0.8 + rnd() * 0.7),
        d = s * (0.8 + rnd() * 0.5),
        ry = rnd() * 3;
      list.push([x, y + h * 0.35, z, w, h, d, ry]);
      solid(x, z, w * 1.6, d * 1.6, ry, y - 3, y + h * 1.15);
    }
    const I = new T.InstancedMesh(
        g,
        ink({ c: C('#ffffff'), id: 0.75, lo: 0.3, hi: 0.8, ink: 0.35, flat: 1 }),
        list.length,
      ),
      o = new T.Object3D();
    list.forEach((e, i) => {
      o.position.set(e[0], e[1], e[2]);
      o.rotation.set(0, e[6], 0);
      o.scale.set(e[3], e[4], e[5]);
      o.updateMatrix();
      I.setMatrixAt(i, o.matrix);
      I.setColorAt(i, ROCK[i % ROCK.length]);
    });
    I.frustumCulled = false;
    scene.add(I);
  }
  /* ---------- one thing to steer by ---------- */
  const [hx, hz] = MAP.huts,
    y = H(hx, hz);
  if (dry) {
    // a bore: windmill and water tank
    const P = (x, h, z) => V(hx + x, y + h, hz + z),
      legs = [];
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      legs.push([P(a * 4, 0, b * 4), P(a * 0.7, 26, b * 0.7), 0.4]);
      for (const h of [7, 14, 20]) {
        const q = 4 - (3.3 * h) / 26;
        legs.push([P(a * q, h, b * q), P(-b * q, h, a * q), 0.25]);
      }
    }
    beams(mInk, legs);
    solid(hx, hz, 7, 7, 0, y - 2, y + 24);
    sails = new T.Group();
    sails.position.set(hx, y + 27, hz - 1.4);
    scene.add(sails);
    for (let i = 0; i < 16; i++) {
      const b = mesh(boxG, i % 2 ? mWhite : mStone, [0, 0, 0], 0, [1.5, 3.6, 0.15], sails);
      b.rotation.z = (i / 16) * 6.283;
      b.position.set(-Math.sin(b.rotation.z) * 4, Math.cos(b.rotation.z) * 4, 0);
    }
    mesh(boxG, mDark, [hx, y + 27, hz + 4.5], 0, [0.3, 3.4, 4.5]);
    mesh(new T.CylinderGeometry(7, 7, 8, 18), mStone, [hx + 20, y + 4, hz + 6]);
    solid(hx + 20, hz + 6, 12, 12, 0, y - 2, y + 8);
  } else if (MAP.id === 'forest') {
    // a fire lookout
    const P = (x, h, z) => V(hx + x, y + h, hz + z),
      l = [];
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      l.push([P(a * 6, 0, b * 6), P(a * 4, 34, b * 4), 0.9]);
      for (const h of [8, 17, 26]) {
        const q = 6 - (2 * h) / 34;
        l.push([P(a * q, h, b * q), P(-b * q, h + 8, a * q), 0.4]);
      }
    }
    beams(mInk, l);
    block(mSand, hx, y + 34, hz, 13, 1, 13, 0, false);
    block(mWhite, hx, y + 35, hz, 9, 5, 9, 0, false);
    mesh(new T.ConeGeometry(9, 4, 4).rotateY(Math.PI / 4), mDark, [hx, y + 42, hz]);
    solid(hx, hz, 12, 12, 0, y - 2, y + 40);
    buildHall();
  } else if (MAP.id === 'front') digIn();
  else if (MAP.id === 'yards') buildYards();
  else if (MAP.id === 'plain') buildPlain();
  else if (MAP.id === 'pit') buildPit();
  else if (MAP.id === 'opal') buildOpal();
  else if (MAP.id === 'jungle') buildJungle();
  else if (MAP.id === 'gondwana') buildGrove();
  else if (MAP.id === 'menindee') buildWeir();
  else if (MAP.id === 'tasman') buildTasman();
  else if (MAP.id === 'range') buildRange();
  else if (MAP.light) {
    // a lighthouse on the cape, and a jetty out over the lagoon
    const [lx, lz] = MAP.light,
      g = H(lx, lz);
    mesh(new T.CylinderGeometry(9, 10, 3, 20), mStone, [lx, g + 0.8, lz]);
    for (let i = 0; i < 4; i++)
      mesh(new T.CylinderGeometry(4.6 - i * 0.5, 5.1 - i * 0.5, 9, 18), i % 2 ? mBand : mWhite, [
        lx,
        g + 6.8 + i * 9,
        lz,
      ]);
    mesh(new T.CylinderGeometry(4.6, 4.2, 1, 18), mDark, [lx, g + 38.8, lz]);
    mesh(new T.CylinderGeometry(2.3, 2.3, 4.4, 12), mLight, [lx, g + 41.4, lz]);
    mesh(new T.ConeGeometry(3.4, 3, 12), mDark, [lx, g + 45, lz]);
    solid(lx, lz, 10, 10, 0, g - 3, g + 46);
    let z = hz;
    while (sd(hx, z) > 4 && z > hz - 400) z -= 3;
    const l = [];
    for (let i = 0; i < 12; i++) {
      block(mSand, hx, 2.6, z - i * 6, 5, 0.6, 5.8, 0, false);
      for (const s of [-2, 2]) l.push([V(hx + s, -9, z - i * 6), V(hx + s, 3.8, z - i * 6), 0.5]);
    }
    beams(mInk, l);
  } else {
    // a chairlift climbing out of the village
    const l = [],
      top = [];
    for (let i = 0; i < 9; i++) {
      const x = hx + 40 + i * 46,
        z = hz - 40 - i * 62,
        g = H(x, z);
      l.push([V(x, g - 1, z), V(x, g + 15, z), 1.1], [V(x - 4, g + 15, z - 3), V(x + 4, g + 15, z + 3), 0.8]);
      top.push([x, g + 15, z]);
      solid(x, z, 2, 2, 0, g - 2, g + 15);
    }
    for (let i = 1; i < top.length; i++)
      for (const s of [-1, 1])
        l.push([
          V(top[i - 1][0] + s * 4, top[i - 1][1], top[i - 1][2] + s * 3),
          V(top[i][0] + s * 4, top[i][1], top[i][2] + s * 3),
          0.25,
        ]);
    beams(mInk, l);
  }
}
stockFuel();
const wildStep = t => {
  if (sails) sails.rotation.z = t * 0.7;
};

export { wildStep };
