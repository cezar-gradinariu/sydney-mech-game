// What you are to do, and what you may do as well, with how each of them is going. A mission says so in `aims`; what
// holds for every fight is added here. Each is [words, state, 'also' if it is optional]:
//
//   now    to be done. next: not until something else is
//   keep   kept so far, and only sure when the fight is over
//   done, lost
import { $ } from './core.js';
import { S } from './state.js';
import { mission } from './missions.js';
import { mates } from './squad.js';
import { rivalAims } from './rivals.js';
import { evacAims, leaving } from './evac.js';
import { mercyAims } from './mercy.js';

const MARK = {
  now: ['', 'to do'],
  next: ['', 'later'],
  keep: ['', 'good so far'],
  done: ['✓', 'done'],
  lost: ['✗', 'failed'],
};
// at the end nothing is left open
const settled = ([text, state, also]) => [
  text,
  state === 'done' || state === 'lost'
    ? state
    : (S.won && !also) || (state === 'keep' && (S.won || S.quit))
      ? 'done'
      : 'lost',
  also,
];
const aims = over => {
  const home = mates.filter(q => q.m.alive).length,
    l = [...(mission().aims?.() ?? []), ...rivalAims(), ...mercyAims()];
  if (mates.length)
    l.push([
      `Bring everybody home: ${home} of ${mates.length}`,
      home < mates.length ? 'lost' : 'keep',
      'also',
    ]);
  // once you have called it off, getting away is all there is
  if (leaving()) return [...evacAims(), ...(over ? l.map(settled) : l.filter(a => a[2] || a[1] === 'done'))];
  return over || S.won || S.failed ? l.map(settled) : l;
};
const list = l =>
  `<ul>${l
    .map(
      ([text, state]) =>
        `<li class="${state}"><i role="img" aria-label="${MARK[state][1]}">${MARK[state][0]}</i><span>${text}</span></li>`,
    )
    .join('')}</ul>`;
const aimList = over => {
  const l = aims(over),
    must = l.filter(a => !a[2]),
    also = l.filter(a => a[2]);
  return (
    (must.length ? `<div class="must"><h3>Objectives</h3>${list(must)}</div>` : '') +
    (also.length ? `<div class="also"><h3>Optional</h3>${list(also)}</div>` : '')
  );
};
let shown = '';
const paintAims = () => {
  const html = aimList();
  if (html !== shown) $('aims').innerHTML = shown = html;
};
const lastAims = () => {
  $('did').innerHTML = aimList(true);
};
// all of it, or only what is to be done now
const foldAims = () => {
  const { classList } = $('aims'),
    small = matchMedia('(max-width: 900px), (max-height: 560px)').matches;
  classList.toggle(small ? 'open' : 'short');
};

export { aims, foldAims, lastAims, paintAims };
