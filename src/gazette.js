// The morning paper after a big fight in the campaign: a headline, who did what, what was knocked down and who is cross
// about it. company.js asks for one and keeps it with the result, base.js shows it. What counts as a big fight is GAZETTE
// in balance.js. No dice in here, so a paper never changes what happens next.
import { $ } from './core.js';
import { GAZETTE, KIND } from './balance.js';
import { G1, mechs } from './state.js';
import { STORY } from './paper.js';
import { view } from './brief.js';

const WHERE = {
  sydney: 'on the harbour',
  forest: 'in the tall timber',
  outback: 'in the Red Centre',
  mountains: 'in the high country',
  front: 'on the broken ground',
  reef: 'on the coral coast',
  yards: 'in the Rust yards',
  plain: 'on the Nullarbor',
  pit: 'in the Pilbara',
  opal: 'in the opal caves',
  range: 'at Holsworthy',
  jungle: 'in the far north',
  menindee: 'at Menindee',
  gondwana: 'in Gondwana',
  tasman: 'on the Tasman coast',
};
const SMALL = [
  'For sale: one piano, dropped once.',
  'Lost: a grey cat called Admiral. Last seen asleep on a missile rack.',
  'The ferry is back to every twenty minutes, give or take.',
  'Wanted: a crane driver who isn’t nervous.',
  'The bakery by the slip opens at five as usual. The front window is another matter.',
  'Found: one left boot, size 14, a metre deep in the road.',
  'Choir practice is in the boat shed until the hall has a roof again.',
  'Whoever borrowed the council’s ladder is asked to bring it back. It’s the only one.',
  'Tide tables are two cents, or free with a loaf.',
];
const NUMBERS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
];
const count = n => NUMBERS[n] ?? String(n),
  many = (n, one, more) => `${count(n)} ${n === 1 ? one : more}`,
  cap = s => s[0].toUpperCase() + s.slice(1),
  list = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]),
  low = s => s.replace(/^The /, 'the ');

// J: the job, R: how it went, as company.js has it
const report = (J, R, day) => {
  const giants = mechs.filter(m => m.boss && !m.alive).map(m => m.K.name),
    { crushed, felled } = G1,
    all = (R.squad ?? []).reduce((a, q) => a + (q.kills || 0), 0);
  if (J.practice || J.dare || R.how === 'left') return null;
  if (J.job && !giants.length && all < GAZETTE.kills && felled < GAZETTE.felled) return null;
  const at = WHERE[J.place],
    pick = l => l[day % l.length],
    down = many(all, 'machine', 'machines'),
    text = [];
  const head = giants.length
    ? `${list(giants)} brought down ${at}`
    : R.won
      ? all >= GAZETTE.many
        ? `${cap(count(all))} machines wrecked ${at}`
        : pick([`Day won ${at}`, `Quiet again ${at}`, `Fight won ${at}`])
      : pick([`Company beaten ${at}`, `Company driven off ${at}`, `Fight lost ${at}`]);
  text.push(
    R.won
      ? `${STORY.company} won a fight ${at} yesterday.${all ? ` When the smoke cleared there ${all === 1 ? 'was' : 'were'} ${down} on the ground.` : ' Nobody had to fire much.'}`
      : `${STORY.company} came off worse ${at} yesterday${all ? `, with ${down} of the other side’s left behind` : ''}.`,
  );
  const best = (R.squad ?? []).map((q, i) => [q, i]).sort((a, b) => b[0].kills - a[0].kills)[0];
  if (best?.[0].kills > 1 && best[0].kills < all) {
    const [q, i] = best;
    text.push(
      `${i ? `${q.name}, in a ${KIND[q.k].name},` : `The one in front was a ${KIND[q.k].name}, which`} accounted for ${count(q.kills)}.`,
    );
  }
  const broken = [
    felled && many(felled, 'tower', 'towers'),
    crushed && many(crushed, 'house', 'houses'),
  ].filter(Boolean);
  if (broken.length)
    text.push(
      `${cap(list(broken))} came down with ${felled + crushed === 1 ? 'it' : 'them'}. ${pick(['The council has asked who is paying.', 'Anybody missing a roof should ask at the town hall.', 'Nobody was home, which is lucky, and nobody is home now either.'])}`,
    );
  const gone = (R.crew ?? []).filter(q => q.what === 'dead').map(q => q.n);
  if (gone.length) text.push(`${list(gone)} didn’t come home.`);
  if (R.word === 'shot')
    text.push('A pilot who had given up was shot. People here won’t forget that in a hurry.');
  if (R.word === 'freed') text.push('A pilot who gave up was allowed to walk home, and did.');
  const by = [...(R.standing ?? [])].sort((a, b) => a[1] - b[1]),
    name = f => STORY.factions[f].n,
    [cross, , pleased] = [by[0], 0, by.at(-1)];
  if (cross?.[1] < 0) text.push(`${name(cross[0])} had no comment. We’re told it was a loud one.`);
  if (pleased?.[1] > 0) text.push(`Somebody at ${low(name(pleased[0]))} called it money well spent.`);
  return {
    day: day + 1,
    place: J.place,
    head,
    text,
    small: [0, 4].map(i => SMALL[(day + i) % SMALL.length]),
  };
};

/* ---------- on the page ---------- */
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const paperCard = p =>
  p
    ? `<button class="gazcard" data-act="paper"><small>${GAZETTE.n}, day ${p.day}</small><b>${esc(p.head)}</b><em>Read the paper</em></button>`
    : '';
const openPaper = p => {
  if (!p) return;
  $('gazb').innerHTML =
    `<header><small>Day ${p.day}</small><h2 id="gazh">${GAZETTE.n}</h2><small>Two cents</small></header>
    <h3>${esc(p.head)}</h3>
    <figure><img src="${view(p.place)}" alt=""></figure>
    <div class="cols">${p.text.map(t => `<p>${esc(t)}</p>`).join('')}</div>
    <aside><h4>Notices</h4>${p.small.map(t => `<p>${esc(t)}</p>`).join('')}</aside>`;
  $('gaz').showModal();
  $('gaz').scrollTop = 0;
};
$('gazx').onclick = () => $('gaz').close();

export { openPaper, paperCard, report };
