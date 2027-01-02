// What is happening right now. Anything changed from more than one file lives in `game`.
import { $ } from './core.js';
import { mk } from './mechs.js';
import { STEEP } from './balance.js';

export const game = {
  physics: null,
  // which part of the start page is open: home, fight or ready. See brief.js
  front: 'home',
  muted: false,
  me: null,
  pos: null,
  shake: 0,
  // the ground itself, which goes on longer
  quake: 0,
  // how far your shots stray just now, in radians
  stray: 0,
  time: 0,
  paused: false,
  stick: null,
  look: null,
  noteTime: 0,
  titleTime: 0,
  hudTime: 0,
  cameraReady: false,
  zoom: 1,
  // false while frames are coming slowly
  smooth: true,
  // whether the sun throws shadows just now: see shadows.js
  shaded: false,
  // in a campaign: what this fight is, and who drops with you. See company.js
  plan: null,
  team: null,
};
/* ---------- buildings that fall ---------- */
/* ---------- state ---------- */
const S = {
    mode: 'menu',
    wave: 0,
    next: 0,
    time: 0,
    hurt: 0,
    hit: 0,
    dead: 0,
    lock: 0,
    tgt: null,
    won: false,
    // what you were to look after is gone
    failed: false,
    // you called it off and got out
    quit: false,
    from: [],
    // the fortress, when that is the mission: see fort.js
    fort: null,
    // the giant, when that is the mission: see bosses.js
    boss: null,
    fin: 0,
    // every enemy destroyed, for the salvage
    wrecks: [],
    // damage you did times how far away it was, and damage: how you like to fight
    reach: [0, 0],
    // seconds you were off the ground
    aloft: 0,
    // what the squad was told, and who to attack: see orders.js
    order: { what: 'with', tgt: null },
    cock: true,
  },
  G1 = { kills: 0, squad: 0, felled: 0, crushed: 0, heads: 0 };
game.me = mk('frilled');
game.pos = game.me.p;
const mechs = [],
  aim = { y: 0, p: 0 };
mechs.push(game.me);
// you, your squad and ferries on one side, everybody else on the other
// town: people of the place, who fight for themselves and beside you
const ours = m => m === game.me || !!m.ally || !!m.ship || !!m.town,
  // whoever has given up is nobody's enemy any more: see mercy.js
  foes = () => mechs.filter(m => !ours(m) && m.alive && !m.mercy);
const keys = {},
  btn = {};
const note = s => {
  $('note').textContent = s;
  $('note').style.opacity = 1;
  game.noteTime = 1.7;
};
const title = (a, b) => {
  $('place').innerHTML = `${a}<small>${b}</small>`;
  $('place').style.opacity = 1;
  game.titleTime = 3.4;
};
/* ---------- frame ---------- */

// how far up you can look and shoot
const steepest = () => game.me.K.up ?? STEEP;
export { G1, S, aim, btn, foes, keys, mechs, note, ours, steepest, title };
