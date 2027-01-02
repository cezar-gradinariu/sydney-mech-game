// The tide, where the sea has one: Sydney Harbour and the reef. It starts every fight where the land was drawn, and then
// goes out or comes in, slowly enough to plan for. How high the water stands is G.sea in geography.js, which everything
// that gets wet asks. The numbers are TIDE in balance.js.
import { clamp, lerp } from './core.js';
import { TIDE } from './balance.js';
import { S, game, note } from './state.js';
import { G, drowned, terrain } from './geography.js';
import { MAP } from './maps.js';
import { WANT } from './weather.js';

const T = TIDE.places[MAP.id];
let way = 0,
  size = 1,
  told = 0;
// +1 comes in, -1 goes out. In the campaign it changes from day to day, and is strongest under a new or a full moon.
// Otherwise it goes out by day and comes in at night
const setTide = () => {
  G.sea = told = 0;
  if (!T) return;
  way = game.plan?.tide ?? (['dusk', 'night', 'dark', 'show'].includes(WANT.time) ? 1 : -1);
  const k = Math.abs(Math.cos((WANT.moon ?? 0.125) * Math.PI * 2));
  size = lerp(...TIDE.moon, k);
};
// how high it is so many seconds into a fight
const levelAt = t =>
  T ? size * (way > 0 ? T.in : -T.out) * Math.sin(clamp(t / TIDE.time, 0, 2) * (Math.PI / 2)) : 0;
const tideStep = () => {
  if (!T || S.mode !== 'play') return;
  G.sea = levelAt(S.time);
  // once, when it begins to matter to whoever is near it
  if (!told && S.time > TIDE.tell && Math.abs(terrain(game.pos.x, game.pos.z)) < TIDE.near) {
    told = 1;
    note(way > 0 ? T.comes : T.goes);
  }
};
// for the screen, as in `tide going out, 1.2 m down`
const tideWords = () => {
  if (!T) return '';
  const h = Math.abs(G.sea),
    back = S.time > TIDE.time;
  return h < 0.1
    ? `tide ${S.time > TIDE.time ? 'on the turn' : way > 0 ? 'coming in' : 'going out'}`
    : `tide ${way > 0 !== back ? 'coming in' : 'going out'}, ${h.toFixed(1)} m ${G.sea > 0 ? 'up' : 'down'}`;
};

export { drowned, levelAt, setTide, tideStep, tideWords };
