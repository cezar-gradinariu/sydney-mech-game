// The map in the corner: square, north up, with you in the middle and a compass round the edge.
import { $, clamp, lerp, dice } from './core.js';
import { TINT } from './ink.js';
import { EWAR, RADAR, TIDE, TOPO } from './balance.js';
import { survey } from './topo.js';
import { droneMap } from './ewar.js';
import { menderMap } from './menders.js';
import { evacMap } from './evac.js';
import { S, aim, game, mechs } from './state.js';
import { MAP, haul } from './maps.js';
import { BA, BB, G, GREEN, LANDS, mud, park, sd, terrain } from './geography.js';
import { towers } from './city.js';
import { rangeMap } from './range.js';
import { yardMap } from './yards.js';
import { plainMap } from './plain.js';
import { tasmanMap } from './tasman.js';
import { pitMap, pitMarks } from './pit.js';
import { echoes, opalMap } from './opal.js';
import { jungleMap } from './jungle.js';
import { weirMap } from './weir.js';
import { groveMap } from './gondwana.js';
import { roads } from './roads.js';
import { hint } from './contacts.js';
import { mission } from './missions.js';
import { spans, tanks } from './works.js';
import { mineMap } from './mines.js';
import { shellMap } from './shells.js';
import { supportMap } from './support.js';
import { mercyMap } from './mercy.js';
import { mates } from './squad.js';
import { INKS, danger } from './danger.js';

/* ---------- the land, drawn once ---------- */
// a square round the whole playing area. The harbour is drawn from its outlines, the wild places dot by dot
const HALF = MAP.edge * 1.2,
  MID = [-50, 100],
  // as fine as the panel shows it, where the place is small enough
  N = Math.min(TOPO.dots, Math.round((HALF * 2 * ($('map').width / 2 - 32)) / RADAR.range)),
  // dots to the metre
  K = N / (HALF * 2),
  X = x => (x - MID[0] + HALF) * K,
  Y = z => (z - MID[1] + HALF) * K,
  // dots of the panel to the metre
  PANEL = ($('map').width / 2 - 32) / RADAR.range;
// the colours of the place, paler, so the marks on top stand out
const dots = (c, k) => [1, 3, 5].map(i => lerp(parseInt(c.slice(i, i + 2), 16), 255, k)),
  pale = (c, k) => `rgb(${dots(c, k).map(Math.round)})`;
const land = document.createElement('canvas');
land.width = land.height = N;
const wetAt = (x, z) => sd(x, z) < 0,
  relief = survey(terrain, wetAt, [MID[0] - HALF, MID[1] - HALF, HALF * 2]);
// lines of height over whatever is there, in a darker ink of the ground itself
const contours = c => {
  const dark = (h, k) => `rgb(${dots(h, 0).map(v => Math.round(v * k))})`;
  c.save();
  c.setTransform(K, 0, 0, K, X(0), Y(0));
  c.lineCap = 'round';
  for (const [path, colour, px] of [
    [relief.deep, pale(TINT.deep, 0.1), 1.3],
    [relief.thin, dark(TINT.dirt, 0.95), 1.3],
    [relief.thick, dark(TINT.dirt, 0.7), 2.8],
  ]) {
    c.strokeStyle = colour;
    // as wide on the panel whatever the size of the place
    c.lineWidth = px / PANEL;
    c.stroke(path);
  }
  c.restore();
};
{
  const c = land.getContext('2d');
  c.fillStyle = pale(TINT.deep, 0.45);
  c.fillRect(0, 0, N, N);
  if (!MAP.city) {
    // flat inks: darker with every thick line, and a step lighter or darker on slopes to and from the north-west
    const M = Math.round((HALF * 2) / 4),
      small = document.createElement('canvas');
    small.width = small.height = M;
    const b = small.getContext('2d'),
      im = b.createImageData(M, M),
      WATER = dots(TINT.deep, 0.35),
      SHOAL = dots(TINT.shallow, 0.3),
      SOFT = dots(TINT.mud, 0.3),
      GRASS = dots(TINT.grass, 0.42),
      BARE = dots(TINT.ground, 0.56),
      HIGH = dots(TINT.rock, 0.1),
      band = relief.step * TOPO.thick,
      span = Math.max(1, Math.floor(relief.top / band) - Math.floor(relief.low / band));
    for (let j = 0; j < M; j++)
      for (let i = 0; i < M; i++) {
        const k = (j * M + i) * 4,
          x = MID[0] - HALF + ((i + 0.5) / M) * HALF * 2,
          z = MID[1] - HALF + ((j + 0.5) / M) * HALF * 2,
          h = terrain(x, z),
          wet = wetAt(x, z),
          slope = wet ? 0 : terrain(x + 12, z + 12) - terrain(x - 12, z - 12),
          q = slope > 5 ? 9 : slope < -5 ? -16 : 0,
          up = wet ? 0 : ((Math.floor(h / band) - Math.floor(relief.low / band)) / span) * TOPO.tint,
          base = wet
            ? MAP.beach && h > -4
              ? SHOAL
              : WATER
            : MAP.snow && h > MAP.snow
              ? [244, 244, 244]
              : mud(x, z) > 0.5
                ? SOFT
                : park(x, z) > 0.55
                  ? GRASS
                  : BARE;
        for (let n = 0; n < 3; n++)
          im.data[k + n] = clamp((base[0] === 244 ? base[n] : lerp(base[n], HIGH[n], up)) + q, 0, 255);
        im.data[k + 3] = 255;
      }
    b.putImageData(im, 0, 0);
    c.drawImage(small, 0, 0, N, N);
    contours(c);
  } else {
    const path = p => {
      c.beginPath();
      p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1])));
      c.closePath();
    };
    const wash = (list, colour) => {
      c.fillStyle = colour;
      for (const p of list) {
        path(p);
        c.fill();
      }
    };
    wash(LANDS, pale(TINT.grass, 0.68));
    wash(GREEN, pale(TINT.grass, 0.3));
    contours(c);
    c.strokeStyle = '#222';
    c.lineWidth = 2;
    for (const p of LANDS) {
      path(p);
      c.stroke();
    }
    c.fillStyle = '#8d8a86';
    for (const t of towers) {
      c.save();
      c.translate(X(t[0]), Y(t[2]));
      c.rotate(-(t[6] || 0));
      c.fillRect((-t[3] / 2) * K, (-t[5] / 2) * K, t[3] * K, t[5] * K);
      c.restore();
    }
    // the bridge, and the sails of the Opera House
    c.beginPath();
    c.moveTo(X(BA[0]), Y(BA[1]));
    c.lineTo(X(BB[0]), Y(BB[1]));
    c.lineWidth = 30 * K;
    c.stroke();
    c.fillStyle = '#fff';
    c.lineWidth = 2;
    for (const o of [-24, 30]) {
      c.beginPath();
      c.moveTo(X(o), Y(-70));
      c.lineTo(X(o + 29), Y(50));
      c.lineTo(X(o - 29), Y(50));
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
}

{
  const c = land.getContext('2d');
  // halls, railway and concrete in the works
  for (const [x, z, w, d, colour] of [
    ...yardMap(),
    ...rangeMap(),
    ...plainMap(),
    ...tasmanMap(),
    ...pitMap(),
    ...opalMap(),
    ...jungleMap(),
    ...groveMap(),
    ...weirMap(),
  ]) {
    c.fillStyle = colour;
    c.fillRect(X(x - w / 2), Y(z - d / 2), Math.max(1, w * K), Math.max(1, d * K));
  }
  c.strokeStyle = MAP.city ? pale(TINT.road, 0.45) : pale(TINT.road, 0.1);
  c.lineWidth = 9 * K;
  c.lineJoin = c.lineCap = 'round';
  for (const p of roads) {
    c.beginPath();
    p.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Y(z)));
    c.stroke();
  }
  if (MAP.id === 'pit') {
    c.lineWidth = 26 * K;
    c.beginPath();
    haul.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Y(z)));
    c.stroke();
  }
}

// where the tide reaches: what has fallen dry, and what has gone under, painted over the land whenever it has moved a bit
const tide = TIDE.places[MAP.id] && document.createElement('canvas');
let flats = null,
  stood = 0;
const shores = () => {
  if (!tide) return land;
  const M = Math.round((HALF * 2) / TIDE.dot),
    { out, in: up } = TIDE.places[MAP.id],
    at = (i, o) => o - HALF + ((i + 0.5) / M) * HALF * 2;
  if (!flats) {
    tide.width = tide.height = M;
    flats = [];
    for (let j = 0; j < M; j++)
      for (let i = 0; i < M; i++) {
        const h = terrain(at(i, MID[0]), at(j, MID[1]));
        if (h > -out * TIDE.moon[1] && h < up * TIDE.moon[1]) flats.push([i, j, h]);
      }
  }
  if (Math.abs(stood - G.sea) > TIDE.redraw) {
    stood = G.sea;
    const c = tide.getContext('2d');
    c.clearRect(0, 0, M, M);
    for (const [i, j, h] of flats) {
      if (h < 0 === h < stood) continue;
      c.fillStyle = h < 0 ? pale(TINT.sand, 0.25) : pale(TINT.shallow, 0.3);
      c.fillRect(i, j, 1, 1);
    }
  }
  return tide;
};

// a square of the land on another canvas. half: half its width in metres
const chart = (c, [x, z], half) => {
  const k = c.canvas.width / (half * 2),
    w = HALF * 2 * k;
  c.fillStyle = pale(TINT.deep, 0.45);
  c.fillRect(0, 0, c.canvas.width, c.canvas.width);
  for (const q of new Set([land, shores()]))
    c.drawImage(q, (MID[0] - HALF - x + half) * k, (MID[1] - HALF - z + half) * k, w, w);
};

/* ---------- what is on it now ---------- */
const mc = $('map').getContext('2d'),
  SIZE = $('map').width,
  C = SIZE / 2,
  // the compass band round the edge
  BAND = 32,
  // dots on the panel to the metre
  Z = (C - BAND) / RADAR.range;
// each mech's outline, the same as on the buttons in the bay
const shapes = {};
const shape = m => {
  const k = m.K.fixed && !m.still ? 'turret' : m.kind;
  return (shapes[k] ??= new Path2D(document.querySelector(`#i-${k} path`).getAttribute('d')));
};
// px: how big it is. Things further off than the map reaches sit at its edge, smaller, in the direction they are
const mark = (m, colour, px, x, y, hollow) => {
  const far = Math.max(Math.abs(x), Math.abs(y)) / (C - BAND - px / 2),
    k = (px / 56) * (far > 1 ? 0.75 : 1);
  if (far > 1) {
    x /= far;
    y /= far;
  }
  mc.save();
  mc.translate(C + x, C + y);
  mc.scale(k, k);
  mc.translate(-24, -30);
  mc.lineJoin = 'round';
  mc.lineWidth = 9;
  mc.strokeStyle = '#e0d7bf';
  mc.stroke(shape(m));
  mc.fillStyle = hollow ? '#e0d7bf' : colour;
  mc.fill(shape(m));
  if (hollow) {
    mc.lineWidth = 4;
    mc.strokeStyle = colour;
    mc.stroke(shape(m));
  }
  mc.restore();
};
// a point on the inside of the square, in a compass direction
const rim = (a, r) => {
  const x = Math.sin(a),
    y = -Math.cos(a),
    k = r / Math.max(Math.abs(x), Math.abs(y));
  return [C + x * k, C + y * k];
};
const NAMES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const compass = (a, unit) => {
  mc.fillStyle = '#e0d7bf';
  mc.beginPath();
  mc.rect(0, 0, SIZE, SIZE);
  mc.rect(BAND, BAND, SIZE - BAND * 2, SIZE - BAND * 2);
  mc.fill('evenodd');
  mc.strokeStyle = '#181818';
  mc.lineWidth = 2;
  mc.strokeRect(BAND, BAND, SIZE - BAND * 2, SIZE - BAND * 2);
  mc.beginPath();
  for (let i = 0; i < 24; i++) {
    if (i % 6 === 0) continue;
    const q = (i * Math.PI) / 12;
    mc.moveTo(...rim(q, C - BAND));
    mc.lineTo(...rim(q, C - BAND + (i % 3 ? 8 : 15)));
  }
  mc.stroke();
  mc.textAlign = 'center';
  mc.textBaseline = 'middle';
  mc.font = `${Math.min(BAND - 2, 14 * unit)}px Georgia, serif`;
  for (let i = 0; i < 4; i++) {
    mc.fillStyle = i ? '#181818' : '#cf4d76';
    mc.fillText(NAMES[i * 2], ...rim((i * Math.PI) / 2, C - BAND / 2 + 1));
  }
  // where you are looking
  const [x, y] = rim(a, C - BAND);
  mc.save();
  mc.translate(x, y);
  mc.rotate(a);
  mc.beginPath();
  mc.moveTo(0, -24);
  mc.lineTo(9, 6);
  mc.lineTo(-9, 6);
  mc.closePath();
  mc.fillStyle = '#4c7657';
  mc.strokeStyle = '#e0d7bf';
  mc.lineWidth = 3;
  mc.stroke();
  mc.fill();
  mc.restore();
};
const ring = (x, y, r) => {
  mc.beginPath();
  mc.arc(x, y, r, 0, 7);
  mc.strokeStyle = '#4c7657';
  mc.lineWidth = 4;
  mc.stroke();
};
const paintMap = (seen, lost) => {
  const { x: px, z: pz } = game.pos,
    // canvas dots to one on the page, so that icons and letters are never too small to read
    unit = SIZE / ($('map').clientWidth || SIZE / 2),
    size = RADAR.icon * unit,
    at = x => C + (x - px) * Z,
    to = z => C + (z - pz) * Z,
    // degrees clockwise from north
    way = -aim.y;
  mc.fillStyle = '#e0d7bf';
  mc.fillRect(0, 0, SIZE, SIZE);
  const w = HALF * 2 * Z;
  for (const q of new Set([land, shores()])) mc.drawImage(q, at(MID[0] - HALF), to(MID[1] - HALF), w, w);
  const inner = C - BAND - 12,
    cx = x => C + clamp((x - px) * Z, -inner, inner),
    cy = z => C + clamp((z - pz) * Z, -inner, inner);
  // bridges, with gaps where they are down, and fuel
  mc.lineCap = 'butt';
  for (const b of spans)
    for (const [colour, more] of [
      ['#222', 0],
      ['#d8c8a8', 3],
    ]) {
      mc.strokeStyle = colour;
      mc.lineWidth = Math.max(4, b.half * 2 * Z) - more;
      mc.beginPath();
      for (const k of b.secs) {
        if (k.dead) continue;
        mc.moveTo(at(b.at[0] + b.dir[0] * k.s0), to(b.at[1] + b.dir[1] * k.s0));
        mc.lineTo(at(b.at[0] + b.dir[0] * k.s1), to(b.at[1] + b.dir[1] * k.s1));
      }
      mc.stroke();
    }
  mc.fillStyle = '#d9d4c8';
  mc.strokeStyle = '#222';
  mc.lineWidth = 2;
  for (const t of tanks) {
    if (t.s.dead || Math.abs(t.x - px) > RADAR.range || Math.abs(t.z - pz) > RADAR.range) continue;
    mc.beginPath();
    mc.arc(at(t.x), to(t.z), 5, 0, 7);
    mc.fill();
    mc.stroke();
  }
  // hilltops and how high they are
  mc.font = `${13 * unit}px Georgia, serif`;
  mc.textAlign = 'left';
  mc.textBaseline = 'middle';
  mc.lineJoin = 'round';
  for (const [x, z, h] of relief.tops) {
    const a = at(x),
      b = to(z);
    // only where there is room for the figure as well
    if (Math.abs(b - C) > C - BAND - 14 || a < BAND + 8 || a + 14 + mc.measureText(h).width > SIZE - BAND)
      continue;
    mc.beginPath();
    mc.moveTo(a, b - 7);
    mc.lineTo(a + 6, b + 4);
    mc.lineTo(a - 6, b + 4);
    mc.closePath();
    mc.strokeStyle = '#e0d7bf';
    mc.lineWidth = 5;
    mc.stroke();
    mc.strokeText(h, a + 10, b);
    mc.fillStyle = '#3a3229';
    mc.fill();
    mc.fillText(h, a + 10, b);
  }
  shellMap(mc, at, to, Z);
  supportMap(mc, at, to);
  mercyMap(mc, at, to);
  mineMap(mc, at, to);
  pitMarks(mc, at, to, Z);
  mission().map?.(mc, at, to, cx, cy);
  droneMap(mc, at, to, Z);
  menderMap(mc, at, to);
  evacMap(mc, cx, cy);
  if (lost && hint.t > 0) {
    mc.beginPath();
    mc.arc(cx(hint.x), cy(hint.z), hint.r * Z, 0, 7);
    mc.fillStyle = '#cf4d7640';
    mc.fill();
  }
  // what you can see from the cockpit
  mc.beginPath();
  mc.moveTo(C, C);
  mc.arc(C, C, C, way - Math.PI / 2 - 0.5, way - Math.PI / 2 + 0.5);
  mc.closePath();
  mc.fillStyle = '#4c765733';
  mc.fill();
  // the squad's orders: who to attack, or where to stand
  if (S.order.tgt) ring(cx(S.order.tgt.p.x), cy(S.order.tgt.p.z), size * 0.75);
  if (S.order.what === 'hold')
    for (const { m } of mates)
      if (m.alive && m.ai.stand) ring(cx(m.ai.stand[0]), cy(m.ai.stand[1]), size * 0.75);
  compass(way, unit);
  const put = (m, colour) => mark(m, colour, size, (m.p.x - px) * Z, (m.p.z - pz) * Z);
  // jammed: specks all over it, and nobody is quite where it says
  const fuzzy = game.me.lost > 0 || S.bats,
    off = (m, k) =>
      fuzzy ? Math.sin(game.time * 1.3 * k + m.p.y + (m.root?.id ?? 0) * k) * EWAR.foe.static : 0;
  if (fuzzy)
    for (let i = 0; i < 130; i++) {
      mc.fillStyle = ['#18181840', '#e0d7bf80', '#cf4d7660'][i % 3];
      const w = 8 + dice() * 46;
      mc.fillRect(BAND + dice() * (SIZE - BAND * 2 - w), BAND + dice() * (SIZE - BAND * 2 - 4), w, 4);
    }
  // the darker, the more dangerous. Only an outline once out of sight, until the track is lost
  for (const m of seen)
    mark(
      m,
      INKS[danger(m)],
      size * (m.boss ? 1.9 : 1),
      (m.p.x + off(m, 1) - px) * Z,
      (m.p.z + off(m, 1.4) - pz) * Z,
      !m.seen,
    );
  // paler than any enemy, and gone in a few seconds
  for (const { m } of echoes) mark(m, '#f3cdd9', size, (m.p.x - px) * Z, (m.p.z - pz) * Z);
  for (const { m } of mates) if (m.alive) put(m, '#4c7657');
  for (const m of mechs) if (m.town && m.alive && !m.still) put(m, '#8fb09a');
  mark(game.me, '#181818', size * 1.15, 0, 0);
  const deg = Math.round(((((way * 180) / Math.PI) % 360) + 360) % 360) % 360,
    words = `${NAMES[Math.round(deg / 45) % 8]} ${deg}°${S.bats ? ', bats' : fuzzy ? ', jammed' : ''}`;
  $('hdg').classList.toggle('jam', fuzzy);
  if ($('hdg').textContent !== words) $('hdg').textContent = words;
};

// shut down by heat: nothing but hot static
const blankMap = () => {
  mc.fillStyle = '#e2932f';
  mc.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 420; i++) {
    mc.fillStyle = ['#18181830', '#e0d7bf59', '#e6b44099'][i % 3];
    mc.fillRect(dice() * SIZE, dice() * SIZE, 20 + dice() * 90, 5);
  }
  $('hdg').textContent = 'No signal';
};

export { blankMap, chart, paintMap };
