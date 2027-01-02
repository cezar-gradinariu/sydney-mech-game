// Spawning waves, repairs and starting over.
import { dice } from './core.js';
import { clearEwar } from './ewar.js';
import { G1, S, aim, foes, game, mechs, note, ours, title } from './state.js';
import { ATTACK, CROWD, ENDLESS, GAP, HABIT, KIND, PILOT, REPAIR, ROAD, SEC, WAVES } from './balance.js';
import { clearEvac } from './evac.js';
import { setTide } from './tide.js';
import { clearMercy } from './mercy.js';
import { clearClub } from './club.js';
import { clearAirship } from './airship.js';
import { clearAssists } from './assists.js';
import { putAway } from './report.js';
import { clearSilt } from './silt.js';
import { begin, clearTactics, hintAt, plan as planFor } from './tactics.js';
import { MAP } from './maps.js';
import { ground, near, terrain } from './collision.js';
import { sd, walled } from './geography.js';
import { waysIn } from './roads.js';
import { snd } from './sound.js';
import { free, mk, pose } from './mechs.js';
import { say } from './radio.js';
import { flares } from './counter.js';
import { guess } from './contacts.js';
import { setSight, settle, turn } from './weather.js';
import { stains } from './wear.js';
import { fillIn } from './craters.js';
import { hulk, sweep } from './litter.js';
import { scene } from './ink.js';
import { clods, wood } from './effects.js';
import { clearShow } from './fireworks.js';
import { bits, skulls } from './damage.js';
import { muster } from './squad.js';
import { clearMissions, lines, mission } from './missions.js';
import { rebuild } from './hazards.js';
import { bring, clearRivals, coming, instead, moment } from './rivals.js';
import { buildGate, clearProps, startBoats, startTank, tankAims } from './props.js';
import { mendHouses } from './demolition.js';
import { calm } from './life.js';
import { mendStreets } from './streets.js';
import { beamsL, msl, shots } from './weapons.js';

// nobody starts out in the sea under a cliff, or inside a wall
const dryLand = (x, z) => !walled(x, z) && (!MAP.sheer || sd(x, z) > 60);
const place = (m, x, z, far = 120) => {
  for (let i = 0; i < 60; i++) {
    const a = i * 2.4,
      r = i * 6,
      X = x + Math.cos(a) * r,
      Z = z + Math.sin(a) * r;
    if (
      !near(X, Z).some(s => !s.dead && !s.deck && Math.hypot(s.x - X, s.z - Z) < Math.hypot(s.w, s.d) + 6) &&
      Math.hypot(X - game.pos.x, Z - game.pos.z) > far &&
      dryLand(X, Z) &&
      Math.abs(terrain(X + 9, Z) - terrain(X - 9, Z)) + Math.abs(terrain(X, Z + 9) - terrain(X, Z - 9)) <
        12 &&
      !mechs.some(o => o !== m && Math.hypot(o.p.x - X, o.p.z - Z) < 16)
    ) {
      x = X;
      z = Z;
      break;
    }
  }
  m.p.set(x, ground(x, z, 60), z);
};
// compass points clockwise from north, which is up on the map
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const spot = (dir, dist) => [game.pos.x + Math.sin(dir) * dist, game.pos.z - Math.cos(dir) * dist];
const inside = ([x, z]) => Math.hypot(x + 50, z - 100) < MAP.edge - ATTACK.margin && dryLand(x, z);
let came = -1;
// one side, or two that are well apart. Never the same main side twice running, and never off the map
const sides = split => {
  const ok = COMPASS.map((_, i) => i).filter(i => inside(spot((i * Math.PI) / 4, ATTACK.far))),
    pick = l => l[(dice() * l.length) | 0];
  const a = pick(ok.filter(i => i !== came)) ?? pick(ok) ?? 0,
    b = split ? pick(ok.filter(i => Math.abs(((i - a + 12) % 8) - 4) >= 2)) : null;
  came = a;
  return b == null ? [a] : [a, b];
};
// a road that comes from another side than the last lot did, and which side that is
const byRoad = () => {
  const { x, z } = game.pos,
    side = ([a, b]) => (Math.round(Math.atan2(a - x, z - b) / 0.7854) + 8) % 8,
    l = waysIn(x, z, ATTACK.near, ATTACK.far).filter(p => side(p[0]) !== came),
    way = l[(dice() * l.length) | 0];
  if (way) came = side(way[0]);
  return way;
};
// first thoughts, and seconds before each weapon can fire
const wakeUp = m => {
  m.ai = {
    t: 1 + dice(),
    gx: game.pos.x,
    gz: game.pos.z,
    see: false,
    kx: game.pos.x,
    kz: game.pos.z,
    st: 0,
    dodge: 0,
    lx: 0,
    lz: 0,
    side: dice() < 0.5 ? -1 : 1,
  };
  for (const s in m.sl) if (PILOT.first[m.sl[s]]) m.cd[s] = PILOT.first[m.sl[s]] + dice() * PILOT.first.more;
};
// what somebody would rather bring who knows how you fight, if their mech has it
const suited = fits => {
  const H = HABIT[game.plan?.counter],
    l = H
      ? fits.filter(
          f =>
            H.roles?.includes(f.role) || H.guns?.some(w => ['RA', 'LA', 'LT'].some(s => f[s]?.startsWith(w))),
        )
      : [];
  return (l.length ? l : fits)[(dice() * (l.length || fits.length)) | 0];
};
// and what they do about it. Nobody with a name, or a home to guard
const wise = m => {
  const H = HABIT[game.plan?.counter];
  if (!H) return;
  if (H.run) m.bonus = (m.bonus || 1) * H.run;
  if (H.smoke && dice() < H.smoke) m.mod = { ...m.mod, RT: { ...m.mod?.RT, smoke: 1 } };
};
// an enemy with one of its load-outs
const send = (kind, x, z, armour = 1, fit) => {
  const { fits } = KIND[kind],
    m = mk(kind, fit ?? suited(fits));
  // a pilot with a name may drive anything
  if (fit) Object.assign(m, { fit, act: PILOT.nimble });
  else wise(m);
  mechs.push(m);
  place(m, x, z);
  // a campaign can make them tougher
  const k = armour * PILOT.armour * (game.plan?.armour ?? 1);
  for (const s of SEC) m.hp[s] = m.max[s] *= k;
  m.yaw = m.ty = Math.atan2(-(game.pos.x - m.p.x), -(game.pos.z - m.p.z));
  wakeUp(m);
  pose(m, 0);
  return m;
};
const wreck = m => {
  if (m.gone) return;
  const lims = game.physics?.lims ?? [],
    // its arms, if they have come to rest. One still in the air stays as it is
    loose = [...Object.values(m.arms), ...(m.spine ? [m.pods.LT] : [])]
      .filter(a => a.off && a.g.parent === scene && !lims.some(l => l.g === a.g && l.b))
      .map(a => a.g);
  hulk(m, ...loose);
  free(m);
  for (const g of loose) {
    scene.remove(g);
    for (const l of [lims, bits]) {
      const i = l.findIndex(q => q.g === g);
      if (i >= 0) l.splice(i, 1);
    }
  }
};
let gate = null;
// `only`: the plans they may have, if not any
const startWave = only => {
  S.wave++;
  const plan = lines(),
    alt = plan[(S.wave - 1) % plan.length],
    w = alt[(dice() * alt.length) | 0],
    extra = Math.max(0, S.wave - plan.length);
  for (let i = mechs.length - 1; i > 0; i--)
    if (!mechs[i].alive) {
      // wrecks stay where they fell, joined into a few meshes, and only leave the list
      wreck(mechs[i]);
      mechs.splice(i, 1);
    }
  const line = [...w.f];
  for (let i = 0; i < Math.min(ENDLESS.maxExtra, Math.ceil(extra / ENDLESS.wavesPerMech)); i++)
    line.push(ENDLESS.extra[i % ENDLESS.extra.length]);
  const named = coming(S.wave),
    // nobody brings friends to a fight for two
    { f, armour } = mission().isle ? { f: line, armour: 1 } : muster(line),
    more = f.join() !== line.join();
  const way = dice() < ROAD.march && byRoad(),
    from = way ? [came] : sides(f.length > 1),
    l = instead(f, named),
    P =
      way || !l.length
        ? null
        : planFor(
            l,
            from.map(i => (i * Math.PI) / 4),
            inside,
            only,
          );
  // only one of the plans comes from two sides
  if (P?.what !== 'pincer') from.length = 1;
  S.from = from.map(i => COMPASS[i]);
  const whence = i =>
    spot(
      (from[i % from.length] * Math.PI) / 4 + (dice() * 2 - 1) * ATTACK.spread,
      ATTACK.near + dice() * (ATTACK.far - ATTACK.near),
    );
  const tough = (1 + extra * ENDLESS.armour) * armour,
    came2 = l.map((k, i) => {
      const q = P?.who[i];
      if (q) return [send(k, ...q.start, tough, q.fit || undefined), q];
      // one behind the other, down the road
      const path = way.slice(Math.min(way.length - 1, Math.round((i * ROAD.apart) / ROAD.step))),
        m = send(k, ...path[0], tough);
      m.ai.path = path;
      return [m];
    });
  if (P) begin(P.what, came2);
  if (way) {
    note('They are coming down the road');
    say('ctl', 'They are coming down the road, lad. Ye can be waiting for them.', 1, 'road', 60, 10);
  }
  named.forEach((r, i) => bring(r, ...whence(i)));
  moment(`wave:${S.wave}`);
  if (mission().tank === S.wave) startTank();
  if (mission().boats === S.wave) startBoats();
  if (mission().isle && S.wave === 1) {
    // she is there already, and has no intention of coming to you
    const [x, z, a] = gate,
      r = named[0]?.m ?? foes()[0];
    r.p.set(x, ground(x, z, 60), z);
    r.yaw = r.ty = a;
    [r.ai.kx, r.ai.kz] = [x, z];
  }
  guess(foes()[0]);
  if (S.wave > 1) turn();
  const hidden = P?.what === 'ambush';
  title(
    `Wave ${S.wave}`,
    hidden
      ? 'Nobody in sight'
      : ['line', 'dig'].includes(P?.what)
        ? `Waiting for you to the ${S.from[0]}`
        : `From the ${S.from.join(' and the ')}`,
  );
  if (hidden) hintAt(came2.map(q => q[0]));
  snd.horn();
  say(
    'ctl',
    S.wave > plan.length
      ? 'More of them. Here we go again.'
      : more && plan === WAVES
        ? CROWD[S.wave - 1]
        : w.call || (S.wave === 1 ? 'Here they come. Weapons free, lad.' : 'More of them. Here we go again.'),
    2,
    'wave',
    1,
    12,
  );
  if (!hidden)
    say(
      'ctl',
      from.length > 1 ? "They've split up. Watch yer back, lad." : `They're coming from the ${S.from[0]}.`,
      2,
      'from',
      1,
      16,
    );
};
// everybody on your side who is still standing
const repair = k =>
  mechs.forEach(m => {
    if (!ours(m) || m.ship || !m.alive) return;
    tape(m);
    // nothing sticks to some of Priya's work
    if (!m.proto?.bare) patch(m, k);
  });
// repairs in the field are only tape: in a campaign the worst each section has been is what has to be paid for
const tape = m => {
  if (!game.plan) return;
  m.worst ??= {};
  for (const s of SEC) m.worst[s] = Math.min(m.worst[s] ?? 1, m.hp[s] / m.max[s]);
};
const patch = (me, k) => {
  for (const s of SEC)
    // what was broken before the drop stays broken
    if (!me.out?.has(s))
      me.hp[s] = Math.min(me.max[s], Math.max(me.hp[s] + me.max[s] * k, me.max[s] * REPAIR.least));
  for (const q of ['LA', 'RA', 'LT']) {
    const tail = q === 'LT' && me.spine,
      a = tail ? me.pods.LT : me.arms[q];
    if (a?.off && !me.out?.has(q)) {
      a.off = false;
      const i = bits.findIndex(b => b.g === a.g);
      if (i >= 0) bits.splice(i, 1);
      const li = game.physics ? game.physics.lims.findIndex(l => l.g === a.g) : -1;
      if (li >= 0) {
        const { b } = game.physics.lims[li];
        if (b) game.physics.world.removeRigidBody(b);
        game.physics.lims.splice(li, 1);
      }
      (tail ? me.bones.abdomen.n : me.torso).add(a.g);
      if (!tail) a.g.position.copy(a.home);
      a.g.rotation.set(0, 0, 0);
      a.g.scale.setScalar(1);
    }
  }
  for (const p in me.pods) if (!me.out?.has(p)) me.pods[p].g.visible = true;
};
const reset = () => {
  for (let i = mechs.length - 1; i > 0; i--) free(mechs[i]);
  mechs.length = 1;
  shots.length = msl.length = beamsL.length = flares.length = stains.length = 0;
  fillIn();
  sweep();
  for (const I of [clods, wood]) for (const q of I.p) q.l = 0;
  for (const b of bits) scene.remove(b.g);
  bits.length = 0;
  game.physics?.clear();
  Object.assign(S, {
    wave: 0,
    next: GAP.first,
    time: 0,
    hurt: 0,
    dead: 0,
    lock: 0,
    tgt: null,
    won: false,
    failed: false,
    quit: false,
    fin: 0,
    wrecks: [],
    reach: [0, 0],
    aloft: 0,
    // a way of winning the mission has of its own, and what the campaign should remember of it
    how: null,
    tally: null,
    spied: false,
    // what has been done to the hut that steers the trucks in the Pilbara
    hut: 0,
    // bats all over the map, up north
    bats: false,
    // underground: which tales you have been told, and whether you have met an echo
    tales: [],
    echoed: false,
  });
  turn(true);
  settle();
  setSight('plain');
  Object.assign(G1, { kills: 0, squad: 0, felled: 0, crushed: 0, heads: 0 });
  skulls();
  clearMissions();
  clearProps();
  clearEvac();
  setTide();
  clearMercy();
  clearClub();
  clearAirship();
  clearSilt();
  clearEwar();
  clearShow();
  clearRivals();
  clearAssists();
  clearTactics();
  putAway();
  rebuild();
  mendHouses();
  mendStreets();
  calm();
  game.me.alive = true;
  game.me.die = null;
  game.me.felled = false;
  game.me.root.rotation.set(0, 0, 0);
  repair(1);
  for (const s of SEC) game.me.hp[s] = game.me.max[s];
  const [x, z, yaw] = mission().start ?? MAP.start;
  game.pos.set(x, terrain(x, z), z);
  game.me.yaw = game.me.ty = aim.y = yaw ?? Math.atan2(x - MAP.fort[0], z - MAP.fort[1]);
  aim.p = 0.04;
  Object.assign(game.me, {
    jam: {},
    wind: {},
    works: {},
    pulses: [],
    v: 0,
    vy: 0,
    air: false,
    heat: 0,
    off: 0,
    fuel: 1,
  });
  for (const k in game.me.cd) game.me.cd[k] = 0;
  gate = mission().isle ? buildGate() : null;
};

// a place to come from, `k` times as far as a wave's furthest, and what that direction is called
const approach = k => {
  const [i] = sides(false),
    [x, z] = spot((i * Math.PI) / 4, ATTACK.far * k);
  return { x, z, from: COMPASS[i] };
};

// one wave after another, with a breather and repairs between them. After the last you have won
const waveStep = (dt, only) => {
  if (foes().length || S.fin) return;
  if (S.next > 0) {
    if ((S.next -= dt) <= 0) {
      S.next = 0;
      startWave(only);
    }
  } else if (S.wave === lines().length && !S.won) {
    S.won = true;
    S.fin = 2.6;
  } else if (S.wave) {
    S.next = GAP.next;
    // some fights leave no time for it
    if (game.plan?.bare) return;
    repair(REPAIR.wave);
    setTimeout(() => S.mode === 'play' && note('Field repairs done'), 1500);
  }
};

const waveAims = () => {
  const n = lines().length,
    beaten = S.wave - (S.wave && foes().length ? 1 : 0);
  if (gate) return [['Move whoever stands in the gate', beaten >= n ? 'done' : 'now']];
  return [[`Beat ${n} waves: ${Math.min(n, beaten)} of ${n}`, beaten >= n ? 'done' : 'now'], ...tankAims()];
};

export { waveAims, tape, approach, place, repair, reset, send, startWave, wakeUp, waveStep };
