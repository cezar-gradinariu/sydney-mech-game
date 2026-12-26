// Keyboard, mouse, touch, pause and the buttons.
import { $, clamp } from './core.js';
import { S, aim, btn, game, keys } from './state.js';
import { GAP, REPAIR } from './balance.js';
import { ac, master, sound } from './sound.js';
import { music, startMusic } from './music.js';
import { VO, hush, say } from './radio.js';
import { repair, reset } from './waves.js';

const play = () => {
  S.mode = 'play';
  $('start').hidden = $('end').hidden = $('keys').hidden = true;
  $('kana').hidden = true;
  $('cred').hidden = true;
  $('hud').hidden = false;
  setPause(false);
  sound();
  startMusic();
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
const setPause = v => {
  game.paused = v;
  $('pause').textContent = v ? 'Resume' : 'Pause';
  $('hang').hidden = !v;
  $('keys').hidden = !v;
  if (v) {
    letGo();
    drop();
    hush();
    $('note').textContent = 'Paused. Click to carry on';
    $('note').style.opacity = 1;
    ac?.suspend();
    music?.rest();
  } else {
    $('note').style.opacity = 0;
    ac?.resume();
    music?.wake();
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
  if (e.code === 'KeyP') setPause(!game.paused);
});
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
  const k = 0.0021;
  aim.y -= clamp(e.movementX, -120, 120) * k;
  aim.p = clamp(aim.p - clamp(e.movementY, -120, 120) * k, -0.75, 0.9);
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
    aim.y -= (e.clientX - game.look.x) * 0.0062;
    aim.p = clamp(aim.p - (e.clientY - game.look.y) * 0.005, -0.75, 0.9);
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
$('go').onclick = () => {
  $('go').blur();
  const w = S.keep | 0;
  reset();
  if (w) S.wave = w;
  play();
  hello();
};
$('again').onclick = () => {
  $('again').blur();
  reset();
  play();
  hello();
};
$('more').onclick = () => {
  $('more').blur();
  repair(REPAIR.more);
  S.next = GAP.more;
  play();
};
$('pause').onclick = () => {
  $('pause').blur();
  setPause(!game.paused);
  if (!game.paused) grab();
};
$('view').onclick = () => {
  $('view').blur();
  setView();
};
$('snd').onclick = () => {
  $('snd').blur();
  game.muted = !game.muted;
  $('snd').textContent = game.muted ? 'Muted' : 'Sound';
  $('snd').setAttribute('aria-pressed', !game.muted);
  if (game.muted && VO.cur) hush();
  if (master) master.gain.value = game.muted ? 0 : 0.6;
  music?.vol();
};

export { cur, drop, letGo, setPause, setView };
