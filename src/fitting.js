// Fitting a mech by hand: a card over each section, a bin of parts, and dragging between the two.
import * as T from 'three';
import { $, clamp } from './core.js';
import { S } from './state.js';
import {
  ACTUATOR,
  AMS,
  CM,
  ENGINE,
  FLARE,
  JUMPS,
  KIND,
  MOD,
  NIGHT,
  PLATE,
  PLATING,
  RNG,
  SEC,
  SIGHT,
  WEATHER,
  WP,
} from './balance.js';
import { icon } from './icons.js';
import { glass, jets, leafy, lockTime, mounts, reach, trackTime } from './kit.js';
import { cam } from './ink.js';
import { shop } from './sound.js';
import {
  HG,
  SLOT,
  fits2,
  cooling,
  legHas,
  load,
  off,
  sight,
  paintHangar,
  plate,
  push,
  quick,
  saveH,
  setMech,
  suits,
  used,
} from './hangar.js';
import { fitDeal } from './base.js';
import { copy, paste } from './layouts.js';
import { C, sells, tag } from './company.js';
import { B, buildBay, paintInfo, setX, view2 } from './bay.js';
import { keyed } from './keys.js';

/* ---------- the sections, and what each one takes ---------- */
// HP holds the hip motors. It has no armour of its own
const AREA = {
  HD: 'Head',
  RT: 'Right torso',
  RA: 'Right arm',
  HP: 'Hips',
  RL: 'Right leg',
  CT: 'Core',
  LT: 'Left torso',
  LA: 'Left arm',
  LL: 'Left leg',
};
// the component each card points at, and the section every component belongs to
const POINT = { HD: 'cockpit', CT: 'core', HP: 'hips' },
  HOME = {
    cockpit: 'HD',
    seat: 'HD',
    aerial: 'HD',
    hips: 'HP',
    gyro: 'HP',
    wLA: 'LA',
    wRA: 'RA',
    wLT: 'LT',
    wRT: 'RT',
    wCT: 'CT',
  };
const secOf = c => (AREA[c] ? c : HOME[c] || 'CT'),
  pointOf = s => POINT[s] || s;

/* ---------- parts are named by a letter for the kind, then which one: w:cannon, c:flare, a:spd, e:possum (engine),
   p:foam (plating), m:sink (extra) ---------- */
const MOTOR = {
  spd: ['Speed actuator', 'top speed. One fits in each leg.', 'top speed'],
  acc: ['Pick-up actuator', 'to how fast you get going. Two fit in the hips.', 'pick-up'],
  turn: ['Agility actuator', 'to how fast the legs and torso turn. Two fit in the hips.', 'turning'],
};
const all = (o, p) =>
  Object.keys(o)
    // what is built in isn't a part
    .filter(x => x !== 'none' && !o[x].built)
    .map(x => p + x);
// the groups, each with its own colour (in styles.css) and drawer: a letter, a name, what's in it, and the part
// whose drawing stands for them all
const BIN = [
  ['w', 'Weapons', all(WP, 'w:'), 'w:cannon'],
  ['e', 'Engine', all(ENGINE, 'e:'), 'e:'],
  ['k', 'Cooling', ['m:sink'], 'm:sink'],
  ['p', 'Armour', [...all(PLATING, 'p:'), 'm:pad'], 'p:'],
  [
    'h',
    'Sensors',
    [
      ...Object.keys(MOD)
        .filter(x => MOD[x].eye)
        .map(x => 'm:' + x),
      'm:computer',
      'm:scanner',
    ],
    'm:optics',
  ],
  [
    'l',
    'Moving',
    [
      'a:spd',
      'a:acc',
      'a:turn',
      ...Object.keys(MOD)
        .filter(x => MOD[x].jump)
        .map(x => 'm:' + x),
      'm:jets',
      'm:gyro',
    ],
    'a:spd',
  ],
  ['x', 'Support', ['c:flare', 'c:ams', 'm:loader', 'm:jammer', 'm:hush', 'm:drone', 'm:smoke'], 'c:flare'],
];
const GROUP = Object.fromEntries(BIN.flatMap(([l, , its]) => its.map(it => [it, l])));
GROUP['w:claw'] = GROUP['w:maul'] = GROUP['w:hook'] = GROUP['w:spine'] = GROUP['w:sting'] = 'w';
const TABLE = { w: WP, c: CM, e: ENGINE, p: PLATING, m: MOD };
const id = it => it.slice(2),
  what = it => TABLE[it[0]][id(it)],
  nameOf = it => (it[0] === 'a' ? MOTOR[id(it)][0] : what(it).n),
  size = it => (it[0] === 'a' || it[0] === 'c' ? 1 : what(it).slots),
  slots = n => `${n} slot${n === 1 ? '' : 's'}`;
const heavy = it => {
  const k = HG.kind;
  if (it[0] === 'a') return `${(ACTUATOR.t * KIND[k].t).toFixed(1)} t`;
  if (it[0] !== 'p') return `${what(it).t} t`;
  // plating has no weight of its own. It changes what the chassis armour weighs
  const all = SEC.reduce((a, s) => a + plate(k, s) / PLATING[HG.pl[k]].k, 0) / PLATE.perTonne,
    d = all * (what(it).w - 1);
  return `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(1)} t`;
};
const plates = s => HG.ar[HG.kind][s] + PLATE.max,
  other = s => (s === 'LL' ? 'RL' : 'LL'),
  has = c => [c, 'both'].includes(HG.lo[HG.kind].CM),
  spareIn = s => KIND[HG.kind].room[s] - used(HG.kind, s),
  inCore = it => (it[0] === 'e' ? HG.eng : HG.pl)[HG.kind] === id(it);

// what a section is called on the mech in the bay
const called = s => KIND[HG.kind].places?.[s] ?? AREA[s],
  low = s => called(s).toLowerCase();
const list = a => a.join(', ').replace(/, ([^,]*)$/, ' or $1');
// why a section never takes a part, or nothing if it does
const wrong = (it, to) => {
  const k = HG.kind;
  if (it[0] === 'c') return to !== 'CT' ? 'Countermeasures go in the core.' : '';
  if (it[0] === 'e') return to !== 'CT' ? 'The engine goes in the core.' : '';
  if (it[0] === 'p')
    return to !== 'CT' ? 'Drop plating on the core. It covers the whole mech from there.' : '';
  if (it[0] === 'm') {
    const { in: n, only = k } = what(it);
    if (only !== k) return `${nameOf(it)}: only the ${KIND[only].name} has the aerials for it.`;
    const { jump, from, to: most } = what(it);
    if ((jump || id(it) === 'jets') && !KIND[k].jv) return `The ${KIND[k].name} is too heavy to jump.`;
    if (jump && !suits(id(it), k))
      return `${nameOf(it)}: only for mechs ${!from ? `up to ${most} t` : most < 1e3 ? `of ${from} to ${most} t` : `of ${from} t and up`}.`;
    if (n.includes(to)) return '';
    const names = [
      ...new Set(
        n.map(
          s => ({ LT: 'torsos', RT: 'torsos', LA: 'arms', RA: 'arms', LL: 'legs', RL: 'legs' })[s] || low(s),
        ),
      ),
    ];
    return `${nameOf(it)}: only in the ${list(names)}.`;
  }
  if (it === 'a:spd') return !/L$/.test(to) ? 'Speed actuators go in the legs.' : '';
  if (it[0] === 'a') return to !== 'HP' ? `${nameOf(it)}s go in the hips.` : '';
  if (!SLOT[to]) return 'Weapons go on the arms and torsos.';
  if (KIND[k].built?.[to])
    return `The ${WP[KIND[k].built[to]].n.toLowerCase()} is all its ${low(to)} can carry. It is part of the mech.`;
  if (!KIND[k].slots.includes(to)) return `The ${KIND[k].name} has no mount on its ${low(to)}.`;
  if (KIND[k].t < what(it).min) return `${nameOf(it)}: only for mechs of ${what(it).min} t and up.`;
  if (what(it).mount && what(it).mount !== to)
    return `${nameOf(it)} can only go on the ${low(what(it).mount)}.`;
  if (KIND[k].only && !fits2(to).includes(id(it)))
    return `${nameOf(it)} is too much for its claws. They hold light guns only.`;
  if (!fits2(to).includes(id(it)))
    return to[1] === 'A' ? `${nameOf(it)} can only go on a torso.` : `${nameOf(it)} can only go on an arm.`;
  return '';
};
// dropped on a part of its own group, it takes that part's place. Weapons, engines and plating always do
const swaps = (it, on) => on && on !== it && GROUP[on] === GROUP[it] && !/[wep]/.test(it[0] + on[0]);
// what it takes the place of when it is put down on a section: what it landed on, or for a sight the one already there
const lands = (it, to, onto) =>
  (to &&
    it[0] === 'm' &&
    ['eye', 'jump'].some(a => what(it)[a]) &&
    within(to).find(q => q[0] === 'm' && q !== it && ['eye', 'jump'].some(a => what(it)[a] && what(q)[a]))) ||
  (swaps(it, onto) ? onto : null);
const partner = (it, s, from = H.from) =>
  s !== from && within(s).find(on => swaps(it, on) && !refuse(it, s, from, on));
// plating is held by its place in the core, but lies in every section
const stays = (it, from, to) => !!to && !!from && (to === from || (it[0] === 'p' && SEC.includes(to)));
// a rare gun can't be ordered: there are only those you own, and none outside a campaign. There, other parts are
// yours, or for sale today, or not to be had. Armour and actuators are always there
const rare = it => 'wm'.includes(it[0]) && !!what(it).of,
  toHand = it => {
    if (!'wecm'.includes(it[0])) return true;
    const deal = (rare(it) || C.on) && fitDeal();
    return deal ? !!deal.store[it] || sells(it) > (deal.buying[it] || 0) : !rare(it);
  },
  // the mark on everything that isn’t standard
  stamp = it => (rare(it) ? `<mark>${what(it).tune ? 'Tuned' : 'Rare'}</mark>` : '');
// why it won't go in right now. `on` is the part it would replace
const refuse = (it, to, from = H.from, on) => {
  const k = HG.kind,
    no = wrong(it, to);
  if (no) return no;
  if (it[0] === 'c' && has(id(it))) return 'Already fitted.';
  if ('ep'.includes(it[0]) && inCore(it)) return 'Already fitted.';
  if (!from && !toHand(it))
    return rare(it) ? `There isn’t another ${nameOf(it)}.` : `${nameOf(it)}: nobody is selling one now.`;
  if (it === 'a:spd' && legHas(k, to)) return `The ${low(to)} already has one.`;
  if (it[0] === 'a' && to === 'HP' && HG.ac[k][id(it)] >= ACTUATOR.max)
    return 'The hips can’t take any more of those.';
  if (it[0] === 'm' && (HG.mod[k][to][id(it)] || 0) >= what(it).max)
    return `The ${low(to)} can’t take ${what(it).max > 1 ? 'any more of those' : 'another'}.`;
  // one set of jets to a leg
  if (it[0] === 'm' && what(it).jump) {
    const had = within(to).find(q => q !== it && what2(q)?.jump);
    if (had && had !== on) return `One set of jets to a leg. Drop it on the ${nameOf(had)} to swap them.`;
  }
  // one sight to a head
  if (it[0] === 'm' && what(it).eye) {
    const had = within(to).find(q => q[0] === 'm' && q !== it && what(q).eye);
    if (had && had !== on) return `One sight to a head. Drop it on the ${nameOf(had)} to swap them.`;
  }
  // room: a move may not leave any section fuller than it can be
  const before = Object.fromEntries(Object.keys(AREA).map(s => [s, spareIn(s)]));
  return trial(it, from, to, on, () => {
    const s = Object.keys(AREA).find(q => spareIn(q) < 0 && spareIn(q) < before[q]);
    if (!s) return '';
    return s === to && it[0] !== 'p'
      ? `${nameOf(it)} needs ${slots(size(it))}. No room in the ${low(s)}.${!on && within(s).some(q => swaps(it, q)) ? ' Drop it on a part of the same colour to swap them.' : ''}`
      : `No room in the ${low(s)}: it’s ${slots(-spareIn(s))} short.`;
  });
};
// moves a part. No `from` means out of the bin, no `to` means back into it
const move = (it, from, to, on) => {
  if (on) {
    move(on, to, null);
    move(it, from, to);
    // the two change places if they can. Otherwise the old one goes back in the bin
    if (from && !refuse(on, from, null)) move(on, null, from);
    return;
  }
  const k = HG.kind,
    lo = HG.lo[k],
    x = id(it);
  if (it[0] === 'e') HG.eng[k] = to ? x : 'none';
  else if (it[0] === 'p') HG.pl[k] = to ? x : 'none';
  else if (it[0] === 'm') {
    const q = HG.mod[k];
    if (from && !--q[from][x]) delete q[from][x];
    if (to) q[to][x] = (q[to][x] || 0) + 1;
  } else if (it[0] === 'c') {
    const set = ['flare', 'ams'].filter(c => (c === x ? !!to : has(c)));
    lo.CM = set.length === 2 ? 'both' : set[0] || 'none';
  } else if (it[0] === 'a') {
    if (from) {
      if (x === 'spd') HG.leg[k] = other(from);
      HG.ac[k][x]--;
    }
    if (to) {
      if (x === 'spd' && !HG.ac[k].spd) HG.leg[k] = to;
      HG.ac[k][x]++;
    }
  } else {
    const old = to ? lo[to] : 'none';
    // two mounts swap if they can. Otherwise what was there goes back in the bin
    if (from) {
      lo[from] = to && fits2(from).includes(old) ? old : 'none';
      if (spareIn(from) < 0) lo[from] = 'none';
    }
    if (to) lo[to] = x;
  }
};
// makes a move, asks something, and puts everything back
const trial = (it, from, to, on, ask) => {
  const k = HG.kind,
    all = ['lo', 'ar', 'ac', 'leg', 'eng', 'pl', 'mod'],
    was = structuredClone(all.map(q => HG[q][k]));
  move(it, from, to, on);
  const a = ask();
  all.forEach((q, i) => (HG[q][k] = was[i]));
  return a;
};
const refit = (it, from, to, on) => {
  move(it, from, to, on);
  saveH();
  setMech();
  paintHangar();
  buildBay();
  if (to) {
    if (it[0] === 'w') B.slot = to;
    if (it[0] === 'c') B.slot = 'CM';
    // the new part slides into place
    B.snap = {
      c: it[0] === 'w' ? 'w' + to : it[0] === 'c' ? 'wCM' : it[0] === 'e' ? 'reactor' : pointOf(to),
      t: 1,
    };
    B.dirty = true;
  }
  to ? shop.fit() : shop.unfit();
};

// one plate more or less on a section
const armour = (s, d) => {
  const k = HG.kind,
    n = plates(s) + d;
  if (n < 0 || n > PLATE.max * 2) return;
  HG.ar[k][s] += d;
  saveH();
  setMech();
  paintHangar();
  buildBay();
  B.snap = { c: pointOf(s), t: 0.4 };
  shop.plate(d > 0);
  hint(`${called(s)}: ${Math.round(plate(k, s))} armour, ${weighs(load(k))}`, load(k) > KIND[k].t);
  const again = q => $('cards').querySelector(`[data-sec=${s}] [data-plate${q}]:enabled`);
  (again(`="${d}"`) || again('')).focus({ preventScroll: true });
};
const weighs = w => {
  const t = KIND[HG.kind].t,
    over = +(w - t).toFixed(1);
  return `${w} of ${t} t${over > 0 ? `, ${over} t too heavy` : ''}.`;
};

/* ---------- picking up and putting down, by dragging or with one tap for each ---------- */
const H = { it: null, from: null, drag: false, over: null, on: null };
let press = null,
  swallow = false;
// a click may follow a drag, on whatever is underneath
const noClick = () => {
  swallow = true;
  setTimeout(() => (swallow = false), 60);
};
const REST = 'Drag parts onto the mech. Pick a section to see what fits it.';
const hint = (t, bad) => {
  $('fhint').textContent = t;
  $('fhint').classList.toggle('bad', !!bad);
};
// what a part would replace in a section
const ousted = (it, s, on) => {
  const k = HG.kind;
  if (stays(it, H.from, s) || wrong(it, s)) return null;
  const old =
    it[0] === 'w'
      ? HG.lo[k][s] !== 'none' && 'w:' + HG.lo[k][s]
      : it[0] === 'e'
        ? HG.eng[k] !== 'none' && 'e:' + HG.eng[k]
        : it[0] === 'p'
          ? HG.pl[k] !== 'none' && 'p:' + HG.pl[k]
          : on;
  return old && old !== it ? old : null;
};
const mark = () => {
  for (const c of $('cards').children) {
    const s = c.dataset.sec,
      home = H.it && stays(H.it, H.from, s),
      no = H.it && !home && refuse(H.it, s) && !partner(H.it, s);
    c.classList.toggle('yes', !!H.it && !home && !no);
    c.classList.toggle('no', !!no);
    c.classList.toggle('over', !!H.it && s === H.over);
    c.classList.toggle('sel', !H.it && drawer === s);
  }
  for (const b of document.querySelectorAll('#bay .it')) {
    b.classList.toggle('held', b.dataset.it === H.it && (b.dataset.from || null) === H.from);
    // the part that would make way
    const s = b.closest('.sec')?.dataset.sec;
    b.classList.toggle('swap', !!H.it && !!s && s === H.over && b.dataset.it === ousted(H.it, s, H.on));
  }
  $('out').hidden = !H.from;
  $('bay').classList.toggle('dragging', H.drag);
  const hot = H.it && H.over && !refuse(H.it, H.over, H.from, H.on) ? pointOf(H.over) : null;
  if (hot !== B.hot) {
    B.hot = hot;
    B.dirty = true;
  }
};
const release = () => {
  H.it = H.from = H.over = H.on = press = null;
  H.drag = false;
  $('ghost').hidden = true;
  mark();
  paintInfo();
};
const hold = (it, from) => {
  untip();
  H.it = it;
  H.from = from || null;
  H.over = H.on = null;
  if (B.solo) view2(false);
  if (B.want) setX(0);
  hint(`${nameOf(it)}: choose a section${from ? ', or take it out' : ''}. Esc puts it back.`);
  mark();
  paintInfo(it);
};
// puts the held part down on a section, or in the bin if there isn't one
// `onto` is the part it landed on
const put = (to, onto) => {
  const { it, from } = H;
  if (!it) return;
  if (stays(it, from, to)) {
    release();
    return hint(REST);
  }
  const on = lands(it, to, onto),
    old = to && ousted(it, to, on),
    no = to ? refuse(it, to, from, on) : '';
  if (no) {
    if (H.drag) release();
    return hint(no, true);
  }
  release();
  if (to || from) refit(it, from, to, on);
  hint(
    !to && !from
      ? REST
      : to
        ? `${nameOf(it)} fitted: ${low(to)}${old ? `, in place of the ${nameOf(old)}` : ''}.`
        : `${nameOf(it)} taken out.${it[0] === 'p' ? ' Back to the chassis armour.' : ''}`,
  );
};
const ray = new T.Raycaster(),
  np = new T.Vector2();
// the section under the pointer: its card, or that part of the mech itself
const under = (x, y) => {
  const e = document.elementFromPoint(x, y),
    card = e?.closest('.sec');
  if (card) return [card.dataset.sec, e.closest('.it')?.dataset.it];
  if (e !== $('c') || !B.root) return [null];
  np.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
  cam.updateMatrixWorld();
  ray.setFromCamera(np, cam);
  const c = ray.intersectObject(B.root, true)[0]?.object.userData.cp;
  return [c ? secOf(c) : null];
};
const drift = (x, y) => {
  $('ghost').style.transform = `translate(${x}px,${y}px) translate(-50%,-115%)`;
  const [s, onto] = under(x, y),
    on = lands(H.it, s, onto);
  if (s === H.over && on === H.on) return;
  H.over = s;
  H.on = on;
  mark();
  const home = stays(H.it, H.from, s),
    no = s && !home && refuse(H.it, s, H.from, on);
  let t = '',
    bad = !!no;
  if (no) t = no;
  else if (home) t = 'Drop it here to leave it where it was.';
  else if (!s && !H.from && H.it[0] === 'p') t = 'Drop it on the core.';
  else if (s || H.from) {
    const w = trial(H.it, H.from, s, on, () => load(HG.kind)),
      old = s && ousted(H.it, s, on);
    t = `${s ? called(s) + (old ? `, in place of the ${nameOf(old)}` : '') : 'Drop it to take it out'}: ${weighs(w)}`;
    bad = w > KIND[HG.kind].t;
  } else t = 'Drop it on a section of the mech.';
  hint(t, bad);
};
const lift = () => {
  hold(press.it, press.from);
  H.drag = true;
  H.over = undefined;
  $('ghost').innerHTML = icon(H.it) + nameOf(H.it);
  $('ghost').className = 'g-' + GROUP[H.it];
  $('ghost').hidden = false;
  mark();
  drift(press.x, press.y);
};
$('bay').addEventListener('pointerdown', e => {
  untip();
  swallow = false;
  const b = e.target.closest('.it');
  if (!b || e.button || press) return;
  press = { it: b.dataset.it, from: b.dataset.from || null, x: e.clientX, y: e.clientY, id: e.pointerId };
  // a finger has to rest a moment first, so that the list can still be scrolled
  if (e.pointerType === 'touch') {
    const p = press;
    setTimeout(() => press === p && !H.drag && lift(), 170);
  }
});
addEventListener('pointermove', e => {
  if (!press || e.pointerId !== press.id) return;
  const far = Math.hypot(e.clientX - press.x, e.clientY - press.y);
  if (H.drag) drift(e.clientX, e.clientY);
  else if (far > 6) {
    if (e.pointerType === 'touch') press = null;
    else {
      lift();
      drift(e.clientX, e.clientY);
    }
  }
});
addEventListener('pointerup', e => {
  if (!press || e.pointerId !== press.id) return;
  if (H.drag) {
    noClick();
    put(...under(e.clientX, e.clientY));
  }
  press = null;
});
addEventListener('pointercancel', e => {
  if (!press || e.pointerId !== press.id) return;
  if (H.drag) {
    release();
    hint(REST);
  }
  press = null;
});
addEventListener('touchmove', e => H.drag && e.preventDefault(), { passive: false });
addEventListener('contextmenu', e => S.mode === 'bay' && e.target.closest?.('.it') && e.preventDefault());
$('bay').addEventListener(
  'click',
  e => {
    if (!swallow) return;
    swallow = false;
    e.stopPropagation();
    e.preventDefault();
  },
  true,
);
$('bay').addEventListener('click', e => {
  const b = e.target.closest('.it'),
    card = e.target.closest('.sec');
  if (e.target.closest('#out')) return put(null);
  if (H.it && card) {
    // the held part itself: put it back
    if (b && b.dataset.it === H.it && b.dataset.from === H.from) return put(H.from);
    return put(card.dataset.sec, b?.dataset.it);
  }
  const tab = e.target.closest('[data-tab]');
  if (tab) return open(tab.dataset.tab);
  const p = e.target.closest('[data-plate]');
  if (p) return armour(card.dataset.sec, +p.dataset.plate);
  if (b) {
    const from = b.dataset.from || null;
    if (H.it === b.dataset.it && H.from === from) {
      release();
      return hint(REST);
    }
    if (from && b.dataset.it[0] === 'w') B.slot = from;
    if (b.dataset.it[0] === 'c' && from) B.slot = 'CM';
    return hold(b.dataset.it, from);
  }
  if (card) {
    const s = card.dataset.sec,
      c = pointOf(s);
    // the pane shows what fits it, until you pick it again
    open(drawer === s ? 'w' : s);
    B.sel = drawer === s ? c : null;
    B.dirty = true;
    paintInfo();
  }
});
// details of a part, once the pointer or the keyboard has rested on it for half a second
// (less on a button that's only a drawing)
const TIP = 500,
  SOON = 150;
// what the buttons on the shoulders and beside the armour do: a heading, and a sentence worked out when it's wanted
const DOES = {};
const does = b => DOES[b.dataset.plate || b.id];
for (const d of [-1, 1])
  DOES[d] = [
    d < 0 ? 'Less armour' : 'More armour',
    b => {
      const s = b.closest('.sec').dataset.sec,
        k = HG.kind,
        P = PLATING[HG.pl[k]],
        was = plate(k, s);
      HG.ar[k][s] += d;
      const now = plate(k, s);
      HG.ar[k][s] -= d;
      const t = (((Math.abs(now - was) / P.k) * P.w) / PLATE.perTonne).toFixed(1);
      return `${called(s)}: from ${Math.round(was)} to ${Math.round(now)}. ${d < 0 ? `Frees ${t} t for other things.` : `Adds ${t} t.`}`;
    },
  ];
// a held part hides what other parts say, but a button still explains itself unless you are dragging
const busy = b => (does(b) ? H.drag : H.it);
let tipOn = null,
  tipAt;
const untip = () => {
  clearTimeout(tipAt);
  tipOn?.removeAttribute('aria-describedby');
  tipOn = null;
  $('tip').hidden = true;
};
const tip = b => {
  if (!b.isConnected || busy(b)) return;
  const e = $('tip'),
    r = b.getBoundingClientRect();
  const say = does(b);
  e.className = say ? 'do' : 'g-' + GROUP[b.dataset.it];
  e.innerHTML = say
    ? `<h3>${say[0]}</h3><p>${say[1](b)}</p>`
    : details(b.dataset.it, b.closest('.sec')?.dataset.sec);
  e.hidden = false;
  b.setAttribute('aria-describedby', 'tip');
  // beside the part, on whichever side has room. Under a button, so as not to hide the next one
  const w = e.offsetWidth,
    x = say
      ? (r.left + r.right - w) / 2
      : r.left - w - 10 > 0 && (r.left > innerWidth / 2 || r.right + w + 10 > innerWidth)
        ? r.left - w - 10
        : r.right + 10;
  e.style.left = `${clamp(x, 6, innerWidth - w - 6)}px`;
  e.style.top = `${clamp(say ? r.bottom + 8 : r.top - 8, 6, Math.max(6, innerHeight - e.offsetHeight - 6))}px`;
};
for (const [on, off] of [
  ['pointerover', 'pointerout'],
  ['focusin', 'focusout'],
]) {
  $('bay').addEventListener(on, e => {
    const b = e.target.closest('.it, [data-do]');
    if (!b || b === tipOn || busy(b) || e.pointerType === 'touch') return;
    if (on === 'focusin' && !b.matches(':focus-visible')) return;
    untip();
    tipOn = b;
    tipAt = setTimeout(() => tip(b), does(b) ? SOON : TIP);
  });
  $('bay').addEventListener(off, e => {
    if (tipOn && !tipOn.contains(e.relatedTarget)) untip();
  });
}
$('bay').addEventListener('scroll', () => untip(), true);
// first refusal of a key, before the bay's own: true if it was used
const fitKey = e => {
  if (e.code === 'Escape' && H.it) {
    release();
    hint(REST);
    return true;
  }
  const b = (e.code === 'Delete' || e.code === 'Backspace') && e.target.closest?.('.it[data-from]');
  if (!b) return false;
  e.preventDefault();
  hold(b.dataset.it, b.dataset.from);
  put(null);
  return true;
};

/* ---------- the cards and the bin ---------- */
// everything in a section, one after the other, from the plating inwards
const within = s => {
  const k = HG.kind,
    out = [];
  if (SEC.includes(s) && HG.pl[k] !== 'none') out.push('p:' + HG.pl[k]);
  if (s === 'CT' && HG.eng[k] !== 'none') out.push('e:' + HG.eng[k]);
  if (KIND[k].built?.[s]) out.push('w:' + KIND[k].built[s]);
  if (KIND[k].slots.includes(s) && HG.lo[k][s] !== 'none') out.push('w:' + HG.lo[k][s]);
  if (s === 'CT') for (const c of ['flare', 'ams']) if (has(c)) out.push('c:' + c);
  if (s === 'HP') for (const a of ['acc', 'turn']) for (let i = 0; i < HG.ac[k][a]; i++) out.push('a:' + a);
  if (/L$/.test(s) && legHas(k, s)) out.push('a:spd');
  for (const x in HG.mod[k][s]) for (let i = 0; i < HG.mod[k][s][x]; i++) out.push('m:' + x);
  return out;
};
// names short enough for a card
const SHORT = {
  'w:mg': 'Machine gun',
  'c:ams': 'Anti-missile',
  'a:spd': 'Speed',
  'a:acc': 'Pick-up',
  'a:turn': 'Agility',
  'm:pad': 'Padding',
  'm:optics': 'Optics',
  'm:computer': 'Aiming',
  'm:scope': 'Scope',
  'm:cooled': 'Thermal',
  'm:smoke': 'Smoke',
  'm:scanner': 'Scanner',
  'm:loader': 'Loader',
  'm:jets': 'Booster',
  ...Object.fromEntries(
    Object.keys(MOD)
      .filter(x => MOD[x].jump)
      .map(x => ['m:' + x, JUMPS[MOD[x].jump].n]),
  ),
  'm:gyro': 'Gyro',
  'm:hush': 'Lyrebird',
  'm:drone': 'Drones',
  'p:weave': 'Weave',
  'p:foam': 'Foam',
};
const pc = v => `${v < 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)}%`;
// what the mech gets from a part, as a few very short figures, the most telling first
const gives = (it, s) => {
  const x = id(it),
    k = HG.kind,
    K = KIND[k],
    D = what2(it);
  if (it[0] === 'w') {
    // a loader in the same section speeds it up
    if (D.uses) return [`+${Math.round(D.mend * 100)}% armour`, `×${D.uses}`];
    const cd = D.cd * (s && HG.mod[k][s]?.loader ? MOD.loader.cd : 1);
    return [`${nf((D.dmg * (D.cnt || 1)) / cd)} dps`, `${nf(D.heat / cd)} heat/s`];
  }
  if (it[0] === 'e') return [`${topSpeed(x)} km/h`, `${D.heat} heat/s`];
  if (it[0] === 'p') return [`×${D.k}`];
  if (it === 'a:spd') return [`+${Math.round(K.spd * quick(k) * push(k, 'spd') * ACTUATOR.spd * 3.6)} km/h`];
  if (it[0] === 'a') return [pc(ACTUATOR[x])];
  if (x === 'flare') return [`${FLARE.cnt} decoys`];
  if (x === 'ams') return [`${AMS.range} m`];
  if (D.jump) return [`×${D.lift} jump`, `×${D.burn} burn`, `${nf(D.hot / 2)} heat/s`];
  return {
    sink: [`−${D.cool} heat/s`],
    pad: [`${pc(-D.cut)} dmg`],
    optics: [`${pc(D.see - 1)} sight`],
    scope: [`${pc((D.far ?? 1) - 1)} zoomed`],
    fogeye: [`×${D.murk} in fog`],
    cooled: [`${pc((D.heat ?? 1) - 1)} thermal`],
    owl: [`×${D.dark} at night`],
    barn: [`×${D.murk} fog, night`, `${pc((D.heat ?? 1) - 1)} thermal`, `${D.warm} heat/s`],
    smoke: [`${D.uses} walls`],
    computer: [`${pc(D.still - 1)} stray`],
    scanner: [`${D.range} m`],
    loader: [`${pc(D.cd - 1)} reload`],
    jets: [`${pc(D.lift)} jump`],
    gyro: [`${pc(D.move - 1)} shake`],
    jammer: [`${pc(-(D.jam ?? 0))} their aim`],
    hush: [`${pc(-(D.jam ?? 0))} their aim`],
    drone: [`${D.launches} launches`],
  }[x];
};
const topSpeed = eng => {
  const k = HG.kind;
  return Math.round(KIND[k].spd * quick(k) * (1 + HG.ac[k].spd * ACTUATOR.spd) * push(k, 'spd', eng) * 3.6);
};
// a part, as tall as the slots it takes
const chip = (it, s, cost) => {
  const n = size(it),
    v = gives(it, s);
  if (what2(it)?.built)
    return `<div class="it fixed g-w" style="--n:${n}" title="${what(it).d}"><span class="bd">${icon(it)}<span>${nameOf(it)}</span><em>${v[0].replace(/ (\S{4,})$/, '<s> $1</s>')}</em><small>${v.map(q => `<q>${q}</q>`).join(' ')}</small></span></div>`;
  return `<button class="it g-${GROUP[it]}${cost ? ' buy' : ''}${rare(it) ? ' rare' : ''}" style="--n:${n}" data-it="${it}" data-from="${it[0] === 'p' ? 'CT' : s}" aria-label="${nameOf(it)}${rare(it) ? ', rare' : ''}, ${low(s)}, ${slots(n)}, ${v.join(', ')}${cost > 0 ? `, to buy for $${cost}k` : cost ? ', not for sale now' : ''}. Pick up"><span class="bd">${icon(it)}<span>${SHORT[it] || nameOf(it)}</span><em>${v[0].replace(/ (\S{4,})$/, '<s> $1</s>')}</em><small>${v.map(q => `<q>${q}</q>`).join(' ')}</small></span>${cost > 0 ? `<b class="cost">$<s>${cost}k</s></b>` : cost ? '<b class="cost none">✕</b>' : ''}</button>`;
};
const card = (s, fresh) => {
  const k = HG.kind,
    room = KIND[k].room[s],
    n = plates(s),
    skin = SEC.includes(s),
    left = spareIn(s),
    step = (d, sign, say, off) =>
      `<button data-do data-plate="${d}" aria-label="${say} armour, ${low(s)}" ${off ? 'disabled' : ''}>${sign}</button>`;
  // armour, from thin and pale to thick and dark
  const marks = Array.from(
    { length: PLATE.max * 2 + 1 },
    (_, i) => `<u${i <= n ? ' class="on"' : ''}></u>`,
  ).join('');
  const count = `${room - left} of ${slots(room)} used`;
  // Right becomes R where there's no room for it
  const name = called(s).replace(/^(\w)(\w+) /, '$1<s class="side">$2</s> '),
    arm = Math.round(plate(k, s));
  const head = `<button class="sh" title="${called(s)}: ${skin ? `${arm} armour, ` : ''}${count}" aria-label="${called(s)}${skin ? `, ${arm} armour` : ''}, ${count}. Show what fits"><span>${name} <b class="${left < 0 ? 'bad' : left ? '' : 'full'}">${room - left}/${room}<s> slots</s></b></span>${skin ? `<i class="lv${n}" aria-hidden="true">${marks}<b>${arm}</b></i>` : ''}</button>`;
  return `<div class="sec" data-sec="${s}"><div class="pl">${skin ? step(-1, '−', 'Less', !n) : ''}${head}${skin ? step(1, '+', 'More', n >= PLATE.max * 2) : ''}</div><div class="in">${within(
    s,
  )
    .map((it, i) => chip(it, s, fresh?.[s]?.[i]))
    .join(
      '',
    )}${Array.from({ length: Math.max(0, left) }, (_, i) => (!i && s === 'CT' && HG.eng[k] === 'none' ? '<div class="fr need">Needs an engine</div>' : '<div class="fr"></div>')).join('')}</div></div>`;
};
// the drawer that's open: one of the bin's letters, or a section, for everything that fits there
let drawer = 'w';
const open = d => {
  drawer = d;
  if (!AREA[d] && B.sel) {
    B.sel = null;
    B.dirty = true;
    paintInfo();
  }
  paintBin();
  $('bin').scrollTop = 0;
  mark();
};
// one line about a part, for this mech
const line = it => {
  const x = id(it),
    D = what2(it);
  if (it[0] === 'w') return `${gives(it)[0]}, ${RNG[x][1]}`;
  if (it[0] === 'e') return `${topSpeed(x)} km/h, ${D.heat} heat/s`;
  if (it[0] === 'p') return `×${D.k} armour`;
  if (it[0] === 'a') return `+${Math.round(ACTUATOR[x] * 100)}% ${MOTOR[x][2]}`;
  if (it[0] === 'c') return x === 'flare' ? 'Decoys, on C' : 'Shoots missiles down';
  return D.s;
};
const what2 = it => (it[0] === 'a' ? null : what(it));
const own = ([c, t], mark) => `<b class="${c}">${mark}${t}</b>`;
const row = (it, deal) => {
  const to = AREA[drawer] ? [drawer] : Object.keys(AREA),
    on = 'ep'.includes(it[0]) && inCore(it),
    no = !on && !to.some(s => !refuse(it, s, null) || partner(it, s, null)),
    n = size(it),
    z = `<i>${'<u></u>'.repeat(n)}</i>${n}${it[0] === 'p' ? ' each' : n > 4 ? '' : n > 1 ? ' slots' : ' slot'}`;
  return `<button class="it g-${GROUP[it]}${on ? ' on' : ''}${no ? ' full' : ''}${rare(it) ? ' rare' : ''}" data-it="${it}">${icon(it)}<span>${nameOf(it)}</span><em>${heavy(it)}</em><small>${line(it)}</small><small>${on ? 'Fitted' : z}</small>${deal ? own(deal.owned(it), stamp(it)) : ''}</button>`;
};
const paintBin = () => {
  untip();
  const s = AREA[drawer] && drawer;
  $('tabs').innerHTML = BIN.map(
    ([l, n, , it]) =>
      `<button class="g-${l}" data-tab="${l}" aria-pressed="${l === drawer}">${icon(it)}${n}</button>`,
  ).join('');
  const deal = fitDeal(),
    // rare guns are only shown to whoever has one
    // and what only another mech can carry isn't shown at all
    mine = it =>
      (what2(it)?.only ?? HG.kind) === HG.kind &&
      !(KIND[HG.kind].t < what2(it)?.min) &&
      !(what2(it)?.jump && !suits(id(it), HG.kind)) &&
      (!rare(it) ||
        toHand(it) ||
        KIND[HG.kind].slots.some(q => HG.lo[HG.kind][q] === id(it)) ||
        Object.values(HG.mod[HG.kind]).some(q => q[id(it)])),
    seen = new Set(),
    groups = s
      ? BIN.map(([l, n, its]) => [
          n,
          its.filter(it => mine(it) && !wrong(it, s) && !seen.has(it) && seen.add(it)),
        ])
      : BIN.filter(q => q[0] === drawer).map(q => [q[1], q[2].filter(mine)]);
  $('bin').innerHTML =
    (s ? `<p>Fits the ${low(s)}: ${used(HG.kind, s)} of ${slots(KIND[HG.kind].room[s])} used</p>` : '') +
    groups
      .filter(g => g[1].length)
      .map(([n, its]) => (s ? `<h3>${n}</h3>` : '') + `<div>${its.map(it => row(it, deal)).join('')}</div>`)
      .join('');
};
// the parts that would have to be bought: for each section, the price of each thing in it, or nothing. A part that was
// there when the mech came in is never the one
const toBuy = () => {
  const deal = fitDeal();
  if (!deal?.cost) return null;
  const k = HG.kind,
    now = copy(k),
    left = { ...deal.buying };
  paste(k, deal.had);
  const had = Object.fromEntries(Object.keys(AREA).map(s => [s, within(s)]));
  paste(k, now);
  return Object.fromEntries(
    Object.keys(AREA).map(s => [
      s,
      within(s).map(it => {
        const i = had[s].indexOf(it);
        if (i >= 0) return void had[s].splice(i, 1);
        if (!left[it]) return;
        left[it]--;
        // crossed out if there is none to be had, or not that many
        return left[it] < sells(it) ? tag(it) : -1;
      }),
    ]),
  );
};
const paintFit = () => {
  const fresh = toBuy();
  // a repaint replaces the buttons, so the keyboard keeps its place by section
  const at = document.activeElement?.closest?.('.sec')?.dataset.sec;
  $('cards').innerHTML = Object.keys(AREA)
    .map(s => card(s, fresh))
    .join('');
  if (at) $('cards').querySelector(`[data-sec=${at}] .sh`).focus({ preventScroll: true });
  paintBin();
  mark();
};

/* ---------- what the info panel says about a part ---------- */
const nf = v => (v < 10 ? String(+v.toFixed(v < 2 ? 2 : 1)) : String(Math.round(v)));
const about = it => {
  const x = id(it);
  if (it[0] === 'a') return `Adds ${Math.round(ACTUATOR[x] * 100)}% ${MOTOR[x][1]}`;
  if (it[0] === 'e') return `${what(it).d} ${slots(size(it))} in the core.`;
  if (it[0] === 'p')
    return `${what(it).d} Takes ${slots(size(it))} in every section with armour. Fit it on the core. Take it out to go back to the chassis armour.`;
  return keyed(what(it).d);
};
const bars = it => {
  const D = what2(it),
    bar = (n, v, f, p) =>
      `<i>${n}<b>${v}</b><u><s class="${p ? 'p' : ''}" style="transform:scaleX(${clamp(f, 0.03, 1)})"></s></u></i>`;
  if (it[0] === 'e')
    return `<div class="wb">${bar('Power', D.power, D.power / 310)}${bar('Heat/sec', D.heat, D.heat / 8.6, 1)}</div>`;
  if (it[0] === 'p')
    return `<div class="wb">${bar('Armour', '×' + D.k, D.k / 1.5)}${bar('Weight', '×' + D.w, D.w / 1.5, 1)}${bar('Price', ['', 'Cheap', 'Fair', 'Dear', 'Very dear', 'Ruinous'][D.cost], D.cost / 5, 1)}</div>`;
  if (it[0] !== 'w') return '';
  const hit = D.dmg * (D.cnt || 1);
  if (D.uses)
    return `<div class="wb">${bar('Mends', `up to ${Math.round(D.mend * 100)}%`, D.mend / 0.5)}${bar('In a battle', `${D.uses} times`, D.uses / 3)}${bar('Range', RNG[id(it)][1], RNG[id(it)][0] / 1500)}${bar('Heat', nf(D.heat), D.heat / 24, 1)}</div>`;
  return `<div class="wb">${bar('Damage', nf(hit), hit / 120)}${bar('Damage/sec', nf(hit / D.cd), hit / D.cd / 68)}${bar('Range', RNG[id(it)][1], RNG[id(it)][0] / 1500)}${bar('Reload', nf(D.cd) + ' s', D.cd / 8)}${bar('Heat', nf(D.heat), D.heat / 24, 1)}${bar('Heat/sec', nf(D.heat / D.cd), D.heat / D.cd / 8, 1)}</div>`;
};

// a rare gun beside the ordinary one it is made from: what differs, from what to what, and whether that is good.
// more: 1 when more of it is better
const AGAINST = [
  ['Damage', 1, D => D.dmg * (D.cnt || 1), ''],
  ['Damage/sec', 1, D => (D.dmg * (D.cnt || 1)) / D.cd, ''],
  ['Full damage to', 1, D => D.fa?.[0], ' m'],
  ['Range', 1, (D, w) => RNG[w][0], ' m'],
  ['Shot speed', 1, D => D.v, ' m/s'],
  ['Spread', -1, D => D.cone ?? D.sp],
  ['Reload', -1, D => D.cd, ' s'],
  ['Time to spin up', -1, D => D.spin, ' s'],
  ['Time to charge', -1, D => D.charge, ' s'],
  ['Launches', 1, D => D.uses, ''],
  ['Mended each time', 1, D => D.mend && D.mend * 100, '%'],
  ['Heat', -1, D => D.heat, ''],
  ['Heat/sec', -1, D => D.heat / D.cd, ''],
  ['Weight', -1, D => D.t, ' t'],
  ['Risk of a jam', -1, D => D.jam ?? 1],
];
// finer than elsewhere, so that the figures agree with the percentage beside them
const fine = v => +v.toFixed(v < 2 ? 2 : v < 100 ? 1 : 0);
const against = it => {
  if (it[0] === 'm') {
    const of = MOD[what(it).of],
      by = v => `${v < 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)}%`;
    return [
      ['Jamming', 'jam', a => `${Math.round(a * 100)}%`],
      ['Thermal', 'heat', a => `${Math.round(SIGHT.heat * SIGHT.mine * a)} m`],
      ['Sight in fog', 'murk', a => `${Math.round(SIGHT.range * SIGHT.mine * WEATHER.fog.see * a)} m`],
      ['Sight at night', 'dark', a => `${Math.round(SIGHT.range * SIGHT.mine * NIGHT.see * a)} m`],
      ['Heat made', 'warm', a => `${a} a second`],
    ].flatMap(([n, q, is]) => {
      const own = what(it)[q];
      if (own == null) return [];
      // what the standard one doesn't do at all: sight has a share of 1 without help, heat has none
      const a = of[q] ?? (q === 'warm' ? 0 : 1);
      return own === a
        ? []
        : [
            {
              n,
              good: q === 'warm' ? own < a : own > a,
              by: a ? by(own / a - 1) : `+${own}`,
              is: `${is(a)} to ${is(own)}`,
            },
          ];
    });
  }
  const w = id(it),
    of = WP[w].of;
  return AGAINST.flatMap(([n, more, get, unit]) => {
    const a = get(WP[of], of),
      b = get(WP[w], w),
      by = Math.round((b / a - 1) * 100);
    return by
      ? [
          {
            n,
            good: by * more > 0,
            by: `${by > 0 ? '+' : '−'}${Math.abs(by)}%`,
            is: unit == null ? '' : `${fine(a)} to ${fine(b)}${unit}`,
          },
        ]
      : [];
  });
};
const versus = it =>
  rare(it)
    ? `<div class="versus"><p>Against the standard ${TABLE[it[0]][what(it).of].n}:</p><ul>${against(it)
        .map(q => `<li>${q.n}<b>${q.is} <em class="${q.good ? 'good' : 'bad'}">${q.by}</em></b></li>`)
        .join('')}</ul></div>`
    : '';
// the same in one line
const versusLine = it =>
  rare(it)
    ? `<small>Against the standard ${TABLE[it[0]][what(it).of].n}: ${against(it)
        .map(q => `<em class="${q.good ? 'good' : 'bad'}">${q.n.toLowerCase()} ${q.by}</em>`)
        .join(', ')}</small>`
    : '';

// everything about a part, for the note beside it
const totals = () => {
  const k = HG.kind,
    m = { mod: HG.mod[k], hp: {}, sl: HG.lo[k], K: KIND[k] },
    J = jets(m);
  return {
    'Top speed': [topSpeed(), ' km/h'],
    Armour: [Math.round(SEC.reduce((a, s) => a + plate(k, s), 0)), ''],
    'Damage/sec': [
      Math.round(
        mounts(KIND[k])
          .map(q => [KIND[k].built?.[q] ?? HG.lo[k][q], q])
          .reduce((a, [w, q]) => a + (WP[w].uses || w === 'none' ? 0 : parseFloat(gives('w:' + w, q)[0])), 0),
      ),
      '',
    ],
    'Cooling, running': [cooling(k, 1), ' heat/s'],
    Jump: [Math.round(KIND[k].jv * J.lift * 100), '%'],
    'Jets burn for': [J.lift ? +(KIND[k].burn * J.burn).toFixed(1) : 0, ' s'],
    'Heat of the jets': [+J.hot.toFixed(1), ' heat/s'],
    Sight: [sight(k), ' m'],
    'Sight, zoomed in': [Math.round(sight(k) * (glass(m).far ?? 1)), ' m'],
    'Sight in fog': [Math.round(sight(k) * Math.min(1, WEATHER.fog.see * (glass(m).murk ?? 1))), ' m'],
    'Sight at night': [Math.round(sight(k) * NIGHT.see * (glass(m).dark ?? 1)), ' m'],
    'Thermal sight': [Math.round(SIGHT.heat * SIGHT.mine * (glass(m).heat ?? 1) * (glass(m).see ?? 1)), ' m'],
    'Sees through leaves': [leafy(m), ' m'],
    'Most zoom': [reach(m), '×'],
    'Stray at 300 m': [off(k, 0), ' m'],
    'Stray, running': [off(k, 1), ' m'],
    'Missile lock': [lockTime(m), ' s'],
    'Lost ones tracked': [trackTime(m), ' s'],
    'Finds behind cover': [HG.mod[k].HD.scanner ? MOD.scanner.range : 0, ' m'],
    Weight: [load(k), ' t'],
  };
};
const details = (it, s) => {
  const p = it[0] === 'p',
    now = totals();
  // what fitting it would change, or taking it out
  let diff = '';
  const to =
    AREA[drawer] && !wrong(it, drawer)
      ? drawer
      : it[0] === 'w'
        ? null
        : Object.keys(AREA).find(q => !wrong(it, q));
  if (s || (to && !('ep'.includes(it[0]) && inCore(it)))) {
    const then = s
      ? trial(it, it[0] === 'p' ? 'CT' : s, null, null, totals)
      : trial(it, null, to, null, totals);
    diff = Object.keys(now)
      .filter(n => now[n][0] !== then[n][0])
      .map(n => `<li>${n}<b>${now[n][0]} to ${then[n][0]}${now[n][1]}</b></li>`)
      .join('');
  }
  const deal = !s && fitDeal(),
    facts = [
      ['Slots', p ? `${size(it)} in each section` : size(it)],
      [p ? 'Changes weight by' : 'Weight', heavy(it)],
      ...('wep'.includes(it[0]) ? [] : [['Gives', gives(it, s).join(', ')]]),
      ...(deal ? [['Yours?', deal.owned(it)[1]]] : []),
    ];
  return `<h3>${icon(it)}${nameOf(it)}${stamp(it)}</h3><p>${about(it)}</p><ul>${facts.map(([n, v]) => `<li>${n}<b>${v}</b></li>`).join('')}</ul>${versus(it) || bars(it)}${diff && `<p>${s ? 'Without it:' : 'If you fit it:'}</p><ul>${diff}</ul>`}`;
};

/* ---------- the cards make the shape of a mech, each one over its own section ---------- */
// middle of each card from the centre line, in card widths, then its top and bottom from head to foot
const BODY = {
  HD: [0, 0, 0.155],
  CT: [0, 0.16, 0.495],
  RT: [-1, 0.08, 0.35],
  LT: [1, 0.08, 0.35],
  HP: [0, 0.5, 0.668],
  RA: [-1.22, 0.355, 0.655],
  LA: [1.22, 0.355, 0.655],
  RL: [-0.5, 0.673, 1],
  LL: [0.5, 0.673, 1],
};
const TALL = 3.28,
  // metres the workshop has room for: the Saltie and a little more
  HALL = 19.6;
// how big the figure is on this screen: the width of a card, and the height of the whole thing.
// `share` is how much of the tallest mech this one is. Half the height gets cards four fifths the size, because
// smaller ones couldn't hold a list, and a phone has no room for any difference
const figure = (r, share = 1) => {
  const most = Math.min(clamp((r.width - 14) / 3.44, 122, 240), (r.height - 10) / 2.7),
    w = Math.max(most * Math.min(1, 0.8 + (share - 0.52) * 0.42), Math.min(most, 110));
  return { w, h: Math.min(r.height - 10, w * TALL) };
};
// where the middle of a section belongs, across and up, as a share of the mech's height
const spot = s => [-BODY[s][0] / TALL, 1 - (BODY[s][1] + BODY[s][2]) / 2];
const placeCards = (r, show) => {
  $('cards').hidden = $('tools').hidden = !show || !!B.slide;
  if (!show || B.slide) return;
  const at = Object.fromEntries(B.comps.map(q => [q.c, q])),
    { w, h } = figure(r, B.tall / HALL),
    // every mech stands on the same floor
    foot = r.top + (r.height + figure(r).h) / 2,
    mid = r.left + r.width / 2,
    top = foot - h,
    // narrow screens have no room for the arms to stand out
    out = Math.min(1.22, (r.width - 6 - w) / 2 / w),
    turn = at.LA && at.RA ? at.RA.x - at.LA.x : 0;
  // turned right round, the cards change sides. Not until it's well past edge on
  if (Math.abs(turn) > 60) B.flip = turn > 0;
  $('cards').style.setProperty('--w', `${w}px`);
  $('cards').classList.toggle('snug', w < 226);
  $('cards').classList.toggle('slim', w < 150);
  // the buttons stand on the shoulders, as big as the gap above allows
  const above = top + BODY.LT[1] * h,
    b = clamp(above - r.top - 6, 26, 38);
  $('tools').style.setProperty('--w', `${w}px`);
  $('tools').style.setProperty('--b', `${b}px`);
  [...$('tools').children].forEach((e, i) => {
    const x = mid + (i ? 1 : -1) * Math.min(1, out) * w - w / 2 + 2;
    e.style.transform = `translate(${Math.round(x)}px,${Math.round(above - b - 4)}px)`;
  });
  for (const e of $('cards').children) {
    const s = e.dataset.sec,
      [a, b, c] = BODY[s],
      x = mid + clamp(a, -out, out) * w * (B.flip ? -1 : 1) - w / 2 + 2,
      y = top + b * h;
    e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    e.style.height = `${Math.round((c - b) * h - 4)}px`;
    // the head and hips are low. Where a slot would be too thin to read, theirs go in two columns
    e.classList.toggle(
      'two',
      (s === 'HD' || s === 'HP') && ((c - b) * h - (s === 'HD' ? 52 : 33)) / KIND[HG.kind].room[s] < 18,
    );
    // a line only when the section has turned out from under its card
    const q = at[pointOf(s)];
    if (!q || (q.x > x && q.x < x + w && q.y > y && q.y < y + (c - b) * h)) continue;
    const lx = clamp(q.x, x, x + w - 4),
      ly = clamp(q.y, y, y + (c - b) * h - 4);
    q.l.style.display = '';
    q.l.setAttribute('d', `M${lx} ${ly}L${q.x} ${q.y}`);
  }
};
// as the bay opens
const resting = () => {
  untip();
  drawer = 'w';
  hint(REST);
};

export {
  refuse,
  AREA,
  BIN,
  DOES,
  H,
  HALL,
  about,
  bars,
  figure,
  fitKey,
  gives,
  hint,
  nameOf as partName,
  paintFit,
  noClick,
  placeCards,
  put,
  release,
  resting,
  secOf,
  size,
  spot,
  stamp,
  versus,
  versusLine,
};
