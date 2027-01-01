// The mech bay: turntable, exploded view, labels and weapon cards.
import { C } from './company.js';
import { fitDeal, fromBay } from './base.js';
import * as T from 'three';
import { $, V, clamp, lerp, mdev, sm, tmp } from './core.js';
import { jets } from './kit.js';
import { S, game } from './state.js';
import { ACTUATOR, ENGINE, KIND, SEC, USUAL, WP, SPINE } from './balance.js';
import { cam, scene } from './ink.js';
import { boxG, mesh, surf } from './geometry.js';
import { GP, counterOn, gunOn, rackOn } from './weapon-models.js';
import { FL, greens, mats, mk, paint, pose, tg } from './mechs.js';
import { LENT, paceStep, paces } from './paces.js';
import { hush } from './radio.js';
import { roomTone, shop, sound } from './sound.js';
import { hall, workshop } from './workshop.js';
import { drop, letGo } from './controls.js';
import { HG, SLOT, PICK, inMount, inside, paintHangar, plate, toHangar } from './hangar.js';
import {
  H,
  about,
  bars,
  figure,
  HALL,
  fitKey,
  hint,
  spot,
  paintFit,
  partName,
  noClick,
  placeCards,
  put,
  release,
  resting,
  secOf,
} from './fitting.js';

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
    // the component under a dragged part, and the one sliding into place
    hot: null,
    snap: null,
    solo: false,
    bare: false,
    // going through its moves
    moving: false,
    sel: null,
    m: null,
    gun: null,
    comps: [],
    dirty: true,
    slide: null,
    axis: V(0, 0, 0),
    cy: 7,
    pts: new Map(),
    last: 0,
  };
bay.add(hall);
const lit = FL('#e8799c', 0.98, 0.75, 1, 0.12);
const FACT = {
  // component -> [name, note]
  cockpit: [
    'Head',
    'You sit here, behind armoured glass. Sights, scanners and aiming computers go here, and are lost with it.',
  ],
  seat: ['Pilot’s seat', 'Four-point harness, one worried pilot.'],
  reactor: ['Engine', 'Powers everything. If the core armour goes, so does this, and the fight is over.'],
  core: ['Core armour', 'The plating around the engine. When it reaches zero you’re out.'],
  LT: ['Left torso', 'Holds the left shoulder mount. Lose it and the left arm goes too.'],
  RT: ['Right torso', 'Anchors the right arm. Lose it and that arm goes too.'],
  LA: ['Left arm', 'Carries your right-click weapon. It can be shot clean off.'],
  RA: ['Right arm', 'Carries your left-click weapon. It can be shot clean off.'],
  LL: [
    'Left leg',
    'One crippled leg leaves you limping at a fifth of your speed. Lose both and you’re out of the fight.',
  ],
  RL: [
    'Right leg',
    'One crippled leg leaves you limping at a fifth of your speed. Lose both and you’re out of the fight.',
  ],
  gyro: ['Gyro', 'Keeps the machine upright and swings the torso.'],
  hips: ['Hips', 'The turret ring lets you aim one way and walk another.'],
  jets: ['Jump jets', 'Hold Space to climb. They recharge on the ground.'],
  aerial: ['Radio aerial', 'Harbour Control’s line to you.'],
  dish: ['Dish and spotlight', 'One finds them, the other lets them know.'],
};
// a scorpion has other things in those places
const SCORPION = {
    LT: [
      'Tail',
      'Holds the sting, and the coils that charge the rail. Lose it and the rail charges at half speed.',
    ],
    RT: ['Rear of the hull', 'Anchors the tail and the hind legs.'],
    LA: ['Left claw', 'Carries your right-click weapon, and holds whoever gets the sting.'],
    RA: ['Right claw', 'Carries your left-click weapon, and holds whoever gets the sting.'],
    LL: [
      'Left legs',
      'All three give way together, and leave you limping. Lose both sides and you’re out of the fight.',
    ],
    RL: [
      'Right legs',
      'All three give way together, and leave you limping. Lose both sides and you’re out of the fight.',
    ],
  },
  fact = c => (KIND[HG.kind].spine && SCORPION[c]) || FACT[c],
  // where a weapon is, or nothing
  place = s => (KIND[HG.kind].spine && { CT: 'Core', LT: 'Tail' }[s]) || SLOT[s];
const NOTE = {
  Barrel: 'Guides the shell. Longer means straighter.',
  Breech: 'Loads and seals each round.',
  'Recoil spring': 'Soaks up each shot so the next one flies true.',
  Shells: 'You never run dry. Somebody at the base sees to that.',
  Barrels: 'Fire together or in turn, depending on the gun.',
  'Pellet shells': 'Fourteen pellets a shot, seven damage each.',
  'Beam tubes': 'Two beams, one point.',
  'Laser housing': 'Small, light and hard to break.',
  'Beam tube': 'Keeps the beam straight.',
  'Focusing lens': 'Brings the beam to a point. Hits instantly.',
  'Crystal rods': 'Where the light builds up.',
  'Crystal rod': 'Where the light builds up.',
  Capacitor: 'Dumps its whole charge at once, which is why this one runs so hot.',
  'Power cell': 'A small charge, quickly topped up.',
  'Cooling fins': 'Fighting a losing battle.',
  'Ammunition drum': 'Ten rounds a second go through here. It turns on by one for each.',
  'Drum lid': 'Lift it, and there they lie in a ring.',
  'Barrel block': 'Tips down on its hinge, so the shells can go in.',
  Latch: 'Holds the gun shut. You would notice if it didn’t.',
  'Recoil cylinders': 'Take the full force of four barrels.',
  Rails: 'The slug rides between them. No powder at all.',
  'Muzzle frame': 'Two rails that want to fly apart. This says no.',
  'Power cable': 'As thick as your leg. Don’t lean on it.',
  'Breech hatch': 'Slug goes in, hatch shuts, everybody steps back.',
  'Magnet coils': 'Each one pulls the slug faster than the last.',
  'Capacitor housing': 'Most of the fifteen tonnes sits here.',
  Capacitors: 'Four and a half seconds to fill, gone in an instant.',
  'Capacitor bank': 'Most of the twenty tonnes sits here.',
  'Charge rings': 'Two seconds to fill, gone in an instant.',
  'Heavy slug': 'A hundred and forty damage in a single piece of metal.',
  'Breech bolt': 'Shoves the next slug in while the vents are open.',
  Sight: 'Looks where you look, three times closer.',
  'Rail collar': 'Holds the rails apart. They would rather not be.',
  'Spare slugs': 'Solid metal. Nothing in them can blow up.',
  Loader: 'Turns the magazine on by one, every shot.',
  Magazine: 'Seven slugs. The feed behind it keeps it full.',
  Vents: 'Open after a shot to let the heat out.',
  'Motor housing': 'Drives the barrels. Most of the twelve tonnes sits here.',
  'Barrel bearing': 'Lets six barrels turn as one.',
  Spindle: 'Two and a half turns a second, a shot for each barrel.',
  'Six barrels': 'Each one fires and then has five shots to cool.',
  'Barrel clamps': 'Keep the barrels from shaking apart.',
  'Muzzle shroud': 'Holds six muzzles in a ring.',
  'Gun sight': 'Looks where you look, twice as close.',
  'Feed cover': 'Lift it to thread a new belt.',
  'Feed sprocket': 'Pulls the belt in, one link for every shot.',
  'Shell belt': 'Fifteen rounds a second go through here.',
  'Shell box': 'Longer than it looks. You never run dry.',
  Receiver: 'Takes the kick, and puts the next round where it belongs.',
  'Flak barrel': 'Slides back to soak up the shot.',
  'Flak brake': 'Vents gas sideways to tame the kick.',
  'Loading door': 'Opens to throw out the empty case.',
  Bolt: 'Shoves the next shell home.',
  'Flak shell': 'Goes off beside whoever it passes, in six pieces of eight damage each.',
  'Spent case': 'Empty, and hot.',
  'Shell magazine': 'Lifts the next shell into place.',
  'Burner housing': 'Mixes fuel and air, and tries to stay cool.',
  'Heat shield': 'Six holes let the heat out, before it gets to your arm.',
  'Flame nozzle': 'Glows red after a second or two, and then white.',
  Igniters: 'Three prongs that light the fuel as it leaves.',
  'Fuel gauge': 'Trembles, and jumps when you fire.',
  'Fuel hose': 'As thick as a tree trunk.',
  'Vent cover': 'Lifts, so that somebody can get at the pump.',
  'Fuel pump': 'Pushes the flames out to 45 metres.',
  'Fuel valves': 'Shut by themselves when a tank comes off.',
  'Fuel tanks': 'Never run dry in a fight. Your heat is the limit.',
  'Launcher housing': 'Holds twelve rockets, and the fire they leave behind.',
  'Blast doors': 'Swing up before the first rocket, and shut to reload.',
  'Aiming lenses': 'Follow your crosshair and tell the rockets where it went.',
  'Exhaust louvres': 'Let the flames out at the back.',
  'Reload hatch': 'Drops open so that the tray can slide out.',
  'Loading tray': 'Takes three rockets at a time.',
  Rockets: 'Steer to where you aim. They follow nobody by themselves.',
  'Pulse chamber': 'Splits one charge into two beams, a fifth of a second apart.',
  'Recoil ram': 'Light has no kick. The pump behind it does.',
  'Focus ring': 'Winds up before each shot, then snaps back.',
  'Lens hood': 'Keeps dust and rain off the glass.',
  'Precision lens': 'Both beams leave here, so both land in one spot if you hold still.',
  'Twin lenses': 'The top one fires first, then the one below.',
  'Crystal core': 'Where the light comes from. Hot enough to need three vents.',
  Slug: 'Ninety damage in a single piece of metal.',
  'Armoured well': 'Sunk in the shoulder. Stops a stray round setting off the lot.',
  Turntable: 'Bolted straight to the armour. It holds in a sprint.',
  'Launch pods': 'Five missiles in each. They tip up before the first one leaves.',
  'Launch lid': 'All you see of it, until it opens.',
  'Lid rams': 'Throw the lid open in a fifth of a second.',
  'Exhaust flaps': 'Swing open so the flames have somewhere to go.',
  'Seeker eye': 'Needs just under a second of steady aim to lock.',
  Missiles: 'Climb first, then dive at the target you locked.',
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
  'Drone box': 'Padded inside. Drones bruise easily.',
  Hatches: 'Spring open one after the other.',
  'Service door': 'Behind it is what keeps the second launch warm while the first is out.',
  'Welding drones': 'Four to a launch. They have one job, and about half a minute.',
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
  // it was given its names as it was put together
  if (m.spine) {
    const e = m.engine;
    if (e.power > 0)
      TAG(
        mesh(
          new T.CylinderGeometry(0.62, 0.62, 0.4 + 0.25 * e.slots, 12).rotateX(Math.PI / 2),
          mats.lens,
          [0, 0.2, -1.5],
          0,
          null,
          m.bones.body.n,
        ),
        'reactor',
      );
    return;
  }
  const T1 = m.torso,
    M = T1.children.filter(o => o.isMesh),
    aer = m.aerial,
    [shell, nose, glass, roof] = M.filter(o => o !== aer);
  for (const o of m.hip.children)
    if (o.isMesh) {
      TAG(o, 'hips');
      // it stays put, but its place has to be known
      EX(o, 0, 0, 0);
    }
  EX(m.torso, 0, 1.7, 0);
  for (const l of m.legs) {
    TAG(l.h, l.key);
    EX(l.h, l.s * 1.7, -1.3, 0);
    EX(l.kn, 0, -1.5, 0);
    EX(l.sh, 0, -1.1, 0);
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
  if (aer) TAG(aer, 'aerial');
  EX(aer, 0, 5.6, 1.6);
  TAG(m.headg, 'cockpit');
  EX(m.headg, 0, 6.6, -3.4);
  TAG(m.backg, 'core');
  EX(m.backg, 0, 2, 5);
  for (const s of [-1, 1]) {
    const g = m.side[s];
    EX(g, s * 3.2, 0, 0);
    for (const o of g.children)
      if (o.isMesh) {
        // some of it knows what it is already
        if (o.userData.comp) continue;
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
  I(T1, new T.CylinderGeometry(0.62, 0.62, 1.9, 12), mats.lens, 0, 1.7, 0.2, 'reactor');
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
  // the engine is as big as the one that's fitted
  const big = 0.55 + 0.11 * m.engine.slots;
  for (const o of T1.children)
    if (o.userData.comp === 'reactor') {
      o.visible = m.engine.power > 0;
      o.scale.setScalar(big);
      o.position.set(o.position.x * big, 1.7 + (o.position.y - 1.7) * big, 0.2 + (o.position.z - 0.2) * big);
    }
  const sz = glass.position.z + 0.35;
  for (const [g, y, z] of [
    [tg(0.62, 0.16, 0.6), 2.45, 0],
    [tg(0.6, 0.75, 0.16, 0.8), 2.85, 0.32],
    [tg(0.34, 0.24, 0.2), 3.24, 0.32],
  ])
    EX(I(T1, g, mats.mineG, 0, y, sz + z, 'seat'), 0, 3, -1.4);
  for (const r of [0, 1.571])
    I(m.hip, new T.TorusGeometry(0.62, 0.11, 6, 18).rotateY(r), mats.lens, 0, 1.55, 0, 'gyro');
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
    if (u.fx) o.position.addScaledVector(u.fx, 1 - t);
    if (u.within) o.visible = t > 0.1;
    // a belt hangs only between what is together
    if (u.belt) o.visible = B.bare && t <= 0.1;
  });
// in one piece, the limbs and shoulders stand a little apart, so that each is behind its own card
// `room` is how tall the cards make it
const open = (m, room) => {
  m.root.position.x = m.root.rotation.y = 0;
  m.root.traverse(o => {
    const u = o.userData;
    if (u.bp) o.position.copy(u.bp);
    delete u.fx;
  });
  // on its own, a mech stands as it was built
  if (room < 0 || m.spine) {
    m.root.updateMatrixWorld(true);
    B.tall = B.own = new T.Box3().setFromObject(m.root).max.y;
    B.room = room || B.own;
    return;
  }
  const boxOf = (g, s) => {
      const b = new T.Box3();
      m.root.updateMatrixWorld(true);
      g.traverse(o => o.isMesh && compOf(o) === s && b.union(new T.Box3().setFromObject(o)));
      return b;
    },
    foot = boxOf(m.root, 'LL').min.y,
    // a little taller than it is, to make room between the sections
    own = (boxOf(m.root, 'core').max.y - foot) * 1.1,
    tall = room || own,
    apart = (g, s, side, up) => {
      const c = boxOf(g, s === 'CT' ? 'core' : s).getCenter(V(0, 0, 0)),
        [x, y] = spot(s);
      g.userData.fx = V(side ? x * tall - c.x : 0, up ? foot + y * tall - c.y : 0, 0).divideScalar(m.K.sc);
      g.position.add(g.userData.fx);
    };
  // the torso first, because the shoulders and arms ride on it
  apart(m.torso, 'CT', false, true);
  // the head is several things on the torso, lifted together
  // One that sits further back looks lower from where you stand, so it goes up a little more
  const head = boxOf(m.torso, 'cockpit').getCenter(V(0, 0, 0)),
    lift = foot + spot('HD')[1] * tall - head.y + Math.max(0, head.z + 2) * 0.35;
  for (const o of m.torso.children)
    if (['cockpit', 'seat', 'aerial'].includes(o.userData.comp)) {
      o.userData.fx = V(0, lift / m.K.sc, 0);
      o.position.add(o.userData.fx);
    }
  // and the hips, if they'd stick out from under their card
  const drop = foot + spot('HP')[1] * tall - boxOf(m.hip, 'hips').getCenter(V(0, 0, 0)).y,
    far = Math.sign(drop) * Math.max(0, Math.abs(drop) - tall * 0.04);
  for (const o of m.hip.children)
    if (o.userData.comp === 'hips') {
      o.userData.fx = V(0, far / m.K.sc, 0);
      o.position.add(o.userData.fx);
    }
  for (const q of ['LA', 'RA']) apart(m.arms[q].g, q, true, true);
  for (const l of m.legs) apart(l.h, l.key, true, false);
  apart(m.side[-1], 'LT', true, true);
  apart(m.side[1], 'RT', true, true);
  B.tall = own;
  B.room = tall;
};
const junk = o => {
  if (o) {
    bay.remove(o);
    o.traverse(n => n.geometry && n.geometry !== boxG && n.geometry.dispose());
  }
};
// nothing stands in the bay but the mechs named here, however quickly you went from one to the next
const clear = (...keep) => {
  for (const o of [...bay.children]) if (o !== hall && !LENT.includes(o) && !keep.includes(o)) junk(o);
};
const nameOf = c =>
  B.solo ? c : c[0] === 'w' && place(c.slice(1)) ? inMount(HG.kind, c.slice(1)).n : fact(c)[0];
const buildBay = () => {
  const k = HG.kind,
    lo = HG.lo[k];
  if (B.slot !== 'CM' && !KIND[k].slots.includes(B.slot)) B.slot = 'RA';
  B.snap = null;
  // changing mech: the old one rides out along the rails as the new one rides in
  if (B.slide?.fresh && B.m && !B.solo) {
    B.slide.old = B.root;
    B.slide.fresh = false;
    clear(B.root);
  } else {
    B.slide = null;
    clear();
  }
  B.m = null;
  B.sel = null;
  if (B.solo) {
    const w = lo[B.slot],
      g = new T.Group(),
      q = new T.Group(),
      a = paint(k);
    g.add(q);
    // a rack, and a gun on a shoulder, stand on their own. A gun on an arm has a forearm behind it
    const sh = B.slot[1] === 'T' || WP[w]?.ty === 'missile';
    if (B.slot === 'CM') counterOn(q, w || 'none', a, true);
    else if (!sh) GP(q, tg(1.6, 1.5, 3.3, 0.85, 0.9), mats.mineL, 0, 0, -0.9, 'Forearm mount', [0, 0, 2.4]);
    if (B.slot !== 'CM') (sh ? rackOn : gunOn)(q, w, a, mats.mineL, true);
    greens(q);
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
    const m = mk(k, lo, true, HG.ar[k], inside(k));
    scene.remove(m.root, m.disc);
    bay.add(m.root, m.disc);
    m.p.set(0, 0, 0);
    m.g = 0;
    m.yaw = m.ty = 0;
    pose(m, 0);
    m.disc.position.y = 0.2;
    dress(m);
    bake(m.root);
    open(m, B.bare ? -1 : B.room > 0 && k === B.kind ? B.room : 0);
    B.kind = k;
    B.m = m;
    B.root = m.root;
  }
  B.dirty = true;
  paintInfo();
};
const pickComp = c => {
  B.sel = B.sel === c ? null : c;
  if (B.sel && !B.solo && /^w[LRC]/.test(B.sel)) {
    B.slot = B.sel.slice(1);
  }
  B.dirty = true;
  paintFit();
  paintInfo();
};
// what's selected, or a part from the bin or a card
const paintInfo = it => {
  const c = B.sel,
    K = KIND[HG.kind],
    e = $('info2');
  let h = '',
    n = '',
    d = '';
  if (it) {
    n = partName(it);
    d = about(it);
  } else if (!c) {
    n = B.solo ? inMount(HG.kind, B.slot).n : K.name;
    d = B.solo
      ? 'Pull it apart, then pick a part to see what it does.'
      : 'Drag the mech to turn it. Explode it to see what’s inside.';
  } else if (B.solo) {
    n = c;
    d = c === 'Forearm mount' ? 'Bolts the weapon to the arm.' : NOTE[c] || '';
  } else if (c[0] === 'w' && place(c.slice(1))) {
    const w = inMount(HG.kind, c.slice(1));
    n = w.n;
    d = `${place(c.slice(1))}. ${w.d}`;
  } else {
    [n, d] = fact(c);
    const s = c === 'cockpit' ? 'HD' : c === 'core' ? 'CT' : c;
    if (SEC.includes(s)) h = `${Math.round(plate(HG.kind, s))} armour`;
    if (c === 'reactor') [n, h] = [ENGINE[HG.eng[HG.kind]].n, `${ENGINE[HG.eng[HG.kind]].power} power`];
    if (c === 'jets') {
      const J = jets({ K, mod: HG.mod[HG.kind], hp: {} });
      h = J.lift
        ? `${nf(K.burn * J.burn)} s of thrust, ${nf(J.hot)} heat a second, ${nf(1 / (K.re || USUAL.re))} s to refill`
        : 'None fitted. They go in the legs';
    }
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
  if (it) e.insertAdjacentHTML('beforeend', bars(it));
};
const view2 = s => {
  B.solo = s;
  bare(false);
  $('vm').setAttribute('aria-pressed', !s);
  $('vw').setAttribute('aria-pressed', s);
  buildBay();
};
// the mech by itself: no cards, no panels
const bare = v => {
  if (v === B.bare) return;
  if (!v) show(false);
  B.bare = v;
  B.yaw = 0;
  B.dirty = true;
  $('bay').classList.toggle('bare', v);
  $('vb').textContent = v ? 'Show load-out' : 'Hide load-out';
  $('vb').setAttribute('aria-pressed', v);
  if (v) {
    release();
    B.spin = !mdev;
    B.pitch = 0.04;
    if (B.solo) view2(false);
  }
};
// everything it can do in a fight. It needs the room, so the load-out is put away
const show = v => {
  if (v === B.moving) return;
  if (v) {
    bare(true);
    setX(0);
    // a little from the side, where you see more of it
    B.yaw = 0.6;
  }
  B.moving = v;
  paces(v, bay);
  $('mv').textContent = v ? 'Stop moves' : 'Moves';
  $('mv').setAttribute('aria-pressed', v);
  // back as it was built
  if (!v && B.m) buildBay();
};
const setX = v => {
  if (v > 0) show(false);
  B.want = clamp(v, 0, 1);
  if (B.want > 0.5 && H.it) {
    release();
    resting();
  }
  $('xs').value = B.want * 100;
  $('xb').textContent = B.want > 0.5 ? 'Put it together' : 'Explode';
};
// the next mech along, or the one before
const swapMech = d => {
  if (B.slide) return;
  // in a campaign you change the one you came for
  if (C.on) return;
  const to = PICK[(PICK.indexOf(HG.kind) + d + PICK.length) % PICK.length];
  document.querySelector(`[data-mech=${to}]`).click();
};
const openBay = () => {
  S.mode = 'bay';
  sound();
  roomTone(true);
  hush();
  letGo();
  drop();
  for (const i of ['start', 'squad', 'end', 'hud', 'cred', 'keys']) $(i).hidden = true;
  $('bay').hidden = false;
  bare(false);
  B.t = 0;
  B.sel = null;
  B.zoom = 1;
  B.yaw = 0;
  B.pitch = 0.04;
  // it stands still while the cards are out, and turns when it's exploded or a weapon is on show
  B.spin = !mdev;
  B.hot = null;
  B.flip = false;
  release();
  resting();
  setX(0);
  B.solo = false;
  $('vm').setAttribute('aria-pressed', true);
  $('vw').setAttribute('aria-pressed', false);
  paintHangar();
  buildBay();
  $(C.on ? 'bno' : 'bback').focus({ preventScroll: true });
};
const closeBay = keep => {
  show(false);
  roomTone(false);
  B.slide = null;
  release();
  $('bay').hidden = true;
  cam.clearViewOffset();
  clear();
  B.root = B.m = null;
  $('labels').innerHTML = '';
  $('leads').innerHTML = '';
  fromBay(keep);
  toHangar();
};
/* leader-line labels in two columns, like a workshop drawing */
const relabel = () => {
  B.dirty = false;
  spread(B.root, B.t, B.solo);
  if (B.snap)
    B.root.traverse(o => {
      const u = o.userData;
      if (u.ex && u.comp === B.snap.c) o.position.addScaledVector(u.ex, B.snap.t ** 2 * 0.6);
    });
  if (B.m) B.m.root.position.y = 0;
  // measured facing front, then turned with the turntable each frame
  B.root.position.x = B.root.rotation.y = 0;
  B.root.updateMatrixWorld(true);
  const map = new Map();
  B.root.traverse(o => {
    if (!o.isMesh) return;
    const c = B.solo ? o.userData.part : compOf(o);
    o.userData.cp = c;
    o.material = c && (c === B.sel || c === B.hot) ? lit : o.userData.mat;
    if (!c || o.userData.none) return;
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
    if (q.c === B.sel || q.c === B.hot) q.l.setAttribute('class', 'on');
    $('leads').append(q.l);
  }
};
const bayStep = dt => {
  const fit = !B.solo && B.want <= 0.5;
  if (B.spin && !B.drag && (!fit || B.bare)) B.yaw += dt * 0.22;
  if (B.snap) {
    B.snap.t -= dt * (mdev ? 99 : 3);
    if (B.snap.t <= 0) B.snap = null;
    B.dirty = true;
  }
  const d = B.want - B.t;
  if (Math.abs(d) > 0.002) {
    B.t += d * (mdev ? 1 : 1 - Math.exp(-dt * 6));
    if (Math.abs(B.want - B.t) < 0.004) B.t = B.want;
    B.dirty = true;
  }
  if (B.slide) {
    B.slide.t += dt / (mdev ? 0.01 : 1.25);
    if (B.slide.t >= 1) {
      junk(B.slide.old);
      B.slide = null;
    }
  }
  const w = innerWidth,
    h = innerHeight,
    nar = w < 1024,
    r = $('stage').getBoundingClientRect(),
    full = figure(r).h,
    tn = Math.tan(cam.fov * 0.00873),
    th = ((tn * r.width) / h) * (B.t > 0.3 ? (B.solo ? 0.64 : nar ? 0.86 : 0.8) : 0.92),
    tv = ((tn * r.height) / h) * 0.92;
  // the sections stand as far apart as the cards over them
  if (fit && B.m) {
    const room = B.bare ? -1 : (figure(r, (B.room < 0 ? B.own : B.tall) / HALL).h / full) * HALL;
    if (Math.abs(room - B.room) > 0.05) {
      open(B.m, room);
      B.dirty = true;
    }
  }
  if (B.dirty) relabel();
  B.root.rotation.y = B.yaw;
  if (B.slide) {
    // slow to start and slow to stop, like anything that weighs ninety tonnes
    const k = sm(0, 1, B.slide.t);
    B.root.position.x = B.slide.dir * -46 * (1 - k);
    if (B.slide.old) B.slide.old.position.x = B.slide.dir * 46 * k;
  }
  // it waits until it has ridden in and is in one piece
  if (B.moving && B.m && !B.slide && !B.t) paceStep(B.m, dt, B.yaw);
  if (B.m) B.m.disc.position.x = B.root.position.x;
  B.root.updateMatrixWorld(true);
  workshop(dt, game.time, {
    yaw: B.yaw,
    height: B.solo ? 10 : B.room < 0 ? B.tall : B.room,
    moving: !!B.slide || !fit,
  });
  // the same view of the room for every mech, so that you can compare them
  const D =
    (fit
      ? (HALL * h) / (2 * tn * full * 0.96) + 3
      : Math.max(B.ry / tv, (B.rx * (B.solo ? 1.1 : 0.86)) / th) + B.rx * 0.35) *
    B.zoom *
    // without the cards, its claws and feet reach out under the edge of the picture
    (fit && B.bare && B.m?.spine ? SPINE.bay : 1);
  B.cx ??= V(0, 0, 0);
  B.cx.lerp(fit ? B.axis : B.cxz, 1 - Math.exp(-dt * 8));
  const cy = fit ? HALL / 2 : B.cy;
  B.cs = lerp(B.cs ?? cy, cy, 1 - Math.exp(-dt * 8));
  B.ds = lerp(B.ds ?? D, D, 1 - Math.exp(-dt * 8));
  // the turntable turns the mech, and the camera only climbs
  cam.position.set(B.cx.x, Math.max(0.8, B.cs + Math.sin(B.pitch) * B.ds), B.cx.z - Math.cos(B.pitch) * B.ds);
  cam.up.set(0, 1, 0);
  cam.lookAt(B.cx.x, B.cs, B.cx.z);
  cam.setViewOffset(w, h, w / 2 - (r.left + r.width / 2), h / 2 - (r.top + r.height / 2), w, h);
  cam.updateMatrixWorld();
  // labels, or the cards while it's in one piece
  const show = B.t > 0.3 && !fit,
    cols = [[], []];
  for (const q of B.comps) {
    const v = tmp.copy(q.p).applyAxisAngle(cam.up, B.yaw).project(cam);
    q.x = (v.x * 0.5 + 0.5) * w;
    q.y = (-v.y * 0.5 + 0.5) * h;
    const on = show || (B.solo && q.c === B.sel);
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
  placeCards(r, fit && !B.bare);
};
/* turning, zooming, tapping */
const bcv = $('c'),
  bray = new T.Raycaster(),
  np = new T.Vector2();
// the mech can be turned by its cards too, anywhere that isn't a part
$('cards').addEventListener('pointerdown', e => {
  const card = e.target.closest('.sec');
  if (!card || e.target.closest('.it')) return;
  B.pts.set(e.pointerId, [e.clientX, e.clientY]);
  B.drag = { m: 0, card };
});
bcv.addEventListener('pointerdown', e => {
  if (S.mode !== 'bay') return;
  B.pts.set(e.pointerId, [e.clientX, e.clientY]);
  B.drag = { x: e.clientX, y: e.clientY, m: 0 };
  B.spin = false;
  try {
    bcv.setPointerCapture(e.pointerId);
  } catch {}
});
addEventListener('pointermove', e => {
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
  B.pitch = clamp(B.pitch + dy * 0.006, -0.2, 0.75);
});
for (const n of ['pointerup', 'pointercancel'])
  addEventListener(n, e => {
    if (!B.pts.delete(e.pointerId) || S.mode !== 'bay') return;
    const d = B.drag;
    if (!B.pts.size) B.drag = null;
    if (d?.card) {
      // a short press is a click on the card
      if (d.m >= 7) noClick();
    } else if (n === 'pointerup' && d && d.m < 7) {
      const w = innerWidth,
        h = innerHeight;
      np.set((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2);
      cam.updateMatrixWorld();
      bray.setFromCamera(np, cam);
      const hit = bray.intersectObject(B.root, true)[0];
      const c = hit && hit.object.userData.cp;
      if (H.it) c && put(secOf(c));
      else if (c) pickComp(c);
      else if (B.sel) pickComp(B.sel);
    }
  });
for (const n of ['c', 'cards'])
  $(n).addEventListener(
    'wheel',
    e => {
      if (S.mode !== 'bay') return;
      e.preventDefault();
      B.zoom = clamp(B.zoom * Math.exp(e.deltaY * 0.0011), 0.35, 1.7);
    },
    { passive: false },
  );
addEventListener('keydown', e => {
  if (S.mode !== 'bay' || e.target.tagName === 'INPUT' || fitKey(e)) return;
  const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[
    e.code
  ];
  if (k && !e.target.closest?.('#bin,#bl')) {
    e.preventDefault();
    B.spin = false;
    B.yaw += k[0];
    B.pitch = clamp(B.pitch + k[1], -0.2, 0.75);
  }
  if (e.code === 'KeyA') swapMech(-1);
  if (e.code === 'KeyD') swapMech(1);
  if (e.code === 'KeyV') $('vb').click();
  if (e.code === 'KeyG') $('mv').click();
  if (e.code === 'KeyX') setX(B.want > 0.5 ? 0 : 1);
  if (e.code === 'Escape') {
    // not by accident, with a new fit half done
    if (fitDeal()?.changed) hint('Choose Fit it to keep your changes, or Cancel to undo them.', true);
    else closeBay();
  }
});
$('xs').oninput = () => setX($('xs').value / 100);
$('xb').onclick = () => setX(B.want > 0.5 ? 0 : 1);
$('vm').onclick = () => view2(false);
$('vw').onclick = () => view2(true);
$('vb').onclick = () => bare(!B.bare);
$('mv').onclick = () => show(!B.moving);
$('prevm').onclick = () => swapMech(-1);
$('nextm').onclick = () => swapMech(1);
$('fit').onclick = $('tobay').onclick = openBay;
$('bback').onclick = $('bno').onclick = () => closeBay();
$('bok').onclick = () => closeBay(true);
$('bgo').onclick = () => {
  closeBay();
  game.front = 'fight';
  $('go').click();
};

export { B, bay, bayStep, buildBay, closeBay, openBay, paintInfo, pickComp, setX, view2 };
