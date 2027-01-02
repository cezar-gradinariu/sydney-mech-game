// Chosen mech and weapons, the weight limit, and saving them.
import { quirkOf } from './traits.js';
import { $, cap, clamp } from './core.js';
import { S, aim, game, mechs } from './state.js';
import {
  ACTUATOR,
  ARMOUR,
  CM,
  ENGINE,
  KIND,
  MOD,
  PLATE,
  PLATING,
  PUSH,
  SEC,
  SIGHT,
  USUAL,
  WP,
} from './balance.js';
import { glass, heatFlow, jets, mounts, stray } from './kit.js';
import { moveHouse } from './workshop.js';
import { MAP } from './maps.js';
import { scene } from './ink.js';
import { boxG } from './geometry.js';
import { terrain } from './collision.js';
import { mk, pose } from './mechs.js';
import { WHO, hush } from './radio.js';
import { reset } from './waves.js';
import { front } from './brief.js';
import { lineUp, paintSquad } from './squad.js';
import { drop, letGo, setPause, showKeys } from './controls.js';
import { shop } from './sound.js';
import { B, buildBay, openBay } from './bay.js';
import { C } from './company.js';
import { ewarRows } from './ewar.js';
import { openBase, eject, paintBill } from './base.js';
import { AREA, paintFit } from './fitting.js';
import { stored } from './saves.js';
import { stopFilm } from './film.js';
import { cap as capOf } from './keys.js';
import { paintFits } from './fits.js';

/* ---------- hangar: every machine of yours, the ones for sale lightest first, each with its own mounts and weight limit ---------- */
const MINE = Object.keys(KIND).filter(k => KIND[k].mine),
  // the factions' own mechs are only for a campaign that has earned one
  SOLD = MINE.filter(k => !KIND[k].by),
  // what you can take into an instant fight: those and the Black Rock, lightest first
  PICK = MINE.filter(k => !KIND[k].by || KIND[k].rare).sort((a, b) => KIND[a].t - KIND[b].t),
  // and the raiders' and the Black Rock are never for sale, only put together from wrecks
  BUILT = MINE.filter(k => !KIND[k].by || KIND[k].as || KIND[k].rare),
  SLOT = {
    RA: 'Right arm',
    LA: 'Left arm',
    LT: 'Left shoulder',
    RT: 'Right shoulder',
    CM: 'Countermeasures',
  },
  SKEY = { RA: 'Left click', LA: 'Right click', LT: '[KeyQ]', RT: '[KeyQ]', CT: '[KeyQ], then click' },
  // the sting goes with the rail
  keyOf = s => (WP[game.me.sl[s]].uses ? '[KeyB]' : WP[game.me.sl[s]].tail ? 'Left click' : SKEY[s]);
const FIT = {
    arm: [
      'none',
      'mg',
      'llaser',
      'micron',
      'laser',
      'dual',
      'cannon',
      'flak',
      'rail',
      'litho',
      'rotary',
      'burst',
      'typhoon',
      'furnace',
    ],
    sh: ['none', 'mg', 'llaser', 'micron', 'laser', 'missile', 'swarm', 'hornet'],
  },
  // a rare gun goes where the ordinary one does. Some mechs take more than guns on an arm
  // some guns are too much for a light mech, or go in one mount only
  bears = (w, sl, k) => KIND[k].t >= (WP[w].min ?? 0) && (WP[w].mount ?? sl) === sl,
  fits2 = (sl, k = HG.kind) =>
    sl === 'CM'
      ? Object.keys(CM)
      : KIND[k].only
        ? [...FIT.arm, ...FIT.sh].filter(
            (w, i, l) => l.indexOf(w) === i && KIND[k].only.includes(WP[w].of ?? w),
          )
        : sl[1] !== 'A'
          ? FIT.sh
          : [...FIT.arm, ...FIT.sh.filter(w => KIND[k].also?.[sl]?.includes(WP[w].of ?? w))].filter(w =>
              bears(w, sl, k),
            );
for (const w in WP) if (WP[w].of) for (const l of [FIT.arm, FIT.sh]) if (l.includes(WP[w].of)) l.push(w);
// lo: what's in each mount. ar: armour steps up or down for each section. ac: actuator steps.
// leg: which leg has the speed actuator when there's only one. eng, pl, mod: engine, plating, and extras by section
const HG = { kind: 'frilled', lo: {}, ar: {}, ac: {}, leg: {}, eng: {}, pl: {}, mod: {} };
// whether jump jets are made for a mech of this weight
const suits = (x, k) => !!KIND[k].jv && KIND[k].t >= MOD[x].from && KIND[k].t <= MOD[x].to;
const even = () => Object.fromEntries(SEC.map(s => [s, 0]));
const standard = k => {
  HG.lo[k] = { ...KIND[k].def };
  HG.ar[k] = even();
  HG.ac[k] = { spd: 0, acc: 0, turn: 0 };
  HG.leg[k] = 'LL';
  HG.eng[k] = KIND[k].eng;
  HG.pl[k] = 'none';
  HG.mod[k] = Object.fromEntries(Object.keys(KIND[k].room).map(s => [s, { ...KIND[k].mod[s] }]));
};
// a fit from before jets were parts: the chassis had them, so it still does
const rejet = (k, mod) => {
  for (const s of ['LL', 'RL'])
    for (const x in KIND[k].mod?.[s]) if (MOD[x].jump) (mod[s] ??= {})[x] = KIND[k].mod[s][x];
  return mod;
};
// nothing in it at all
const bare = k => {
  standard(k);
  for (const s in HG.lo[k]) HG.lo[k][s] = 'none';
  for (const s in HG.mod[k]) HG.mod[k][s] = {};
  HG.eng[k] = 'none';
};
for (const k of MINE) {
  standard(k);
}
const inMount = (k, sl) => (sl === 'CM' ? CM : WP)[KIND[k].built?.[sl] ?? (HG.lo[k][sl] || 'none')],
  // plates before what they're made of counts, the armour they give, and their tonnes
  plates = (k, s) => ARMOUR[s] * KIND[k].hp * (1 + HG.ar[k][s] * PLATE.step),
  plate = (k, s) => plates(k, s) * PLATING[HG.pl[k]].k,
  plating = (k, s) => (plates(k, s) * PLATING[HG.pl[k]].w) / PLATE.perTonne,
  inside = k => ({ eng: HG.eng[k], pl: HG.pl[k], mod: HG.mod[k] }),
  // every extra fitted, as section, name and how many
  extras = k => Object.entries(HG.mod[k]).flatMap(([s, q]) => Object.entries(q).map(([x, n]) => [s, x, n])),
  legHas = (k, s) => HG.ac[k].spd === 2 || (HG.ac[k].spd === 1 && HG.leg[k] === s);
// slots taken in a section
const used = (k, s) =>
  (SEC.includes(s) ? PLATING[HG.pl[k]].slots : 0) +
  (mounts(KIND[k]).includes(s) ? inMount(k, s).slots || 0 : 0) +
  Object.entries(HG.mod[k][s]).reduce((a, [x, n]) => a + n * MOD[x].slots, 0) +
  (s === 'CT' ? ENGINE[HG.eng[k]].slots + ({ none: 0, both: 2 }[HG.lo[k].CM] ?? 1) : 0) +
  (s === 'HP' ? HG.ac[k].acc + HG.ac[k].turn : 0) +
  (/L$/.test(s) && legHas(k, s) ? 1 : 0);
// the first section with more in it than it holds
const crammed = k => Object.keys(KIND[k].room).find(s => used(k, s) > KIND[k].room[s]);
// tonnes of one kind of actuator, and what they all multiply
const motor = (k, a) => HG.ac[k][a] * ACTUATOR.t * KIND[k].t,
  push = (k, a, e = HG.eng[k]) => (ENGINE[e].power / KIND[k].need) ** PUSH[a],
  lively = k =>
    Object.fromEntries(Object.entries(HG.ac[k]).map(([a, n]) => [a, (1 + n * ACTUATOR[a]) * push(k, a)]));
// tonnes, to one decimal place
const load = k =>
  +[
    KIND[k].base,
    ENGINE[HG.eng[k]].t,
    ...extras(k).map(([, x, n]) => MOD[x].t * n),
    ...[...KIND[k].slots, 'CM'].map(s => inMount(k, s).t),
    ...SEC.map(s => plating(k, s)),
    ...Object.keys(HG.ac[k]).map(a => motor(k, a)),
  ]
    .reduce((a, t) => a + t, 0)
    .toFixed(1);
try {
  const d = stored('sumi-mech-hangar');
  if (d) {
    if (PICK.includes(d.kind)) HG.kind = d.kind;
    for (const k of MINE) {
      for (const sl of [...KIND[k].slots, 'CM'])
        // rare guns belong to a campaign
        if (fits2(sl, k).includes(d.lo?.[k]?.[sl]) && !WP[d.lo[k][sl]]?.of) HG.lo[k][sl] = d.lo[k][sl];
      for (const s of SEC) {
        const v = d.ar?.[k]?.[s];
        if (Number.isInteger(v) && Math.abs(v) <= PLATE.max) HG.ar[k][s] = v;
      }
      for (const a in HG.ac[k]) {
        const v = d.ac?.[k]?.[a];
        if (Number.isInteger(v) && v >= 0 && v <= ACTUATOR.max) HG.ac[k][a] = v;
      }
      if (d.leg?.[k] === 'RL') HG.leg[k] = 'RL';
      if (ENGINE[d.eng?.[k]]) HG.eng[k] = d.eng[k];
      if (PLATING[d.pl?.[k]]) HG.pl[k] = d.pl[k];
      if (d.mod?.[k])
        for (const s in HG.mod[k]) {
          HG.mod[k][s] = {};
          for (const x in MOD) {
            const n = d.mod[k][s]?.[x];
            // rare ones belong to a campaign, and some only fit one mech
            if (MOD[x].of || (MOD[x].only ?? k) !== k || (MOD[x].jump && !suits(x, k))) continue;
            if (MOD[x].in.includes(s) && Number.isInteger(n) && n > 0 && n <= MOD[x].max) HG.mod[k][s][x] = n;
          }
        }
      if (d.mod?.[k] && !d.jets) rejet(k, HG.mod[k]);
      // a fit saved before countermeasures existed may have no weight to spare for them
      if (d.lo?.[k] && !d.lo[k].CM && load(k) > KIND[k].t) HG.lo[k].CM = 'none';
    }
  } else if (localStorage.getItem('sumi-mech-gun') === 'flak') HG.lo.frilled.RA = 'flak';
} catch {}
const spare = k => KIND[k].t - load(k),
  quick = k => 1 + 0.15 * clamp(spare(k) / (KIND[k].t * 0.5), 0, 1);
// heat a second it can shed beyond what the engine makes. run: 0 standing, 1 flat out
const cooling = (k, run) => {
  const sinks = extras(k).reduce((a, [, x, n]) => a + (x === 'sink' ? n : 0), 0),
    f = heatFlow(KIND[k], ENGINE[HG.eng[k]], sinks, run, glass({ mod: HG.mod[k], hp: {} }).warm);
  return +(f.shed - f.make).toFixed(1);
};
// metres it sees on a clear day, and metres its shots stray at 300
const sight = k => Math.round(SIGHT.range * SIGHT.mine * (HG.mod[k].HD.optics ? MOD.optics.see : 1)),
  off = (k, run) => +(stray({ mod: HG.mod[k], hp: {} }, run) * 300).toFixed(1);
// why it can't go into a fight, or nothing if it can
const unfit = k => {
  const w = load(k),
    over = +(w - KIND[k].t).toFixed(1),
    full = crammed(k);
  if (HG.eng[k] === 'none') return 'No engine. It can’t fight without one';
  if (!KIND[k].built && KIND[k].slots.every(s => HG.lo[k][s] === 'none')) return 'No weapons fitted';
  if (over > 0) return `${w} of ${KIND[k].t} t. Take ${over} t off to launch`;
  return full ? `Too much in the ${(KIND[k].places?.[full] ?? AREA[full]).toLowerCase()}` : '';
};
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
  game.me = mk(k, HG.lo[k], false, HG.ar[k], structuredClone(inside(k)));
  game.pos = game.me.p;
  mechs[0] = game.me;
  game.pos.set(keep[0], keep[1], keep[2]);
  game.me.yaw = game.me.ty = keep[3];
  game.me.bonus = quick(k);
  game.me.act = lively(k);
  WHO.cpu.n = game.me.K.name;
  const on = mounts(game.me.K).filter(s => game.me.sl[s] !== 'none');
  $('right').innerHTML = on
    .map(
      s =>
        `<div class="w" id="w-${s}"><span>${WP[game.me.sl[s]].n}</span>${capOf(keyOf(s))}<div class="bar"><i></i></div></div>`,
    )
    .join('');
  const cm = CM[game.me.cm];
  if (cm.t)
    $('right').innerHTML +=
      `<div class="w" id="w-CM"><span>${cm.n}</span>${capOf(cm.flares ? '[KeyC]' : 'Automatic')}<div class="bar"><i></i></div></div>`;
  $('right').innerHTML += ewarRows();
  $('bF').hidden = !cm.flares;
  // no bar for what it hasn't got
  $('fl').hidden = !jets(game.me).lift;
  const lab = (b, ss) => {
    // drones have a button of their own
    const w = ss.filter(s => on.includes(s) && !WP[game.me.sl[s]].uses);
    $(b).hidden = !w.length;
    if (w.length) $(b).textContent = WP[game.me.sl[w[0]]].s;
  };
  lab('bC', ['RA']);
  lab('bL', ['LA']);
  lab('bM', ['CT', 'LT', 'RT']);
  const fl = on.some(s => WP[game.me.sl[s]].ty === 'flak');
  $('cone').style.display = fl ? '' : 'none';
  $('brk').style.display = fl ? 'none' : '';
  pose(game.me, 0);
};
const paintHangar = () => {
  const k = HG.kind,
    K = KIND[k],
    w = load(k),
    over = +(w - K.t).toFixed(1),
    names = [...mounts(K), 'CM']
      .filter(s => inMount(k, s).t || K.built?.[s])
      .map(s => inMount(k, s).n.toLowerCase()),
    armour = SEC.reduce((a, s) => a + plate(k, s), 0),
    act = lively(k),
    top = K.spd * quick(k) * act.spd,
    acc = (K.acc || USUAL.acc) * act.acc,
    turn = K.turn * act.turn,
    net = run => cooling(k, run),
    J = jets({ K, mod: HG.mod[k], hp: {} }),
    up = K.jv * J.lift;
  for (const b of document.querySelectorAll('[data-mech]'))
    b.setAttribute('aria-pressed', b.dataset.mech === k);
  for (const [i, d] of [
    ['prevm', -1],
    ['nextm', 1],
  ]) {
    const to = PICK[(PICK.indexOf(k) + d + PICK.length) % PICK.length];
    $(i).querySelector('svg').innerHTML = `<use href="#i-${to}"/>`;
    $(i).querySelector('span').textContent = KIND[to].split ?? KIND[to].name;
  }
  const Q = quirkOf(k);
  $('mdesc').innerHTML =
    K.desc + (Q ? ` <em class="good">${Q.good}.</em> <em class="bad">${Q.bad}.</em>` : '');
  $('stats').innerHTML = [
    ['Top speed', `${Math.round(top * 3.6)} km/h`, top / 75],
    ['Acceleration', acc > 2.4 ? 'Brisk' : acc > 1.5 ? 'Fair' : 'Slow', acc / 7.1],
    ['Armour', Math.round(armour), armour / 2000],
    [
      'Cooling',
      net(1) < 0 ? 'Overheats at a run' : `${net(0)}, running ${net(1)}`,
      Math.max(0.02, net(1)) / 16,
      net(1) < 1,
    ],
    ['Sight', `${sight(k)} m`, sight(k) / 750],
    ['Stray', `±${off(k, 0)}, running ±${off(k, 1)} m`, 1.6 / (off(k, 0) + off(k, 1))],
    ['Turning', turn > 1.5 ? 'Quick' : turn > 1 ? 'Steady' : 'Ponderous', turn / 3.1],
    [
      'Jump jets',
      !up ? 'None' : up > 1.1 ? 'Strong' : up < 0.95 ? 'Short hops' : 'Fair',
      (K.burn * J.burn * up) / 4.5,
    ],
  ]
    .map(
      ([n, v, f, hot]) =>
        `<div>${n}<b>${v}</b><div class="bar${hot ? ' hot' : ''}"><i style="transform:scaleX(${clamp(f, 0, 1)})"></i></div></div>`,
    )
    .join('');
  const stop = unfit(k);
  $('wt').classList.toggle('over', !!stop);
  $('wt').querySelector('i').style.transform = `scaleX(${Math.min(1, w / K.t)})`;
  const msg =
    stop ||
    `${w} of ${K.t} t${over < 0 && quick(k) > 1.005 ? `. Spare weight adds ${Math.round((quick(k) - 1) * 100)}% speed` : ''}`;
  $('wn').textContent = msg;
  paintBill();
  $('fit').innerHTML =
    `<svg class="mi" aria-hidden="true"><use href="#i-${k}"/></svg><span><b>${K.name}</b> ${K.t} t<small class="${stop ? 'stop' : ''}">${stop || cap(names.join(', '))}</small></span>`;
  $('go').disabled = $('bgo').disabled = $('now').disabled = !!stop || !window.__ready;
  paintFit();
  paintFits();
  paintSquad();
};
const saveH = () => {
  // a campaign keeps its own
  if (C.on) return;
  try {
    localStorage.setItem('sumi-mech-hangar', JSON.stringify({ ...HG, jets: 1 }));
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
  lineUp();
};
const toHangar = () => {
  stopFilm();
  hush();
  setPause(false);
  drop();
  letGo();
  reset();
  stage();
  game.noteTime = 0;
  $('note').style.opacity = $('place').style.opacity = 0;
  $('hud').hidden = $('end').hidden = true;
  $('start').hidden = $('cred').hidden = false;
  showKeys(false);
  S.keep = 0;
  paintHangar();
  if (C.on) return openBase();
  // arriving is over once you have been in a fight
  front(game.front === 'ready' ? 'fight' : game.front);
};
for (const b of document.querySelectorAll('[data-mech]'))
  b.onclick = () => {
    const was = HG.kind;
    if (was === b.dataset.mech) return;
    HG.kind = b.dataset.mech;
    // another mech, another bay
    moveHouse();
    // it rides in from the side its button is on
    if (S.mode === 'bay' && !B.solo) {
      const n = PICK.length,
        step = (PICK.indexOf(HG.kind) - PICK.indexOf(was) + n) % n;
      B.slide = { t: 0, dir: step === 1 ? 1 : -1, fresh: true };
      shop.roll();
    }
    saveH();
    setMech();
    paintHangar();
    buildBay();
  };
$('std').onclick = () => {
  standard(HG.kind);
  saveH();
  setMech();
  paintHangar();
  buildBay();
};
$('hang').onclick = $('chg').onclick = () => {
  // halfway through a job, that is ejecting
  if (game.plan) return eject();
  toHangar();
  openBay();
};

export {
  rejet,
  suits,
  HG,
  bare,
  cooling,
  MINE,
  SOLD,
  PICK,
  BUILT,
  SLOT,
  crammed,
  fits2,
  inMount,
  inside,
  off,
  sight,
  unfit,
  legHas,
  load,
  paintHangar,
  plate,
  push,
  quick,
  used,
  saveH,
  standard,
  lively,
  setMech,
  stage,
  toHangar,
};
