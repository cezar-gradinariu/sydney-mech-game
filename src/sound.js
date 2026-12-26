// Sound effects, all made in code.
import { game } from './state.js';

/* ---------- sound, all synthesised ---------- */
let ac, master, nb, hum, rain;
const vol = p => {
  const d = Math.hypot((p.x ?? p.p.x) - game.pos.x, (p.z ?? p.p.z) - game.pos.z);
  return Math.exp(-d / 320);
};
const blast = (f0, f1, len, g, q = 0.7, ty = 'lowpass') => {
  if (!ac || g < 0.01 || ac.state !== 'running') return;
  const t = ac.currentTime,
    s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    a = ac.createGain();
  s.buffer = nb;
  f.type = ty;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(f1, t + len);
  a.gain.setValueAtTime(g, t);
  a.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(a).connect(master);
  s.start(t, Math.random());
  s.stop(t + len);
};
const tone = (ty, f0, f1, len, g, dl = 0) => {
  if (!ac || g < 0.01 || ac.state !== 'running') return;
  const t = ac.currentTime + dl,
    o = ac.createOscillator(),
    a = ac.createGain();
  o.type = ty;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + len);
  a.gain.setValueAtTime(g, t);
  a.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(a).connect(master);
  o.start(t);
  o.stop(t + len);
};
const snd = {
  mg: m => {
    const v = vol(m.p);
    blast(3400, 500, 0.07, 0.34 * v);
    tone('square', 170, 90, 0.04, 0.07 * v);
  },
  rail: m => {
    const v = vol(m.p);
    tone('sawtooth', 2600, 60, 0.5, 0.3 * v);
    blast(5200, 60, 0.9, 1 * v);
    tone('sine', 90, 22, 0.7, 1 * v);
  },
  flak: m => {
    const v = vol(m.p);
    blast(3800, 70, 0.75, 1.1 * v);
    tone('sine', 105, 26, 0.5, 1 * v);
    tone('square', 70, 30, 0.2, 0.2 * v);
  },
  swap: () => {
    blast(2400, 1200, 0.05, 0.3, 2, 'bandpass');
    setTimeout(() => {
      blast(1500, 500, 0.09, 0.45, 2, 'bandpass');
      tone('square', 180, 120, 0.05, 0.12);
    }, 260);
  },
  gun: m => {
    const v = vol(m.p);
    blast(2600, 160, 0.22, 0.7 * v);
    tone('sine', 120, 40, 0.16, 0.6 * v);
  },
  zap: m => {
    const v = vol(m.p);
    tone('sawtooth', 1500, 220, 0.34, 0.2 * v);
    blast(4200, 900, 0.3, 0.2 * v, 3, 'bandpass');
  },
  whoosh: m => blast(500, 2600, 0.9, 0.45 * vol(m.p), 1.2, 'bandpass'),
  pop: p => {
    const v = vol(p);
    blast(900, 90, 0.35, 0.4 * v);
  },
  boom: (p, k) => {
    const v = vol(p);
    blast(700, 40, 1.5 * k, 1 * v);
    tone('sine', 80, 24, 0.9, 0.7 * v);
  },
  crunch: p => blast(1500, 120, 0.4, 0.5 * vol(p)),
  clang: m => {
    const v = m === game.me ? 0.4 : vol(m.p) * 0.5;
    tone('square', m === game.me ? 210 : 640, 90, 0.14, 0.16 * v);
    blast(3000, 700, 0.1, 0.35 * v);
  },
  step: (m, d) => {
    const v = Math.exp(-d / 90) * (m === game.me ? 0.5 : 0.8);
    tone('sine', 62, 28, 0.24, v);
    blast(420, 90, 0.16, v * 0.5);
  },
  jet: m => blast(900, 300, 1.3, 0.5 * vol(m.p), 0.8, 'bandpass'),
  alarm: () => {
    for (let i = 0; i < 3; i++) tone('square', 620, 560, 0.2, 0.12, i * 0.32);
  },
  flare: m => {
    const v = vol(m.p);
    for (let i = 0; i < 4; i++) setTimeout(() => blast(3600, 900, 0.3, 0.3 * v, 1.4, 'bandpass'), i * 70);
  },
  ams: m => tone('sawtooth', 3200, 900, 0.09, 0.09 * vol(m.p)),
  crack: p => {
    const v = vol(p);
    blast(3200, 500, 0.12, 0.6 * v, 2, 'bandpass');
    setTimeout(() => blast(2200, 200, 0.5, 0.35 * v, 1, 'bandpass'), 90);
  },
  thump: p => {
    const v = vol(p);
    blast(500, 60, 0.6, 0.6 * v);
    tone('sine', 70, 30, 0.3, 0.4 * v);
  },
  // a flock taking off: harsh calls, one over another
  squawk: p => {
    const v = vol(p);
    for (let i = 0; i < 9; i++) {
      const at = i * 0.13 + Math.random() * 0.25,
        f = 900 + Math.random() * 700;
      tone('sawtooth', f * 1.5, f * 0.7, 0.13 + Math.random() * 0.14, 0.13 * v, at);
      tone('square', f * 1.56, f * 0.66, 0.12, 0.05 * v, at);
    }
    blast(900, 2600, 1.6, 0.16 * v, 0.9, 'bandpass');
  },
  kindle: p => blast(700, 2400, 1.2, 0.4 * vol(p), 0.8, 'bandpass'),
  // a blast heard through water: dull and long
  deep: p => {
    const v = vol(p);
    blast(260, 35, 1.1, 0.8 * v);
    tone('sine', 58, 20, 0.8, 0.6 * v);
  },
  skull: () => {
    tone('triangle', 1320, 1300, 0.12, 0.2);
    tone('triangle', 880, 860, 0.3, 0.2, 0.09);
  },
  lock: () => tone('triangle', 990, 990, 0.09, 0.16),
  gong: () => {
    tone('sine', 196, 190, 2.2, 0.35);
    tone('sine', 523, 515, 1.4, 0.12);
  },
};
function sound() {
  if (ac) {
    ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = game.muted ? 0 : 0.6;
    const cp = ac.createDynamicsCompressor();
    master.connect(cp).connect(ac.destination);
    nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const o = ac.createOscillator(),
      f = ac.createBiquadFilter();
    hum = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.value = 43;
    f.frequency.value = 130;
    hum.gain.value = 0.1;
    o.connect(f).connect(hum).connect(master);
    o.start();
    const r = ac.createBufferSource(),
      rf = ac.createBiquadFilter();
    rain = ac.createGain();
    r.buffer = nb;
    r.loop = true;
    rf.type = 'bandpass';
    rf.frequency.value = 2600;
    rf.Q.value = 0.4;
    rain.gain.value = 0;
    r.connect(rf).connect(rain).connect(master);
    r.start();
  } catch {
    ac = null;
  }
}
// steady rain, from 0 to 1
const hiss = v => {
  if (rain) rain.gain.value = v * 0.075;
};

export { ac, blast, hiss, hum, master, snd, sound };
