// The armoured train on the Nullarbor. An engine nothing much gets through to while it pulls wagons, guns on some of
// them and mechs in others. Break a wagon and everything behind it is left standing. The numbers are RAILS in
// balance.js.
import { R1, lerp, dice } from './core.js';
import { RAILS } from './balance.js';
import { S, game, mechs, note, title } from './state.js';
import { terrain } from './geography.js';
import { boom, emit, soot } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { send, wakeUp } from './waves.js';
import { muster, strength } from './squad.js';
import { moment } from './rivals.js';
import { mission } from './missions.js';
import { mkTurret, pose } from './mechs.js';
import { engine, van } from './still.js';
import { LINES, runOver } from './plain.js';

// way: 1 going east. x: where the engine is. on: what it still pulls, from the front. loose: what it has lost
let Q = null;
const set = (m, x, z, way) => {
  m.p.set(x, terrain(x, z) + 0.9, z);
  m.g = m.p.y;
  m.yaw = m.ty = way > 0 ? -Math.PI / 2 : Math.PI / 2;
  const { gun } = m;
  if (!gun?.alive) return;
  gun.p.set(x, m.p.y + m.top, z);
  gun.g = gun.p.y;
  gun.yaw = m.yaw;
};
const behind = i => Q.x - Q.way * RAILS.gap * (i + 1);
const line = () => LINES[Q.way > 0 ? 1 : 0];
const begin = () => {
  const more = 1 + (strength() - 1) * RAILS.each;
  Q = {
    way: dice() < 0.5 ? 1 : -1,
    pass: 1,
    wait: 0,
    v: 0,
    on: [],
    loose: [],
    out: false,
    near: false,
  };
  Q.x = -Q.way * RAILS.from - 50;
  Q.m = engine(RAILS.hp * more);
  Q.m.plate = () => (Q?.on.length ? RAILS.plate : 1);
  for (const k of RAILS.vans) {
    const m = van(RAILS.van * more, !!k);
    m.crew = !k;
    if (k) {
      const g = (m.gun = mkTurret(k));
      for (const s in g.hp) g.hp[s] = g.max[s] *= RAILS.gun;
      g.yaw = g.ty = Q.way > 0 ? -Math.PI / 2 : Math.PI / 2;
      mechs.push(g);
      wakeUp(g);
    }
    Q.on.push(m);
  }
  put();
  for (const m of [Q.m, ...Q.on]) m.pose();
  for (const m of Q.on) if (m.gun) pose(m.gun, 0);
  moment('start');
  title('Armoured train', 'Wreck the engine');
  snd.horn();
  say(
    'ctl',
    "There's a train coming, lad, and it doesn't stop for anybody. Wreck the engine.",
    2,
    'train',
    1,
    12,
  );
};
const put = () => {
  const z = line();
  set(Q.m, Q.x, z, Q.way);
  Q.on.forEach((m, i) => set(m, behind(i), z, Q.way));
};
// a wagon that is finished takes its gun with it, and everything behind it is on its own
const part = i => {
  const lost = Q.on.splice(i),
    [m] = lost;
  if (m.gun?.alive) {
    m.gun.alive = false;
    m.gun.die = 0;
  }
  for (const q of lost) {
    q.roll = Q.v * Q.way;
    Q.loose.push(q);
  }
  const n = lost.length - 1;
  if (!Q.on.length) {
    note('The engine is bare');
    say('ctl', "That's the engine on its own. Hit it with everything!", 2, 'bare', 1);
  } else note(n ? `Wagon broken, and ${n} left behind` : 'Wagon broken');
};
// the doors open
const unload = () => {
  const vans = Q.on.filter(m => m.crew && m.alive);
  if (!vans.length) return;
  const crew = mission().crew ?? RAILS.crew,
    { f, armour } = muster(crew[Math.min(crew.length, Q.pass) - 1]);
  f.forEach((k, i) => {
    const { p } = vans[i % vans.length];
    send(k, p.x, p.z + (game.pos.z > p.z ? 16 : -16), armour);
  });
  note('Mechs off the train');
};
const railsStep = dt => {
  if (!Q) begin();
  const { m } = Q;
  // what broke loose rolls to a stop
  for (const q of Q.loose) {
    if (Math.abs(q.roll) < 0.3) continue;
    q.roll *= Math.exp(-dt * 0.45);
    if (q.p.x * q.roll > 0 && Math.abs(q.p.x) > RAILS.from) q.roll = 0;
    set(q, q.p.x + q.roll * dt, q.p.z, q.roll);
  }
  if (!m.alive) {
    if (Q.v > 0.3) {
      Q.v *= Math.exp(-dt * 0.7);
      Q.x += Q.way * Q.v * dt;
      put();
      if (dice() < dt * 14) emit(soot, m.p.x + R1() * 6, m.p.y + 6, m.p.z + R1() * 2, 2, 8, 2, 3, 2);
    }
    if (S.fin) return;
    boom(m.hs[1].w, 3.4);
    snd.boom(m.p, 1.5);
    S.won = true;
    S.fin = 3;
    return;
  }
  if (S.fin) return;
  const broken = Q.on.findIndex(q => !q.alive);
  if (broken >= 0) part(broken);
  if (Q.wait > 0) {
    if ((Q.wait -= dt) > 0) return;
    note(Q.pass === RAILS.passes ? 'Here it comes, for the last time' : 'It is coming back');
    snd.horn();
  }
  const pull = Q.on.length / RAILS.vans.length;
  Q.v = lerp(Q.v || RAILS.speed, lerp(RAILS.light, RAILS.speed, pull), 1 - Math.exp(-dt * 0.5));
  Q.x += Q.way * Q.v * dt;
  put();
  if (dice() < dt * 9) emit(soot, m.p.x, m.p.y + 9.5, m.p.z, 1, 7, 1.1, 2.4, 1.6);
  for (const o of mechs) runOver(o, Q.x + Q.way * 9, line(), Q.v * Q.way);
  if (!Q.near && Math.abs(Q.x - game.pos.x) < RAILS.drop) {
    Q.near = true;
    snd.horn();
    unload();
  }
  if ((Q.x + 50) * Q.way < RAILS.from + Q.on.length * RAILS.gap) return;
  // off the edge of the paper
  moment(`pass:${Q.pass}`);
  if (Q.pass === RAILS.passes) {
    S.failed = true;
    S.fin = 3;
    return;
  }
  Q.pass++;
  Q.way *= -1;
  Q.x = -Q.way * RAILS.from - 50;
  Q.near = false;
  Q.wait = RAILS.wait;
  Q.v = 0;
  put();
  note(`It got past. ${RAILS.passes - Q.pass + 1} to go`);
};
const clearRails = () => (Q = null);

/* ---------- on the panel ---------- */
const railsWords = left => {
  if (!Q) return null;
  const n = left.filter(m => !m.still && !m.K.fixed).length,
    k = Q.on.length;
  return [
    `Train: pass ${Q.pass} of ${RAILS.passes}, ${k ? `pulling ${k} ${k === 1 ? 'wagon' : 'wagons'}` : 'engine alone'}`,
    n ? `${n} hostile${n > 1 ? 's' : ''} about` : 'Nobody on foot',
  ];
};
const railsAims = () => {
  if (!Q) return [];
  const down = !Q.m.alive;
  return [
    ['Wreck the engine', down ? 'done' : S.failed ? 'lost' : 'now'],
    ['Break the wagon behind it', !Q.on.length ? 'done' : down || S.failed ? 'lost' : 'now', 'also'],
    ['Stop it by the second pass', Q.pass > 2 ? 'lost' : down ? 'done' : 'now', 'also'],
  ];
};
const railsGoal = () =>
  Q?.m.alive && !(Q.wait > 0) && Math.abs(Q.x - game.pos.x) > 150 ? [Q.x, line()] : null;
// where it is, as long as it is on the line
const railsMap = (mc, X, Y, cx, cy) => {
  if (!Q || Q.wait > 0) return;
  mc.fillStyle = '#cf4d76';
  for (const m of [Q.m, ...Q.on, ...Q.loose]) {
    if (!m.alive) continue;
    const x = cx(m.p.x),
      big = m === Q.m ? 8 : 5;
    if (m !== Q.m && Math.abs(x - X(m.p.x)) > 1) continue;
    mc.fillRect(x - big, cy(m.p.z) - big / 1.6, big * 2, big * 1.25);
  }
};
const railsTale = () =>
  !Q
    ? ''
    : Q.m.alive
      ? `The engine had ${Math.ceil((Q.m.hp.CT / Q.m.max.CT) * 100)}% left.`
      : `Stopped on pass ${Q.pass} of ${RAILS.passes}.`;

export { clearRails, railsAims, railsGoal, railsMap, railsStep, railsTale, railsWords };
