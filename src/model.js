// Mechs that come as 3D models: their parts, as shapes to build them from. tools/model.mjs makes the data.
import * as T from 'three';
import { V, clamp } from './core.js';
import { KIND } from './balance.js';
import burst from './models/guns/burst.js';
import burstBay from './models/guns/burst-bay.js';
import cannon from './models/guns/cannon.js';
import cannonBay from './models/guns/cannon-bay.js';
import flak from './models/guns/flak.js';
import flakBay from './models/guns/flak-bay.js';
import mg from './models/guns/mg.js';
import mgBay from './models/guns/mg-bay.js';
import missile from './models/guns/missile.js';
import missileBay from './models/guns/missile-bay.js';
import swarm from './models/guns/swarm.js';
import swarmBay from './models/guns/swarm-bay.js';
import dual from './models/guns/dual.js';
import dualBay from './models/guns/dual-bay.js';
import hornet from './models/guns/hornet.js';
import hornetBay from './models/guns/hornet-bay.js';
import litho from './models/guns/litho.js';
import lithoBay from './models/guns/litho-bay.js';
import mender from './models/guns/mender.js';
import micron from './models/guns/micron.js';
import micronBay from './models/guns/micron-bay.js';
import rail from './models/guns/rail.js';
import railBay from './models/guns/rail-bay.js';
import rotary from './models/guns/rotary.js';
import rotaryBay from './models/guns/rotary-bay.js';
import laser from './models/guns/laser.js';
import laserBay from './models/guns/laser-bay.js';
import llaser from './models/guns/llaser.js';
import llaserBay from './models/guns/llaser-bay.js';
import furnace from './models/guns/furnace.js';
import furnaceBay from './models/guns/furnace-bay.js';
import typhoon from './models/guns/typhoon.js';
import typhoonBay from './models/guns/typhoon-bay.js';
import bilby from './models/mechs/bilby.js';
import brolga from './models/mechs/brolga.js';
import cassowary from './models/mechs/cassowary.js';
import cockatoo from './models/mechs/cockatoo.js';
import cockatosaurus from './models/mechs/cockatosaurus.js';
import crab from './models/mechs/crab.js';
import blackrock from './models/mechs/blackrock.js';
import blindmole from './models/mechs/blindmole.js';
import croc from './models/mechs/croc.js';
import dingo from './models/mechs/dingo.js';
import diprotodon from './models/mechs/diprotodon.js';
import echidna2 from './models/mechs/echidna2.js';
import frilled from './models/mechs/frilled.js';
import funnelweb from './models/mechs/funnelweb.js';
import gecko from './models/mechs/gecko.js';
import goanna from './models/mechs/goanna.js';
import greatwhite from './models/mechs/greatwhite.js';
import kangaroo from './models/mechs/kangaroo.js';
import koala from './models/mechs/koala.js';
import kookaburra from './models/mechs/kookaburra.js';
import lorikeet from './models/mechs/lorikeet.js';
import magpie from './models/mechs/magpie.js';
import pelican from './models/mechs/pelican.js';
import possum from './models/mechs/possum.js';
import python from './models/mechs/python.js';
import quoll from './models/mechs/quoll.js';
import redback from './models/mechs/redback.js';
import redbelly from './models/mechs/redbelly.js';
import saltie from './models/mechs/saltie.js';
import stingray from './models/mechs/stingray.js';
import tassie from './models/mechs/tassie.js';
import thylacine from './models/mechs/thylacine.js';
import wallaby from './models/mechs/wallaby.js';
import wolfspider from './models/mechs/wolfspider.js';
import wombat from './models/mechs/wombat.js';
import wren from './models/mechs/wren.js';

const DATA = {
  bilby,
  blackrock,
  blindmole,
  brolga,
  cassowary,
  cockatoo,
  cockatosaurus,
  crab,
  croc,
  dingo,
  diprotodon,
  echidna2,
  frilled,
  funnelweb,
  gecko,
  goanna,
  greatwhite,
  kangaroo,
  koala,
  kookaburra,
  burst,
  'burst-bay': burstBay,
  cannon,
  'cannon-bay': cannonBay,
  flak,
  'flak-bay': flakBay,
  mg,
  'mg-bay': mgBay,
  missile,
  'missile-bay': missileBay,
  swarm,
  'swarm-bay': swarmBay,
  dual,
  'dual-bay': dualBay,
  hornet,
  'hornet-bay': hornetBay,
  litho,
  'litho-bay': lithoBay,
  laser,
  'laser-bay': laserBay,
  llaser,
  'llaser-bay': llaserBay,
  mender,
  micron,
  'micron-bay': micronBay,
  rail,
  'rail-bay': railBay,
  rotary,
  'rotary-bay': rotaryBay,
  furnace,
  'furnace-bay': furnaceBay,
  typhoon,
  'typhoon-bay': typhoonBay,
  lorikeet,
  magpie,
  pelican,
  possum,
  python,
  quoll,
  redback,
  redbelly,
  saltie,
  stingray,
  tassie,
  thylacine,
  wallaby,
  wolfspider,
  wombat,
  wren,
};
const model = kind => {
  // a stolen or a captured one looks like the mech it was
  const D = DATA[kind] ?? DATA[KIND[kind].as],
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
  // which paints a part comes in: plate, drum, dark and lens, or those of a model that came painted
  const has = name => (D.paints ?? ['plate', 'drum', 'dark', 'lens']).filter(q => parts[`${name}.${q}`]);
  // every paint of one part, each a mesh
  const all = (put, name, to, at, paints, flip) =>
    has(name).flatMap(k =>
      paints[k] ? [put(part(`${name}.${k}`, [0, 0, 0], flip), paints[k], at, to)] : [],
    );
  return { all, box, has, joints, part };
};

const at = V(0, 0, 0);
// one of the moves that came with the model, at `u` of the way through it. soft: how much of the way it goes at once.
// On a left arm everything is the other way round
const play = (G, move, u, soft = 1) => {
  for (const part in move) {
    const o = G.by[part],
      { at: l, turn, seen } = move[part];
    // some parts stand still through a whole move
    if (!o || !(l ?? turn ?? seen)) continue;
    const n = (l ?? turn ?? seen).length - 1,
      i = clamp(u, 0, 1) * n,
      a = Math.min(n - 1, i | 0),
      k = i - a;
    if (seen) o.visible = !!seen[Math.round(i)];
    if (l) {
      o.position.fromArray(l[a]).lerp(at.fromArray(l[a + 1]), k);
      if (G.left) o.position.x *= -1;
      o.position.add(o.userData.home);
    }
    if (turn) {
      const { to, by } = o.userData;
      to.fromArray(turn[a]).slerp(by.fromArray(turn[a + 1]), k);
      if (G.left) to.set(to.x, -to.y, -to.z, to.w);
      o.quaternion.slerp(to, soft);
    }
  }
};

export { model, play };
