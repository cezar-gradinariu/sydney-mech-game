// The choices on the start screen: where, what for, and in what weather.
import { $ } from './core.js';
import { PLACE, WEATHER } from './balance.js';
import { WANT, settle, turn } from './weather.js';
import { MAP, goTo } from './maps.js';

const fill = (id, list, now) => {
  $(id).innerHTML = Object.entries(list)
    .map(([k, n]) => `<option value="${k}"${k === now ? ' selected' : ''}>${n}</option>`)
    .join('');
};
fill('oplace', Object.fromEntries(Object.entries(PLACE).map(([k, p]) => [k, p.n])), MAP.id);
$('pdesc').textContent = MAP.d;
$('oplace').onchange = e => {
  // the land is made while the page loads, so a new place means loading it again
  $('go').disabled = true;
  $('go').textContent = 'Grinding the ink…';
  setTimeout(() => goTo(e.target.value), 30);
};

/* ---------- mission, weather and time ---------- */
const brief = () => {
  $('msg').textContent =
    WANT.mission === 'devil'
      ? 'A fortress on six legs is coming for you. Its hull shrugs off most shots until you have broken its guns and legs away.'
      : WANT.mission === 'fox'
        ? 'A gunship is hunting you. Shoot out its weapons to change how it attacks, and its engines to bring it down.'
        : WANT.mission === 'fort'
          ? 'Break into the fortress and destroy every defender, or step on their flag and carry it back to your landing zone.'
          : MAP.city
            ? 'Five waves of hostile mechs are wading into Sydney Harbour. You’re what stands in the way.'
            : 'Five waves of hostile mechs are closing in. You’re what stands in the way.';
};
const LISTS = {
  mission: {
    waves: 'Hold off five waves',
    fort: 'Take the fortress',
    devil: 'Hunt the Thorny Devil',
    fox: 'Hunt the Flying Fox',
  },
  weather: { ...Object.fromEntries(Object.entries(WEATHER).map(([k, w]) => [k, w.n])), random: 'Changing' },
  time: { day: 'Day', night: 'Night', random: 'Either' },
};
try {
  const d = JSON.parse(localStorage.getItem('sumi-mech-brief') || '{}');
  for (const k in LISTS) if (LISTS[k][d[k]]) WANT[k] = d[k];
} catch {}
for (const k in LISTS) {
  fill('o' + k, LISTS[k], WANT[k]);
  $('o' + k).onchange = e => {
    WANT[k] = e.target.value;
    try {
      localStorage.setItem('sumi-mech-brief', JSON.stringify(WANT));
    } catch {}
    turn(true);
    settle();
    brief();
  };
}
brief();
