// Cockatoo Island, a piece at a time: what is ours, what the rest costs in rent, and what the bank does when we can't
// pay. Nothing here draws anything (see base.js and isle.js). The numbers are LAND in balance.js, the words LANDS in
// harbour.js.
import { COMPANY, LAND } from './balance.js';
import { C, pay, save } from './company.js';

const PIECES = Object.keys(LAND.pieces);
// mine: what we own, in the order we bought it. red: the day we began to owe more than we have. lost: what the bank has
// taken since you last looked
const state = () =>
  (C.d.land ??= {
    // a campaign from before there was land to buy keeps what it has built on
    mine: PIECES.filter(k => LAND.pieces[k].rooms.some(r => C.d.home?.lv[r])),
    red: null,
    lost: null,
  });
const owned = k => state().mine.includes(k),
  whole = () => PIECES.every(owned),
  // the piece a room stands on. The airship stands on none
  under = room => PIECES.find(k => LAND.pieces[k].rooms.includes(room)),
  // whether something can be built there
  ground = room => (LAND.fun.includes(room) ? whole() : !under(room) || owned(under(room)));
// a day's rent for what isn't ours, and what it costs to look after what is
const dues = () => PIECES.reduce((a, k) => a + LAND.pieces[k][owned(k) ? 'keep' : 'rent'], COMPANY.bank);
const buy = (k, name) => {
  const { cost } = LAND.pieces[k];
  if (owned(k) || cost > C.d.money) return false;
  pay(-cost, `Bought: ${name}`);
  state().mine.push(k);
  save();
  return true;
};
// days until the bank takes a piece, or nothing when it has no reason to
const notice = () => {
  const L = state();
  return L.red == null || !L.mine.length ? null : Math.max(1, L.red + LAND.grace - C.d.day);
};
// some days have gone by
const landStep = name => {
  const L = state();
  if (C.d.money >= 0) return void (L.red = null);
  L.red ??= C.d.day;
  if (C.d.over || !L.mine.length || C.d.day < L.red + LAND.grace) return;
  // what we bought last goes first, and what is built on it stays and goes on working
  const k = L.mine.pop();
  pay(Math.round(LAND.pieces[k].cost * LAND.back), `The bank took: ${name(k)}`);
  L.lost = k;
  L.red = C.d.money < 0 ? C.d.day : null;
};
const seen = () => {
  state().lost = null;
  save();
};

export { PIECES, buy, dues, ground, landStep, notice, owned, seen, state as land, under, whole };
