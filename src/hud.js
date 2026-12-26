// Map, armour, heat, target and weapon readouts.
import { $, clamp, tmp, wrap } from './core.js';
import { S, aim, game, mechs } from './state.js';
import { CM, FLARE, WAVES, WP } from './balance.js';
import { MAP } from './maps.js';
import { BA, BB, GREEN, LANDS, mud, park, sd, terrain } from './geography.js';
import { cam } from './ink.js';
import { hint, known } from './contacts.js';
import { words } from './weather.js';
import { fortGoal, fortMap, fortWords } from './fort.js';
import { towers } from './city.js';
import { dolls, paintDoll } from './damage.js';

/* ---------- instruments ---------- */
const MP = MAP.city
  ? { x0: -1150, z0: -1000, w: 2300, h: 1817 }
  : { x0: -50 - MAP.edge * 1.2, z0: 100 - MAP.edge * 0.948, w: MAP.edge * 2.4, h: MAP.edge * 1.896 };
const mapBase = document.createElement('canvas');
mapBase.width = 400;
mapBase.height = 316;
const X = x => ((x - MP.x0) / MP.w) * 400,
  Y = z => ((z - MP.z0) / MP.h) * 316;
{
  const c = mapBase.getContext('2d');
  c.beginPath();
  c.ellipse(200, 158, 196, 154, 0, 0, 7);
  c.fillStyle = '#e4ebf0e6';
  c.fill();
  c.clip();
  if (!MAP.city) {
    // land lit from the north-west, with water, mud and green washed in
    const im = c.getImageData(0, 0, 400, 316);
    for (let j = 0; j < 316; j++)
      for (let i = 0; i < 400; i++) {
        const k = (j * 400 + i) * 4;
        if (im.data[k + 3] < 200) continue;
        const x = MP.x0 + (i / 400) * MP.w,
          z = MP.z0 + (j / 316) * MP.h,
          q = clamp((terrain(x + 12, z + 12) - terrain(x - 12, z - 12)) * 5, -70, 40),
          dry = MAP.id === 'outback',
          g = park(x, z),
          base =
            sd(x, z) < 0
              ? [168, 190, 208]
              : MAP.snow && terrain(x, z) > MAP.snow
                ? [244, 244, 244]
                : mud(x, z) > 0.5
                  ? [176, 156, 128]
                  : g > 0.55
                    ? [160, 184, 166]
                    : dry
                      ? [226, 204, 160]
                      : [205, 210, 204];
        for (let n = 0; n < 3; n++) im.data[k + n] = clamp(base[n] + (sd(x, z) < 0 ? 0 : q), 0, 255);
      }
    c.putImageData(im, 0, 0);
  } else {
    const path = p => {
      c.beginPath();
      p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1])));
      c.closePath();
    };
    for (const p of LANDS) {
      path(p);
      c.fillStyle = '#cfcfcf';
      c.fill();
    }
    for (const p of GREEN) {
      path(p);
      c.fillStyle = '#8fae96';
      c.fill();
    }
    for (const p of LANDS) {
      path(p);
      c.strokeStyle = '#222';
      c.lineWidth = 2.5;
      c.stroke();
    }
    c.fillStyle = '#9a9a9a';
    for (const t of towers) c.fillRect(X(t[0]) - 2, Y(t[2]) - 2, 4.5, 4.5);
    c.beginPath();
    c.moveTo(X(BA[0]), Y(BA[1]));
    c.lineTo(X(BB[0]), Y(BB[1]));
    c.lineWidth = 6;
    c.stroke();
    c.fillStyle = '#fff';
    c.lineWidth = 2;
    for (const o of [-4, 5]) {
      c.beginPath();
      c.moveTo(X(0) + o, Y(-70));
      c.lineTo(X(0) + o + 5, Y(50));
      c.lineTo(X(0) + o - 5, Y(50));
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
}
const mc = $('map').getContext('2d');
const hud = dt => {
  const alive = mechs.filter(m => m !== game.me && m.alive);
  $('hurt').style.opacity = S.hurt;
  $('hit').setAttribute('opacity', S.hit > 0 ? 1 : 0);
  // the brackets open as far as your shots stray
  $('brk').setAttribute('transform', `scale(${(0.7 + game.stray * 60).toFixed(2)})`);
  $('lock').setAttribute('stroke-dasharray', `${S.lock * 100} 200`);
  const a = wrap(aim.y - game.me.yaw);
  $('legs').setAttribute('transform', `rotate(${a * 57.3})`);
  $('zm').textContent = game.zoom > 1 ? `${game.zoom}×` : '';
  $('scope').style.opacity = clamp((cam.zoom - 1) * 1.4, 0, 1);
  const t = S.tgt;
  cam.updateMatrixWorld();
  if (t?.alive) {
    tmp.copy(t.p);
    tmp.y += 17 * t.K.sc;
    tmp.project(cam);
    const v = tmp.z < 1;
    $('tgt').hidden = !v;
    if (v)
      $('tgt').style.transform =
        `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px,${clamp((-tmp.y * 0.5 + 0.5) * innerHeight - 84, 8, innerHeight * 0.6)}px)`;
  } else $('tgt').hidden = true;
  let n = null,
    nd = 1e9;
  const seen = alive.filter(known);
  for (const m of seen) {
    const d = m.p.distanceTo(game.pos);
    if (d < nd) {
      nd = d;
      n = m;
    }
  }
  // with nobody in sight, point to where they were last heard, or to what the mission wants next
  const goal = fortGoal();
  if (n || goal || (alive.length && hint.t > 0)) {
    if (goal) tmp.set(goal[0], game.pos.y + 6, goal[1]);
    else if (n) tmp.copy(n.hs[0].w);
    else tmp.set(hint.x, game.pos.y + 8, hint.z);
    tmp.project(cam);
    $('pp').setAttribute('fill', goal ? '#4c7657' : n ? '#cf4d76' : '#8a8a8a');
    const bh = tmp.z > 1;
    let x = tmp.x * (bh ? -1 : 1),
      y = tmp.y * (bh ? -1 : 1);
    const off = bh || Math.abs(x) > 0.95 || Math.abs(y) > 0.95;
    $('ptr').style.display = off ? '' : 'none';
    if (off) {
      const l = Math.hypot(x, y) || 1;
      x /= l;
      y /= l;
      const r = Math.min(innerWidth, innerHeight) * 0.27;
      $('ptr').style.transform = `translate(${innerWidth / 2 + x * r}px,${innerHeight / 2 - y * r}px)`;
      $('pp').setAttribute('transform', `rotate(${Math.atan2(x, y) * 57.3})`);
    }
  } else $('ptr').style.display = 'none';
  $('heat').style.transform = `scaleX(${Math.min(1, game.me.heat / 100)})`;
  $('fuel').style.transform = `scaleX(${game.me.fuel})`;
  if ((game.hudTime -= dt) < 0) {
    game.hudTime = 0.12;
    if (S.fort) [$('wv').textContent, $('lf').textContent] = fortWords(alive);
    else {
      $('wv').textContent = S.wave
        ? `Wave ${S.wave}${S.wave <= WAVES.length ? ` of ${WAVES.length}` : ''}`
        : 'Drop complete';
      $('lf').textContent = alive.length
        ? `${alive.length} hostile${alive.length > 1 ? 's' : ''}, ${n ? `nearest ${Math.round(nd)} m` : 'none in sight'}`
        : S.wave
          ? 'Area clear'
          : 'Contacts closing';
    }
    $('wx').textContent = words();
    paintDoll(dolls.me, game.me);
    if (t?.alive) {
      paintDoll(dolls.foe, t);
      $('tn').textContent =
        `${t.K.name}, ${t.fit?.n ? t.fit.n + ', ' : ''}${Math.round(t.p.distanceTo(game.pos))} m`;
    }
    $('cone').setAttribute(
      'stroke',
      t?.alive && t.p.distanceTo(game.pos) < 60
        ? '#cf4d76'
        : document.body.classList.contains('dark')
          ? '#f5f5f4'
          : '#181818',
    );
    for (const sl of game.me.K.slots) {
      const w = game.me.sl[sl];
      if (w === 'none') continue;
      const e = $('w-' + sl),
        ok = game.me.hp[sl] > 0;
      e.classList.toggle('off', !ok);
      e.lastChild.firstChild.style.transform = `scaleX(${ok ? clamp(1 - game.me.cd[sl] / WP[w].cd, 0, 1) : 0})`;
      const b = $({ RA: 'bC', LA: 'bL', LT: 'bM', RT: 'bM' }[sl]);
      if (sl !== 'RT' || game.me.sl.LT === 'none') b.style.opacity = ok && game.me.cd[sl] <= 0 ? 1 : 0.45;
    }
    if (CM[game.me.cm].flares) {
      const k = clamp(1 - game.me.cd.fl / FLARE.cd, 0, 1);
      $('w-CM').lastChild.firstChild.style.transform = `scaleX(${k})`;
      $('bF').style.opacity = k < 1 ? 0.45 : 1;
    }
    mc.clearRect(0, 0, 400, 316);
    mc.drawImage(mapBase, 0, 0);
    const cx = v => clamp(X(v), 12, 388),
      cy = v => clamp(Y(v), 12, 304);
    if (S.fort) fortMap(mc, cx, cy);
    if (!n && alive.length && hint.t > 0) {
      mc.beginPath();
      mc.arc(cx(hint.x), cy(hint.z), Math.max(16, (hint.r / MP.w) * 400), 0, 7);
      mc.fillStyle = '#cf4d7640';
      mc.fill();
    }
    for (const m of seen) {
      mc.beginPath();
      mc.arc(cx(m.p.x), cy(m.p.z), 7, 0, 7);
      // hollow once out of sight, until the track is lost
      mc.fillStyle = m.seen ? '#cf4d76' : '#f0c3d1';
      mc.strokeStyle = '#fff';
      mc.lineWidth = 2.5;
      mc.fill();
      mc.stroke();
    }
    mc.save();
    mc.translate(cx(game.pos.x), cy(game.pos.z));
    mc.save();
    mc.rotate(-aim.y);
    mc.beginPath();
    mc.moveTo(0, 0);
    mc.arc(0, 0, 46, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
    mc.closePath();
    mc.fillStyle = '#4c765744';
    mc.fill();
    mc.restore();
    mc.rotate(-game.me.yaw);
    mc.beginPath();
    mc.moveTo(0, -13);
    mc.lineTo(9, 9);
    mc.lineTo(0, 4);
    mc.lineTo(-9, 9);
    mc.closePath();
    mc.fillStyle = '#111';
    mc.strokeStyle = '#fff';
    mc.lineWidth = 3;
    mc.stroke();
    mc.fill();
    mc.restore();
  }
};

export { hud };
