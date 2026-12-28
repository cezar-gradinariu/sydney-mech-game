// Canvas size, drawing, and lowering resolution when a device struggles.
import { S, game } from './state.js';
import { R, cam, pC, pS, post, rt, scene } from './ink.js';
import { bay } from './bay.js';
import { step } from './loop.js';
import { look } from './look.js';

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
  R.setRenderTarget(rt);
  R.render(S.mode === 'bay' ? bay : scene, cam);
  R.setRenderTarget(null);
  R.render(pS, pC);
};
let last = 0,
  ema = 16,
  cool = 60;
function loop(t) {
  requestAnimationFrame(loop);
  if (window.__stop) return;
  const raw = t - last;
  last = t;
  const dt = Math.min(0.05, raw / 1000 || 0.016);
  if (!game.paused) step(dt);
  draw();
  if (raw < 250) {
    ema = ema * 0.95 + raw * 0.05;
    game.smooth = ema < 22;
    if (--cool < 0) {
      if (ema > 27 && q > 0.6) {
        q = Math.max(0.6, q * 0.82);
        size();
        cool = 90;
      } else cool = 30;
    }
  }
}

export { draw, loop };
