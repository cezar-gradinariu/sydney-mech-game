// The bridge mission: raiders who want it down, and how much of it is left.
import { V } from './core.js';
import { BRIDGE } from './balance.js';
import { S, foes, note } from './state.js';
import { spans } from './works.js';
import { say } from './radio.js';
import { waveStep } from './waves.js';
import { strength } from './squad.js';

let marks = null,
  wave = 0,
  gone = 0;
const secs = () => spans[0].secs.filter(k => k.hp != null && k.full),
  standing = () => secs().filter(k => !k.dead).length;
// a span as something to shoot at: enough of a mech for a pilot to aim at it
const target = k => {
  const { x, y, z } = k.o.position,
    // just under the deck, or the deck would hide it from anybody below
    w = V(x, y - 5, z);
  return {
    k,
    span: true,
    p: V(x, 0, z),
    hs: [{ w, sec: 'CT' }],
    hp: {},
    K: { t: 0, sc: 1 },
    v: 0,
    yaw: 0,
    get alive() {
      return !k.dead;
    },
  };
};
const bridgeStep = dt => {
  waveStep(dt);
  marks ??= secs().map(target);
  if (S.wave !== wave) {
    wave = S.wave;
    // some of each wave go for the bridge, and the rest for you
    const some = foes();
    if (wave)
      some.slice(0, Math.ceil((some.length * BRIDGE.share) / strength() ** BRIDGE.crowd)).forEach(m => {
        m.ai.prey = () => marks;
      });
    if (wave === 1) say('ctl', "They're after the bridge. Keep them off it.", 2, 'bridge', 5, 14);
  }
  const down = marks.length - standing();
  if (down === gone) return;
  gone = down;
  const left = marks.length - BRIDGE.least - gone;
  note(left < 0 ? 'The bridge is lost' : `Span down. ${standing()} left`);
  if (S.fin) return;
  if (left < 0) {
    S.failed = true;
    S.fin = 3;
  } else if (left < 1) say('ctl', 'One more span and the bridge is finished!', 3, 'span', 1);
  else say('ctl', 'There goes a piece of the bridge! Get them off it!', 2, 'span', 1);
};
const clearBridge = () => {
  marks = null;
  wave = gone = 0;
};
const bridgeWords = left => [
  `Bridge: ${standing()} of 10 spans, wave ${Math.max(1, S.wave)} of ${BRIDGE.waves.length}`,
  left.length
    ? `${left.length} hostile${left.length > 1 ? 's' : ''}, ${left.filter(m => m.ai?.foe?.span).length} on the bridge`
    : S.wave
      ? 'Area clear'
      : 'Contacts closing',
];
// spans under fire, in the colour of warnings
const bridgeMap = (mc, X, Y) => {
  const b = spans[0],
    P = s => [X(b.at[0] + b.dir[0] * s), Y(b.at[1] + b.dir[1] * s)];
  mc.strokeStyle = '#cf4d76';
  mc.lineWidth = 7;
  for (const k of secs()) {
    if (k.dead || k.hp > k.full * 0.7) continue;
    mc.beginPath();
    mc.moveTo(...P(k.s0));
    mc.lineTo(...P(k.s1));
    mc.stroke();
  }
};
const bridgeTale = () => `${standing()} of the bridge’s ten spans are standing.`;

export { bridgeMap, bridgeStep, bridgeTale, bridgeWords, clearBridge };
