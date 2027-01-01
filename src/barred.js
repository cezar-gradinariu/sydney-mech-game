// Says so when your guns can't reach what you aim at. Your eyes are higher than your guns, so you can look over a rise
// or the corner of a roof that the shot would hit. A cross shows where it would end. The numbers are BARRED in balance.js.
import { $, V, wrap } from './core.js';
import { aim, game } from './state.js';
import { BARRED, WP } from './balance.js';
import { cam } from './ink.js';
import { cast } from './collision.js';
import { mounts } from './kit.js';
import { muzzle } from './weapons.js';
import { mouth, route } from './spine.js';

const from = V(0, 0, 0),
  way = V(0, 0, 0),
  end = V(0, 0, 0);
let next = 0,
  shown = false;
// where a shot from there ends, if that is well short of where it should go
const short = to => {
  const l = way.copy(to).sub(from).length(),
    { t } = cast(from, way.divideScalar(l), l);
  if (t > l - BARRED.short) return false;
  end.copy(from).addScaledVector(way, t);
  return true;
};
const barred = to => {
  const { me } = game;
  if (!me.alive || me.off > 0 || Math.abs(wrap(aim.y - me.ty)) > BARRED.turned) return false;
  // standing still, it is the rail that counts, as it will be once the mech is down on its legs
  if (me.spine && Math.abs(me.v) < 1) {
    route(me, mouth(me, from), to);
    return short(to);
  }
  const guns = mounts(me.K).filter(
    s => s !== 'CT' && /shell|laser/.test(WP[me.sl[s]].ty) && !(me.hp[s] <= 0),
  );
  // one gun that can reach it is enough
  return (
    guns.length > 0 &&
    guns.every(s => {
      muzzle(me, me.sl[s], from, s);
      return short(to);
    })
  );
};
const barredStep = (dt, to) => {
  if ((next -= dt) <= 0) {
    next = BARRED.every;
    shown = barred(to);
  }
  const e = $('bar');
  const v = shown && way.copy(end).project(cam);
  e.style.display = v && v.z < 1 ? '' : 'none';
  if (v)
    e.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${(-v.y * 0.5 + 0.5) * innerHeight}px)`;
};

export { barredStep };
