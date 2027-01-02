// The last raider standing, badly hurt, may give up. It shuts down and kneels under a pale flag, and the fight waits for
// your answer: take the mech as it stands, or let them walk. Shooting is an answer as well, and word gets round. So that
// nobody does it by accident, your guns are safe until you let go of the trigger, aim at them and hold it down, and until
// then nothing else hurts them either. What a campaign makes of it is in company.js. The numbers are MERCY in balance.js.
import * as T from 'three';
import { V, dice, ri } from './core.js';
import { MERCY } from './balance.js';
import { G1, S, foes, game, mechs, note, ours } from './state.js';
import { C, ink } from './ink.js';
import { surf, boxG } from './geometry.js';
import { free } from './mechs.js';
import { hulk } from './litter.js';
import { drowned, terrain } from './geography.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { hail } from './rivals.js';
import { job } from './missions.js';
import { keyName } from './keys.js';

const SAYS = [
  'That’s it, I’m done. Don’t shoot, I’m powering down.',
  'Enough. There’s nothing left to shoot with. You can have it, just let me climb down.',
  'Stop, stop. I’m not dying for a day’s pay. She’s yours if you want her.',
  'I’m on my own out here, aren’t I? All right. I give up.',
];
// whoever is waiting to hear, `t`: seconds left. gone: who was let go and is on the way out. took, freed, shot: how it
// went with each so far. down: the trigger was, a moment ago. on: who you were aiming at when you pulled it. held: for
// how many seconds since
const fresh = () => ({ m: null, t: 0, gone: [], took: [], freed: 0, shot: 0, down: true, on: null, held: 0 });
let Q = fresh();
const deeds = () => ({ took: Q.took, freed: Q.freed, shot: Q.shot });
const sum = o => Object.values(o).reduce((a, b) => a + b, 0),
  left = m => Math.min(sum(m.hp) / sum(m.max), m.hp.CT / m.max.CT),
  far = m => Math.hypot(m.p.x - game.pos.x, m.p.z - game.pos.z);
// somebody is waiting for an answer, and whether you are near enough to take the mech
const waiting = () => !!Q.m,
  asked = () => waiting() && S.mode === 'play' && !S.dead;

/* ---------- giving up ---------- */
const plain = m =>
  !(m.boss || m.K.fixed || m.ship || m.still || m.rival || m.leave || m.air || m.ai?.flee || m.pleaded);
// how likely, given what you did the last time somebody asked
const odds = () => MERCY.chance * (MERCY.word[game.plan?.word ?? 'none'] ?? 1);
let cloth = null;
const flag = m => {
  cloth ??= ['#e9dcb9', '#26282a'].map(c =>
    ink({ c: C(c), id: 0.4, lo: 0.4, hi: 0.92, ink: 0.2, two: 1, flat: 1, mech: 1 }),
  );
  const g = new T.Group(),
    pole = new T.Mesh(boxG, cloth[1]),
    f = new T.Mesh(
      surf(6, 3, (i, j) => V(i * 4, 5 + j * 2.6, Math.sin(i * 5) * 0.35 * i)),
      cloth[0],
    );
  pole.scale.set(0.16, 8, 0.16);
  pole.position.y = 4;
  g.add(pole, f);
  g.position.set(0, 2.6, 0.6);
  m.torso.add(g);
  return g;
};
const yields = m => {
  // in water it stays on its feet, or it would go under
  Object.assign(m, {
    mercy: 'asks',
    still: true,
    spared: true,
    kneel: drowned(m.p.x, m.p.z) ? 0 : MERCY.kneel,
    v: 0,
    turning: 0,
  });
  Object.assign(m.ai, { calm: 1e9, see: false, prey: null });
  m.flag = flag(m);
  Q.m = m;
  Q.t = MERCY.time;
  // a trigger that is down already has to come up first
  Object.assign(Q, { down: true, on: null, held: 0 });
  if (S.order.tgt === m) S.order.tgt = null;
  hail(
    { id: 'raider', n: `${m.K.name} pilot`, p: { n: 'A guard', foe: 1 }, lines: { yields: ri(SAYS) } },
    'yields',
  );
  note(`The ${m.K.name} has given up. Your guns are safe`);
  snd.truce();
  say('ctl', "Hold yer fire, lad. That one's had enough.", 2, 'mercy', 20, 6);
};
const down = m => {
  m.torso.remove(m.flag);
  m.flag = null;
};
const away = m => {
  free(m);
  const i = mechs.indexOf(m);
  if (i >= 0) mechs.splice(i, 1);
  if (S.tgt === m) S.tgt = null;
};

/* ---------- your answer ---------- */
const take = () => {
  const { m } = Q;
  if (!asked()) return false;
  if (far(m) > MERCY.near) return (note(`Too far off. Get within ${MERCY.near} m of it`), false);
  const share = Object.fromEntries(Object.keys(m.hp).map(s => [s, Math.max(0, m.hp[s] / m.max[s])])),
    w = { kind: m.kind, sl: { ...m.sl }, hp: { ...m.hp }, cm: m.cm, mod: m.mod, head: true };
  Q.took.push({ kind: m.kind, hp: share });
  Q.m = null;
  // its parts can be had like those of any wreck, and it was beaten like anybody else
  S.wrecks.push(w);
  G1.kills++;
  // it stays there on its knees, under its flag, and costs next to nothing
  m.alive = false;
  m.felled = true;
  hulk(m);
  away(m);
  snd.order();
  note(`The ${m.K.name} is yours`);
  return true;
};
const letGo = () => {
  const { m } = Q;
  if (!asked()) return false;
  Q.m = null;
  Q.freed++;
  down(m);
  Object.assign(m, { mercy: 'free', still: false, kneel: 0, t0: game.time, bonus: MERCY.run });
  Object.assign(m.ai, { flee: true, home: null, path: null });
  Q.gone.push(m);
  note(`You let the ${m.K.name} go`);
  return true;
};
const shot = m => {
  if (m.flag) down(m);
  if (!m.downBy || !ours(m.downBy)) return;
  Q.shot++;
  note('You shot somebody who had given up. Word will get round');
};

/* ---------- the safety on your guns ---------- */
// while somebody kneels and nobody else is left to fight, your guns don't fire
const safe = () => !!Q.m?.spared && !foes().length;
// `pulled`: one of your triggers is down. at: who is in your sights. True when your guns may fire
const trigger = (dt, pulled, at) => {
  const press = pulled && !Q.down,
    aimed = at?.spared ? at : null;
  Q.down = pulled;
  if (!pulled) {
    // what it said about holding on goes with it
    if (Q.held > 0) game.noteTime = Math.min(game.noteTime, 0.01);
    Q.on = null;
    Q.held = 0;
    return !safe();
  }
  if (press) {
    Q.on = aimed;
    if (aimed) note('Keep holding to shoot somebody who has given up');
    else if (safe()) note('Your guns are safe: somebody has given up');
  }
  if (!Q.on) return !safe();
  // it runs back when your aim slips
  Q.held = aimed === Q.on ? Q.held + dt : Math.max(0, Q.held - dt * 2);
  if (Q.held >= MERCY.hold) {
    Q.on.spared = false;
    Q.on = null;
    Q.held = 0;
  }
  return !safe();
};
// for the crosshair: how much of the hold is done
const meant = () => Q.held / MERCY.hold;
const mercyStep = dt => {
  for (const m of [...Q.gone]) {
    if (m.alive) {
      const d = far(m),
        t = game.time - m.t0;
      if (d < MERCY.gone && t < MERCY.walk) continue;
      away(m);
    } else {
      // after all that
      Q.freed--;
      shot(m);
    }
    Q.gone.splice(Q.gone.indexOf(m), 1);
  }
  const { m } = Q;
  if (m) {
    if (!m.alive) {
      Q.m = null;
      return shot(m);
    }
    // nobody stands in the air, whatever was shot away under it
    m.p.y = Math.max(m.p.y - 9 * dt, m.g ?? terrain(m.p.x, m.p.z));
    if ((Q.t -= dt) <= 0) return void letGo();
    if (game.noteTime <= 0)
      note(
        far(m) > MERCY.near
          ? `Walk up to it to take it, or ${keyName('KeyI')} to let them go: ${Math.ceil(Q.t)}`
          : `${keyName('KeyY')} to take the mech, ${keyName('KeyI')} to let them go: ${Math.ceil(Q.t)}`,
      );
    return;
  }
  if (S.fin || S.dead || !MERCY.jobs.includes(job()) || game.plan?.mock) return;
  const l = foes();
  if (l.length !== 1 || !plain(l[0]) || left(l[0]) > MERCY.under) return;
  l[0].pleaded = true;
  if (dice() < odds()) yields(l[0]);
};
const clearMercy = () => {
  Q = fresh();
};
const mercyGoal = () => (Q.m && far(Q.m) > MERCY.near ? [Q.m.p.x, Q.m.p.z] : null),
  mercyAims = () => [
    ...(Q.m ? [[`Take the ${Q.m.K.name}, or let them go: ${Math.ceil(Q.t)}\u00a0s`, 'now', 'also']] : []),
    ...Q.took.map(q => [`Take a mech that gave up`, 'done', 'also']).slice(0, 1),
  ],
  mercyMap = (mc, X, Y) => {
    if (!Q.m) return;
    mc.lineWidth = 4;
    mc.strokeStyle = '#4c7657';
    mc.beginPath();
    mc.arc(X(Q.m.p.x), Y(Q.m.p.z), 10, 0, 7);
    mc.stroke();
  },
  // one more line for the end of a fight
  mercyTale = () =>
    [
      Q.took.length &&
        (Q.took.length > 1
          ? `${Q.took.length} gave up, and you have their mechs.`
          : 'One gave up, and you have the mech.'),
      Q.freed && (Q.freed > 1 ? `You let ${Q.freed} go.` : 'You let one go.'),
      Q.shot && 'You shot somebody who had given up.',
    ]
      .filter(Boolean)
      .join(' ');
addEventListener('keydown', e => {
  if (game.paused || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !asked()) return;
  if (e.code === 'KeyY') take();
  if (e.code === 'KeyI') letGo();
});

export {
  asked,
  clearMercy,
  deeds,
  letGo,
  meant,
  mercyAims,
  mercyGoal,
  mercyMap,
  mercyStep,
  mercyTale,
  safe,
  take,
  trigger,
  waiting,
  yields,
};
