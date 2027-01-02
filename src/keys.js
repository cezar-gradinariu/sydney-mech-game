// Keys you can change, and the gamepad. Everywhere else in the game a key has its usual name (KeyC for flares): here the
// one you pressed is turned into the usual one, and a gamepad's buttons press the same keys. The numbers are PAD in
// balance.js.
import { $, clamp } from './core.js';
import { S, aim, btn, game, keys, steepest } from './state.js';
import { PAD } from './balance.js';
import { cam } from './ink.js';

const KEY = 'sumi-mech-keys';
// the usual key of everything that can have another
const USUAL = [
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'KeyF',
  'KeyE',
  'KeyQ',
  'KeyC',
  'KeyG',
  'KeyL',
  'KeyR',
  'KeyJ',
  'KeyB',
  'KeyU',
  'KeyY',
  'KeyI',
  'Space',
  'KeyZ',
  'KeyN',
  'KeyV',
  'KeyT',
  'KeyX',
  'KeyP',
  'KeyO',
  'KeyM',
  'KeyK',
  'KeyH',
];
// which key you press for each. Only what you changed
let mine = {};
try {
  const d = JSON.parse(localStorage.getItem(KEY)) ?? {};
  for (const k of USUAL) if (typeof d[k] === 'string') mine[k] = d[k];
} catch {}
const at = k => mine[k] ?? k,
  // what the key you pressed stands for. One that was given away stands for nothing
  means = code => USUAL.find(k => at(k) === code) ?? (USUAL.includes(code) ? null : code);
const NAMES = {
  Space: 'Space',
  ShiftLeft: 'Shift',
  ShiftRight: 'Right Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'Right Ctrl',
  AltLeft: 'Alt',
  AltRight: 'Right Alt',
  Tab: 'Tab',
  Enter: 'Enter',
  Backspace: 'Backspace',
  CapsLock: 'Caps Lock',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: '’',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Minus: '−',
  Equal: '=',
  Backquote: '`',
};
const nameOf = code => NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Number pad '),
  // what is written on the key for something, as in keyName('KeyC')
  keyName = k => nameOf(at(k)),
  // the same in a text that names the usual ones, as in `Press C when missiles are close`
  keyed = text =>
    text
      .replace(/\b([Pp]ress|[Hh]old) ([A-Z])\b/g, (_, p, k) => `${p} ${keyName('Key' + k)}`)
      .replace(/\[(\w+)\]/g, (_, k) => keyName(k)),
  // a label that changes with them. The usual names are in brackets, as in `[KeyL], [KeyR]`
  cap = text => `<b data-cap="${text}">${keyed(text)}</b>`;

/* ---------- pressing them ---------- */
// the one that is getting another key
let asking = null;
const ours = new WeakSet();
const press = (type, code, e = {}) => {
  const q = new KeyboardEvent(type, {
    code,
    key: e.key,
    repeat: !!e.repeat,
    metaKey: !!e.metaKey,
    ctrlKey: !!e.ctrlKey && !/^Control/.test(e.code),
    altKey: !!e.altKey && !/^Alt/.test(e.code),
    bubbles: true,
    cancelable: true,
  });
  ours.add(q);
  return (e.target ?? document.body).dispatchEvent(q);
};
for (const type of ['keydown', 'keyup'])
  addEventListener(
    type,
    e => {
      if (ours.has(e)) return;
      if (asking) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (type === 'keydown' && !e.repeat) give(asking, e.code);
        return;
      }
      // the pages and the mech bay keep the usual ones
      if (S.mode !== 'play') return;
      const k = means(e.code);
      if (k === e.code) return;
      e.stopImmediatePropagation();
      if (!k || !press(type, k, e)) e.preventDefault();
    },
    true,
  );
// two things can't have one key, so whoever had it gets the other one's
const give = (k, code) => {
  asking = null;
  // these always do what they do
  const fixed = code === 'Escape' || /^(Arrow|F\d|Meta|Digit[1-6]|Numpad[1-6])/.test(code);
  if (!fixed && code !== at(k)) {
    const had = USUAL.find(q => at(q) === code),
      old = at(k);
    mine[k] = code;
    if (had) mine[had] = old;
    for (const q in mine) if (mine[q] === q) delete mine[q];
    save();
  }
  paint(fixed && code !== 'Escape' ? `${nameOf(code)} always does the same` : '');
  document.querySelector(`#keys [data-key="${k}"]`)?.focus({ preventScroll: true });
};
const changed = [];
// whoever has keys written on something wants to know when they change
const onKeys = f => changed.push(f);
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(mine));
  } catch {}
  for (const e of document.querySelectorAll('[data-cap]')) e.textContent = keyed(e.dataset.cap);
  for (const f of changed) f();
};

/* ---------- the list ---------- */
const paint = (said = '') => {
  for (const e of document.querySelectorAll('#keys [data-keys]')) {
    const { also, tail } = e.dataset;
    e.innerHTML =
      (also ? `${also} or ` : '') +
      e.dataset.keys
        .split(' ')
        .map(
          k =>
            `<button data-key="${k}"${mine[k] ? ' class="own"' : ''} title="Press to change this key">${asking === k ? 'Press a key' : keyName(k)}</button>`,
        )
        .join(' ') +
      (tail ? ` ${tail}` : '');
  }
  $('keysaid').textContent =
    said || (asking ? 'Press the new key, or Esc to leave it.' : 'Press a key in this list to change it.');
  $('keyback').hidden = !Object.keys(mine).length;
};
$('keys').addEventListener('click', e => {
  const k = e.target.closest('[data-key]')?.dataset.key;
  if (k) {
    asking = asking === k ? null : k;
    return paint();
  }
  if (e.target.id !== 'keyback') return;
  mine = {};
  save();
  paint('The usual keys are back.');
});
paint();
for (const e of document.querySelectorAll('[data-cap]')) e.textContent = keyed(e.dataset.cap);

/* ---------- the gamepad ---------- */
// what the sticks say, for loop.js
const pad = { x: 0, y: 0, on: false };
let was = [];
// nothing in the middle, and finer near it than at the edge
const stick = v => {
  const a = Math.abs(v);
  return a < PAD.dead ? 0 : Math.sign(v) * ((a - PAD.dead) / (1 - PAD.dead)) ** PAD.curve;
};
// called for every picture, also while the game is paused. asked: whether somebody is waiting to hear if you take their
// mech, when two of the buttons mean that
const padStep = (dt, asked) => {
  const p = [...(navigator.getGamepads?.() ?? [])].find(q => q?.connected && q.mapping === 'standard');
  if (!p) {
    if (pad.on) Object.assign(pad, { x: 0, y: 0, on: false });
    was = [];
    return;
  }
  const now = p.buttons.map(b => b.pressed || b.value > PAD.pull),
    fights = S.mode === 'play' && !game.paused;
  pad.on = true;
  pad.x = fights ? stick(p.axes[0]) : 0;
  pad.y = fights ? stick(p.axes[1]) : 0;
  if (fights && !S.dead) {
    aim.y -= (stick(p.axes[2]) * PAD.turn * dt) / cam.zoom;
    aim.p = clamp(aim.p - (stick(p.axes[3]) * PAD.tilt * dt) / cam.zoom, -0.75, steepest());
  }
  now.forEach((on, i) => {
    if (on === !!was[i]) return;
    const does = (asked && PAD.asked[i]) || PAD.does[i];
    if (!does || S.mode !== 'play') return;
    if (does in btn || ['cannon', 'laser', 'missile', 'jump'].includes(does))
      btn[does] = +(on && !game.paused);
    else if (on || keys[does]) press(on ? 'keydown' : 'keyup', does);
  });
  was = now;
};

export { cap, keyName, keyed, onKeys, pad, padStep };
