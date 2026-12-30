// Shadows thrown by the sun, or by the moon. The scene is drawn twice more from there, for depth only: once sharply around you, and
// once coarsely for everything further off, which is redrawn less often. ink() and the sea look the result up.
import * as T from 'three';
import { SHADOW } from './balance.js';
import { V } from './core.js';
import { MAP } from './maps.js';
import { R, U, cam, scene, sea, sky as dome } from './ink.js';
import { S, game } from './state.js';
import { lamp } from './weather.js';

const size = matchMedia('(pointer:coarse)').matches ? SHADOW.phone : SHADOW.dots,
  // both maps side by side in one picture
  rt = new T.WebGLRenderTarget(MAP.under ? 1 : size * 2, MAP.under ? 1 : size, { depthBuffer: true }),
  M = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }),
  eye = [0, 1].map(() => new T.OrthographicCamera()),
  reach = [SHADOW.near, SHADOW.far],
  half = new T.Matrix4().makeTranslation(0.5, 0.5, 0.5).multiply(new T.Matrix4().makeScale(0.5, 0.5, 0.5));
rt.depthTexture = new T.DepthTexture(rt.width, rt.height, T.UnsignedIntType);
rt.depthTexture.compareFunction = T.LessEqualCompare;
rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.LinearFilter;
rt.scissorTest = true;
// it has to be there before anything looks shadows up, even with none to throw. Without it the graphics card refuses to
// draw ground, trees and mechs at all, in any game that starts at night, in rain or in fog
R.setRenderTarget(rt);
R.clear();
R.setRenderTarget(null);

// towards the sun or moon, but higher than it stands in the sky: see SHADOW
const to = V(0, 1, 0),
  side = V(1, 0, 0),
  up = V(0, 0, 1);
let facing = null,
  n = 0;
const face = (s, high) => {
  if (facing === s) return;
  facing = s;
  const k = (high * Math.PI) / 180,
    h = Math.hypot(s.x, s.z);
  to.set((s.x / h) * Math.cos(k), Math.sin(k), (s.z / h) * Math.cos(k));
  side.set(0, 1, 0).cross(to).normalize();
  up.copy(to).cross(side);
  U.uShD.value.copy(to);
  // both maps are drawn again
  n = 0;
};
U.uShMap.value = rt.depthTexture;
U.uShR.value.set((reach[0] * 2) / size, (reach[1] * 2) / size, 1 / size);

// left out on a device that is struggling: see render.js
const SH = { off: false };
const drop = () => {
  const had = strength() > 0;
  SH.off ||= had;
  return had;
};
// how strong they are now. The bay has its own lamps
const strength = () => (SH.off || S.mode === 'bay' ? 0 : lamp().k);

// smoke, fire, light and marks on the ground throw none
const NONE = ['SOFT', 'PUFF', 'WISP', 'BURN', 'GLOW', 'SCORCH', 'SHAFT', 'HOLD'];
const sort = o => {
  if (o.casts !== undefined) return;
  const d = o.material?.defines;
  o.casts =
    !!o.isMesh && o !== sea && o !== dome && !o.small && !!d && 'MODE' in d && !NONE.some(k => k in d);
  if (o.casts) o.layers.enable(1);
};
const mid = V(0, 0, 0),
  ahead = V(0, 0, 0);
const aimAt = i => {
  const r = reach[i],
    c = eye[i],
    dot = (r * 2) / size;
  mid.copy(cam.position).addScaledVector(ahead, r * SHADOW.ahead);
  // moved a whole dot at a time, or every edge would crawl as you walk
  const a = Math.round(mid.dot(side) / dot) * dot,
    b = Math.round(mid.dot(up) / dot) * dot,
    d = mid.dot(to);
  mid.copy(side).multiplyScalar(a).addScaledVector(up, b).addScaledVector(to, d);
  c.position.copy(mid).addScaledVector(to, SHADOW.deep / 2);
  c.up.copy(up);
  c.lookAt(mid);
  c.left = c.bottom = -r;
  c.right = c.top = r;
  c.near = 1;
  c.far = SHADOW.deep;
  c.layers.set(1);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  U.uShM.value[i].copy(half).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  rt.viewport.set(i * size, 0, size, size);
  rt.scissor.copy(rt.viewport);
  R.setRenderTarget(rt);
  R.render(scene, c);
};
// before every picture of the field
const shadows = () => {
  const k = U.uView.value ? 0 : strength();
  U.uShade.value = k;
  // mechs stand on a dark disc only where nothing else shows where they stand
  game.shaded = k > 0.3;
  if (k < 0.01) return void (n = 0);
  const { from, high } = lamp();
  face(from, high);
  scene.traverse(sort);
  // from the cockpit your own mech isn't drawn, but it still throws a shadow
  const { torso, hip, alive } = game.me,
    shy = alive ? [...torso.children, ...hip.children].filter(o => !o.visible) : [];
  shy.forEach(o => (o.visible = true));
  ahead.set(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize();
  scene.overrideMaterial = M;
  aimAt(0);
  if (n++ % SHADOW.every === 0) aimAt(1);
  scene.overrideMaterial = null;
  shy.forEach(o => (o.visible = false));
};

export { SH, drop, shadows };
