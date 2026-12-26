// The mech bay: turntable, exploded view, labels and weapon cards.
import * as T from 'three';
import { $, V, clamp, lerp, mdev, tmp } from './core.js';
import { S } from './state.js';
import { ACTUATOR, CM, KIND, PLATE, RNG, SEC, USUAL, WP } from './balance.js';
import { C, cam, ink, scene, sky } from './ink.js';
import { boxG, mesh, surf } from './geometry.js';
import { GP, counterOn, gunOn, rackOn } from './weapon-models.js';
import { FL, mats, mk, pose, tg } from './mechs.js';
import { hush } from './radio.js';
import { drop, letGo } from './controls.js';
import {
  HG,
  SLOT,
  fits2,
  inMount,
  motor,
  paintHangar,
  plate,
  plating,
  saveH,
  setMech,
  toHangar,
} from './hangar.js';

/* ---------- mech bay: turntable, exploded view, component notes, weapon rack ---------- */
const bay = new T.Scene(),
  B = {
    yaw: 0.75,
    pitch: 0.1,
    zoom: 1,
    t: 0,
    want: 0,
    drag: null,
    spin: true,
    slot: 'RA',
    solo: false,
    sel: null,
    m: null,
    gun: null,
    comps: [],
    dirty: true,
    cy: 7,
    pts: new Map(),
    last: 0,
  };
{
  const sk = new T.Mesh(sky.geometry, sky.material);
  sk.frustumCulled = false;
  sk.renderOrder = -1;
  bay.add(sk);
  B.sky = sk;
  const fl = mesh(
    new T.CircleGeometry(900, 48).rotateX(-Math.PI / 2),
    ink({ c: C('#9a9a9a'), lo: 0.05, hi: 0.1, ink: 0, id: 0.02 }),
    [0, -0.05, 0],
    0,
    null,
    bay,
  );
  const ring = surf(90, 5, (i, j) => {
    const a = i * 5.9 + 0.4,
      w = 1.5 * Math.sin(Math.pow(1 - i, 0.8) * 2.9) + 0.35,
      r = 1 + (j - 0.5) * w * 0.1;
    return V(Math.cos(a) * r, 0, Math.sin(a) * r);
  });
  B.ring = mesh(ring, ink({ mode: 5, c: C('#b9b9b9'), ink: 0, two: 1, soft: 1 }), [0, 0.06, 0], 0, null, bay);
}
const lit = FL('#e8799c', 0.98, 0.75, 1, 0.12);
const FACT = {
  // component -> [name, note]
  cockpit: ['Cockpit', 'You sit here, behind armoured glass. It shares the core’s armour.'],
  seat: ['Pilot’s seat', 'Four-point harness, one worried pilot.'],
  reactor: ['Reactor', 'Powers everything. If the core armour goes, so does this, and the fight is over.'],
  core: ['Core armour', 'The plating around the reactor. When it reaches zero you’re out.'],
  LT: ['Left torso', 'Holds the left shoulder mount. Lose it and the left arm goes too.'],
  RT: ['Right torso', 'Anchors the right arm. Lose it and that arm goes too.'],
  LA: ['Left arm', 'Carries your right-click weapon. It can be shot clean off.'],
  RA: ['Right arm', 'Carries your left-click weapon. It can be shot clean off.'],
  LL: ['Left leg', 'One crippled leg halves your speed. Two leave you crawling, with no jump jets.'],
  RL: ['Right leg', 'One crippled leg halves your speed. Two leave you crawling, with no jump jets.'],
  gyro: ['Gyro', 'Keeps the machine upright and swings the torso.'],
  hips: ['Hips', 'The turret ring lets you aim one way and walk another.'],
  jets: ['Jump jets', 'Hold Space to climb. They recharge on the ground.'],
  tail: ['Balancing tail', 'Counterweight for hard turns at speed.'],
  fins: ['Fins', 'Shed heat, and look fast.'],
  stacks: ['Exhaust stacks', 'Extra cooling. The Bunyip loses heat a third faster than the others.'],
  aerial: ['Radio aerial', 'Harbour Control’s line to you.'],
  grille: ['Jaw armour', 'Slab plating, a grille and two tusks. Mostly for effect.'],
};
const NOTE = {
  Barrel: 'Guides the shell. Longer means straighter.',
  'Muzzle brake': 'Vents gas sideways to tame the kick.',
  'Ammunition box': 'Feeds the breech. You never run dry.',
  Breech: 'Loads and seals each round.',
  'Recoil spring': 'Soaks up each shot so the next one flies true.',
  Shells: 'Nine damage each, two and a bit every second.',
  Barrels: 'Fire together or in turn, depending on the gun.',
  'Choke rings': 'Hold the pellets in a tight cone, up to a point.',
  'Loaded shells': 'One in each barrel, fired at once.',
  'Breech block': 'Takes the full force of four barrels.',
  'Shell drum': 'Turns once per shot. That’s your reload.',
  'Pellet shells': 'Fourteen pellets a shot, seven damage each.',
  'Beam tubes': 'Two beams, one point.',
  'Beam tube': 'Keeps the beam straight.',
  'Focusing lens': 'Brings the beam to a point. Hits instantly.',
  'Crystal rods': 'Where the light builds up.',
  'Crystal rod': 'Where the light builds up.',
  Capacitor: 'Dumps its whole charge at once, which is why this one runs so hot.',
  'Power cell': 'A small charge, quickly topped up.',
  'Cooling fins': 'Fighting a losing battle.',
  'Barrel collar': 'Spins the barrels.',
  'Muzzle ring': 'Keeps five barrels in line.',
  'Ammunition drum': 'Ten rounds a second go through here.',
  Motor: 'Turns the barrels so none of them melts.',
  Belt: 'Light rounds, weak past 40 metres.',
  Rails: 'The slug rides between them. No powder at all.',
  'Magnet coils': 'Each one pulls the slug faster than the last.',
  'Capacitor housing': 'Most of the fifteen tonnes sits here.',
  Capacitors: 'Four and a half seconds to fill, gone in an instant.',
  Slug: 'Ninety damage in a single piece of metal.',
  'Armoured housing': 'Stops a stray round setting off the lot.',
  'Tube face': 'Holds the launch tubes in line.',
  'Tube caps': 'Blow off as each missile leaves.',
  Missiles: 'Climb first, then dive at the target you locked.',
  Warheads: 'Six and a half damage each.',
  'Seeker computer': 'Needs just under a second of steady aim to lock.',
  'Turret ring': 'Lets a gun ride on the shoulder.',
  'Turret housing': 'Light armour for a shoulder gun.',
  Knuckle: 'No weapon here. You can’t punch, sadly.',
  Fingers: 'For pointing.',
  'Flare rack': 'Throws all its flares at once, then takes twelve seconds to reload.',
  Flares: 'They burn hotter than you do, and missiles chase heat.',
  'Turret base': 'Swings round faster than you can follow.',
  'Tracking head': 'Watches for anything small, quick and heading your way.',
  'Beam barrel': 'Too weak to scratch a mech. Plenty for a missile.',
  'Beam lens': 'Nearly three shots a second, when it has something to shoot at.',
  Radar: 'Sees missiles about 150 metres out.',
};
const spec = w => {
  const D = WP[w],
    hit = D.dmg * (D.cnt || 1);
  return { hit, dps: hit / D.cd, hps: D.heat / D.cd, cd: D.cd, heat: D.heat, rng: RNG[w] };
};
const nf = v => (v < 10 ? String(+v.toFixed(v < 2 ? 2 : 1)) : String(Math.round(v)));
const EX = (o, x, y, z) => {
    if (!o) return;
    o.userData.ex = V(x, y, z);
  },
  TAG = (o, c) => {
    o.userData.comp = c;
    return o;
  };
const dress = m => {
  const k = m.kind,
    T1 = m.torso,
    M = T1.children.filter(o => o.isMesh),
    [shell, nose, glass, roof, aer, ...xs] = M;
  for (const o of m.hip.children)
    if (o.isMesh) {
      TAG(o, 'hips');
    }
  EX(m.torso, 0, 1.7, 0);
  for (const l of m.legs) {
    TAG(l.h, l.key);
    EX(l.h, l.s * 1.7, -1.3, 0);
    EX(l.kn, 0, -1.5, 0);
    EX(l.an, 0, -1.4, 0);
  }
  EX(m.hip, 0, 4.2, 0);
  TAG(shell, 'core');
  EX(shell, 0, 4, 0.6);
  TAG(nose, 'core');
  EX(nose, 0, 0.4, -4.4);
  TAG(glass, 'cockpit');
  EX(glass, 0, 3.8, -3.6);
  TAG(roof, 'cockpit');
  EX(roof, 0, 5.6, -3);
  TAG(aer, 'aerial');
  EX(aer, 0, 5.6, 1.6);
  if (k === 'wagtail') {
    xs.slice(0, 3).forEach((o, i) => {
      TAG(o, 'tail');
      EX(o, (i - 1) * 1.1, 0, 4.2);
    });
    TAG(xs[3], 'core');
    EX(xs[3], 0, 0.4, -5.8);
    xs.slice(4, 6).forEach((o, i) => {
      TAG(o, 'fins');
      EX(o, i ? 1.3 : -1.3, 5.2, 1);
    });
  }
  if (k === 'bunyip') {
    TAG(xs[0], 'core');
    EX(xs[0], 0, 6.4, 2);
    TAG(xs[1], 'grille');
    EX(xs[1], 0, -0.6, -4.6);
    xs.slice(2, 7).forEach((o, i) => {
      TAG(o, 'grille');
      EX(o, (i - 2) * 0.35, -0.2, -5.8);
    });
    for (const i of [7, 9]) {
      TAG(xs[i], 'stacks');
      EX(xs[i], 0, 6.6, 4.6);
    }
    for (const i of [8, 10]) {
      TAG(xs[i], 'grille');
      EX(xs[i], i === 8 ? -0.8 : 0.8, 0, -6.4);
    }
  }
  for (const s of [-1, 1]) {
    const g = m.side[s];
    EX(g, s * 3.2, 0, 0);
    for (const o of g.children)
      if (o.isMesh) {
        if (o.position.z > 2) {
          TAG(o, 'jets');
          EX(o, -s * 1.4, 0.4, 4);
        } else {
          TAG(o, s < 0 ? 'LT' : 'RT');
          if (Math.abs(o.position.z + 1.75) < 0.1) EX(o, 0, 0, -1.6);
        }
      }
  }
  for (const q of ['LA', 'RA']) {
    const A = m.arms[q],
      s = q === 'LA' ? -1 : 1;
    TAG(A.g, q);
    EX(A.g, s * 6, 0.6, 0);
    EX(A.e, s * 0.4, -2, 0);
    TAG(m.wg[q], 'w' + q);
    EX(m.wg[q], 0, 0, -2.8);
  }
  for (const q in m.pods) {
    TAG(m.pods[q].g, 'w' + q);
    EX(m.pods[q].g, 0, 4.4, 0);
  }
  TAG(m.cmg, 'wCM');
  EX(m.cmg, 0, 3.4, 4.6);
  // what the armour hides
  const I = (p, g, mt, x, y, z, c) => TAG(mesh(g, mt, [x, y, z], 0, null, p), c),
    f = mats.frame;
  I(T1, new T.CylinderGeometry(0.62, 0.62, 1.9, 12), mats.pink, 0, 1.7, 0.2, 'reactor');
  for (const y of [0.75, 1.7, 2.65])
    I(T1, new T.TorusGeometry(0.8, 0.13, 6, 18).rotateX(Math.PI / 2), f, 0, y, 0.2, 'reactor');
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.785;
    I(
      T1,
      new T.CylinderGeometry(0.08, 0.08, 2.1, 6),
      f,
      Math.cos(a) * 0.8,
      1.7,
      0.2 + Math.sin(a) * 0.8,
      'reactor',
    );
  }
  const sz = glass.position.z + 0.35;
  for (const [g, y, z] of [
    [tg(0.62, 0.16, 0.6), 2.45, 0],
    [tg(0.6, 0.75, 0.16, 0.8), 2.85, 0.32],
    [tg(0.34, 0.24, 0.2), 3.24, 0.32],
  ])
    EX(I(T1, g, mats.mineG, 0, y, sz + z, 'seat'), 0, 3, -1.4);
  for (const r of [0, 1.571])
    I(m.hip, new T.TorusGeometry(0.62, 0.11, 6, 18).rotateY(r), mats.pink, 0, 1.55, 0, 'gyro');
  I(m.hip, new T.SphereGeometry(0.34, 10, 8), f, 0, 1.55, 0, 'gyro');
  for (const o of m.hip.children) if (o.userData.comp === 'gyro') EX(o, 0, 0.35, -2.6);
  m.hip.updateMatrixWorld(true);
};
const compOf = o => {
  for (; o; o = o.parent) if (o.userData.comp) return o.userData.comp;
  return null;
};
const bake = root => {
  root.traverse(o => {
    if (o.userData.ex && !o.userData.bp) o.userData.bp = o.position.clone();
    if (o.isMesh) o.userData.mat = o.material;
  });
};
// small parts travel less while the whole machine is on show
const spread = (root, t, solo) =>
  root.traverse(o => {
    const u = o.userData;
    if (u.ex) o.position.copy(u.bp).addScaledVector(u.ex, t * (u.part && !solo ? 0.42 : 1));
  });
const junk = o => {
  if (o) {
    bay.remove(o);
    o.traverse(n => n.geometry && n.geometry !== boxG && n.geometry.dispose());
  }
};
const nameOf = c =>
  B.solo ? c : c[0] === 'w' && SLOT[c.slice(1)] ? inMount(HG.kind, c.slice(1)).n : FACT[c][0];
const buildBay = () => {
  const k = HG.kind,
    lo = HG.lo[k];
  junk(B.root);
  if (B.m) {
    bay.remove(B.m.disc);
    B.m = null;
  }
  B.sel = null;
  if (B.solo) {
    const w = lo[B.slot],
      g = new T.Group(),
      q = new T.Group(),
      a = k === 'wagtail' ? mats.mineL : k === 'bunyip' ? mats.mineD : mats.mine;
    g.add(q);
    const sh = B.slot[1] === 'T';
    if (B.slot === 'CM') counterOn(q, w || 'none', a, true);
    else if (!sh) GP(q, tg(1.6, 1.5, 3.3, 0.85, 0.9), mats.mineL, 0, 0, -0.9, 'Forearm mount', [0, 0, 2.4]);
    if (B.slot !== 'CM') (sh ? rackOn : gunOn)(q, w, a, mats.mineL, true);
    bay.add(g);
    bake(g);
    g.updateMatrixWorld(true);
    const bx = new T.Box3().setFromObject(g),
      c = bx.getCenter(V(0, 0, 0)),
      s = bx.getSize(V(0, 0, 0));
    q.position.set(-c.x, -c.y, -c.z);
    g.scale.setScalar(9.5 / Math.max(4.2, s.z, s.x));
    g.position.y = 16;
    B.root = g;
  } else {
    const m = mk(k, lo, true, HG.ar[k]);
    scene.remove(m.root, m.disc);
    bay.add(m.root, m.disc);
    m.p.set(0, 0, 0);
    m.g = 0;
    m.yaw = m.ty = 0;
    pose(m, 0);
    m.disc.position.y = 0.1;
    dress(m);
    bake(m.root);
    B.m = m;
    B.root = m.root;
  }
  B.ring.visible = !B.solo;
  B.ring.scale.set(B.solo ? 7 : 8.5 * KIND[k].sc, 1, B.solo ? 7 : 8.5 * KIND[k].sc);
  B.dirty = true;
  paintInfo();
};
const pickComp = c => {
  B.sel = B.sel === c ? null : c;
  if (B.sel && !B.solo && /^w[LRC]/.test(B.sel)) {
    B.slot = B.sel.slice(1);
    paintRack();
    seek();
  }
  B.dirty = true;
  paintInfo();
};
const paintInfo = () => {
  const c = B.sel,
    K = KIND[HG.kind],
    e = $('info2');
  let h = '',
    n = '',
    d = '';
  if (!c) {
    n = B.solo ? inMount(HG.kind, B.slot).n : K.name;
    d = B.solo
      ? 'Pull it apart, then pick a part to see what it does.'
      : 'Drag to turn it. Explode it, then pick a part to see what it does.';
  } else if (B.solo) {
    n = c;
    d = c === 'Forearm mount' ? 'Bolts the weapon to the arm.' : NOTE[c] || '';
  } else if (c[0] === 'w' && SLOT[c.slice(1)]) {
    const w = inMount(HG.kind, c.slice(1));
    n = w.n;
    d = `${SLOT[c.slice(1)]}. ${w.d}`;
  } else {
    [n, d] = FACT[c];
    const s = ['core', 'cockpit', 'reactor'].includes(c) ? 'CT' : c;
    if (SEC.includes(s)) h = `${Math.round(plate(HG.kind, s))} armour`;
    if (c === 'jets') h = `${nf(K.burn)} s of thrust, ${nf(1 / (K.re || USUAL.re))} s to refill`;
    if (c === 'gyro' || c === 'hips')
      h = `Torso turns ${Math.round((K.tors || USUAL.tors) * (1 + HG.ac[HG.kind].turn * ACTUATOR.turn) * 57.3)}° a second`;
  }
  e.innerHTML = '';
  const H = document.createElement('h3');
  H.textContent = n;
  e.append(H);
  if (h) {
    const x = document.createElement('b');
    x.textContent = h;
    e.append(x);
  }
  const p = document.createElement('p');
  p.textContent = d;
  e.append(p);
};
const tonnes = v => `${v < -0.04 ? '−' : v > 0.04 ? '+' : ''}${Math.abs(+v.toFixed(1))} t`;
// one row for each section, with thinner and thicker either side of its armour
const AREA = {
  CT: 'Core',
  LT: 'Left torso',
  RT: 'Right torso',
  LA: 'Left arm',
  RA: 'Right arm',
  LL: 'Left leg',
  RL: 'Right leg',
};
const paintArmour = () => {
  const k = HG.kind;
  $('rack').innerHTML =
    SEC.map(s => {
      const v = HG.ar[k][s],
        pips = Array.from(
          { length: PLATE.max * 2 + 1 },
          (_, i) => `<u class="${i <= v + PLATE.max ? 'on' : ''}"></u>`,
        );
      return `<div class="ar" data-s="${s}"><span>${AREA[s]}</span><em>${Math.round(plate(k, s))}</em><button data-d="-1" aria-label="Thinner ${AREA[s].toLowerCase()} armour" ${v <= -PLATE.max ? 'disabled' : ''}>−</button><div aria-hidden="true">${pips.join('')}</div><button data-d="1" aria-label="Thicker ${AREA[s].toLowerCase()} armour" ${v >= PLATE.max ? 'disabled' : ''}>+</button><small>${tonnes(plating(k, s))}</small></div>`;
    }).join('') +
    '<p class="arn">Thinner armour saves weight for weapons or speed. Thicker armour costs it.</p>';
  for (const b of $('rack').querySelectorAll('button'))
    b.onclick = () => {
      const s = b.parentNode.dataset.s,
        d = +b.dataset.d,
        top = $('rack').scrollTop;
      HG.ar[k][s] = clamp(HG.ar[k][s] + d, -PLATE.max, PLATE.max);
      saveH();
      setMech();
      paintHangar();
      // show which part of the machine this is
      B.sel = s === 'CT' ? 'core' : s;
      B.dirty = true;
      paintInfo();
      $('rack').scrollTop = top;
      const same = $('rack').querySelector(`[data-s=${s}] [data-d="${d}"]`);
      (same.disabled ? $('rack').querySelector(`[data-s=${s}] button:enabled`) : same).focus({
        preventScroll: true,
      });
    };
};
// the same rows for actuators: the name, the part of the machine to show, and what a step does
const MOTOR = {
  spd: ['Speed', 'LL'],
  acc: ['Pick-up', 'hips'],
  turn: ['Agility', 'gyro'],
};
const paintMotors = () => {
  const k = HG.kind;
  $('rack').innerHTML =
    Object.entries(MOTOR)
      .map(([a, [n]]) => {
        const v = HG.ac[k][a],
          low = n.toLowerCase(),
          pips = Array.from({ length: ACTUATOR.max + 1 }, (_, i) => `<u class="${i <= v ? 'on' : ''}"></u>`);
        return `<div class="ar" data-s="${a}"><span>${n}</span><em>+${Math.round(v * ACTUATOR[a] * 100)}%</em><button data-d="-1" aria-label="Less ${low}" ${v <= 0 ? 'disabled' : ''}>−</button><div aria-hidden="true">${pips.join('')}</div><button data-d="1" aria-label="More ${low}" ${v >= ACTUATOR.max ? 'disabled' : ''}>+</button><small>${tonnes(motor(k, a))}</small></div>`;
      })
      .join('') +
    '<p class="arn">Stronger motors in the legs and hips. Pick-up is how fast you get going. Agility turns the legs and the torso faster. Heavier mechs need heavier motors.</p>';
  for (const b of $('rack').querySelectorAll('button'))
    b.onclick = () => {
      const a = b.parentNode.dataset.s,
        d = +b.dataset.d;
      HG.ac[k][a] = clamp(HG.ac[k][a] + d, 0, ACTUATOR.max);
      saveH();
      setMech();
      paintHangar();
      B.sel = MOTOR[a][1];
      B.dirty = true;
      paintInfo();
      const same = $('rack').querySelector(`[data-s=${a}] [data-d="${d}"]`);
      (same.disabled ? $('rack').querySelector(`[data-s=${a}] button:enabled`) : same).focus({
        preventScroll: true,
      });
    };
};
// armour and actuators have no single part to look at
const noPart = s => s === 'AR' || s === 'AC';
const paintRack = () => {
  const k = HG.kind,
    lo = HG.lo[k],
    K = KIND[k];
  if (![...K.slots, 'CM', 'AR', 'AC'].includes(B.slot)) B.slot = 'RA';
  const change = SEC.reduce((a, s) => a + plating(k, s), 0),
    motors = Object.keys(MOTOR).reduce((n, a) => n + motor(k, a), 0);
  $('slots').innerHTML = [
    ...K.slots.map(s => [s, SLOT[s], WP[lo[s]].n]),
    ['CM', SLOT.CM, inMount(k, 'CM').n],
    ['AR', 'Armour', SEC.some(s => HG.ar[k][s]) ? tonnes(change) : 'Standard'],
    ['AC', 'Actuators', motors ? tonnes(motors) : 'Standard'],
  ]
    .map(
      ([s, n, w]) => `<button data-sl="${s}" aria-pressed="${s === B.slot}">${n}<small>${w}</small></button>`,
    )
    .join('');
  for (const b of $('slots').children)
    b.onclick = () => {
      B.slot = b.dataset.sl;
      if (noPart(B.slot) && B.solo) view2(false);
      else if (B.solo) buildBay();
      else {
        B.sel = 'w' + B.slot;
        if (noPart(B.slot) || !inMount(k, B.slot).t) B.sel = null;
        B.dirty = true;
        paintInfo();
      }
      paintRack();
      seek();
    };
  if (B.slot === 'AR') return paintArmour();
  if (B.slot === 'AC') return paintMotors();
  $('rack').innerHTML = fits2(B.slot)
    .map(w => {
      const D = (B.slot === 'CM' ? CM : WP)[w],
        on = (lo[B.slot] || 'none') === w;
      if (B.slot === 'CM')
        return `<button data-w="${w}" aria-pressed="${on}"><span>${D.n}</span><em>${D.t} t</em><p>${D.d}</p></button>`;
      if (w === 'none')
        return `<button data-w="none" aria-pressed="${on}"><span>Empty</span><em>0 t</em></button>`;
      const s = spec(w),
        bar = (n, v, f, p) =>
          `<i>${n}<b>${v}</b><u><s class="${p ? 'p' : ''}" style="transform:scaleX(${clamp(f, 0.03, 1)})"></s></u></i>`;
      return `<button data-w="${w}" aria-pressed="${on}"><span>${D.n}</span><em>${D.t} t</em><div>${bar('Damage a shot', nf(s.hit), s.hit / 120)}${bar('Damage a second', nf(s.dps), s.dps / 68)}${bar('Range', s.rng[1], s.rng[0] / 1500)}${bar('Reload', nf(s.cd) + ' s', s.cd / 8)}${bar('Heat a shot', nf(s.heat), s.heat / 24, 1)}${bar('Heat a second', nf(s.hps), s.hps / 8, 1)}</div></button>`;
    })
    .join('');
  for (const b of $('rack').children)
    b.onclick = () => {
      const top = $('rack').scrollTop,
        w = b.dataset.w;
      HG.lo[k][B.slot] = w;
      saveH();
      setMech();
      paintHangar();
      buildBay();
      if (!B.solo && w !== 'none') {
        B.sel = 'w' + B.slot;
        B.dirty = true;
        paintInfo();
      }
      $('rack').scrollTop = top;
      $('rack').querySelector(`[data-w=${w}]`).focus({ preventScroll: true });
    };
};
const seek = () => {
  const r = $('rack'),
    e = r.querySelector('[aria-pressed=true]');
  if (e) r.scrollTop = e.offsetTop - r.offsetTop - r.clientHeight / 2 + e.offsetHeight / 2;
};
const view2 = s => {
  if (s && noPart(B.slot)) {
    B.slot = 'RA';
    paintRack();
  }
  B.solo = s;
  $('vm').setAttribute('aria-pressed', !s);
  $('vw').setAttribute('aria-pressed', s);
  buildBay();
};
const setX = v => {
  B.want = clamp(v, 0, 1);
  $('xs').value = B.want * 100;
  $('xb').textContent = B.want > 0.5 ? 'Put it together' : 'Explode';
};
const openBay = () => {
  S.mode = 'bay';
  hush();
  letGo();
  drop();
  for (const i of ['start', 'end', 'hud', 'kana', 'cred', 'keys']) $(i).hidden = true;
  $('bay').hidden = false;
  B.t = 0;
  B.sel = null;
  B.zoom = 1;
  B.yaw = 0.75;
  B.pitch = 0.1;
  B.spin = !mdev;
  setX(0);
  B.solo = false;
  $('vm').setAttribute('aria-pressed', true);
  $('vw').setAttribute('aria-pressed', false);
  paintHangar();
  buildBay();
  seek();
  $('bback').focus({ preventScroll: true });
};
const closeBay = () => {
  $('bay').hidden = true;
  cam.clearViewOffset();
  junk(B.root);
  if (B.m) bay.remove(B.m.disc);
  B.root = B.m = null;
  $('labels').innerHTML = '';
  $('leads').innerHTML = '';
  toHangar();
};
/* leader-line labels in two columns, like a workshop drawing */
const relabel = () => {
  B.dirty = false;
  spread(B.root, B.t, B.solo);
  if (B.m) B.m.root.position.y = 0;
  B.root.updateMatrixWorld(true);
  const map = new Map();
  B.root.traverse(o => {
    if (!o.isMesh) return;
    const c = B.solo ? o.userData.part : compOf(o);
    o.userData.cp = c;
    o.material = c && c === B.sel ? lit : o.userData.mat;
    if (!c) return;
    const b = new T.Box3().setFromObject(o);
    map.has(c) ? map.get(c).union(b) : map.set(c, b);
  });
  B.comps = [...map].map(([c, b]) => ({ c, p: b.getCenter(V(0, 0, 0)) }));
  const all = new T.Box3().setFromObject(B.root);
  B.cy = (all.min.y + all.max.y) / 2;
  const sz = all.getSize(V(0, 0, 0));
  B.ry = sz.y / 2;
  B.rx = Math.hypot(sz.x, sz.z) / 2;
  B.cxz = all.getCenter(V(0, 0, 0));
  const L = $('labels');
  L.innerHTML = '';
  $('leads').innerHTML = '';
  for (const q of B.comps) {
    const b = document.createElement('button');
    b.textContent = nameOf(q.c);
    b.setAttribute('aria-pressed', q.c === B.sel);
    b.onclick = () => pickComp(q.c);
    L.append(b);
    q.b = b;
    q.l = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    if (q.c === B.sel) q.l.setAttribute('class', 'on');
    $('leads').append(q.l);
  }
};
const bayStep = dt => {
  if (B.spin && !B.drag) B.yaw += dt * 0.22;
  const d = B.want - B.t;
  if (Math.abs(d) > 0.002) {
    B.t += d * (mdev ? 1 : 1 - Math.exp(-dt * 6));
    if (Math.abs(B.want - B.t) < 0.004) B.t = B.want;
    B.dirty = true;
  }
  if (B.dirty) relabel();
  const w = innerWidth,
    h = innerHeight,
    nar = w < 900,
    r = $('stage').getBoundingClientRect(),
    tn = Math.tan(cam.fov * 0.00873),
    th = ((tn * r.width) / h) * (B.t > 0.3 ? (B.solo ? 0.64 : nar ? 0.86 : 0.8) : 0.92),
    tv = ((tn * r.height) / h) * 0.92,
    D = (Math.max(B.ry / tv, (B.rx * 0.86) / th) + B.rx * 0.35) * B.zoom;
  B.cx ??= V(0, 0, 0);
  B.cx.lerp(B.cxz, 1 - Math.exp(-dt * 8));
  B.cs = lerp(B.cs ?? B.cy, B.cy, 1 - Math.exp(-dt * 8));
  B.ds = lerp(B.ds ?? D, D, 1 - Math.exp(-dt * 8));
  cam.position.set(
    B.cx.x + Math.sin(B.yaw) * Math.cos(B.pitch) * B.ds,
    Math.max(0.8, B.cs + Math.sin(B.pitch) * B.ds),
    B.cx.z - Math.cos(B.yaw) * Math.cos(B.pitch) * B.ds,
  );
  cam.up.set(0, 1, 0);
  cam.lookAt(B.cx.x, B.cs, B.cx.z);
  cam.setViewOffset(w, h, w / 2 - (r.left + r.width / 2), h / 2 - (r.top + r.height / 2), w, h);
  cam.updateMatrixWorld();
  B.sky.position.copy(cam.position);
  // labels
  const show = B.t > 0.3,
    cols = [[], []];
  for (const q of B.comps) {
    const v = tmp.copy(q.p).project(cam);
    q.x = (v.x * 0.5 + 0.5) * w;
    q.y = (-v.y * 0.5 + 0.5) * h;
    const on = show || q.c === B.sel;
    q.b.hidden = !on;
    q.l.style.display = on ? '' : 'none';
    if (on) cols[q.x > r.left + r.width / 2 ? 1 : 0].push(q);
  }
  const gap = nar ? 23 : 30;
  while (Math.abs(cols[0].length - cols[1].length) > 2) {
    const i = cols[0].length > cols[1].length ? 0 : 1,
      c = cols[i].reduce((a, q) =>
        Math.abs(q.x - r.left - r.width / 2) < Math.abs(a.x - r.left - r.width / 2) ? q : a,
      );
    cols[i].splice(cols[i].indexOf(c), 1);
    cols[1 - i].push(c);
  }
  cols.forEach((c, i) => {
    c.sort((a, b) => a.y - b.y);
    let y = r.top + 14;
    c.forEach(q => {
      q.ly = Math.max(y, q.y);
      y = q.ly + gap;
    });
    let m = r.bottom - 14;
    for (let j = c.length - 1; j >= 0; j--) {
      c[j].ly = Math.min(c[j].ly, m);
      m = c[j].ly - gap;
    }
    for (const q of c) {
      const X = i ? r.right - 8 : r.left + 8;
      q.b.style.transform = `translate(${X}px,${q.ly}px) translate(${i ? '-100%' : '0'},-50%)`;
      q.bw ??= q.b.offsetWidth;
      const lx = i ? X - q.bw - 3 : X + q.bw + 3;
      q.l.setAttribute('d', `M${lx} ${q.ly}L${lerp(lx, q.x, 0.35)} ${q.ly}L${q.x} ${q.y}`);
    }
  });
};
/* turning, zooming, tapping */
const bcv = $('c'),
  bray = new T.Raycaster(),
  np = new T.Vector2();
bcv.addEventListener('pointerdown', e => {
  if (S.mode !== 'bay') return;
  B.pts.set(e.pointerId, [e.clientX, e.clientY]);
  B.drag = { x: e.clientX, y: e.clientY, m: 0 };
  B.spin = false;
  try {
    bcv.setPointerCapture(e.pointerId);
  } catch {}
});
bcv.addEventListener('pointermove', e => {
  if (S.mode !== 'bay' || !B.pts.has(e.pointerId)) return;
  const o = B.pts.get(e.pointerId);
  if (B.pts.size === 2) {
    const q = [...B.pts.values()],
      d0 = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]);
    B.pts.set(e.pointerId, [e.clientX, e.clientY]);
    const r = [...B.pts.values()],
      d1 = Math.hypot(r[0][0] - r[1][0], r[0][1] - r[1][1]);
    B.zoom = clamp((B.zoom * d0) / Math.max(20, d1), 0.35, 1.7);
    B.drag.m = 99;
    return;
  }
  const dx = e.clientX - o[0],
    dy = e.clientY - o[1];
  B.pts.set(e.pointerId, [e.clientX, e.clientY]);
  B.drag.m += Math.abs(dx) + Math.abs(dy);
  B.yaw += dx * 0.009;
  B.pitch = clamp(B.pitch + dy * 0.006, -0.25, 1.35);
});
for (const n of ['pointerup', 'pointercancel'])
  addEventListener(n, e => {
    if (!B.pts.delete(e.pointerId) || S.mode !== 'bay') return;
    const d = B.drag;
    if (!B.pts.size) B.drag = null;
    if (n === 'pointerup' && d && d.m < 7) {
      const w = innerWidth,
        h = innerHeight;
      np.set((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2);
      cam.updateMatrixWorld();
      bray.setFromCamera(np, cam);
      const hit = bray.intersectObject(B.root, true)[0];
      const c = hit && hit.object.userData.cp;
      if (c) pickComp(c);
      else if (B.sel) pickComp(B.sel);
    }
  });
bcv.addEventListener(
  'wheel',
  e => {
    if (S.mode !== 'bay') return;
    e.preventDefault();
    B.zoom = clamp(B.zoom * Math.exp(e.deltaY * 0.0011), 0.35, 1.7);
  },
  { passive: false },
);
addEventListener('keydown', e => {
  if (S.mode !== 'bay' || e.target.tagName === 'INPUT') return;
  const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[
    e.code
  ];
  if (k && !e.target.closest?.('#rack,#bl')) {
    e.preventDefault();
    B.spin = false;
    B.yaw += k[0];
    B.pitch = clamp(B.pitch + k[1], -0.25, 1.35);
  }
  if (e.code === 'KeyX') setX(B.want > 0.5 ? 0 : 1);
  if (e.code === 'Escape') closeBay();
});
$('xs').oninput = () => setX($('xs').value / 100);
$('xb').onclick = () => setX(B.want > 0.5 ? 0 : 1);
$('vm').onclick = () => view2(false);
$('vw').onclick = () => view2(true);
$('fit').onclick = openBay;
$('bback').onclick = closeBay;
$('bgo').onclick = () => {
  closeBay();
  $('go').click();
};

export { B, bay, bayStep, buildBay, closeBay, openBay, paintRack, pickComp, setX, view2 };
