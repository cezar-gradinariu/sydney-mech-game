// Keyboard, mouse, touch, pause and the buttons.
import { foldAims } from './aims.js';
import { $, clamp } from './core.js';
import { S, aim, btn, game, keys, note, steepest } from './state.js';
import { GAP, REPAIR } from './balance.js';
import { reach } from './kit.js';
import { cam } from './ink.js';
import { ac, master, sound } from './sound.js';
import { startAmbience } from './ambience.js';
import { dropFlares } from './counter.js';
import { nextSight } from './weather.js';
import { VO, hush, say } from './radio.js';
import { setLook } from './look.js';
import { HG, toHangar, unfit } from './hangar.js';
import { openBay } from './bay.js';
import { deploy } from './squad.js';
import { repair, reset } from './waves.js';
import { fly } from './brief.js';
import { skipLesson } from './lesson.js';
import { callEvac, canEvac } from './evac.js';
import { voice } from './voices.js';

const play = () => {
  S.mode = 'play';
  $('start').hidden = $('squad').hidden = $('end').hidden = $('keys').hidden = true;
  $('cred').hidden = true;
  $('hud').hidden = false;
  setPause(false);
  sound();
  startAmbience();
  grab();
};
const cv = $('c');
const grab = () => {
  if (matchMedia('(pointer:coarse)').matches) return;
  try {
    const r = cv.requestPointerLock?.();
    r?.catch?.(() => {});
  } catch {}
};
const drop = () => {
  try {
    document.pointerLockElement && document.exitPointerLock();
  } catch {}
};
const showKeys = v => {
  $('keys').hidden = !v;
  for (const b of document.querySelectorAll('.kbd')) b.setAttribute('aria-expanded', v);
};
const setPause = v => {
  game.paused = v;
  document.body.classList.toggle('fight', !v);
  $('aims').classList.toggle('all', v);
  $('pause').textContent = v ? 'Resume' : 'Pause';
  // in a campaign the only quick way home costs you the mech
  $('evac').hidden = !v || !canEvac();
  $('hang').hidden = !v || (!!game.plan && canEvac());
  $('hang').textContent = game.plan ? 'Eject and lose the mech' : 'Hangar';
  $('photo').hidden = !v || S.mode !== 'play';
  showKeys(v);
  if (v) {
    letGo();
    drop();
    hush();
    voice(null);
    $('note').textContent = 'Paused. Click to carry on';
    $('note').style.opacity = 1;
    ac?.suspend();
  } else {
    $('note').style.opacity = 0;
    ac?.resume();
  }
};
const hello = () => {
  VO.cd = {};
  hush();
  say(
    'ctl',
    game.me.K.name + ', this is Harbour Control. Weapons free. Give them what for, lad.',
    2,
    'hello',
    1,
  );
};
const setView = () => {
  S.cock = !S.cock;
  game.cameraReady = false;
};
const maxZoom = () => reach(game.me);
const setZoom = z => {
  const top = maxZoom();
  if (top < 2 && z > 1) note('These weapons are too short-ranged to zoom');
  game.zoom = clamp(z, 1, top);
};
const letGo = () => {
  for (const k in keys) keys[k] = 0;
  for (const k in btn) btn[k] = 0;
  game.stick = game.look = null;
};
addEventListener('keydown', e => {
  if (S.mode !== 'play') return;
  if (/^Arrow|Space/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = 1;
  if (e.code === 'KeyV') setView();
  if (e.code === 'KeyC' && !game.paused) dropFlares(game.me);
  if (e.code === 'KeyZ') setZoom(game.zoom >= maxZoom() && game.zoom > 1 ? 1 : game.zoom + 1);
  if (e.code === 'KeyN' && !game.paused) nextSight();
  if (e.code === 'KeyT' && !game.paused) skipLesson();
  if (e.code === 'KeyX' && !game.paused) callEvac();
  if (e.code === 'KeyP') setPause(!game.paused);
});
// these two work on every screen
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyO') foldAims();
  if (e.code === 'KeyM') setMute(!game.muted);
  if (e.code === 'KeyK') setLook();
  if (e.code === 'KeyH') showKeys($('keys').hidden);
});
let turned = 0;
addEventListener(
  'wheel',
  e => {
    if (S.mode !== 'play' || game.paused) return;
    // trackpads send many small turns, so wait for a real one
    turned = Math.sign(e.deltaY) === Math.sign(turned) ? turned + e.deltaY : e.deltaY;
    if (Math.abs(turned) < 60) return;
    setZoom(game.zoom - Math.sign(turned));
    turned = 0;
  },
  { passive: true },
);
addEventListener('keyup', e => {
  keys[e.code] = 0;
  if (e.code === 'Space' && S.mode === 'play') e.preventDefault();
});
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && S.mode === 'play') setPause(true);
});
let wasL = false;
document.addEventListener('pointerlockchange', () => {
  const l = !!document.pointerLockElement;
  if (wasL && !l && S.mode === 'play' && !game.paused) setPause(true);
  wasL = l;
});
addEventListener('contextmenu', e => e.preventDefault());
const cur = { x: 0, y: 0, on: false };
document.addEventListener('mousemove', e => {
  if (S.mode !== 'play' || game.paused || game.look || game.stick || matchMedia('(pointer:coarse)').matches)
    return;
  const k = 0.0021 / cam.zoom;
  aim.y -= clamp(e.movementX, -120, 120) * k;
  aim.p = clamp(aim.p - clamp(e.movementY, -120, 120) * k, -0.75, steepest());
  cur.x = (e.clientX / innerWidth) * 2 - 1;
  cur.y = (e.clientY / innerHeight) * 2 - 1;
  cur.on = !document.pointerLockElement;
});
document.addEventListener('mouseleave', () => (cur.on = false));
cv.addEventListener('pointerdown', e => {
  if (S.mode !== 'play') return;
  if (game.paused) {
    setPause(false);
    grab();
    return;
  }
  if (e.pointerType === 'mouse') {
    if (!document.pointerLockElement) grab();
    btn[e.button === 2 ? 'laser' : 'cannon'] = 1;
    return;
  }
  const q = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  if (e.clientX < innerWidth * 0.45 && !game.stick) game.stick = q;
  else if (!game.look) game.look = q;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {}
});
cv.addEventListener('pointermove', e => {
  if (game.stick?.id === e.pointerId) {
    game.stick.dx = clamp((e.clientX - game.stick.x) / 65, -1, 1);
    game.stick.dy = clamp((e.clientY - game.stick.y) / 65, -1, 1);
  } else if (game.look?.id === e.pointerId) {
    aim.y -= ((e.clientX - game.look.x) * 0.0062) / cam.zoom;
    aim.p = clamp(aim.p - ((e.clientY - game.look.y) * 0.005) / cam.zoom, -0.75, steepest());
    game.look.x = e.clientX;
    game.look.y = e.clientY;
  }
});
for (const n of ['pointerup', 'pointercancel'])
  addEventListener(n, e => {
    if (e.pointerType === 'mouse') btn[e.button === 2 ? 'laser' : 'cannon'] = 0;
    if (game.stick?.id === e.pointerId) game.stick = null;
    if (game.look?.id === e.pointerId) game.look = null;
  });
for (const [b, k] of [
  ['bC', 'cannon'],
  ['bL', 'laser'],
  ['bM', 'missile'],
  ['bJ', 'jump'],
]) {
  $(b).addEventListener('pointerdown', e => {
    e.preventDefault();
    btn[k] = 1;
  });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave'])
    $(b).addEventListener(n, () => (btn[k] = 0));
}
$('bF').addEventListener('pointerdown', e => {
  e.preventDefault();
  dropFlares(game.me);
});
// a mech with no engine, no weapons or too much in it stays in the bay
const grounded = () => {
  if (!unfit(HG.kind)) return false;
  toHangar();
  openBay();
  return true;
};
$('go').onclick = () => {
  if (grounded() || fly()) return;
  $('go').blur();
  const w = S.keep | 0;
  reset();
  deploy();
  if (w) S.wave = w;
  play();
  hello();
};
$('again').onclick = () => {
  if (grounded()) return;
  $('again').blur();
  reset();
  deploy();
  play();
  hello();
};
$('more').onclick = () => {
  $('more').blur();
  repair(REPAIR.more);
  S.next = GAP.more;
  play();
};
$('aims').onclick = foldAims;
$('pause').onclick = () => {
  $('pause').blur();
  setPause(!game.paused);
  if (!game.paused) grab();
};
$('evac').onclick = () => {
  $('evac').blur();
  callEvac();
  setPause(false);
  grab();
};
$('view').onclick = () => {
  $('view').blur();
  setView();
};
$('zoom').onclick = () => {
  $('zoom').blur();
  setZoom(game.zoom >= maxZoom() && game.zoom > 1 ? 1 : game.zoom + 1);
};
const setMute = v => {
  game.muted = v;
  try {
    localStorage.setItem('sumi-mech-muted', v ? 'yes' : 'no');
  } catch {}
  for (const b of document.querySelectorAll('.mute')) {
    b.firstChild.data = v ? 'Muted' : 'Mute';
    b.setAttribute('aria-pressed', v);
  }
  if (v && VO.cur) hush();
  if (v) voice(null);
  if (master) master.gain.value = v ? 0 : 0.6;
};
for (const b of document.querySelectorAll('.mute'))
  b.onclick = () => {
    b.blur();
    setMute(!game.muted);
  };
for (const b of document.querySelectorAll('.kbd'))
  b.onclick = () => {
    b.blur();
    showKeys($('keys').hidden);
  };
try {
  if (localStorage.getItem('sumi-mech-muted') === 'yes') setMute(true);
} catch {}

export { cur, drop, hello, letGo, play, maxZoom, setMute, setPause, setView, setZoom, showKeys };
