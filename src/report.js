// The squad after a fight, side by side: who drove what, what it did, what is left of it, and what mending it costs.
// The pictures are in pictures.js.
import { $ } from './core.js';
import { KIND, SEC } from './balance.js';
import { STORY } from './paper.js';
import { face } from './faces.js';
import { picture } from './pictures.js';
import { dawn } from './slip.js';
import { roster } from './squad.js';
import { sketch, verdicts } from './cause.js';

const AREAS = {
  HD: 'head',
  CT: 'core',
  LT: 'left torso',
  RT: 'right torso',
  LA: 'left arm',
  RA: 'right arm',
  LL: 'left leg',
  RL: 'right leg',
};
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`),
  cash = n => `$${n.toLocaleString('en-AU')}k`,
  some = (n, one, more) => `${n} ${n === 1 ? one : more}`,
  bar = (k, c = '') =>
    `<span class="bar ${c}"><i style="transform:scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})"></i></span>`,
  sum = (l, f) => l.reduce((a, q) => a + f(q), 0);
// somebody the story knows by name, or nobody in particular
const looks = n => [...STORY.crew, ...STORY.recruits].find(p => p.n === n)?.look ?? {};
// `more`: what a campaign adds for each of them, as html: title, news and xp
const column = (q, i, l, more) => {
  const lost = SEC.filter(s => q.hp[s] <= 0 && s !== 'CT').map(
      s => KIND[q.k].places?.[s]?.toLowerCase() ?? AREAS[s],
    ),
    wreck = !q.alive || q.hp.CT <= 0,
    top = Math.max(1, ...l.map(o => Math.max(o.did, o.took))),
    { title = '', news = '', xp = '', look } = more?.(q, i) ?? {},
    row = (n, v, tail = '') => `<div><dt>${n}</dt><dd>${v}</dd>${tail}</div>`;
  return `<article class="after${wreck ? ' wreck' : ''}">
    <header>${face({ look: look ?? looks(q.name), n: q.name })}<div><h4>${q.name}</h4><small>${title}</small>${news}</div></header>
    <figure><div class="shot" data-shot="${i}"></div><figcaption>${q.n ? `${esc(q.n)}, ` : ''}${KIND[q.k].name}, ${KIND[q.k].t} t</figcaption></figure>
    <dl>
      ${row('Damage done', q.did, bar(q.did / top))}
      ${row('Damage taken', q.took, bar(q.took / top, 'low'))}
      ${row('Kills', `${q.kills}${q.assists ? `, ${some(q.assists, 'assist', 'assists')}` : ''}`)}
      ${row('Armour left', wreck ? 'Wreck' : `${Math.round(q.left * 100)}%`)}
      ${q.cost == null ? '' : row('Repairs', q.loan ? 'Not ours' : q.cost ? cash(q.cost) : 'None')}
    </dl>
    <p class="gone">${lost.length ? `Lost: ${lost.join(', ')}` : wreck ? 'Core destroyed' : 'Nothing missing'}</p>
    ${xp}
  </article>`;
};
// `foot`: buttons, beside the sums
const squadReport = (l, more, foot = '') => {
  const bill = l.some(q => q.cost != null);
  return `<div class="line" style="--n:${l.length}">${l.map((q, i) => column(q, i, l, more)).join('')}</div>
    <div class="sums"><span>Damage done <b>${sum(l, q => q.did)}</b></span><span>Damage taken <b>${sum(l, q => q.took)}</b></span><span>${some(
      sum(l, q => q.kills),
      'kill',
      'kills',
    )}</span>${bill ? `<span>Repairs in all <b>${cash(sum(l, q => (q.loan ? 0 : q.cost)))}</b></span>` : ''}${foot}</div>`;
};
// the pictures, once their places are on the page
const hang = (l, at) => {
  for (const e of at.querySelectorAll('[data-shot]')) {
    const q = l[e.dataset.shot];
    try {
      const c = picture(q, 480, 384, dawn(480, 384));
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', `${q.name}: ${KIND[q.k].name} after the fight`);
      e.replaceChildren(c);
    } catch (e) {
      // the figures matter more than the picture
      console.warn('No picture of the mech', e);
    }
  }
};

// after a single mission: by itself, and again from the end screen
const showReport = () => {
  const l = roster();
  $('aarh').textContent = $('et').textContent;
  $('aarp').textContent = $('res').textContent;
  $('aarb').innerHTML = squadReport(l) + verdicts(l);
  hang(l, $('aarb'));
  sketch(l, $('aarb'));
  if (!$('aar').open) $('aar').showModal();
  // not on the button: whoever still holds a key down would press it
  $('aarh').focus({ preventScroll: true });
  $('aar').scrollTop = 0;
};
$('squadrep').onclick = showReport;
const putAway = () => $('aar').open && $('aar').close();
$('aarx').onclick = putAway;
$('aar').addEventListener('close', () => $('again').focus({ preventScroll: true }));
$('aar').addEventListener('keydown', e => e.stopPropagation());

export { AREAS, hang, putAway, showReport, squadReport };
