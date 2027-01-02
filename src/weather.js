// Weather, day and night, and the sights that help you see through them.
import { $, V, clamp, lerp, dice } from './core.js';
import { MAP } from './maps.js';
import { S, game, note } from './state.js';
import {
  AIR,
  BLIND,
  BOW,
  GALE,
  PUDDLE,
  SHADOW,
  SKIES,
  NIGHT,
  PLACE,
  SHOW,
  SIGHT,
  SMOKE,
  SPELL,
  WEATHER,
} from './balance.js';
import { glass } from './kit.js';
import { mission } from './missions.js';
import { U, sundown } from './ink.js';
import { hiss } from './sound.js';

// what was asked for on the start screen. spell: a heatwave or a cold snap, which only a campaign has. mission is a name from missions.js, level one from LEVEL. `random` changes from wave to wave
// time: day, dusk (sunset, which never ends), night (with a moon), dark (without), show (New Year's Eve, only in the harbour) or random. moon: its phase, if a campaign knows what day it is
const WANT = { mission: 'waves', weather: 'clear', time: 'day', level: 'normal', moon: null, spell: null };
// what it is like now. rain, murk and night run from 0 to 1 and take a while to change
const sky = {
  kind: 'clear',
  dark: false,
  // sunset: whether it is, and from 0 to 1
  low: false,
  dusk: 0,
  // fireworks: see fireworks.js
  show: false,
  rain: 0,
  // the ground stays wet for a while
  wet: 0,
  murk: 0,
  night: 0,
  moon: 0,
  phase: 0.5,
  far: WEATHER.clear.far,
  // which sort of clear sky it is, and how much of each cloud there is just now
  look: 'bands',
  cloud: { ...SKIES.sorts.bands },
  // the rainbow: how clear it is, and the seconds it has left
  bow: 0,
  left: 0,
  soaked: false,
  // a storm that is on its way or here, and what the air is like in it. See storm.js
  front: null,
  over: null,
  dim: 0,
  // what the weather does to how mechs cool, to how far shots stray, and to guns with moving parts
  cool: 1,
  sway: 1,
  grit: 0,
};
// where the light comes from: the sun, the moon, or nowhere much
const SUN = U.uSun.value.clone(),
  LOW = V(-0.83, 0.12, -0.5).normalize(),
  MOON = V(-0.76, 0.36, -0.54).normalize(),
  STARS = V(-0.01, 1, -0.01).normalize();
// the moon on a day of the campaign: 0 is new, 0.5 full
const phaseOn = day => (NIGHT.first + day / 29.5) % 1,
  shine = p => {
    const k = (1 - Math.cos(p * 6.283)) / 2;
    return k < NIGHT.least ? 0 : k;
  };
// which sort of storm a place can get, if any
const stormy = (place = MAP.id) =>
  PLACE[place]?.under ? null : PLACE[place]?.dust ? 'dust' : GALE.wet.includes(place) ? 'cyclone' : null;
// what the air is like now
const air = () => sky.over ?? WEATHER[sky.kind];
const VIEWS = ['plain', 'night', 'heat'];
let view = 'plain';

const pick = o => Object.keys(o)[(dice() * Object.keys(o).length) | 0];
// `first` at the start of a game, when everything random is chosen afresh
const turn = first => {
  if (first || dice() < SIGHT.change) newSky(first);
  // some things are only done at night
  let time = mission().time ?? WANT.time;
  if (time === 'show' && !MAP.city) time = 'dark';
  sky.show = time === 'show';
  const storm = stormy() && !sky.show && WANT.weather;
  if (first) {
    sky.over = null;
    sky.front = storm === 'storm' ? { soon: true } : storm === 'random' && dice() < GALE.odds.any ? {} : null;
  }
  // nobody lets them off in the rain
  if (sky.show) sky.kind = 'clear';
  else if (MAP.under) sky.kind = 'clear';
  // before a storm the sky is clear, and while there is one nothing else counts
  else if (WANT.weather === 'storm') sky.kind = 'clear';
  else if (WANT.weather !== 'random') sky.kind = WANT.weather;
  else if (first || dice() < SIGHT.change) sky.kind = pick(WEATHER);
  if (time === 'random') {
    if (!first) return;
    time = ['day', 'day', 'dusk', 'night', 'dark'][(dice() * 5) | 0];
  }
  sky.low = time === 'dusk' && !MAP.under;
  sky.dark = !['day', 'dusk'].includes(time);
  sky.phase = time === 'dark' || sky.show ? 0 : (WANT.moon ?? 0.5);
  sky.moon = sky.dark ? shine(sky.phase) : 0;
};
// another clear sky than the last. At the start of a game its clouds also lie elsewhere
const newSky = first => {
  if (first) U.uDrift.value = dice();
  const any = (SKIES.at[MAP.id] ?? Object.keys(SKIES.sorts)).filter(k => k !== sky.look);
  sky.look = any[(dice() * any.length) | 0];
};
const settle = () => {
  ease(1e3);
  Object.assign(sky, { bow: 0, left: 0, soaked: false });
};
// a rainbow comes when hard rain gives way to sun, and to nothing else
const bowStep = dt => {
  if (sky.rain > BOW.soaked) sky.soaked = true;
  const fair = sky.kind === 'clear' && !sky.over && !sky.dark && !sky.low && !MAP.under;
  if (!fair) sky.left = 0;
  else if (sky.soaked && sky.rain < BOW.from) {
    sky.soaked = false;
    sky.left = BOW.last;
  }
  sky.left = Math.max(0, sky.left - dt);
  sky.bow = clamp(sky.bow + (sky.left > BOW.fade ? dt : -dt) / BOW.fade, 0, 1);
};
const ease = dt => {
  const w = air(),
    k = 1 - Math.exp(-dt / (sky.front?.i >= 0 ? GALE.ease : 6));
  sky.rain = lerp(sky.rain, w.rain, k);
  sky.wet = Math.max(sky.rain, sky.wet - dt / PUDDLE.dry);
  sky.murk = lerp(sky.murk, w.murk, k);
  sky.dim = lerp(sky.dim, w.dim ?? 0, k);
  sky.cool = lerp(sky.cool, w.cool ?? 1, k);
  sky.sway = lerp(sky.sway, w.sway ?? 1, k);
  sky.grit = lerp(sky.grit, w.grit ?? 0, k);
  // distances are eased by their inverse, so fog rolls in evenly
  sky.far = 1 / lerp(1 / sky.far, 1 / (w.far * (MAP.haze ?? 1)), k);
  sky.night = lerp(sky.night, sky.dark ? 1 : 0, k);
  sky.dusk = lerp(sky.dusk, sky.low ? 1 : 0, k);
  const c = SKIES.sorts[sky.look];
  for (const i in c) sky.cloud[i] = lerp(sky.cloud[i], c[i], k);
};
// the weather lifts, whatever was asked for. secs: as if that much time had gone by
const clearUp = (secs = 0) => {
  sky.kind = 'clear';
  if (secs) ease(secs);
};
// what gets through the clouds
const moonlight = () => sky.moon * (1 - 0.7 * sky.murk) * (1 - 0.6 * sky.rain);
// how much the sun shines, for shadows: none at night, in rain, fog or a cave
const sunshine = () =>
  MAP.under
    ? 0
    : clamp(1 - sky.night * 3, 0, 1) * clamp(1 - sky.murk * 4, 0, 1) * clamp(1 - sky.rain * 4, 0, 1);
// what throws shadows, and how dark they are. The sun hands over to the moon at dusk, when neither throws any
const lamp = () =>
  sky.night < 0.5 || MAP.under
    ? { from: sky.low ? LOW : SUN, high: sky.low ? SHADOW.dusk : SHADOW.high, k: sunshine() }
    : { from: MOON, high: SHADOW.high, k: SHADOW.moon * moonlight() * clamp(sky.night * 3 - 2, 0, 1) };
// how far eyes reach: the weather, then the dark. g: a sight that helps with either
const eyes = (night, g = {}) => {
  const w = air();
  // a moon helps everybody, but not through goggles
  const lit = night === NIGHT.goggles ? 1 : sky.show ? SHOW.sight : lerp(1, NIGHT.moon, moonlight());
  // and not far at all through a jungle
  return (
    SIGHT.range *
    (MAP.see ?? 1) *
    Math.min(1, w.see * (g.murk ?? 1)) *
    lerp(1, Math.min(1, night * (g.dark ?? 1) * lit), sky.night)
  );
};
// metres at which you can make out a mech, and at which they can
const mySight = () => plainSight(glass(game.me)) * SIGHT.mine * (glass(game.me).see ?? 1);
const plainSight = g => {
  if (view === 'night') return eyes(NIGHT.goggles) * lerp(SIGHT.glare, 1, sky.night);
  if (view === 'heat')
    return (
      SIGHT.heat *
      (g.heat ?? 1) *
      (g.dry ? 1 : lerp(1, SIGHT.wetHeat, sky.rain)) *
      (sky.over?.heat ?? 1) *
      haze(g)
    );
  return eyes(NIGHT.see, g);
};
// warm things stand out in cold air, and hardly at all where the ground is as hot as they are. Some sights know better
const haze = g => {
    const { step, least, most } = SIGHT.air,
      k = clamp(1 - (warmth() - AIR.fair) * step, least, most);
    return g.dry ? Math.max(1, k) : k;
  },
  // how much further off somebody can be made out by the heat of their jets, by whoever looks for heat
  jetted = (m, o) =>
    o.flush > 0 && (m === game.me ? view === 'heat' : glass(m).heat) ? 1 + SIGHT.jets.k * o.flush : 1;
const theirSight = () => eyes(NIGHT.pilots);
// and with what is in their head. They look through whichever side of it is best
const sightWith = m => {
  const g = glass(m);
  return (
    Math.max(eyes(NIGHT.pilots, g), g.heat ? SIGHT.heat * g.heat * (sky.over?.heat ?? 1) * haze(g) : 0) *
    (g.see ?? 1) *
    // a scope needs a steady hand
    (g.far && Math.abs(m.v) < 1 ? g.far : 1)
  );
};
// how many times as much smoke as anybody somebody sees through. You have to look for heat to do it
const piercing = m =>
  m === game.me && view !== 'heat' ? 1 : glass(m).pierce ? Infinity : m === game.me ? SMOKE.thermal : 1;
// degrees in a place. night, dusk: from 0 to 1
const degrees = (P, night, dusk, spell) =>
    P.temp + P.night * Math.max(night, dusk * AIR.dusk) + (P.under ? 0 : (SPELL[spell]?.deg ?? 0)),
  // and how well a mech cools there, where 1 is as it was drawn. cool: what the weather does to that
  sheds = (P, deg, cool = 1) =>
    clamp(1 - (deg + (P.humid ?? 0) - AIR.fair) * AIR.step, AIR.from, AIR.to) * cool;
const warmth = () => degrees(MAP, sky.night, sky.dusk, WANT.spell),
  cooling = () => sheds(MAP, warmth(), sky.cool);
// both in words, as in `41°, cooling −32%`
const tells = (P, deg, k) => {
  const by = Math.round((k - 1) * 100);
  return `${Math.round(deg)}°${P.humid ? ', humid' : ''}${by ? `, cooling ${by < 0 ? '−' : '+'}${Math.abs(by)}%` : ''}`;
};
const airNow = () => tells(MAP, warmth(), cooling());
// what to expect somewhere. A storm isn't there yet, so it doesn't count
const forecast = (place, kind, time, spell) => {
  const P = PLACE[place],
    deg = degrees(P, +['night', 'dark', 'show'].includes(time), +(time === 'dusk'), spell);
  return tells(P, deg, sheds(P, deg, P.under ? 1 : (WEATHER[kind]?.cool ?? 1)));
};

const setSight = v => {
  view = v;
  if (S.mode === 'play') note({ plain: 'Plain sight', night: 'Night vision', heat: 'Thermal sight' }[v]);
};
const nextSight = () => setSight(VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length]);
// inland, what hides things is dust
const skyName = (k, place = MAP.id) =>
  PLACE[place]?.under
    ? 'Underground'
    : k === 'storm'
      ? { dust: 'Dust storm', cyclone: 'Cyclone' }[stormy(place)]
      : k === 'fog' && PLACE[place]?.dust
        ? 'Dust haze'
        : WEATHER[k].n;
const words = () =>
  [
    skyName(sky.over ? 'storm' : sky.kind),
    !MAP.under && SPELL[WANT.spell]?.n.toLowerCase(),
    sky.low ? 'sunset' : sky.dark && (sky.show ? 'fireworks' : sky.moon ? 'moonlight' : 'no moon'),
  ]
    .filter(Boolean)
    .join(', ');

const weatherStep = dt => {
  ease(dt);
  bowStep(dt);
  const inBay = S.mode === 'bay',
    v = S.mode === 'play' ? view : 'plain';
  U.uHold.value = +inBay;
  // it is never light down there, and never quite dark: the opal sees to that
  U.uNight.value = inBay ? 0 : MAP.under ? lerp(NIGHT.under, 0.97, sky.night) : Math.max(sky.night, sky.dim);
  sundown(inBay ? 0 : sky.dusk);
  U.uDusk.value = inBay ? 0 : sky.dusk * sunshine();
  U.uShaft.value = 1 - sky.night * 0.94;
  U.uSun.value.copy(inBay ? SUN : sky.low ? LOW : !sky.dark ? SUN : sky.moon ? MOON : STARS);
  // what the sight in your head makes of it, on the screen too
  const g = v === 'plain' && !inBay ? glass(game.me) : {},
    shine = MAP.under && !inBay ? NIGHT.glow : moonlight();
  U.uMoon.value.set(g.dark ? Math.max(shine, NIGHT.owl * g.dark) : shine, sky.phase);
  U.uView.value = VIEWS.indexOf(v);
  U.uCloud.value.set(sky.cloud.band, sky.cloud.heap, sky.cloud.row);
  U.uCover.value = sky.cloud.shade;
  U.uBow.value = inBay ? 0 : sky.bow;
  U.uRain.value = inBay ? 0 : sky.rain;
  const wet = inBay || MAP.under ? 0 : sky.wet;
  U.uWet.value = Math.min(1, wet);
  U.uEdge.value =
    wet > 1 ? lerp(PUDDLE.full, PUDDLE.flood, (wet - 1) * 2) : lerp(PUDDLE.none, PUDDLE.full, wet);
  U.uMurk.value = inBay ? 0 : v === 'heat' ? sky.murk * 0.3 : sky.murk / (g.murk ?? 1);
  U.uFar.value = inBay ? 2500 : v === 'heat' ? 1500 : Math.min(2500, sky.far * (g.murk ?? 1));
  U.uDark.value =
    NIGHT.gloom *
    (g.dark ?? 1) *
    (v === 'plain' ? lerp(NIGHT.black, NIGHT.pale, sky.show ? SHOW.pale : moonlight()) : 3);
  const out = S.mode === 'play' && game.me.alive && game.me.off > 0;
  U.uBlind.value = clamp(U.uBlind.value + dt * (out ? BLIND.go : -BLIND.back), 0, 1);
  document.body.classList.toggle('blind', out);
  // straight away once the fight is over
  if (S.mode !== 'play') U.uBlind.value = 0;
  hiss(S.mode === 'play' && !game.paused ? Math.min(1.3, Math.max(sky.rain, sky.over?.roar ?? 0)) : 0);
  document.body.classList.toggle('dark', !inBay && (sky.night > 0.5 || v !== 'plain'));
};
$('sight').onclick = () => {
  $('sight').blur();
  nextSight();
};

export {
  WANT,
  airNow,
  clearUp,
  cooling,
  forecast,
  jetted,
  mySight,
  piercing,
  sightWith,
  nextSight,
  phaseOn,
  setSight,
  settle,
  shine,
  sky as weather,
  skyName,
  stormy,
  lamp,
  theirSight,
  turn,
  weatherStep,
  words,
};
