// Chosen mech and weapons, the weight limit, and saving them.
import { $, cap, clamp } from './core.js';
import { S, aim, game, mechs } from './state.js';
import { ARMOUR, KIND, SEC, WP } from './balance.js';
import { scene } from './ink.js';
import { boxG } from './geometry.js';
import { terrain } from './collision.js';
import { mk, pose } from './mechs.js';
import { WHO, hush } from './radio.js';
import { reset } from './waves.js';
import { drop, letGo, setPause } from './controls.js';
import { buildBay, openBay, paintRack } from './bay.js';

/* ---------- hangar: three machines, each with its own mounts and weight limit ---------- */
const MINE = ['wagtail', 'currawong', 'bunyip'],
  SLOT = { RA: 'Right arm', LA: 'Left arm', LT: 'Left shoulder', RT: 'Right shoulder' },
  SKEY = { RA: 'Left click', LA: 'Right click', LT: 'Q', RT: 'Q' };
const FIT = {
    arm: ['none', 'mg', 'llaser', 'laser', 'cannon', 'flak', 'rail'],
    sh: ['none', 'mg', 'llaser', 'laser', 'missile', 'swarm'],
  },
  fits2 = sl => (sl[1] === 'A' ? FIT.arm : FIT.sh);
const HG = { kind: 'currawong', lo: {} };
for (const k of MINE) HG.lo[k] = { ...KIND[k].def };
try {
  const d = JSON.parse(localStorage.getItem('sumi-mech-hangar') || 'null');
  if (d) {
    if (MINE.includes(d.kind)) HG.kind = d.kind;
    for (const k of MINE)
      for (const sl of KIND[k].slots) if (fits2(sl).includes(d.lo?.[k]?.[sl])) HG.lo[k][sl] = d.lo[k][sl];
  } else if (localStorage.getItem('sumi-mech-gun') === 'flak') HG.lo.currawong.RA = 'flak';
} catch {}
const load = k => KIND[k].slots.reduce((a, s) => a + WP[HG.lo[k][s]].t, 0),
  spare = k => KIND[k].cap - load(k),
  quick = k => 1 + 0.15 * clamp(spare(k) / KIND[k].cap, 0, 1);
const setMech = () => {
  const o = game.me,
    k = HG.kind,
    keep = [o.p.x, o.p.y, o.p.z, o.yaw];
  if (o.kb && game.physics) {
    game.physics.world.removeRigidBody(o.kb);
    o.kb = null;
  }
  scene.remove(o.root, o.disc);
  o.gone = true;
  o.root.traverse(n => n.geometry && n.geometry !== boxG && n.geometry.dispose());
  for (const a of Object.values(o.arms)) if (a.off) scene.remove(a.g);
  game.me = mk(k, HG.lo[k]);
  game.pos = game.me.p;
  mechs[0] = game.me;
  game.pos.set(keep[0], keep[1], keep[2]);
  game.me.yaw = game.me.ty = keep[3];
  game.me.bonus = quick(k);
  WHO.cpu.n = game.me.K.name;
  const on = game.me.K.slots.filter(s => game.me.sl[s] !== 'none');
  $('right').innerHTML = on
    .map(
      s =>
        `<div class="w" id="w-${s}"><span>${WP[game.me.sl[s]].n}</span><b>${SKEY[s]}</b><div class="bar"><i></i></div></div>`,
    )
    .join('');
  const lab = (b, ss) => {
    const w = ss.filter(s => on.includes(s));
    $(b).hidden = !w.length;
    if (w.length) $(b).textContent = WP[game.me.sl[w[0]]].s;
  };
  lab('bC', ['RA']);
  lab('bL', ['LA']);
  lab('bM', ['LT', 'RT']);
  const fl = on.some(s => game.me.sl[s] === 'flak');
  $('cone').style.display = fl ? '' : 'none';
  $('brk').style.display = fl ? 'none' : '';
  pose(game.me, 0);
};
const paintHangar = () => {
  const k = HG.kind,
    K = KIND[k],
    w = load(k),
    over = w - K.cap,
    none = K.slots.every(s => HG.lo[k][s] === 'none'),
    names = K.slots.filter(s => HG.lo[k][s] !== 'none').map(s => WP[HG.lo[k][s]].n.toLowerCase());
  for (const b of document.querySelectorAll('[data-mech]'))
    b.setAttribute('aria-pressed', b.dataset.mech === k);
  $('mdesc').textContent = K.desc;
  $('stats').innerHTML = [
    ['Top speed', `${Math.round(K.spd * 3.6 * quick(k))} km/h`, (K.spd * quick(k)) / 41],
    ['Armour', Math.round(SEC.reduce((a, s) => a + ARMOUR[s], 0) * K.hp), K.hp / 1.75],
    ['Turning', K.turn > 1.5 ? 'Quick' : K.turn > 1 ? 'Steady' : 'Ponderous', K.turn / 1.9],
    ['Jump jets', K.jv > 1.1 ? 'Strong' : K.jv < 0.95 ? 'Short hops' : 'Fair', (K.burn * K.jv) / 3.5],
  ]
    .map(
      ([n, v, f]) =>
        `<div>${n}<b>${v}</b><div class="bar"><i style="transform:scaleX(${clamp(f, 0, 1)})"></i></div></div>`,
    )
    .join('');
  $('wt').classList.toggle('over', over > 0 || none);
  $('wt').querySelector('i').style.transform = `scaleX(${Math.min(1, w / K.cap)})`;
  const msg =
    over > 0
      ? `${w} of ${K.cap} t. Take ${over} t off to launch`
      : none
        ? 'No weapons fitted'
        : `${w} of ${K.cap} t${over < 0 && quick(k) > 1.005 ? `. Spare weight adds ${Math.round((quick(k) - 1) * 100)}% speed` : ''}`;
  $('wn').textContent = msg;
  $('sum').innerHTML =
    `<b>${K.name}</b>, ${K.desc.split('.')[0].toLowerCase()}, ${K.t} t<br>${over > 0 || none ? msg : cap(names.join(', '))}`;
  $('go').disabled = $('bgo').disabled = over > 0 || none || !window.__ready;
  paintRack();
};
const saveH = () => {
  try {
    localStorage.setItem('sumi-mech-hangar', JSON.stringify(HG));
  } catch {}
};
const stage = () => {
  S.mode = 'menu';
  game.pos.set(34, terrain(34, 122), 122);
  game.me.yaw = game.me.ty = 0.75 + Math.PI + 0.45;
  aim.y = game.me.yaw;
  aim.p = 0.02;
  game.cameraReady = false;
};
const toHangar = () => {
  hush();
  setPause(false);
  drop();
  letGo();
  reset();
  stage();
  game.noteTime = 0;
  $('note').style.opacity = $('place').style.opacity = 0;
  $('hud').hidden = $('end').hidden = true;
  $('start').hidden = $('kana').hidden = $('cred').hidden = false;
  $('keys').hidden = true;
  S.keep = 0;
  $('go').textContent = 'Power up';
  paintHangar();
  $('go').focus({ preventScroll: true });
};
for (const b of document.querySelectorAll('[data-mech]'))
  b.onclick = () => {
    HG.kind = b.dataset.mech;
    saveH();
    setMech();
    paintHangar();
    buildBay();
  };
$('std').onclick = () => {
  HG.lo[HG.kind] = { ...KIND[HG.kind].def };
  saveH();
  setMech();
  paintHangar();
  buildBay();
};
$('kb').onclick = () => {
  $('keys').hidden = !$('keys').hidden;
  $('kb').setAttribute('aria-expanded', !$('keys').hidden);
};
$('hang').onclick = $('chg').onclick = () => {
  toHangar();
  openBay();
};

export { HG, SLOT, fits2, paintHangar, saveH, setMech, stage, toHangar };
