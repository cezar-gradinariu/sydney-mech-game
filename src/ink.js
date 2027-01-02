// The brush-and-paper look: palette, wash shader, sea, sky and the final outline pass.
import * as T from 'three';
import { $, V, clamp, lerp, sm } from './core.js';
import { G, sd, stony } from './geography.js';
import { MAP } from './maps.js';
import { BLIND, OPAL, PUDDLE, ROAD, SHADOW, SILT, STREET } from './balance.js';
import { siltT } from './silt.js';

/* ---------- ink renderer ---------- */
const R = new T.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
const lin = T.LinearSRGBColorSpace;
R.outputColorSpace = lin;
T.ColorManagement.enabled = false;
const C = h => new T.Color(h),
  PAPER = C('#f5f5f4'),
  INK = C('#161616'),
  GREY = C('#8a8a8a'),
  PINK = C('#e06a90'),
  GRN = C('#4c7a58'),
  BLUE = C('#5f86a8'),
  OCHRE = C('#b98d55'),
  FLAME = C('#e2932f'),
  // the sun and its light, and desert sand
  SUN = C('#e6b440'),
  SAND = C('#d9ac58'),
  VIOLET = C('#8f7cb8'),
  // the workshop: rust, warning red and a welder's arc
  RUST = C('#a4532b'),
  SIGNAL = C('#c2392b'),
  ARC = C('#a9d6ff'),
  WHITE = C('#fdfdfd');
// what each place is made of. zenith and horizon are the sky, and the horizon is also the haze things fade into.
// ground is bare, grass grows on it, rock shows on the slopes, dirt is what explosions throw up
const TINTS = {
  sydney: {
    zenith: '#4f8fc6',
    horizon: '#f0dcc0',
    ground: '#a39a8c',
    grass: '#5f9444',
    rock: '#b08a5c',
    mud: '#7d6443',
    sand: '#e6cf9c',
    dirt: '#7a5c3e',
    road: '#686c74',
    deep: '#1f6186',
    shallow: '#4fb0a8',
    leaves: ['#4f8442', '#6b9a4a', '#3a6b42'],
  },
  forest: {
    zenith: '#5b9bc4',
    horizon: '#e6e6c8',
    ground: '#8a7650',
    grass: '#6f8a4c',
    rock: '#857c6c',
    mud: '#6b4f33',
    sand: '#c4ab78',
    dirt: '#5f432b',
    road: '#a07c50',
    deep: '#3c5a48',
    shallow: '#7f8f58',
    leaves: ['#4f7a3c', '#7a9348', '#3b6440'],
  },
  outback: {
    zenith: '#3f86c8',
    horizon: '#f6cf9e',
    ground: '#cf7440',
    grass: '#a8a250',
    rock: '#a8482a',
    mud: '#8c4f30',
    sand: '#e2a868',
    dirt: '#a84e28',
    road: '#b25a30',
    deep: '#4a7a74',
    shallow: '#a89a68',
    leaves: ['#7f9a5c', '#94a266', '#64824e'],
  },
  mountains: {
    zenith: '#3b7fc4',
    horizon: '#dbe8ee',
    ground: '#8f8a72',
    grass: '#6f9a4a',
    rock: '#7d7f86',
    mud: '#6a5844',
    sand: '#b8ae98',
    dirt: '#5c4a3a',
    road: '#a59c8a',
    deep: '#1f6f86',
    shallow: '#5fc0b4',
    leaves: ['#3f7048', '#5c8a4c', '#2f5a44'],
  },
  front: {
    zenith: '#6f8ea6',
    horizon: '#ecc794',
    ground: '#8d7454',
    grass: '#8a8c50',
    rock: '#83796c',
    mud: '#5f4a35',
    sand: '#bfa67c',
    dirt: '#5a4330',
    road: '#6e553b',
    deep: '#4a5c50',
    shallow: '#8a8a62',
    leaves: ['#8a6f45', '#6f6a44', '#9a7b4c'],
  },
  reef: {
    zenith: '#3a90cc',
    horizon: '#f4e4cc',
    ground: '#9c8a5c',
    grass: '#5a9a48',
    rock: '#7d7a72',
    mud: '#6e5a40',
    sand: '#f0dfb8',
    dirt: '#8a5a38',
    road: '#c9b080',
    deep: '#176a94',
    shallow: '#5fd0c0',
    leaves: ['#4a8f3e', '#6ea648', '#2f7a4c'],
  },
  yards: {
    zenith: '#6a93ad',
    horizon: '#ecd0a6',
    ground: '#93806c',
    grass: '#97914f',
    rock: '#7c5a46',
    mud: '#4d4138',
    sand: '#b9946a',
    dirt: '#5e4434',
    road: '#75706a',
    deep: '#3a5a55',
    shallow: '#86885e',
    leaves: ['#7d8248', '#94884a', '#5f7046'],
  },
  menindee: {
    zenith: '#4a90cc',
    horizon: '#f2dcb8',
    ground: '#c2925e',
    grass: '#a0a05c',
    rock: '#a07450',
    mud: '#a88a66',
    sand: '#dcc090',
    dirt: '#8f6442',
    road: '#b98e64',
    deep: '#6c6c48',
    shallow: '#aca874',
    leaves: ['#7f9468', '#9aa67c', '#627c56'],
  },
  plain: {
    zenith: '#3b8ad0',
    horizon: '#f3dfc0',
    ground: '#c98d5e',
    grass: '#97a17c',
    rock: '#d8b98c',
    mud: '#e0c793',
    sand: '#e4c79a',
    dirt: '#a8663e',
    road: '#6f6e70',
    deep: '#12507f',
    shallow: '#38a3b8',
    leaves: ['#8b9c80', '#a3ab86', '#74886f'],
  },
  pit: {
    zenith: '#2f7fc8',
    horizon: '#f2c9a2',
    ground: '#b5532f',
    grass: '#b0ab5e',
    rock: '#a23f28',
    mud: '#6b2f2a',
    sand: '#dba476',
    dirt: '#8e3a24',
    road: '#c4764c',
    deep: '#1f6a68',
    shallow: '#4fa596',
    leaves: ['#8fa07a', '#a9b08a', '#6f8a64'],
  },
  jungle: {
    zenith: '#6c9fb4',
    horizon: '#dfe6d2',
    ground: '#7f7a4c',
    grass: '#3f7a3a',
    rock: '#6a6f62',
    mud: '#4f5230',
    sand: '#b9a27a',
    dirt: '#6e4a30',
    road: '#a5764e',
    deep: '#5a4a32',
    shallow: '#a08a5c',
    leaves: ['#2f6e38', '#4c8a3c', '#235a3c'],
  },
  // red earth from old volcanoes, black water, and green light
  gondwana: {
    zenith: '#7fa8a4',
    horizon: '#d8e2c0',
    ground: '#6a5a3c',
    grass: '#4a7434',
    rock: '#5e6358',
    mud: '#3c4028',
    sand: '#8a7850',
    dirt: '#7c3e28',
    road: '#a4583a',
    deep: '#26382e',
    shallow: '#5e6e44',
    leaves: ['#1f5c3a', '#3a7a34', '#5f9438'],
  },
  // dolerite, button grass, black peat, and a sea from the south
  range: {
    zenith: '#4b90c8',
    horizon: '#f0e0c0',
    ground: '#a8895c',
    grass: '#7d9148',
    rock: '#a98a62',
    mud: '#6f5236',
    sand: '#d8bd88',
    dirt: '#84572f',
    road: '#b08f5e',
    deep: '#2f5f5c',
    shallow: '#7f9c74',
    leaves: ['#5b7c44', '#7c8c4c', '#456642'],
  },
  tasman: {
    zenith: '#5c93b8',
    horizon: '#ece2cc',
    ground: '#97905f',
    grass: '#74894a',
    rock: '#636b70',
    mud: '#3b352c',
    sand: '#d9d0b6',
    dirt: '#5f4c3a',
    road: '#9c9078',
    deep: '#1b4a60',
    shallow: '#5aa5a8',
    leaves: ['#4c6c48', '#6d8250', '#3a5a4a'],
  },
  // the glow has colours of its own: see opal() below
  opal: {
    zenith: '#4a96d8',
    horizon: '#3a4468',
    ground: '#c79a72',
    grass: '#a88a68',
    rock: '#b57e58',
    mud: '#7a5e4c',
    sand: '#e0c4a0',
    dirt: '#a87e5c',
    road: '#d8b890',
    deep: '#123a68',
    shallow: '#3f8fc0',
    leaves: ['#8fa07a', '#a9b08a', '#6f8a64'],
  },
};
const TINT = TINTS[MAP.id];
// the inks each place is printed in
const BLOCKS = {
  sydney: {
    // sky, from the horizon up: a wiped band of orange, straw, paper, pale blue, and dark at the very top
    glow: '#e8926a',
    low: '#f3c98f',
    pale: '#f2e2c0',
    mid: '#9dbdc4',
    top: '#1f4a78',
    cloud: '#fbf3de',
    sun: '#d8452f',
    // far ranges, the further and the nearer
    hills: '#8fa9ae',
    hill: '#5d8596',
    // water far off, in the middle and at your feet, the carved crests on it, foam, and the sun's path
    shoal: '#7fb0b4',
    deep: '#1f4f86',
    feet: '#163a6c',
    crest: '#a9cfcf',
    foam: '#f8f1df',
    path: '#e89a68',
    // what far things fade into
    haze: '#c6cfae',
  },
  forest: {
    glow: '#e9b27a',
    low: '#f0d9a4',
    pale: '#efe6c6',
    mid: '#a9c4ae',
    top: '#2f5f6a',
    cloud: '#f8f2de',
    sun: '#d8542f',
    hills: '#a3b8a4',
    hill: '#5f8474',
    shoal: '#8fa884',
    deep: '#46705c',
    feet: '#2b4a45',
    crest: '#b9cda6',
    foam: '#f4eeda',
    path: '#e2a868',
    haze: '#d5cfae',
  },
  outback: {
    glow: '#e2733c',
    low: '#f2b070',
    pale: '#f6dcae',
    mid: '#8fc0c4',
    top: '#1f5a8c',
    cloud: '#fbf0d8',
    sun: '#cf3a24',
    hills: '#c98a78',
    hill: '#8e4a48',
    shoal: '#9ab4a0',
    deep: '#3f7f7c',
    feet: '#275a60',
    crest: '#bcd6c0',
    foam: '#f8f0dc',
    path: '#ea8f4e',
    haze: '#e6b98a',
  },
  mountains: {
    glow: '#efb8a0',
    low: '#f3dcc4',
    pale: '#eef0e6',
    mid: '#9fc6d8',
    top: '#1d4f86',
    cloud: '#fcfaf2',
    sun: '#d8503a',
    hills: '#a8bccc',
    hill: '#5a7a9c',
    shoal: '#84c0be',
    deep: '#23718a',
    feet: '#17486c',
    crest: '#b8dedb',
    foam: '#f8f8f0',
    path: '#eab088',
    haze: '#ccd6d6',
  },
  front: {
    glow: '#d9824a',
    low: '#e8b878',
    pale: '#eedcb4',
    mid: '#a8b4a8',
    top: '#47586a',
    cloud: '#f2ead4',
    sun: '#c9402c',
    hills: '#a69c8c',
    hill: '#6a6a68',
    shoal: '#a0a688',
    deep: '#566a5e',
    feet: '#36474a',
    crest: '#bcc4a4',
    foam: '#efe8d2',
    path: '#dc9058',
    haze: '#cdb890',
  },
  reef: {
    glow: '#f29a78',
    low: '#f8cf9c',
    pale: '#f8ecd0',
    mid: '#8fd0cc',
    top: '#15609a',
    cloud: '#fffaec',
    sun: '#e04e34',
    hills: '#8cc0bc',
    hill: '#3f8c8c',
    shoal: '#84d8c8',
    deep: '#1f86a8',
    feet: '#125a8a',
    crest: '#bdeee0',
    foam: '#fffaea',
    path: '#f4a878',
    haze: '#e2dcc0',
  },
  yards: {
    glow: '#d88450',
    low: '#ecbc84',
    pale: '#eedcb8',
    mid: '#9cb0ac',
    top: '#3a5468',
    cloud: '#f2e8d2',
    sun: '#cc4228',
    hills: '#a8988c',
    hill: '#6c6264',
    shoal: '#98a48c',
    deep: '#48685f',
    feet: '#2c4446',
    crest: '#b4c0a4',
    foam: '#ece4cc',
    path: '#d88c54',
    haze: '#d0b48c',
  },
  menindee: {
    glow: '#e8905c',
    low: '#f4c890',
    pale: '#f4e4c2',
    mid: '#96c2cc',
    top: '#2460a0',
    cloud: '#fcf4e0',
    sun: '#d8462c',
    hills: '#bca890',
    hill: '#8c7c6c',
    // the brown of a river with a lot of country in it
    shoal: '#b8b280',
    deep: '#7c7c52',
    feet: '#4e5236',
    crest: '#dac8a0',
    foam: '#f6ecd4',
    path: '#ec9c64',
    haze: '#e2c8a0',
  },
  plain: {
    glow: '#eea070',
    low: '#f6d4a0',
    pale: '#f6ead0',
    mid: '#8cc4d8',
    top: '#1a5a9c',
    cloud: '#fdf6e4',
    sun: '#dc4c30',
    hills: '#b8b4a4',
    hill: '#8c8c88',
    shoal: '#74c0c8',
    deep: '#1a5f94',
    feet: '#123f70',
    crest: '#aedce0',
    foam: '#fcf6e6',
    path: '#f0a470',
    haze: '#e6cda6',
  },
  pit: {
    glow: '#e4683c',
    low: '#f4b482',
    pale: '#f6dcba',
    mid: '#88bcd0',
    top: '#1b5796',
    cloud: '#fbf0dc',
    sun: '#cc3822',
    hills: '#c48c80',
    hill: '#8a4848',
    shoal: '#88b8a8',
    deep: '#28746e',
    feet: '#184c50',
    crest: '#aed8c8',
    foam: '#f6eedc',
    path: '#ec8a54',
    haze: '#e4b494',
  },
  jungle: {
    glow: '#dcae84',
    low: '#e6d8b0',
    pale: '#e8ead2',
    mid: '#a0c0b4',
    top: '#356474',
    cloud: '#f2f2e2',
    sun: '#d05a38',
    hills: '#8cac98',
    hill: '#4c7868',
    shoal: '#a89668',
    deep: '#6e5a3a',
    feet: '#4a3e2c',
    crest: '#c8b888',
    foam: '#eee6cc',
    path: '#d89a60',
    haze: '#c0ceb4',
  },
  gondwana: {
    glow: '#e2c080',
    low: '#e4e2b0',
    pale: '#dfe8cc',
    mid: '#9cc0a8',
    top: '#3a6c62',
    cloud: '#eef2dc',
    sun: '#cc5a34',
    hills: '#7ea488',
    hill: '#3c6a54',
    shoal: '#6c7c50',
    deep: '#2c4438',
    feet: '#1c2e28',
    crest: '#9cb088',
    foam: '#dce2c4',
    path: '#c89a58',
    haze: '#a8c0a0',
  },
  // below ground: the sky is only what the holes in the roof show
  range: {
    glow: '#e69a66',
    low: '#f4cc92',
    pale: '#f2e6c6',
    mid: '#9cc8cc',
    top: '#25588a',
    cloud: '#fbf6e8',
    sun: '#d84a34',
    hills: '#9ab4b4',
    hill: '#587c84',
    shoal: '#90b8a4',
    deep: '#2f6a6c',
    feet: '#1e4a58',
    crest: '#bcd8c6',
    foam: '#f5f2e4',
    path: '#e6a478',
    haze: '#ccd0bc',
  },
  tasman: {
    glow: '#dc9470',
    low: '#ecc898',
    pale: '#eee6d0',
    mid: '#9ab8c0',
    top: '#234c70',
    cloud: '#f6f2e6',
    sun: '#cc4430',
    hills: '#94a6a8',
    hill: '#5a7078',
    shoal: '#88b0b0',
    deep: '#1d4c64',
    feet: '#143648',
    crest: '#b4ccca',
    foam: '#f2f2ea',
    path: '#dc9c78',
    haze: '#c0c8c4',
  },
  opal: {
    glow: '#5a5a86',
    low: '#8c86a0',
    pale: '#d8d4d4',
    mid: '#78b0d8',
    top: '#245c9c',
    cloud: '#f6f2e8',
    sun: '#e8b45c',
    hills: '#5c6490',
    hill: '#3a4270',
    shoal: '#5ca0c8',
    deep: '#1c4c80',
    feet: '#122e5a',
    crest: '#a8d8e8',
    foam: '#f0f4f4',
    path: '#e8b878',
    haze: '#4a5074',
  },
}[MAP.id];
// the same at sunset: the sky from the horizon up, the ranges, and the haze. What clouds and water are printed in follows
// from these. No pink in any of them. There is none for the caves, which have no sunset
const DUSKS = {
  sydney: {
    glow: '#f0803c',
    low: '#f29a52',
    pale: '#e8a07a',
    mid: '#8a6088',
    top: '#2b2350',
    hills: '#6c4c74',
    hill: '#432b50',
    haze: '#b8786a',
  },
  forest: {
    glow: '#e8924a',
    low: '#eeb066',
    pale: '#e6b48a',
    mid: '#86788c',
    top: '#26304c',
    hills: '#6a6478',
    hill: '#38384e',
    haze: '#b09078',
  },
  outback: {
    glow: '#f0702c',
    low: '#f58c40',
    pale: '#eea070',
    mid: '#94607c',
    top: '#2e1f4a',
    hills: '#84485a',
    hill: '#4c2540',
    haze: '#c4704e',
  },
  mountains: {
    glow: '#f09a66',
    low: '#f4b888',
    pale: '#eac4a4',
    mid: '#8c84ae',
    top: '#222c5c',
    hills: '#6e6c94',
    hill: '#3a3c66',
    haze: '#ae98a0',
  },
  front: {
    glow: '#dc6c30',
    low: '#e08c48',
    pale: '#d8a070',
    mid: '#7c6674',
    top: '#2a2638',
    hills: '#6a5560',
    hill: '#3c3040',
    haze: '#a8755a',
  },
  reef: {
    glow: '#f88a4a',
    low: '#fbac62',
    pale: '#f4bc8c',
    mid: '#9474a0',
    top: '#24285e',
    hills: '#6a5a8c',
    hill: '#393868',
    haze: '#c89484',
  },
  yards: {
    glow: '#d8662c',
    low: '#e08a44',
    pale: '#daa070',
    mid: '#806872',
    top: '#2c263a',
    hills: '#6c5058',
    hill: '#3e2e3c',
    haze: '#a87258',
  },
  menindee: {
    glow: '#f0843c',
    low: '#f6a454',
    pale: '#ecb482',
    mid: '#8e6e90',
    top: '#29265a',
    hills: '#7a5a68',
    hill: '#48344c',
    haze: '#c08a68',
  },
  plain: {
    glow: '#f49050',
    low: '#f8b068',
    pale: '#f2c494',
    mid: '#907ca8',
    top: '#20265c',
    hills: '#7c6c84',
    hill: '#484260',
    haze: '#c49a80',
  },
  pit: {
    glow: '#ee6428',
    low: '#f48440',
    pale: '#ec9c70',
    mid: '#90607e',
    top: '#2a1e4c',
    hills: '#824656',
    hill: '#48243c',
    haze: '#c06c4c',
  },
  jungle: {
    glow: '#e09450',
    low: '#e8b070',
    pale: '#dcb890',
    mid: '#80808e',
    top: '#24344a',
    hills: '#5c6a74',
    hill: '#303e4a',
    haze: '#a49484',
  },
  range: {
    glow: '#ec8440',
    low: '#f0a258',
    pale: '#e6b482',
    mid: '#86708e',
    top: '#242858',
    hills: '#6e5c70',
    hill: '#3e3450',
    haze: '#b88e70',
  },
  tasman: {
    glow: '#e4843c',
    low: '#eaa258',
    pale: '#dcb288',
    mid: '#7c7a90',
    top: '#1e2648',
    hills: '#5c5c78',
    hill: '#30344e',
    haze: '#a48c80',
  },
  gondwana: {
    glow: '#dca050',
    low: '#e0bc74',
    pale: '#d0c094',
    mid: '#74868a',
    top: '#1f3440',
    hills: '#4c6468',
    hill: '#26383e',
    haze: '#90907c',
  },
};
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(62, 1, 0.6, 9000);
const lt = new Uint8Array(G.n * G.n * 4);
for (let i = 0; i < G.n * G.n; i++) {
  // the sea takes its colour from how far out it is, or how shallow
  const out = MAP.beach && G.sd[i] < 0 ? Math.max(G.sd[i], -4 - (-G.hi[i]) ** 1.9 * 3.4) : G.sd[i];
  lt[i * 4] = clamp((out / 400) * 255 + 127.5, 0, 255);
  lt[i * 4 + 1] = G.gr[i] * 255;
  // Sydney has no mud, so there it says where the lawns are
  lt[i * 4 + 2] = MAP.city
    ? stony(G.x0 + ((i % G.n) / (G.n - 1)) * G.w, G.z0 + (((i / G.n) | 0) / (G.n - 1)) * G.h)
      ? 0
      : 255
    : G.mud[i] * 255;
  lt[i * 4 + 3] = 255;
}
const landT = new T.DataTexture(lt, G.n, G.n);
landT.magFilter = landT.minFilter = T.LinearFilter;
landT.needsUpdate = true;
// how far the ground is from a road. Filled in by roads.js
const dots = matchMedia('(pointer:coarse)').matches ? ROAD.dots / 2 : ROAD.dots,
  roadT = new T.DataTexture(new Uint8Array(dots * dots).fill(255), dots, dots, T.RedFormat);
roadT.magFilter = roadT.minFilter = T.LinearFilter;
roadT.needsUpdate = true;
// which lamps of the streets are lit, a dot for each, and which buildings have power. Filled in by streets.js
const near = t => {
    t.magFilter = t.minFilter = T.NearestFilter;
    t.needsUpdate = true;
    return t;
  },
  LIT = MAP.city,
  [lw, lh] = LIT ? STREET.rows : [4, 4],
  pw = LIT ? STREET.dots : 1,
  lampT = near(new T.DataTexture(new Uint8Array(lw * lh * 4), lw, lh)),
  powerT = near(new T.DataTexture(new Uint8Array(pw * pw * 4), pw, pw));
const U = {
  uLampT: { value: lampT },
  uPower: { value: powerT },
  // 1 where there are streets with lamps
  uStreet: { value: 0 },
  // from the picture back to the world
  uBack: { value: new T.Matrix4() },
  uT: { value: 0 },
  // 1 is a woodblock print, 0 wash ink, which only the harbour still has. See look.js
  uWood: { value: 1 },
  uInks: { value: Object.values(BLOCKS).map(C) },
  uSun: { value: V(-0.83, 0.2, -0.5).normalize() },
  // how much of the low light of a sunset there is. The inks change with it: see sundown()
  uDusk: { value: 0 },
  // shadows: how strong, where they are drawn, towards the sun, and metres to a dot. See shadows.js
  uShade: { value: 0 },
  uShMap: { value: null },
  uShM: { value: [new T.Matrix4(), new T.Matrix4()] },
  uShD: { value: V(0, 1, 0) },
  uShR: { value: V(1, 1, 1) },
  // clouds in a clear sky: how much of each sort, where in the pattern this sky starts, how much land is in their shade,
  // and the rainbow. See weather.js
  uCloud: { value: V(0.8, 0, 0) },
  uDrift: { value: 0 },
  uCover: { value: 0 },
  uBow: { value: 0 },
  uLand: { value: landT },
  uG: { value: new T.Vector4(G.x0, G.z0, G.w, G.h) },
  uRoad: { value: roadT },
  // where its picture starts, how many metres it covers, and how wide a road is
  uRoadG: {
    value: new T.Vector4(
      -50 - MAP.edge * ROAD.span,
      100 - MAP.edge * ROAD.span,
      MAP.edge * ROAD.span * 2,
      ROAD.wide[MAP.id],
    ),
  },
  cRd: { value: C(TINT.road) },
  uGull: { value: V(0, 0, 0) },
  cP: { value: PAPER },
  // what hangs in the air when you can't see: fog, or dust
  cU: { value: MAP.dust ? C(TINT.horizon).lerp(C(TINT.ground), 0.45) : C('#dbdede') },
  cI: { value: INK },
  cK: { value: SUN },
  cG: { value: GRN },
  cB: { value: BLUE },
  cM: { value: C(TINT.mud) },
  cL: { value: C(TINT.ground) },
  cZ: { value: C(TINT.zenith) },
  cH: { value: C(TINT.horizon) },
  cV: { value: C(TINT.grass) },
  cQ: { value: C(TINT.rock) },
  cD: { value: C(TINT.sand) },
  cW: { value: C(TINT.deep) },
  cS: { value: C(TINT.shallow) },
  // how much of a thing's own colour is left where the light falls on it: 0 is bare paper
  uTone: { value: 0.62 },
  // the light of the latest explosion: where, and how bright
  uBlast: { value: new T.Vector4(0, -99, 0, 0) },
  cR: { value: RUST },
  // seeing: see weather.js. uView is 0 plain, 1 night vision, 2 thermal
  uNight: { value: 0 },
  // at night uSun is where the moon is. uMoon: how much light it gives, and its phase: 0 is new and 0.5 full
  uMoon: { value: new T.Vector2(0, 0.5) },
  uView: { value: 0 },
  uRain: { value: 0 },
  // how wet the ground and the mechs are, which lasts longer than the rain. See weather.js
  uWet: { value: 0 },
  // how high the noise of the ground must be for water to stand there, and the latest feet to land in it: where, when
  // and how wide. See underfoot.js
  uEdge: { value: PUDDLE.none },
  uStep: { value: Array.from({ length: PUDDLE.steps }, () => new T.Vector4(0, 0, -99, 1)) },
  // the mechs upside down, for puddles to show, how many dots wide and high the picture is, and 1 if there are any
  uPond: { value: null },
  uPondR: { value: V(1, 1, 0) },
  // how high the ranges stand on the horizon
  // how much sun falls through the holes in a roof
  uShaft: { value: 1 },
  uRange: { value: MAP.flat ? 0 : 1 },
  uMurk: { value: 0 },
  // what is stirred up in the water, and how many metres the picture of it covers
  uSilt: { value: siltT },
  uSiltW: { value: SILT.n * SILT.cell },
  uFar: { value: 2500 },
  uDark: { value: 230 },
  // shut down by heat: 1 is blind
  uBlind: { value: 0 },
  uSnow: { value: MAP.snow || 1e4 },
  // the mech bay: 1 while you're in it, and where a welder's arc is, and how bright
  uHold: { value: 0 },
  // its light: how far up it is, the colour of the lamps, and of the haze
  uDim: { value: 1 },
  uLamp: { value: C('#ffffff') },
  uHaze: { value: C('#5c6169') },
  uArc: { value: new T.Vector4(0, 5, 0, 0) },
  // lamps out in the field: where each is, and how far its light reaches. See lamps.js
  // the latest burst of the fireworks: where, how bright, and its colour. See fireworks.js
  uShow: { value: new T.Vector4(0, 200, 0, 0) },
  uShowC: { value: C('#ffd27a') },
  uPool: { value: [0, 1, 2].map(() => new T.Vector4(0, -999, 0, 0)) },
};
// the inks from day, 0, to sunset, 1
const DAYS = [...U.uInks.value, U.cZ.value, U.cH.value, U.cU.value].map(c => c.clone()),
  EVES = (() => {
    const q = DUSKS[MAP.id];
    if (!q) return DAYS;
    const day = Object.fromEntries(Object.entries(BLOCKS).map(([k, c]) => [k, C(c)])),
      e = Object.fromEntries(Object.entries(q).map(([k, c]) => [k, C(c)])),
      mix = (a, b, k) => a.clone().lerp(b, k);
    Object.assign(e, {
      cloud: mix(e.pale, C('#fbe2b8'), 0.55),
      sun: C('#d8321f'),
      shoal: mix(mix(e.mid, e.low, 0.45), day.shoal, 0.2),
      deep: mix(day.deep, mix(e.top, e.mid, 0.3), 0.7),
      feet: mix(day.feet, e.top, 0.7),
      crest: mix(e.pale, e.mid, 0.2),
      foam: C('#f6dcc0'),
      path: e.glow,
    });
    return [
      ...Object.keys(BLOCKS).map(k => e[k]),
      mix(e.mid, e.top, 0.5),
      mix(e.low, e.pale, 0.4),
      // sand, not orange: grey and orange make a pink, and pink is the enemy
      mix(DAYS.at(-1), C('#d9bd84'), 0.6),
    ];
  })();
let sunk = 0;
// gives back how far down it was
const sundown = k => {
  const was = sunk;
  if (k === was) return was;
  sunk = k;
  [...U.uInks.value, U.cZ.value, U.cH.value, U.cU.value].forEach((c, i) => c.lerpColors(DAYS[i], EVES[i], k));
  return was;
};
const NOISE = `
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}`;
// the harbour can also be drawn in wash ink. Everywhere else that half of each shader is left out
const WASH = MAP.id === 'sydney',
  LOOK = WASH ? 'uniform float uWood;\n' : '#define uWood 1.\n',
  names = Object.keys(BLOCKS),
  // each ink by name: iglow, ilow and so on
  WOOD = `${LOOK}uniform vec3 uInks[${names.length}];\n${names.map((k, i) => `#define i${k} uInks[${i}]\n`).join('')}`;
const HEAD =
  WOOD +
  `uniform float uT;uniform float uNight,uDusk,uRain,uWet,uEdge,uSnow,uMurk,uFar,uView,uHold,uTone;uniform vec4 uStep[${PUDDLE.steps}];uniform vec2 uMoon;uniform vec4 uShow;uniform vec3 cU,uShowC,uSun,uGull,cP,cI,cK,cG,cB,cM,cL,cR,cZ,cH,cV,cQ,cD,cW,cS;uniform sampler2D uLand,uRoad;uniform vec4 uG,uRoadG;uniform vec3 cRd;
float road(vec2 p){return texture2D(uRoad,(p-uRoadG.xy)/uRoadG.z).r*${ROAD.reach.toFixed(1)};}
vec4 land(vec2 p){return texture2D(uLand,(p-uG.xy)/uG.zw);}` +
  NOISE +
  `// noise without the squares of ns(), for the edges of puddles
vec2 way(vec2 i){float a=6.2832*h2(i+17.);return vec2(cos(a),sin(a));}
float sn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return clamp(.5+.95*mix(mix(dot(way(i),f),dot(way(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(way(i+vec2(0,1)),f-vec2(0,1)),dot(way(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y),0.,1.);}
float sfb(vec2 p){const mat2 r=mat2(.8,.6,-.6,.8);p=r*p;float a=sn(p)*.6;p=r*p*2.1+7.;a+=sn(p)*.27;p=r*p*2.05+3.;return a+sn(p)*.13;}
// where drops have just landed: thin rings that grow and fade. px: metres to a dot
float rings(vec2 p,float px){float o=0.;
 for(int k=0;k<3;k++){float f=float(k);vec2 q=p/(2.1+f*.6)+f*vec2(3.7,8.1),id=floor(q);float ph=h2(id+f*31.),t=uT*(1.1+.5*ph)+ph*9.,n=floor(t);t=fract(t);
  vec2 c=.5+(vec2(h2(id+n*1.7),h2(id+n*2.3+40.))-.5)*.36;float w=.010+px*.10;
  o=max(o,(1.-smoothstep(w,w*1.7,abs(length(fract(q)-c)-t*.30)))*step(t,.8)*step(h2(id+n+5.),.42)*(1.-t));}
 return o;}
` +
  // blue, milk and violet, and here and there orange like a coal. It changes as you walk past
  `uniform float uShaft;
// a soft step in wash ink, a cut in wood
float inlay(float a,float b,float x){float m=(a+b)*.5;return uWood>.5?smoothstep(m-.012,m+.012,x):smoothstep(a,b,x);}
vec3 opal(vec3 p,vec3 N,vec3 v){float a=fb(p.xz*.03+p.y*.021+dot(N,v)*.55),b=fb(p.zy*.041+p.x*.017-dot(N,v)*.8+uT*.008);
 vec3 c=mix(vec3(.16,.42,.86),vec3(.35,.78,.95),inlay(.3,.62,a));c=mix(c,vec3(.93,.96,1.),inlay(.52,.72,b)*.8);
 c=mix(c,vec3(.52,.42,.88),inlay(.56,.7,ns(p.xy*.05+p.z*.03+3.))*.75);
 return mix(c,vec3(1.,.55,.18),inlay(.62,.74,ns(p.yz*.07+p.x*.05+11.+dot(N,v)))*.9);}`;
const FADE = `vec3 haze(vec3 c,float d,float most){return mix(c,mix(ihaze,cU,uMurk),(1.-exp(-pow(d/(uFar*.6),1.4)))*mix(most,.97,uMurk));}
vec3 fade(vec3 c,float d,float y){if(uWood>.5)return haze(c,d,.75);float f=1.-exp(-pow(d/uFar,1.7));f=max(f,(1.-exp(-d/min(1500.,uFar*1.4)))*.55*(1.-smoothstep(0.,60.,y)));return mix(c,mix(cH,cU,uMurk),min(f,.985));}`;
// 1 in shadow. Four looks at the map, blended and cut again, so the edge is a clean line and not stairs. There is no sun
// in a cave
const SHADE = MAP.under
  ? 'float shade(vec3 w,vec3 N){return 0.;}'
  : `uniform highp sampler2DShadow uShMap;uniform highp mat4 uShM[2];uniform float uShade,uCover,uDrift;uniform vec3 uShD,uShR;
float thrown(vec3 w,vec3 N){
 if(dot(N,uShD)<.04)return 1.;
 vec3 q=(uShM[0]*vec4(w+N*uShR.x*1.6,1.)).xyz;vec2 e=abs(q.xy-.5);float m=max(e.x,e.y),k=1.;
 if(m<.495)q.x*=.5;else{q=(uShM[1]*vec4(w+N*uShR.y*1.6,1.)).xyz;e=abs(q.xy-.5);m=max(e.x,e.y);if(m>.495)return 0.;k=smoothstep(.495,.45,m);q.x=q.x*.5+.5;}
 q.z-=${(0.3 / SHADOW.deep).toFixed(6)};vec2 o=vec2(.375,.75)*uShR.z;
 float a=texture(uShMap,q+vec3(-o.x,-o.y,0.))+texture(uShMap,q+vec3(o.x,-o.y,0.))+texture(uShMap,q+vec3(-o.x,o.y,0.))+texture(uShMap,q+vec3(o.x,o.y,0.));
 return (1.-smoothstep(1.4,2.6,a))*k;}
// clouds throw theirs in big patches that drift over the land. In the shadow of one, things throw none of their own
float shade(vec3 w,vec3 N){
 if(uShade<.01)return 0.;
 float s=thrown(w,N);if(uCover<.01)return s*uShade;
 vec2 p=(w.xz-uShD.xz/uShD.y*w.y)*.0034+uDrift*vec2(7.3,3.1)-uT*vec2(.011,.005);float t=mix(.86,.48,uCover);
 return max(s,smoothstep(t-.008,t+.008,ns(p)*.72+ns(p*2.6+5.)*.28)*${SHADOW.cloud.toFixed(2)})*uShade;}`;
// what a shadow does to a colour. Pink stays pink, because it says who the enemy is
const DARKEN = `
 #if !defined(PUFF)&&!defined(WISP)&&!defined(GLOW)&&!defined(HOLD)&&!defined(SHAFT)&&!defined(SOFT)
 if(uView<.5&&d>3.6){float q=shade(vW,normalize(vN)*(gl_FrontFacing?1.:-1.)),pk=0.;
  if(uWood<.5)c=mix(c,c*vec3(.60,.64,.76),q*(.7+n*.4));
  else{
  #if MODE==3||MODE==6
  c=mix(c,c*vec3(.55,.50,.64)+vec3(.015,.02,.05),q);
  #else
  pk=smoothstep(.18,.34,own.r-own.g)*step(own.g,own.b);
  c=mix(c,mix(c*vec3(.66,.67,.82)+vec3(.01,.015,.04),c*vec3(.86,.8,.88),pk),q);
  #endif
  }
  // at sunset whatever faces the sun is warm, and the rest violet
  if(uDusk>.01){float s=step(.07,dot(N,normalize(uSun*vec3(1.,.6,1.))))*(1.-.85*q);c=mix(c,mix(c*vec3(.70,.66,.92),c*vec3(1.16,.92,.70)+vec3(.05,.015,0.),s),uDusk*(1.-.7*pk));}
  }
 #endif`;
// the woodblock look: every thing in two or three flat inks, with hard edges between them
const CUT = `
 if(uWood>.5){
  float lu=dot(own,vec3(.3,.55,.15)),up=N.y*.75+abs(dot(N.xz,vec2(.54,.84)))*.5+dot(N.xz,uSun.xz)*.15;
  #if defined(WISP)
  c=(old>.75?icloud*.9:vec3(.91,.75,.35))*(up>.2?1.:.86);
  #elif defined(PUFF)
  c=lu<.42?mix(vec3(.2,.23,.31),vec3(.36,.38,.45),step(.2,up)):mix(own,icloud,.6)*(up>.2?1.:.85);
  #elif defined(GLOW)
  c=own;
  #else
  // land and leaves are printed quieter than machines, so that these stand out. Dark greys turn indigo, dark greens don't
  #if MODE==6||defined(LEAFY)
  c=mix(vec3(lu),own,1.05);
  #else
  c=clamp(mix(vec3(lu),own,1.3),0.,1.);
  #endif
  float hi=max(own.r,max(own.g,own.b)),grey=1.-smoothstep(.25,.5,(hi-min(own.r,min(own.g,own.b)))/max(hi,.01));if(lu<.28)c=mix(c,vec3(.137,.173,.29),.75*grey);
  float st=up>.45?1.:up>.02?.8:.56;c=pow(c,vec3(.82))*st*vec3(1.02,1.,.94);if(st<.7)c=mix(c,vec3(.165,.227,.369),.28);
  // windows, seams and ruts are cut as well, close enough to see them
  #if MODE==2
  // the sails stay nearly bare, with their ribs only hinted at
  c=pow(own,vec3(.82))*(up>-.05?1.:.8)*vec3(1.02,1.,.94);c*=1.-.06*step(.08,mark);mark=0.;
  #endif
  c*=1.-.2*smoothstep(.13,.16,mark)*(1.-smoothstep(250.,600.,d));
  // bare metal on a mech, which is whatever is painted grey, mirrors its surroundings: a bright band of sky over the
  // horizon, dark land below, and a hard spot of sun. Inside your own cockpit there is no sky
  #if !defined(PUFF)&&!defined(WISP)&&!defined(GLOW)&&!defined(UNDER)
  if(uMech>.5&&lu>.2&&d>3.6){
   float me=(1.-smoothstep(.10,.16,(hi-min(own.r,min(own.g,own.b)))/max(hi,.01)))*(1.-uHide)*(1.-uBurn);
   #ifdef GLINT
   // paint and mud worn through to the metal, in hard-edged patches
   float wear=sfb(vO.xz*.55+vO.y*.8+7.),ww=.5*fwidth(wear)+.004,chip=smoothstep(.66-ww,.66+ww,wear)*(1.-uBurn);
   c=mix(c,c*vec3(1.4,1.55,1.8),chip);me=max(me,chip);
   #endif
   vec3 rf=reflect((vW-cameraPosition)/d,N);float y=rf.y+(ns(vO.xy*.9+vO.z*.7)-.5)*.10,w=.5*fwidth(rf.y)+.004;
   float band=smoothstep(.02-w,.02+w,y)*(1.-smoothstep(.52-w,.52+w,y)),spot=step(.86,dot(rf,normalize(uSun+vec3(0.,.25,0.))))*(1.-uMurk)*mix(1.,uMoon.x,uNight);
   c=mix(c,c*vec3(.58,.60,.72),(1.-smoothstep(-.12-w,-.12+w,y))*me);
   c=mix(c,mix(vec3(.97,.94,.86),ilow,uDusk*.6),max(band*.62,spot*.95)*me);
   #ifdef GLOSS
   // polished: two hard lights more, one high and one low, so there is one from every side
   float g1=dot(rf,normalize(vec3(-.45,.62,-.5))),g2=dot(rf,normalize(vec3(.6,.42,.55)));
   c=mix(c,mix(vec3(1.,.98,.92),ilow,uDusk*.5),max(step(.88,g1),step(.90,g2))*.92*(1.-uBurn)*mix(1.,.55,uNight));
   #endif
  }
  #endif
  #endif
 }`;
// what rain does: wet armour is darker, with hard white lights where it turns to the sky and water running down it. Wet
// ground is darker too, and where it is flat water stands on it, shows the sky and the mechs, and has rings where drops land
const SOAK = MAP.under
  ? ''
  : `
 #if !defined(PUFF)&&!defined(WISP)&&!defined(GLOW)&&!defined(HOLD)&&!defined(SHAFT)&&!defined(SOFT)&&!defined(LEAFY)
 if(uWet>.01&&uView<.5&&d>3.6){vec3 eye=(vW-cameraPosition)/d;
  #if MODE==3||MODE==6||defined(TROD)
  c*=mix(1.,.80,uWet);
  float near=1.-smoothstep(260.,420.,d),pool=0.;
  if(N.y>.98&&near>0.&&vW.y<uSnow-14.){
   float a=sfb(vW.xz*.045+3.)*smoothstep(.985,.993,N.y),w=max(fwidth(a),.002),edge=uEdge,wave=0.;
   pool=smoothstep(edge-w,edge+w,a)*near;c=mix(c,c*.62,smoothstep(edge-.02-w,edge-.02+w,a)*near);
   // a foot pushes it aside, and it runs back in at once
   if(pool>0.&&d<160.)for(int i=0;i<${PUDDLE.steps};i++){vec4 q=uStep[i];float t=uT-q.z;if(t<0.||t>4.)continue;
    vec2 to=vW.xz-q.xy;float l=length(to)/q.w;if(l>4.)continue;
    float hole=(1.-smoothstep(${PUDDLE.open.toFixed(2)},${(PUDDLE.open + PUDDLE.fill).toFixed(2)},t))*(1.+(ns(to*1.7+q.xy)-.5)*.5),px=1.5*fwidth(l);
    pool*=smoothstep(hole-px,hole+px,l+.001);
    for(int j=0;j<2;j++){float r=1.+(t-float(j)*.35)*1.1;wave=max(wave,(1.-smoothstep(.05,.09+px,abs(l-r)))*step(1.,r)*step(t,1.6+float(j)*.4)*step(.3,ns(to*.9+q.xy+t)));}}
   #ifdef TROD
   // water fills a footprint and covers it
   if(pool>.5)discard;
   #endif
   vec3 far=mix(cH,ipale,uWood),high=mix(mix(cH,cZ,.5),imid,uWood);
   vec3 sky=mix(high,far,step(.55,pow(1.-clamp(-eye.y,0.,1.),2.)+(sfb(vW.xz*.09+uT*.01)-.5)*.5))*.92;
   if(uPondR.z>.5){vec2 at=gl_FragCoord.xy/uPondR.xy;at.x+=(ns(vW.xz*vec2(.5,2.1)+uT*.6)-.5)*.7/d;
    sky=mix(sky,vec3(.15,.18,.28),step(.5,texture2D(uPond,at).r)*step(.24,ns(vW.xz*vec2(.35,2.6)+uT*.35))*.78);}
   c=mix(c,sky,pool*.84);c=mix(c,icloud,wave*pool*.8);}
  if(uRain>.05&&d<75.&&N.y>.9)c=mix(c,mix(c,icloud,mix(.42,.95,pool)),rings(vW.xz,fwidth(vW.x)+fwidth(vW.z))*uRain*(1.-smoothstep(40.,75.,d)));
  #else
  if(uMech>.5){
   float pink=smoothstep(.18,.34,own.r-own.g)*step(own.g,own.b),run=ns(vec2(dot(vO.xz,vec2(1.,.7))*3.2,vO.y*.28+uT*1.1*step(.05,uRain)));
   vec3 rf=reflect(eye,N);float a=dot(rf,normalize(vec3(-.45,.80,-.38))),b=dot(rf,normalize(vec3(.62,.62,.48))),wa=.5*fwidth(a)+.004,wb=.5*fwidth(b)+.004;
   float shine=max(smoothstep(.90-wa,.90+wa,a+(run-.5)*.07)*.9,smoothstep(.95-wb,.95+wb,b+(run-.5)*.05)*.75);
   shine=max(shine,smoothstep(.80,.83,run)*(1.-abs(N.y))*(1.-smoothstep(40.,90.,d))*.38*uRain);
   c*=mix(1.,.84,uWet);c=mix(c,mix(vec3(.93,.96,.97),ipale,uDusk*.6),shine*uWet*(1.-.6*pink)*(1.-uHide)*(1.-uBurn*.7));}
  #endif
 }
 #endif`;
// mode 0 wash, 1 building, 2 opera sail, 3 city ground, 4 glass, 5 dry-brush ring, 6 wild ground, 7 riveted plate,
// 8 hazard stripes, 9 deck
// hold: it stands in the dark of the mech bay, lit only near the lamps
const ink = (o = {}) => {
  const m = new T.ShaderMaterial({
    side: o.two ? T.DoubleSide : T.FrontSide,
    blending: T.NoBlending,
    vertexColors: !!o.vc,
    uniforms: {
      ...U,
      uCol: { value: o.c || GREY },
      uId: { value: o.id || 0 },
      uLo: { value: o.lo ?? 0.2 },
      uHi: { value: o.hi ?? 0.8 },
      uInk: { value: o.ink ?? 0.3 },
      uMist: { value: o.mist || 0 },
      // how bright it is in thermal sight
      uHot: { value: o.hot || 0 },
      // how far it has taken on the colours of the land, for a mech that hides
      uHide: { value: 0 },
      // how burnt and beaten it is
      uBurn: { value: 0 },
      // 1 on a mech: in the woodblock look the haze takes less of it
      uMech: { value: +!!o.mech },
    },
    defines: {
      MODE: o.mode || 0,
      // how blue its shadows are
      COOL: o.puff ? '.12' : '.6',
      ...(o.soft ? { SOFT: 1 } : {}),
      ...(o.local ? { LOCAL: 1 } : {}),
      ...(o.flat ? { FLAT: 1 } : {}),
      ...(o.hold ? { HOLD: 1 } : {}),
      ...(o.leafy ? { LEAFY: 1 } : {}),
      // smoke you can see through: thin at the edge, and thinner and greyer the bigger the puff has grown
      ...(o.wisp ? { WISP: 1 } : {}),
      // smoke, dust and spray in billows that thin out with age, and fire that cools from white to soot
      ...(o.puff ? { PUFF: 1 } : {}),
      ...(o.burn ? { BURN: 1 } : {}),
      ...(o.spark ? { SPARK: 1 } : {}),
      // sparks in colours of their own
      ...(o.hue ? { HUE: 1 } : {}),
      // burnt ground, ragged at the edge
      ...(o.scorch ? { SCORCH: 1 } : {}),
      // pressed into the ground: no line round it if its id is the ground's, 0.3, and as wet as the ground is
      ...(o.trod ? { TROD: 1 } : {}),
      // metal showing through worn paint, and metal somebody polishes
      ...(o.glint ? { GLINT: 1 } : {}),
      ...(o.gloss ? { GLOSS: 1 } : {}),
      // windows with light in them after dark, so many metres wide and high. 1: those of a house, marked in its uv
      ...(o.panes && MAP.city
        ? {
            PANES: 1,
            ...(o.panes === 1 ? { HOUSE: 1 } : { PANE: `vec2(${o.panes.map(q => q.toFixed(2))})` }),
          }
        : {}),
      // a lamp that comes on at night, and a thing with lamps pointed at it
      ...(o.bulb ? { BULB: 1 } : {}),
      ...(o.flood && MAP.city ? { FLOOD: 1 } : {}),
      // it gives light, so the dark doesn't swallow it
      ...(o.glow ? { GLOW: 1 } : {}),
      // under a roof, a thing made of opal, and light falling through a hole
      ...(MAP.under ? { UNDER: 1 } : {}),
      ...(o.opal ? { OPAL: 1 } : {}),
      ...(o.shaft ? { SHAFT: 1 } : {}),
      // falling water
      ...(o.fall ? { FALL: 1 } : {}),
    },
    vertexShader: `varying vec3 vW,vN,vC,vO,vM;varying vec2 vU;varying float vS;uniform vec3 uCol;
 #if defined(PUFF)||defined(BURN)
 attribute vec2 age;varying vec2 vA;
 #endif
 #ifdef BAKED
 attribute vec3 aO,aM;
 #endif
void main(){
 #if defined(PUFF)||defined(BURN)
 vA=age;
 #endif
 vec4 p=vec4(position,1.);vec3 n=normal;vC=uCol;
 #ifdef USE_COLOR
 vC=color;
 #endif
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;mat3 im=mat3(instanceMatrix);n=im*(n/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2])));
 #endif
 #ifdef WISP
 vS=length(instanceMatrix[0].xyz);
 #endif
 #ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
 #endif
 vec4 w=modelMatrix*p;vW=w.xyz;vN=mat3(modelMatrix)*n;vU=uv;vM=normal;
 #if defined(HOUSE)&&defined(USE_INSTANCING)
 // every house has other rooms lit
 if(uv.x>1.5)vU.y=fract(uv.y+fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5));
 #endif
 vO=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
 #ifdef BAKED
 vO=aO;vM=aM;
 #endif
 gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:
      HEAD +
      FADE +
      SHADE +
      `varying vec3 vW,vN,vC,vO,vM;varying vec2 vU;varying float vS;uniform float uId,uLo,uHi,uInk,uMist,uHot,uHide,uBurn,uMech;uniform vec4 uArc,uBlast;uniform vec3 uLamp,uHaze;uniform float uDim;uniform vec4 uPool[3];uniform sampler2D uPond,uPower;uniform vec3 uPondR;
 // a soft edge in wash ink, a cut one in wood
 float cut(float x){if(uWood<.5)return x;float w=max(fwidth(x),.004);return smoothstep(.5-w,.5+w,x);}
 float stroke(float x,float w){float f=fwidth(x);float a=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.2+.01,a))*(1.-smoothstep(.25,.6,f));}
 #if defined(PUFF)||defined(BURN)
 varying vec2 vA;
 // noise that travels with the puff
 float lump(float k){vec3 q=vO*k+vA.y*vec3(7.,3.,5.);return ns(q.xy+q.z*vec2(.7,.4))*.6+ns(q.zy*2.1+q.x*.8)*.4;}
 #endif
 void main(){
 #ifdef BURN
 {
  #ifdef HUE
  gl_FragColor=vec4(uView>1.5?vec3(1.,.95,.72):mix(mix(vec3(1.,.98,.9),vC*1.3+.06,smoothstep(.04,.3,vA.x)),vC*.75,smoothstep(.75,1.,vA.x)),uNight);return;
  #endif
  #ifdef SPARK
  // by day it leaves the mark for outlines alone, and by night it sets the one for light
  gl_FragColor=vec4(uView>1.5?vec3(1.,.95,.72):mix(vec3(1.,.93,.6),vec3(1.,.42,.08),smoothstep(.1,.9,vA.x)),uNight);return;
  #endif
  float ed=abs(dot(normalize(vN),normalize(cameraPosition-vW))),lu=lump(2.6),far=distance(cameraPosition,vW);
  // it is eaten away from the edge inwards
  if(ed*1.25+(lu-.5)*1.1<.1+smoothstep(.25,1.,vA.x)*.85+h2(floor(gl_FragCoord.xy))*.16)discard;
  float t=clamp(vA.x*1.05+(.5-lu)*.55+(1.-ed)*.22,0.,1.);
  vec3 f=mix(vec3(1.,.97,.82),vec3(1.,.82,.30),smoothstep(.02,.22,t));f=mix(f,vec3(.96,.50,.10),smoothstep(.2,.44,t));
  f=mix(f,vec3(.66,.17,.05),smoothstep(.44,.7,t));f=mix(f,vec3(.15,.12,.11),smoothstep(.7,.92,t));
  if(uWood>.5)f=t<.32?vec3(.98,.91,.66):t<.5?vec3(.94,.65,.24):t<.64?vec3(.87,.40,.15):t<.8?vec3(.80,.22,.14):vec3(.20,.19,.24);
  if(uView>1.5)f=mix(vec3(1.,.95,.72),vec3(.62,.34,.1),t);else f=fade(f,far*.6,vW.y);
  gl_FragColor=vec4(f,t<.72?1.:.98);return;
 }
 #endif
 #ifdef FLAT
 vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));
 #else
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
 #endif
 float d=distance(cameraPosition,vW);float n=fb(vW.xz*.045+vW.y*vec2(.05,.03));float gem=0.;
 #ifdef SHAFT
 {float br=ns(vec2(atan(vO.z,vO.x)*9.,vW.y*.02+uT*.05))*.7+ns(vec2(atan(vO.z,vO.x)*31.,3.))*.3;
  // speckled in wash ink, ruled lines in a print
  if(uWood>.5){float ru=atan(vO.z,vO.x)*24.;if(br<.5||abs(fract(ru)-.5)>.035*smoothstep(8.,60.,d)*uShaft)discard;}
  else if(h2(floor(gl_FragCoord.xy))>smoothstep(.42,.8,br)*.3*uShaft*smoothstep(8.,60.,d))discard;
  if(uView>.5)discard;}
 #endif
 #ifdef FALL
 if(ns(vec2(vW.z*.55+7.,vW.y*.03+uT*1.5))+.12*smoothstep(20.,0.,vW.y)<.27)discard;
 #endif
 #ifdef LEAFY
 // tufts: ragged at the edge, dabbed inside. Far away they would only shimmer
 float near=1.-smoothstep(120.,420.,d),tu=ns(vW.xz*1.15+vW.y*vec2(.9,.6))*.6+ns(vW.zy*2.3+vW.x*.8)*.4,rim=1.-abs(dot(N,(cameraPosition-vW)/d));
 if(rim+(tu-.5)*1.7*near>.9)discard;
 N=normalize(N+(tu-.5)*1.1*near*vec3(.6,1.,.5));
 #endif
 float curl=.5;
 #ifdef PUFF
 {
  float ed=abs(dot(N,(cameraPosition-vW)/d)),lu=lump(2.2);
  if(ed*1.2+(lu-.5)*1.1<.1+smoothstep(.1,1.,vA.x)*.8+h2(floor(gl_FragCoord.xy))*mix(.25,.75,vA.x))discard;
  curl=lu;N=normalize(N+(vec3(lu,lump(3.4),lump(2.9))-.5)*2.4);
 }
 #endif
 #ifdef SCORCH
 {float a=atan(vO.z,vO.x),q=length(vO.xz)+(ns(vec2(a*5.,vW.x*.2))-.5)*.5+(ns(vW.xz*1.7)-.5)*.35;if(q>.35+h2(floor(gl_FragCoord.xy))*.6)discard;}
 #endif
 #ifdef WISP
 float old=smoothstep(.2,1.5,vS),face=abs(dot(N,(cameraPosition-vW)/d));
 if(face*mix(1.5,.62,old)+(ns(vW.xz*1.6+vW.y*vec2(1.3,.8))-.5)*.8<.12+h2(floor(gl_FragCoord.xy))*.75)discard;
 #endif
 float l=dot(N,uSun)*.42+N.y*.22+.5;float sh=1.-smoothstep(.28,.82,l+(n-.5)*.42);
 #ifdef PUFF
 sh=clamp(sh+(.5-curl)*.9,0.,1.);
 #endif
 float dn=mix(uLo,uHi,sh);vec3 c=vC;
 #ifdef WISP
 c=mix(c,vec3(.6,.55,.42),old*.5);
 #endif
 #ifdef LEAFY
 dn+=(smoothstep(.45,.62,tu)-.5)*.3*near;
 #endif
 #if MODE==1
  #ifdef LOCAL
  vec3 aw=vO,an=abs(vM);float s=an.y>.6?0.:1.,u=an.x>an.z?aw.z:aw.x;float hy=aw.y;
  float dry=smoothstep(.3,.62,ns(vec2(u*.12,hy*.35)));dn+=s*dry*(stroke(hy/4.2,.1)*.34+stroke(u/5.,.07)*.26);
  #else
  vec2 q=vec2(dot(vW.xz,vec2(.98,.2)),dot(vW.xz,vec2(-.2,.98)));float s=abs(N.y)>.5?0.:1.;float u=abs(dot(N.xz,vec2(.98,.2)))>.7?q.y:q.x;
  float dry=smoothstep(.3,.62,ns(vec2(u*.12,vW.y*.35)));
  dn+=s*dry*(stroke(vW.y/4.2,.1)*.34+stroke(u/5.,.07)*.26);
  #endif
 #elif MODE==2
  dn+=stroke(vU.x*13.,.045)*.22*smoothstep(.02,.3,vU.y)+stroke(vU.y*16.,.03)*.07;
  c=mix(c,cK,smoothstep(.45,1.,l)*.32*smoothstep(.35,.75,n+.15));
 #elif MODE==3
  // lawns in the parks and round the houses, and stone in the middle of the city
  vec4 L=land(vW.xz);float g=smoothstep(.3,.7,max(L.g,L.b)+(n-.5)*.5),dry=smoothstep(.55,.8,fb(vW.xz*.02)),bare=smoothstep(.55,.8,fb(vW.xz*.011+4.)),shore=1.-smoothstep(1.,7.,(L.r-.5)*400.+(n-.5)*6.);
  g=cut(g);dry=cut(dry);bare=cut(bare);shore=cut(shore);
  c=mix(mix(vC,cQ,bare*.45),mix(cV,cD,dry*.35),g);dn=mix(.22,.55,g)+(n-.5)*.38;
  c=mix(c,cD,shore);
  vec2 r=vec2(dot(vW.xz,vec2(.98,.2)),dot(vW.xz,vec2(-.2,.98)));
  // bitumen, with a kerb and a broken line down the middle of each street
  float rd=road(vW.xz),wr=uRoadG.w,px=min(fwidth(rd),4.),ro=1.-smoothstep(wr-.4-px,wr+.4+px,rd);
  dn+=(1.-g)*(1.-ro)*(stroke(r.x/76.,.03)+stroke(r.y/92.,.03))*.2;
  c=mix(c,cRd,ro);dn=mix(dn,.62+(n-.5)*.3,ro);
  dn+=smoothstep(.7+px,.1,abs(rd-wr))*.3*(1.-smoothstep(300.,700.,d));
  vec2 ce=abs(fract(r/vec2(76.,92.)+.5)-.5)*vec2(76.,92.);
  float li=max((1.-smoothstep(.12,.3,ce.x))*step(fract(r.y/9.),.45)*step(6.,ce.y),(1.-smoothstep(.12,.3,ce.y))*step(fract(r.x/9.),.45)*step(6.,ce.x))*ro*(1.-smoothstep(90.,240.,d));
  c=mix(c,cP,li);dn=mix(dn,.05,li);
 #elif MODE==6
  vec4 L=land(vW.xz);float st=smoothstep(.1,.38,1.-N.y),g=smoothstep(.25,.75,L.g+(n-.5)*.6)*(1.-st),mu=smoothstep(.3,.7,L.b+(n-.5)*.4)*(1.-st);g=cut(g);mu=cut(mu);
  c=mix(vC,cD,cut(smoothstep(.48,.72,fb(vW.xz*.013+vW.y*.02)))*.42);
  c=mix(c,mix(cV,cV*vec3(1.22,1.06,.72),cut(smoothstep(.4,.7,fb(vW.xz*.03+8.)))),g*.86);dn=mix(uLo,uLo+.13,g)+(n-.5)*.36;
  c=mix(c,cQ,max(cut(st)*.9,cut(smoothstep(.62,.74,ns(vW.xz*.21)))*.25));
${MAP.sheer && MAP.id !== 'tasman' ? '  // cliffs: red earth on top, and pale stone in bands down to the sea\n  c=mix(c,mix(cL*.82,mix(cQ,vec3(1.,.98,.92),.3+.3*stroke(vW.y/13.+n*.5,.2)),1.-smoothstep(27.,34.,vW.y+(n-.5)*16.)),st*smoothstep(60.,20.,(L.r-.5)*400.));' : ''}
${MAP.id === 'pit' ? '  // iron in stripes: red, nearly black, and pale\n  {float b=vW.y/7.+(n-.5)*.8;vec3 k=mix(cQ,cM,smoothstep(.4,.6,ns(vec2(b,3.5))));k=mix(k,cD,smoothstep(.6,.7,ns(vec2(b*1.3,9.5))));k=mix(k,vec3(.88,.7,.54),smoothstep(.66,.74,ns(vec2(b*1.9,21.5))));c=mix(c,k,smoothstep(.02,.14,1.-N.y)*.95);c=mix(c,cM*1.25,(1.-smoothstep(12.,70.,vW.y))*.5*smoothstep(260.,400.,(L.r-.5)*400.+300.));}' : ''}
${
  MAP.under
    ? `  // veins and pockets of opal, in the walls and the roof more than on the floor
  {float w=max(st,step(N.y,.2)),q=fb(vec2(vW.x+vW.z*.6,vW.y*1.7+vW.z*.5)*.021+2.),line=1.-smoothstep(.006,.03,abs(fb(vW.zx*.017+vW.y*.02)-.5));
  c=mix(c,mix(cQ,cD,smoothstep(.35,.65,ns(vec2(vW.y*.23+n,2.)))),w*.7);
  gem=max(smoothstep(.56,.62,q)*w,line*mix(.75,1.,w)*smoothstep(.42,.55,ns(vW.xz*.011+vW.y*.01)));
  gem=cut(gem);c=mix(c,opal(vW,N,normalize(cameraPosition-vW)),gem);dn=mix(dn,.75+(n-.5)*.5,gem);}`
    : ''
}
  c=mix(c,cD,cut(1.-smoothstep(2.,${(MAP.beach ?? 14).toFixed(1)},(L.r-.5)*400.+(n-.5)*10.))*${MAP.beach ? '.9' : MAP.id === 'tasman' ? '0.' : '.7'});
${
  // the Pilbara has its stripes of iron, the caves their opal and the Tasman coast its pillars
  MAP.under || MAP.id === 'pit' || MAP.id === 'tasman'
    ? ''
    : `  // old layers of rock, tilted a little and each its own shade, with a dark line between them
  float bed=smoothstep(.10,.2,1.-N.y)*(1.-g);
  if(uWood>.5&&bed>0.){float b=vW.y/8.5+(fb(vW.xz*.012)-.5)*2.2+vW.x*.0012,f=fract(b),t=h2(vec2(floor(b),3.));
   c=mix(c,t<.33?c*vec3(.76,.72,.78):t<.66?c:mix(c,cD,.38),bed);
   c=mix(c,c*vec3(.64,.60,.68),bed*(1.-smoothstep(.16,.16+fwidth(vW.y)*1.3,min(f,1.-f)*8.5))*(1.-smoothstep(400.,900.,d)));}`
}
  c=mix(c,cM,mu);dn+=mu*.32;
${
  MAP.id === 'tasman'
    ? `  // cliffs of stone pillars: dark joints straight up and down, and a pale face here and there
  {vec3 F=normalize(cross(dFdx(vW),dFdy(vW)));float a=dot(vW.xz,normalize(vec2(-F.z,F.x)+1e-5))/6.5,k=floor(a),j=abs(fract(a)-.5),w=fwidth(a);vec3 r=mix(cQ*.86,cQ*1.3,step(.5,h2(vec2(k,floor(vW.y/17.+h2(vec2(k,3.))*4.)))));r=mix(r,cQ*.5,smoothstep(.41-w,.41+w,j)*(1.-smoothstep(.3,.6,w)));float on=step(.3,1.-abs(F.y))*step((L.r-.5)*400.,60.);c=mix(c,r,on);dn=mix(dn,uLo+.2+(n-.5)*.2,on);}`
    : ''
}
  // contour lines on the slopes, and layers of rock where it is steep
  dn+=stroke(vW.y/11.+(n-.5)*.4,.05)*.16*smoothstep(.004,.03,1.-N.y);
  dn+=st*(.16+stroke(vW.y/6.+(n-.5)*.7,.14)*.26);
  // tufts and pebbles, close by
  dn+=smoothstep(.72,.8,ns(vW.xz*vec2(.9,.5)))*.22*(1.-smoothstep(60.,200.,d));
  // a dirt road: ragged edges, wheel ruts for each side, and grass down the middle where there is any
  float rd=road(vW.xz),wr=uRoadG.w,px=min(fwidth(rd),4.),near=1.-smoothstep(90.,320.,d);
  float ro=1.-smoothstep(wr-.7-px,wr+.7+px,rd+(ns(vW.xz*.35)-.5)*1.8);
  float ru=(smoothstep(.65,.15,abs(rd-1.4))+smoothstep(.65,.15,abs(rd-3.)))*near;
  ro*=1.-g*near*smoothstep(1.,.3,rd)*.6;
  c=mix(c,cRd,ro*.92);dn=mix(dn,.42+(n-.5)*.3+ru*.24,ro);
  float sn=smoothstep(uSnow-14.,uSnow+16.,vW.y+(n-.5)*46.)*(1.-st*.85)*(1.-ro*.7);sn=cut(sn);dn=mix(dn,.03,sn);c=mix(c,vec3(.96,.98,1.),sn);
 #elif MODE==4
  c=mix(cW*.5,cZ,.25+.35*n);dn=.72+.2*n;dn-=stroke(vU.x*22.,.12)*.42;dn-=stroke(vU.y*9.,.08)*.2;
 #elif MODE==7||MODE==8
  // LOCAL patterns belong to the thing, the rest to the room
  #ifdef LOCAL
  vec3 aw=vO,an=abs(vM);
  #else
  vec3 aw=vW,an=abs(N);
  #endif
  float u=an.x>an.z?aw.z:aw.x,hy=an.y>.6?aw.z:aw.y;
  #if MODE==8
  if(fract((u+hy)/1.5)<.5){c=cI;dn=.9;}
  #else
  // staggered plates, each its own shade, with rivets along the seams and a little rust below them
  vec2 q=vec2(u/5.+.5,hy/3.4+.5);q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q);
  vec2 e=min(f,1.-f)*vec2(5.,3.4);float px=max(fwidth(u),fwidth(hy)),se=min(e.x,e.y);
  dn+=(h2(id+3.)-.5)*.26+(1.-smoothstep(.03,.07+px,se))*.5/(1.+px*5.);
  vec2 rv=e.x<e.y?vec2(e.x-.28,(fract(hy/.6)-.5)*.6):vec2((fract(u/.6)-.5)*.6,e.y-.28);
  dn+=(1.-smoothstep(.05,.08+px,length(rv)))*.4*(1.-smoothstep(.05,.14,px));
  float ru=smoothstep(.5,.8,ns(vec2(u*.9,hy*.16))*.6+fb(vec2(u,hy)*.23)*.5);c=mix(c,cR,ru*.55);dn+=ru*.16;
  #endif
 #elif MODE==9
  dn+=(stroke(vW.x/6.,.012)+stroke(vW.z/6.,.012))*.4+(n-.5)*.3;
  float oi=smoothstep(.62,.72,fb(vW.xz*.31));dn+=oi*.35;c=mix(c,cI,oi*.6);
  c=mix(c,cR,smoothstep(.55,.8,fb(vW.xz*.13+40.))*.25);
 #elif MODE==5
  float a=vU.x;float e=ns(vec2(vU.y*26.,a*5.))*.65+ns(vec2(vU.y*60.,a*16.))*.35;if(e<.12+a*a*.5)discard;dn=.95;
 #endif
 #ifdef FALL
 {float w=ns(vec2(vW.z*.42,vW.y*.045+uT*1.7));c=mix(vec3(.62,.72,.74),vec3(1.),smoothstep(.3,.62,w));dn*=.5;}
 #endif
 #ifdef OPAL
 gem=1.;c=opal(vW*1.6,N,normalize(cameraPosition-vW));dn=.55+(n-.5)*.7+.25*max(0.,-dot(N,uSun));
 #endif
 if(uHide>0.){float pa=ns(vW.xz*.55+vW.y*vec2(.8,.6));vec3 la=mix(mix(mix(cL,cV,smoothstep(.25,.75,land(vW.xz).g)*.86),cD,smoothstep(.52,.66,pa)*.6),cQ,1.-smoothstep(.24,.36,pa));c=mix(c,la,uHide);dn=mix(dn,.35+pa*.3,uHide*.75);}
 if(uBurn>0.){
  // soot in patches, paint scraped off to the metal, and black holes where shots went in
  float so=ns(vO.xy*.8+vO.z*vec2(.5,.9)+uId*17.)*.62+ns(vO.zy*2.4+vO.x*1.3+uId*5.)*.38;
  float sc=ns(vec2(dot(vO.xy,vec2(.8,.6))*5.5,dot(vO.zy,vec2(.6,-.8))*.7+uId*9.)),ho=ns(vO.xy*1.9+vO.z*1.7+uId*31.);
  float a=smoothstep(.86-uBurn*.62,1.-uBurn*.6,so),b=smoothstep(.84-uBurn*.14,.9-uBurn*.14,sc)*(1.-a),h=smoothstep(.96-uBurn*.24,.99-uBurn*.24,ho);
  c=mix(c,vec3(.72,.72,.7),b*.8);dn=mix(dn,.2,b*.7);c=mix(c,cI,max(a*.88,h));dn=max(dn,max(a*.9,h));}
 if(uMist>0.)dn*=mix(.35,1.,smoothstep(2.,uMist,vW.y));
 dn=clamp(dn+(n-.5)*.12,0.,1.);
 vec3 own=c;float mark=dn-mix(uLo,uHi,sh);
 c=mix(mix(cP,c,uTone*(1.-uHold)),c,dn);c=mix(c,mix(cI,vec3(.15,.17,.30),COOL*(1.-uHold)),sh*uInk*(.6+n*.7)*(uMist>0.?mix(.4,1.,smoothstep(2.,uMist,vW.y)):1.));
${CUT}
${SOAK}
${DARKEN}
 float lit=0.;
 if(uView>1.5){float k=1.-exp(-pow(d/uFar,1.7));c=uHot>0.&&d>3.6?mix(vec3(.62,.34,.1),vec3(1.,.95,.72),uWood>.5?ceil(clamp(uHot*(.45+.7*l),0.,1.)*4.)/4.:clamp(uHot*(.45+.7*l),0.,1.)):mix(vec3(.1+.26*dot(c,vec3(.333))),vec3(.24),k);}

 #ifdef HOLD
 else{
  // a pool of light on the turntable, a small one under each lamp down the hold, and haze that hides the end
  float hz=1.-exp(-max(0.,vW.z-14.)/60.),up=1.-smoothstep(9.,34.,vW.y);
  float li=exp(-dot(vW.xz,vW.xz)/520.)*(.3+.7*up)*.85;
  vec2 lp=vec2(abs(vW.x)-17.,mod(vW.z-33.,18.)-9.);
  li+=smoothstep(26.,36.,vW.z)*exp(-dot(lp,lp)/60.)*(.25+.75*up)*.8*(1.-hz*.4);
  if(uWood>.5)li=floor(li*7.+.5+(n-.5)*.4)/7.;
  vec3 dark=mix(vec3(.045,.05,.06),uHaze,hz*(.62+.38*up));
  c=mix(dark,c*uLamp,clamp(li+.075*(1.-hz),0.,1.))*(.12+.88*uDim);
  vec3 av=vW-uArc.xyz;c+=vec3(.66,.84,1.)*uArc.w*exp(-dot(av,av)/170.)*.3;
 }
 #else
 else{vec3 bv=vW-uBlast.xyz;lit=uBlast.w*exp(-dot(bv,bv)/900.)*(.55+.45*max(0.,dot(N,-normalize(bv))));
  if(uWood>.5)c=haze(mix(c,c*vec3(1.3,1.05,.7)+vec3(.3,.14,.02),step(.3,lit)*.7),d,mix(.75,.35,uMech));
  else{c=mix(c,c*vec3(1.5,1.05,.6)+vec3(.42,.2,.03),min(1.,lit));c=fade(c,d,vW.y);}}
 #endif
 gl_FragColor=vec4(c,clamp(uId*.6+.2+.16*dot(N,vec3(.55,.35,.75)),0.02,.96));
 #ifdef SOFT
 gl_FragColor.a=.98;
 #endif
 #ifdef TROD
 // it has the mark of the ground, so no line is drawn round it. Far away it would only shimmer
 if(d>90.+40.*h2(vW.xz))discard;
 #endif
 #ifdef WISP
 if(old<.3)gl_FragColor.a=1.;
 #endif
 #ifdef GLOW
 gl_FragColor.a=1.;
 #endif
 #ifdef PANES
 {float ev=max(uNight,uDusk*.62),pane=0.;if(ev>.02&&uView<1.5){
  vec3 pw=texture2D(uPower,(vW.xz-N.xz*4.-uG.xy)/uG.zw).rgb;float r1=0.,r2=0.;
  #ifdef HOUSE
  if(vU.x>1.5){pane=1.;r1=vU.y;r2=fract(vU.y*7.3);}
  // from far away a house is a box, with a window or two in each wall
  else if(vU.x>0.&&abs(N.y)<.4){vec2 f=fract(vU*vec2(3.,1.));r1=h2(floor(vW.xz*.12)+floor(vU.x*3.)*5.);r2=fract(r1*7.3);r1=r1*.6+.4;pane=step(.3,f.x)*step(f.x,.7)*step(.3,f.y)*step(f.y,.62);}
  pane*=step(r1,.58*ev);
  #else
  if(abs(N.y)<.4){
   #ifdef LOCAL
   vec2 q=vec2(abs(vM.x)>abs(vM.z)?vO.z:vO.x,vO.y)/PANE;pw=vec3(1.,1.,.8);
   #else
   vec2 k=vec2(dot(vW.xz,vec2(.98,.2)),dot(vW.xz,vec2(-.2,.98))),q=vec2(abs(dot(N.xz,vec2(.98,.2)))>.7?k.y:k.x,vW.y)/PANE;
   #endif
   vec2 id=floor(q),f=fract(q),px=max(fwidth(q),1e-4);
   // here and there a whole floor is lit, and next to it one with nobody in
   float fl=h2(vec2(id.y,floor(pw.b*97.)+3.)),face=floor(N.x*2.+.5)*3.+floor(N.z*2.+.5)*7.;r1=h2(id+face);r2=h2(id*1.7+face+9.);
   float many=fl>.87?.94:fl<.3?.08:.2+.36*pw.b;
   // further off they are printed larger than they are, or they would be lost
   vec2 e0=mix(vec2(.13,.24),vec2(.02,.08),smoothstep(.12,.4,px)),e=smoothstep(e0-px*.5,e0+px*.5,f)*(1.-smoothstep(1.-e0-px*.5,1.-e0+px*.5,f));
   // too small to tell apart, they run together
   pane=mix(e.x*e.y*step(r1,many*ev),many*.6*ev,smoothstep(.45,1.1,max(px.x,px.y)));}
  #endif
  pane*=step(.5,pw.r);
  vec3 glowing=r2<.2?vec3(.82,.90,.92):r2<.62?vec3(1.,.88,.58):vec3(.96,.70,.34);
  if(uView>.5)glowing*=.75;
  gl_FragColor.rgb=mix(gl_FragColor.rgb,haze(glowing,d,.12),pane*.96);
  if(pane>.3&&uNight>.3)gl_FragColor.a=mix(.9900,1.,smoothstep(.3,.7,pane));}}
 #endif
 #ifdef BULB
 if(uView<1.5){gl_FragColor.rgb=mix(gl_FragColor.rgb,own,uNight);if(uNight>.4)gl_FragColor.a=1.;}
 #endif
 #ifdef FLOOD
 // lit from its feet: brightest there, in three steps
 if(uNight>.3&&uView<1.5){float up=clamp(1.-(vW.y-12.)/62.+(n-.5)*.16,0.,1.),k=uWood>.5?ceil(up*3.)/3.:up;gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*mix(vec3(.62,.62,.72),vec3(1.02,.95,.80),k),uNight);gl_FragColor.a=max(gl_FragColor.a,.9924);}
 #endif
 if(lit>.3)gl_FragColor.a=1.;
 #ifdef UNDER
 if(uView<.5){
  // opal gives light, and the sun lies under each hole
  if(gem>.35)gl_FragColor.a=mix(.988,1.,smoothstep(.35,.9,gem));
  float su=0.;${MAP.under ? OPAL.holes.map(([x, z, r]) => `su=max(su,1.-smoothstep(${(r * 0.75).toFixed(1)},${(r * 1.25).toFixed(1)},distance(vW.xz,vec2(${x.toFixed(1)},${z.toFixed(1)}))+(n-.5)*9.));`).join('') : ''}
  if(su>.02&&uShaft>.1){gl_FragColor.rgb*=1.+.12*su;gl_FragColor.a=max(gl_FragColor.a,.985+.013*su*uShaft);}
 }
 #endif
 #ifndef HOLD
 // light from lamps: the nearer, the less of it the dark takes away
 if(uNight>.01&&uView<.5){float po=0.;for(int i=0;i<3;i++){if(uPool[i].w>0.)po=max(po,1.-smoothstep(.12,1.,distance(vW,uPool[i].xyz)/uPool[i].w));}
  if(po>0.){po*=uNight;gl_FragColor.rgb*=mix(vec3(1.),vec3(1.06,.97,.78),po);gl_FragColor.a=max(gl_FragColor.a,.9862+.0115*po);}}
 #endif
 }`,
  });
  return m;
};
const WAVE = `float wave(vec2 p,float t){vec2 q=p+vec2(sin(p.y*.021+t*.3),cos(p.x*.017-t*.2))*7.;
 return sin(q.x*.062+q.y*.035+t*1.1)*.75+sin(q.x*-.031+q.y*.094+t*1.35)*.5+sin(q.x*.17+q.y*.11+t*2.)*.2;}`;
const waveH = (x, z, t) => {
  const a = x + Math.sin(z * 0.021 + t * 0.3) * 7,
    b = z + Math.cos(x * 0.017 - t * 0.2) * 7;
  return (
    G.sea +
    (Math.sin(a * 0.062 + b * 0.035 + t * 1.1) * 0.75 +
      Math.sin(a * -0.031 + b * 0.094 + t * 1.35) * 0.5 +
      Math.sin(a * 0.17 + b * 0.11 + t * 2) * 0.2) *
      lerp(0.35, 1, sm(0, 120, -sd(x, z)))
  );
};
// how high something lies that floats and only rides part of the swell
const bob = (x, z, k) => G.sea + (waveH(x, z, U.uT.value) - G.sea) * k;
/* sea */
const seaG = new T.PlaneGeometry(2, 2, 220, 220);
seaG.rotateX(-Math.PI / 2);
{
  const p = seaG.attributes.position;
  for (let i = 0; i < p.count; i++)
    for (const k of ['X', 'Z']) {
      const v = p['get' + k](i);
      p['set' + k](i, Math.sign(v) * (Math.abs(v) * 0.045 + Math.pow(Math.abs(v), 3.2) * 0.955) * 8000);
    }
}
const sea = new T.Mesh(
  seaG,
  new T.ShaderMaterial({
    blending: T.NoBlending,
    // only the harbour runs to the horizon. Elsewhere water keeps to its banks
    defines: MAP.city ? { CITY: 1 } : { INLAND: 1 },
    uniforms: U,
    vertexShader:
      HEAD +
      WAVE +
      `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);float d=distance(w.xyz,cameraPosition);
 float s=(land(w.xz).r-.5)*400.;w.y+=wave(w.xz,uT)*mix(.35,1.,smoothstep(0.,120.,-s))*(1.-smoothstep(350.,1100.,d));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:
      HEAD +
      WAVE +
      FADE +
      SHADE +
      `varying vec3 vW;uniform sampler2D uSilt,uPower;uniform float uSiltW;
 void main(){vec2 p=vW.xz;float d=distance(cameraPosition,vW);float px=max(length(dFdx(p)),length(dFdy(p)));
 float s=-(land(p).r-.5)*400.;
 #ifdef INLAND
 if(s<-28.)discard;
 #endif
 float n=fb(p*.012+uT*.01),m=fb(p*.05-uT*.03);
 float w=wave(p,uT),wx=wave(p+vec2(1.5,.8),uT)-w;
 float tone=.13+n*.26+smoothstep(-.02,.3,wx)*.2+smoothstep(.2,1.3,-w)*.1;
 // deep colour, and paler over the shallows
 vec3 deep=mix(cS,cW,smoothstep(4.,130.,s+(m-.5)*30.));vec3 vd=normalize(cameraPosition-vW);
 vec3 c=mix(mix(deep,cH,.34),deep*.72,clamp(tone*1.5,0.,1.));
 // the sky lies on it, more so far away
 c=mix(c,mix(mix(cH,cZ,.55),vec3(.8,.82,.83),uMurk),pow(1.-clamp(vd.y,0.,1.),4.)*.5);
 // brush strokes riding the swell
 float k=0.;for(int i=0;i<4;i++){float f=i==0?.42:i==1?.13:i==2?.04:1.5;vec2 q=p+vec2(fb(p*f*.18+float(i)*9.),fb(p*f*.15+4.))*(5./f);
  float ph=dot(q,vec2(.45,.89))*f+uT*(i==0?.9:.5);float v=.5+.5*sin(ph);float br=ns(vec2(dot(p,vec2(.89,-.45))*f*.42,floor(ph/6.283+.25)*3.7+.5));
  float th=smoothstep(.4,.85,br)*.07;k=max(k,smoothstep(1.-th,1.-th*.35,v)*step(.001,th)*(1.-smoothstep(.35,1.1,px*f))*(i==2?.4:i==3?.5:.72));}
 c=mix(c,mix(cI,cW,.55),k*.62);
 // silt hangs in the water where somebody waded, and foam lies in their wake
 vec2 si=texture2D(uSilt,(p+(vec2(m,ns(p*.09+3.))-.5)*7.)/uSiltW).rg*(1.-smoothstep(260.,370.,d));
 c=mix(c,mix(cM,cD,.22+.3*n)*(.72+.35*m),smoothstep(.03,.5,si.r+(ns(p*.23+uT*.05)-.5)*.3*smoothstep(0.,.2,si.r))*.86);
 c=mix(c,vec3(1.),smoothstep(.3,.62,si.g*.75+(ns(p*vec2(.6,.85)-uT*.2)-.5)*.75)*step(.03,si.g)*.8);
 // foam: bare paper
 float fo=max(smoothstep(.98,1.16,w+(m-.5)*.7+(ns(p*vec2(.5,.9))-.5)*1.1),smoothstep(.5,.7,ns(p*.7))*smoothstep(4.,6.,length(p-uGull.xz))*(1.-smoothstep(7.,11.,length(p-uGull.xz))))*(1.-smoothstep(200.,600.,d));c=mix(c,vec3(1.),fo*.85);
 // foam running in along the shore
 float sr=s+(m-.5)*16.;float ec=0.;for(int i=0;i<3;i++){float r=9.+float(i)*13.+sin(uT*.5+float(i))*2.;ec=max(ec,(1.-smoothstep(.8,2.+px,abs(sr-r)))*(.6-.16*float(i)));}
 ec*=smoothstep(.35,.55,ns(p*.06+20.))*(1.-smoothstep(3.,14.,px));c=mix(c,vec3(1.),ec*.75);
 // light under the sun
 vec3 v=normalize(vW-cameraPosition);vec2 sd2=normalize(uSun.xz);float al=dot(normalize(v.xz),sd2);
 float gl=smoothstep(.975,1.,al)*smoothstep(.34,.62,ns(vec2(dot(p,sd2)*.045,dot(p,vec2(-sd2.y,sd2.x))*.012)+uT*.12));
 gl*=smoothstep(8.,60.,d)*mix(1.,uMoon.x,uNight);c=mix(c,mix(cK,vec3(.9,.93,1.),uNight),gl*.55);float ga=gl*uNight*(1.-uMurk);
 // a burst of fireworks lies on the water in a broken path towards you
 if(uShow.w>.02){vec2 fd=normalize(uShow.xz-cameraPosition.xz);float fa=smoothstep(.955,1.,dot(normalize(v.xz),fd))*smoothstep(.42,.66,ns(vec2(dot(p,fd)*.06,dot(p,vec2(-fd.y,fd.x))*.014)+uT*.2))*smoothstep(8.,60.,d)*uShow.w*uNight;
  c=mix(c,uShowC,fa*.8);ga=max(ga,fa);}
 // the lights of the city lie on the water in long broken strokes, each under what it comes from
 float cl=0.;vec3 cw=vec3(0.);
 #ifdef CITY
 if(uNight>.4&&uView<1.5){float az=atan(v.z,v.x)*130.,lane=floor(az),lh=h2(vec2(lane,5.)),fy=max(cameraPosition.y,2.)/d;
  for(int i=0;i<9;i++){float m=22.*pow(1.62,float(i))*(.85+.3*lh);vec2 q=(p+normalize(v.xz)*m-uG.xy)/uG.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;
   vec3 pw=texture2D(uPower,q).rgb;float hi=pw.g*${STREET.top.toFixed(1)};if(hi>1.){cl=step(m*fy,hi)*step(1.-pw.b*.72,h2(vec2(lane,17.)));break;}}
  // ripples cut it up, finer further off
  float rp=ns(vec2(az*.4,d*fy*9.+d*.05+uT*.9))*.65+ns(vec2(lane*3.,d*.35-uT*.7))*.35,ed=abs(fract(az)-.5);
  cl*=step(.40+.08*min(uRain,1.),rp)*step(ed,.30+.12*rp)*step(uMurk,.55);cw=lh>.8?vec3(.72,.82,.88):lh>.55?vec3(.97,.86,.6):vec3(.93,.68,.32);}
 #endif
 // the gull's own shadow
 vec2 g=(p-uGull.xz);float gr=length(g)+(ns(p*2.)-.5)*1.2;float sz=6.;c=mix(c,cI,(1.-smoothstep(sz*.5,sz,gr))*.55*exp(-uGull.y/70.));
 if(uWood>.5){
  float gn=ns(p*vec2(.02,.3));c=mix(ideep,ishoal,floor(smoothstep(30.,420.,d)*5.+gn*.5)/5.);c=mix(c,ifeet,smoothstep(70.,15.,d+gn*20.)*.8);
  // rows of carved wavelets, riding the swell
  float rw=p.x*.16+sin(p.y*.09+floor(p.x*.03)*2.)*.6+uT*.05,id=floor(rw),al2=p.y*.055+h2(vec2(id,3.))+uT*.02,cr=abs(fract(al2)-.5)*2.;
  c=mix(c,icrest,smoothstep(.03,0.,abs(fract(rw)-.5-cr*cr*.38)-.045)*(1.-smoothstep(110.,260.,d))*.8*step(.35,h2(vec2(id,floor(al2)))));
  float mu=smoothstep(.12,.16,si.r+(ns(p*.23+uT*.05)-.5)*.1);c=mix(c,mix(cM,cD,.35),mu*.7);
  float fm=max(max(fo,ec*.9),smoothstep(.3,.62,si.g*.75+(ns(p*vec2(.6,.85)-uT*.2)-.5)*.75)*step(.03,si.g));c=mix(c,ifoam,smoothstep(.3,.36,fm));
  float px2=dot(p,vec2(-sd2.y,sd2.x)),py=dot(p,sd2),pn=ns(vec2(px2*.09,py*.55+sin(px2*.07)*.7+uT*.25))*.65+ns(vec2(px2*.21+7.,py*1.1+uT*.3))*.35;
  c=mix(c,mix(ipath,vec3(.9,.93,1.),uNight),smoothstep(.5,.54,pn+(gl-.5)*.42)*step(.12,gl)*smoothstep(12.,40.,d)*.9*(1.-smoothstep(.05,.3,uMurk)));
  if(uShow.w>.02)c=mix(c,uShowC,step(.4,ga)*.8);
  c=mix(c,c*vec3(.62,.68,.8),shade(vec3(p.x,0.,p.y),vec3(0.,1.,0.)));c=haze(c,d,.35);
 }else c=fade(mix(c,c*vec3(.66,.7,.8),shade(vec3(p.x,0.,p.y),vec3(0.,1.,0.))*.8),d,20.);
 if(cl>.5){c=mix(c,cw,.8*uNight);ga=max(ga,.72*uNight);}
 if(uRain>.05&&d<75.)c=mix(c,icloud,rings(p,px)*uRain*.6*(1.-smoothstep(40.,75.,d)));
 if(uView>1.5)c=vec3(.07+.06*dot(c,vec3(.333)));gl_FragColor=vec4(c,ga>.3?.986+.008*ga:.12);}`,
  }),
);
sea.frustumCulled = false;
scene.add(sea);
/* sky */
const sky = new T.Mesh(
  new T.SphereGeometry(8000, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    blending: T.NoBlending,
    uniforms: U,
    vertexShader: `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      HEAD +
      `varying vec3 vD;uniform float uRange,uDrift,uBow;uniform vec3 uCloud;
 // how far inside a cloud, and whether that is its shaded foot
 vec2 heaps(float a,float y){float best=-1.,foot=0.;
  for(int r=0;r<3;r++){float f=float(r),n=15.-f*3.,k=.038+f*.02,x=(a/6.28318+.5)*n+uT*.0016*(1.+f)+uDrift*3.,id=mod(floor(x),n)+f*31.+floor(uDrift*50.);
   if(h2(vec2(id,2.))>uCloud.y*1.1)continue;
   vec2 q=vec2((fract(x)-.5)*6.28318/n*.95,(y-.115-f*.1-h2(vec2(id,5.))*.05)*1.45);float d=-1.;
   for(int j=0;j<5;j++){float o=float(j)-2.,s=k*(.5+.6*h2(vec2(id,float(j)+9.)))*(1.-.17*abs(o));d=max(d,s-length(q-vec2(o*k*.82,s*.35)));}
   d=min(d,q.y);if(d>best){best=d;foot=step(q.y,k*(.2+.16*sin(q.x/k*3.+id)));}}
  return vec2(best,foot);}
 void main(){float day=1.-uNight;vec3 v=normalize(vD);float a=atan(v.z,v.x),near=dot(v,uSun);vec3 c=mix(cH,cZ,pow(smoothstep(-.02,.8,v.y),.62));
 c=mix(c,vec3(.98,.74,.44),pow(max(0.,near),7.)*.5*day*(1.-smoothstep(.1,.7,v.y)));
 vec2 q=v.xz/(abs(v.y)+.22);float n=fb(q*1.3+uT*.006+uDrift*17.),n2=fb(q*vec2(3.,1.2)+n*2.);
 float lo=mix(.7,.42,uCloud.x);float cl=smoothstep(lo,lo+.35,n)*smoothstep(.02,.3,v.y);
 vec2 hp=uCloud.y>.01?heaps(a,v.y):vec2(-1.,0.),rq=v.xz/(abs(v.y)+.16)*1.6;
 float rowy=uCloud.z<.01?0.:inlay(mix(.72,.5,uCloud.z)-.04,mix(.72,.5,uCloud.z)+.1,fb(rq*.55+uDrift*23.))*inlay(.4,.6,ns(vec2(dot(rq,vec2(.8,.6))*2.6,dot(rq,vec2(-.6,.8))*7.)+uDrift*9.+uT*.004))*smoothstep(.1,.13,v.y);
 cl=max(cl,max(smoothstep(-.006,.014,hp.x+(n-.5)*.02),rowy*.8));
 // white above, blue-grey below, warm towards the sun
 vec3 cc=mix(vec3(1.,.99,.96),mix(cZ,vec3(.55,.56,.62),.65),smoothstep(.35,.75,n2));cc=mix(cc,vec3(1.,.80,.56),pow(max(0.,near),5.)*.55*day);c=mix(c,cc,cl*.88);
 // sun: one press of a yellow brush
 float sd=acos(clamp(dot(v,uSun),-1.,1.));float r=.105+(ns(vec2(a*30.,v.y*30.))-.5)*.006;
 float dsk=(1.-smoothstep(r-.003,r+.004,sd))*day;vec3 su=mix(cK,isun,uDusk);c=mix(c,su,dsk*(.62+.33*fb(v.zy*28.))*(1.-.5*smoothstep(.5,.75,n2)));c=mix(c,su,(1.-smoothstep(r,r*3.2,sd))*.2*day*(1.-dsk));
 if(uWood>.5){
  c=mix(ilow,ipale,smoothstep(.05,.2,v.y));c=mix(c,imid,smoothstep(.14,.33,v.y));c=mix(c,itop,smoothstep(.33,.5,v.y));
  c=mix(c,iglow,(1.-smoothstep(.02,.11,v.y))*.55*day);
  // clouds are cut shapes, long and flat
  float te=mix(.75,.59,uCloud.x);cl=uCloud.x<.01?0.:smoothstep(te,te+.005,fb(vec2(cos(a),sin(a))*2.+vec2(v.y*19.,v.y*-11.)*(.7+.7*fract(uDrift*7.))+uT*.002+uDrift*41.))*step(.1,v.y);
  cl=max(cl,rowy);c=mix(c,icloud,cl*.85);
  float he=smoothstep(0.,.0015,hp.x);c=mix(c,mix(icloud,mix(icloud,itop,.34),hp.y),he*.96);cl=max(cl,he);
  c=mix(c,isun,step(.5,dsk)*(1.-smoothstep(.05,.3,uMurk)));
 }
 // night: stars, fewer beside a bright moon, and the moon as it is on that day. South of the line it grows from the left
 float lamp=0.;if(uNight>.01){
  c=mix(c,c*vec3(.62,.7,.86),uNight);float open=(1.-cl)*(1.-min(uRain,1.))*smoothstep(.04,.28,v.y);
  vec3 g=v*88.,id=floor(g);float h=h2(id.xy+id.z*7.3),big=mix(.16,.34,fract(h*977.));
  float st=step(.985+.009*uMoon.x,h)*step(length(fract(g)-.5),big)*step(.45,open);c=mix(c,vec3(.93,.95,1.),st*uNight);lamp=st*.992;
  if(uMoon.x>0.){vec3 X=normalize(cross(uSun,vec3(0.,1.,0.))),Y=cross(X,uSun);vec2 m=vec2(dot(v,X),dot(v,Y))/.068;float q=near>0.?length(m)+(ns(m*4.)-.5)*.05:9.;
   float on=1.-smoothstep(.95,1.02,q),side=uMoon.y<.5?-m.x:m.x,lit=on*smoothstep(-.05,.07,side-cos(6.2832*uMoon.y)*sqrt(max(0.,1.-m.y*m.y)));
   float veil=1.-.75*min(uRain,1.);c=mix(c,vec3(.72,.8,.95),(1.-smoothstep(.9,4.5,q))*.38*uMoon.x*uNight*veil);
   c=mix(c,vec3(.98,.97,.9)*(1.-.2*smoothstep(.5,.72,fb(m*1.7+3.))),lit*uNight*veil);lamp=max(lamp*(1.-on),lit*veil);}
 }
 // a rainbow stands opposite the sun: six flat inks, red outside
 if(uBow>.01){float an=degrees(acos(clamp(-near,-1.,1.))),i=(an-37.4)/5.6*6.,b=step(0.,i)*step(i,6.);if(uWood>.5)i=floor(i)+.5;
  vec3 bw=mix(vec3(.46,.40,.68),vec3(.25,.50,.76),smoothstep(.6,1.4,i));bw=mix(bw,vec3(.36,.66,.46),smoothstep(1.6,2.4,i));bw=mix(bw,vec3(.97,.86,.42),smoothstep(2.6,3.4,i));
  bw=mix(bw,vec3(.94,.60,.26),smoothstep(3.6,4.4,i));bw=mix(bw,vec3(.80,.29,.18),smoothstep(4.6,5.4,i));
  c=mix(c,vec3(1.,.99,.95),step(an,37.4)*.1*uBow);c=mix(c,bw,(uWood>.5?b*.66:smoothstep(0.,1.5,i)*smoothstep(6.,4.6,i)*.5)*uBow);}
 // far ranges, washed wet into wet
 float west=(smoothstep(.55,-.6,v.x)*.75+.25)*uRange;
 for(int i=0;i<3;i++){float f=float(i);float h=(.075-.022*f)*(.35+fb(vec2(cos(a),sin(a))*(4.+f*3.)+f*11.)*1.3)*west;float e=smoothstep(h,h-.004,v.y)*smoothstep(-.012,h,v.y);if(uWood>.5)c=mix(c,mix(ihills,ihill,f*.5)*mix(1.,.45,uNight),step(.5,e));else c=mix(c,mix(mix(cQ,cV,.35)*.75,cZ,.55-.16*f),e*(.45+.14*f));}
 c=mix(c,cU,smoothstep(0.,.75,uMurk)*(.72+.28*(1.-smoothstep(.0,.5,v.y))));if(uView>1.5)c=vec3(.13+.05*dot(c,vec3(.333)));
 // the smoke round a burst, lit from inside
 if(uShow.w>.01){float hz=1.-dot(v,normalize(uShow.xyz-cameraPosition));float hb=exp(-hz*55.)*(.55+.6*fb(vec2(a*9.,v.y*14.)))*uShow.w*uNight;c+=uShowC*hb*.42;lamp=max(lamp,step(.02,hb)*(.985+.009*smoothstep(.02,.9,hb)));}
 gl_FragColor=vec4(c,max(dsk,lamp*step(.5,uNight))*(1.-uMurk));}`,
  }),
);
sky.frustumCulled = false;
sky.renderOrder = -1;
scene.add(sky);
/* final pass: contour strokes, bleeding pigment, paper */
const rt = new T.WebGLRenderTarget(4, 4, {
  samples: 4,
  depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
  colorSpace: lin,
});
const post = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tC: { value: rt.texture },
      tD: { value: rt.depthTexture },
      uR: { value: new T.Vector2() },
      uS: { value: 1 },
      cI: U.cI,
      cP: U.cP,
      uT: U.uT,
      uNight: U.uNight,
      uMoon: U.uMoon,
      uShow: U.uShow,
      uShowC: U.uShowC,
      uView: U.uView,
      uRain: U.uRain,
      uDark: U.uDark,
      uFar: U.uFar,
      uHold: U.uHold,
      uBlind: U.uBlind,
      uWood: U.uWood,
      // how much of the paper's own colour shows. Pictures on a page have the page's
      uWarm: { value: 1 },
      // how far the view has turned, in dots, so that the grain of the wood turns with it
      uTurn: { value: new T.Vector2() },
      uSmear: { value: new T.Vector2(BLIND.blur, BLIND.left) },
      uLampT: U.uLampT,
      uStreet: U.uStreet,
      uBack: U.uBack,
    },
    defines: LIT ? { CITY: 1 } : {},
    vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:
      `varying vec2 u;uniform sampler2D tC,tD;uniform vec2 uR;uniform float uS,uT,uNight,uView,uRain,uDark,uFar,uHold,uBlind;uniform float uWarm;uniform vec2 uSmear,uMoon,uTurn;uniform vec4 uShow;uniform vec3 uShowC,cI,cP;\n` +
      LOOK +
      NOISE +
      `
 float iz(vec2 p){float z=texture2D(tD,p).x;return mix(1./.6,1./9000.,z);}
 #ifdef CITY
 // the light of the street lamps at a place in the world. Each of the two directions of streets has a lamp to every so
 // many metres, so there are only two to look at. The same sum is in streets.js
 uniform highp sampler2D uLampT;uniform float uStreet;uniform highp mat4 uBack;
 float street(highp vec3 w){highp vec2 r=vec2(dot(w.xz,vec2(${Math.cos(ROAD.askew).toFixed(6)},${Math.sin(ROAD.askew).toFixed(6)})),dot(w.xz,vec2(${(-Math.sin(ROAD.askew)).toFixed(6)},${Math.cos(ROAD.askew).toFixed(6)})));float o=0.;
  for(int f=0;f<2;f++){highp vec2 q=f==0?r:r.yx;float gap=f==0?${ROAD.grid[0].toFixed(1)}:${ROAD.grid[1].toFixed(1)},by=f==0?${STREET.apart[0].toFixed(1)}:${STREET.apart[1].toFixed(1)};
   float k=floor(q.x/gap+.5),j=floor(q.y/by);if(abs(k)>${(lh / 4 - 1).toFixed(1)}||abs(j)>${(lw / 2 - 1).toFixed(1)})continue;
   vec4 t=texelFetch(uLampT,ivec2(int(j)+${lw / 2},int(k)+${lh / 4}+f*${lh / 2}),0);if(t.r<.5)continue;
   float s=mod(k+j,2.)>.5?1.:-1.,y=w.y-(t.g*${STREET.range.toFixed(1)}+${STREET.low.toFixed(1)});
   float a=length(q-vec2(k*gap+s*${STREET.in.toFixed(1)},(j+.5)*by))/${STREET.pool.toFixed(1)};
   o=max(o,1.-max(a,(y-4.)/${STREET.tall.toFixed(1)}));}
  return o;}
 #endif
 void main(){vec2 px=uS/uR,s=u*uR/uS;
 vec2 wb=(vec2(ns(s*.045),ns(s*.045+50.))-.5)*(uWood>.5?1.:2.4)*px;
 float w0=iz(u+wb);float near=exp(-1./w0/60.);
 float wd=.55+ns(s*.018+9.)*.85+near*.5;if(uWood>.5)wd=mix(.65,1.6,smoothstep(300.,40.,1./w0))*(.7+.6*ns(s*.02));vec2 o=px*wd;
 float a=iz(u+wb+vec2(o.x,0)),b=iz(u+wb-vec2(o.x,0)),c=iz(u+wb+vec2(0,o.y)),d=iz(u+wb-vec2(0,o.y));
 float lap=max(abs(a+b-2.*w0),abs(c+d-2.*w0))/max(max(max(a,b),max(c,d)),w0);
 float A=texture2D(tC,u+wb).a;
 float ia=max(abs(texture2D(tC,u+wb+vec2(o.x,0)).a-texture2D(tC,u+wb-vec2(o.x,0)).a),abs(texture2D(tC,u+wb+vec2(0,o.y)).a-texture2D(tC,u+wb-vec2(0,o.y)).a));
 float dist=1./max(max(max(a,b),max(c,d)),w0);
 float e=max(smoothstep(.035,.12,lap),smoothstep(.05,.14,ia)*.85);
 // nothing soft gets an outline. Smoke is speckled, so look at whole dots round about, not at a blend of them
 float am=A;ivec2 at=ivec2((u+wb)*vec2(textureSize(tC,0))),st=ivec2(max(1.,ceil(max(o.x*uR.x,o.y*uR.y))));
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ivec2 g=ivec2(i,j);am=max(am,max(texelFetch(tC,at+g,0).a,texelFetch(tC,at+g*(st+1),0).a));}
 e*=1.-smoothstep(.962,.975,am);
 e*=(uWood>.5?1.:mix(.5,1.,smoothstep(.25,.5,ns(s*vec2(.05,.09)+3.))))*exp(-pow(dist/min(2300.,uFar*1.1),1.5));
 // pigment creeps past its line
 vec2 bl=(vec2(ns(s*.09),ns(s*.09+31.))-.5)*5.*px;
 vec3 col=texture2D(tC,u+bl).rgb*.6+texture2D(tC,u-bl*1.6).rgb*.4;
 float fib=ns(s*vec2(.9,.12))*.5+ns(s*vec2(.13,.8))*.5;float gr=h2(floor(s));
 float dk=1.-dot(col,vec3(.333));
 col+=(fib-.5)*.05+(gr-.5)*.035*(.4+dk);col+=(ns(s*.35)-.5)*.1*dk;
 if(uWood>.5){ // a print: flat ink a little off its lines, thinner along the grain of the block, on warm paper
  vec2 g=s+uTurn;float wo=ns(vec2(g.x*.012+fb(g*.004)*3.,g.y*.55))*.6+ns(vec2(g.x*.03,g.y*1.6))*.4;vec3 pa=mix(cP,vec3(.949,.902,.8),uWarm);
  wo=mix(wo,.4,uHold*.5);col=texture2D(tC,u+px*vec2(1.3,-.9)).rgb;col=mix(col,mix(pa,vec3(.35,.34,.36),uHold),(wo*.34-.06)*mix(.5,.75,smoothstep(150.,500.,dist)))*mix(vec3(1.),pa,.35*uWarm);
  col+=(h2(floor(s*1.5))-.5)*.035;e*=.95-wo*.12;
 }
 // colours are cooler and quieter in the rain, but for the enemy's pink
 if(uRain>.02&&dist>4.){float pink=smoothstep(.12,.25,col.r-col.g)*step(col.g,col.b);col=mix(col,mix(vec3(dot(col,vec3(.3,.55,.15))),col,.80)*vec3(.92,.98,1.05),min(uRain,1.)*(1.-pink));}
 // rain falls between you and everything but the cockpit
 float asp=uR.x/uR.y;float rn=0.;
 if(uRain>.02&&dist>5.)for(int i=0;i<3;i++){float f=float(i);vec2 r=vec2((u.x*asp+u.y*.13)*(46.+f*34.),u.y*(1.5+f*.8));float id=floor(r.x);r.y+=uT*(3.4+f*.7)+h2(vec2(id,f))*17.;float o=step(1.-.34*uRain,h2(vec2(id,floor(r.y))+f*3.));rn=max(rn,o*smoothstep(mix(.8,.5,clamp(uRain-.4,0.,1.)),1.,fract(r.y))*(1.-smoothstep(.05,.16,abs(fract(r.x)-.5)))*(.5-.1*f)*mix(.7,1.25,clamp(uRain-.4,0.,1.)));}
 vec2 q=u-.5;float rim=length(q*vec2(1.,1.05))+(ns(s*.012)-.5)*.12,vg=smoothstep(.42,.78,rim);
 if(uView>1.5){ // thermal: cold things dark, warm things bright
  col=mix(col,vec3(.42),clamp(e,0.,1.)*.5);col=mix(col,vec3(.3),rn*.5);col*=1.-vg*.6;col+=(h2(floor(s)+floor(uT*24.))-.5)*(uWood>.5?.02:.05);
 }else{
  col=mix(col,uWood>.5?vec3(.114,.141,.22):cI,clamp(e,0.,1.)*.92);
  float far=dist>5000.?0.:1.-exp(-dist/uDark);
  if(uView>.5){ // night vision: green, grainy, and washed out by day
   float l=dot(col,vec3(.3,.5,.2));l=mix(.42+l*.62,l*(1.-far*.55),uNight);l=mix(l,l+.25,rn*.6);
   // cut in six greens
   if(uWood>.5)l=floor(l*6.+.5)/6.;
   l+=(h2(floor(s/1.5)+floor(uT*24.)*7.)-.5)*(uWood>.5?.03:.13);col=vec3(.26,.8,.4)*l+vec3(.5,.35,.45)*smoothstep(.75,1.15,l);col*=1.-smoothstep(.4,.62,rim)*.85;
  }else{
   col=mix(col,cI,rn*(1.-uNight)*.5);col=mix(col,mix(cP,cI,uHold),vg*mix(.34,.65,uHold)*(1.-uNight)*(1.-uWood));
   if(uNight>.01){ // the dark. Fire, tracers and the moon keep their light, and lamps help close by
    float glow=smoothstep(.986,.997,texture2D(tC,u+bl*.4).a);
    vec3 n=col*vec3(.27,.31,.41)*mix(.78,1.4,uMoon.x);n+=col*vec3(.3,.29,.25)*exp(-dist/60.)*smoothstep(.6,.05,length(q*vec2(asp*.62,1.)))*step(5.,dist);
    n+=col*.3*mix(vec3(.8),uShowC,.6)*uShow.w;
    n=mix(n,vec3(.1,.115,.155)*mix(.8,1.5,uMoon.x),far*.93);n=mix(n,vec3(.5,.55,.62),rn*.55);n*=1.-vg*.5;
    float li=0.;
    #ifdef CITY
    if(uStreet>.5&&dist>4.5&&dist<1600.){highp vec4 q4=uBack*vec4(vec3(u,texture2D(tD,u).x)*2.-1.,1.);
     float o=street(q4.xyz/q4.w),w=.003+dist*.00012;if(uWood>.5)o+=(ns(s*.05)-.5)*.02;
     // three flat steps in a print, with hard edges
     li=uWood>.5?.36*smoothstep(-w,w,o-.03)+.30*smoothstep(-w,w,o-.34)+.28*smoothstep(-w,w,o-.68):smoothstep(0.,.8,o)*.9;}
    #endif
    n=mix(n,col*vec3(1.06,.93,.68),li*(1.-far*.45)*(1.-rn*.5));
    col=mix(col,mix(n,col,glow*(1.-far*.22)),uNight);
   }
  }
 }
 if(uBlind>.003){ // shut down: the picture smears, shimmers and glows like hot iron
  vec2 up=vec2(0,-uT*.35),hs=vec2(u.x*asp,u.y);
  vec2 wv=(vec2(ns(hs*vec2(9.,5.)+up*3.),ns(hs*vec2(9.,5.)+up*3.+40.))-.5)*.09*uBlind;
  float turn=h2(floor(s)+floor(uT*20.))*6.283;vec3 sm=vec3(0);
  for(int i=0;i<20;i++){float f=float(i)+.5,an=f*2.39996+turn,r=sqrt(f/20.)*uSmear.x*uBlind;sm+=texture2D(tC,clamp(u+wv+vec2(cos(an)/asp,sin(an))*r,.002,.998)).rgb;}
  float l=dot(sm/20.,vec3(.333)),fl=ns(hs*vec2(3.5,2.)+up*2.)*.6+ns(hs*vec2(8.,4.)+up*4.+7.)*.4;
  float t=clamp(.42+(l-.5)*uSmear.y+(fl-.5)*.75+smoothstep(.25,.75,rim)*.3,0.,1.);if(uWood>.5)t=floor(t*5.+.5)/5.;
  vec3 ht=mix(vec3(.24,.10,.03),vec3(.886,.52,.16),smoothstep(.1,.6,t));ht=mix(ht,vec3(.98,.86,.56),smoothstep(.6,1.,t));
  ht+=(h2(floor(s/1.5)+floor(uT*20.)*5.)-.5)*.2;ht*=.93+.07*sin(s.y*1.6);
  col=mix(col,ht,smoothstep(0.,.75,uBlind));
 }
 gl_FragColor=vec4(col,1.);}`,
  }),
);
post.frustumCulled = false;
const pS = new T.Scene();
pS.add(post);
const pC = new T.Camera();

// the same paint with a uniform or two of its own, such as how well it hides. Everything else about it stays shared
const own = (m, more) => {
  // copied without its uniforms, or the shared ones would be copied too
  const { uniforms } = m;
  m.uniforms = {};
  const c = m.clone();
  m.uniforms = uniforms;
  c.uniforms = { ...uniforms, ...more };
  return c;
};

export {
  ARC,
  lampT,
  powerT,
  WASH,
  RUST,
  SIGNAL,
  C,
  FADE,
  FLAME,
  GREY,
  GRN,
  HEAD,
  OCHRE,
  PINK,
  R,
  SAND,
  SUN,
  TINT,
  TINTS,
  U,
  VIOLET,
  cam,
  own,
  ink,
  pC,
  pS,
  post,
  rt,
  roadT,
  scene,
  sea,
  sky,
  sundown,
  bob,
  waveH,
};
