// Photo mode: from the pause, the fight stands still and a camera flies free. What it takes is a print, with a margin of
// paper, a title and a red seal, saved as a picture. The numbers are PHOTO in balance.js.
import { $, V, clamp, dicer } from './core.js';
import { PHOTO } from './balance.js';
import { S, game } from './state.js';
import { R, cam, sea, sky } from './ink.js';
import { G, roof, terrain } from './geography.js';
import { MAP } from './maps.js';
import { cock } from './cockpit.js';
import { C } from './company.js';
import { draw } from './render.js';
import { ac } from './sound.js';

const photo = { on: false },
  held = {},
  way = V(0, 0, 0),
  KEYS = { KeyW: 'w', KeyS: 's', KeyA: 'a', KeyD: 'd', KeyE: 'up', Space: 'up', KeyQ: 'down', KeyC: 'down' };
let yaw = 0,
  tip = 0,
  was = null,
  grip = null;
const aimCam = () => {
  cam.rotation.set(tip, yaw, 0, 'YXZ');
  cam.updateMatrixWorld();
};
// never into the ground, through the roof, or so far off that it would find the enemy for you
const keepIn = () => {
  const p = cam.position,
    q = game.pos,
    d = Math.hypot(p.x - q.x, p.z - q.z),
    k = d > PHOTO.far ? PHOTO.far / d : 1;
  p.x = q.x + (p.x - q.x) * k;
  p.z = q.z + (p.z - q.z) * k;
  const low = Math.max(G.sea, terrain(p.x, p.z)) + PHOTO.low;
  p.y = clamp(p.y, low, Math.max(low, Math.min(low + PHOTO.high, roof(p.x, p.z) - PHOTO.low)));
};
const settle = () => {
  keepIn();
  aimCam();
  sea.position.set(cam.position.x, G.sea, cam.position.z);
  sky.position.copy(cam.position);
};
const open = () => {
  if (photo.on || S.mode !== 'play' || !game.paused) return;
  photo.on = true;
  const { torso, hip } = game.me;
  was = {
    p: cam.position.clone(),
    q: cam.quaternion.clone(),
    order: cam.rotation.order,
    fov: cam.fov,
    zoom: cam.zoom,
    cock: cock.visible,
    // from the cockpit your own mech isn't drawn
    seen: [...torso.children, ...hip.children].map(o => [o, o.visible]),
  };
  if (cock.visible) for (const [o] of was.seen) o.visible = true;
  cock.visible = false;
  document.body.classList.add('photo');
  $('shot').hidden = false;
  $('shots').textContent = '';
  $('shotn').value = title();
  const e = game.pos,
    a = game.me.yaw + (game.me.ty ?? 0) + PHOTO.from[0];
  cam.zoom = 1;
  cam.updateProjectionMatrix();
  cam.position.set(e.x + Math.sin(a) * PHOTO.from[1], e.y + PHOTO.from[2], e.z + Math.cos(a) * PHOTO.from[1]);
  cam.up.set(0, 1, 0);
  cam.lookAt(e.x, e.y + PHOTO.from[3], e.z);
  cam.rotation.reorder('YXZ');
  yaw = cam.rotation.y;
  tip = cam.rotation.x;
  settle();
};
const close = () => {
  if (!photo.on) return;
  photo.on = false;
  for (const k in held) held[k] = 0;
  grip = null;
  for (const [o, v] of was.seen) o.visible = v;
  cock.visible = was.cock;
  cam.rotation.order = was.order;
  cam.position.copy(was.p);
  cam.quaternion.copy(was.q);
  cam.fov = was.fov;
  cam.zoom = was.zoom;
  cam.updateProjectionMatrix();
  sea.position.set(cam.position.x, G.sea, cam.position.z);
  sky.position.copy(cam.position);
  document.body.classList.remove('photo');
  $('shot').hidden = true;
  $('photo').focus({ preventScroll: true });
};
const photoStep = dt => {
  if (!photo.on) return;
  const v = PHOTO.speed * (held.fast ? PHOTO.fast : 1) * dt;
  way
    .set((held.d ? 1 : 0) - (held.a ? 1 : 0), 0, (held.s ? 1 : 0) - (held.w ? 1 : 0))
    .applyQuaternion(cam.quaternion);
  way.y += (held.up ? 1 : 0) - (held.down ? 1 : 0);
  if (way.lengthSq() > 0) cam.position.addScaledVector(way.normalize(), v);
  settle();
};

/* ---------- the print ---------- */
const title = () => `${game.me.K.name}, ${MAP.n}${C.on && C.d ? `, day ${C.d.day}` : ''}`;
// pressed by hand, so its edge isn't quite straight and the ink doesn't reach everywhere. No writing on it: your mech
const seal = (c, x, y, s) => {
  c.save();
  c.translate(x, y);
  c.rotate(-0.03);
  c.fillStyle = PHOTO.red;
  c.beginPath();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2,
      k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.85,
      r = (s / 2) * k * (1 + Math.sin(i * 7.3) * 0.018);
    c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  const d = document.querySelector(`#i-${game.me.kind} path`)?.getAttribute('d');
  if (d) {
    c.scale(s / 66, s / 66);
    c.translate(-24, -30);
    c.fillStyle = PHOTO.paper;
    c.fill(new Path2D(d));
  }
  c.restore();
};
// a sheet of paper with the picture on it
const print = (name = title()) => {
  draw();
  const from = R.domElement,
    w = from.width,
    h = from.height,
    m = Math.round(Math.min(w, h) * PHOTO.edge),
    foot = Math.round(m * PHOTO.foot),
    o = document.createElement('canvas'),
    c = o.getContext('2d');
  o.width = w + m * 2;
  o.height = h + m + foot;
  c.fillStyle = PHOTO.paper;
  c.fillRect(0, 0, o.width, o.height);
  // fibres, the same on every print
  const any = dicer(260);
  c.strokeStyle = '#8b826c';
  c.lineWidth = Math.max(1, h / 900);
  for (let i = 0; i < 260; i++) {
    const x = any() * o.width,
      y = any() * o.height,
      a = any() * 6.3,
      l = m * (0.1 + any() * 0.25);
    c.globalAlpha = 0.05 + any() * 0.09;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(
      x + Math.cos(a) * l,
      y + Math.sin(a) * l,
      x + Math.cos(a + 0.6) * l * 1.6,
      y + Math.sin(a) * l,
    );
    c.stroke();
  }
  c.globalAlpha = 1;
  c.drawImage(from, m, m);
  c.strokeStyle = PHOTO.line;
  c.lineWidth = Math.max(2, h / 320);
  c.strokeRect(m, m, w, h);
  const s = foot * 0.62,
    y = m + h + foot / 2;
  seal(c, m + w - s / 2, y, s);
  c.fillStyle = PHOTO.line;
  c.textBaseline = 'middle';
  let px = foot * 0.36;
  const font = () => (c.font = `${px}px ${getComputedStyle(document.body).fontFamily}`);
  font();
  // a long title is set smaller
  const room = w - s * 1.6,
    wide = c.measureText(name).width;
  if (wide > room) ((px *= room / wide), font());
  c.fillText(name, m, y);
  return o;
};
const save = () => {
  const name = $('shotn').value.trim() || title(),
    file = `sumi-mech-${
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'print'
    }.png`;
  print(name).toBlob(b => {
    if (!b) return ($('shots').textContent = 'That didn’t come out. Try again.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = file;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    $('shots').textContent = 'Saved to your downloads.';
  }, 'image/png');
};

/* ---------- the camera in your hands ---------- */
for (const type of ['keydown', 'keyup'])
  addEventListener(
    type,
    e => {
      if (!photo.on) return;
      const writes = e.target === $('shotn');
      if (e.code === 'Escape' || (e.code === 'KeyP' && !writes)) {
        e.stopImmediatePropagation();
        e.preventDefault();
        if (type === 'keydown') close();
        return;
      }
      if (writes || e.metaKey || e.ctrlKey) return e.stopPropagation();
      const down = type === 'keydown',
        k = KEYS[e.code];
      if (k && !(e.target.tagName === 'BUTTON' && e.code === 'Space')) {
        held[k] = +down;
        e.preventDefault();
      }
      if (/^Shift/.test(e.code)) held.fast = +down;
      if (down && /^Arrow/.test(e.code)) {
        yaw += { ArrowLeft: 0.06, ArrowRight: -0.06 }[e.code] ?? 0;
        tip = clamp(tip + ({ ArrowUp: 0.05, ArrowDown: -0.05 }[e.code] ?? 0), -1.5, 1.5);
        e.preventDefault();
      }
      if (down && e.code === 'Enter' && e.target.tagName !== 'BUTTON') save();
      e.stopPropagation();
    },
    // in front of everybody else who listens for keys, but for keys.js, which has the last word on what they mean
    true,
  );
const cv = $('c');
cv.addEventListener(
  'pointerdown',
  e => {
    if (!photo.on) return;
    e.stopImmediatePropagation();
    document.activeElement?.blur();
    grip = [e.pointerId, e.clientX, e.clientY];
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
  },
  true,
);
addEventListener('pointermove', e => {
  if (!photo.on || grip?.[0] !== e.pointerId) return;
  const k = (cam.fov * Math.PI) / 180 / innerHeight;
  yaw += (e.clientX - grip[1]) * k;
  tip = clamp(tip + (e.clientY - grip[2]) * k, -1.5, 1.5);
  grip = [e.pointerId, e.clientX, e.clientY];
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => (grip = null));
addEventListener(
  'wheel',
  e => {
    if (!photo.on) return;
    cam.fov = clamp(cam.fov * Math.exp(e.deltaY * 0.0012), ...PHOTO.fov);
    cam.updateProjectionMatrix();
  },
  { passive: true },
);
addEventListener('resize', () => photo.on && settle());
$('photo').onclick = () => {
  $('photo').blur();
  open();
};
$('shotx').onclick = close;
$('shotgo').onclick = save;
// nothing of the fight is heard meanwhile
document.addEventListener('visibilitychange', () => photo.on && ac?.suspend());

export { close as closePhoto, open as openPhoto, photo, photoStep, print };
