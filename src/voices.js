// Everybody but Harbour Control: recorded lines of the people in the campaign, over the radio or in the room.
// The file is one short recording after another, and cast-bank.js says where each starts, so only the line that is
// needed is ever unpacked. Nothing here waits for anything: with no recording, no sound or voices off, it stays quiet.
import { CAST } from './cast-bank.js';
import { ac, master } from './sound.js';

const V = { on: false, file: null, wait: null, id: 0, src: null, until: 0 };
const loadCast = () =>
  (V.wait ||= fetch('assets/cast.mp3')
    .then(r => {
      if (!r.ok) throw 0;
      return r.arrayBuffer();
    })
    .then(b => (V.file = b))
    .catch(() => {
      V.wait = null;
    }));
const now = () => performance.now() / 1000;
const talking = () => V.until > now();
const cut = () => {
  V.id++;
  V.until = 0;
  const s = V.src;
  V.src = null;
  try {
    s?.stop();
  } catch {}
};
// a small loudspeaker: no low notes, no high ones, and a little rough
let curve = null;
const speaker = () => {
  curve ??= Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.6) / Math.tanh(2.6));
  const low = ac.createBiquadFilter(),
    rough = ac.createWaveShaper(),
    high = ac.createBiquadFilter();
  low.type = 'highpass';
  low.frequency.value = 320;
  rough.curve = curve;
  high.type = 'lowpass';
  high.frequency.value = 3300;
  low.connect(rough).connect(high);
  return [low, high];
};
// says a line, cutting off whoever was speaking. Gives back how many seconds it takes, or 0 if nothing will be heard.
// radio: over the air rather than in the room. then: called when it is over, unless it was cut off
const voice = (who, text, { radio = false, then } = {}) => {
  cut();
  const at = who && CAST[`${who}|${text}`];
  if (!V.on || !at || !ac || ac.state !== 'running') return 0;
  const { id } = V,
    [from, size, secs] = at;
  V.until = now() + secs + 1.5;
  loadCast()
    .then(() => ac.decodeAudioData(V.file.slice(from, from + size)))
    .then(b => {
      if (id !== V.id) return;
      const s = ac.createBufferSource(),
        g = ac.createGain();
      s.buffer = b;
      g.gain.value = radio ? 1.1 : 1.5;
      if (radio) {
        const [a, z] = speaker();
        s.connect(a);
        z.connect(g);
      } else s.connect(g);
      g.connect(master);
      s.onended = () => {
        if (id !== V.id) return;
        V.src = null;
        V.until = 0;
        then?.();
      };
      V.src = s;
      V.until = now() + b.duration;
      s.start();
    })
    .catch(() => {
      if (id === V.id) V.until = 0;
    });
  return secs;
};
const setVoices = v => {
  V.on = v;
  if (v) loadCast();
  else cut();
};

export { CAST, loadCast, setVoices, talking, voice };
