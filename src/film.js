// Short films, played in the place you have just fought over: your own mech, whoever you found there, and what they
// say to read. What is said and which shots there are is in the story (FILMS in paper.js), the numbers are FILM in balance.js,
// and docs/comic/faces.mjs --film draws the faces. A film never holds anything up: Esc ends it.
import * as T from 'three';
import { $, V, clamp, lerp, mdev } from './core.js';
import { FILM } from './balance.js';
import { STORY } from './paper.js';
import { MAP } from './maps.js';
import { S, game, mechs, ours } from './state.js';
import { U, cam } from './ink.js';
import { terrain, walled } from './geography.js';
import { cast, ground } from './collision.js';
import { clearTrees, trees } from './trees.js';
import { castaway, seat } from './props.js';
import { hush } from './radio.js';
import { clearUp } from './weather.js';

const art = k => `assets/film/${k}.webp`;
let F = null;

/* ---------- the stage ---------- */
// a = metres from whoever is met towards where your mech comes from, h = height above the ground they are on, b = to the side
const at = (a, h, b) => V(F.x + F.d[0] * a - F.d[1] * b, F.y + h, F.z + F.d[1] * a + F.d[0] * b);
// how much is in the way between two points: 0 when nothing is
const blocked = (p, q) => {
  const dir = q.clone().sub(p),
    l = dir.length(),
    h = cast(p, dir.normalize(), l);
  return h.hit ? 1 - h.t / l : 0;
};
// how many trees and fallen crowns there are within r metres
const leafy = (p, r) => trees.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < r).length;
// the way it comes from: open, fairly level, and nothing in front of the camera in any of the shots
const wayIn = () => {
  let best = null;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 6.283;
    F.d = [Math.sin(a), Math.cos(a)];
    let bad = 0;
    for (let l = 9; l <= FILM.from; l += 5) {
      const q = at(l, 0, 0);
      bad +=
        Math.abs(terrain(q.x, q.z) - F.y) / 10 +
        (walled(q.x, q.z) ? 5 : 0) +
        leafy(q, 7) * (l < 30 ? 1.5 : 0.5);
      if (Math.hypot(q.x, q.z) > MAP.edge) bad += 5;
    }
    for (const { away, see } of Object.values(SHOTS)) {
      if (away) continue;
      F.a = 35;
      const [p, q] = see(0.3);
      bad += 6 * blocked(p, q) + leafy(p, 9) * 2 + 4 * Math.max(0, terrain(p.x, p.z) + 1.5 - p.y);
    }
    if (!best || bad < best.bad) best = { bad, d: F.d };
  }
  return best.d;
};
// no standing tree hangs into a shot. Nobody sees them go, and the next fight has them back
const prune = () => {
  for (const { away, see } of Object.values(SHOTS)) {
    if (away) continue;
    const [p] = see(0.5);
    clearTrees(p.x, p.z, FILM.clear);
  }
  for (let l = 6; l < 50; l += 6) {
    const p = at(l, 0, 0);
    clearTrees(p.x, p.z, FILM.clear * 0.7);
  }
  for (let l = -20; l < 60; l += 8)
    clearTrees(F.out.x + F.out.d[0] * l, F.out.z + F.out.d[1] * l, FILM.clear * 0.7);
};
// and somewhere near to walk off into the sun
const wayOut = (x, z) => {
  const { x: sx, z: sz } = U.uSun.value,
    l = Math.hypot(sx, sz),
    d = [sx / l, sz / l];
  let best = null;
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i) * 26,
      X = x + Math.cos(a) * r,
      Z = z + Math.sin(a) * r,
      y = Math.max(0, terrain(X, Z));
    let bad = r / 300 + (walled(X, Z) ? 9 : 0);
    for (let l = -30; l < 160; l += 10) {
      const g = terrain(X + d[0] * l, Z + d[1] * l);
      bad += Math.max(0, Math.abs(g - y) - 1) / (l < 70 ? 8 : 20);
    }
    for (let l = -18; l < 60; l += 6) bad += leafy(V(X + d[0] * l, 0, Z + d[1] * l), 8);
    for (const b of [-7, 0, 7]) {
      const p = V(X - d[0] * 28 - d[1] * b, y + 6, Z - d[1] * 28 + d[0] * b);
      bad += 6 * blocked(p, V(p.x + d[0] * 220, y + 12, p.z + d[1] * 220));
    }
    if (!best || bad < best.bad) best = { bad, x: X, z: Z };
  }
  return { ...best, d };
};
const stand = (m, x, z, dx, dz) => {
  m.p.set(x, ground(x, z, 9), z);
  m.yaw = m.ly = m.ty = Math.atan2(-dx, -dz);
  m.pitch = 0;
};
// how far up its head is
const tall = () => F.tall;

/* ---------- the shots ---------- */
// each gives where to look from, where at, and how wide, k going from 0 to 1. walk: from and to where your mech goes
const SHOTS = {
  // out of the fog
  fog: {
    walk: () => [FILM.from, 52],
    see: k => [at(4 + 4 * k, 8, 17 - 2 * k), at(46, 9, -2), 42],
  },
  // past the camera, low down
  feet: {
    walk: () => [48, 26],
    see: k => [at(22, 2.2, 11), at(F.a - 1, lerp(3.5, tall() * 0.62, k), 0), 56],
  },
  // from behind whoever is waiting
  small: {
    walk: () => [F.stop + 9, F.stop],
    see: k => [at(-7.5 + k, 7.1, 3.1), at(F.stop, tall() * 0.52, -0.5), 54],
  },
  // up at your cockpit
  up: { see: k => [at(0.5 + k, 5.4, -5.5), at(F.stop, tall() * 0.82, -0.5), 50 - 3 * k] },
  // the same from the other side
  up2: { see: k => [at(-1.5 + k, 4.6, 7.5), at(F.stop, tall() * 0.8, 0.5), 50 - 3 * k] },
  // the face, in front of what lies behind it
  face: { near: true, see: k => [at(9, 7, 1.5 - k), at(-60, 9, -8 - k), 40] },
  // both of them, from the side
  both: {
    see: k => [
      at(F.stop * 0.5, 4.2, ((25 - 2 * k) * F.stop) / FILM.stop),
      at(F.stop * 0.55, tall() * 0.5, 0),
      50,
    ],
  },
  // off into the sun
  off: {
    away: true,
    see: k => {
      const { x, z, d } = F.out,
        y = Math.max(0, terrain(x, z)),
        // behind it at first, and then left behind
        go = k * F.secs * FILM.pace * 0.55,
        b = 6 - 2 * k,
        p = V(x + d[0] * (go - 15) - d[1] * b, 0, z + d[1] * (go - 15) + d[0] * b);
      p.y = Math.max(y + tall() * 0.75 + 5 * k, terrain(p.x, p.z) + 3);
      return [p, V(x + d[0] * (go + 60), y + tall() * 0.9 + 8 * k, z + d[1] * (go + 60)), 50];
    },
  },
};
// how long a shot lasts: as long as the line takes to read
const lasts = ({ secs = 0, says }) => {
  if (!says) return secs;
  const [, t] = says;
  return Math.max(secs, FILM.before + FILM.read + t.length * FILM.letter + FILM.after);
};
const next = () => {
  const p = F.left.shift();
  if (!p) return stop();
  const { shot, says, t, clears } = p,
    Q = SHOTS[shot],
    me = game.me;
  Object.assign(F, { p, Q, t: 0, secs: lasts(p), said: false });
  if (clears) clearUp(clears);
  if (Q.away) {
    const { x, z, d } = F.out;
    clearUp(FILM.lift);
    stand(me, x, z, ...d);
    F.g.visible = false;
    F.rider ??= seat(me);
    for (const m of F.others) m.root.visible = false;
  }
  if (Q.walk) {
    [F.a, F.to] = Q.walk();
    const q = at(F.a, 0, 0);
    stand(me, q.x, q.z, -F.d[0], -F.d[1]);
  }
  F.g.visible = !Q.near && !Q.away;
  $('fface').hidden = !Q.near;
  $('fsub').innerHTML = says ? '' : t ? `<p class="where">${t}</p>` : '';
};
// your mech, before it is posed. True while a film is on
const filmStep = dt => {
  if (!F) return false;
  F.t += dt;
  if (F.t >= F.secs) next();
  if (!F) return false;
  const me = game.me,
    { p, Q } = F,
    [who, line] = p.says ?? [];
  if (Q.away) {
    me.v = FILM.pace;
    me.p.x += F.out.d[0] * me.v * dt;
    me.p.z += F.out.d[1] * me.v * dt;
    me.p.y = ground(me.p.x, me.p.z, me.p.y);
  } else {
    // it slows down for the last few metres
    me.v = Q.walk ? FILM.pace * clamp((F.a - F.to) / 3, 0, 1) : lerp(me.v, 0, 0.2);
    if (me.v < 0.3) me.v = 0;
    F.a -= me.v * dt;
    const q = at(F.a, 0, 0);
    me.p.set(q.x, ground(q.x, q.z, me.p.y), q.z);
  }
  if (line && !F.said && F.t > FILM.before) {
    F.said = true;
    const n = STORY.people[who]?.n ?? 'You';
    $('fsub').innerHTML = `<p><b>${n.split(' ')[0]}</b> ${line}</p>`;
  }
  if (Q.near) face(who, p.mood);
  return true;
};
const face = (who, mood = 'plain') => {
  for (const i of $('fface').children)
    i.style.visibility = i.dataset.k === `${who}-${mood}` ? 'visible' : 'hidden';
  // it leans in slowly
  const k = mdev ? 0 : F.t / F.secs;
  $('fface').style.transform =
    `translate(${(-1.5 * k).toFixed(2)}%, 0) scale(${(1 + 0.05 * k).toFixed(4)}) rotate(${(-0.6 * k).toFixed(3)}deg)`;
};
// the camera, after everybody has been posed
const filmCam = () => {
  const [from, to, fov] = F.Q.see(mdev ? 0.5 : clamp(F.t / F.secs, 0, 1));
  from.y = Math.max(from.y, Math.max(0, terrain(from.x, from.z)) + 1.2);
  cam.position.copy(from);
  cam.up.set(0, 1, 0);
  cam.lookAt(to);
  // as wide as the screen is, whatever its shape
  const f = cam.aspect < 1.5 ? fov * (1.5 / cam.aspect) ** 0.6 : fov;
  if (cam.fov !== f || cam.zoom !== 1) {
    cam.fov = f;
    cam.zoom = 1;
    cam.updateProjectionMatrix();
  }
};

/* ---------- on and off ---------- */
// id: a mission with a film. Gives back whether there is anything to see
const film = id => {
  const reel = STORY.films[id],
    met = castaway(),
    me = game.me;
  if (!reel || !met || !me.alive || F) return false;
  const { x, y, z } = met.position;
  F = {
    left: [...reel],
    x,
    y,
    z,
    g: met,
    fov: cam.fov,
    others: mechs.filter(m => m !== me && m.alive && ours(m)),
  };
  F.tall = Math.max(5, me.hs[0].w.y - me.p.y);
  // the biggest stop further off
  F.stop = FILM.stop * Math.max(1, F.tall / FILM.usual) ** 1.5;
  F.d = wayIn();
  F.out = wayOut(x, z);
  F.a = 35;
  prune();
  met.rotation.y = Math.atan2(F.d[0], F.d[1]);
  // your squad waits at the back
  F.others.forEach((m, i) => {
    const q = at(64 + i * 8, 0, (i % 2 ? 1 : -1) * (26 + i * 4));
    stand(m, q.x, q.z, -F.d[0], -F.d[1]);
  });
  const looks = new Set(reel.filter(p => SHOTS[p.shot].near).map(p => `${p.says[0]}-${p.mood ?? 'plain'}`));
  $('fface').innerHTML = [...looks].map(k => `<img src="${art(k)}" data-k="${k}" alt="">`).join('');
  // nobody talks over it, not even Harbour Control
  hush();
  document.body.classList.add('filming');
  $('film').hidden = false;
  $('film').focus({ preventScroll: true });
  next();
  return true;
};
const stop = () => {
  if (!F) return;
  F.rider?.removeFromParent();
  F.g.visible = true;
  for (const m of F.others) m.root.visible = true;
  game.me.v = 0;
  cam.fov = F.fov;
  cam.updateProjectionMatrix();
  F = null;
  $('film').hidden = true;
  $('fface').innerHTML = '';
  document.body.classList.remove('filming');
  if (S.mode === 'end') $('tobase').focus({ preventScroll: true });
};
$('fskip').onclick = stop;
// nothing on the page underneath hears a key
addEventListener(
  'keydown',
  e => {
    if (!F) return;
    if (e.code === 'Escape') stop();
    else if (e.code === 'ArrowRight' && !e.repeat) next();
    else return;
    e.preventDefault();
    e.stopPropagation();
  },
  true,
);

// what is on, for the tests
const now = () => F;

export { film, filmCam, filmStep, now, stop as stopFilm };
