// Canvas size, drawing, and lowering resolution when a device struggles.
import { $ } from './core.js';
import { S, game } from './state.js';
import { R, U, cam, pC, pS, post, rt, scene } from './ink.js';
import { bay } from './bay.js';
import { step } from './loop.js';
import { look } from './look.js';
import { padStep } from './keys.js';
import { asked } from './mercy.js';
import { photoStep } from './photo.js';
import { drop, shadows } from './shadows.js';
import { showHomes } from './city.js';
import { showTrees } from './trees.js';
import { showStreets } from './streets.js';
import { reflect, underfoot } from './underfoot.js';

let q = Math.min(devicePixelRatio || 1, 1.5);
const size = () => {
  R.setPixelRatio(q);
  R.setSize(innerWidth, innerHeight, false);
  const w = Math.max(2, (innerWidth * q) | 0),
    h = Math.max(2, (innerHeight * q) | 0);
  rt.setSize(w, h);
  post.material.uniforms.uR.value.set(w, h);
  post.material.uniforms.uS.value = Math.max(q, h / 900);
  cam.aspect = innerWidth / innerHeight;
  cam.fov = cam.aspect < 1 ? 78 : 64;
  cam.updateProjectionMatrix();
};
addEventListener('resize', size);
size();
const draw = () => {
  look();
  showHomes(cam.position, game.time);
  showTrees(cam.position);
  showStreets(cam.position);
  shadows();
  underfoot();
  reflect();
  R.setRenderTarget(rt);
  R.render(S.mode === 'bay' ? bay : scene, cam);
  // the bay and the pictures of mechs have a light of their own
  U.uShade.value = 0;
  R.setRenderTarget(null);
  U.uBack.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
  R.render(pS, pC);
};
let last = 0,
  ema = 16,
  cool = 60,
  drawn = 0,
  since = 0;
// pictures in the last half second, under the map
const count = t => {
  drawn++;
  if (t - since < 500) return;
  $('fps').textContent = `${Math.round((drawn * 1000) / (t - since))} FPS`;
  drawn = 0;
  since = t;
};
function loop(t) {
  requestAnimationFrame(loop);
  if (window.__stop) return;
  const raw = t - last;
  last = t;
  count(t);
  const dt = Math.min(0.05, raw / 1000 || 0.016);
  padStep(dt, asked());
  if (!game.paused) step(dt);
  photoStep(dt);
  draw();
  if (raw < 250) {
    ema = ema * 0.95 + raw * 0.05;
    game.smooth = ema < 22;
    if (--cool < 0) {
      if (ema > 27 && q > 0.6) {
        // coarser first, then without shadows, then coarser still
        if (!(q < 1 && drop())) {
          q = Math.max(0.6, q * 0.82);
          size();
        }
        cool = 90;
      } else cool = 30;
    }
  }
}

export { draw, loop };
