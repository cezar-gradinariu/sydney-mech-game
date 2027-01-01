// Two moves that belong to one mech each: the Kangaroo kicks whoever it comes down on, and the Great White rams whoever it
// runs into. No key for either, only how you move. The numbers are KICK and RAM in balance.js.
import { R1, V, clamp, dice, wrap } from './core.js';
import { canJump } from './kit.js';
import { S, game, note, ours } from './state.js';
import { KICK, RAM } from './balance.js';
import { hurt } from './damage.js';
import { hitSolid } from './demolition.js';
import { STEEL, chip, emit, fling, smoke } from './effects.js';
import { before } from './melee.js';
import { snd } from './sound.js';
import { trait } from './traits.js';

const at = V(0, 0, 0),
  legs = m => m.hp.LL > 0 && m.hp.RL > 0;
// what both have in common. goes: the sections it may land on. push: metres somebody as heavy is thrown back
const blow = (m, o, h, { goes, push, reel }, dmg, how) => {
  const on = o.hs.filter(q => goes.includes(q.sec) && !q.head && o.hp[q.sec] > 0),
    q = o.boss || !on.length ? h : on[(dice() * on.length) | 0],
    x = o.p.x - m.p.x,
    z = o.p.z - m.p.z,
    l = Math.hypot(x, z) || 1;
  chip(at.copy(q.w).add({ x: (-x / l) * q.r * 0.8, y: 0, z: (-z / l) * q.r * 0.8 }));
  fling(at, 10, 15, 0.26, STEEL, 0.3);
  snd.pound(m);
  snd.crunch(m.p);
  for (const p of [m, o]) if (p === game.me) game.shake = Math.max(game.shake, 0.7);
  if (m === game.me) S.hit = 0.25;
  if (!o.boss && !o.K.fixed && !o.still && !o.ship) {
    const far = push * clamp(m.K.t / o.K.t, 0.5, 2) * trait(o, 'shove');
    o.shove = { x: (x / l) * far, z: (z / l) * far };
    o.v *= 0.3;
    for (const c in o.cd) o.cd[c] = Math.max(o.cd[c], reel);
  }
  hurt(o, q.sec, dmg * (ours(m) ? 1 : KICK.foe), m, false, how);
};
/* ---------- the kick ---------- */
// every step in the air. On the way down it reaches for whoever is in front, and then it lands on them
const kickStep = m => {
  m.boots = 0;
  if (m.vy >= -KICK.least || m.kicked > game.time || !legs(m)) return;
  if (!before(m, KICK.sees, m.yaw, KICK.over)) return;
  m.boots = 1;
  const near = before(m, KICK.reach, m.yaw);
  if (!near || m.p.y - near.o.p.y > KICK.low) return;
  m.kicked = game.time + KICK.every;
  const hard = clamp(-m.vy / KICK.full, 0, 1);
  blow(m, near.o, near.h, KICK, KICK.dmg * (KICK.soft + (1 - KICK.soft) * hard), 'kick');
  m.v *= 0.3;
  if (m === game.me) note(`Kicked the ${near.o.K.name}`);
};
/* ---------- the ram ---------- */
const fast = m => m.v > m.K.spd * RAM.from && !m.air && !(m.rammed > game.time) && legs(m),
  front = (m, x, z) => Math.abs(wrap(Math.atan2(-x, -z) - m.yaw)) < RAM.arc;
// it touches somebody. True if that was a ram
const ram = (m, o) => {
  const x = o.p.x - m.p.x,
    z = o.p.z - m.p.z;
  if (ours(m) === ours(o) || !fast(m) || !front(m, x, z)) return false;
  const h = o.hs.find(q => q.sec === 'CT') ?? o.hs[0],
    dmg = RAM.dmg * Math.min(1, m.v / m.K.spd) ** 2 * clamp(m.K.t / o.K.t, ...RAM.mass);
  m.rammed = game.time + RAM.every;
  m.v *= 0.35;
  blow(m, o, h, RAM, dmg, 'ram');
  // it feels that itself
  hurt(m, 'CT', dmg * RAM.self, null, false, 'recoil');
  for (let i = 0; i < 10; i++) emit(smoke, m.p.x + R1() * 4, m.p.y + 1, m.p.z + R1() * 4, 8, 3, 1.6, 1, 2);
  if (m === game.me) note(`Rammed the ${o.K.name}`);
  else if (o === game.me) note(`The ${m.K.name} rammed you`);
  return true;
};
// or a wall. A house falls over anyway
const ramWall = (m, s) => {
  if (!fast(m) || !front(m, s.x - m.p.x, s.z - m.p.z)) return;
  m.rammed = game.time + RAM.every;
  hitSolid(s, RAM.dmg * RAM.walls, null, m);
  snd.pound(m);
  if (m === game.me) game.shake = Math.max(game.shake, 0.6);
};
/* ---------- the others ---------- */
// a pilot who has one of these uses it: a place beyond whoever they fight, to run through them or jump at them
const lunge = (m, d) => {
  const A = m.ai,
    Q = m.K.kick ? KICK : m.K.ram ? RAM : null;
  if (!Q || !A.see || !A.foe || A.foe.boss || A.foe.K.fixed || !legs(m)) return null;
  if (!(A.charge > game.time)) {
    if (d < Q.ai.near || d > Q.ai.far || A.charged > game.time || dice() > Q.ai.odds) return null;
    if (m.K.kick && !canJump(m, 0.6)) return null;
    A.charge = game.time + Q.ai.secs;
    A.charged = game.time + Q.ai.every;
    if (m.K.ram && A.foe === game.me) note(`The ${m.K.name} is charging at you. Step aside`);
  }
  const off = Math.abs(wrap(Math.atan2(m.p.x - A.kx, m.p.z - A.kz) - m.yaw));
  // in the air for as long as it takes to come down on them
  if (m.K.kick && !m.air && off < 0.3 && d < KICK.ai.jump) A.jump = KICK.ai.up;
  const k = 1 + RAM.ai.past / Math.max(d, 1);
  return [m.p.x + (A.kx - m.p.x) * k, m.p.z + (A.kz - m.p.z) * k];
};

export { kickStep, lunge, ram, ramWall };
