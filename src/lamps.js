// A camp in the dark. Its guards see well near a lamp and badly away from one, and the lamps can be broken.
import { dice } from './core.js';
import { LAMPS } from './balance.js';
import { MAP } from './maps.js';
import { S, foes, game, note, ours, title } from './state.js';
import { U } from './ink.js';
import { terrain } from './geography.js';
import { clearTrees } from './trees.js';
import { boom, fling, STEEL } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { approach, place, send } from './waves.js';
import { muster } from './squad.js';
import { mission } from './missions.js';
import { openGround } from './search.js';
import { lamp } from './still.js';

let Q = null;
const lit = () => Q.lamps.filter(m => m.alive);
const by = (m, l) => l.p.distanceTo(m.p) < LAMPS.shine;
// how well they see somebody: it is who stands in the light that counts
const eyes = o => (Q && lit().some(l => by(o, l)) ? LAMPS.lit : LAMPS.dark);
const begin = () => {
  const [cx, cz] = MAP.fort,
    turn = dice() * 6.283;
  Q = { at: [cx, cz], lamps: [], seen: 0, alarm: false };
  const groups = mission().guards ?? LAMPS.guards;
  groups.forEach((g, i) => {
    const a = turn + (i * 6.283) / groups.length,
      [x, z] = openGround(cx + Math.sin(a) * LAMPS.wide, cz + Math.cos(a) * LAMPS.wide),
      m = lamp(LAMPS.hp);
    clearTrees(x, z, 26);
    m.p.set(x, terrain(x, z), z);
    m.g = m.p.y;
    m.yaw = m.ty = a;
    m.pose();
    Q.lamps.push(m);
    // the ground round it, as bright as the guards need
    U.uPool.value[i]?.set(x, m.p.y + 14, z, LAMPS.pool);
    const { f, armour } = muster(g);
    f.forEach((k, n) => {
      const b = a + n * 2.1,
        e = send(k, x + Math.sin(b) * LAMPS.near, z + Math.cos(b) * LAMPS.near, armour);
      place(e, e.p.x, e.p.z);
      e.ai.home = [e.p.x, e.p.z];
      [e.ai.kx, e.ai.kz] = e.ai.home;
      e.ai.eyes = eyes;
    });
  });
  title('Lights out', 'Put out their lamps');
  say('ctl', 'Quiet now. Put their lamps oot, and they cannae see ye.', 2, 'lamps', 1, 12);
};
const alarm = () => {
  Q.alarm = true;
  const n = lit().length;
  snd.horn();
  note('They have seen you');
  for (const m of foes()) if (m.ai && !m.still) m.ai.home = null;
  if (!n) return;
  say('ctl', "They've seen ye! Here come the rest!", 3, 'alarm', 1);
  for (const g of (mission().more ?? LAMPS.more).slice(0, n)) {
    const { x, z } = approach(1),
      { f, armour } = muster(g);
    f.forEach((k, i) => {
      const e = send(k, x + i * 22, z, armour);
      e.ai.eyes = eyes;
    });
  }
};
const lampsStep = dt => {
  if (!Q) begin();
  for (const m of Q.lamps) {
    if (m.alive || m.told) continue;
    m.told = true;
    U.uPool.value[Q.lamps.indexOf(m)]?.setW(0);
    // the bulbs go out with it
    m.torso.traverse(o => {
      if (o.material === m.bulb) o.visible = false;
    });
    boom(m.hs[2].w, 1.4);
    fling(m.hs[2].w, 18, 14, 0.3, STEEL, 0.6);
    const n = lit().length;
    note(n ? `Lamp out. ${n} still lit` : 'It is dark now');
    say(
      'ctl',
      n ? "That's a lamp oot." : "That's the last lamp. Away ye come, quiet as ye like.",
      2,
      'lamp',
      1,
    );
  }
  if (S.fin) return;
  if (!Q.alarm) {
    const seen = foes().some(m => !m.still && m.ai?.see && m.ai.foe && ours(m.ai.foe));
    Q.seen = Math.max(0, Q.seen + (seen ? dt : -dt * 0.4));
    if (Q.seen > LAMPS.nerve) alarm();
  }
  if (lit().length) return;
  const far = Math.hypot(game.pos.x - Q.at[0], game.pos.z - Q.at[1]);
  if (far > LAMPS.away || !foes().length) {
    S.won = true;
    S.fin = 2.6;
  }
};
const clearLamps = () => {
  for (const v of U.uPool.value) v.setW(0);
  Q = null;
};
const lampsWords = left => {
  if (!Q) return null;
  const n = lit().length,
    away = Math.max(0, LAMPS.away - Math.hypot(game.pos.x - Q.at[0], game.pos.z - Q.at[1])),
    many = left.filter(m => !m.still).length;
  return [
    n ? `Lamps: ${n} of ${Q.lamps.length} still lit` : `Get away: ${Math.round(away)} m`,
    Q.alarm
      ? `They know you are here. ${many} about`
      : Q.seen > 0.5
        ? 'Somebody has seen something'
        : 'Nobody has seen you',
  ];
};
const lampsAims = () => {
  if (!Q) return [];
  const all = Q.lamps.length,
    n = all - lit().length;
  return [
    [`Break the lamps: ${n} of ${all}`, n === all ? 'done' : 'now'],
    ['Get away, or leave nobody on guard', n === all ? 'now' : 'next'],
    ['Don’t raise the alarm', Q.alarm ? 'lost' : 'keep', 'also'],
  ];
};
const lampsGoal = () => {
  if (!Q) return null;
  const l = lit().sort((a, b) => a.p.distanceTo(game.pos) - b.p.distanceTo(game.pos))[0];
  return l ? (l.p.distanceTo(game.pos) > 130 ? [l.p.x, l.p.z] : null) : MAP.start;
};

export { lampsAims, clearLamps, lampsGoal, lampsStep, lampsWords };
