// Which way the world is drawn. Everything is a woodblock print, but Sydney Harbour can also be drawn in wash ink.
import { $ } from './core.js';
import { U, WASH, cam, post } from './ink.js';
import { S } from './state.js';

const KEY = 'sumi-mech-drawn';
let ink = false;
try {
  ink = localStorage.getItem(KEY) === 'ink';
} catch {}

const paint = () => {
  for (const b of document.querySelectorAll('[data-drawn]'))
    b.setAttribute('aria-pressed', (b.dataset.drawn === 'ink') === ink);
  // the button says what you get when you press it
  $('look').firstChild.data = ink ? 'Woodblock' : 'Wash ink';
};
// `ahead`: chosen on the map, before the harbour is loaded
const setLook = (v = !ink, ahead = false) => {
  if (!WASH && !ahead) return;
  ink = v;
  try {
    localStorage.setItem(KEY, ink ? 'ink' : 'wood');
  } catch {}
  paint();
};
$('look').hidden = !WASH;
$('look').onclick = () => {
  $('look').blur();
  setLook();
};
for (const b of document.querySelectorAll('[data-drawn]'))
  b.onclick = () => setLook(b.dataset.drawn === 'ink', true);
paint();

// before every picture. The bay is a print wherever it is
let was = null;
const look = () => {
  cam.updateMatrixWorld();
  U.uWood.value = +!(ink && WASH && S.mode !== 'bay');
  const e = cam.matrixWorld.elements,
    now = [Math.atan2(e[8], e[10]), Math.asin(Math.max(-1, Math.min(1, -e[9])))];
  if (was) {
    // the grain of the wood turns with the view: dots to a radian in the middle of a picture 900 high
    const k = 450 / Math.tan((cam.fov * Math.PI) / 360),
      d = now[0] - was[0],
      t = post.material.uniforms.uTurn.value;
    t.x -= Math.atan2(Math.sin(d), Math.cos(d)) * Math.cos(now[1]) * k;
    t.y += (now[1] - was[1]) * k;
  }
  was = now;
};

export { look, setLook };
