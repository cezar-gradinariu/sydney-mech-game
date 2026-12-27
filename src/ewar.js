// Electronic warfare: hiding, jamming the enemy's aim, the scanning drone, and striking somebody who never saw you.
// The numbers are EWAR in balance.js, and the parts are in MOD.
import * as T from 'three';
import { $, V, clamp, lerp, wrap } from './core.js';
import { CREW, EWAR, MOD, SIGHT } from './balance.js';
import { S, aim, foes, game, mechs, note, ours } from './state.js';
import { scene } from './ink.js';
import { kit } from './kit.js';
import { mesh } from './geometry.js';
import { mats, tg } from './mechs.js';
import { terrain } from './collision.js';
import { clearTo } from './contacts.js';
import { theirSight } from './weather.js';
import { treesNear } from './trees.js';
import { scouting } from './orders.js';
import { boom, emit, fire, smoke } from './effects.js';
import { snd } from './sound.js';

const skill = (m, s = 'ew') => m.skills?.[s] ?? 0;

/* ---------- hiding ---------- */
// how well it could hide just now, from 0 to 1: best standing still, better among trees, and not at all while it
// jams, jumps, runs hot or has just fired
const cover = m => {
  const C = EWAR.hide;
  if (m.shown > 0 || m.jamOn || m.air || m.off > 0 || m.heat > C.hot) return 0;
  const run = clamp(Math.abs(m.v) / m.K.spd, 0, 1);
  let k = run < 0.06 ? C.still : lerp(C.walk, C.run, clamp(run / C.fast, 0, 1));
  for (const q of treesNear(m.p.x, m.p.z))
    if (!q.down && !q.bare && Math.hypot(q.x - m.p.x, q.z - m.p.z) < C.near) {
      k += C.trees;
      break;
    }
  return Math.min(k, C.most) * m.K.camo;
};
const hideStep = (m, dt) => {
  m.shown = Math.max(0, (m.shown || 0) - dt);
  const to = cover(m),
    was = m.hide || 0;
  // it fades slowly and shows at once
  m.hide = to > was ? Math.min(to, was + dt * EWAR.hide.fade) : Math.max(to, was - dt * EWAR.hide.show);
  if (m.uHide) m.uHide.value = m.hide;
};
// share of the usual distance at which somebody can be made out: how well it hides, and what its pilot knows about it
const faint = m => (1 - (m.hide || 0)) * (1 - skill(m, 'hide') * CREW.skills.hide.k);
// firing gives it away
const reveal = m => {
  if (m.K.camo) m.shown = EWAR.hide.shot;
};
// what a shot is worth from close by, when it comes from behind or from somebody they never saw
const ambush = (m, by) => {
  const A = EWAR.ambush;
  if (!by?.K?.camo || m.K.fixed || ours(m) || m.p.distanceTo(by.p) > A.near) return 1;
  const unseen = !(m.ai?.mem > 0 && m.ai.foe === by),
    // where it looks, and where the shot came from
    off = Math.abs(wrap(Math.atan2(m.p.x - by.p.x, m.p.z - by.p.z) - m.ty));
  if (!unseen && off < A.behind) return 1;
  if (by === game.me && game.time > (m.stalked || 0)) {
    m.stalked = game.time + A.gap;
    note(unseen ? 'Ambush' : 'From behind');
  }
  return A.dmg;
};

/* ---------- jamming ---------- */
// share of the enemy's aim it takes away: the part, the pilot, and how well they know the mech. Nothing without one
const strength = m => {
  const base = Math.max(...['jammer', 'hush'].map(x => (kit(m, x) ? MOD[x].jam : 0)));
  return base
    ? Math.min(EWAR.jam.most, base + skill(m) * CREW.skills.ew.k + (m.knows ?? 0) * CREW.know.jam)
    : 0;
};
// what is left of an enemy's aim to jam: the best jammer near enough. They don't add up
const jammed = m =>
  mechs.reduce(
    (a, o) =>
      o.jamOn && o.alive && ours(o) !== ours(m) && o.p.distanceTo(m.p) < EWAR.jam.range
        ? Math.max(a, strength(o))
        : a,
    0,
  );
// whether missiles fired at `t` lose their way: jammed, by `lost`, or drawn off by its pilot's decoys
const misled = (t, lost = 0) => {
  if (Math.random() < lost) return true;
  if (!(Math.random() < skill(t, 'decoy') * CREW.skills.decoy.k)) return false;
  // a handful of flares goes up
  const { x, y, z } = t.hs[0].w;
  for (let i = 0; i < 8; i++) emit(fire, x, y + 1, z, 16, 9, 0.6, 1.1, 0.4, 9);
  return true;
};
const switchJam = (m, on = !m.jamOn) => {
  const mine = m === game.me;
  if (on && !strength(m)) {
    if (mine) note('No jammer fitted');
    return false;
  }
  if (on && (m.off > 0 || m.heat > EWAR.jam.hot)) {
    if (mine) note('Too hot to jam');
    return false;
  }
  m.jamOn = on;
  if (mine) {
    note(on ? 'Jamming. They can see you' : 'Jammer off');
    snd.order();
  }
  return true;
};
const jamStep = (m, dt) => {
  if (!m.jamOn) return;
  m.heat += EWAR.jam.heat * dt;
  if (strength(m) && !(m.off > 0) && m.heat < EWAR.jam.hot) return;
  m.jamOn = false;
  if (m === game.me) note('Jammer off');
};

/* ---------- the drone ---------- */
const drones = [];
const body = () => {
  const g = new T.Group();
  mesh(tg(1.7, 0.7, 2.4, 0.7, 0.7), mats.mineD, null, 0, null, g);
  mesh(new T.SphereGeometry(0.5, 10, 8), mats.glass, [0, -0.5, -0.5], 0, null, g);
  const spin = [];
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      mesh(tg(0.22, 0.22, 2.3), mats.frame, [x * 1.1, 0.1, z * 1.1], 0, null, g).rotation.y = x * z * 0.785;
      spin.push(mesh(tg(2.5, 0.08, 0.28), mats.mine, [x * 1.9, 0.4, z * 1.9], 0, null, g));
    }
  g.scale.setScalar(EWAR.drone.size);
  return { g, spin };
};
const left = m => (kit(m, 'drone') ? (m.drones ?? MOD.drone.launches) : 0);
const flying = m => drones.find(d => d.by === m && d.alive);
// sends one off in a direction. It climbs, and then circles there
const launch = (m, way = m.ty) => {
  const mine = m === game.me,
    no = !kit(m, 'drone')
      ? 'No drone fitted'
      : m.off > 0
        ? 'Shut down'
        : flying(m)
          ? 'The drone is still up'
          : !left(m)
            ? 'No drones left'
            : '';
  if (no) {
    if (mine) note(no);
    return false;
  }
  m.drones = left(m) - 1;
  const D = EWAR.drone,
    b = body(),
    p = m.p.clone().setY(m.p.y + 12 * m.K.sc);
  scene.add(b.g);
  drones.push({
    drone: true,
    // it is one of ours, so that shots know
    ally: 9,
    by: m,
    ...b,
    p,
    hs: [{ sec: 'CT', w: p, r: D.r }],
    K: { name: 'Drone', sc: 0.6, t: 1 },
    hp: { CT: D.hp },
    max: { CT: D.hp },
    mod: {},
    sl: {},
    arms: {},
    alive: true,
    air: false,
    v: 0,
    out: 0,
    yaw: way,
    ty: way,
    l: MOD.drone.life + skill(m) * D.skill,
    // which of the enemy have a go at it
    sport: new Map(),
  });
  snd.flare(m);
  note(
    mine ? `Drone away. ${m.drones ? `${m.drones} left` : 'That was the last'}` : `${m.pilot}: drone away`,
  );
  return true;
};
const drop = (d, shot) => {
  d.alive = false;
  scene.remove(d.g);
  d.g.traverse(o => o.geometry?.dispose());
  boom(d.p, shot ? 1.1 : 0.4);
  if (S.mode === 'play') note(shot ? 'They shot the drone down' : 'The drone is spent');
};
const hitDrone = (d, n) => {
  if (!d.alive) return;
  d.hp.CT -= n;
  if (d.hp.CT <= 0) drop(d, true);
};
// how far a drone sees: weather and dark count, and so do leaves
const reach = () => EWAR.drone.see * (theirSight() / SIGHT.range);
const overhead = m => drones.some(d => d.alive && clearTo(d, m, reach()));
// the drone an enemy would rather shoot at, if any: each makes up its mind once
const sport = m => {
  if (ours(m) || m.boss) return null;
  return (
    drones.find(d => {
      if (!d.alive) return false;
      if (!d.sport.has(m)) d.sport.set(m, Math.random() < EWAR.drone.sport);
      return d.sport.get(m) && clearTo(m, d, EWAR.drone.shot);
    }) ?? null
  );
};
const droneStep = dt => {
  const D = EWAR.drone;
  for (let i = drones.length - 1; i >= 0; i--) {
    const d = drones[i];
    if (d.alive && (d.l -= dt) <= 0) drop(d);
    if (!d.alive) {
      drones.splice(i, 1);
      continue;
    }
    d.v = d.out < D.out ? D.fast : D.slow;
    d.out += d.v * dt;
    if (d.out >= D.out) d.yaw += D.turn * dt;
    d.ty = d.yaw;
    d.p.x -= Math.sin(d.yaw) * d.v * dt;
    d.p.z -= Math.cos(d.yaw) * d.v * dt;
    const to = Math.max(0, terrain(d.p.x, d.p.z)) + D.high - d.p.y;
    d.p.y += clamp(to, -D.climb * dt, D.climb * dt);
    if (to > 5 && Math.random() < dt * 14) emit(smoke, d.p.x, d.p.y - 1, d.p.z, 1, -3, 0.4, 0.8, 1.2);
    d.g.position.copy(d.p);
    d.g.rotation.set(-0.12, d.yaw, d.out >= D.out ? 0.16 : 0);
    for (const s of d.spin) s.rotation.y += dt * 31;
  }
};
// what it sees, for the map: a ring as wide as its reach
const droneMap = (mc, X, Y, k) => {
  for (const d of drones) {
    if (!d.alive) continue;
    mc.strokeStyle = '#4c7657';
    mc.lineWidth = 3;
    mc.beginPath();
    mc.arc(X(d.p.x), Y(d.p.z), reach() * k, 0, 7);
    mc.stroke();
    mc.fillStyle = '#4c7657';
    mc.beginPath();
    mc.arc(X(d.p.x), Y(d.p.z), 8, 0, 7);
    mc.fill();
  }
};

/* ---------- a squadmate's own judgement ---------- */
const judge = (m, dt) => {
  if ((m.ewT = (m.ewT ?? 1) - dt) > 0) return;
  m.ewT = 0.5;
  const E = EWAR.mate,
    l = foes(),
    // jamming helps once somebody is looking. Until then it is better hidden
    need = l.some(o => o.ai?.see && o.p.distanceTo(m.p) < EWAR.jam.range);
  if (strength(m) && need !== !!m.jamOn && (!need || m.heat < E.cool)) switchJam(m, need);
  if (!left(m) || flying(m)) return;
  // half of them or more are out of sight: have a look, roughly the right way. A scout doesn't wait
  const hidden = l.filter(o => !(o.track > 0) && !o.still);
  m.lost = hidden.length && hidden.length * 2 >= l.length ? (m.lost || 0) + 0.5 : 0;
  if (m.lost < (scouting(m) ? E.eager : E.blind)) return;
  m.lost = 0;
  const o = hidden.reduce((a, q) => (q.p.distanceTo(m.p) < a.p.distanceTo(m.p) ? q : a));
  launch(m, Math.atan2(m.p.x - o.p.x, m.p.z - o.p.z) + (Math.random() - 0.5) * E.wild);
};
const ewarStep = dt => {
  for (const m of mechs) {
    if (!m.alive || !m.K.mine) continue;
    if (m.K.camo) hideStep(m, dt);
    if (m.ally) judge(m, dt);
    jamStep(m, dt);
  }
  droneStep(dt);
};
const clearEwar = () => {
  for (const d of drones) if (d.alive) scene.remove(d.g);
  drones.length = 0;
  Object.assign(game.me, { drones: null, jamOn: false, shown: 0, hide: 0 });
};

/* ---------- on the screen ---------- */
// rows beside the weapons: an id, a name, the key, and whether this mech has it
const rows = m =>
  [
    m.K.camo && ['hide', 'Camouflage', ''],
    strength(m) && ['jam', 'Jammer', 'J'],
    kit(m, 'drone') && ['drone', 'Drone', 'B'],
  ].filter(Boolean);
const ewarRows = () => {
  const l = rows(game.me);
  $('bE').hidden = !l.some(q => q[0] === 'jam');
  $('bD').hidden = !l.some(q => q[0] === 'drone');
  return l
    .map(
      ([i, n, key]) =>
        `<div class="w ew" id="w-${i}"><span>${n}</span><b>${key}</b><div class="bar"><i></i></div></div>`,
    )
    .join('');
};
const ewarHud = () => {
  const m = game.me,
    put = (i, words, k, side) => {
      const e = $('w-' + i);
      if (!e) return;
      e.firstChild.textContent = words;
      if (side != null) e.children[1].textContent = side;
      e.lastChild.firstChild.style.transform = `scaleX(${clamp(k, 0, 1)})`;
    };
  if (m.K.camo) {
    const by = foes().filter(o => o.ai?.see && o.ai.foe === m).length;
    put('hide', by ? `Seen by ${by}` : 'Not seen', m.hide || 0, `${Math.round((m.hide || 0) * 100)}% hidden`);
    $('w-hide')?.classList.toggle('stuck', by > 0);
  }
  const s = strength(m);
  put(
    'jam',
    m.jamOn ? `Jamming, ${Math.round(s * 100)}%` : `Jammer, ${Math.round(s * 100)}%`,
    m.jamOn ? 1 : 0,
  );
  $('w-jam')?.classList.toggle('off', !s);
  const d = flying(m);
  put(
    'drone',
    d ? `Drone, ${Math.ceil(d.l)} s` : `Drones: ${left(m)}`,
    d ? d.l / (MOD.drone.life + skill(m) * EWAR.drone.skill) : left(m) / MOD.drone.launches,
  );
  $('w-drone')?.classList.toggle('off', !kit(m, 'drone'));
  $('bE').classList.toggle('on', !!m.jamOn);
  $('bD').style.opacity = left(m) && !d ? 1 : 0.45;
};
const sendDrone = () => launch(game.me, aim.y);
addEventListener('keydown', e => {
  if (S.mode !== 'play' || S.dead || game.paused || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'KeyJ') switchJam(game.me);
  if (e.code === 'KeyB') sendDrone();
});
for (const [b, act] of [
  ['bE', () => switchJam(game.me)],
  ['bD', sendDrone],
])
  $(b).addEventListener('pointerdown', e => {
    e.preventDefault();
    act();
  });

export {
  ambush,
  clearEwar,
  droneMap,
  drones,
  ewarHud,
  ewarRows,
  ewarStep,
  faint,
  hitDrone,
  jammed,
  launch,
  misled,
  overhead,
  reveal,
  sport,
  strength as jamming,
  switchJam,
};
