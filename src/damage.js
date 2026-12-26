// Armour by section, lost limbs, and shots against mechs.
import { cast } from './collision.js';
import * as T from 'three';
import { $, R1, V, clamp } from './core.js';
import { G1, S, game, mechs, note } from './state.js';
import { SEC, WATER, WAVES, WP } from './balance.js';
import { scene } from './ink.js';
import { boom, inWater } from './effects.js';
import { snd } from './sound.js';
import { NUM, hush, say } from './radio.js';

/* ---------- damage ---------- */
const DOLL = {
  CT: 'M31 18h18l3 24-7 6H35l-7-6z',
  LT: 'M16 17h13l-2 23-9-3z',
  RT: 'M51 17h13l-2 20-9 3z',
  LA: 'M5 19h9l1 14-3 22H4l1-20z',
  RA: 'M66 19h9l0 16 1 20h-8l-3-22z',
  LL: 'M25 48l10 3-2 14 1 17H20l3-18z',
  RL: 'M55 48l-10 3 2 14-1 17h14l-3-18z',
};
const dolls = {};
for (const [id, e] of [
  ['me', $('doll')],
  ['foe', $('td')],
]) {
  e.innerHTML =
    '<path d="M35 7h10l2 8H33z" fill="#cf4d76" stroke="#181818" stroke-width="2"/>' +
    SEC.map(
      s => `<path data-s="${s}" d="${DOLL[s]}" stroke="#181818" stroke-width="2.4" stroke-linejoin="round"/>`,
    ).join('');
  dolls[id] = [...e.querySelectorAll('[data-s]')];
}
const paintDoll = (d, m) =>
  d.forEach(e => {
    const k = m.hp[e.dataset.s] / m.max[e.dataset.s];
    e.style.fill =
      k <= 0
        ? '#181818'
        : k < 0.3
          ? '#cf4d76'
          : k < 0.6
            ? '#eba9bf'
            : k < 0.95
              ? '#cfd8d0'
              : m === game.me
                ? '#7fa088'
                : '#a9a9a9';
    e.style.opacity = k <= 0 ? 0.3 : 1;
  });
const bits = [];
const shed = (m, k) => {
  const a = m.arms[k];
  if (!a || a.off) return;
  a.off = true;
  const g = a.g,
    w = V(0, 0, 0),
    q = new T.Quaternion();
  g.getWorldPosition(w);
  g.getWorldQuaternion(q);
  scene.add(g);
  g.position.copy(w);
  g.quaternion.copy(q);
  g.scale.setScalar(m.K.sc);
  g.visible = true;
  if (game.physics) {
    game.physics.limb(g, V(R1() * 10, 15, R1() * 10), m.K.sc);
    return;
  }
  bits.push({ g, v: V(R1() * 9, 14, R1() * 9), r: V(R1() * 3, R1() * 3, R1() * 3), t: 14 });
};
const hurt = (m, sec, d, from) => {
  if (!m.alive) return;
  if (m === game.me) {
    S.hurt = Math.min(1, S.hurt + d * 0.03);
    game.shake = Math.max(game.shake, 0.16 + d * 0.012);
  }
  if (m.hp[sec] <= 0) {
    sec = 'CT';
    d *= 0.7;
  }
  const was = m.hp[sec];
  m.hp[sec] = Math.max(0, was - d);
  if (m.hp[sec] > 0) return;
  const lost =
    m === game.me
      ? ({ LA: ['LA'], RA: ['RA'], LT: ['LT', 'LA'], RT: ['RT', 'RA'] }[sec] || [])
          .filter(q => m.sl[q] && m.sl[q] !== 'none' && (q === sec || m.hp[q] > 0))
          .map(q => WP[m.sl[q]].n)
      : [];
  const w = m.hs.find(h => h.sec === sec).w;
  boom(w, sec === 'CT' ? 3 : 1.8);
  snd.boom(m.p, 1);
  if (sec === 'LA' || sec === 'RA') shed(m, sec);
  if (sec === 'LT') {
    shed(m, 'LA');
    m.hp.LA = 0;
    if (m.pod) m.pod.visible = false;
    if (m.pods.LT) m.pods.LT.g.visible = false;
  }
  if (sec === 'RT') {
    shed(m, 'RA');
    m.hp.RA = 0;
    if (m.pods.RT) m.pods.RT.g.visible = false;
  }
  if (m === game.me && sec !== 'CT') {
    const what = {
      LA: 'Left arm gone',
      RA: 'Right arm gone',
      LT: 'Left torso breached',
      RT: 'Right torso breached',
      LL: 'Left leg crippled',
      RL: 'Right leg crippled',
    }[sec];
    note(what + (lost.length ? ': lost ' + lost.join(' and ').toLowerCase() : ''));
    say('cpu', what + '.' + (lost.length ? ' ' + lost.join(' and ') + ' offline.' : ''), 3, 'lost' + sec, 5);
  } else if (m !== game.me && sec !== 'CT')
    note(
      {
        LA: 'Arm off',
        RA: 'Arm off',
        LT: 'Torso breached',
        RT: 'Torso breached',
        LL: 'Legged it',
        RL: 'Legged it',
      }[sec],
    );
  if (sec === 'CT') {
    m.alive = false;
    if (m !== game.me && game.physics) for (const a of ['LA', 'RA']) shed(m, a);
    m.die = 0;
    m.disc.visible = false;
    game.shake = Math.max(game.shake, 0.6);
    if (m !== game.me) {
      G1.kills++;
      note(m.K.name + ' destroyed');
      const n = mechs.filter(o => o !== game.me && o.alive).length;
      say(
        'ctl',
        `${m.K.name}'s doon. ${n ? NUM[Math.min(5, n)] + ' left.' : S.wave === WAVES.length && !S.won ? "That's the last of them!" : "That's the lot. Patch yersel up."}`,
        2,
        'kill',
        0.5,
      );
    } else {
      S.dead = 3;
      hush();
      say('ctl', `${game.me.K.name} is doon. I say again, ${game.me.K.name} is doon.`, 3, 'dead', 1);
    }
  }
};
// shot segment against machines
const vsMech = (o, d, len, owner) => {
  let t = len,
    b = null;
  const foe = owner === game.me;
  for (const m of mechs) {
    if (m === owner || !m.alive || (foe ? m === game.me : m !== game.me)) continue;
    const bx = m.p.x - o.x,
      bz = m.p.z - o.z,
      q = clamp(bx * d.x + bz * d.z, 0, len);
    if (Math.hypot(bx - d.x * q, bz - d.z * q) > 12 * m.K.sc) continue;
    for (const h of m.hs) {
      if ((h.sec === 'LA' || h.sec === 'RA') && m.arms[h.sec].off) continue;
      const x = h.w.x - o.x,
        y = h.w.y - o.y,
        z = h.w.z - o.z,
        p = x * d.x + y * d.y + z * d.z;
      if (p < -h.r || p > t + h.r) continue;
      const c = x * x + y * y + z * z - p * p,
        r = h.r * (foe ? 1.12 : 1);
      if (c > r * r) continue;
      const e = Math.max(0, p - Math.sqrt(r * r - c));
      if (e < t) {
        t = e;
        b = { m, h };
      }
    }
  }
  return b && { t, ...b };
};

// what a shot meets, given what `cast` found. Water stops nothing at once: a shot carries on under it for
// a while, so a mech standing in the harbour can still be hit, only more softly
const struck = (o, d, h, owner) => {
  // a flat shot goes a long way under before it gets to a leg, so only the bed, land or a wall stops it
  const q = vsMech(o, d, h.hit?.water ? cast(o, d, h.t + WATER.reach, true).t : h.t, owner);
  if (q) q.wet = o.y + d.y * q.t < 0;
  return q;
};
// water carries a blast much better than air does
const waterBlast = (p, dmg, owner) => {
  if (!inWater(p)) return;
  snd.deep(p);
  for (const m of mechs) {
    if (!m.alive || (owner === game.me) === (m === game.me) || m.p.y > WATER.depth) continue;
    const d = Math.hypot(m.p.x - p.x, m.p.z - p.z);
    if (d > WATER.blast) continue;
    hurt(m, ['LL', 'RL', 'LL', 'RL', 'CT'][(Math.random() * 5) | 0], dmg * (1 - d / WATER.blast));
    if (owner === game.me) S.hit = 0.2;
  }
};

export { bits, dolls, hurt, paintDoll, struck, vsMech, waterBlast };
