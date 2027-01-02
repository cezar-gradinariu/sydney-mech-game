// How the other pilots think: the enemy's, and your squad's.
import { byDoor } from './gondwana.js';
import { R1, clamp, wrap, dice, ri } from './core.js';
import { S, aim, foes, game, mechs, note, ours } from './state.js';
import {
  CREW,
  EWAR,
  FORT,
  GUARD,
  MENDER,
  MELEE,
  MOD,
  PACK,
  PILOT,
  SCOUT,
  SQUAD,
  USUAL,
  WP,
} from './balance.js';
import { canJump, kit } from './kit.js';
import { clearTo } from './contacts.js';
import { open } from './collision.js';
import { jetted, sightWith, theirSight, weather } from './weather.js';
import { say } from './radio.js';
import { bare, thinkGiant } from './bosses.js';
import { ahead, berth, hushed, order, scouting, shy, station } from './orders.js';
import { spin, spun } from './heavies.js';
import { wind, wound } from './litho.js';
import { lined, plant } from './spine.js';
import { can, fireW } from './weapons.js';
import { move } from './movement.js';
import { level } from './level.js';
import { longest } from './grapple.js';
import { packClear, packGoal, packPart, packing } from './pack.js';
import { lurking, tacticGoal } from './tactics.js';
import { room, teamAim, teamGoal } from './teamwork.js';
import { faint, jammed, misled, sport } from './ewar.js';
import { trait, traits } from './traits.js';
import { lunge } from './strike.js';

/* ---------- enemy pilots ---------- */
// under your sights or under fire, they reverse, swerve or leap to spoil your aim
const dodge = (m, dt) => {
  const A = m.ai,
    E = PILOT.evade,
    hp = Object.values(m.hp).reduce((a, b) => a + b, 0),
    hurt = hp < (A.hp ?? hp);
  A.hp = hp;
  A.sore = hurt ? SCOUT.sore : (A.sore || 0) - dt;
  A.mad = hurt && m.ai.prey ? PILOT.prey.mad : (A.mad || 0) - dt;
  A.back = (A.back || 0) - dt;
  A.ev = (A.ev || 0) - dt;
  const dx = m.p.x - game.pos.x,
    dz = m.p.z - game.pos.z,
    on = !m.ally && A.see && Math.abs(wrap(Math.atan2(-dx, -dz) - aim.y)) * Math.hypot(dx, dz) < E.aim;
  A.on = on ? (A.on || 0) + dt : 0;
  if (A.ev > 0 || !(hurt || A.on > E.notice)) return;
  // a good dodger is ready for the next one sooner
  A.ev = E.every * (0.6 + dice() * 0.8) * (1 - (m.skills?.dodge ?? 0) * 0.2);
  if (dice() < (m.K.leap ?? E.jump) && canJump(m, 0.5)) A.jump = 0.6;
  else if (dice() < 0.5) A.back = E.time;
  else {
    A.dodge = E.time;
    A.dy = m.yaw + (dice() < 0.5 ? 1 : -1);
  }
};
// no weapon is any use further than they can see
const reach = m => Math.min(m.fit.range, (m.ally ? sightWith(m) : theirSight()) * 0.85);
// a long-range enemy gives ground when you come near, but never turns its back, and soon stands and fights: running
// after somebody you can't catch is no fun. Your squad's keep away as before
const yielding = (m, d, dt) => {
  const A = m.ai,
    Y = PILOT.yield;
  if (m.ally || m.fit.role !== 'standoff' || A.flee) return false;
  const near = A.see && d < reach(m) * PILOT.keep[0] && d > reach(m) * Y.stand;
  if (A.give > 0) {
    A.give = near ? A.give - dt : 0;
    if (A.give <= 0) A.rest = Y.rest;
  } else if ((A.rest = (A.rest || 0) - dt) <= 0 && near) A.give = Y.time;
  return A.give > 0;
};
// whoever is nearest and in sight, with some loyalty to the one they are fighting. The squad helps with your target
// metres at which a pilot can make somebody out
const sightOf = m => sightWith(m) * (1 + (m.skills?.eyes ?? 0) * CREW.skills.eyes.k) * trait(m, 'sees');
const choose = (m, range) => {
  // the enemy spreads its fire: every other one already on somebody makes them look further away. So does a squad that
  // was told to spread out
  const side = !!m.ally,
    wide = side && order(m).wide > 1,
    taken = o =>
      side && !wide
        ? 0
        : mechs.filter(
            q => q !== m && q.alive && !!q.ally === side && q !== game.me && q.ai?.foe === o && q.ai.see,
          ).length * (wide ? 4 : 1),
    near = o =>
      m.p.distanceTo(o.p) *
      (1 + SQUAD.crowd * taken(o)) *
      (o === m.ai.foe ? SQUAD.loyal : 1) *
      // one span at a time, or they would never finish any
      (o.span && o === m.ai.foe ? 0.1 : 1) *
      (o.ship ? PILOT.prey.others : 1) *
      (m.ally && o === S.tgt && S.lock > 0 && !wide ? SQUAD.help : 1) *
      (m.ally && o === S.order.tgt ? 0.02 : 1);
  return rivals(m)
    .map(o => [near(o), o])
    .sort((a, b) => a[0] - b[0])
    .find(([, o]) => clearTo(m, o, range * (m.ai.eyes?.(o) ?? 1) * faint(o) * jetted(m, o)))?.[1];
};
// can it walk straight there, or is a wall in the way?
const free = (m, x, z) => {
  const { sc, girth = USUAL.girth } = m.K;
  return open(m.p, x, z, girth * sc * PILOT.walls.skin, 13 * sc) > Math.hypot(x - m.p.x, z - m.p.z) - 1;
};
// somewhere it can walk to. If a wall is in the way: further round whoever it fights, then closer to them, then
// straight at them. It throws no dice
const wayTo = (m, x, z) => {
  const A = m.ai,
    W = PILOT.walls;
  if (free(m, x, z)) return [x, z];
  const a = Math.atan2(x - A.kx, z - A.kz),
    r = Math.hypot(x - A.kx, z - A.kz),
    // one that likes its distance keeps what it has of it, before it comes any closer
    now = m.fit.role === 'standoff' ? [Math.hypot(m.p.x - A.kx, m.p.z - A.kz)] : [];
  for (const far of [r, ...now, ...W.closer.map(k => r * k)])
    for (const turn of W.round)
      for (const s of [A.side, -A.side]) {
        const at = [A.kx + Math.sin(a + turn * s) * far, A.kz + Math.cos(a + turn * s) * far];
        if (free(m, ...at)) return at;
      }
  return [A.kx, A.kz];
};
// one sent to break something has eyes for nothing else, until you hurt it
const prey = m => (m.ai?.prey && !(m.ai.mad > 0) ? m.ai.prey().filter(o => o.alive) : []);
const rivals = m => {
  // the squad lets go whoever breaks off, unless you point at them
  if (ours(m)) return foes().filter(o => (!o.ai?.flee && !o.leave) || o === S.order.tgt);
  const l = prey(m);
  return l.length ? l : mechs.filter(o => ours(o) && o.alive);
};
const nearest = m =>
  rivals(m).reduce((a, o) => (!a || m.p.distanceTo(o.p) < m.p.distanceTo(a.p) ? o : a), null);
// a squadmate's place beside you
const post = m => {
  if (shy(m)) {
    const at = m.ai.sore > 0 ? null : station(m);
    if (at) return at;
  } else if (scouting(m) && !(m.ai.sore > 0)) return ahead();
  if (order(m).hold) return (m.ai.stand ??= [m.p.x, m.p.z]);
  const [x, z] = SQUAD.spots[m.ally - 1].map(v => v * order(m).wide),
    a = game.me.yaw;
  return [game.pos.x + x * Math.cos(a) + z * Math.sin(a), game.pos.z - x * Math.sin(a) + z * Math.cos(a)];
};
const think = (m, dt) => {
  if (m.boss) return thinkGiant(m, dt);
  const A = m.ai,
    fixed = m.K.fixed,
    { role } = m.fit;
  A.mem = Math.max(0, (A.mem || 0) - dt);
  if (!A.foe?.alive) {
    // the enemy starts out looking for the nearest of you. Your squad waits until somebody sees something
    const next = m.ally ? null : nearest(m);
    if (next || m.ally) {
      if (A.foe) A.mem = 0;
      A.see = false;
      A.foe = next;
    }
  }
  const spot = m.ally && post(m),
    apart = m.ally ? m.p.distanceTo(game.pos) : 0,
    told = m.ally ? order(m) : {};
  // somebody who has gone off after an enemy knows where they are going
  if (m.rash > game.time) {
    if (!A.foe?.alive) A.foe = nearest(m);
    if (A.foe) A.mem = Math.max(A.mem, 1);
  }
  if (told.target && S.order.tgt?.alive) {
    // they are told where it is, wherever they are
    A.foe = S.order.tgt;
    A.mem = Math.max(A.mem, 1);
  }
  if (prey(m).length) {
    // they know where it is, and go straight there
    if (!A.foe.span && !A.foe.ship) A.foe = nearest(m);
    A.mem = Math.max(A.mem, 1);
  }
  // while they remember you they know where you are. After that, only where you were
  if (A.mem > 0) {
    A.kx = A.foe.p.x;
    A.kz = A.foe.p.z;
  } else if (m.ally) [A.kx, A.kz] = spot;
  else if (A.home) {
    // guards go back to their post, and stay there until something wakes them
    if ((A.lost = (A.lost || 0) + dt) > PILOT.search) [A.kx, A.kz] = A.home;
  } else if ((A.lost = (A.lost || 0) + dt) > PILOT.search) {
    // a rough guess, so nobody wanders for ever
    A.lost = 0;
    const about = A.foe?.p || game.pos;
    A.kx = about.x + R1() * 160;
    A.kz = about.z + R1() * 160;
  }
  const dx = A.kx - m.p.x,
    dz = A.kz - m.p.z,
    d = Math.hypot(dx, dz);
  if ((A.t -= dt) < 0) {
    A.t = 0.45 + dice() * 0.3;
    // whoever lies in wait gives nothing away
    const saw = lurking(m) ? null : choose(m, sightOf(m));
    A.see = !!saw;
    // some would rather have a go at the drone
    A.up = sport(m);
    if (saw) {
      A.foe = saw;
      A.mem = PILOT.track;
      A.lost = 0;
    } else if (m.ally) {
      // go after what the others can see
      const seen = foes()
        .filter(o => o.track > 0 && !o.leave && o.p.distanceTo(game.pos) < told.leash * 2)
        .sort((a, b) => m.p.distanceTo(a.p) - m.p.distanceTo(b.p))[0];
      if (seen && !(A.mem > 0)) {
        A.foe = seen;
        A.mem = 2;
      }
    }
    // standing there with something in the way: further round it, and not the same spot again
    const blind = A.blind > PILOT.blind;
    if ((A.pick = blind ? -1 : (A.pick || 0) - 1) < 0) {
      A.pick = (4 + dice() * 4) | 0;
      if (blind) A.blind = 0;
      if (dice() < 0.35) A.side *= -1;
      const want = reach(m),
        out = Math.atan2(m.p.x - A.kx, m.p.z - A.kz);
      let a = out + A.side * (A.see ? (role === 'brawl' ? 0.95 : 0.7) : blind ? 1.1 : 0.15),
        r = A.see
          ? want * (0.7 + dice() * 0.5)
          : A.mem > 0
            ? want * PILOT.close[role === 'standoff' ? 1 : 0]
            : dice() * (A.home ? PILOT.post : 90);
      if (role === 'standoff' && A.see) {
        // hold the range with small sidesteps. The squad's walk away when crowded, the enemy's do as yielding() says
        const crowded = m.ally && d < want * PILOT.keep[0];
        A.pick = 2;
        a = out + A.side * (crowded ? 0.25 : 0.12);
        r = crowded ? want * 1.1 : d < want * PILOT.keep[1] ? d : want;
      } else if (A.home && A.mem <= 0) a = dice() * 6.283;
      if (!m.ally && A.see) a = room(m, a);
      A.gx = A.kx + Math.sin(a) * r;
      A.gz = A.kz + Math.cos(a) * r;
    }
    // one with a claw runs right at them, and doesn't circle
    if (A.see && m.K.built?.LA) [A.gx, A.gz] = [A.kx, A.kz];
    // straight through them, for those who can
    const over = lunge(m, d);
    // what the others need it to do comes first
    const to = m.ally ? null : (tacticGoal(m) ?? teamGoal(m));
    if (to) [A.gx, A.gz] = to;
    else if (over) [A.gx, A.gz] = over;
    if (m.ally && (told.near || hushed(m) || !(A.mem > 0) || apart > told.leash)) {
      // back to your side, or to where they were told to stay
      [A.gx, A.gz] = spot;
      A.pick = 0;
      // a scout that has found somebody keeps its distance
      const room = berth(m),
        by = room ? foes().filter(o => (o.scouted || o.track > 0) && m.p.distanceTo(o.p) < room) : [];
      if (by.length) {
        const o = by.reduce((a, q) => (m.p.distanceTo(q.p) < m.p.distanceTo(a.p) ? q : a)),
          l = m.p.distanceTo(o.p) || 1;
        A.gx = m.p.x + ((m.p.x - o.p.x) / l) * 60 + (game.pos.x - m.p.x) * 0.2;
        A.gz = m.p.z + ((m.p.z - o.p.z) / l) * 60 + (game.pos.z - m.p.z) * 0.2;
      }
    }
    // round a giant they know better than to do as they please
    const pack = packing(m) && !told.hold && !told.near && !shy(m) && !hushed(m) ? packGoal(m) : null;
    if (pack) {
      [A.gx, A.gz] = pack;
      A.pick = 0;
    } else if (m.ally) [A.gx, A.gz] = packClear(m, [A.gx, A.gz]);
    // an enemy that sees somebody doesn't walk into a wall to get round them
    if (!m.ally && A.see && !over && !A.flee && !fixed) [A.gx, A.gz] = wayTo(m, A.gx, A.gz);
    const mvd = Math.hypot(m.p.x - A.lx, m.p.z - A.lz);
    // one on a bad leg is only slow, and a squadmate waiting in its place isn't stuck
    const there = (m.ally || A.plan) && Math.hypot(m.p.x - A.gx, m.p.z - A.gz) < 16;
    A.st = mvd < 2.2 * (m.limp ?? 1) && !there ? A.st + 1 : 0;
    A.lx = m.p.x;
    A.lz = m.p.z;
    if (A.st > 3) {
      A.st = 0;
      if (dice() < 0.55 && canJump(m, 0.6, true)) A.jump = 1.5;
      else {
        A.dodge = 2.2;
        // away from a wall means towards whoever it fights, if nothing stands between them. One that stands still for
        // other reasons, such as charging a rail, only steps aside
        A.dy =
          !m.ally && A.see && game.time - m.walled < PILOT.walls.felt && free(m, A.kx, A.kz)
            ? Math.atan2(-dx, -dz)
            : m.yaw + (dice() < 0.5 ? 1.7 : -1.7);
      }
    }
  }
  if (A.path) {
    // down the road, until they see somebody or come to the end of it
    while (A.path.length && Math.hypot(A.path[0][0] - m.p.x, A.path[0][1] - m.p.z) < 16) A.path.shift();
    if (A.mem > 0 || !A.path.length) A.path = null;
    else [A.gx, A.gz] = A.path[0];
  }
  if (A.flee) {
    // straight away from you
    const a = Math.atan2(m.p.x - game.pos.x, m.p.z - game.pos.z);
    A.gx = m.p.x + Math.sin(a) * 200;
    A.gz = m.p.z + Math.cos(a) * 200;
  }
  // a drone they would rather shoot at
  const up = A.up?.alive ? A.up : null;
  const planted = m.spine && plant(m, d, dt);
  if (planted)
    // it stands, and turns the whole of itself
    move(m, 0, clamp(wrap(Math.atan2(-dx, -dz) - m.yaw) * -4, -1, 1), false, dt);
  else if (!fixed) {
    dodge(m, dt);
    if (A.flee) A.back = 0;
    const [gx, gz] = A.see || A.flee || A.path ? [A.gx, A.gz] : byDoor(m, A.gx, A.gz, A.foe?.p.y ?? 0);
    let gy = Math.atan2(-(gx - m.p.x), -(gz - m.p.z)),
      gd = Math.hypot(gx - m.p.x, gz - m.p.z);
    const yields = yielding(m, d, dt);
    if ((A.dodge -= dt) > 0) gy = A.dy;
    else if (yields) gy = Math.atan2(-dx, -dz);
    // standing where it was told to, it turns to face the enemy
    else if (m.ally && gd < 14 && up) gy = Math.atan2(m.p.x - up.p.x, m.p.z - up.p.z);
    else if ((m.ally || A.plan) && gd < 14 && A.mem > 0) gy = Math.atan2(-dx, -dz);
    const er = wrap(gy - m.yaw);
    A.jump = (A.jump || 0) - dt;
    A.blind = !m.ally && A.mem > 0 && !A.see && gd < 14 ? (A.blind || 0) + dt : 0;
    move(
      m,
      A.back > 0 || (yields && A.dodge <= 0)
        ? -1
        : gd < 14 && A.dodge <= 0
          ? 0
          : Math.abs(er) < 1.1
            ? 1
            : 0.25,
      clamp(-er * 2, -1, 1),
      A.jump > 0,
      dt,
    );
  }
  // torso tracks the target, arms fire when they bear
  const T = up || A.foe || game.me,
    gap = up ? m.p.distanceTo(up.p) : d;
  const o = m.hs[0].w,
    // against a giant: all at the same part, until the hull is bare
    part = T.boss && bare(T) < 1 && packPart(T),
    e = part
      ? T.hs.find(h => h.sec === part).w
      : T.hs[!T.boss && dice() < 0.4 ? 1 + ((dice() * 4) | 0) : 0]?.w || T.hs[0].w;
  // with nobody to aim at, they look where they are going
  const want = A.mem > 0 || up ? Math.atan2(-(T.hs[0].w.x - o.x), -(T.hs[0].w.z - o.z)) : m.yaw,
    te = wrap(want - m.ty);
  const quick = 1.5 * dt * trait(m, 'twist');
  m.ty += clamp(te, -quick, quick);
  const tw = wrap(m.ty - m.yaw);
  const most = m.K.twist ?? USUAL.twist;
  if (!fixed && Math.abs(tw) > most) m.ty = m.yaw + Math.sign(tw) * most;
  m.pitch = A.mem > 0 || up ? clamp(Math.atan2(T.hs[0].w.y - o.y, gap), -0.6, m.K.up ?? 0.6) : 0;
  if (!T.alive || !game.me.alive || (S.wave === 1 && S.time < PILOT.grace)) return;
  // running, or holding fire out of good manners
  if (A.flee || A.calm > 0 || m.mourns > game.time) return;
  // a scout gives nothing away, and nor does anybody on a night when nobody should
  // measured afresh: `gap` is still to where it was going when it has only just seen them
  const near = m.p.distanceTo(T.p) < SCOUT.fight;
  if (shy(m) && !near) return;
  if (!(A.sore > 0) && (hushed(m) || (scouting(m) && !near))) return;
  // a rail cannon is charged on sight, so that it is ready when it bears, and barrels are set turning
  if ((A.see || up) && m.heat < PILOT.hot)
    for (const sl in m.sl) {
      const w = m.sl[sl];
      if (!(gap < PILOT.range[w])) continue;
      if (WP[w].charge && (!m.spine || m.spine.want)) wind(m, w, sl, true);
      if (WP[w].spin) spin(m, w, sl, true);
    }
  // a claw needs no careful aim
  const claw =
    m.K.built?.LA &&
    A.see &&
    !up &&
    gap < (longest(m) ?? PILOT.range[m.K.built.LA]) &&
    Math.abs(te) < MELEE.arc;
  if ((claw || ((A.see || up) && Math.abs(te) < 0.14)) && m.heat < PILOT.hot) {
    const miss = PILOT.miss,
      // somebody's jammer, if they are near enough to it
      lost = jammed(m),
      jit =
        ((miss.base + Math.abs(T.v) * miss.speed + (T.air ? miss.air : 0) + gap * miss.dist) / (1 - lost)) *
        (up ? (up.mender ? MENDER.miss : EWAR.drone.miss) : 1) *
        (kit(m, 'computer') ? MOD.computer.still : 1) *
        (T.span ? 0.4 : 1) *
        (A.skill ?? 1) *
        weather.sway *
        trait(m, 'stray', { o: T }) *
        (m.ally ? 1 : level().miss * teamAim(m)) *
        (T.proto?.aim ?? 1);
    for (const sl in m.sl) {
      const w = m.sl[sl],
        D = WP[w],
        homing = D.ty === 'missile';
      // guns do need it
      if (D.ty !== 'claw' && Math.abs(te) >= 0.14) continue;
      if (
        w === 'none' ||
        gap > ((D.ty === 'claw' && longest(m)) || PILOT.range[w]) ||
        D.uses ||
        (up && homing) ||
        !can(m, w, sl) ||
        D.tail ||
        (D.charge && !wound(m, sl)) ||
        (w === 'spine' && !lined(m, m.ty, m.pitch)) ||
        (D.spin && !spun(m, sl))
      )
        continue;
      const a = e.clone();
      if (D.v) {
        // lead the target
        const t = gap / D.v;
        a.x -= Math.sin(T.yaw) * T.v * t;
        a.z -= Math.cos(T.yaw) * T.v * t;
      }
      // jammed or decoyed missiles go where they were pointed, more or less
      const wild = homing && traits(m, 'wild'),
        astray = homing && (misled(T, lost, m) || (wild > 0 && dice() < wild));
      if (astray) a.add({ x: R1() * 40, y: 0, z: R1() * 40 });
      if (
        !fireW(
          m,
          w,
          a,
          astray ? null : T,
          PILOT.dmg[w] *
            (T.span ? GUARD.dmg : 1) *
            (fixed ? FORT.dmg : 1) *
            (m.ally ? SQUAD.dmg * (T.boss ? PACK.dmg : 1) : fixed ? 1 : PILOT.power),
          homing ? miss.missile : jit * (PILOT.steady[w] || 1),
          sl,
        )
      )
        continue;
      if (homing && T === game.me) {
        note('Missiles inbound');
        say(
          'ctl',
          ri([
            'Missiles incoming! Get yer heid doon!',
            'Missiles! Move yersel, lad!',
            'Incoming missiles! Find some cover!',
          ]),
          3,
          'msl',
          13,
        );
      }
      break;
    }
  }
};
// gunfire gives you and your squad away, roughly, to anyone who hears it
const heard = by => {
  for (const m of foes())
    if (m.ai && !(m.ai.mem > 0) && m.p.distanceTo(by.p) < PILOT.hears)
      Object.assign(m.ai, { kx: by.p.x + R1() * 60, kz: by.p.z + R1() * 60, lost: 0 });
};

export { heard, think, sightOf };
