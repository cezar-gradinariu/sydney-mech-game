// A clumsy autopilot that plays whole games. It runs in the page: tools/balance.mjs and tools/hunt.mjs put it there.
export const player = () => {
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // aims late and not quite right, keeps the distance its weapons like, watches its heat and goes round things
  // `safe`: it cannot die. `flags`: what has happened in the campaign so far. `watch` is called before every step, and ends the game when it gives back anything
  window.playGame = ({ kind, squad, mission, hand, level, safe, watch, flags }) => {
    const g = __g;
    // the start page has never heard of the campaign's missions
    g.WANT.mission = mission.startsWith('c:') ? 'waves' : mission;
    g.WANT.level = level;
    g.toHangar();
    g.WANT.mission = mission;
    g.HG.kind = kind;
    g.HG.lo[kind] = { ...g.KIND[kind].def };
    g.SQ.n = squad;
    g.setMech();
    g.paintHangar();
    if (mission.startsWith('c:')) {
      // the company, with a mech for everybody
      const c = g.company;
      g.closeBase();
      c.enter();
      c.begin(level);
      // no lessons
      c.C.d.teach = false;
      const { d } = c.C;
      Object.assign(d.flags, flags);
      const add = k => {
        const m = { ...structuredClone(d.mechs[0]), id: 100 + d.mechs.length, k };
        g.HG.lo[k] = { ...g.KIND[k].def };
        m.fit = c.freshFit(k);
        d.mechs.push(m);
        return m.id;
      };
      d.mine = add(kind);
      d.pilots.forEach((p, i) =>
        Object.assign(p, {
          in: i < squad,
          mech: i < squad ? add(['bilby', 'quoll', 'brolga', 'frilled'][i]) : null,
        }),
      );
      const [id, act] = mission.slice(2).split('.');
      if (act) {
        // everything before that act is behind you
        for (const m of g.STORY.missions) if (m.act < +act || m.now) d.done[m.id] = 'won';
        const place = g.MAP.id;
        d.board = {
          day: d.day,
          jobs: [{ id, place, weather: 'clear', time: id === 'dark' ? 'dark' : 'day' }],
        };
        d.going = c.chores(place)[0];
      } else d.going = c.shaped(c.storyMission(id));
      d.told = true;
      g.openBase();
      document.querySelector('[data-act=launch]').click();
    } else document.getElementById('go').click();
    return window.playOn({ hand, safe, watch });
  };
  // plays a fight that has begun
  window.playOn = ({ hand, safe, watch }) => {
    const g = __g,
      { S } = g,
      m = g.me,
      // a hand of its own, so that it uses up none of the game's chances
      dice = g.dicer(window.__seed ?? Math.random() * 2 ** 32),
      likes = {
        mg: 75,
        llaser: 170,
        laser: 200,
        cannon: 170,
        flak: 42,
        rail: 420,
        litho: 420,
        rotary: 130,
        burst: 220,
        micron: 180,
        dual: 200,
        typhoon: 160,
        furnace: 32,
        missile: 290,
        swarm: 320,
        hornet: 260,
      },
      arms = m.K.slots.map(s => m.sl[s]).filter(w => w !== 'none'),
      tons = arms.reduce((a, w) => a + g.WP[w].t, 0),
      claw = !!m.K.built?.LA,
      // a brawler goes right up to them
      want = claw ? 14 : tons / arms.reduce((a, w) => a + g.WP[w].t / likes[w], 0),
      dt = 1 / 30,
      out = { limp: 0, shut: 0, on: 0, seen: 0, far: 0, n: 0 };
    let ox = 0,
      oy = 0,
      side = 1,
      stuck = 0,
      cool = true,
      wasOff = false,
      foe = null;
    for (let i = 0; i < 30 * 60 * 14 && S.mode === 'play'; i++) {
      if (i % 12 === 0) {
        const all = g.mechs.filter(x => x !== m && !x.ally && !x.ship && x.alive);
        foe = all.sort((a, b) => a.p.distanceTo(m.p) - b.p.distanceTo(m.p))[0];
        // a hand that wanders a few metres either side
        ox = ox * 0.6 + (dice() - 0.5) * 0.018 * hand;
        oy = oy * 0.6 + (dice() - 0.5) * 0.012 * hand;
      }
      if (i % 200 === 0 && dice() < 0.5) side *= -1;
      if (i % 60 === 0) {
        const p = `${Math.round(m.p.x / 5)} ${Math.round(m.p.z / 5)}`;
        stuck = p === out.at && (foe ? foe.p.distanceTo(m.p) > want : g.mission().goal?.()) ? 90 : stuck;
        out.at = p;
      }
      cool = cool ? m.heat < 80 : m.heat < 45;
      const K = g.keys;
      for (const k in K) K[k] = 0;
      if (foe) {
        const e = g.cam.position,
          t = foe.p.distanceTo(m.p) / 430,
          // a giant comes apart piece by piece, and then its hull
          part =
            (foe.boss && g.bare(foe) < 1 && foe.hs.find(q => q.sec !== 'CT' && foe.hp[q.sec] > 0)) ||
            foe.hs[0],
          // where it will be, for most guns
          h = {
            x: part.w.x - Math.sin(foe.yaw) * foe.v * t,
            y: part.w.y,
            z: part.w.z - Math.cos(foe.yaw) * foe.v * t,
          },
          d = foe.p.distanceTo(m.p),
          y = Math.atan2(-(h.x - e.x), -(h.z - e.z)) + ox,
          p = Math.atan2(h.y - e.y, Math.hypot(h.x - e.x, h.z - e.z)) + oy;
        // no faster than a hand on a mouse
        g.aim.y += Math.max(-3 * dt, Math.min(3 * dt, wrap(y - g.aim.y) * 0.6));
        g.aim.p += Math.max(-2 * dt, Math.min(2 * dt, (p - g.aim.p) * 0.6));
        const to = Math.atan2(-(foe.p.x - m.p.x), -(foe.p.z - m.p.z)),
          way = d > want * 1.15 ? 0.25 : d < want * 0.6 ? 1.85 : 1.35,
          go = wrap(to + (--stuck > 0 ? 1.6 : way) * side - m.yaw);
        K.KeyA = go > 0.15;
        K.KeyD = go < -0.15;
        K.KeyW = Math.abs(go) < 1.4;
        K.Space = stuck > 60 || (i % 400 < 25 && d < 200);
        const on = Math.abs(wrap(y - g.aim.y)) < 0.05 && foe.track > 0;
        if (foe.track > 0) out.seen++;
        out.far += d;
        out.n++;
        if (claw) K.KeyE = d < 36 && Math.abs(wrap(y - g.aim.y)) < 0.5;
        if (on) {
          // never the shot that would shut it down
          const ok = s => {
            const D = g.WP[m.sl[s]];
            // no flames at somebody they can't reach
            if (D?.ty === 'fire' && d > 43) return false;
            // of a dozen rockets, the next one
            return !D || m.heat + (D.heat || 0) / (D.gap ? D.cnt : 1) < (cool ? 92 : 70);
          };
          K.KeyF = ok('RA');
          if (!claw) K.KeyE = !K.KeyF || m.cd.RA > 0 ? ok('LA') : ok('LA') && m.heat < 60;
          // one key fires both shoulders, so both have to be cooled
          const both = ['LT', 'RT'].reduce((n, s) => n + (g.WP[m.sl[s]]?.heat || 0), 0);
          K.KeyQ = m.heat + both < (cool ? 92 : 70) && m.heat < 60;
          out.on++;
        }
        // what charges gets one press when they are seen, and another when it bears
        for (const [sl, key] of [
          ['RA', 'KeyF'],
          ['LA', 'KeyE'],
          ['LT', 'KeyQ'],
          ['RT', 'KeyQ'],
        ])
          if (g.WP[m.sl[sl]]?.charge) {
            const c = m.wind?.[sl] ?? {};
            K[key] = !c.down && m.heat + g.WP[m.sl[sl]].heat < 92 && (c.on ? on && c.k >= 1 : foe.track > 0);
          }
      }
      // nobody near: stay with whatever it is looking after
      // out of a retreat it only runs
      const goal =
        (!foe || foe.p.distanceTo(m.p) > 260 || g.mission().n === g.MISSIONS.retreat.n) &&
        g.mission().goal?.();
      if (goal) {
        const go = wrap(
          Math.atan2(-(goal[0] - m.p.x), -(goal[1] - m.p.z)) + (stuck > 0 ? 1.2 * side : 0) - m.yaw,
        );
        Object.assign(K, { KeyA: go > 0.15, KeyD: go < -0.15, KeyW: Math.abs(go) < 1.4, Space: stuck > 60 });
      }
      // a load to drag home has no goal once you stand beside it. It goes on the cable, and comes off it by itself
      if (i % 30 === 0 && g.job() === 'haul' && !m.haul && !g.mission().goal())
        dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyU', bubbles: true }));
      // out from under a shell that is coming down, and round a mine
      const shell = g.shells.find(q => q.t < 4 && Math.hypot(q.x - m.p.x, q.z - m.p.z) < 36),
        ahead = [Math.sin(m.yaw), Math.cos(m.yaw)],
        mine = g.mines.find(q => {
          const dx = m.p.x - q.x,
            dz = m.p.z - q.z,
            on = dx * ahead[0] + dz * ahead[1];
          return q.live && on > 0 && on < 32 && Math.abs(dx * ahead[1] - dz * ahead[0]) < 8;
        });
      if (shell) {
        // whichever way is shorter from here: on, or back
        const away = wrap(Math.atan2(-(m.p.x - shell.x), -(m.p.z - shell.z)) - m.yaw);
        Object.assign(K, { KeyA: away > 0.15, KeyD: away < -0.15, KeyW: Math.abs(away) < 1.7, Space: 0 });
      }
      if (mine) {
        const right = (m.p.x - mine.x) * ahead[1] - (m.p.z - mine.z) * ahead[0] < 0;
        Object.assign(K, { KeyA: right, KeyD: !right });
        // too late to go round
        if (Math.hypot(mine.x - m.p.x, mine.z - m.p.z) < 14) K.Space = 1;
      }
      if (i % 30 === 0) g.dropFlares?.(m);
      // its own welders, once something is half gone
      if (i % 30 === 0 && Object.keys(m.hp).some(s => m.hp[s] > 0 && m.hp[s] < m.max[s] * 0.5))
        g.menders?.letFly();
      if (safe) Object.assign(m.hp, m.max);
      if (watch?.(i)) break;
      g.step(dt);
      if (m.off > 0) {
        out.shut += dt;
        if (!wasOff) out.offs = (out.offs || 0) + 1;
      }
      wasOff = m.off > 0;
      if (m.limp < 1) out.limp += dt;
    }
    return {
      won: S.won || (S.mode === 'end' && m.alive && !S.failed),
      // spans standing, or ferries through
      kept: parseInt(g.mission().tale?.() ?? 0) || 0,
      // in the campaign: what is left of the pay once everything is mended
      money: (() => {
        const { C, mending } = g.company,
          R = C.on && C.d.result;
        if (!R) return 0;
        return R.lines.reduce((a, [, n]) => a + n, 0) - C.d.mechs.reduce((a, q) => a + mending(q), 0);
      })(),
      late: S.mode === 'play',
      wave: S.wave,
      time: S.time,
      kills: g.G1.kills,
      squad: g.G1.squad,
      lost: g.mechs.filter(x => x.ally && !x.alive).length,
      limp: out.limp / S.time,
      offs: out.offs || 0,
      seen: out.seen / out.n,
      on: out.on / out.n,
      far: out.far / out.n,
    };
  };
};
