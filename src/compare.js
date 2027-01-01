// Any two mechs side by side: yours, the company's, those in the yard, or the enemy's. The figures are worked out the
// way a fight does, so what is better here is better there.
import { $ } from './core.js';
import { ARMOUR, CM, ENGINE, EWAR, KIND, MOD, RNG, SEC, SIGHT, USUAL, WP } from './balance.js';
import { S } from './state.js';
import { jets, mounts } from './kit.js';
import { HG, SLOT, PICK, cooling, lively, load, off, plate, quick, sight } from './hangar.js';
import { fitted } from './squad.js';
import { copy } from './layouts.js';
import { C } from './company.js';
import { alone } from './pictures.js';

const nf = (v, d = 0) => (Number.isFinite(v) ? v.toFixed(d).replace('-', '−') : '–');
const sum = (l, f) => l.reduce((a, q) => a + f(q), 0);
/* ---------- what there is to compare ---------- */
// [value, name], in groups
const driver = m => {
  const who = C.d.mine === m.id ? 'yours' : C.d.pilots.find(p => p.mech === m.id)?.name;
  return who ? `, ${who}` : '';
};
const groups = () => {
  const l = [],
    kinds = k => `${KIND[k].name}, ${KIND[k].t} t`;
  if (C.on) {
    if (S.mode === 'bay') l.push(['In the bay', [['now:' + HG.kind, `${kinds(HG.kind)}, as it is now`]]]);
    const own = m => ['own:' + m.id, `${kinds(m.k)}${m.loan ? ', on loan' : ''}${driver(m)}`],
      // two of a kind need telling apart
      count = q =>
        q.map(([v, n], i) => [v, q.some(([, o], j) => o === n && j !== i) ? `${n} (${i + 1})` : n]);
    l.push(['The company’s', count(C.d.mechs.map(own))]);
    if (C.d.yard.length) l.push(['For sale in the yard', count(C.d.yard.map(own))]);
  } else l.push(['Yours, as you have them', PICK.map(k => ['now:' + k, kinds(k)])]);
  l.push(['Yours, as they come', PICK.map(k => ['std:' + k, `${kinds(k)}, standard`])]);
  l.push([
    'The enemy’s',
    Object.keys(KIND)
      .filter(k => !KIND[k].mine)
      .flatMap(k => KIND[k].fits.map((f, i) => [`foe:${k}:${i}`, `${kinds(k)}, ${f.n}`])),
  ]);
  return l;
};
/* ---------- the figures ---------- */
const guns = (K, sl) => {
  const has = s => K.built?.[s] ?? sl[s],
    ids = mounts(K)
      .map(has)
      .filter(w => WP[w]?.dmg),
    l = ids.map(w => WP[w]);
  return {
    list: mounts(K).map(s => [SLOT[s] ?? 'Spine', WP[has(s) ?? 'none'].n]),
    hit: sum(l, w => w.dmg * (w.cnt || 1)),
    dps: sum(l, w => (w.dmg * (w.cnt || 1)) / w.cd),
    hot: sum(l, w => w.heat / w.cd),
    reach: Math.max(0, ...ids.map(w => RNG[w][0])),
  };
};
const chassis = K => ({
  // the nearest an enemy's eyes come to nothing: standing still, on a clear day
  seen: SIGHT.range * (1 - (K.camo ?? 0) * EWAR.hide.still),
  t: K.t,
  size: K.sc * 100,
  mounts: K.slots.length,
  turn: K.turn * 57.3,
  torso: (K.tors || USUAL.tors) * 57.3,
});
// one of yours, with whatever is in the bay's workings for its kind
const mine = (k, hp) => {
  const K = KIND[k],
    act = lively(k),
    has = ENGINE[HG.eng[k]].power > 0,
    J = jets({ K, mod: HG.mod[k], hp: {} });
  return {
    ...chassis(K),
    room: K.t - K.base,
    slots: sum(Object.values(K.room), n => n),
    speed: K.spd * quick(k) * act.spd * 3.6,
    // to nine tenths of it
    start: has ? 2.3 / ((K.acc || USUAL.acc) * act.acc) : Infinity,
    turn: K.turn * act.turn * 57.3,
    torso: (K.tors || USUAL.tors) * act.turn * 57.3,
    jump: J.lift ? K.burn * J.burn : 0,
    lift: K.jv * J.lift * 100,
    burns: J.hot,
    armour: sum(SEC, s => plate(k, s) * (hp?.[s] ?? 1)),
    core: plate(k, 'CT') * (hp?.CT ?? 1),
    still: cooling(k, 0),
    run: cooling(k, 1),
    sight: sight(k),
    stray: off(k, 0),
    strayRun: off(k, 1),
    full: load(k),
    cm: CM[HG.lo[k].CM].n,
    eng: ENGINE[HG.eng[k]].n,
    ...guns(K, HG.lo[k]),
  };
};
const foe = (k, i) => {
  const K = KIND[k],
    f = K.fits[i];
  return {
    ...chassis({ ...K, slots: ['RA', 'LA', 'LT', 'RT'].filter(s => f[s]) }),
    speed: K.spd * 3.6,
    start: 2.3 / (K.acc || USUAL.acc),
    armour: sum(SEC, s => ARMOUR[s] * K.hp),
    core: ARMOUR.CT * K.hp,
    cm: CM[f.cm ?? K.cm].n,
    ...guns({ slots: ['RA', 'LA', 'LT', 'RT'].filter(s => f[s]) }, f),
  };
};
const figures = v => {
  const [from, id, i] = v.split(':');
  if (from === 'foe') return { name: KIND[id].name, ...foe(id, +i) };
  if (from === 'now') return { name: KIND[id].name, ...mine(id) };
  if (from === 'std') return { name: KIND[id].name, ...fitted({ k: id, f: 'std' }, k => mine(k)) };
  const m = [...C.d.mechs, ...C.d.yard].find(m => m.id === +id);
  return { name: KIND[m.k].name, proto: m.proto, ...fitted(m, k => mine(k, m.hp)) };
};
// name, 1 when more of it is better, -1 when less is and 0 when it depends, which figure, how it is written, and what
// to call it in a sentence
const ROWS = [
  ['The mech itself'],
  ['Weight', 0, 't', v => `${v} t`],
  ['Weight left for parts and armour', 1, 'room', v => `${nf(v, 1)} t`, 'room for parts'],
  ['Slots for parts', 1, 'slots', v => nf(v)],
  ['Gun mounts', 1, 'mounts', v => nf(v), 'gun mounts'],
  ['Size, against a Frilled Lizard', -1, 'size', v => `${nf(v)}%`, 'being hard to hit'],
  ['Seen from, standing still', -1, 'seen', v => `${nf(v)} m`, 'hiding'],
  ['Moving'],
  ['Top speed', 1, 'speed', v => `${nf(v)} km/h`, 'speed'],
  ['Nearly at top speed after', -1, 'start', v => `${nf(v, 1)} s`, 'getting going'],
  ['Legs turn', 1, 'turn', v => `${nf(v)}° a second`, 'turning'],
  ['Body turns', 1, 'torso', v => `${nf(v)}° a second`],
  ['Jets burn for', 1, 'jump', v => `${nf(v, 1)} s`],
  ['Jets lift, against a Frilled Lizard', 1, 'lift', v => `${nf(v)}%`, 'jumping'],
  ['Heat of the jets, a second', -1, 'burns', v => nf(v, 1)],
  ['Lasting'],
  ['Armour', 1, 'armour', v => nf(v), 'armour'],
  ['Armour on the core', 1, 'core', v => nf(v)],
  ['Cooling, standing', 1, 'still', v => `${nf(v, 1)} a second`],
  ['Cooling, running', 1, 'run', v => `${nf(v, 1)} a second`, 'cooling'],
  ['Fighting'],
  ['Damage, everything once', 1, 'hit', v => nf(v), 'damage at once'],
  ['Damage a second', 1, 'dps', v => nf(v, 1), 'damage a second'],
  ['Heat a second, firing it all', -1, 'hot', v => nf(v, 1), 'cool guns'],
  ['Longest range', 1, 'reach', v => `${nf(v)} m`, 'range'],
  ['Sees as far as', 1, 'sight', v => `${nf(v)} m`, 'sight'],
  ['Shots stray at 300 m, standing', -1, 'stray', v => `±${nf(v, 1)} m`],
  ['Shots stray at 300 m, running', -1, 'strayRun', v => `±${nf(v, 1)} m`, 'aim on the run'],
];
// [which is better: 0, 1 or null, by what share]
const better = (more, a, b) => {
  if (!more || !Number.isFinite(a) || !Number.isFinite(b)) return [null, 0];
  const top = Math.max(Math.abs(a), Math.abs(b)),
    gap = top ? Math.abs(a - b) / top : 0;
  return gap < 0.01 ? [null, 0] : [(a > b ? 1 : -1) * more > 0 ? 0 : 1, gap];
};
/* ---------- the page ---------- */
// it stands over its figures, as it is
const figure = v => {
  const [from, id, i] = v.split(':'),
    whole = { hp: {}, alive: true },
    m = from === 'own' && [...C.d.mechs, ...C.d.yard].find(m => m.id === +id),
    drawn = alone(
      m
        ? { k: m.k, fit: m.fit, hp: m.hp, alive: m.hp.CT > 0 }
        : from === 'foe'
          ? { k: id, foe: +i, ...whole }
          : from === 'std'
            ? { k: id, f: 'std', ...whole }
            : { k: id, fit: copy(id), ...whole },
      360,
      360,
    ),
    c = document.createElement('canvas');
  c.width = drawn.width;
  c.height = drawn.height;
  c.getContext('2d').drawImage(drawn, 0, 0);
  return c;
};
const pick = { a: '', b: '' },
  SEL = { a: 'cmpa', b: 'cmpb2' };
const table = () => {
  const l = [figures(pick.a), figures(pick.b)],
    wins = [[], []],
    cell = (f, r, q, i) =>
      `<td class="${q === i ? 'up' : q === 1 - i ? 'down' : ''}">${f[r[2]] == null ? '–' : r[3](f[r[2]])}${q === i ? '<b aria-label="better">✓</b>' : ''}</td>`;
  const twins = l[0].name === l[1].name,
    // which column is which, over every group
    head = n =>
      `<tr><th scope="colgroup">${n}</th>${l.map((f, i) => `<th scope="col">${twins ? ['This one', 'Beside it'][i] : f.name}</th>`).join('')}</tr>`,
    half = ROWS.findIndex(r => r[0] === 'Lasting');
  const rows = ROWS.map(r => {
    if (r.length === 1) return head(r[0]);
    const [q, gap] = better(r[1], l[0][r[2]], l[1][r[2]]);
    if (q != null && r[4]) wins[q].push([gap, r[4]]);
    return `<tr><td>${r[0]}</td>${l.map((f, i) => cell(f, r, q, i)).join('')}</tr>`;
  });
  const list = f => f.list.map(([s, n]) => `<span><small>${s}</small> ${n}</span>`).join('');
  const on = [
    head('What is on it'),
    `<tr><td>Guns</td>${l.map(f => `<td class="on">${list(f)}</td>`).join('')}</tr>`,
    `<tr><td>Engine</td>${l.map(f => `<td>${f.eng ?? '–'}</td>`).join('')}</tr>`,
    `<tr><td>Against missiles</td>${l.map(f => `<td>${f.cm}</td>`).join('')}</tr>`,
    `<tr><td>Weight in use</td>${l.map(f => `<td>${f.full ? `${f.full} of ${f.t} t` : '–'}</td>`).join('')}</tr>`,
  ];
  // in a sentence each: where it is ahead, by the most first
  const names = twins ? ['The first', 'The second'] : [`The ${l[0].name}`, `The ${l[1].name}`],
    best = wins.map(w =>
      w
        .sort((a, b) => b[0] - a[0])
        .slice(0, 3)
        .map(q => q[1]),
    );
  $('cmpt').innerHTML = [rows.slice(0, half), rows.slice(half), on]
    .map(q => `<tbody>${q.join('')}</tbody>`)
    .join('');
  [pick.a, pick.b].forEach((v, i) => $('cmpf').children[i].replaceChildren(figure(v)));
  $('cmps').textContent = wins.flat().length
    ? best
        .map(
          (w, i) =>
            `${names[i]} ${w.length ? `is ahead most in ${w.join(', ').replace(/, ([^,]*)$/, ' and $1')}` : 'is ahead in nothing'}.`,
        )
        .join(' ')
    : 'No difference at all.';
  $('cmpn').textContent = [
    pick.a.startsWith('foe') || pick.b.startsWith('foe')
      ? 'Enemies carry no engines, sinks or sights of their own to compare. Their armour is for one of them against you alone on Normal.'
      : '',
    l.some(f => f.proto) ? 'What a prototype does isn’t counted.' : '',
  ]
    .filter(Boolean)
    .join(' ');
};
const same = (l, v) => l.some(([, q]) => q.some(([w]) => w === v));
const paint = () => {
  const l = groups();
  for (const k of ['a', 'b']) {
    $(SEL[k]).innerHTML = l
      .map(
        ([n, q]) =>
          `<optgroup label="${n}">${q.map(([v, t]) => `<option value="${v}"${v === pick[k] ? ' selected' : ''}>${t}</option>`).join('')}</optgroup>`,
      )
      .join('');
  }
  table();
};
const tonnes = v => {
  const [from, id] = v.split(':');
  return KIND[from === 'own' ? [...C.d.mechs, ...C.d.yard].find(m => m.id === +id).k : id].t;
};
// `v`: the one to start from. Beside it goes whatever weighs most nearly the same
const compare = v => {
  const l = groups(),
    all = l[0][1].length > 1 ? l[0][1] : [...l[0][1], ...l[1][1]];
  pick.a = same(l, v) ? v : same(l, 'now:' + HG.kind) ? 'now:' + HG.kind : l[0][1][0][0];
  pick.b =
    all
      .map(([w]) => w)
      .filter(w => w !== pick.a)
      .sort((p, q) => Math.abs(tonnes(p) - tonnes(pick.a)) - Math.abs(tonnes(q) - tonnes(pick.a)))[0] ??
    'std:frilled';
  paint();
  $('cmp').showModal();
  $('cmp').scrollTop = 0;
};
for (const k of ['a', 'b'])
  $(SEL[k]).onchange = e => {
    pick[k] = e.target.value;
    table();
  };
$('cmpswap').onclick = () => {
  [pick.a, pick.b] = [pick.b, pick.a];
  paint();
};
$('cmpx').onclick = () => $('cmp').close();
// its keys are its own: the bay behind it has a use for Escape and A and D
$('cmp').addEventListener('keydown', e => e.stopPropagation());
$('cmp').onclick = e => e.target === $('cmp') && $('cmp').close();
for (const b of document.querySelectorAll('.compare')) b.onclick = () => compare();

export { compare, figures };
