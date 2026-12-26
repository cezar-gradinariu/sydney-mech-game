// Weather, day and night, and the sights that help you see through them.
import { $, clamp, lerp } from './core.js';
import { MAP } from './maps.js';
import { S, game, note } from './state.js';
import { BLIND, NIGHT, SIGHT, WEATHER, MOD } from './balance.js';
import { kit } from './kit.js';
import { U } from './ink.js';
import { hiss } from './sound.js';

// what was asked for on the start screen. mission is waves, fort, devil or fox. `random` changes from wave to wave
const WANT = { mission: 'waves', weather: 'clear', time: 'day' };
// what it is like now. rain, murk and night run from 0 to 1 and take a while to change
const sky = { kind: 'clear', dark: false, rain: 0, murk: 0, night: 0, far: WEATHER.clear.far };
const VIEWS = ['plain', 'night', 'heat'];
let view = 'plain';

const pick = o => Object.keys(o)[(Math.random() * Object.keys(o).length) | 0];
// `first` at the start of a game, when everything random is chosen afresh
const turn = first => {
  if (WANT.weather !== 'random') sky.kind = WANT.weather;
  else if (first || Math.random() < SIGHT.change) sky.kind = pick(WEATHER);
  if (WANT.time !== 'random') sky.dark = WANT.time === 'night';
  else if (first) sky.dark = Math.random() < 0.5;
};
const settle = () => ease(1e3);
const ease = dt => {
  const w = WEATHER[sky.kind],
    k = 1 - Math.exp(-dt / 6);
  sky.rain = lerp(sky.rain, w.rain, k);
  sky.murk = lerp(sky.murk, w.murk, k);
  // distances are eased by their inverse, so fog rolls in evenly
  sky.far = 1 / lerp(1 / sky.far, 1 / w.far, k);
  sky.night = lerp(sky.night, sky.dark ? 1 : 0, k);
};
// how far eyes reach: the weather, then the dark
const eyes = night => {
  const w = WEATHER[sky.kind];
  return SIGHT.range * w.see * lerp(1, night, sky.night);
};
// metres at which you can make out a mech, and at which they can
const mySight = () => plainSight() * SIGHT.mine * (kit(game.me, 'optics') ? MOD.optics.see : 1);
const plainSight = () => {
  if (view === 'night') return eyes(NIGHT.goggles) * lerp(SIGHT.glare, 1, sky.night);
  if (view === 'heat')
    return (
      SIGHT.heat *
      lerp(1, SIGHT.wetHeat, sky.rain) *
      (MAP.id === 'outback' ? lerp(SIGHT.hotSand, 1, sky.night) : 1)
    );
  return eyes(NIGHT.see);
};
const theirSight = () => eyes(NIGHT.pilots);
const cooling = () =>
  MAP.cool *
  lerp(1, WEATHER.rain.cool, sky.rain) *
  (MAP.id === 'outback' ? lerp(1, NIGHT.desert, sky.night) : 1);

const setSight = v => {
  view = v;
  if (S.mode === 'play') note({ plain: 'Plain sight', night: 'Night vision', heat: 'Thermal sight' }[v]);
};
const nextSight = () => setSight(VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length]);
const words = () => [WEATHER[sky.kind].n, sky.dark && 'night'].filter(Boolean).join(', ');

const weatherStep = dt => {
  ease(dt);
  const inBay = S.mode === 'bay',
    v = S.mode === 'play' ? view : 'plain';
  U.uHold.value = +inBay;
  U.uNight.value = inBay ? 0 : sky.night;
  U.uView.value = VIEWS.indexOf(v);
  U.uRain.value = inBay ? 0 : sky.rain;
  U.uMurk.value = inBay ? 0 : v === 'heat' ? sky.murk * 0.3 : sky.murk;
  U.uFar.value = inBay ? 2500 : v === 'heat' ? 1500 : sky.far;
  U.uDark.value = v === 'plain' ? NIGHT.gloom : NIGHT.gloom * 3;
  const out = S.mode === 'play' && game.me.alive && game.me.off > 0;
  U.uBlind.value = clamp(U.uBlind.value + dt * (out ? BLIND.go : -BLIND.back), 0, 1);
  document.body.classList.toggle('blind', out);
  // straight away once the fight is over
  if (S.mode !== 'play') U.uBlind.value = 0;
  hiss(S.mode === 'play' && !game.paused ? sky.rain : 0);
  document.body.classList.toggle('dark', !inBay && (sky.night > 0.5 || v !== 'plain'));
};
$('sight').onclick = () => {
  $('sight').blur();
  nextSight();
};

export {
  WANT,
  cooling,
  mySight,
  nextSight,
  setSight,
  settle,
  sky as weather,
  theirSight,
  turn,
  weatherStep,
  words,
};
