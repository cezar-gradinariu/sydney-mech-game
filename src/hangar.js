// Chosen mech and weapons, the weight limit, and saving them.
import { $, cap, clamp } from './core.js';
import { S, aim, game, mechs } from './state.js';
import { ACTUATOR, ARMOUR, CM, KIND, PLATE, SEC, USUAL, WP } from './balance.js';
import { MAP } from './maps.js';
import { scene } from './ink.js';
import { boxG } from './geometry.js';
import { terrain } from './collision.js';
import { mk, pose } from './mechs.js';
import { WHO, hush } from './radio.js';
import { reset } from './waves.js';
import { drop, letGo, setPause, showKeys } from './controls.js';
import { buildBay, openBay, paintRack } from './bay.js';

/* ---------- hangar: three machines, each with its own mounts and weight limit ---------- */
const MINE = ['wagtail', 'currawong', 'bunyip'],
  SLOT = {
    RA: 'Right arm',
    LA: 'Left arm',
    LT: 'Left shoulder',
    RT: 'Right shoulder',
    CM: 'Countermeasures',
  },
  SKEY = { RA: 'Left click', LA: 'Right click', LT: 'Q', RT: 'Q' };
const FIT = {
    arm: ['none', 'mg', 'llaser', 'laser', 'cannon', 'flak', 'rail'],
    sh: ['none', 'mg', 'llaser', 'laser', 'missile', 'swarm'],
  },
  fits2 = sl => (sl === 'CM' ? Object.keys(CM) : sl[1] === 'A' ? FIT.arm : FIT.sh);
// lo: what's in each mount. ar: armour steps up or down for each section. ac: actuator steps
const HG = { kind: 'currawong', lo: {}, ar: {}, ac: {} };
const even = () => Object.fromEntries(SEC.map(s => [s, 0]));
for (const k of MINE) {
  HG.lo[k] = { ...KIND[k].def };
  HG.ar[k] = even();
  HG.ac[k] = { spd: 0, acc: 0, turn: 0 };
}
const inMount = (k, sl) => (sl === 'CM' ? CM : WP)[HG.lo[k][sl] || 'none'],
  plate = (k, s) => ARMOUR[s] * KIND[k].hp * (1 + HG.ar[k][s] * PLATE.step),
  // tonnes of armour added or taken off
  plating = (k, s) => (plate(k, s) - ARMOUR[s] * KIND[k].hp) / PLATE.perTonne;
// tonnes of one kind of actuator, and what they all multiply
const motor = (k, a) => HG.ac[k][a] * ACTUATOR.t * KIND[k].t,
  lively = k => Object.fromEntries(Object.entries(HG.ac[k]).map(([a, n]) => [a, 1 + n * ACTUATOR[a]]));
// tonnes, to one decimal place
const load = k =>
  +[
    ...[...KIND[k].slots, 'CM'].map(s => inMount(k, s).t),
    ...SEC.map(s => plating(k, s)),
    ...Object.keys(HG.ac[k]).map(a => motor(k, a)),
  ]
    .reduce((a, t) => a + t, 0)
    .toFixed(1);
try {
  const d = JSON.parse(localStorage.getItem('sumi-mech-hangar') || 'null');
  if (d) {
    if (MINE.includes(d.kind)) HG.kind = d.kind;
    for (const k of MINE) {
      for (const sl of [...KIND[k].slots, 'CM'])
        if (fits2(sl).includes(d.lo?.[k]?.[sl])) HG.lo[k][sl] = d.lo[k][sl];
      for (const s of SEC) {
        const v = d.ar?.[k]?.[s];
        if (Number.isInteger(v) && Math.abs(v) <= PLATE.max) HG.ar[k][s] = v;
      }
      for (const a in HG.ac[k]) {
        const v = d.ac?.[k]?.[a];
        if (Number.isInteger(v) && v >= 0 && v <= ACTUATOR.max) HG.ac[k][a] = v;
      }
      // a fit saved before countermeasures existed may have no weight to spare for them
      if (d.lo?.[k] && !d.lo[k].CM && load(k) > KIND[k].cap) HG.lo[k].CM = 'none';
    }
  } else if (localStorage.getItem('sumi-mech-gun') === 'flak') HG.lo.currawong.RA = 'flak';
} catch {}
const spare = k => KIND[k].cap - load(k),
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
  game.me = mk(k, HG.lo[k], false, HG.ar[k]);
  game.pos = game.me.p;
  mechs[0] = game.me;
  game.pos.set(keep[0], keep[1], keep[2]);
  game.me.yaw = game.me.ty = keep[3];
  game.me.bonus = quick(k);
  game.me.act = lively(k);
  WHO.cpu.n = game.me.K.name;
  const on = game.me.K.slots.filter(s => game.me.sl[s] !== 'none');
  $('right').innerHTML = on
    .map(
      s =>
        `<div class="w" id="w-${s}"><span>${WP[game.me.sl[s]].n}</span><b>${SKEY[s]}</b><div class="bar"><i></i></div></div>`,
    )
    .join('');
  const cm = CM[game.me.cm];
  if (cm.t)
    $('right').innerHTML +=
      `<div class="w" id="w-CM"><span>${cm.n}</span><b>${cm.flares ? 'C' : 'Automatic'}</b><div class="bar"><i></i></div></div>`;
  $('bF').hidden = !cm.flares;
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
    names = [...K.slots, 'CM'].filter(s => inMount(k, s).t).map(s => inMount(k, s).n.toLowerCase()),
    armour = SEC.reduce((a, s) => a + plate(k, s), 0),
    act = lively(k),
    top = K.spd * quick(k) * act.spd,
    acc = (K.acc || USUAL.acc) * act.acc,
    turn = K.turn * act.turn;
  for (const b of document.querySelectorAll('[data-mech]'))
    b.setAttribute('aria-pressed', b.dataset.mech === k);
  $('mdesc').textContent = K.desc;
  $('stats').innerHTML = [
    ['Top speed', `${Math.round(top * 3.6)} km/h`, top / 46],
    ['Acceleration', acc > 2.4 ? 'Brisk' : acc > 1.5 ? 'Fair' : 'Slow', acc / 5.1],
    ['Armour', Math.round(armour), armour / 1330],
    ['Turning', turn > 1.5 ? 'Quick' : turn > 1 ? 'Steady' : 'Ponderous', turn / 2.6],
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
      ? `${w} of ${K.cap} t. Take ${+over.toFixed(1)} t off to launch`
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
  const [x, z] = MAP.menu || MAP.start;
  game.pos.set(x, terrain(x, z), z);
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
  showKeys(false);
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
  HG.ar[HG.kind] = even();
  HG.ac[HG.kind] = { spd: 0, acc: 0, turn: 0 };
  saveH();
  setMech();
  paintHangar();
  buildBay();
};
$('hang').onclick = $('chg').onclick = () => {
  toHangar();
  openBay();
};

export { HG, SLOT, fits2, inMount, motor, paintHangar, plate, plating, saveH, setMech, stage, toHangar };
