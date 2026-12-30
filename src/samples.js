// The last one out: a scientist who won't leave her laboratory without her samples. Collect them from the traps along
// the river, fetch her from the tower, and get her to the airship. What becomes of the tanks is up to you.
import { dice } from './core.js';
import { SAMPLES, WET } from './balance.js';
import { MAP } from './maps.js';
import { S, game, note, title } from './state.js';
import { scene } from './ink.js';
import { snd } from './sound.js';
import { say } from './radio.js';
import { approach, place, send } from './waves.js';
import { muster } from './squad.js';
import { moment } from './rivals.js';
import { mission } from './missions.js';
import { openGround } from './search.js';
import { raise } from './breach.js';
import { fetch } from './airship.js';
import { whole } from './jungle.js';

let Q = null;
const far = p => Math.hypot(game.pos.x - p[0], game.pos.z - p[1]),
  door = () => [WET.lab[0] - 84, WET.lab[1] + 38],
  got = () => Q.traps.filter(t => t.k >= 1).length;
const begin = () => {
  Q = { traps: WET.traps.map(at => ({ at, k: 0, flag: raise(at, SAMPLES.reach) })), sent: 0 };
  (mission().guards ?? SAMPLES.guards).forEach((g, i) => {
    const { at } = Q.traps[i % Q.traps.length],
      { f, armour } = muster(g),
      a = dice() * 6.283;
    f.forEach((k, n) => {
      const e = send(
        k,
        at[0] + Math.sin(a + n) * SAMPLES.near,
        at[1] + Math.cos(a + n) * SAMPLES.near,
        armour,
      );
      place(e, e.p.x, e.p.z);
      [e.ai.kx, e.ai.kz] = e.ai.home = [e.p.x, e.p.z];
    });
  });
  moment('start');
  title('The last one out', 'Collect her samples, then fetch her');
  snd.horn();
  say(
    'ctl',
    'Three samples, then the lady herself. And keep yer feet out of the river.',
    2,
    'samples',
    1,
    12,
  );
};
const more = () => {
  const l = mission().more ?? SAMPLES.more,
    { x, z } = approach(1),
    { f, armour } = muster(l[Math.min(Q.sent++, l.length - 1)]);
  f.forEach((k, i) => send(k, x + i * 22, z, armour));
  snd.horn();
};
// stands still in a ring for a while. True once that is done
const hold = (at, t, dt, word) => {
  if (far(at) > SAMPLES.reach || game.me.air || game.me.off > 0) return false;
  t.k = Math.min(1, t.k + dt / SAMPLES.hold);
  if (t.k < 1 && game.noteTime <= 0) note(`${word}: ${Math.floor(t.k * 100)}%`);
  return t.k >= 1;
};
const samplesStep = dt => {
  if (!Q) begin();
  if (S.fin) return;
  for (const t of Q.traps)
    if (t.k < 1 && hold(t.at, t, dt, 'Collecting')) {
      scene.remove(t.flag);
      snd.order();
      const left = Q.traps.length - got();
      moment(`sample:${got()}`);
      note(left ? `Sample aboard. ${left} to go` : 'That is all of them. Fetch her from the tower');
      if (left) continue;
      Q.door = { at: door(), k: 0 };
      Q.door.flag = raise(Q.door.at, SAMPLES.reach);
      more();
    }
  if (Q.door && !Q.out && hold(Q.door.at, Q.door, dt, 'She is on the stairs')) {
    scene.remove(Q.door.flag);
    snd.order();
    // well away from here, on your side of the river
    const a = Math.atan2(MAP.start[0] - WET.lab[0], MAP.start[1] - WET.lab[1]);
    Q.out = openGround(WET.lab[0] + Math.sin(a) * SAMPLES.out, WET.lab[1] + Math.cos(a) * SAMPLES.out);
    Q.flag = raise(Q.out, SAMPLES.reach);
    Q.left = SAMPLES.ramp;
    title('Get out', 'Get her to the green flag');
    moment('aboard');
    say(
      'ctl',
      'Got her. Now, those tanks: break them on the way out, or leave them for somebody with money. Yer choice, lad.',
      3,
      'aboard',
      1,
    );
    more();
  }
  if (!Q.out || far(Q.out) > SAMPLES.reach || game.me.air) return;
  if (!Q.called) {
    Q.called = true;
    fetch(Q.out);
  }
  Q.left -= dt;
  if (game.noteTime <= 0) note(`Hoisted up in ${Math.ceil(Math.max(0, Q.left))}`);
  if (Q.left > 0) return;
  S.won = true;
  S.fin = 1.6;
};
const clearSamples = () => {
  if (!Q) return;
  for (const f of [...Q.traps.map(t => t.flag), Q.door?.flag, Q.flag]) if (f) scene.remove(f);
  Q = null;
};
const samplesGoal = () => {
  if (!Q) return null;
  const p = Q.out ?? Q.door?.at ?? Q.traps.filter(t => t.k < 1).sort((a, b) => far(a.at) - far(b.at))[0]?.at;
  return p && far(p) > SAMPLES.reach ? p : null;
};
const samplesAims = () => {
  if (!Q) return [];
  const n = got(),
    all = n >= Q.traps.length;
  return [
    [`Collect samples from the traps by the river: ${n} of ${Q.traps.length}`, all ? 'done' : 'now'],
    ['Fetch the scientist from the tower', Q.out ? 'done' : all ? 'now' : 'next'],
    [
      `Get her to the green flag${Q.out && Q.left > 0 ? `, and wait ${Math.ceil(Q.left)} s` : ''}`,
      Q.out ? 'now' : 'next',
    ],
    [`Leave the tanks whole for a buyer, or break them: ${whole()} whole`, 'keep', 'also'],
  ];
};
const samplesMap = (mc, X, Y, cx, cy) => {
  if (!Q) return;
  mc.lineWidth = 4;
  mc.strokeStyle = '#4c7657';
  for (const p of [...Q.traps.filter(t => t.k < 1).map(t => t.at), Q.out ?? Q.door?.at]) {
    if (!p) continue;
    mc.beginPath();
    mc.arc(cx(p[0]), cy(p[1]), 10, 0, 7);
    mc.stroke();
  }
};
const samplesWords = left =>
  Q && [
    Q.out
      ? 'Get her to the airship'
      : Q.door
        ? 'Fetch her from the tower'
        : `Samples: ${got()} of ${Q.traps.length}`,
    left.length ? `${left.length} hostile${left.length > 1 ? 's' : ''} about` : 'Nobody about',
  ];
const samplesTale = () => {
  const n = whole();
  return Q
    ? n
      ? `${n} of ${WET.tanks.length} tanks left whole. Somebody will pay for those.`
      : 'Nothing left of the tanks. Nobody will be buying those.'
    : '';
};

export { clearSamples, samplesAims, samplesGoal, samplesMap, samplesStep, samplesTale, samplesWords };
