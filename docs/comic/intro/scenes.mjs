// The pictures of the campaign's intro, posed in the game itself. `node docs/comic/intro/scenes.mjs` for all of them,
// or with names for some. finish.py then brightens them, puts Fergus in the last one, and saves them in assets/intro
import { start } from '../tallwood/open.mjs';
import { player } from '../../../tools/player.mjs';

const O = new URL('../../../tests/shots/comic/', import.meta.url).pathname,
  { open, stop } = await start(),
  only = process.argv.slice(2);
// place, weather, time, fov, who: mechs and where they stand, from and to: where to look from and at, from where you
// begin or from `mid`
const J = {
  storm: { place: 'sydney', weather: 'rain', fov: 40, mid: [0, 0], from: [260, 6, -260], to: [-20, 22, -20] },
  wall: { place: 'sydney', fov: 34, mid: [0, 0], me: [70, -62, 2.4], from: [118, 8, -108], to: [52, 14, -40] },
  fight: { place: 'outback', fov: 42, me: [0, 0, 0], foes: [[-14, -46], [22, -58]], burn: 1, from: [22, 6, 26], to: [-2, 9, -40] },
  river: { place: 'menindee.dry', mission: 'c:bed', fov: 46, mid: [0, 0], from: [345, 22, -366], to: [170, 6, -360] },
  river2: { place: 'menindee.dry', mission: 'c:bed', fov: 46, mid: [0, 0], bed: 1, from: [430, 7, 0], to: [250, 6, 0] },
  claim: { place: 'outback', fov: 40, huts: 1, from: [-60, 14, 60], to: [0, 9, 0] },
  office: { place: 'sydney', weather: 'rain', time: 'night', fov: 44, mid: [0, 0], from: [150, 5, -210], to: [-330, 40, -420] },
};
await Promise.all(
  Object.entries(J)
    .filter(([k]) => !only.length || only.includes(k))
    .map(async ([n, j]) => {
      try {
        const page = await open(j.place, { size: [1280, 960] });
        await page.evaluate(player);
        const r = await page.evaluate(j => {
          const g = __g;
          g.WANT.weather = j.weather ?? 'clear';
          g.WANT.time = j.time ?? 'day';
          playGame({ kind: 'frilled', squad: 0, mission: j.mission ?? 'waves', hand: 0.4, level: 'normal', safe: true, watch: () => g.S.time > 1 });
          g.WANT.weather = j.weather ?? 'clear';
          g.WANT.time = j.time ?? 'day';
          g.turn(true);
          g.settle();
          let [mx, mz] = j.mid ?? (j.huts ? g.MAP.huts : g.MAP.start);
          const put = (m, x, z, a) => {
            m.p.set(mx + x, g.terrain(mx + x, mz + z) + 1, mz + z);
            m.yaw = m.ly = a;
          };
          const foes = () => g.mechs.filter(m => m !== g.me && m.alive);
          if (j.foes) {
            for (let i = 0; i < 1200 && foes().length < j.foes.length; i++) g.step(1 / 30);
            j.foes.forEach(([x, z], i) => put(foes()[i], x, z, Math.PI));
          }
          if (j.me) {
            put(g.me, ...j.me);
            g.aim.y = j.me[2];
            g.setView();
          }
          for (let i = 0; i < 6; i++) g.step(1 / 60);
          if (j.burn) {
            g.hurt(foes()[0], 'CT', 1e6);
            for (let i = 0; i < 14; i++) g.step(1 / 30);
          }
          if (!j.me) {
            g.me.root.visible = false;
            if (g.me.disc) g.me.disc.visible = false;
          }
          const X = ([a, b, c]) => {
            const x = mx + a,
              z = mz + (j.bed ? g.river.mid(x) : c);
            return [x, Math.max(0, g.terrain(x, z)) + b, z];
          };
          g.cam.fov = j.fov;
          g.cam.updateProjectionMatrix();
          g.cam.position.set(...X(j.from));
          g.cam.lookAt(...X(j.to));
          g.cam.updateMatrixWorld();
          g.draw();
          return g.me.p.toArray().map(Math.round);
        }, j);
        await page.addStyleTag({ content: 'body>*:not(canvas){visibility:hidden!important}' });
        await page.screenshot({ path: `${O}g-i-${n}.png` });
        console.log(n, JSON.stringify(r));
      } catch (e) {
        console.log(n, e.message.slice(0, 300));
      }
    }),
);
await stop();
