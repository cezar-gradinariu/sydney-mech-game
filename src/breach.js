// Through the wire: over the mines and under the guns, break three things behind the enemy's line before their reserves
// come, and get to the flag beyond it. Some jobs send you after the guns themselves.
import * as T from 'three';
import { BREACH, SHELL } from './balance.js';
import { S, foes, game, note, title } from './state.js';
import { scene } from './ink.js';
import { terrain } from './geography.js';
import { clearTrees } from './trees.js';
import { STEEL, boom, fling } from './effects.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { flagOn, mHome, mRing } from './fort.js';
import { approach, place, send } from './waves.js';
import { muster, strength } from './squad.js';
import { mission } from './missions.js';
import { openGround } from './search.js';
import { lay } from './mines.js';
import { gunStep } from './shells.js';
import { dump, howitzer, mast, post } from './still.js';
import { V } from './core.js';

const MAKE = { mast, dump, post };
let Q = null;
const after = () => (mission().aim === 'guns' ? Q.guns : Q.marks),
  standing = l => l.filter(m => m.alive),
  left = () => Math.hypot(game.pos.x - Q.at[0], game.pos.z - Q.at[1]),
  // on the way out already
  homeward = () => !!Q?.flag;
const stand = (m, [x, z], yaw) => {
  m.p.set(x, terrain(x, z), z);
  m.g = m.p.y;
  m.yaw = m.ty = yaw;
  m.pose();
};
// somebody who stays by a place until they see you
const watch = (line, x, z, near) => {
  const { f, armour } = muster(line),
    turn = Math.random() * 6.283;
  f.forEach((k, i) => {
    const a = turn + i * 2.1,
      e = send(k, x + Math.sin(a) * near, z + Math.cos(a) * near, armour);
    place(e, e.p.x, e.p.z);
    e.ai.home = [e.p.x, e.p.z];
    [e.ai.kx, e.ai.kz] = e.ai.home;
  });
};
const begin = () => {
  const M = mission(),
    k = 1 + (strength() - 1) * SHELL.each,
    guards = M.guards ?? BREACH.guards,
    only = M.aim === 'guns';
  Q = { marks: [], guns: [], clock: M.clock ?? BREACH.clock, next: 0, n: 0, late: false, hold: BREACH.hold };
  if (!only)
    for (const [kind, x, z] of BREACH.targets) {
      const m = MAKE[kind](BREACH.hp[kind] * k),
        at = openGround(x, z);
      clearTrees(...at, 26);
      stand(m, at, Math.random() - 0.5);
      Q.marks.push(m);
    }
  BREACH.guns.slice(0, M.guns ?? 9).forEach(([x, z], i) => {
    const m = howitzer(SHELL.hp * k),
      at = openGround(x, z);
    clearTrees(...at, 34);
    stand(m, at, Math.PI);
    m.next = SHELL.first + (i * SHELL.every) / BREACH.guns.length;
    Q.guns.push(m);
    const { n, from, to } = BREACH.ring;
    // the way in is from behind
    for (let j = 0; j < n; j++) {
      const a = -1.9 + (j / (n - 1)) * 3.8,
        r = from + ((j * 0.618) % 1) * (to - from);
      lay(at[0] + Math.sin(a) * r, at[1] + Math.cos(a) * r, true);
    }
  });
  (M.pickets ?? BREACH.pickets).forEach((g, i) => watch(g, i % 2 ? 260 : -300, i > 1 ? 60 : 400, 30));
  [...Q.marks, ...Q.guns].forEach((m, i) => guards[i] && watch(guards[i], m.p.x, m.p.z, BREACH.near));
  title('<span lang="ja">突破</span>', only ? 'Silence the guns' : 'Break through, and break three things');
  snd.horn();
  say(
    'ctl',
    only
      ? "Silence those guns, lad. They're up on the ridge."
      : 'Get through their line, lad. Three targets, and be quick aboot it.',
    2,
    'breach',
    1,
    12,
  );
};
const fall = (m, big) => {
  m.told = true;
  const p = V(m.p.x, m.p.y + 5, m.p.z);
  boom(p, big ? 5 : 3);
  fling(p, 26, 26, 0.7, STEEL, 0.5);
  snd.boom(p, 1.8);
  game.quake = Math.max(game.quake, (big ? 1.6 : 0.9) * Math.exp(-m.p.distanceTo(game.pos) / 160));
};
// a green flag and a ring to stand in, wherever a mission ends with a ramp
const raise = (at, zone) => {
  const mark = new T.Group(),
    ring = new T.Mesh(new T.RingGeometry(zone - 1.6, zone, 48, 1).rotateX(-Math.PI / 2), mRing),
    mastG = flagOn(mHome, 16);
  mastG.position.x = zone;
  mark.add(ring, mastG);
  clearTrees(...at, zone + 8);
  mark.position.set(at[0], terrain(...at) + 0.9, at[1]);
  scene.add(mark);
  return mark;
};
const openWay = () => {
  Q.at = openGround(...BREACH.out);
  Q.flag = raise(Q.at, BREACH.zone);
  Q.spare = Q.late ? 0 : Q.clock;
  title('<span lang="ja">離脱</span>', 'Get to the green flag');
  snd.horn();
  say('ctl', "That's the lot. Now get tae the green flag.", 3, 'out', 1);
};
const reserves = dt => {
  if ((Q.next -= dt) > 0) return;
  Q.next = BREACH.every;
  if (foes().filter(m => !m.still && !m.ai?.home).length >= BREACH.most) return void (Q.next = 5);
  const l = mission().spare ?? BREACH.spare,
    { x, z } = approach(0.9),
    { f, armour } = muster(l[Math.min(Q.n++, l.length - 1)]);
  f.forEach((k, i) => send(k, x + i * 24, z, armour));
  snd.horn();
};
const breachStep = dt => {
  if (!Q) begin();
  for (const g of standing(Q.guns)) gunStep(g, dt);
  for (const m of [...Q.marks, ...Q.guns]) {
    if (m.alive || m.told) continue;
    fall(m, m.kind !== 'mast');
    const gun = m.kind === 'howitzer',
      n = standing(after()).length,
      goal = after().includes(m);
    note(
      goal && n
        ? `${m.K.name} destroyed. ${n} to go`
        : `${m.K.name} destroyed${gun && !goal ? `. ${standing(Q.guns).length} still firing` : ''}`,
    );
    if (n || !goal) say('ctl', gun ? "That's a gun silenced." : "That's a target gone.", 2, 'target', 1);
  }
  if (S.fin) return;
  if (!Q.flag) {
    if (!standing(after()).length) openWay();
    else if (!Q.late && (Q.clock -= dt) <= 0) {
      Q.late = true;
      note('Their reserves are here');
      say('ctl', "Here come their reserves. Time's up, lad.", 3, 'late', 1);
    }
  }
  if (Q.late) reserves(dt);
  if (!Q.flag || left() > BREACH.zone || game.me.air) return;
  Q.hold -= dt;
  if (game.noteTime <= 0) note(`Ramp up in ${Math.ceil(Math.max(0, Q.hold))}`);
  if (Q.hold <= 0) {
    S.won = true;
    S.fin = 2;
  }
};
const clearBreach = () => {
  if (Q?.flag) scene.remove(Q.flag);
  Q = null;
};
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const breachWords = alive => {
  if (!Q) return null;
  const l = after(),
    guns = standing(Q.guns).length,
    many = alive.filter(m => !m.still).length;
  return [
    Q.flag
      ? left() > BREACH.zone
        ? `Way out: ${Math.round(left())} m`
        : `Hold on: ${Math.ceil(Math.max(0, Q.hold))} seconds`
      : `${mission().aim === 'guns' ? 'Guns' : 'Targets'}: ${l.length - standing(l).length} of ${l.length}. ${Q.late ? 'Their reserves are here' : `Reserves in ${time(Q.clock)}`}`,
    `${guns ? `${guns} ${guns > 1 ? 'guns' : 'gun'} firing` : 'Guns silent'}, ${many} hostile${many === 1 ? '' : 's'} about`,
  ];
};
const breachAims = () => {
  if (!Q) return [];
  const hunt = mission().aim === 'guns',
    quiet = Q.guns.length - standing(Q.guns).length,
    there = Q.flag && left() <= BREACH.zone,
    guns = [
      `Silence the great guns: ${quiet} of ${Q.guns.length}`,
      quiet === Q.guns.length ? 'done' : 'now',
      hunt ? undefined : 'also',
    ];
  return [
    ...(hunt
      ? [guns]
      : Q.marks.map(m => [`Destroy the ${m.K.name.toLowerCase()}`, m.alive ? 'now' : 'done'])),
    ['Get to the green flag', there ? 'done' : Q.flag ? 'now' : 'next'],
    [`Wait for the ramp${Q.hold > 0 ? `: ${Math.ceil(Q.hold)} s` : ''}`, there ? 'now' : 'next'],
    [
      Q.flag || Q.late ? 'Beat their reserves to it' : `Beat their reserves to it: ${time(Q.clock)}`,
      Q.late ? 'lost' : Q.flag ? 'done' : 'now',
      'also',
    ],
    ...(hunt || !Q.guns.length ? [] : [guns]),
  ];
};
const breachGoal = () => {
  if (!Q) return null;
  if (Q.flag) return left() > BREACH.zone ? Q.at : null;
  const m = standing(after()).sort((a, b) => a.p.distanceTo(game.pos) - b.p.distanceTo(game.pos))[0];
  return m && m.p.distanceTo(game.pos) > 110 ? [m.p.x, m.p.z] : null;
};
// everybody knows where the guns are. You can hear them
const breachMap = (mc, X, Y, cx, cy) => {
  if (!Q) return;
  mc.lineWidth = 4;
  if (Q.flag) {
    mc.strokeStyle = '#4c7657';
    mc.beginPath();
    mc.arc(cx(Q.at[0]), cy(Q.at[1]), 10, 0, 7);
    mc.stroke();
  }
  mc.strokeStyle = '#cf4d76';
  for (const m of standing([...Q.marks, ...Q.guns])) {
    const x = cx(m.p.x),
      y = cy(m.p.z);
    mc.beginPath();
    if (m.kind === 'howitzer') {
      mc.moveTo(x - 8, y - 8);
      mc.lineTo(x + 8, y + 8);
      mc.moveTo(x + 8, y - 8);
      mc.lineTo(x - 8, y + 8);
    } else mc.rect(x - 8, y - 8, 16, 16);
    mc.stroke();
  }
};
const breachTale = () => {
  if (!Q) return '';
  const n = Q.guns.length - standing(Q.guns).length;
  return `${n} of ${Q.guns.length} guns silenced${Q.spare > 0 ? `, and ${time(Q.spare)} to spare` : ''}.`;
};

export {
  breachAims,
  breachGoal,
  breachMap,
  breachStep,
  breachTale,
  breachWords,
  clearBreach,
  homeward,
  raise,
  stand,
};
