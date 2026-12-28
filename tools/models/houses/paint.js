// Colour helper for the Australian homes set (three.js).
//
//   import { paint, randomPalette, bake } from './paint.js';
//   const home = (await new GLTFLoader().loadAsync('cottage/cottage_03.glb')).scene;
//   paint(home, { walls: '#dcd3bd', roof: '#7a3b2e', door: '#2f5142' });   // choose your own
//   paint(home, randomPalette('cottage'));                                 // or a random set
//   bake(home);                                                            // optional: far fewer draw calls
//
// Slots: walls, walls_2, roof, roof_2, trim, door, windows, wood, metal, paving, pool, leaves, hay
// (homes.json lists the slots each file uses). Slots you leave out keep their colour.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PALETTES = {
  harbour: [
    { walls: '#ece9e1', walls_2: '#cbab78', roof: '#e2dfd7', trim: '#2b2e31', door: '#8a5a38' },
    { walls: '#3b3f42', walls_2: '#a3683f', roof: '#2a2d2f', trim: '#17191a', door: '#a3683f' },
    { walls: '#d8cbb4', walls_2: '#8d7f6c', roof: '#5f6264', trim: '#f2efe7', door: '#37474c' },
    { walls: '#f4f2ec', walls_2: '#8fa2a8', roof: '#8d9496', trim: '#3a4a52', door: '#1f5a70' },
    { walls: '#b7aa9a', walls_2: '#6d4a38', roof: '#42413e', trim: '#ddd6c9', door: '#c0843f' },
    { walls: '#e6d3bd', walls_2: '#b4704b', roof: '#a44f38', trim: '#f6f1e6', door: '#2d4a44' },
  ],
  cottage: [
    {
      walls: '#cdc6b4',
      walls_2: '#8f4a38',
      roof: '#b3a698',
      roof_2: '#98694c',
      trim: '#a69c88',
      door: '#7d3029',
    },
    {
      walls: '#9fae9f',
      walls_2: '#7d5a48',
      roof: '#8a5240',
      roof_2: '#6d4636',
      trim: '#c9c2ae',
      door: '#4b5b4d',
    },
    {
      walls: '#a48e74',
      walls_2: '#8a8378',
      roof: '#9a9c98',
      roof_2: '#8f5f43',
      trim: '#75644f',
      door: '#5b4a3a',
    },
    {
      walls: '#c9b27e',
      walls_2: '#9a5641',
      roof: '#7f8784',
      roof_2: '#a06a48',
      trim: '#e0d8c4',
      door: '#35505c',
    },
    {
      walls: '#93a4ac',
      walls_2: '#84473a',
      roof: '#a99b8c',
      roof_2: '#7c4a34',
      trim: '#d5cfbf',
      door: '#8a4a2c',
    },
    {
      walls: '#b79a90',
      walls_2: '#6f625a',
      roof: '#77453a',
      roof_2: '#9c7a60',
      trim: '#cfc5b4',
      door: '#3e4a3a',
    },
  ],
  station: [
    { walls: '#a97a58', walls_2: '#a79c90', roof: '#c3c9cb', trim: '#efece4', door: '#2f5142' },
    { walls: '#e6dcc4', walls_2: '#96604a', roof: '#8d3f30', trim: '#4d6353', door: '#8d3f30' },
    { walls: '#c9a26c', walls_2: '#8a9294', roof: '#6f7d74', trim: '#f0e9d8', door: '#3d5a68' },
    { walls: '#d3cfc4', walls_2: '#b26a45', roof: '#a9b0b1', trim: '#7c3a2c', door: '#7c3a2c' },
    { walls: '#8f5a43', walls_2: '#b9b2a5', roof: '#d6d3c8', trim: '#e4d9c2', door: '#4d6353' },
  ],
  queenslander: [
    { walls: '#a9c6b8', walls_2: '#e2d3b0', roof: '#9a4234', trim: '#f2efe6', door: '#7d3029' },
    { walls: '#f0ede4', walls_2: '#8fb0bd', roof: '#a9b1b3', trim: '#ffffff', door: '#2f5a70' },
    { walls: '#e8cf94', walls_2: '#c98a5a', roof: '#5f7466', trim: '#f7f1e2', door: '#3e6b4f' },
    { walls: '#9db7c9', walls_2: '#dfe6e6', roof: '#6b7278', trim: '#f4f4ef', door: '#c07a3a' },
    { walls: '#d9a79a', walls_2: '#f0dccb', roof: '#8c4a40', trim: '#fbf4ea', door: '#476a6a' },
    { walls: '#b9c48e', walls_2: '#eee3bf', roof: '#7f3a30', trim: '#f5f0e0', door: '#30483a' },
  ],
};

/** A ready-made palette with a small random shift, so neighbours never match exactly. */
export function randomPalette(type, random = Math.random) {
  const list = PALETTES[type],
    out = {},
    c = new THREE.Color();
  for (const [slot, hex] of Object.entries(list[Math.floor(random() * list.length)]))
    out[slot] =
      '#' +
      c
        .set(hex)
        .offsetHSL((random() - 0.5) * 0.03, (random() - 0.5) * 0.08, (random() - 0.5) * 0.06)
        .getHexString();
  return out;
}

/** Set colours by slot name. Each home gets its own materials, so clones can differ. Call before bake(). */
export function paint(home, colors) {
  const own = new Map();
  home.traverse(o => {
    if (!o.isMesh) return;
    if (!o.userData.ownMaterial) {
      if (!own.has(o.material)) own.set(o.material, o.material.clone());
      o.material = own.get(o.material);
      o.userData.ownMaterial = true;
    }
    if (colors[o.material.name] !== undefined) o.material.color.set(colors[o.material.name]);
  });
  return home;
}

/** Merge a painted home into one mesh per moving part (one draw call each, plus ink lines). */
export function bake(home) {
  const groups = [];
  home.traverse(o => {
    if (o.isGroup && o.children.length && o.children.every(c => c.isMesh)) groups.push(o);
  });
  for (const g of groups) {
    const parts = g.children.map(m => {
      const geo = m.geometry.clone(),
        n = geo.attributes.position.count,
        a = new Float32Array(n * 3),
        { r, g: gr, b } = m.material.color;
      for (let i = 0; i < n; i++) a.set([r, gr, b], i * 3);
      return geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    });
    const { castShadow, receiveShadow } = g.children[0];
    const mesh = new THREE.Mesh(
      mergeGeometries(parts),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }),
    );
    Object.assign(mesh, { castShadow, receiveShadow });
    g.clear();
    g.add(mesh);
  }
  return home;
}
