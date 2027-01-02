// Armour, heat, target and weapon readouts.
import { keyName } from './keys.js';
import { $, V, clamp, tmp, wrap } from './core.js';
import { S, aim, foes, game } from './state.js';
import { squadHud } from './squad.js';
import { blankMap, paintMap } from './minimap.js';
import { jets, mounts } from './kit.js';
import { CM, FLARE, HEAT, JAM, SPINE, WP } from './balance.js';
import { cam } from './ink.js';
import { hint, known, sightless } from './contacts.js';
import { tideWords } from './tide.js';
import { airNow, words } from './weather.js';
import { bossHud } from './bosses.js';
import { lines, mission } from './missions.js';
import { paintAims } from './aims.js';
import { ewarHud, eyeHud } from './ewar.js';
import { rockets } from './heavies.js';
import { full as charged, prey } from './spine.js';
import { launches } from './menders.js';
import { terrain } from './geography.js';
import { evacGoal, evacWords, leaving } from './evac.js';
import { dolls, paintDoll } from './damage.js';
import { WORDS, danger } from './danger.js';
import { nameDials } from './cockpit.js';
import { meant, mercyGoal, safe } from './mercy.js';

// how fast you walk, and which way your legs point beside where you look. deg: clockwise from there
const paintGait = deg => {
  const v = game.me.v * 3.6,
    off = Math.abs(deg),
    back = v < -1;
  $('kmh').textContent = `${Math.round(Math.abs(v))} km/h${back ? ' back' : ''}`;
  $('legw').textContent =
    off < 8 ? 'Legs ahead' : off > 172 ? 'Legs behind' : `Legs ${off}° ${deg > 0 ? 'right' : 'left'}`;
  // the arrow is where the next step goes
  $('fwd').style.display = back ? 'none' : '';
  $('rev').style.display = back ? '' : 'none';
};
/* ---------- instruments ---------- */
// spot: the place the arrow is for
const spot = V(0, 0, 0),
  ARROW = $('pp').getAttribute('d');
const hud = dt => {
  const alive = foes(),
    dark = sightless();
  $('hurt').style.opacity = S.hurt;
  $('hit').setAttribute('opacity', S.hit > 0 ? 1 : 0);
  // a flag while your guns are safe, and a ring that fills while you hold the trigger on somebody under one
  $('truce').style.display = safe() ? '' : 'none';
  $('meant').setAttribute('stroke-dasharray', `${Math.min(1, meant()) * 100} 200`);
  // the brackets open as far as your shots stray
  $('brk').setAttribute('transform', `scale(${(0.7 + game.stray * 60).toFixed(2)})`);
  $('lock').setAttribute('stroke-dasharray', `${S.lock * 100} 200`);
  // how far a rail cannon has charged. You can't see your own gun from the cockpit
  // or how fast the barrels of a rotary cannon turn, until they fire
  const winds = Object.values(game.me.wind ?? {}).map(c => c.k);
  for (const c of Object.values(game.me.works ?? {})) if (c.k < 1 && c.k > (c.shown ?? 0)) winds.push(c.k);
  for (const c of Object.values(game.me.works ?? {})) c.shown = c.k;
  $('wind').setAttribute('stroke-dasharray', `${Math.max(0, ...winds) * 100} 200`);
  const a = wrap(aim.y - game.me.yaw);
  for (const i of ['legs', 'feet']) $(i).setAttribute('transform', `rotate(${a * 57.3})`);
  $('zm').textContent = game.zoom > 1 ? `${game.zoom}×` : '';
  $('scope').style.opacity = clamp((cam.zoom - 1) * 1.4, 0, 1);
  const t = S.tgt;
  cam.updateMatrixWorld();
  squadHud(game.hudTime - dt < 0);
  eyeHud();
  nameDials();
  if (t?.alive) {
    // below a giant's panel where that is at the top
    const top = $('boss').hidden || innerWidth <= 900 ? 8 : 104;
    tmp.copy(t.p);
    tmp.y += 17 * t.K.sc;
    tmp.project(cam);
    const v = tmp.z < 1;
    $('tgt').hidden = !v;
    if (v)
      $('tgt').style.transform =
        `translate(${(tmp.x * 0.5 + 0.5) * innerWidth}px,${clamp((-tmp.y * 0.5 + 0.5) * innerHeight - 84, top, innerHeight * 0.6)}px)`;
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
  const goal = !dark && (evacGoal() ?? (leaving() ? null : (mercyGoal() ?? mission().goal?.())));
  if (!dark && (n || goal || (alive.length && hint.t > 0))) {
    // where the goal stands, not level with you: on a hillside that is somewhere else altogether
    if (goal) tmp.set(goal[0], Math.max(0, terrain(...goal)) + 34, goal[1]);
    else if (n) tmp.copy(n.hs[0].w);
    else tmp.set(hint.x, game.pos.y + 8, hint.z);
    spot.copy(tmp);
    tmp.project(cam);
    $('pp').setAttribute('fill', goal ? '#4c7657' : n ? '#cf4d76' : '#8a8a8a');
    const bh = tmp.z > 1;
    let x = tmp.x * (bh ? -1 : 1),
      y = tmp.y * (bh ? -1 : 1);
    const off = bh || Math.abs(x) > 0.95 || Math.abs(y) > 0.95;
    // a goal in view keeps a diamond over it, seen through hills and trees
    $('ptr').style.display = off || goal ? '' : 'none';
    $('pp').setAttribute('d', off ? ARROW : 'M0-11L8 0L0 11L-8 0Z');
    $('pd').textContent = goal
      ? `${Math.round(Math.hypot(goal[0] - game.pos.x, goal[1] - game.pos.z))} m`
      : '';
    if (off) {
      // to the side or behind, it turns like a compass needle: up is ahead of you and down is behind
      if (bh || Math.abs(x) > 0.95) {
        const to = wrap(Math.atan2(spot.x - game.pos.x, game.pos.z - spot.z) + aim.y);
        x = Math.sin(to);
        y = Math.cos(to);
      }
      const l = Math.hypot(x, y) || 1;
      x /= l;
      y /= l;
      const r = Math.min(innerWidth, innerHeight) * 0.27;
      // clear of the dial below the sights
      $('ptr').style.transform =
        `translate(${innerWidth / 2 + x * r}px,${innerHeight / 2 - Math.max(y * r, -innerHeight * 0.12)}px)`;
      $('pp').setAttribute('transform', `rotate(${Math.atan2(x, y) * 57.3})`);
    } else if (goal) {
      $('ptr').style.transform =
        `translate(${(x * 0.5 + 0.5) * innerWidth}px,${(0.5 - y * 0.5) * innerHeight}px)`;
      $('pp').setAttribute('transform', '');
    }
  } else $('ptr').style.display = 'none';
  const { heat } = game.me,
    [hot, worst] = HEAT.bar;
  $('heat').style.transform = `scaleX(${Math.min(1, heat / 100)})`;
  $('heat').className = heat >= worst ? 'worst' : heat >= hot ? 'hot' : '';
  $('fl').hidden = !jets(game.me).lift;
  $('fuel').style.transform = `scaleX(${game.me.fuel})`;
  if ((game.hudTime -= dt) < 0) {
    game.hudTime = 0.12;
    bossHud();
    paintAims();
    const now = mission().words?.(alive);
    if (now) [$('wv').textContent, $('lf').textContent] = now;
    else {
      $('wv').textContent = S.wave
        ? `Wave ${S.wave}${S.wave <= lines().length ? ` of ${lines().length}` : ''}`
        : 'Drop complete';
      $('lf').textContent = alive.length
        ? `${alive.length} hostile${alive.length > 1 ? 's' : ''}, ${n ? `nearest ${Math.round(nd)} m` : 'none in sight'}`
        : S.wave
          ? 'Area clear'
          : 'Contacts closing';
    }
    if (leaving()) $('lf').textContent = evacWords();
    if (dark) $('lf').textContent = 'Sensors down';
    $('wx').textContent = [words(), airNow(), tideWords()].filter(Boolean).join(', ');
    paintGait(Math.round(a * 57.3));
    paintDoll(dolls.me, game.me);
    if (t?.alive) {
      paintDoll(dolls.foe, t);
      const k = danger(t);
      $('danger').textContent = WORDS[k];
      $('danger').dataset.k = k;
      $('tn').textContent = t.boss
        ? ''
        : `${t.rival ? `${t.pilot}, ` : ''}${t.K.name}, ${t.fit?.n ? t.fit.n + ', ' : ''}${t.still ? `${Math.ceil((t.hp.CT / t.max.CT) * 100)}% left, ` : ''}${Math.round(t.p.distanceTo(game.pos))} m`;
    }
    $('cone').setAttribute(
      'stroke',
      t?.alive && t.p.distanceTo(game.pos) < 60
        ? '#cf4d76'
        : document.body.classList.contains('dark')
          ? '#e0d7bf'
          : '#181818',
    );
    for (const sl of mounts(game.me.K)) {
      const w = game.me.sl[sl];
      if (w === 'none') continue;
      const e = $('w-' + sl),
        many = WP[w].uses ? launches(game.me, sl) : 1,
        ok = game.me.hp[sl] > 0 && many > 0;
      if (WP[w].uses) e.firstChild.textContent = `${WP[w].n}: ${many}`;
      // a rail cannon: first the wait after a shot, and then its charge
      const k = game.me.wind?.[sl]?.k || 0,
        // how many rockets are left
        tubes = WP[w].gap && rockets(game.me, w, sl),
        full =
          (WP[w].tail ? clamp(charged(game.me) / SPINE.sting.least, 0, 1) : 0) ||
          k ||
          (tubes?.left ? tubes.left / WP[w].cnt : 0) ||
          clamp(1 - game.me.cd[sl] / (WP[w].cd - (WP[w].charge ?? 0)), 0, 1),
        said = tubes && `${WP[w].n}: ${tubes.left || 'loading'}`,
        told =
          k >= 1
            ? sl !== 'CT'
              ? 'Press to fire'
              : game.me.spine.want
                ? 'Click to fire'
                : `${keyName('KeyQ')} to brace`
            : k
              ? 'Charging'
              : WP[w].n;
      if (tubes && ok && !(game.me.jam?.[sl] > 0) && e.firstChild.textContent !== said)
        e.firstChild.textContent = said;
      if (WP[w].charge && ok && !(game.me.jam?.[sl] > 0) && e.firstChild.textContent !== told)
        e.firstChild.textContent = told;
      if (WP[w].tail && ok) e.firstChild.textContent = prey(game.me) ? 'Click to sting' : WP[w].n;
      const stuck = ok && game.me.jam?.[sl] > 0;
      e.classList.toggle('off', !ok);
      if (e.classList.contains('stuck') !== stuck) {
        e.classList.toggle('stuck', stuck);
        e.firstChild.textContent = stuck ? 'Jammed' : WP[w].n;
      }
      e.lastChild.firstChild.style.transform = `scaleX(${!ok ? 0 : stuck ? 1 - game.me.jam[sl] / JAM.clear : full})`;
      if (WP[w].uses) continue;
      const b = $({ RA: 'bC', LA: 'bL', LT: 'bM', RT: 'bM', CT: 'bM' }[sl]);
      if (!WP[w].tail && (sl !== 'RT' || game.me.sl.LT === 'none'))
        b.style.opacity = ok && !stuck && game.me.cd[sl] <= 0 ? 1 : 0.45;
    }
    ewarHud();
    if (CM[game.me.cm].flares) {
      const k = clamp(1 - game.me.cd.fl / FLARE.cd, 0, 1);
      $('w-CM').lastChild.firstChild.style.transform = `scaleX(${k})`;
      $('bF').style.opacity = k < 1 ? 0.45 : 1;
    }
    if (dark) blankMap();
    else paintMap(seen, !n && alive.length > 0);
  }
};

export { hud };
