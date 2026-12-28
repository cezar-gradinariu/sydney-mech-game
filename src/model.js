// Mechs that come as 3D models: their parts, as shapes to build them from. tools/model.mjs makes the data.
import * as T from 'three';
import cassowary from './models/mechs/cassowary.js';
import cockatoo from './models/mechs/cockatoo.js';
import cockatosaurus from './models/mechs/cockatosaurus.js';
import dingo from './models/mechs/dingo.js';
import greatwhite from './models/mechs/greatwhite.js';
import kangaroo from './models/mechs/kangaroo.js';
import lorikeet from './models/mechs/lorikeet.js';
import stingray from './models/mechs/stingray.js';
import thylacine from './models/mechs/thylacine.js';
import wallaby from './models/mechs/wallaby.js';
import wombat from './models/mechs/wombat.js';

const DATA = {
  cassowary,
  cockatoo,
  cockatosaurus,
  dingo,
  greatwhite,
  kangaroo,
  lorikeet,
  stingray,
  thylacine,
  wallaby,
  wombat,
};
const model = kind => {
  const D = DATA[kind],
    { joints, box, far, parts } = D,
    made = {};
  let spots, tris;
  // one part, moved so that `o` is its middle, and in a mirror if asked. Every mech shares the same few shapes
  const part = (name, o = [0, 0, 0], flip = false) => {
    const key = [name, o, flip].join();
    if (made[key]) return made[key];
    // unpacked when somebody first needs it, because no fight has them all
    if (!spots) {
      const bytes = Uint8Array.from(atob(D.data), c => c.charCodeAt(0));
      spots = new Int16Array(bytes.buffer, 0, D.spots);
      tris = new Uint16Array(bytes.buffer, D.spots * 2);
    }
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
  // every paint of one part, each a mesh
  const all = (put, name, to, at, paints, flip) =>
    has(name).flatMap(k =>
      paints[k] ? [put(part(`${name}.${k}`, [0, 0, 0], flip), paints[k], at, to)] : [],
    );
  return { all, box, has, joints, part };
};

export { model };
