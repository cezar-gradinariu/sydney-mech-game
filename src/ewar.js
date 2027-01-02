// Electronic warfare, yours and theirs: hiding, jamming, the scanning drone, and striking somebody who never saw you.
// The numbers are EWAR in balance.js, and the parts are in MOD.
import * as T from 'three';
import { cap as capOf } from './keys.js';
import { $, V, clamp, lerp, wrap, dice } from './core.js';
import { CREW, EWAR, MENDER, MOD, SIGHT, SMOKE } from './balance.js';
import { S, aim, foes, game, mechs, note, ours } from './state.js';
import { cam, scene } from './ink.js';
import { kit } from './kit.js';
import { mesh } from './geometry.js';
import { mats, tg } from './mechs.js';
import { terrain } from './collision.js';
import { roof } from './geography.js';
import { clearTo } from './contacts.js';
import { theirSight } from './weather.js';
import { shown } from './streets.js';
import { treesNear } from './trees.js';
import { scouting, shy } from './orders.js';
import { clearSupport, supportHud, supportRows } from './support.js';
import { canisters, clearScreens } from './screens.js';
import { clearMenders, hives, menderStep, menders, launches, letFly } from './menders.js';
import { boom, emit, fire, smoke } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { trait, traits } from './traits.js';

const skill = (m, s = 'eyes') => m.skills?.[s] ?? 0;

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
const faint = m =>
  (1 - (m.hide || 0)) * (1 - skill(m, 'hide') * CREW.skills.hide.k) * shown(m) * trait(m, 'seen');
// firing gives it away
const reveal = m => {
  if (m.K.camo) m.shown = EWAR.hide.shot * trait(m, 'reveal');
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
  const base = Math.max(
    ...['jammer', 'hush'].map(x => (kit(m, x) ? (ours(m) ? MOD[x].jam : EWAR.foe.jam) : 0)),
  );
  return base
    ? Math.min(
        EWAR.jam.most,
        (base + skill(m) * CREW.skills.eyes.also.jam + (m.knows ?? 0) * CREW.know.jam) * trait(m, 'jamming'),
      )
    : 0;
};
// the best jammer near enough to somebody, on their own side or the other. They don't add up
const noise = (m, own) =>
  mechs.reduce(
    (a, o) =>
      o.jamOn && o.alive && (ours(o) === ours(m)) === own && o.p.distanceTo(m.p) < EWAR.jam.range
        ? Math.max(a, strength(o))
        : a,
    0,
  );
// the share of somebody's aim that is lost to a jammer. One of yours, running, takes the edge off theirs
const jammed = m => {
  const k = noise(m, false);
  return k && ours(m) ? Math.max(0, k - noise(m, true)) : k;
};
// what shouts can be heard: a jammer of theirs is on your map while it runs
const loud = m => !!m.jamOn && m.p.distanceTo(game.pos) < EWAR.foe.heard;
// whether missiles `by` fires at `t` lose their way: jammed, by `lost`, or drawn off by its pilot's decoys. Whoever
// jams best there has it to their credit
const misled = (t, lost = 0, by = null) => {
  if (dice() < lost) {
    if (by && ours(t)) {
      const o = mechs
        .filter(o => o.jamOn && o.alive && ours(o) && o.p.distanceTo(by.p) < EWAR.jam.range)
        .sort((a, b) => strength(b) - strength(a))[0];
      if (o) o.astray = (o.astray || 0) + 1;
    }
    return true;
  }
  if (!(dice() < skill(t, 'dodge') * CREW.skills.dodge.also.astray + traits(t, 'astray'))) return false;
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
const body = foe => {
  const g = new T.Group();
  const [main, vane] = foe ? [mats.pink, mats.foe] : [mats.mineD, mats.mine];
  mesh(tg(1.7, 0.7, 2.4, 0.7, 0.7), main, null, 0, null, g);
  mesh(new T.SphereGeometry(0.5, 10, 8), foe ? mats.glass : mats.pane, [0, -0.5, -0.5], 0, null, g);
  const spin = [];
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      mesh(tg(0.22, 0.22, 2.3), mats.frame, [x * 1.1, 0.1, z * 1.1], 0, null, g).rotation.y = x * z * 0.785;
      spin.push(mesh(tg(2.5, 0.08, 0.28), vane, [x * 1.9, 0.4, z * 1.9], 0, null, g));
    }
  g.scale.setScalar(EWAR.drone.size);
  return { g, spin };
};
const left = m => (kit(m, 'drone') ? (m.drones ?? (ours(m) ? MOD.drone.launches : EWAR.foe.drones)) : 0);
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
    foe = !ours(m),
    b = body(foe),
    p = m.p.clone().setY(m.p.y + 12 * m.K.sc);
  scene.add(b.g);
  drones.push({
    drone: true,
    // it is one of ours, so that shots know
    ally: foe ? 0 : 9,
    by: m,
    ...b,
    p,
    hs: [{ sec: 'CT', w: p, r: foe ? EWAR.foe.r : D.r }],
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
    l: foe ? EWAR.foe.life : MOD.drone.life + skill(m) * D.skill + traits(m, 'drone'),
    // which of the enemy have a go at it
    sport: new Map(),
  });
  snd.flare(m);
  if (foe) {
    note('Their drone is up. Shoot it down');
    say('ctl', "There's a drone above ye. Shoot it doon.", 2, 'eye', 20, 8);
    return true;
  }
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
  if (S.mode !== 'play') return;
  if (ours(d)) note(shot ? 'They shot the drone down' : 'The drone is spent');
  else note(shot ? 'Their drone is down' : 'Their drone is spent');
};
const hitDrone = (d, n) => {
  if (!d.alive) return;
  d.hp.CT -= n;
  if (d.hp.CT <= 0) drop(d, true);
};
// how far a drone sees: weather and dark count, and so do leaves. `overhead`: which of ours see somebody
const reach = () => EWAR.drone.see * (theirSight() / SIGHT.range);
const overhead = m => {
  const l = drones.filter(d => d.alive && ours(d) && clearTo(d, m, reach()));
  return l.length > 0 && l;
};
// the drone somebody would rather shoot at, if any: each makes up its mind once
const sport = m => {
  if (m.boss) return null;
  // whoever mends you is worth a shot, some of them think
  if (menders.length && (m.fussy ??= dice() < (m.sporting ?? MENDER.sport))) {
    const l = menders.filter(
      h => h.alive && ours(h) !== ours(m) && !(h.wait > 0) && clearTo(m, h, MENDER.shot),
    );
    if (l.length) return l[(dice() * l.length) | 0];
  }
  return (
    drones.find(d => {
      if (!d.alive || ours(d) === ours(m)) return false;
      if (!d.sport.has(m)) d.sport.set(m, dice() < (m.sporting ?? EWAR.drone.sport));
      return d.sport.get(m) && clearTo(m, d, EWAR.drone.shot);
    }) ?? null
  );
};
// one of theirs tells all of them where you are. From above, hiding is no use
const spy = d => {
  let who = null;
  for (const m of mechs)
    if (ours(m) && m.alive && !m.ship && clearTo(d, m, reach()))
      if (!who || m.p.distanceTo(d.p) < who.p.distanceTo(d.p)) who = m;
  d.sees = who;
  if (!who) return;
  for (const { ai } of foes())
    if (ai && !ai.see && !ai.flee && !ai.prey) {
      if (!(ai.mem > 0)) ai.foe = who;
      ai.mem = Math.max(ai.mem || 0, EWAR.foe.tells);
    }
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
    if (!ours(d) && (d.spyT = (d.spyT ?? 0) - dt) <= 0) {
      d.spyT = 0.5;
      spy(d);
    }
    d.v = d.out < D.out ? D.fast : D.slow;
    d.out += d.v * dt;
    if (d.out >= D.out) d.yaw += D.turn * dt;
    d.ty = d.yaw;
    d.p.x -= Math.sin(d.yaw) * d.v * dt;
    d.p.z -= Math.cos(d.yaw) * d.v * dt;
    const to = Math.min(Math.max(0, terrain(d.p.x, d.p.z)) + D.high, roof(d.p.x, d.p.z) - 9) - d.p.y;
    d.p.y += clamp(to, -D.climb * dt, D.climb * dt);
    if (to > 5 && dice() < dt * 14) emit(smoke, d.p.x, d.p.y - 1, d.p.z, 1, -3, 0.4, 0.8, 1.2);
    d.g.position.copy(d.p);
    d.g.rotation.set(-0.12, d.yaw, d.out >= D.out ? 0.16 : 0);
    for (const s of d.spin) s.rotation.y += dt * 31;
  }
};
// what it sees, for the map: a ring as wide as its reach
const droneMap = (mc, X, Y, k) => {
  for (const d of drones) {
    if (!d.alive) continue;
    mc.strokeStyle = mc.fillStyle = ours(d) ? '#4c7657' : '#cf4d76';
    mc.lineWidth = 3;
    mc.beginPath();
    mc.arc(X(d.p.x), Y(d.p.z), reach() * k, 0, 7);
    mc.stroke();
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
    near = o => o.p.distanceTo(m.p) < EWAR.jam.range,
    // jamming helps once somebody is looking. Until then it is better hidden. A scout only does it to get away, and one
    // whose job it is jams whoever comes in reach
    need = shy(m)
      ? scouting(m)
        ? l.some(o => o.ai?.see && o.ai.foe === m && near(o))
        : l.some(o => o.track > 0 && !o.leave && near(o))
      : l.some(o => o.ai?.see && near(o));
  if (strength(m) && need !== !!m.jamOn && (!need || m.heat < E.cool)) switchJam(m, need);
  if (!left(m) || flying(m)) return;
  // half of them or more are out of sight: have a look, roughly the right way. A scout doesn't wait
  const hidden = l.filter(o => !(o.track > 0) && !o.still);
  m.lost = hidden.length && hidden.length * 2 >= l.length ? (m.lost || 0) + 0.5 : 0;
  if (m.lost < (scouting(m) ? E.eager : E.blind)) return;
  m.lost = 0;
  const o = hidden.reduce((a, q) => (q.p.distanceTo(m.p) < a.p.distanceTo(m.p) ? q : a));
  launch(m, Math.atan2(m.p.x - o.p.x, m.p.z - o.p.z) + (dice() - 0.5) * E.wild);
};
// one of theirs jams while you are near and it knows it, with a rest in between, and looks from above when nobody has
// found you
const plot = (m, dt) => {
  if ((m.ewT = (m.ewT ?? 1) - dt) > 0) return;
  m.ewT = 0.5;
  const E = EWAR.foe,
    l = foes();
  if (strength(m)) {
    m.jamT = (m.jamT ?? 0) - 0.5;
    const near =
      m.ai.mem > 0 &&
      !m.ai.flee &&
      mechs.some(o => ours(o) && o.alive && o.p.distanceTo(m.p) < EWAR.jam.range);
    if (m.jamOn ? !near || m.jamT <= 0 : near && m.jamT <= 0) {
      switchJam(m);
      m.jamT = m.jamOn ? E.last : E.rest;
    }
  } else m.jamOn = false;
  // a guard at its post doesn't give the camp away
  if (!left(m) || flying(m) || m.ai.home || m.p.distanceTo(game.pos) > E.from) return;
  m.lost = l.some(o => o.ai?.see) ? 0 : (m.lost || 0) + 0.5;
  if (m.lost < E.blind) return;
  m.lost = 0;
  launch(m, Math.atan2(m.p.x - game.pos.x, m.p.z - game.pos.z) + (dice() - 0.5) * EWAR.mate.wild);
};
const ewarStep = dt => {
  for (const m of mechs) {
    if (!m.alive || !(m.K.mine || m.K.camo)) continue;
    if (m.K.camo) hideStep(m, dt);
    if (m.ally) judge(m, dt);
    else if (m !== game.me && m.ai) plot(m, dt);
    jamStep(m, dt);
  }
  menderStep(dt);
  const { me } = game,
    was = me.lost;
  me.lost = jammed(me);
  if (me.lost && !was && !(game.time < (me.told ?? 0))) {
    me.told = game.time + 20;
    note('They are jamming you');
    say('ctl', "They're jamming us, lad. Find that Redback.", 2, 'jam', 40, 8);
  }
  droneStep(dt);
};
const clearEwar = () => {
  for (const d of drones) if (d.alive) scene.remove(d.g);
  drones.length = 0;
  clearMenders();
  clearScreens();
  clearSupport();
  Object.assign(game.me, { drones: null, jamOn: false, shown: 0, hide: 0, lost: 0, told: 0 });
  $('eye').hidden = true;
};

/* ---------- on the screen ---------- */
// a mark over a drone of theirs, which is small and high up
const at = V(0, 0, 0);
const eyeHud = () => {
  const d = drones.find(d => d.alive && !ours(d));
  if (d) at.copy(d.p).project(cam);
  const on = !!d && !(game.me.off > 0) && at.z < 1 && Math.abs(at.x) < 0.98 && Math.abs(at.y) < 0.98;
  $('eye').hidden = !on;
  if (!on) return;
  $('eye').textContent = `${d.sees ? 'It sees you' : 'Drone'}, ${Math.round(d.p.distanceTo(game.pos))} m`;
  $('eye').style.transform =
    `translate(${(at.x * 0.5 + 0.5) * innerWidth}px,${(0.5 - at.y * 0.5) * innerHeight}px) translate(-50%,14px)`;
};
// rows beside the weapons: an id, a name, the key, and whether this mech has it
const rows = m =>
  [
    m.K.camo && ['hide', 'Camouflage', ''],
    strength(m) && ['jam', 'Jammer', '[KeyJ]'],
    kit(m, 'drone') && ['drone', 'Drone', '[KeyB]'],
    kit(m, 'smoke') && ['smoke', 'Smoke', '[KeyG]'],
    ...supportRows(),
  ].filter(Boolean);
const ewarRows = () => {
  const l = rows(game.me);
  $('bE').hidden = !l.some(q => q[0] === 'jam');
  $('bG').hidden = !l.some(q => q[0] === 'smoke');
  $('bD').hidden = !l.some(q => q[0] === 'drone') && !hives(game.me).length;
  $('bD').textContent = hives(game.me).length ? 'Repair' : 'Drone';
  return l
    .map(
      ([i, n, key]) =>
        `<div class="w ew" id="w-${i}"><span>${n}</span>${capOf(key)}<div class="bar"><i></i></div></div>`,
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
    d
      ? d.l / (MOD.drone.life + skill(m) * EWAR.drone.skill + traits(m, 'drone'))
      : left(m) / MOD.drone.launches,
  );
  supportHud(put);
  const n = canisters(m),
    wait = clamp(m.cd.sm / SMOKE.screen.cd || 0, 0, 1);
  put('smoke', `Smoke: ${n}`, n ? 1 - wait : 0);
  $('w-smoke')?.classList.toggle('off', !n);
  $('bG').style.opacity = n && !wait ? 1 : 0.45;
  $('w-drone')?.classList.toggle('off', !kit(m, 'drone'));
  $('bE').classList.toggle('on', !!m.jamOn);
  $('bD').style.opacity =
    (left(m) && !d) || hives(m).some(s => launches(m, s) > 0 && !(m.cd[s] > 0)) ? 1 : 0.45;
};
const sendDrone = () => (hives(game.me).length ? letFly() : launch(game.me, aim.y));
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
  eyeHud,
  faint,
  hitDrone,
  jammed,
  launch,
  loud,
  misled,
  overhead,
  reveal,
  sport,
  strength as jamming,
  switchJam,
};
