// Harbour Control and the cockpit computer: who speaks, when, and in what voice.
import { $, clamp, wrap } from './core.js';
import { S, aim, foes, game, note } from './state.js';
import { ac, blast, master } from './sound.js';
import { BANK } from './radio-bank.js';
import { setVoices, talking, voice } from './voices.js';

/* ---------- radio: Claude's voices on claude.ai, the browser's own speech anywhere else ---------- */
const VO = { on: false, ns: null, ready: false, q: [], cur: null, cd: {}, gap: 0, hold: 0, id: 0 };
try {
  VO.on = localStorage.getItem('sumi-mech-radio') === 'on';
} catch {}
const WHO = {
  ctl: { n: 'Harbour Control', voice: 'rounded', rate: 1.12, pitch: 1 },
  cpu: { n: 'Currawong', voice: 'glassy', rate: 1.18, pitch: 1.35 },
};
(async () => {
  try {
    VO.ns = window.claude?.use ? await window.claude.use('tts') : null;
  } catch {}
  VO.ready = true;
})();
const webVoice = () => {
  const v = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  return v.find(v => /en[-_]AU/i.test(v.lang)) || v.find(v => /en[-_]GB/i.test(v.lang)) || v[0];
};
const web = (text, w) =>
  new Promise((ok, no) => {
    if (!('speechSynthesis' in window)) {
      no({ code: 'none' });
      return;
    }
    const u = new SpeechSynthesisUtterance(text),
      v = webVoice();
    if (v) u.voice = v;
    u.lang = v?.lang || 'en-AU';
    u.rate = w.rate;
    u.pitch = w.pitch;
    u.volume = game.muted ? 0 : 1;
    u.onend = ok;
    u.onerror = e => no({ code: e.error });
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
const hush = () => {
  cutTape();
  VO.q.length = 0;
  VO.id++;
  VO.cur = null;
  try {
    VO.ns?.stop?.();
  } catch {}
  try {
    window.speechSynthesis?.cancel();
  } catch {}
  $('radio').style.opacity = 0;
};
let tape = null,
  tapeP = null,
  tapeSrc = null;
const loadTape = () =>
  (tapeP ||= fetch('assets/radio.mp3')
    .then(r => {
      if (!r.ok) throw 0;
      return r.arrayBuffer();
    })
    .then(b => new OfflineAudioContext(1, 1, 24000).decodeAudioData(b))
    .then(b => (tape = b))
    .catch(() => {
      tapeP = null;
    }));
const playTape = text =>
  new Promise((ok, no) => {
    const c = BANK[text];
    if (!c || !tape || !ac) return no({ code: 'no_tape' });
    const s = ac.createBufferSource(),
      g = ac.createGain();
    s.buffer = tape;
    g.gain.value = 1.5;
    s.connect(g).connect(master);
    s.onended = () => {
      if (tapeSrc === s) tapeSrc = null;
      ok();
    };
    tapeSrc = s;
    s.start(0, c[0], c[1]);
  });
const cutTape = () => {
  const s = tapeSrc;
  tapeSrc = null;
  try {
    s?.stop();
  } catch {}
};
const crackle = () => blast(2600, 1500, 0.09, 0.16, 1.5, 'bandpass');
const speak = async l => {
  cutTape();
  // only something urgent gets this far while somebody is speaking
  voice(null);
  const id = ++VO.id,
    w = WHO[l.who];
  VO.cur = l;
  $('radio').innerHTML = `<b>${w.n}</b> `;
  $('radio').append(l.text);
  $('radio').style.opacity = 1;
  crackle();
  let err = null;
  const wait = ms => new Promise(r => setTimeout(r, ms)),
    long = 1800 + l.text.length * 62;
  // muted, still loading, or resting after a rate limit: the words stay on screen
  const rec = l.who === 'ctl' && BANK[l.text];
  if (rec && !game.muted && !tape) {
    await Promise.race([loadTape(), wait(2500)]);
    if (id !== VO.id) return;
  }
  if (game.muted) await wait(long);
  else if (rec && tape && ac) {
    await Promise.race([playTape(l.text).catch(() => {}), wait(rec[1] * 1000 + 900)]);
    if (id === VO.id) cutTape();
  } else if (!VO.ready || VO.hold > performance.now()) await wait(long);
  else
    try {
      await Promise.race([
        VO.ns ? VO.ns.speak(l.text, { voice: w.voice, rate: w.rate, language: 'en' }) : web(l.text, w),
        wait(long + 7000),
      ]);
    } catch (e) {
      err = e?.code || 'failed';
    }
  if (id !== VO.id) return;
  if (err === 'rate_limited') VO.hold = performance.now() + 25000;
  if (err === 'not_granted') {
    setRadio(false);
    note('Voices are turned off for this page');
    return;
  }
  if (err) await wait(long * 0.7);
  if (id !== VO.id) return;
  crackle();
  VO.cur = null;
  VO.gap = 0.5;
  $('radio').style.opacity = 0;
};
// pri 3 cuts in, 2 waits its turn, 1 is dropped if anyone is talking
const say = (who, text, pri = 2, key = text, cd = 8, ttl = 6) => {
  if (!VO.on || (VO.cd[key] || 0) > game.time) return;
  VO.cd[key] = game.time + cd;
  const l = { who, text, pri, till: game.time + ttl };
  if (VO.cur) {
    if (pri === 3 && VO.cur.pri < 3) {
      VO.q.length = 0;
      speak(l);
      return;
    }
    if (pri === 1) return;
  }
  if (pri === 1 && VO.q.length) return;
  VO.q.push(l);
  VO.q.sort((a, b) => b.pri - a.pri);
  VO.q.length = Math.min(VO.q.length, 3);
};
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];
const ri = a => a[(Math.random() * a.length) | 0],
  DIST = [
    'fifty',
    'one hundred',
    'one hundred and fifty',
    'two hundred',
    'two hundred and fifty',
    'three hundred',
  ];
let vt = 0;
const radioTick = dt => {
  if (!VO.on) return;
  VO.gap -= dt;
  // not while somebody else is speaking
  if (!VO.cur && VO.gap <= 0 && !talking()) {
    while (VO.q.length && VO.q[0].till < game.time) VO.q.shift();
    if (VO.q.length) speak(VO.q.shift());
  }
  if ((vt -= dt) > 0 || S.mode !== 'play' || S.dead) return;
  vt = 0.4;
  if (game.me.heat > 82 && !(game.me.off > 0)) say('cpu', 'Heat critical.', 2, 'heat', 14, 2);
  if (game.me.hp.CT < game.me.max.CT * 0.35) say('cpu', 'Core armour failing. Find cover.', 3, 'core', 45);
  let n = null,
    nd = 300;
  for (const m of foes())
    if (m.ai.see && m.track > 0 && !m.K.fixed && !m.boss) {
      const d = m.p.distanceTo(game.pos);
      if (d < nd) {
        nd = d;
        n = m;
      }
    }
  if (n) {
    const a = wrap(Math.atan2(-(n.p.x - game.pos.x), -(n.p.z - game.pos.z)) - aim.y);
    if (Math.abs(a) > 1.15)
      say(
        'ctl',
        `${n.K.name}, ${DIST[clamp(Math.round(nd / 50) - 1, 0, 5)]} metres, ${Math.abs(a) > 2.2 ? 'behind you' : a > 0 ? 'on yer left' : 'on yer right'}!`,
        1,
        'bear',
        11,
        2,
      );
  }
};
const setRadio = v => {
  VO.on = v;
  try {
    localStorage.setItem('sumi-mech-radio', v ? 'on' : 'off');
  } catch {}
  for (const b of document.querySelectorAll('.rad')) b.setAttribute('aria-pressed', v);
  $('rad').textContent = v ? 'Radio on' : 'Radio off';
  setVoices(v);
  if (v) loadTape();
  if (!v) hush();
  else if (S.mode === 'play') {
    VO.cd = {};
    say('ctl', 'Radio check. Harbour Control here. Loud and clear, lad.');
  }
};
for (const b of document.querySelectorAll('.rad'))
  b.onclick = () => {
    b.blur();
    setRadio(!VO.on);
  };
setRadio(VO.on);

export { NUM, VO, WHO, hush, loadTape, radioTick, ri, say, setRadio, tape };
