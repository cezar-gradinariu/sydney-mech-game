// Walking, wading, jumping, crushing.
import { R1, clamp, lerp } from './core.js';
import { game, mechs, note } from './state.js';
import { HEAT, JET, USUAL, WALK } from './balance.js';
import { TREE } from './city.js';
import { ck, ground, near, treeG } from './collision.js';
import { emit, fire, smoke, splash } from './effects.js';
import { kill, setI } from './demolition.js';
import { snd } from './sound.js';
import { say } from './radio.js';

/* ---------- walking, wading, jumping ---------- */
const move = (m, th, turn, jump, dt) => {
  const K = m.K,
    sc = K.sc,
    lame = (m.hp.LL <= 0 ? 1 : 0) + (m.hp.RL <= 0 ? 1 : 0),
    wet = m.p.y < -2;
  const top =
    K.spd *
    (m.bonus || 1) *
    (lame ? (lame > 1 ? WALK.crippled : WALK.lame) : 1) *
    (wet ? WALK.wade : 1) *
    (m.heat > WALK.hotAt ? WALK.hot : 1);
  m.turning = turn;
  m.v = lerp(
    m.v,
    th * top * (th < 0 ? WALK.back : 1),
    1 - Math.exp(-dt * (m.air ? 0.6 : K.acc || USUAL.acc)),
  );
  const dy = -turn * K.turn * (m.air ? 0.6 : 1) * dt;
  m.yaw += dy;
  const ox = m.p.x,
    oz = m.p.z;
  m.p.x -= Math.sin(m.yaw) * m.v * dt;
  m.p.z -= Math.cos(m.yaw) * m.v * dt;
  let hit = false;
  const r = 3.4 * sc,
    ht = 13 * sc;
  for (const s of near(m.p.x, m.p.z)) {
    if (s.dead || s.deck || s.y1 <= m.p.y + 3.6 || s.y0 >= m.p.y + ht) continue;
    const dx = m.p.x - s.x,
      dz = m.p.z - s.z,
      u = dx * s.c - dz * s.s,
      v = dx * s.s + dz * s.c,
      pu = s.w + r - Math.abs(u),
      pv = s.d + r - Math.abs(v);
    if (pu < 0 || pv < 0) continue;
    if (s.kind === 'h') {
      if (pu > 1.5 && pv > 1.5) {
        kill(s, m.p);
        m.v *= 0.82;
      }
      continue;
    }
    hit = true;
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
    if (o !== m && o.alive) {
      const dx = m.p.x - o.p.x,
        dz = m.p.z - o.p.z,
        d = Math.hypot(dx, dz),
        n = 4.2 * (sc + o.K.sc);
      if (d < n && d > 0.01 && Math.abs(m.p.y - o.p.y) < 10) {
        m.p.x += (dx / d) * (n - d);
        m.p.z += (dz / d) * (n - d);
        hit = true;
      }
    }
  const e = Math.hypot(m.p.x + 50, m.p.z - 100);
  if (e > 1750) {
    m.p.x = ox;
    m.p.z = oz;
    hit = true;
    if (m === game.me) note('The paper ends here');
  }
  if (hit) m.v *= Math.exp(-dt * 2.5);
  const tk = treeG.get(ck(Math.floor(m.p.x / 20) + 900, Math.floor(m.p.z / 20) + 900));
  if (tk && !m.air)
    for (let i = tk.length - 1; i >= 0; i--) {
      const e = TREE.L[tk[i]];
      if (Math.hypot(e[0] - m.p.x, e[2] - m.p.z) < 4.5 * sc) {
        setI(TREE.I, tk[i], e, e[1] - e[4] * 0.6, e[4] * 0.14, 0, 0);
        for (let q = 0; q < 3; q++)
          emit(Math.random() < 0.4 ? fire : smoke, e[0], e[1] + 1, e[2], 6, 4, 0.6, 1, 0, 8);
        tk.splice(i, 1);
      }
    }
  const g = (m.g = ground(m.p.x, m.p.z, m.p.y));
  if (jump && m.fuel > 0 && lame < 2) {
    if (!m.air) {
      m.vy = Math.max(m.vy, JET.kick);
      m.air = true;
      snd.jet(m);
    }
    m.vy = Math.min(JET.top * (K.jv || 1), m.vy + JET.lift * (K.jv || 1) * dt);
    m.fuel = Math.max(0, m.fuel - dt / (K.burn || USUAL.burn));
    for (const s of [-1, 1]) {
      const x = m.p.x + Math.sin(m.yaw) * 2.4 * sc + Math.cos(m.yaw) * s * 1.4,
        z = m.p.z + Math.cos(m.yaw) * 2.4 * sc - Math.sin(m.yaw) * s * 1.4;
      if (Math.random() < dt * 28) emit(fire, x, m.p.y + 7 * sc, z, 3, -20, 1, 0.25, 2);
      if (Math.random() < dt * 18) emit(smoke, x, m.p.y + 5 * sc, z, 3, -14, 1.1, 1, 2);
    }
  } else if (m.air) m.vy -= JET.fall * dt;
  if (!m.air) m.fuel = Math.min(1, m.fuel + dt * (K.re || USUAL.re));
  if (m.air) {
    m.p.y += m.vy * dt;
    if (m.p.y <= g && m.vy <= 0) {
      m.p.y = g;
      m.air = false;
      m.land = clamp(-m.vy / 22, 0, 1);
      if (m === game.me) game.shake = Math.max(game.shake, m.land * 0.8);
      if (g < 0) splash(m.p.x, m.p.z, 2.6);
      else
        for (let i = 0; i < 6; i++)
          emit(smoke, m.p.x + R1() * 3, g + 1, m.p.z + R1() * 3, 14, 2, 1.6, 1.1, 2);
      snd.step(m, Math.hypot(m.p.x - game.pos.x, m.p.z - game.pos.z) * 0.6);
      m.vy = 0;
    }
  } else if (g < m.p.y - 4) {
    m.air = true;
    m.vy = 0;
  } else m.p.y = lerp(m.p.y, g, 1 - Math.exp(-dt * 9));
  m.heat = Math.max(0, m.heat - dt * (m.p.y < -2 ? HEAT.wet : HEAT.cool) * (K.cool || 1));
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
