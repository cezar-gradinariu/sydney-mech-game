// Sound effects, all made in code.
import { game } from './state.js';
import { SHOP } from './balance.js';

/* ---------- sound, all synthesised ---------- */
let ac, master, nb, hum, rain, room;
// where a sound goes: straight out, or through the mech bay's air
let bus = null;
// whether anything but the machines is heard: the hum and wind of the place, rain, birds, horns and the yard round the
// bay. Off until the player turns it on
const around = { on: false };
try {
  around.on = localStorage.getItem('sumi-mech-ambience') === 'on';
} catch {}
const vol = p => {
  const d = Math.hypot((p.x ?? p.p.x) - game.pos.x, (p.z ?? p.p.z) - game.pos.z);
  return Math.exp(-d / 320);
};
const blast = (f0, f1, len, g, q = 0.7, ty = 'lowpass', dl = 0) => {
  if (!ac || g < 0.01 || ac.state !== 'running') return;
  const t = ac.currentTime + dl,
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
  s.connect(f)
    .connect(a)
    .connect(bus || master);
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
  o.connect(a).connect(bus || master);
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
  // one more coil of a rail cannon comes on, k of the way to a full charge
  coil: (m, k) => {
    const v = vol(m.p);
    tone('sawtooth', 90 + 330 * k, 130 + 420 * k, 0.32, 0.1 * v);
    tone('sine', 180 + 660 * k, 200 + 760 * k, 0.3, 0.12 * v);
    if (k === 1) tone('triangle', 1180, 1180, 0.16, 0.16 * v);
  },
  // the barrels of a rotary cannon come round faster, k of the way to full speed
  spin: (m, k) => {
    const v = vol(m.p);
    tone('sawtooth', 60 + 150 * k, 80 + 190 * k, 0.22, 0.09 * v);
    tone('triangle', 240 + 500 * k, 280 + 560 * k, 0.2, 0.07 * v);
  },
  rotary: m => {
    const v = vol(m.p);
    blast(2300, 260, 0.09, 0.42 * v);
    tone('square', 130, 62, 0.06, 0.12 * v);
  },
  // a big shell leaves, and goes off a good way from there
  lob: m => {
    const v = vol(m.p);
    blast(2000, 90, 0.4, 0.9 * v);
    tone('sine', 110, 30, 0.38, 0.9 * v);
  },
  burst: p => {
    const v = vol(p);
    blast(3000, 120, 0.45, 0.7 * v);
    tone('sine', 150, 40, 0.25, 0.4 * v);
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
  // one beam of a pulse laser: shorter than a zap, and deeper from the big one
  pulse: (m, big) => {
    const v = vol(m.p),
      k = big ? 0.72 : 1.25;
    tone('sawtooth', 1500 * k, 320 * k, 0.15, 0.2 * v);
    blast(4200 * k, 1100 * k, 0.14, 0.2 * v, 3, 'bandpass');
  },
  // a spot of welding
  mend: p => blast(2500 + Math.random() * 2000, 1800, 0.05, 0.16 * vol(p), 1, 'bandpass'),
  // a few licks of flame together. One runs into the next
  flame: m => {
    const v = vol(m.p);
    blast(520, 260, 0.5, 0.5 * v);
    blast(1500, 900, 0.32, 0.16 * v, 0.7, 'bandpass');
  },
  // one rocket out of a dozen, and the doors in front of them
  rocket: m => {
    const v = vol(m.p);
    blast(700, 2400, 0.4, 0.34 * v, 1.1, 'bandpass');
    blast(1500, 120, 0.12, 0.3 * v);
  },
  doors: m => {
    const v = vol(m.p);
    tone('square', 210, 90, 0.07, 0.12 * v);
    blast(1800, 500, 0.08, 0.2 * v);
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
  // a claw through the air, and what it hits
  swing: m => blast(260, 1500, 0.22, 0.5 * vol(m.p), 1.4, 'bandpass'),
  pound: m => {
    const v = vol(m.p);
    tone('sine', 95, 30, 0.35, 0.9 * v);
    tone('square', 330, 120, 0.1, 0.16 * v);
    blast(2200, 120, 0.3, 0.8 * v);
  },
  // a cable runs off its drum
  cable: m => {
    const v = vol(m.p);
    blast(1400, 3200, 0.5, 0.35 * v, 3, 'bandpass');
    tone('square', 120, 60, 0.12, 0.2 * v);
  },
  // a lantern breaks
  glass: p => blast(5200, 2100, 0.16, 0.22 * vol(p)),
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
  // your gun sticks: two dull clacks
  jam: () => {
    tone('square', 240, 110, 0.06, 0.16);
    tone('square', 170, 80, 0.09, 0.16, 0.11);
  },
  // timber or steel about to give
  creak: p => {
    const v = vol(p);
    for (const [at, f] of [
      [0, 190],
      [0.35, 150],
      [0.8, 230],
    ])
      tone('sawtooth', f, f * 0.62, 0.42, 0.13 * v, at);
  },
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
    if (!around.on) return;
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
  // a shell on its way down, then the ground itself
  shell: p => {
    const v = vol(p);
    tone('sine', 1500, 380, 1.7, 0.16 * v);
    blast(2400, 500, 1.7, 0.14 * v, 3, 'bandpass');
  },
  quake: v => {
    tone('sine', 46, 19, 1.7, 0.75 * v);
    blast(150, 34, 2.2, 0.9 * v);
  },
  skull: () => {
    tone('triangle', 1320, 1300, 0.12, 0.2);
    tone('triangle', 880, 860, 0.3, 0.2, 0.09);
  },
  lock: () => tone('triangle', 990, 990, 0.09, 0.16),
  // a big gun gathers itself
  charge: m => {
    const v = vol(m.p);
    tone('sawtooth', 70, 620, 2.4, 0.22 * v);
    tone('sine', 140, 1240, 2.4, 0.12 * v);
  },
  // an order goes out: the key of a radio, and an answer
  order: () => {
    blast(1800, 1200, 0.05, 0.22, 2, 'bandpass');
    tone('triangle', 520, 520, 0.06, 0.1, 0.06);
    tone('triangle', 660, 660, 0.07, 0.1, 0.15);
  },
  // somebody has given up: one plain note on a horn, and the same a little lower
  truce: () => {
    tone('triangle', 294, 294, 0.22, 0.3);
    tone('sawtooth', 147, 147, 0.22, 0.09);
    tone('triangle', 220, 220, 0.6, 0.3, 0.26);
    tone('sawtooth', 110, 110, 0.6, 0.09, 0.26);
  },
  // a warning horn on a big ship: low, and twice. m: the giant that sounds it, if one does
  horn: m =>
    ac &&
    (m || around.on) &&
    through(lowpass(620, master), () => {
      for (const at of [0, 0.75]) {
        tone('sawtooth', 87, 84, at ? 1.7 : 0.6, 0.26, at);
        tone('sawtooth', 130.5, 126, at ? 1.5 : 0.55, 0.14, at);
        tone('sine', 43.5, 42, at ? 1.7 : 0.6, 0.24, at);
      }
    }),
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
  if (rain) rain.gain.value = around.on ? v * 0.075 : 0;
};

/* ---------- the mech bay: a ship's hold, big and mostly quiet ---------- */
// low noise that wanders. The end is folded over the start, so the join can't be heard
const rumble = secs => {
  const n = secs * ac.sampleRate,
    lap = 2 * ac.sampleRate,
    b = ac.createBuffer(1, n, ac.sampleRate),
    d = b.getChannelData(0),
    x = new Float32Array(n + lap);
  let y = 0;
  for (let i = 0; i < x.length; i++) x[i] = y = y * 0.995 + (Math.random() * 2 - 1) * 0.07;
  for (let i = 0; i < n; i++) {
    const k = Math.min(1, i / lap);
    d[i] = x[i] * Math.sqrt(k) + (k < 1 ? x[n + i] * Math.sqrt(1 - k) : 0);
  }
  return b;
};
const gain = (v, to) => {
  const g = ac.createGain();
  g.gain.value = v;
  g.connect(to);
  return g;
};
const lowpass = (f, to) => {
  const q = ac.createBiquadFilter();
  q.frequency.value = f;
  q.connect(to);
  return q;
};
// a gain or a pitch that drifts by d, once every so many seconds
const drift = (param, d, secs) => {
  const o = ac.createOscillator(),
    g = gain(d, param);
  o.frequency.value = 1 / secs;
  o.connect(g);
  o.start();
};
// the echo of a steel hall: four seconds, and darker as it dies
let ir = null;
const echo = to => {
  const c = ac.createConvolver();
  c.buffer = ir ??= steel();
  c.connect(to);
  return c;
};
const steel = () => {
  const len = 4 * ac.sampleRate,
    b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let y = 0;
    for (let i = 0; i < len; i++) {
      const k = i / len;
      y += (Math.random() * 2 - 1 - y) * (0.5 - 0.44 * k);
      d[i] = y * (1 - k) ** 3;
    }
  }
  return b;
};
const makeRoom = () => {
  const out = gain(0, master),
    hall = echo(out);
  // the bed: air and engines. Lengths and swells never line up, so no loop shows
  const bed = gain(SHOP.bed, out);
  for (const [secs, f, v, swell] of [
    [19, 160, 0.75, 31],
    [27, 420, 0.22, 47],
  ]) {
    const s = ac.createBufferSource(),
      g = gain(v, bed);
    s.buffer = rumble(secs);
    s.loop = true;
    s.connect(lowpass(f, g));
    s.start(0, Math.random() * secs);
    drift(g.gain, v * 0.35, swell);
  }
  for (const [f, v, swell] of [
    [41, 0.16, 23],
    [61.7, 0.07, 37],
    [82.4, 0.03, 53],
  ]) {
    const o = ac.createOscillator(),
      g = gain(v, bed);
    o.frequency.value = f;
    o.connect(g);
    o.start();
    drift(g.gain, v * 0.5, swell);
  }
  // the yard is far off, so mostly echo. Your own work is close, with a little
  const yard = lowpass(SHOP.dull, gain(SHOP.yard * 0.35, out));
  yard.connect(gain(SHOP.yard, hall));
  const own = lowpass(SHOP.dull * 2.5, gain(SHOP.own, out));
  own.connect(gain(SHOP.own * 0.3, hall));
  return { out, bed, yard, own };
};
// the hold's air, on or off. The mech's own reactor is quiet there
const roomTone = on => {
  if (!ac || (!on && !room)) return;
  room ??= makeRoom();
  room.bed.gain.value = around.on ? SHOP.bed : 0;
  room.out.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, on ? 0.9 : 0.12);
  hum.gain.value = 0;
};
// play f through b, even the parts of it that come later
const through = (b, f) => {
  const was = bus;
  bus = b;
  try {
    f();
  } finally {
    bus = was;
  }
};
const wait = (ms, f) => {
  const b = bus;
  setTimeout(() => through(b, f), ms);
};
const later = (n, gap, f) => {
  // nobody works like a clock
  for (let i = 0; i < n; i++) wait(i * gap * (1 + (Math.random() - 0.5) * 0.25), f);
};
const any = (a, b) => a + Math.random() * (b - a);
// a voice too muffled to make out: a buzz through two moving resonances, one jump to a syllable
const babble = (len, g, dl = 0) => {
  if (!ac || ac.state !== 'running') return;
  const o = ac.createOscillator(),
    a = gain(0, bus || master),
    mouth = [ac.createBiquadFilter(), ac.createBiquadFilter()],
    from = ac.currentTime + dl,
    pitch = any(95, 125);
  o.type = 'sawtooth';
  for (const m of mouth) {
    m.type = 'bandpass';
    m.Q.value = 5;
    o.connect(m).connect(a);
  }
  for (let t = from; t < from + len;) {
    const s = any(0.09, 0.2);
    o.frequency.setTargetAtTime(pitch * any(0.88, 1.15), t, 0.03);
    mouth[0].frequency.setTargetAtTime(any(300, 700), t, 0.02);
    mouth[1].frequency.setTargetAtTime(any(850, 1500), t, 0.02);
    // a breath now and then
    a.gain.setTargetAtTime(Math.random() < 0.14 ? 0 : g * any(0.6, 1), t, 0.015);
    a.gain.setTargetAtTime(0, t + s * 0.7, 0.02);
    t += s;
  }
  o.start(from);
  o.stop(from + len + 0.2);
};
const noise = {
  // a rattle gun: quick knocks, then the bolt bites
  wrench: v => {
    const n = any(7, 20) | 0,
      gap = any(34, 46),
      f = any(1500, 2600);
    later(n, gap, () => blast(f, f * 0.5, 0.03, 0.2 * v, 3, 'bandpass'));
    wait(n * gap, () => tone('square', 150, 90, 0.07, 0.06 * v));
  },
  hammer: v => {
    const f = any(380, 900);
    later(any(1, 5) | 0, any(420, 760), () => {
      blast(2400, 500, 0.06, any(0.12, 0.24) * v, 2, 'bandpass');
      tone('triangle', f, f * 0.97, 0.5, 0.11 * v);
      tone('triangle', f * 2.76, f * 2.7, 0.25, 0.03 * v);
    });
  },
  air: v => blast(any(2400, 4200), 1200, any(0.5, 1.6), 0.14 * v, 0.6, 'bandpass'),
  clank: v => {
    const f = any(180, 340);
    blast(1200, 200, 0.18, 0.4 * v);
    tone('triangle', f, f * 0.94, any(0.6, 1.3), 0.14 * v);
    tone('sine', f * 0.41, f * 0.37, 0.3, 0.2 * v);
  },
  chain: v => {
    const f = any(1800, 3200);
    later(any(8, 22) | 0, any(55, 85), () => blast(f * any(0.8, 1.2), 1200, 0.035, 0.12 * v, 4, 'bandpass'));
  },
  servo: v => {
    const f = any(150, 260);
    tone('triangle', f, f * 1.7, 0.7, 0.05 * v);
    tone('triangle', f * 1.7, f * 1.2, 0.5, 0.04 * v, 0.7);
  },
  // a hatch closing, decks away
  door: v => {
    blast(300, 45, 1.4, 0.9 * v);
    tone('sine', any(48, 62), 30, 1.2, 0.6 * v);
  },
  // the hull taking the strain
  groan: v => {
    const f = any(70, 120),
      len = any(1.6, 3.4);
    tone('triangle', f, f * any(0.72, 1.3), len, 0.16 * v);
    tone('sine', f * 2.02, f * any(1.5, 2.4), len * 0.8, 0.05 * v, 0.2);
  },
  motor: (v, len = 3) => {
    const f = any(52, 64);
    tone('triangle', f, f * 1.12, len, 0.2 * v);
    tone('triangle', f * 2, f * 2.25, len, 0.05 * v);
  },
  weld: (v, len = 2) =>
    later(
      (len * 20) | 0,
      50,
      () => Math.random() < 0.7 && blast(any(2500, 4500), 1800, 0.04, any(0.03, 0.12) * v, 1, 'bandpass'),
    ),
  // an announcement for somebody else, decks away
  pa: v => {
    tone('triangle', 392, 390, 0.7, 0.12 * v);
    tone('triangle', 311, 309, 1, 0.12 * v, 0.4);
    babble(any(2, 4.5), 0.5 * v, 1.4);
  },
  beep: v => later(3, 1100, () => tone('sine', 880, 880, 0.3, 0.05 * v)),
};
/* the yard: one sound at a time, long gaps, and nothing heard twice in a row.
   What people and machines are seen doing gets first pick, and is often silent */
let last = '',
  next = 0;
const far = (name, ...a) => {
  if (!room || !around.on || ac.currentTime < next || name === last) return false;
  last = name;
  next = ac.currentTime + any(...SHOP.gap);
  through(room.yard, () => noise[name](any(0.5, 1), ...a));
  return true;
};
const near = f => room && through(room.own, f);
const shop = {
  far,
  // your own work on the mech: right in front of you
  fit: () =>
    near(() => {
      noise.servo(0.8);
      wait(380, () => noise.clank(0.9));
    }),
  unfit: () =>
    near(() => {
      noise.air(0.8);
      wait(200, () => noise.clank(0.4));
    }),
  plate: up => near(() => noise.clank(up ? 0.7 : 0.45)),
  // a mech riding in along the rails
  roll: () =>
    near(() => {
      noise.motor(1.3, 1.6);
      wait(1150, () => noise.door(0.7));
    }),
};

export {
  ac,
  any,
  babble,
  blast,
  drift,
  echo,
  gain,
  hiss,
  hum,
  lowpass,
  master,
  noise,
  roomTone,
  rumble,
  around,
  shop,
  snd,
  sound,
  through,
  tone,
};
