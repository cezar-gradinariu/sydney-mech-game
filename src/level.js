// How hard it is: chosen on the start screen, or for a whole campaign. The numbers are LEVEL in balance.js.
import { LEVEL } from './balance.js';
import { game } from './state.js';
import { WANT } from './weather.js';

const level = () => LEVEL[game.plan?.level ?? WANT.level] ?? LEVEL.normal;

export { level };
