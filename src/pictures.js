// Small pictures of mechs, in the state they are in: for the report after a fight and the campaign's pages. Each is built, beaten up, drawn with
// the same ink as the world, and taken apart again.
import * as T from 'three';
import { V } from './core.js';
import { KIND, SEC } from './balance.js';
import { R, U, own, pC, pS, post, scene, sundown } from './ink.js';
import { FL, free, mats, mk, pose, tg } from './mechs.js';
import { boxG, mesh } from './geometry.js';
import { HG, inside } from './hangar.js';
import { fitted } from './squad.js';
import { dress } from './scars.js';
import { coatKey } from './paint.js';

const room = new T.Scene(),
  eye = new T.PerspectiveCamera(24, 1, 0.6, 9000);
// bare paper behind it, marked as nothing at all, so the outline goes all the way round
const paper = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    blending: T.NoBlending,
    // sky: something printed behind it, drawn by hand
    uniforms: { cP: U.cP, sky: { value: null }, uSky: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:
      'varying vec2 v;uniform vec3 cP;uniform sampler2D sky;uniform float uSky;void main(){gl_FragColor=vec4(uSky>.5?texture2D(sky,v).rgb:cP,.02);}',
  }),
);
paper.frustumCulled = false;
paper.renderOrder = -1;
room.add(paper);
let film = null;
// two sheets as big as the picture: the scene, and the scene in ink
const sheets = (w, h) => {
  film ??= {
    raw: new T.WebGLRenderTarget(4, 4, {
      samples: 4,
      depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
      colorSpace: T.LinearSRGBColorSpace,
    }),
    out: new T.WebGLRenderTarget(4, 4, { colorSpace: T.LinearSRGBColorSpace }),
  };
  film.raw.setSize(w, h);
  film.out.setSize(w, h);
  return film;
};
// whatever the weather and the hour, pictures are taken on a clear day, and always as prints
const DAY = {
  uNight: 0,
  uDusk: 0,
  uView: 0,
  uRain: 0,
  uWet: 0,
  uMurk: 0,
  uHold: 0,
  uBlind: 0,
  uWood: 1,
  // fog brings it down, and then there would be haze all over them
  uFar: U.uFar.value,
  uSun: U.uSun.value.clone(),
};
// `sky`: a canvas to print behind it, instead of bare paper
const shoot = (w, h, sky, at = eye, line = h / 384) => {
  const { raw, out } = sheets(w, h),
    q = post.material.uniforms,
    was = Object.fromEntries(Object.keys(DAY).map(k => [k, U[k].value])),
    [blast, show] = [U.uBlast.value.w, U.uShow.value.w],
    warm = q.uWarm.value,
    sheet = [q.tC.value, q.tD.value, q.uS.value, q.uR.value.clone()],
    back = R.getRenderTarget(),
    px = new Uint8Array(w * h * 4);
  for (const k in DAY) U[k].value = DAY[k];
  const low = sundown(0);
  const behind = paper.material.uniforms;
  if (sky) behind.sky.value = new T.CanvasTexture(sky);
  behind.uSky.value = +!!sky;
  U.uBlast.value.w = U.uShow.value.w = q.uWarm.value = 0;
  try {
    R.setRenderTarget(raw);
    R.render(room, at);
    q.tC.value = raw.texture;
    q.tD.value = raw.depthTexture;
    q.uR.value.set(w, h);
    q.uS.value = line;
    R.setRenderTarget(out);
    R.render(pS, pC);
    R.readRenderTargetPixels(out, 0, 0, w, h, px);
  } finally {
    for (const k in was) U[k].value = was[k];
    sundown(low);
    q.uWarm.value = warm;
    U.uBlast.value.w = blast;
    U.uShow.value.w = show;
    [q.tC.value, q.tD.value, q.uS.value] = sheet;
    q.uR.value.copy(sheet[3]);
    R.setRenderTarget(back);
    behind.sky.value?.dispose();
    behind.sky.value = null;
    behind.uSky.value = 0;
  }
  const c = document.createElement('canvas'),
    x = c.getContext('2d'),
    d = x.createImageData((c.width = w), (c.height = h));
  // the first row is the bottom one
  for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255;
  x.putImageData(d, 0, 0);
  return c;
};

/* ---------- what a fight does to a mech ---------- */
const ember = FL('#e2932f', 0.5, 0.65, 0.95, 0.15);
// bent rods and a hanging cable where something came off
const stump = (at, par, size = 1, way = 0) => {
  const g = new T.Group();
  g.position.set(...at);
  g.rotation.z = way;
  g.scale.setScalar(size);
  par.add(g);
  mesh(tg(1.5, 1.2, 1.7, 0.6, 0.7), mats.frame, [0, 0, 0], 0.3, null, g);
  for (const [x, z, a, b, l] of [
    [-0.45, -0.4, 0.5, 0.3, 1.9],
    [0.4, 0.3, -0.35, -0.4, 1.4],
    [0.1, -0.6, 0.15, 0.7, 1.6],
    [-0.2, 0.5, 0.7, -0.5, 1.1],
  ]) {
    const o = mesh(new T.CylinderGeometry(0.1, 0.17, l, 5), mats.frame, [x, l / 2, z], 0, null, g);
    o.rotation.set(b, 0, a);
  }
  mesh(new T.IcosahedronGeometry(0.42, 0), ember, [0.1, 0.45, -0.5], 0, null, g);
};
// which section each piece of it belongs to
const areas = m => {
  const of = new Map([
    [m.arms.LA.g, 'LA'],
    [m.arms.RA.g, 'RA'],
    [m.side[-1], 'LT'],
    [m.side[1], 'RT'],
    [m.headg, 'HD'],
    ...m.legs.flatMap(l => (m.spine ? l.six.map(q => [q.c, l.key]) : [[l.h, l.key]])),
  ]);
  return o => {
    for (let q = o; q; q = q.parent) if (of.has(q)) return of.get(q);
    return [mats.glass, mats.pane].includes(o.material) ? 'HD' : 'CT';
  };
};
const batter = (m, hp) => {
  const where = areas(m),
    paints = new Map(),
    gone = s => hp[s] <= 0;
  m.root.traverse(o => {
    if (!o.isMesh) return;
    const s = where(o),
      // what is left of a section shows, and a wreck is black all over
      burn = Math.max(gone('CT') ? 0.8 : 0, Math.min(1, (1 - hp[s]) * 1.05)),
      bones = o.material === mats.frame;
    // the armour is off a section that is gone, and what carried it is still there
    if (gone(s) && !bones && s !== 'CT' && s !== 'HD') o.visible = false;
    if (burn < 0.04) return;
    const key = `${o.material.uuid}${s}`;
    if (!paints.has(key)) paints.set(key, own(o.material, { uBurn: { value: burn } }));
    o.material = paints.get(key);
  });
  for (const [s, side, W] of [
    ['LA', -1, 3.35],
    ['RA', 1, 3.35],
  ])
    if (gone(s)) {
      m.arms[s].g.visible = false;
      stump(m.stumps?.[s] ?? [side * W * m.K.w, 2.6, 0], m.torso, 0.9, side * -1.4);
    }
  for (const [s, side] of [
    ['LT', -1],
    ['RT', 1],
  ])
    if (gone(s)) {
      if (m.pods[s]) m.pods[s].g.visible = false;
      stump(m.stumps?.[s] ?? [side * 1.9 * m.K.w, 1.9, -0.3], m.torso, 1.25, side * -0.5);
    }
  for (const l of m.legs)
    if (gone(l.key)) {
      // from each joint to the next
      for (const chain of l.six?.map(q => q.chain ?? [q.c, q.f.parent, q.sh]) ?? [[l.h, l.kn, l.sh, l.an]])
        for (let i = 1; i < chain.length; i++) {
          const to = chain[i].position,
            o = mesh(
              new T.CylinderGeometry(0.24, 0.3, to.length(), 6),
              mats.frame,
              null,
              0,
              null,
              chain[i - 1],
            );
          o.position.copy(to).multiplyScalar(0.5);
          o.quaternion.setFromUnitVectors(V(0, -1, 0), to.clone().normalize());
        }
    }
  if (gone('HD')) m.headg.visible = false;
  // a lame leg gives way, and a dead machine sinks to its knees
  if (m.spine) {
    if (gone('CT')) m.spine.fell = 1;
  } else if (gone('CT')) {
    m.land = 3.2;
    m.torso.rotation.x = -0.42;
  } else if (gone('LL') || gone('RL')) m.land = 0.9;
};
const kept = new Map();
// one mech as it is, standing in the room. The room has to be cleared of it afterwards. foe: one of the enemy's, with
// which of its fits
const stand = ({ k, f, fit, foe, hp, alive, marks }) => {
  const m =
    foe == null
      ? fitted({ k, f, fit }, q => mk(q, { ...HG.lo[q] }, false, { ...HG.ar[q] }, structuredClone(inside(q))))
      : mk(k, KIND[k].fits[foe]);
  scene.remove(m.root, m.disc);
  room.add(m.root, m.disc);
  const left = alive ? hp : { ...hp, CT: 0 },
    all = Object.fromEntries(SEC.map(s => [s, left[s] ?? 1]));
  m.act ??= {};
  m.ty = 0.16;
  m.pitch = -0.04;
  for (const s of SEC) m.hp[s] = m.max[s] * all[s];
  dress(m, marks);
  batter(m, all);
  pose(m, 0);
  if (all.CT <= 0) {
    m.torso.rotation.z = 0.13;
    for (const a in m.arms) m.arms[a].e.rotation.x = -0.7;
  } else if (all.LL <= 0 || all.RL <= 0) m.root.rotation.z = all.LL <= 0 ? -0.06 : 0.06;
  m.disc.visible = true;
  return m;
};
const clear = m => {
  room.remove(m.root, m.disc);
  free(m);
  m.root.traverse(o => o.isMesh && o.geometry !== boxG && o.geometry.dispose());
};
// all from the same distance, so a big one is big. The small ones come a little nearer, to be seen at all
const frame = (at, m, w, h) => {
  const near = 0.36 + 0.68 * m.K.sc;
  at.aspect = w / h;
  at.position.set(-17 * near, 13 * near, -37 * near);
  at.lookAt(0, 6.6 * near, 0);
  at.updateProjectionMatrix();
};
// a canvas of one mech, as `roster` in squad.js describes it
const picture = (q, w = 480, h = 384, sky) => {
  const key = JSON.stringify([coatKey(), q.k, q.fit, q.hp, q.alive, q.marks, w, h, !!sky]);
  if (kept.has(key)) return kept.get(key);
  const m = stand(q);
  frame(eye, m, w, h);
  let c;
  try {
    c = shoot(w, h, sky);
  } finally {
    clear(m);
  }
  if (kept.size > 47) kept.delete(kept.keys().next().value);
  kept.set(key, c);
  return c;
};

// the same picture with nothing behind it, sharp. It is drawn on black and on white, and what differs is what can be seen
// through
const bare = (w, h, at, line) => {
  const over = c => {
      const k = document.createElement('canvas'),
        x = k.getContext('2d');
      k.width = w;
      k.height = h;
      x.fillStyle = c;
      x.fillRect(0, 0, w, h);
      return shoot(w, h, k, at, line).getContext('2d').getImageData(0, 0, w, h);
    },
    dark = over('#000'),
    pale = over('#fff'),
    d = dark.data,
    c = document.createElement('canvas');
  for (let i = 0; i < d.length; i += 4)
    d[i + 3] = 255 * Math.max(0, Math.min(1, (1 - (pale.data[i + 1] - d[i + 1]) / 255 - 0.3) / 0.6));
  c.width = w;
  c.height = h;
  c.getContext('2d').putImageData(dark, 0, 0);
  return c;
};
// one mech by itself, to stand on the page. All are drawn to one scale, so a heavy one is as much larger as it is
const alone = (q, w, h) => {
  const key = JSON.stringify(['alone', coatKey(), q.k, q.f, q.foe, q.fit, q.hp, q.alive, q.marks, w, h]);
  if (kept.has(key)) return kept.get(key);
  const m = stand(q);
  m.disc.visible = false;
  eye.aspect = w / h;
  eye.position.set(-21, 16, -45.5);
  eye.lookAt(0, 8.6, 0);
  eye.updateProjectionMatrix();
  let c;
  try {
    c = bare(w, h, eye, h / 300);
  } finally {
    clear(m);
  }
  if (kept.size > 47) kept.delete(kept.keys().next().value);
  kept.set(key, c);
  return c;
};

// the same, straight from the graphics card, quick enough to turn a thing by
// hand. It is drawn on black and on white, and what differs is what can be seen through. Gives the canvas it is on, and
// how much of it: the picture is in the lower left corner, and gone at the next frame
const plain = c => {
  const k = document.createElement('canvas');
  k.width = k.height = 1;
  const x = k.getContext('2d');
  x.fillStyle = c;
  x.fillRect(0, 0, 1, 1);
  return new T.CanvasTexture(k);
};
let cut = null;
// sky: a canvas to print behind it, and then nothing is see-through
const quick = (w, h, at, line, sky) => {
  const full = R.getDrawingBufferSize(new T.Vector2()),
    k = Math.min(1, full.x / w, full.y / h);
  w = Math.floor(w * k);
  h = Math.floor(h * k);
  const { raw, out } = sheets(w, h),
    q = post.material.uniforms,
    behind = paper.material.uniforms;
  cut ??= {
    black: plain('#000'),
    white: plain('#fff'),
    other: new T.WebGLRenderTarget(4, 4, { colorSpace: T.LinearSRGBColorSpace }),
    scene: new T.Scene(),
    m: new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        blending: T.NoBlending,
        uniforms: { a: { value: null }, b: { value: null } },
        vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:
          'varying vec2 v;uniform sampler2D a,b;void main(){vec3 p=texture2D(a,v).rgb;float t=clamp((1.-(texture2D(b,v).g-p.g)-.3)/.6,0.,1.);gl_FragColor=vec4(p*t,t);}',
      }),
    ),
  };
  cut.m.frustumCulled = false;
  cut.scene.add(cut.m);
  cut.other.setSize(w, h);
  const was = Object.fromEntries(Object.keys(DAY).map(k => [k, U[k].value])),
    [blast, show] = [U.uBlast.value.w, U.uShow.value.w],
    warm = q.uWarm.value,
    sheet = [q.tC.value, q.tD.value, q.uS.value, q.uR.value.clone()],
    back = R.getRenderTarget(),
    port = R.getViewport(new T.Vector4()),
    ratio = R.getPixelRatio();
  for (const k in DAY) U[k].value = DAY[k];
  const low = sundown(0);
  U.uBlast.value.w = U.uShow.value.w = q.uWarm.value = 0;
  behind.uSky.value = 1;
  if (sky && cut.of !== sky) {
    cut.sky?.dispose();
    Object.assign(cut, { of: sky, sky: new T.CanvasTexture(sky) });
  }
  try {
    for (const [back, to] of sky
      ? [[cut.sky, out]]
      : [
          [cut.black, out],
          [cut.white, cut.other],
        ]) {
      behind.sky.value = back;
      R.setRenderTarget(raw);
      R.render(room, at);
      q.tC.value = raw.texture;
      q.tD.value = raw.depthTexture;
      q.uR.value.set(w, h);
      q.uS.value = line * k;
      R.setRenderTarget(to);
      R.render(pS, pC);
    }
    cut.m.material.uniforms.a.value = out.texture;
    // the same twice: nothing differs, so all of it is there
    cut.m.material.uniforms.b.value = (sky ? out : cut.other).texture;
    R.setRenderTarget(null);
    R.setViewport(0, 0, w / ratio, h / ratio);
    R.render(cut.scene, pC);
  } finally {
    for (const k in was) U[k].value = was[k];
    sundown(low);
    q.uWarm.value = warm;
    U.uBlast.value.w = blast;
    U.uShow.value.w = show;
    [q.tC.value, q.tD.value, q.uS.value] = sheet;
    q.uR.value.copy(sheet[3]);
    R.setRenderTarget(back);
    R.setViewport(port);
    behind.sky.value = null;
    behind.uSky.value = 0;
  }
  return { c: R.domElement, w, h };
};

const live = (w, h, sky, at, line) => quick(w, h, at, line, sky);

export { alone, bare, eye, frame, live, quick, clear, picture, room, shoot, stand };
