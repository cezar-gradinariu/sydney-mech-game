// The job in the hills: three lamps to put out, for a client who won't be named. Two stand by themselves. The third
// hangs over a door. Nobody explains anything, here or on the page: whoever sees where they are can walk to that door
// and stand there. Then the guards are on your side, and those who came to finish it aren't. The numbers are RAID in
// balance.js, and the hall is in hall.js.
import { dice } from './core.js';
import { LAMPS, RAID } from './balance.js';
import { MAP } from './maps.js';
import { S, foes, game, note, ours, title } from './state.js';
import { U } from './ink.js';
import { terrain } from './geography.js';
import { clearTrees } from './trees.js';
import { boom, fling, STEEL } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { place, send } from './waves.js';
import { muster, strength } from './squad.js';
import { mission } from './missions.js';
import { openGround } from './search.js';
import { bulb, lamp } from './still.js';
import { hall } from './hall.js';
import { guardHall } from './props.js';
import { moment, repaint } from './rivals.js';

// lamps, and the last of them is the one over the door. guards: the town's. come: whoever was sent after you
let Q = null;
const lit = () => Q.lamps.filter(m => m.alive),
  out = () => Q.lamps.length - lit().length,
  door = () => Math.hypot(game.pos.x - hall.door[0], game.pos.z - hall.door[1]),
  eyes = o => (Q && !Q.turned && !lit().some(l => o.p.distanceTo(l.p) < LAMPS.shine) ? LAMPS.dark : 1);
const begin = () => {
  const [hx, hz] = MAP.huts;
  Q = { lamps: [], guards: [], come: [], sent: 0, next: 0, near: 0, stand: 0, turned: false };
  RAID.lamps.forEach(([dx, dz]) => {
    const [x, z] = openGround(hx + dx, hz + dz),
      m = lamp(RAID.hp);
    clearTrees(x, z, 26);
    m.p.set(x, terrain(x, z), z);
    m.g = m.p.y;
    m.yaw = m.ty = dice() * 6;
    m.pose();
    Q.lamps.push(m);
  });
  Q.lamps.push(bulb(RAID.hp, hall.bulb));
  // so that the door can be seen from the street
  clearTrees(...hall.door, 26);
  Q.lamps.forEach((m, i) => U.uPool.value[i]?.set(m.p.x, terrain(m.p.x, m.p.z) + 14, m.p.z, LAMPS.pool));
  (mission().guards ?? LAMPS.guards).forEach((g, i) => {
    const l = Q.lamps[i % Q.lamps.length],
      { f, armour } = muster(g);
    f.forEach((k, n) => {
      const a = 3.6 + n * 1.9,
        e = send(k, l.p.x + Math.sin(a) * RAID.post, l.p.z + Math.cos(a) * RAID.post, armour);
      place(e, e.p.x, e.p.z);
      [e.ai.kx, e.ai.kz] = e.ai.home = [e.p.x, e.p.z];
      Object.assign(e.ai, { eyes, skill: RAID.blind });
      Q.guards.push(e);
    });
  });
  title('Lights out', 'Put out their lamps');
  say('ctl', 'Quiet now. Put their lamps oot, and they cannae see ye.', 2, 'lamps', 1, 12);
};
// down the street behind you, the way you came in
const come = (line, calm) => {
  const { f, armour } = muster(line),
    [hx, hz] = MAP.huts;
  f.forEach((k, i) => {
    const e = send(k, hx - (calm ? 60 : RAID.far), hz + 43 + (i - (f.length - 1) / 2) * 24, armour);
    Q.come.push(e);
    if (calm) Object.assign(e.ai, { calm: 1e9 });
    // some of them have only come for the hall
    if (calm || i < Math.ceil((f.length * RAID.share) / strength() ** 0.5)) e.ai.prey = () => [hall.aim];
  });
};
const turn = () => {
  Q.turned = true;
  S.tally = { ...S.tally, atDoor: 1 };
  guardHall(RAID.hall);
  // they know who you are now
  for (const m of Q.guards) {
    if (!m.alive) continue;
    m.town = true;
    repaint(m, true);
    Object.assign(m.ai, {
      eyes: null,
      foe: null,
      see: false,
      mem: 0,
      home: [hall.x - 34 - dice() * 20, hall.z + (dice() - 0.5) * 60],
    });
  }
  for (const m of lit()) m.town = true;
  if (S.tgt && ours(S.tgt)) S.tgt = null;
  title('The hall door', 'You know this place');
  moment('door');
  Q.next = RAID.gap * 1.6;
};
const raidStep = dt => {
  if (!Q) begin();
  for (const m of Q.lamps) {
    if (m.alive || m.told) continue;
    m.told = true;
    U.uPool.value[Q.lamps.indexOf(m)]?.setW(0);
    m.torso.traverse(o => {
      if (o.material === m.bulb) o.visible = false;
    });
    if (m === Q.lamps.at(-1)) hall.lamp.visible = false;
    boom(m.hs.at(-1).w, 1.4);
    fling(m.hs.at(-1).w, 18, 14, 0.3, STEEL, 0.6);
    if (Q.turned) continue;
    const n = lit().length;
    note(n ? `Lamp out. ${n} still lit` : 'It is dark now');
    moment(`lamp:${out()}`);
  }
  if (!Q.turned && Q.guards.some(m => !m.alive)) moment('guard');
  if (S.fin) return;
  if (Q.turned) return stand(dt);
  if (!lit().length) {
    // it is done, and somebody else walks past you to do the rest
    moment('dark');
    come((mission().relief ?? LAMPS.more)[0], true);
    guardHall(RAID.hall * 0.3);
    S.won = true;
    S.fin = RAID.last;
    return;
  }
  if (!Q.lamps.at(-1).alive) return;
  if (door() < RAID.sight && (Q.near += dt) > RAID.near) moment('near');
  Q.stand = door() < RAID.door && !game.me.air && Math.abs(game.me.v) < 3 ? Q.stand + dt : 0;
  if (Q.stand > RAID.stand) turn();
};
const stand = dt => {
  if (hall.dead) {
    S.tally = { ...S.tally, burnt: 1 };
    S.failed = true;
    S.fin = 5;
    note('The hall is burning');
    return;
  }
  const l = mission().relief ?? LAMPS.more;
  if (Q.come.some(m => m.alive)) return;
  if (Q.sent === l.length) {
    S.how = 'turned';
    S.won = true;
    S.fin = 3;
    note('Nobody else is coming');
    return;
  }
  if ((Q.next -= dt) > 0) return;
  Q.next = RAID.gap;
  come(l[Q.sent++]);
  snd.horn();
  note('Unmarked machines, coming up the street');
  moment('relief');
};
const clearRaid = () => {
  if (!Q) return;
  for (const v of U.uPool.value) v.setW(0);
  Q = null;
};
const raidWords = () => {
  if (!Q) return null;
  if (Q.turned) {
    const n = Q.come.filter(m => m.alive).length;
    return [
      `The hall: ${Math.ceil((Math.max(0, hall.hp) / hall.full) * 100)}% standing`,
      n ? `${n} unmarked ${n === 1 ? 'machine' : 'machines'}` : 'More on their way',
    ];
  }
  const n = foes().filter(m => !m.still).length;
  return [`Lamps: ${lit().length} of ${Q.lamps.length} still lit`, n ? `${n} on guard` : 'Nobody on guard'];
};
const raidAims = () => {
  if (!Q) return [];
  if (Q.turned)
    return [
      ['Keep the hall standing', hall.dead ? 'lost' : 'keep'],
      [
        'Send whoever comes home again',
        Q.sent === (mission().relief ?? LAMPS.more).length && !Q.come.some(m => m.alive) ? 'done' : 'now',
      ],
    ];
  const n = out();
  return [[`Break the lamps: ${n} of ${Q.lamps.length}`, n === Q.lamps.length ? 'done' : 'now']];
};
const raidGoal = () => {
  if (!Q || Q.turned) return null;
  const l = lit().sort((a, b) => a.p.distanceTo(game.pos) - b.p.distanceTo(game.pos))[0];
  return l && l.p.distanceTo(game.pos) > 130 ? [l.p.x, l.p.z] : null;
};
// the hall, once it is yours to keep
const raidMap = (mc, X, Y, cx, cy) => {
  if (!Q?.turned) return;
  mc.fillStyle = hall.hp < hall.full * 0.6 ? '#cf4d76' : '#4c7657';
  mc.fillRect(cx(hall.x) - 9, cy(hall.z) - 12, 18, 24);
};

export { clearRaid, raidAims, raidGoal, raidMap, raidStep, raidWords };
