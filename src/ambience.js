// The sound of the machine and the place: layers of hum, metal and far-off war that follow the fight. All made in code.
import { $ } from './core.js';
import { AMBIENCE } from './balance.js';
import { MAP } from './maps.js';
import { S, foes, game } from './state.js';
import { VO } from './radio.js';
import { talking } from './voices.js';
import {
  ac,
  any,
  babble,
  blast,
  drift,
  echo,
  gain,
  lowpass,
  master,
  noise,
  rumble,
  through,
  tone,
} from './sound.js';

let ambience = null,
  on = true;
try {
  on = localStorage.getItem('sumi-mech-ambience') !== 'off';
} catch {}

/* ---------- layers that never stop ---------- */
const loop = (buffer, to) => {
  const s = ac.createBufferSource();
  s.buffer = buffer;
  s.loop = true;
  s.connect(to);
  s.start(0, Math.random() * buffer.duration);
};
const osc = (type, f, v, to) => {
  const o = ac.createOscillator(),
    g = gain(v, to);
  o.type = type;
  o.frequency.value = f;
  o.connect(g);
  o.start();
  return g;
};
const band = (f, q, to) => {
  const b = ac.createBiquadFilter();
  b.type = 'bandpass';
  b.frequency.value = f;
  b.Q.value = q;
  b.connect(to);
  return b;
};
// swells and drifts take different times, so they never line up and no loop shows
const BED = {
  // tuned to the engine's own 43 Hz, a little off, so the two beat slowly
  reactor: (to, dark) => {
    loop(dark, band(95, 0.6, gain(0.3, to)));
    for (const [f, v, swell] of [
      [64.7, 0.16, 23],
      [86.3, 0.1, 31],
      [129.4, 0.05, 41],
    ])
      drift(osc('sine', f, v, to).gain, v * 0.5, swell);
    // pipes and plates that ring along
    for (const [f, swell] of [
      [211, 17],
      [347, 29],
    ]) {
      const g = gain(0.9, to);
      loop(dark, band(f, 25, g));
      drift(g.gain, 0.7, swell);
    }
  },
  air: (to, dark) => {
    const [f, q, v, gust] = AMBIENCE.wind[MAP.id],
      g = gain(v, to),
      b = band(f, q, g);
    loop(dark, b);
    drift(g.gain, v * 0.6, gust);
    drift(b.frequency, f * 0.35, gust * 1.7);
  },
  // heavy machinery, throbbing
  drone: to => {
    const f = lowpass(230, to);
    f.Q.value = 4;
    osc('sawtooth', 43.2, 0.2, f);
    osc('sawtooth', 64.4, 0.18, f);
    osc('square', 86.9, 0.05, f);
    drift(f.frequency, 110, AMBIENCE.beat.fight * 2);
  },
  // two low notes that grind against each other
  dread: to => {
    osc('triangle', 48, 0.3, to);
    osc('triangle', 50.6, 0.3, to);
    osc('sawtooth', 96.8, 0.12, lowpass(260, to));
  },
};

/* ---------- things that happen now and then ---------- */
let beat = 0;
const EVENT = {
  // hydraulics: a heavy stroke, a lighter one back, and now and then a miss
  thud: () => {
    const back = beat++ % 2;
    if (Math.random() < 0.12) return;
    const f = any(50, 58) * (back ? 1.25 : 1);
    tone('sine', f, f * 0.6, 0.34, back ? 0.4 : 0.8);
    blast(any(260, 340), 90, 0.2, back ? 0.2 : 0.4);
    if (back) blast(any(500, 800), 260, any(0.35, 0.7), 0.16, 0.7, 'bandpass', 0.12);
  },
  // low and soft, nothing like the lock tone
  ping: () => {
    tone('sine', 466, 462, 0.9, 0.3);
    tone('sine', 466, 462, 0.7, 0.1, 0.45);
  },
  // guns over the horizon, alone or in a row
  war: () => {
    const n = Math.random() < 0.35 ? any(2, 5) | 0 : 1;
    for (let i = 0, at = 0; i < n; i++, at += any(0.25, 0.7)) {
      const v = any(0.5, 1);
      blast(any(150, 260), 36, any(1.4, 2.8), v, 0.7, 'lowpass', at);
      tone('sine', any(46, 60), 22, 1.1, 0.6 * v, at);
    }
  },
  metal: () => {
    if (Math.random() < 0.3) return noise.groan(1.6);
    const f = any(85, 210),
      v = any(0.4, 1);
    blast(700, 120, 0.2, 0.4 * v);
    [1, 2.76, 5.4].forEach((k, i) =>
      tone('triangle', f * k, f * k * 0.97, any(0.9, 1.8) / (i + 1), (0.3 * v) / (i + 1)),
    );
  },
  // somebody else's radio: a voice, but no words. Quiet when Harbour Control speaks
  chatter: () => {
    if (VO.cur || talking()) return;
    const long = any(0.7, 1.8);
    blast(1500, 900, 0.07, 0.4, 1, 'bandpass');
    babble(long, 0.5, 0.08);
    blast(1500, 900, 0.09, 0.4, 1, 'bandpass', long + 0.1);
  },
  // the frame takes the strain, or a vent lets go
  strain: () => {
    if (Math.random() < 0.55) noise.groan(2.6);
    else blast(any(900, 1300), 380, any(1.2, 2.2), 0.5, 0.6, 'bandpass');
  },
};
// how much of each goes through the echo of the steel hall
const WET = { ping: 0.5, war: 0.4, metal: 0.8, strain: 0.6 };

const startAmbience = () => {
  if (ambience || !ac) return;
  const out = gain(0, master),
    hall = echo(out),
    dark = rumble(19),
    layers = {},
    next = {};
  for (const k of [...Object.keys(BED), ...Object.keys(EVENT)]) {
    layers[k] = gain(0, out);
    if (WET[k]) layers[k].connect(gain(WET[k], hall));
    BED[k]?.(layers[k], dark);
  }
  ambience = { out, layers, next, phase: '', critical: false, mix: {}, was: '', hot: -1e9 };
};

/* ---------- which phase it is, and what is heard in it ---------- */
const phaseNow = () => {
  if (S.mode === 'bay') return 'bay';
  if (S.mode !== 'play' || S.dead) return 'rest';
  // only enemies you know of, or the sound would give away the hidden ones
  if (S.hurt > 0.3 || foes().some(m => m.track > 0 && m.p.distanceTo(game.pos) < AMBIENCE.near))
    ambience.hot = game.time;
  return game.time - ambience.hot < AMBIENCE.linger ? 'fight' : 'scout';
};
const ambienceTick = () => {
  if (!ambience) return;
  const A = ambience,
    me = game.me,
    now = ac.currentTime;
  A.phase = phaseNow();
  A.critical =
    (A.phase === 'scout' || A.phase === 'fight') &&
    (me.off > 0 || me.heat > AMBIENCE.hot || me.hp.CT < me.max.CT * AMBIENCE.core);
  const dead = me.off > 0,
    state = [A.phase, A.critical, dead, on, !!VO.cur || talking()].join();
  if (state !== A.was) {
    A.was = state;
    // the hold has a sound of its own
    const v = on && A.phase !== 'bay' ? AMBIENCE.loud * (VO.cur || talking() ? AMBIENCE.talk : 1) : 0;
    A.out.gain.setTargetAtTime(v, now, 0.25);
    const mix = { ...AMBIENCE.mix[A.phase], ...(A.critical && AMBIENCE.mix.critical) };
    // a mech that has shut down goes quiet, apart from its groaning
    if (dead) mix.reactor = mix.drone = mix.thud = 0;
    for (const k in A.layers) {
      A.layers[k].gain.setTargetAtTime(mix[k] || 0, now, AMBIENCE.fade);
      // a layer coming in waits its turn, so a new phase doesn't start with everything at once
      if (mix[k] && !A.mix[k] && AMBIENCE.gap[k]) A.next[k] = now + any(0.3, AMBIENCE.gap[k][0]);
    }
    A.mix = mix;
  }
  if (!on || A.phase === 'bay' || ac.state !== 'running') return;
  for (const k in EVENT) {
    if (!A.mix[k] || now < (A.next[k] || 0)) continue;
    // after a stall it carries on from now, instead of catching up
    A.next[k] =
      k === 'thud'
        ? Math.max(A.next[k] || 0, now - 0.1) + AMBIENCE.beat[A.phase]
        : now + any(...AMBIENCE.gap[k]);
    through(A.layers[k], EVENT[k]);
  }
};

const label = () => {
  $('amb').textContent = on ? 'Ambience' : 'No ambience';
  $('amb').setAttribute('aria-pressed', on);
};
$('amb').onclick = () => {
  $('amb').blur();
  on = !on;
  try {
    localStorage.setItem('sumi-mech-ambience', on ? 'on' : 'off');
  } catch {}
  label();
};
label();

// something far off that belongs to the place, as loud as the rest of it
const distant = f => {
  if (ambience && on) through(ambience.out, f);
};

export { distant, ambience, ambienceTick, startAmbience };
