// The choices on the start screen: where to fight.
import { $ } from './core.js';
import { PLACE } from './balance.js';
import { MAP, goTo } from './maps.js';

const fill = (id, list, now) => {
  $(id).innerHTML = Object.entries(list)
    .map(([k, n]) => `<option value="${k}"${k === now ? ' selected' : ''}>${n}</option>`)
    .join('');
};
fill('oplace', Object.fromEntries(Object.entries(PLACE).map(([k, p]) => [k, p.n])), MAP.id);
$('pdesc').textContent = MAP.d;
if (!MAP.city)
  $('msg').textContent = 'Five waves of hostile mechs are closing in. You’re what stands in the way.';
$('oplace').onchange = e => {
  // the land is made while the page loads, so a new place means loading it again
  $('go').disabled = true;
  $('go').textContent = 'Grinding the ink…';
  setTimeout(() => goTo(e.target.value), 30);
};
