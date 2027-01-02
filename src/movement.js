// Walking, wading, jumping, crushing.
import { R1, clamp, lerp, dice } from './core.js';
import { game, mechs, note } from './state.js';
import { GALE, HEAT, JET, PLAIN, ROAD, SIGHT, SILT, SUPPORT, THRUST, USUAL, WALK } from './balance.js';
import { stir } from './silt.js';
import { glass, heatFlow, jets, kit } from './kit.js';
import { MAP } from './maps.js';
import { mud, overSea, roof, sd, terrain } from './geography.js';
import { hurt } from './damage.js';
import { breeze } from './plain.js';
import { seaWind } from './tasman.js';
import { oven } from './pit.js';
import { ground, near } from './collision.js';
import { toRoad } from './roads.js';
import { treadLamps } from './streets.js';
import { emit, fire, smoke, splash } from './effects.js';
import { cooling, weather } from './weather.js';
import { kill } from './demolition.js';
import { fell, treesNear } from './trees.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { charge } from './melee.js';
import { kickStep, ram, ramWall } from './strike.js';
import { gust } from './storm.js';
import { trait } from './traits.js';

/* ---------- walking, wading, jumping ---------- */
const AS_BUILT = { spd: 1, acc: 1, turn: 1 };
// a roof over your head stops a jump, unless you are too tall to have got under it. Then it is a wall
const bump = (m, s, ht) => {
  if (s.y0 - (m.g ?? 0) < ht || m.p.y + 3.6 >= s.y1) return false;
  const dx = m.p.x - s.x,
    dz = m.p.z - s.z;
  if (Math.abs(dx * s.c - dz * s.s) < s.w && Math.abs(dx * s.s + dz * s.c) < s.d && m.p.y + ht > s.y0) {
    m.p.y = s.y0 - ht;
    m.vy = Math.min(m.vy, 0);
  }
  return true;
};
const move = (m, th, turn, jump, dt) => {
  // with something on the cable
  if (m.haul && jump) {
    jump = false;
    if (!(m.held > game.time)) note('Not with a load on the cable');
    m.held = game.time + 3;
  }
  const K = m.K,
    // actuators, or how lively an enemy pilot is
    act = m.act || AS_BUILT,
    sc = K.sc,
    lame = (m.hp.LL <= 0 ? 1 : 0) + (m.hp.RL <= 0 ? 1 : 0),
    wet = overSea(m.p) < -2;
  let boggy =
    m.air || wet || (m.g ?? 0) > terrain(m.p.x, m.p.z) + 1
      ? 0
      : clamp(MAP.city ? 0 : mud(m.p.x, m.p.z) * (1 + weather.rain * 0.5) + weather.rain * WALK.rain, 0, 1);
  m.road = !m.air && !wet && toRoad(m.p.x, m.p.z) < ROAD.wide[MAP.id];
  if (m.road) boggy *= WALK.firm;
  if (m === game.me && m.road && !game.onRoad && Math.abs(m.v) > 3) {
    game.onRoad = true;
    note('On a road. You walk faster here');
  }
  if (m === game.me && boggy > 0.6 && !(m.mud > 0.6) && Math.abs(m.v) > 3) note(MAP.soft ?? 'Deep mud');
  m.mud = boggy;
  // metres gained for each one walked. Only going up costs anything
  const way = th < 0 ? -1 : 1,
    rise =
      m.air || MAP.city
        ? 0
        : (terrain(m.p.x - Math.sin(m.yaw) * 7 * way, m.p.z - Math.cos(m.yaw) * 7 * way) -
            terrain(m.p.x, m.p.z)) /
          7;
  m.rise = rise;
  const [left, most] = lame ? WALK.lame : [1, 1e3];
  m.limp = left;
  const full =
    K.spd *
    (m.bonus || 1) *
    (m.haul || 1) *
    (m.proto?.spd ?? 1) *
    (m.craft?.spd ?? 1) *
    trait(m, 'spd') *
    act.spd *
    (wet ? WALK.wade : 1) *
    lerp(1, WALK.mud, boggy) *
    (m.road ? WALK.road : 1) *
    clamp(1 - Math.max(0, rise - 0.12) * WALK.climb, WALK.steep, 1) *
    (m.heat > WALK.hotAt ? WALK.hot : 1);
  const top = Math.min(full * left, most);
  m.turning = turn;
  m.v = lerp(
    m.v,
    th * top * (th < 0 ? WALK.back : 1),
    1 - Math.exp(-dt * (m.air ? 0.6 : (K.acc || USUAL.acc) * act.acc * trait(m, 'act'))),
  );
  if (m.rush > 0) charge(m, dt);
  const dy = -turn * K.turn * act.turn * trait(m, 'turn') * (m.air ? 0.6 : 1) * (lame ? WALK.limp : 1) * dt;
  m.yaw += dy;
  const ox = m.p.x,
    oz = m.p.z;
  m.p.x -= Math.sin(m.yaw) * m.v * dt;
  m.p.z -= Math.cos(m.yaw) * m.v * dt;
  if (m.shove) {
    // somebody hit it hard
    const k = 1 - Math.exp(-dt * WALK.reel);
    m.p.x += m.shove.x * k;
    m.p.z += m.shove.z * k;
    m.shove.x *= 1 - k;
    m.shove.z *= 1 - k;
    if (Math.hypot(m.shove.x, m.shove.z) < 0.1) m.shove = null;
  }
  if (m.air) {
    // a storm carries you along
    m.p.x += gust().x * GALE.lift * dt;
    m.p.z += gust().z * GALE.lift * dt;
  }
  if (m.tow?.till > game.time) {
    // on a cable, at one end or the other. See grapple.js
    m.p.x += m.tow.x * dt;
    m.p.z += m.tow.z * dt;
  }
  let hit = false;
  const r = (K.girth ?? USUAL.girth) * sc,
    ht = 13 * sc;
  for (const s of near(m.p.x, m.p.z)) {
    if (s.roof && bump(m, s, ht)) continue;
    if (s.dead || s.deck || s.y1 <= m.p.y + 3.6 || s.y0 >= m.p.y + ht) continue;
    const dx = m.p.x - s.x,
      dz = m.p.z - s.z,
      u = dx * s.c - dz * s.s,
      v = dx * s.s + dz * s.c,
      pu = s.w + r - Math.abs(u),
      pv = s.d + r - Math.abs(v);
    if (pu < 0 || pv < 0) continue;
    // houses give way, except in a town somebody is guarding
    const home = s.of ?? s;
    if (home.kind === 'h' && !home.firm) {
      if (pu > 1.5 && pv > 1.5) {
        kill(home, m.p);
        m.v *= 0.82;
      }
      continue;
    }
    hit = true;
    m.walled = game.time;
    if (K.ram) ramWall(m, s);
    if (pu < pv) {
      const q = Math.sign(u) * pu;
      m.p.x += s.c * q;
      m.p.z -= s.s * q;
    } else {
      const q = Math.sign(v) * pv;
      m.p.x += s.s * q;
      m.p.z += s.c * q;
    }
  }
  for (const o of mechs)
    // nobody pushes a giant
    if (o !== m && o.alive && !m.boss) {
      const dx = m.p.x - o.p.x,
        dz = m.p.z - o.p.z,
        d = Math.hypot(dx, dz),
        n = 4.2 * (sc + o.K.sc);
      if (d < n && d > 0.01 && Math.abs(m.p.y - o.p.y) < 10) {
        m.p.x += (dx / d) * (n - d);
        m.p.z += (dz / d) * (n - d);
        if (K.ram) ram(m, o);
        hit = true;
      }
    }
  const e = Math.hypot(m.p.x + 50, m.p.z - 100);
  if (e > MAP.edge) {
    m.p.x = ox;
    m.p.z = oz;
    hit = true;
    if (m === game.me) note('The paper ends here');
  }
  if (MAP.sheer) {
    const d = sd(m.p.x, m.p.z);
    // everybody but you keeps away from the edge
    if (m !== game.me && d < PLAIN.keep && d < sd(ox, oz)) {
      m.p.x = ox;
      m.p.z = oz;
      hit = true;
    }
    if (m === game.me && d > 0 && d < PLAIN.brink && !(m.brink > game.time)) {
      m.brink = game.time + 6;
      note('Cliff edge');
    }
  }
  if (MAP.under) {
    // no room to stand. It slides along the wall if it can
    const room = (x, z) => Math.min(roof(x, z) - terrain(x, z) - ht * 1.15, MAP.level + 16 - terrain(x, z)),
      had = room(ox, oz),
      // from a tight spot anywhere wider will do, or it could never leave
      tight = (x, z) => room(x, z) < Math.min(0, had);
    if (tight(m.p.x, m.p.z)) {
      hit = true;
      if (!tight(m.p.x, oz)) m.p.z = oz;
      else if (!tight(ox, m.p.z)) m.p.x = ox;
      else {
        m.p.x = ox;
        m.p.z = oz;
      }
    }
    const top = roof(m.p.x, m.p.z) - ht;
    if (m.air && m.p.y > top) {
      m.p.y = top;
      if (m === game.me && m.vy > 4) note('Mind your head');
      m.vy = Math.min(0, m.vy);
    }
  }
  // a leap ends against a cliff, not inside it
  if (m.air && terrain(m.p.x, m.p.z) > m.p.y + 3 && terrain(m.p.x, m.p.z) > terrain(ox, oz)) {
    m.p.x = ox;
    m.p.z = oz;
    hit = true;
  }
  if (hit) m.v *= Math.exp(-dt * 2.5);
  if (!m.air) treadLamps(m.p.x, m.p.z, 2.4 * sc);
  if (!m.air)
    for (const t of [...treesNear(m.p.x, m.p.z)])
      if (!t.down && Math.hypot(t.x - m.p.x, t.z - m.p.z) < (t.h ? 2.6 : 4.5) * sc) {
        fell(t, t.x - ox, t.z - oz);
        if (t.h) m.v *= WALK.tree;
      }
  const g = (m.g = ground(m.p.x, m.p.z, m.p.y));
  const J = jets(m),
    jv = (K.jv || 1) * J.lift;
  if (!jump) m.scorched = false;
  else if (m === game.me && !J.lift && !m.spine && !(m.grounded > game.time)) {
    m.grounded = game.time + 4;
    note(K.jv === 0 ? 'Too heavy to jump' : 'No jump jets');
  }
  // too hot, they cut out until you let go
  if (jump && J.lift && !m.scorched && m.heat >= THRUST.hot) {
    m.scorched = true;
    if (m === game.me) note('Jets cut out: too hot');
  }
  // they stay hot for a while, for whoever looks for heat
  if (m.flush > 0) m.flush = Math.max(0, m.flush - dt / SIGHT.jets.cool);
  if (jump && m.fuel > 0 && J.lift && !m.scorched) {
    m.flush = 1;
    m.heat += J.hot * dt;
    if (!m.air) {
      m.vy = Math.max(m.vy, JET.kick);
      m.air = true;
      snd.jet(m);
    }
    m.vy = Math.min(JET.top * jv, m.vy + JET.lift * jv * dt);
    m.fuel = Math.max(0, m.fuel - dt / ((K.burn || USUAL.burn) * J.burn * trait(m, 'burn')));
    for (const s of [-1, 1]) {
      const x = m.p.x + Math.sin(m.yaw) * 2.4 * sc + Math.cos(m.yaw) * s * 1.4,
        z = m.p.z + Math.cos(m.yaw) * 2.4 * sc - Math.sin(m.yaw) * s * 1.4;
      if (dice() < dt * 28) emit(fire, x, m.p.y + 7 * sc, z, 3, -20, 1, 0.25, 2);
      if (dice() < dt * 18) emit(smoke, x, m.p.y + 5 * sc, z, 3, -14, 1.1, 1, 2);
    }
  } else if (m.air) m.vy -= JET.fall * MAP.grav * dt;
  if (!m.air)
    m.fuel = Math.min(1, m.fuel + (dt * (K.re || USUAL.re)) / ((m.craft?.jets ?? 1) * trait(m, 'jets')));
  if (m.air) {
    m.p.y += m.vy * dt;
    if (K.kick) kickStep(m);
    if (m.p.y <= g && m.vy <= 0) {
      m.p.y = g;
      m.air = false;
      m.boots = 0;
      m.down = game.time;
      m.land = clamp(-m.vy / 22, 0, 1);
      if (m === game.me) game.shake = Math.max(game.shake, m.land * 0.8);
      if (g < 0) splash(m.p.x, m.p.z, 2.6);
      else
        for (let i = 0; i < 6; i++)
          emit(smoke, m.p.x + R1() * 3, g + 1, m.p.z + R1() * 3, 14, 2, 1.6, 1.1, 2);
      snd.step(m, Math.hypot(m.p.x - game.pos.x, m.p.z - game.pos.z) * 0.6);
      m.vy = 0;
      // nobody walks away from that
      if (MAP.sheer && sd(m.p.x, m.p.z) < 0 && m.alive) {
        if (m === game.me) note('Off the cliff');
        hurt(m, 'CT', 1e5, null, false, 'cliff');
      }
    }
  } else if (g < m.p.y - 4) {
    m.air = true;
    m.vy = 0;
  } else m.p.y = lerp(m.p.y, g, 1 - Math.exp(-dt * 9));
  // wading stirs up the bed, less of it where that is far down
  const under = overSea({ y: g });
  if (!m.air && under < SILT.from && Math.abs(m.v) > 1) {
    const [r, silt, foam] = SILT.mech,
      k = (Math.abs(m.v) * dt * K.t) / 55;
    stir(m.p.x, m.p.z, r * sc, (silt * k) / (1 - under / SILT.deep), foam * k);
  }
  const soak =
    (overSea(m.p) < -2 ? HEAT.wet : HEAT.cool) *
    breeze(m) *
    seaWind(m) *
    oven(m) *
    trait(m, 'cool') *
    (m.chill > 0 ? SUPPORT.crate.cool : 1);
  if (m.engine) {
    // the engine heats you as you run, and sinks carry it away. Shut down, it makes none
    const { make, shed } = heatFlow(
        K,
        m.engine,
        kit(m, 'sink'),
        Math.abs(m.v) / (K.spd * act.spd || 1),
        glass(m).warm,
      ),
      up = (m.off > 0 ? 0 : make) - (shed * (m.craft?.cool ?? 1) * soak * cooling()) / HEAT.cool;
    m.heat = clamp(m.heat + dt * up, 0, up > 0 ? Math.max(m.heat, HEAT.run) : 1e3);
  } else m.heat = Math.max(0, m.heat - dt * soak * (K.cool || 1) * cooling());
  if (m === game.me && m.off > 0 && Math.ceil(m.off) !== Math.ceil(m.off - dt) && m.off > 1)
    note(`Shut down. Restarting in ${Math.ceil(m.off - dt)}`);
  if (m.off > 0 && (m.off -= dt) <= 0) {
    m.off = 0;
    if (m === game.me) {
      note('Systems back');
      say('cpu', 'Systems restored.', 2, 'back', 4);
    }
  }
  return { hit, dy };
};

export { move };
