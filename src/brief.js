// The choices on the start screen: where, what for, and in what weather.
import { $ } from './core.js';
import { LEVEL, PLACE, WEATHER } from './balance.js';
import { WANT, settle, skyName, turn, weather } from './weather.js';
import { MAP, goTo } from './maps.js';
import { MISSIONS, fits, job, mission } from './missions.js';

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
  $('msg').textContent = mission().brief;
  $('olevel').title = LEVEL[WANT.level].d;
  // some are only done at night, whatever was asked for
  $('otime').disabled = !!mission().time;
  // and the fireworks need a clear sky
  $('oweather').disabled = weather.show;
  $('oweather').value = weather.show ? 'clear' : WANT.weather;
};
const LISTS = {
  // only what can happen here
  mission: Object.fromEntries(
    Object.entries(MISSIONS)
      .filter(([k]) => fits(k))
      .map(([k, m]) => [k, m.n]),
  ),
  weather: {
    ...Object.fromEntries(Object.entries(WEATHER).map(([k]) => [k, skyName(k)])),
    random: 'Changing',
  },
  time: {
    day: 'Day',
    night: 'Moonlit night',
    dark: 'Night, no moon',
    ...(MAP.city && { show: 'New Year’s Eve' }),
    random: 'Any',
  },
  level: Object.fromEntries(Object.entries(LEVEL).map(([k, l]) => [k, l.n])),
};
try {
  const d = JSON.parse(localStorage.getItem('sumi-mech-brief') || '{}');
  for (const k in LISTS) if (LISTS[k][d[k]] || (k === 'mission' && MISSIONS[d[k]])) WANT[k] = d[k];
} catch {}
for (const k in LISTS) {
  fill('o' + k, LISTS[k], k === 'mission' ? job() : WANT[k]);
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
turn(true);
settle();
brief();
