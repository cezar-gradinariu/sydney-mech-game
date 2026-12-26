// Tone.js score that follows the fight. Optional; loads after the game starts.
import { $, CDN, clamp } from './core.js';
import { S, game, mechs } from './state.js';
import { VO } from './radio.js';
import { BARS, PIECES } from './score.js';

/* ---------- Tone.js plays the score: taiko, koto and shakuhachi that follow the fight ---------- */
let music = null,
  musicOn = true;
try {
  musicOn = localStorage.getItem('sumi-mech-music') !== 'off';
} catch {}
window.TONE_SILENCE_LOGGING = true;
const toneReady = new Promise(r => {
  const s = document.createElement('script');
  s.src = CDN + 'tone@15.1.22/build/Tone.js';
  s.onload = () => r(window.Tone);
  s.onerror = () => r(null);
  document.head.append(s);
});
const startMusic = async () => {
  const N = await toneReady;
  if (!N || (S.mode !== 'play' && !music)) return;
  try {
    await N.start();
  } catch {
    return;
  }
  if (music) {
    music.wake();
    return;
  }
  const out = new N.Gain(0).toDestination(),
    verb = new N.Reverb({ decay: 4.5, preDelay: 0.03, wet: 1 }).connect(out),
    send = g => new N.Gain(g).connect(verb),
    sw = send(0.4),
    sd2 = send(0.16);
  const big = new N.MembraneSynth({
      pitchDecay: 0.06,
      octaves: 4,
      envelope: { attack: 0.002, decay: 0.7, sustain: 0, release: 0.6 },
      volume: -4,
    }),
    mid = new N.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 3,
      envelope: { attack: 0.001, decay: 0.28, sustain: 0, release: 0.2 },
      volume: -9,
    });
  const hp = new N.Filter(3200, 'highpass').connect(out),
    shime = new N.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.06, sustain: 0 },
      volume: -21,
    }).connect(hp);
  const rim = new N.Synth({
    oscillator: { type: 'square' },
    envelope: { attack: 0.001, decay: 0.035, sustain: 0, release: 0.02 },
    volume: -27,
  }).connect(out);
  const koto = new N.PolySynth(N.Synth, {
      oscillator: { type: 'triangle8' },
      envelope: { attack: 0.003, decay: 0.9, sustain: 0, release: 0.6 },
      volume: -15,
    }),
    kf = new N.Filter(2600, 'lowpass').connect(out);
  koto.connect(kf);
  koto.connect(sw);
  const vib = new N.Vibrato(5, 0.12).connect(out);
  vib.connect(sw);
  const shak = new N.Synth({
    oscillator: { type: 'sine' },
    portamento: 0.09,
    envelope: { attack: 0.18, decay: 0.2, sustain: 0.75, release: 0.9 },
    volume: -15,
  }).connect(vib);
  const bf = new N.Filter({ type: 'bandpass', frequency: 1400, Q: 2.5 }).connect(sw),
    breath = new N.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.12, decay: 0.5, sustain: 0.25, release: 0.6 },
      volume: -27,
    }).connect(bf);
  const dr = new N.PolySynth(N.Synth, {
    oscillator: { type: 'fatsine', count: 3, spread: 14 },
    envelope: { attack: 3, decay: 1, sustain: 0.8, release: 4 },
    volume: -23,
  }).connect(sw);
  for (const d of [big, mid]) {
    d.connect(out);
    d.connect(sd2);
  }
  const LOUD = { X: 1, x: 0.55, o: 0.3 };
  let i = 0,
    lv = 0,
    kp = 5,
    sp = 8,
    piece = PIECES[(Math.random() * PIECES.length) | 0];
  const T0 = N.getTransport();
  T0.bpm.value = piece.bpm[0];
  let lastT = 0;
  T0.scheduleRepeat(t => {
    // after a pause the clock can hand back a moment that has already been played
    if (t < lastT + 0.02) return;
    // after a stall several late beats arrive at once, and all of them would sound at the same instant
    if (t < N.getContext().currentTime + 0.01) return;
    lastT = t;
    // pieces only change on the first beat of a bar
    if (i % piece.steps === 0 && (music.turn || i >= BARS * piece.steps)) {
      const others = PIECES.filter(p => p !== piece);
      piece = others[(Math.random() * others.length) | 0];
      music.turn = false;
      i = 0;
      T0.bpm.rampTo(piece.bpm[lv], 1.5, t);
    }
    const P = piece,
      SC = P.scale,
      k = i % P.steps,
      bar = (i / P.steps) | 0;
    if (k === 0) {
      const was = lv;
      lv = music.want;
      if (lv !== was) T0.bpm.rampTo(P.bpm[lv], 1.5, t);
      if (bar % 4 === 0) dr.triggerAttackRelease(lv === 2 ? P.tense : P.drone, '3m', t, 0.7);
    }
    const p = P.drums[lv][bar % 4 === 3 ? 1 : 0][k],
      h = (o = 0) => 1 + (Math.random() - 0.5) * 0.12 + o;
    if (LOUD[p]) big.triggerAttackRelease(p === 'X' ? 'D1' : 'F1', '8n', t, Math.min(1, LOUD[p] * h()));
    const m = P.mid[lv][k];
    if (LOUD[m])
      mid.triggerAttackRelease(m === 'x' ? 'A1' : 'D2', '16n', t + 0.004, Math.min(1, LOUD[m] * h()));
    if (P.shime[lv][k] === 's') shime.triggerAttackRelease('32n', t, k % 4 ? 0.45 : 0.9);
    if (lv && k % 8 === 6) rim.triggerAttackRelease('A5', '32n', t, 0.6);
    // a set tune where the piece has one, dropped for a bar now and then so it can breathe
    const tune = P.arp && bar % 4 !== 2 && P.arp[lv][k];
    if (tune && tune !== '.')
      koto.triggerAttackRelease(SC[tune.charCodeAt(0) - 97], '8n', t, 0.4 + Math.random() * 0.25);
    else if (k % 2 === 0 && Math.random() < P.koto[lv]) {
      kp = clamp(kp + ((Math.random() * 5) | 0) - 2, 2, 12);
      koto.triggerAttackRelease(SC[kp], '8n', t, 0.35 + Math.random() * 0.45);
      if (Math.random() < 0.18) koto.triggerAttackRelease(SC[Math.max(0, kp - 5)], '4n', t + 0.03, 0.4);
    }
    if (((k === 0 && bar % 2 === 0) || (k === 10 && bar % 4 === 1)) && Math.random() < P.flute[lv]) {
      sp = clamp(sp + ((Math.random() * 5) | 0) - 2, 5, 11);
      const L = k ? '4n' : lv ? '2n' : '1m';
      shak.triggerAttackRelease(SC[sp], L, t, 0.6);
      breath.triggerAttackRelease(L, t, 0.7);
    }
    i++;
  }, '16n');
  music = {
    want: 0,
    out,
    T0,
    N,
    level: () => lv,
    piece: () => piece.name,
    // asks for another piece at the next bar
    turn: false,
    wake() {
      N.getContext().resume();
      T0.start();
      this.vol();
    },
    rest() {
      T0.pause();
      out.gain.rampTo(0, 0.15);
    },
    vol() {
      out.gain.rampTo(musicOn && !game.muted ? (VO.cur ? 0.24 : 0.62) : 0, 0.3);
    },
  };
  music.wake();
  if (game.paused) music.rest();
};
const musicTick = () => {
  if (!music) return;
  let d = 1e9,
    boss = false;
  for (const m of mechs)
    if (m !== game.me && m.alive) {
      d = Math.min(d, m.p.distanceTo(game.pos));
      if (m.kind === 'cassowary') boss = true;
    }
  music.want =
    S.mode !== 'play' || d > 600
      ? 0
      : d < 150 || (boss && d < 320) || game.me.hp.CT < game.me.max.CT * 0.4
        ? 2
        : 1;
};
$('mus').onclick = () => {
  $('mus').blur();
  musicOn = !musicOn;
  try {
    localStorage.setItem('sumi-mech-music', musicOn ? 'on' : 'off');
  } catch {}
  musLabel();
  music?.vol();
};
const musLabel = () => {
  $('mus').textContent = musicOn ? 'Music' : 'No music';
  $('mus').setAttribute('aria-pressed', musicOn);
};
musLabel();

export { music, musicTick, startMusic };
