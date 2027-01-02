// Start here. Loads everything and boots the game.
import { figures } from './compare.js';
import { CUTS, PARTS, shape } from './shapes.js';
import { bite, danger, hide } from './danger.js';
import { showNow, showSites } from './fireworks.js';
import { $, dicer, rig } from './core.js';
import { G1, S, aim, btn, game, keys, mechs } from './state.js';
import {
  SPAN,
  CLAIMS,
  ATLAS,
  BOSS,
  CROWD,
  ENGINE,
  KIND,
  OPAL,
  GROVE,
  WET,
  PLACE,
  PLATING,
  ROAD,
  ROLE,
  WAVES,
  YOU,
  TACTICS,
  SQUAD,
  WP,
  YARDS,
} from './balance.js';
import { canJump, classOf, heatFlow, jets, leafy } from './kit.js';
import { hall } from './workshop.js';
import { mud, sd, terrain } from './geography.js';
import { darks, pooled, prints } from './underfoot.js';
import { R, U, cam, scene } from './ink.js';
import { solids } from './geometry.js';
import { HS, houses, models, ruins, showHomes, towers } from './city.js';
import './wild.js';
import { roads, toRoad, waysIn } from './roads.js';
import { birds, cars, flocks, lifeStep, noise, walkers } from './life.js';
import { boats, ferries } from './landmarks.js';
import * as streets from './streets.js';
import * as ewar from './ewar.js';
import * as screens from './screens.js';
import * as contacts from './contacts.js';
import * as menders from './menders.js';
import { bridge } from './harbourbridge.js';
import { onSpan, spans, tanks } from './works.js';
import { blast, trucks } from './pit.js';
import { bounce, columns, echoes } from './opal.js';
import { samplesGoal } from './samples.js';
import { clouds, crocs, rain, roosts, tanks as vats } from './jungle.js';
import { trunks } from './gondwana.js';
import { roof } from './geography.js';
import { MAP, inBed, mid } from './maps.js';
import * as claims from './claims.js';
import { keeps, quake } from './props.js';
import { hall as tallwood } from './hall.js';
import { fortStep, startFort } from './fort.js';
import { MISSIONS, job, mission } from './missions.js';
import { bare, lost } from './bosses.js';
import { gust } from './storm.js';
import {
  WANT,
  cooling as soak,
  forecast,
  mySight,
  nextSight,
  setSight,
  settle,
  stormy,
  theirSight,
  turn,
  weather,
} from './weather.js';
import { contactStep, hint, known } from './contacts.js';
import { burning, fell, leaves, light, trees, veil } from './trees.js';
import { cast, deckAt, ground } from './collision.js';
import { boom } from './effects.js';
import { falling, hitSolid, kill } from './demolition.js';
import { ac, master, snd } from './sound.js';
import './weapon-models.js';
import { pose } from './mechs.js';
import './hulks.js';
import { BANK } from './radio-bank.js';
import { ambience } from './ambience.js';
import { lessonStep, skipLesson } from './lesson.js';
import { CAST, talking, voice } from './voices.js';
import { level } from './level.js';
import { VO, loadTape, say, setRadio, tape } from './radio.js';
import { hurt, waterBlast } from './damage.js';
import { flames } from './flamer.js';
import { fireW, loads, msl, scent, shotStep, shots } from './weapons.js';
import './movement.js';
import { place, reset, send, startWave } from './waves.js';
import { dash } from './cockpit.js';
import { setMute, setView, setZoom } from './controls.js';
import { counterStep, dropFlares, flares } from './counter.js';
import {
  HG,
  MINE,
  PICK,
  SOLD,
  cooling,
  fits2,
  load,
  off,
  paintHangar,
  rejet,
  setMech,
  stage,
  toHangar,
  unfit,
  used,
} from './hangar.js';
import { copy as copyFit, fitRole } from './layouts.js';
import { B, bay, closeBay, openBay, pickComp, setX, view2 } from './bay.js';
import { sightOf, think } from './enemies.js';
import { SQ, deploy, lineUp, mates, might, muster, paintSquad, strength } from './squad.js';
import { tactic } from './tactics.js';
import { give, order } from './orders.js';
import { hud } from './hud.js';
import { dry, stains } from './wear.js';
import { craters, dig } from './craters.js';
import { mines, setOff } from './mines.js';
import { lob, shells } from './shells.js';
import { packPart, reachOf } from './pack.js';
import { clods, wood } from './effects.js';
import { hulks } from './litter.js';
import { choices, front } from './brief.js';
import { closeBase, openBase, resume } from './base.js';
import { STORY } from './paper.js';
import { BIN, refuse } from './fitting.js';
import { call, support } from './support.js';
import * as mercy from './mercy.js';
import * as haul from './haul.js';
import * as club from './club.js';
import * as remap from './keys.js';
import * as tuning from './tuning.js';
import './fits.js';
import { callEvac, evacGoal } from './evac.js';
import { airship, airshipStep, build as shearwater } from './airship.js';
import * as films from './film.js';
import * as home from './home.js';
import * as land from './land.js';
import * as holsworthy from './holsworthy.js';
import * as practice from './practice.js';
import * as factions from './factions.js';
import { murk } from './silt.js';
import * as company from './company.js';
import * as career from './career.js';
import * as crew from './crew.js';
import * as quirks from './quirks.js';
import * as second from './second.js';
import * as field from './field.js';
import * as leave from './leave.js';
import * as traits from './traits.js';
import * as assists from './assists.js';
import { advice } from './tin.js';
import { picture } from './pictures.js';
import * as deals from './deals.js';
import { step } from './loop.js';
import { draw, loop } from './render.js';
import { SH } from './shadows.js';
import './physics.js';

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ w: S.mode === 'play' ? Math.max(0, S.wave - 1) : 0 }));
const boot = d => {
  choices();
  setMech();
  reset();
  S.keep = d?.w | 0;
  stage();
  step(0.016);
  draw();
  window.__ready = true;
  paintHangar();
  requestAnimationFrame(loop);
  resume();
  if ($('base').hidden) front(S.keep ? 'ready' : game.front, true);
  $('load')?.remove();
};
hot?.ready ? hot.ready(boot) : boot(hot?.data);
// Handles for the tests in tests/run.mjs. Nothing in the game reads these.
window.__g = {
  SPAN,
  pooled,
  dicer,
  rig,
  HS,
  showHomes,
  ruins,
  dash,
  BOSS,
  CUTS,
  PARTS,
  shape,
  danger,
  bite,
  hide,
  litter: { clods, wood, dry, hulks },
  pit: { blast, trucks },
  OPAL,
  gondwana: { trunks },
  jungle: { clouds, crocs, rain, roosts, vats },
  WET,
  GROVE,
  samplesGoal,
  shadows: SH,
  opal: { bounce, columns, echoes, roof },
  ATLAS,
  advice,
  assists,
  picture,
  ewar,
  contacts,
  screens,
  menders,
  think,
  scene,
  figures,
  showNow,
  showSites,
  sightOf,
  PLACE,
  game,
  mines,
  setOff,
  lob,
  shells,
  packPart,
  reachOf,
  hud,
  mud,
  CAST,
  level,
  lessonStep,
  skipLesson,
  talking,
  voice,
  MISSIONS,
  job,
  mission,
  plan: () => game.plan,
  company,
  career,
  claims,
  CLAIMS,
  // for the campaign’s own things on the battlefield
  keeps: () => keeps,
  quake,
  town: () => tallwood,
  river: { mid, inBed },
  STORY,
  U,
  crew,
  quirks,
  gust,
  stormy,
  leave,
  second,
  field,
  traits,
  deals,
  order,
  openBase,
  BIN,
  closeBase,
  front,
  onSpan,
  cast,
  spans,
  bridge,
  tanks,
  bare,
  lost,
  give,
  SQ,
  deploy,
  lineUp,
  mates,
  might,
  muster,
  tactic,
  TACTICS,
  SQUAD,
  paintSquad,
  strength,
  fits2,
  B,
  openBay,
  closeBay,
  setX,
  view2,
  pickComp,
  bay,
  HG,
  MINE,
  SOLD,
  hall,
  PICK,
  classOf,
  heatFlow,
  leafy,
  canJump,
  jets,
  scent,
  copyFit,
  refuse,
  rejet,
  soak,
  forecast,
  load,
  used,
  WP,
  WAVES,
  YOU,
  loads,
  CROWD,
  ENGINE,
  KIND,
  PLATING,
  ROLE,
  cooling,
  fitRole,
  veil,
  off,
  unfit,
  setMech,
  paintHangar,
  toHangar,
  stage,
  get tape() {
    return tape;
  },
  get ac() {
    return ac;
  },
  get paused() {
    return game.paused;
  },
  snd,
  get master() {
    return master;
  },
  BANK,
  loadTape,
  VO,
  say,
  setRadio,
  set smooth(v) {
    game.smooth = v;
  },
  get phy() {
    return game.physics;
  },
  get ambience() {
    return ambience;
  },
  towers,
  houses,
  homes: models,
  MAP,
  birds,
  boats,
  cars,
  roads,
  toRoad,
  waysIn,
  ROAD,
  lifeStep,
  ferries,
  flocks,
  noise,
  darks,
  prints,
  walkers,
  WANT,
  contactStep,
  blind: () => U.uBlind.value,
  hint,
  known,
  mySight,
  streets,
  nextSight,
  setSight,
  settle,
  theirSight,
  turn,
  weather,
  burning,
  fell,
  leaves,
  light,
  trees,
  terrain,
  sd,
  hitSolid,
  falling,
  shots,
  S,
  G1,
  get me() {
    return game.me;
  },
  mechs,
  aim,
  step,
  draw,
  keys,
  btn,
  cam,
  R,
  startWave,
  send,
  startFort,
  fortStep,
  place,
  kill,
  solids,
  YARDS,
  hurt,
  ground,
  deckAt,
  setView,
  setZoom,
  setMute,
  dropFlares,
  counterStep,
  flares,
  stains,
  craters,
  dig,
  clods,
  msl,
  fireW,
  shotStep,
  flames,
  waterBlast,
  callEvac,
  call,
  support,
  airship,
  airshipStep,
  shearwater,
  home,
  land,
  holsworthy,
  practice,
  films,
  factions,
  evacGoal,
  murk,
  boom,
  get zoom() {
    return game.zoom;
  },
  get muted() {
    return game.muted;
  },
  pose,
  reset,
  mercy,
  haul,
  club,
  remap,
  tuning,
};
