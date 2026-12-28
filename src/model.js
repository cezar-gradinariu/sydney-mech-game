// A mech that comes as a 3D model: its parts, as shapes to build it from. tools/model.mjs makes the data.
import * as T from 'three';
import DATA from './palm-cockatoo.js';

const { joints, far, parts } = DATA;
const bytes = Uint8Array.from(atob(DATA.data), c => c.charCodeAt(0)),
  spots = new Int16Array(bytes.buffer, 0, DATA.spots),
  tris = new Uint16Array(bytes.buffer, DATA.spots * 2);
const made = {};
// one part, moved so that `o` is its middle, and in a mirror if asked. Every mech shares the same few shapes
const part = (name, o = [0, 0, 0], flip = false) => {
  const key = [name, o, flip].join();
  if (made[key]) return made[key];
  const [spot, first, n] = parts[name],
    p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // a mirror turns every triangle inside out, so its corners go the other way round
    const at = (spot + tris[first + (flip ? i - (i % 3) + 2 - (i % 3) : i)]) * 3;
    for (let a = 0; a < 3; a++) p[i * 3 + a] = (spots[at + a] / 32767) * far * (flip && !a ? -1 : 1) - o[a];
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
  g.computeVertexNormals();
  return (made[key] = g);
};
// which of the three paints a part comes in: plate, drum and dark
const has = name => ['plate', 'drum', 'dark'].filter(q => parts[`${name}.${q}`]);

export { has, joints, part };
