// The start page. Home has two doors: the campaign, and a fight right now. Behind the second one is the map: where, what
// for, in what weather and with whom. A place that isn't loaded is flown to first, and you power up once you are there.
import { $ } from './core.js';
import { BOSS, LEVEL, PLACE, WEATHER } from './balance.js';
import { S, game } from './state.js';
import { WANT, forecast, settle, skyName, stormy, turn } from './weather.js';
import { MAP, goTo, here } from './maps.js';
import { MISSIONS, fits, job } from './missions.js';
import { TINTS } from './ink.js';
import { ground, spot, untangle } from './atlas.js';
import { icon } from './icons.js';
import { C, act } from './company.js';
import { stored } from './saves.js';
import { STORY } from './paper.js';

const view = k => `assets/views/${k}.webp`;
const FRONT = 'sumi-mech-front',
  // the place on show, which may not be the one that is loaded
  pick = { place: '' };
const missions = () => Object.keys(MISSIONS).filter(k => fits(k, pick.place));
// the mission asked for, or the waves where it can't happen
const wanted = () => (fits(WANT.mission, pick.place) ? WANT.mission : 'waves');
// what most of the ground looks like in every place
const BARE = ['outback', 'menindee', 'pit', 'yards', 'plain', 'opal', 'front'],
  land = () =>
    Object.fromEntries(Object.keys(PLACE).map(k => [k, TINTS[k][BARE.includes(k) ? 'ground' : 'grass']]));

/* ---------- what can be chosen ---------- */
// a giant is drawn as itself
const drawing = k =>
  BOSS[k] ? `<svg class="mi" aria-hidden="true"><use href="#i-${k}"/></svg>` : icon(`j:${k}`);
const SKY = {
  weather: {
    n: 'Weather',
    of: () => ({
      ...Object.fromEntries(Object.keys(WEATHER).map(k => [k, [skyName(k, pick.place), `q:${k}`]])),
      ...(stormy(pick.place) && { storm: [`${skyName('storm', pick.place)} on its way`, 'q:storm'] }),
      random: ['Changing', 'q:any'],
    }),
    // fireworks need a clear sky
    held: () => (time() === 'show' ? 'clear' : null),
  },
  time: {
    n: 'Time',
    of: () => ({
      day: ['Day', 'q:day'],
      ...(!PLACE[pick.place]?.under && { dusk: ['Sunset', 'q:dusk'] }),
      night: ['Moonlit night', 'q:night'],
      dark: ['Night, no moon', 'q:dark'],
      ...(pick.place === 'sydney' && { show: ['New Year’s Eve', 'q:show'] }),
      random: ['Any', 'q:any'],
    }),
    // some missions are only done at night, whatever was asked for
    held: () => MISSIONS[wanted()].time ?? null,
  },
  level: {
    n: 'Difficulty',
    of: () => Object.fromEntries(Object.entries(LEVEL).map(([k, l]) => [k, [l.n, `q:${k}`, l.d]])),
    held: () => null,
  },
};
const now = k => SKY[k].held() ?? (SKY[k].of()[WANT[k]] ? WANT[k] : Object.keys(SKY[k].of())[0]);
function time() {
  return now('time');
}
const keep = () => {
  try {
    localStorage.setItem('sumi-mech-brief', JSON.stringify(WANT));
  } catch {}
  turn(true);
  settle();
  paintPlan();
};

/* ---------- the map ---------- */
const paintMap = () => {
  $('pmap').innerHTML =
    ground({ at: MAP.id, to: pick.place, land: land(), name: 'fight' }) +
    Object.keys(PLACE)
      .map(p => {
        const { left, top, way, up } = spot(p),
          // what can only be done here
          own = Object.keys(MISSIONS).filter(k => MISSIONS[k].place === p);
        return `<div class="spot${way < 0 ? ' west' : ''}${up ? ' up' : ''}" style="left:${left}%;top:${top}%"><button class="dest" data-place="${p}" aria-pressed="${p === pick.place}">${PLACE[p].n}</button>${
          own.length
            ? `<div class="pins">${own.map(k => `<button class="pin" data-place="${p}" data-duty="${k}" aria-pressed="${p === pick.place && k === wanted()}" title="${MISSIONS[k].n}" aria-label="${MISSIONS[k].n}, ${PLACE[p].n}">${drawing(k)}</button>`).join('')}</div>`
            : ''
        }</div>`;
      })
      .join('');
  untangle($('pmap'));
};
const paintView = () => {
  const ink = document.querySelector('[data-drawn=ink]').ariaPressed === 'true';
  $('pview').src = view(pick.place === 'sydney' && ink ? 'sydneyInk' : pick.place);
};
const paintPlan = () => {
  if ($('start').dataset.at === 'fight') paintMap();
  const P = PLACE[pick.place],
    k = wanted(),
    focus = document.activeElement?.dataset;
  paintView();
  $('pname').textContent = P.n;
  // how warm it will be, unless nobody knows yet
  $('pdesc').textContent =
    `${P.d}${now('time') === 'random' ? '' : ` ${forecast(pick.place, now('weather'), now('time'))}.`}`;
  $('omission').innerHTML = missions()
    .map(
      q =>
        `<button class="duty" data-duty="${q}" aria-pressed="${q === k}">${drawing(q)}<span>${MISSIONS[q].n}</span></button>`,
    )
    .join('');
  $('msg').textContent = MISSIONS[k].brief;
  for (const s in SKY) {
    const l = SKY[s].of(),
      held = SKY[s].held(),
      on = now(s);
    $(`o${s}`).innerHTML = `<p>${SKY[s].n} <b>${l[on][0]}</b></p><div>${Object.entries(l)
      .map(
        ([q, [n, art, d]]) =>
          `<button data-${s}="${q}" aria-pressed="${q === on}"${held && q !== on ? ' disabled' : ''} title="${n}${d ? `. ${d}` : ''}" aria-label="${SKY[s].n}: ${n}">${icon(art)}</button>`,
      )
      .join('')}</div>`;
  }
  // only the harbour can be drawn in two ways
  $('drawn').hidden = pick.place !== 'sydney';
  paintGo();
  // the button that was pressed has been drawn again
  const [a, v] = Object.entries(focus ?? {}).at(-1) ?? [];
  if (a && !document.activeElement?.dataset[a])
    document.querySelector(`#plan [data-${a}="${v}"]`)?.focus({ preventScroll: true });
};
// what the big buttons do: start, or go there first
const paintGo = () => {
  const far = !here(pick.place);
  for (const i of ['go', 'go2', 'bgo'])
    $(i).textContent = !window.__ready
      ? 'Grinding the ink…'
      : far
        ? `Fly to ${PLACE[pick.place].n}`
        : S.keep
          ? `Resume at wave ${S.keep + 1}`
          : 'Power up';
  $('here').textContent = MAP.n;
  $('herem').textContent = MISSIONS[job()].n;
  $('hereb').textContent = MISSIONS[job()].brief;
};
// true when the place has to be loaded first: the land is made while the page loads
const fly = () => {
  if (here(pick.place)) return false;
  for (const i of ['go', 'go2', 'bgo']) {
    $(i).disabled = true;
    $(i).textContent = 'Flying…';
  }
  try {
    sessionStorage.setItem(FRONT, 'ready');
  } catch {}
  setTimeout(() => goTo(pick.place), 30);
  return true;
};
$('plan').addEventListener('click', e => {
  const { dataset } =
    e.target.closest('[data-place],[data-duty],[data-weather],[data-time],[data-level]') ?? {};
  if (!dataset) return;
  const { place, duty: j } = dataset;
  if (place) {
    pick.place = place;
    if (WANT.time === 'show' && place !== 'sydney') WANT.time = 'day';
    if (WANT.time === 'dusk' && PLACE[place].under) WANT.time = 'day';
  }
  if (j) WANT.mission = j;
  for (const s in SKY) if (dataset[s]) WANT[s] = dataset[s];
  keep();
});

/* ---------- home, the map, and having arrived ---------- */
const paintHome = () => {
  const { d } = C;
  $('campd').textContent = d
    ? `Day ${d.day}, act ${act()} of ${STORY.acts}. $${d.money.toLocaleString('en-AU')}k in the bank.`
    : 'You run a mech company that owes money, and hold a piece of paper that says somebody else’s water is yours. Four acts, five endings.';
  $('campgo').textContent = d ? 'Carry on' : 'Begin';
  $('anew').hidden = !d;
};
// quiet: nobody pressed anything, so nothing gets the ring round it
const front = (at = game.front, quiet = false) => {
  game.front = $('start').dataset.at = at;
  if (at === 'home') paintHome();
  else paintPlan();
  if (!quiet) $({ home: 'fight', fight: 'go', ready: 'now' }[at]).focus({ preventScroll: true });
};
// after look.js has heard it
$('drawn').addEventListener('click', paintView);
$('fight').onclick = () => front('fight');
$('pback').onclick = () => front('home');
$('tomap').onclick = () => front('fight');
$('now').onclick = () => $('go').onclick();
addEventListener('keydown', e => {
  if (
    e.code !== 'Escape' ||
    $('start').hidden ||
    game.front === 'home' ||
    document.querySelector('dialog[open]')
  )
    return;
  front(game.front === 'ready' ? 'fight' : 'home');
});
addEventListener('resize', () => game.front === 'fight' && !$('start').hidden && untangle($('pmap')));

// once everything is loaded. The files import each other in circles, so nothing above may use them any sooner
const choices = () => {
  pick.place = MAP.id;
  try {
    const d = stored('sumi-mech-brief') ?? {};
    for (const k in SKY) if (SKY[k].of()[d[k]]) WANT[k] = d[k];
    if (MISSIONS[d.mission]) WANT.mission = d.mission;
  } catch {}
  try {
    // just flown in
    if (sessionStorage.getItem(FRONT)) game.front = 'ready';
    sessionStorage.removeItem(FRONT);
  } catch {}
  turn(true);
  settle();
};

export { choices, fly, front, paintGo, view };
