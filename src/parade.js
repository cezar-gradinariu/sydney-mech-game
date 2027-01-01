// The mech on the card of the campaign's pages, alive: it goes through its moves as in the bay, without a sound, and
// turns when you drag it. It is drawn into the page's own picture, so the page may be painted anew around it.
import { $, clamp, mdev } from './core.js';
import { P, paceStep, paces } from './paces.js';
import { clear, eye, frame, live, room, stand } from './pictures.js';

// its picture, and the sky behind it
export const SIZE = [720, 430];
// whether it moves. Whoever asked for less movement starts it by hand
let going = !mdev,
  now = null;
const end = () => {
  if (!now) return;
  paces(false);
  clear(now.m);
  now = null;
};
const draw = dt => {
  const { m, c, sky, whole } = now,
    shown = now.disc ?? m.disc.visible;
  m.root.visible = true;
  m.disc.visible = shown;
  if (whole) paceStep(m, dt, now.yaw, true);
  else m.root.rotation.y = now.yaw;
  frame(eye, m, ...SIZE);
  const { c: from, w, h } = live(...SIZE, sky, eye, SIZE[1] / 384);
  c.getContext('2d').drawImage(from, 0, from.height - h, w, h, 0, 0, ...SIZE);
  // out of the room again, or it would be in the next picture taken there
  m.root.visible = m.disc.visible = false;
  now.disc = shown;
};
const step = t => {
  if (!now) return;
  // the page is gone, or the card
  if (!now.c.isConnected || $('base').hidden) return end();
  requestAnimationFrame(step);
  const dt = clamp((t - now.t) / 1000, 0, 0.05);
  now.t = t;
  if (going && now.whole) draw(dt);
  else if (now.stale) draw(0);
  now.stale = false;
};
const label = b => {
  b.textContent = '';
  b.classList.toggle('off', !going);
  b.title = going ? 'Stop it moving' : 'Let it move';
  b.setAttribute('aria-label', b.title);
};
// e: where it goes. q: the mech, as stand() in pictures.js takes it. sky: what is behind it
const parade = (e, q, sky) => {
  const key = JSON.stringify([q.k, q.fit, q.hp, q.alive, q.marks]);
  if (now?.key !== key) {
    const { yaw = 0 } = now ?? {};
    end();
    const c = document.createElement('canvas');
    [c.width, c.height] = SIZE;
    now = {
      key,
      c,
      sky,
      yaw,
      t: performance.now(),
      m: stand(q),
      // one with something shot off stands still
      whole: q.alive !== false && Object.values(q.hp ?? {}).every(n => n > 0),
    };
    if (now.whole) paces(true, room);
    P.all = true;
    requestAnimationFrame(step);
  }
  const b = document.createElement('button');
  b.className = 'still';
  label(b);
  b.onclick = () => {
    going = !going;
    label(b);
  };
  e.replaceChildren(now.c, ...(now.whole ? [b] : []));
  draw(0);
  let from = null;
  e.onpointerdown = o => {
    if (o.button || o.target === b) return;
    from = { x: o.clientX, yaw: now.yaw };
    e.setPointerCapture(o.pointerId);
    e.classList.add('held');
  };
  e.onpointermove = o => {
    if (!from || !now) return;
    now.yaw = from.yaw + (o.clientX - from.x) * 0.012;
    now.stale = true;
  };
  e.onpointerup = e.onpointercancel = () => {
    from = null;
    e.classList.remove('held');
  };
};

export { parade };
