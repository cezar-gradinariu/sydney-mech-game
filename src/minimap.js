// The map in the corner: square, north up, with you in the middle and a compass round the edge.
import { $, clamp, lerp } from './core.js';
import { TINT } from './ink.js';
import { EWAR, RADAR } from './balance.js';
import { droneMap } from './ewar.js';
import { hornetMap } from './hornets.js';
import { evacMap } from './evac.js';
import { S, aim, game } from './state.js';
import { MAP, haul } from './maps.js';
import { BA, BB, GREEN, LANDS, mud, park, sd, terrain } from './geography.js';
import { towers } from './city.js';
import { yardMap } from './yards.js';
import { plainMap } from './plain.js';
import { pitMap, pitMarks } from './pit.js';
import { echoes, opalMap } from './opal.js';
import { jungleMap } from './jungle.js';
import { roads } from './roads.js';
import { hint } from './contacts.js';
import { mission } from './missions.js';
import { spans, tanks } from './works.js';
import { mineMap } from './mines.js';
import { shellMap } from './shells.js';
import { mates } from './squad.js';
import { INKS, danger } from './danger.js';

/* ---------- the land, drawn once ---------- */
// a square round the whole playing area. The harbour is drawn from its outlines, the wild places dot by dot
const HALF = MAP.edge * 1.2,
  MID = [-50, 100],
  N = MAP.city ? 1600 : ['yards', 'jungle'].includes(MAP.id) ? 1000 : 640,
  // dots to the metre
  K = N / (HALF * 2),
  X = x => (x - MID[0] + HALF) * K,
  Y = z => (z - MID[1] + HALF) * K;
// the colours of the place, paler, so the marks on top stand out
const dots = (c, k) => [1, 3, 5].map(i => lerp(parseInt(c.slice(i, i + 2), 16), 255, k)),
  pale = (c, k) => `rgb(${dots(c, k).map(Math.round)})`;
const land = document.createElement('canvas');
land.width = land.height = N;
{
  const c = land.getContext('2d');
  c.fillStyle = pale(TINT.deep, 0.45);
  c.fillRect(0, 0, N, N);
  if (!MAP.city) {
    // land lit from the north-west, with water, mud and green washed in
    const im = c.getImageData(0, 0, N, N),
      WATER = dots(TINT.deep, 0.35),
      SHOAL = dots(TINT.shallow, 0.3),
      SOFT = dots(TINT.mud, 0.3),
      GRASS = dots(TINT.grass, 0.35),
      BARE = dots(TINT.ground, 0.4);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const k = (j * N + i) * 4,
          x = MID[0] - HALF + i / K,
          z = MID[1] - HALF + j / K,
          wet = sd(x, z) < 0,
          q = wet ? 0 : clamp((terrain(x + 12, z + 12) - terrain(x - 12, z - 12)) * 5, -70, 40),
          base = wet
            ? MAP.beach && terrain(x, z) > -4
              ? SHOAL
              : WATER
            : MAP.snow && terrain(x, z) > MAP.snow
              ? [244, 244, 244]
              : mud(x, z) > 0.5
                ? SOFT
                : park(x, z) > 0.55
                  ? GRASS
                  : BARE;
        for (let n = 0; n < 3; n++) im.data[k + n] = clamp(base[n] + q, 0, 255);
      }
    c.putImageData(im, 0, 0);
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
    wash(LANDS, pale(TINT.sand, 0.3));
    wash(GREEN, pale(TINT.grass, 0.3));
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
    ...plainMap(),
    ...pitMap(),
    ...opalMap(),
    ...jungleMap(),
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
  mc.strokeStyle = '#f5f5f4';
  mc.stroke(shape(m));
  mc.fillStyle = hollow ? '#f5f5f4' : colour;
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
  mc.fillStyle = '#f5f5f4';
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
  mc.strokeStyle = '#f5f5f4';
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
  mc.fillStyle = '#f5f5f4';
  mc.fillRect(0, 0, SIZE, SIZE);
  const w = HALF * 2 * Z;
  mc.drawImage(land, at(MID[0] - HALF), to(MID[1] - HALF), w, w);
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
  shellMap(mc, at, to, Z);
  mineMap(mc, at, to);
  pitMarks(mc, at, to, Z);
  mission().map?.(mc, at, to, cx, cy);
  droneMap(mc, at, to, Z);
  hornetMap(mc, at, to);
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
      mc.fillStyle = ['#18181840', '#f5f5f480', '#cf4d7660'][i % 3];
      const w = 8 + Math.random() * 46;
      mc.fillRect(
        BAND + Math.random() * (SIZE - BAND * 2 - w),
        BAND + Math.random() * (SIZE - BAND * 2 - 4),
        w,
        4,
      );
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
    mc.fillStyle = ['#18181830', '#f5f5f459', '#e6b44099'][i % 3];
    mc.fillRect(Math.random() * SIZE, Math.random() * SIZE, 20 + Math.random() * 90, 5);
  }
  $('hdg').textContent = 'No signal';
};

export { blankMap, paintMap };
