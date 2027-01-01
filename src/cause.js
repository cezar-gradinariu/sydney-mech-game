// Why somebody went down: who hit them in the last half minute, with what, from where, and what made it worse. `mark` and
// `causeStep` write it down during the fight, `cause` sums it up, and `verdict` and `sketch` put it on the page after it.
// The numbers and the words are CAUSE in balance.js.
import { clamp, wrap } from './core.js';
import { CAUSE, KIND, WP } from './balance.js';
import { foes, game, mechs, ours } from './state.js';
import { mates } from './squad.js';
import { MAP } from './maps.js';
import { chart } from './minimap.js';
import { AREAS } from './report.js';

const { atan2, cos, hypot, max, min, round, sin, PI } = Math;
const old = (t, q) => t - q.t > CAUSE.span;

/* ---------- during the fight ---------- */
// by: who did it, if anybody. how: the gun, the giant, or what else it was
const mark = (m, sec, d, by, how) => {
  if (!ours(m) || m.drone || m.town || !(d > 0)) return;
  const t = game.time,
    l = (m.hits ??= []),
    who = by ?? mechs.find(o => o.boss && o.kind === how),
    last = l.at(-1);
  m.lastly = { sec, by: who, how };
  // one burst is one line
  if (last && last.by === who && last.how === how && t - last.t < CAUSE.burst) {
    last.d += d;
    last.t = t;
    return;
  }
  while (l.length && old(t, l[0])) l.shift();
  const from = who?.p ?? m.p;
  l.push({
    t,
    by: who,
    how,
    d,
    sec,
    x: from.x,
    z: from.z,
    hx: m.p.x,
    hz: m.p.z,
    yaw: m.yaw,
    dark: !!by && !(by.track > 0),
  });
};
let tick = 0;
const causeStep = dt => {
  if ((tick -= dt) > 0) return;
  tick = CAUSE.step;
  const t = game.time;
  for (const m of [game.me, ...mates.map(q => q.m)]) {
    if (!m.alive) continue;
    const w = (m.way ??= []);
    w.push({ t, x: m.p.x, z: m.p.z, off: m.off > 0 });
    while (old(t, w[0])) w.shift();
  }
};

/* ---------- afterwards ---------- */
// which side of somebody a shot came from
const side = q => {
  const a = wrap(atan2(-(q.x - q.hx), -(q.z - q.hz)) - q.yaw),
    b = Math.abs(a);
  return b < PI / 4 ? 'in front' : b > (PI * 3) / 4 ? 'behind' : a > 0 ? 'on the left' : 'on the right';
};
const named = o => (o.rival ? `${o.pilot}’s ${o.K.name}` : o.K.name);
// small enough to be kept in the book of the campaign. Nothing for somebody who is still standing, or who got out
const cause = m => {
  if (m.alive || !m.hits?.length || m.lastly.how === 'eject') return;
  const end = m.hits.at(-1),
    way = (m.way ?? []).filter(q => end.t - q.t <= CAUSE.span),
    by = new Map();
  for (const q of m.hits) {
    if (end.t - q.t > CAUSE.span) continue;
    const key = q.by ?? q.how ?? '',
      o = by.get(key) ?? by.set(key, { d: 0, guns: {}, dark: true }).get(key);
    o.d += q.d;
    o.guns[q.how] = (o.guns[q.how] ?? 0) + q.d;
    o.dark &&= q.dark;
    o.q = q;
  }
  const all = [...by.values()]
      .sort((a, b) => b.d - a.d)
      .filter((o, i) => i < CAUSE.most || o.q === end)
      .map(({ d, guns, dark, q }) => ({
        n: q.by ? named(q.by) : null,
        k: q.by?.kind,
        fixed: q.by?.K.fixed ? 1 : 0,
        how: Object.keys(guns).sort((a, b) => guns[b] - guns[a])[0],
        d: round(d),
        at: [round(q.x), round(q.z)],
        far: round(hypot(q.x - q.hx, q.z - q.hz)),
        side: side(q),
        ...(dark && { dark: 1 }),
        ...(q === end && { last: m.lastly.how }),
      })),
    here = [round(m.p.x), round(m.p.z)];
  // how long they had stood about the same place, and whether the heat had shut them down
  let still = 0;
  for (const q of [...way].reverse()) {
    if (hypot(q.x - way.at(-1).x, q.z - way.at(-1).z) > CAUSE.still.metres) break;
    still = way.at(-1).t - q.t;
  }
  return {
    map: MAP.id,
    sec: m.lastly.sec,
    felled: m.felled ? 1 : 0,
    here,
    all,
    still: round(still),
    off: way.slice(-CAUSE.cold).some(q => q.off) ? 1 : 0,
    first: round(end.t - m.hits.find(q => end.t - q.t <= CAUSE.span).t),
    way: way.filter((_, i) => i % 2 === 0).map(q => [round(q.x), round(q.z)]),
    left: foes().filter(o => !o.K.fixed).length,
  };
};

const a = n => `${/^[AEIOU]/i.test(n) ? 'an' : 'a'} ${n}`,
  cap = s => s[0].toUpperCase() + s.slice(1),
  letter = i => 'ABCDEFGH'[i],
  // with what: a gun, or nothing for a giant, which is its own weapon
  gun = how => (KIND[how] ? '' : (CAUSE.names[how]?.[1] ?? WP[how]?.n.toLowerCase() ?? '')),
  thing = o => o.n ?? cap(CAUSE.names[o.how]?.[0] ?? 'something that fell');
// html: one sentence, the list, and what made it worse. name: 'You', or the pilot
const verdict = (q, i) => {
  const c = q.cause,
    you = i === 0,
    end = c.all.find(o => o.last !== undefined) ?? c.all[0],
    w = end.n && gun(end.last ?? end.how),
    part = c.felled ? 'both legs' : c.sec === 'HD' ? 'the head' : 'the core',
    where =
      end.n && end.far > CAUSE.close
        ? `, ${end.far} m away and ${end.side}`
        : end.n
          ? `, right ${end.side === 'behind' ? 'behind' : end.side}`
          : '',
    who = you ? 'you' : q.name,
    rival = end.n?.includes('’s '),
    line = `${end.n ? cap(rival ? end.n : a(end.n)) : thing(end)} finished ${who}${w ? ` with ${/s$/.test(w) ? w : a(w)}` : ''}${where}. ${c.felled ? 'Both legs were gone' : `The last hit went into ${part}`}.`,
    hidden = c.all.filter(o => o.dark).map(o => o.n),
    guns = c.all.filter(o => o.n).length,
    had = you ? 'You had' : `${q.name} had`,
    worse = [
      c.off && `The heat had shut ${you ? 'you' : 'the mech'} down`,
      c.still >= CAUSE.still.secs && `${had} hardly moved for ${c.still} seconds`,
      guns >= CAUSE.crowd && `${cap(CAUSE.count[guns] ?? `${guns}`)} of them were shooting at once`,
      hidden.length &&
        `Nobody had seen ${hidden.length > 1 ? CAUSE.count[hidden.length] + ' of them' : `the ${hidden[0].replace(/^.*’s /, '')}`}`,
      c.first <= CAUSE.quick &&
        `It was over ${c.first < 2 ? 'at once' : `${c.first} seconds after the first hit`}`,
    ].filter(Boolean);
  return `<section class="cause"><canvas width="480" height="480" data-cause="${i}" role="img" aria-label="Map of the last ${CAUSE.span} seconds"></canvas><div>
    <h4>What brought ${you ? 'you' : q.name} down</h4><p>${line}</p>
    <table><tbody>${c.all.map((o, n) => `<tr><th scope="row"><i>${letter(n)}</i>${thing(o)}</th><td>${o.n ? cap(gun(o.how) || 'its own weight') : ''}</td><td>${o.n ? `${o.far} m, ${o.side}` : ''}</td><td>${o.d} damage</td></tr>`).join('')}</tbody></table>
    ${worse.length ? `<p class="warn">${worse.join('. ')}.</p>` : ''}<p class="meta">The last ${CAUSE.span} seconds. ${you ? 'Your' : 'Their'} path is the dashed line, and the cross is where ${you ? 'you' : 'they'} went down.</p></div></section>`;
};
const verdicts = l => l.map((q, i) => (q.cause ? verdict(q, i) : '')).join('');

// the map of it: their path, and a line from everybody who hit them, thicker for more damage
const sketch = (l, at) => {
  for (const e of at.querySelectorAll('[data-cause]')) {
    const q = l[e.dataset.cause].cause,
      c = e.getContext('2d'),
      S = e.width,
      from = q.all.filter(o => o.n),
      all = [...from.map(o => o.at), q.here, ...q.way],
      [x0, x1] = [min(...all.map(p => p[0])), max(...all.map(p => p[0]))],
      [z0, z1] = [min(...all.map(p => p[1])), max(...all.map(p => p[1]))],
      half = clamp(max(x1 - x0, z1 - z0) * 0.62, ...CAUSE.view),
      mid = [(x0 + x1) / 2, (z0 + z1) / 2],
      k = S / (half * 2),
      X = x => S / 2 + (x - mid[0]) * k,
      Y = z => S / 2 + (z - mid[1]) * k,
      most = max(...q.all.map(o => o.d), 1);
    c.fillStyle = '#e0d7bf';
    c.fillRect(0, 0, S, S);
    // a page opened again in another place has no land to show
    if (q.map === MAP.id) chart(c, mid, half);
    c.lineCap = c.lineJoin = 'round';
    const stroke = (path, colour, w, dash = []) => {
      c.setLineDash(dash);
      c.beginPath();
      path.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Y(z)));
      c.strokeStyle = colour;
      c.lineWidth = w;
      c.stroke();
      c.setLineDash([]);
    };
    for (const o of from) {
      const w = 3 + 9 * (o.d / most);
      stroke([o.at, q.here], '#e0d7bf', w + 5);
      stroke([o.at, q.here], '#cf4d76', w);
    }
    stroke([...q.way, q.here], '#e0d7bf', 10);
    stroke([...q.way, q.here], '#2f6b45', 5, [14, 10]);
    const [hx, hz] = [X(q.here[0]), Y(q.here[1])];
    for (const [colour, w] of [
      ['#e0d7bf', 15],
      ['#181818', 8],
    ]) {
      c.beginPath();
      c.moveTo(hx - 13, hz - 13);
      c.lineTo(hx + 13, hz + 13);
      c.moveTo(hx + 13, hz - 13);
      c.lineTo(hx - 13, hz + 13);
      c.strokeStyle = colour;
      c.lineWidth = w;
      c.stroke();
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '26px Georgia, serif';
    q.all.forEach((o, i) => {
      if (!o.n) return;
      let [x, y] = [X(o.at[0]), Y(o.at[1])];
      // right on top of each other, so the letter moves aside
      const d = hypot(x - hx, y - hz);
      if (d < 46) {
        const w = d > 1 ? atan2(y - hz, x - hx) : i;
        x = hx + cos(w) * 46;
        y = hz + sin(w) * 46;
      }
      c.beginPath();
      c.arc(x, y, 19, 0, 7);
      c.fillStyle = '#cf4d76';
      c.fill();
      c.strokeStyle = '#e0d7bf';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = '#fff';
      c.fillText(letter(i), x, y + 1);
    });
    // how far is far, and which way is north
    const bar = [20, 50, 100, 200, 400].findLast(n => n * k < S * 0.34) ?? 20;
    c.fillStyle = '#e0d7bfd9';
    c.fillRect(10, S - 48, bar * k + 24, 38);
    c.fillRect(S - 46, 10, 36, 46);
    c.fillStyle = '#181818';
    c.fillRect(22, S - 20, bar * k, 4);
    c.font = '20px Georgia, serif';
    c.textAlign = 'left';
    c.fillText(`${bar} m`, 22, S - 33);
    c.textAlign = 'center';
    c.fillText('N', S - 28, 44);
    c.beginPath();
    c.moveTo(S - 28, 14);
    c.lineTo(S - 20, 31);
    c.lineTo(S - 36, 31);
    c.fill();
  }
};

export { cause, causeStep, mark, sketch, verdicts };
