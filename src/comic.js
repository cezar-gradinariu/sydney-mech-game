// What people say in the campaign, laid out as a page of comic: a picture of where it is with a line on it, then a panel for
// whoever is talking. Every answer and every `if` in the story works as it is, because the page is put together from what
// paper.js says. docs/comic says how the pictures and the faces are made.
import { STORY } from './paper.js';

const art = k => `assets/comic/${k}.webp`;
const head = k => `assets/faces/${k}.webp`;
// everybody with a face. Nan is the same woman on either side
const HEADS = new Set(
  'auditor bess celia dot fergus gus hallam halloran iris joss kaye kit len mai mayor minh nan nora pham priya sparrow sunny tyson voss wren'.split(
    ' ',
  ),
);
const faceOf = who => (who === 'oldhand' ? 'nan' : who);
// one flat colour behind each person on a page, in this order. Never pink
const FLATS = ['teal', 'gold', 'sage', 'sand', 'deep', 'orange'];
// more than this many letters is too much for one panel
const FULL = 170;

// how they look while they say it, unless the story says so itself
const LOW =
  /^…|sorry|gone\b|lost\b|rotten|freezing|under the mud|wrecked|dead quiet|worse|broke\b|tents|never came back|ran, |left her umbrella|won’t tell|terrible|nothing at all/i;
const moodOf = (text, part) =>
  /!/.test(text) ? (part === 'won' ? 'glad' : 'sharp') : LOW.test(text) ? 'low' : 'plain';

// which picture opens the page, and the line on it
const sceneOf = key => {
  const [id, part] = key.split('/');
  return part === 'scene' ? `town-${id}` : `${id}-${part === 'talk' ? 'before' : part}`;
};
const lineOf = key => {
  const [id, part] = key.split('/');
  return STORY.captions[id]?.[part];
};
const picture = (pic, line = '') =>
  `<figure><img src="${art(pic)}" alt="">${line && `<figcaption>${line}</figcaption>`}</figure>`;

// how much of a row a panel takes, in hundredths: three short ones, or two. As the flex-basis in styles.css
const SHARE = { few: 27, some: 42, lot: 48 };
// said: { who, p, lines: [[text, mood]] }, one after the other, or { html } for what isn't talk. plain: how to draw
// somebody who has no face
const strip = (key, said, plain) => {
  const part = key.split('/')[1],
    line = lineOf(key),
    flats = {},
    known = new Set(),
    out = line ? [picture(sceneOf(key), line)] : [];
  let right = true,
    row = [];
  // whoever has a row to themselves stands in front of the place, not of a colour
  const end = () => {
    if (row.length === 1 && line)
      Object.assign(row[0], { flat: 'place', back: `<img class="place" src="${art(sceneOf(key))}" alt="">` });
    for (const q of row)
      out.push(
        `<div class="say in-${q.flat}${q.right ? ' right' : ''} ${q.size}${q.p.foe ? ' foe' : ''}">${q.back ?? ''}${
          HEADS.has(faceOf(q.who))
            ? `<img src="${head(`${faceOf(q.who)}-${q.mood}`)}" alt="">`
            : plain(q.who, q.p)
        }<div class="said">${q.lines.map(([t]) => `<p>${t}</p>`).join('')}<span class="who"><b>${q.p.n}</b>${q.job ? ` <small>${q.job}</small>` : ''}</span></div></div>`,
      );
    row = [];
  };
  for (const { html, who, p, lines } of said) {
    if (html) {
      end();
      out.push(html);
      continue;
    }
    // as many panels as it takes
    const panels = [];
    for (const [text, mood] of lines) {
      const last = panels.at(-1),
        long = last?.reduce((n, [t]) => n + t.length, 0) ?? FULL;
      if (long + text.length > FULL || last.length > 1) panels.push([[text, mood]]);
      else last.push([text, mood]);
    }
    for (const lines of panels) {
      right = !right;
      const n = lines.reduce((a, [t]) => a + t.length, 0),
        job = known.has(who) ? '' : p.job,
        size = n < 48 && p.n.length + job.length < 24 ? 'few' : n > 120 ? 'lot' : 'some';
      if (row.reduce((a, q) => a + SHARE[q.size], SHARE[size]) > 98 - row.length) end();
      row.push({
        who,
        p,
        lines,
        right,
        job,
        size,
        flat: (flats[who] ??= FLATS[Object.keys(flats).length % FLATS.length]),
        mood: lines.map(([t, m]) => m ?? moodOf(t, part)).find(m => m !== 'plain') ?? 'plain',
      });
      known.add(who);
    }
  }
  end();
  return out.length ? `<div class="comic">${out.join('')}</div>` : '';
};

export { moodOf, picture, strip };
