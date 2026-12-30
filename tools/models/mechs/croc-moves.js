// Movement, attacks and hunting brain for CR-100M Salt Croc (three.js).
//
//   const gltf = await new GLTFLoader().loadAsync('CR-100M_Salt_Croc.glb');
//   const croc = new Croc(gltf, {
//     groundAt: (x, z) => 0,                              // terrain height
//     waterAt:  (x, z) => -Infinity,                      // water surface height; it swims where it is deep enough
//     onHit:   ({ name, id, spheres }) => {},             // called every frame an attack is live
//     onSpore: ({ origin, velocity, gravity }) => {},     // one mortar round, three per volley
//     onDeath: () => {}, onLand: () => {}, onStep: ({ foot, position }) => {},
//   });
//   scene.add(croc.object);
//
// Let it fight on its own:
//   croc.hunt(player);              // any Object3D or { position }; null stops
// or drive it yourself:
//   croc.drive(direction, 'walk');  // 'crawl' | 'walk' | 'trot' | 'charge'; null stops
//   croc.lookAt(point);
//   croc.bite(); croc.lunge(); croc.tailSwing(); croc.die();
//   croc.thrash(); croc.tailBash(); croc.pounce(); croc.deathRoll(); croc.mortar(point); croc.hurt();
//   croc.detach('plate_L2');        // knock a part off; it tumbles to the ground
//   croc.collapse(5);               // bring it down for 5 seconds, gasping with its throat open
//   croc.weakSpot                   // { center, radius, exposed } of the glowing throat, for your hit test
// Every frame:
//   croc.update(dt);
import * as THREE from 'three';

const LOOPS = ['Idle', 'Crawl', 'Walk', 'Trot', 'Charge', 'Pounce', 'Climb', 'Swim', 'Float', 'Collapsed'];
const GAITS = { crawl: 'Crawl', walk: 'Walk', trot: 'Trot', charge: 'Charge' };

// Speeds (m/s) at which each clip's feet hold the ground.
export const CLIP_SPEED = { Crawl: 1.07, Walk: 2.04, Trot: 4.76, Charge: 12.57, Climb: 2.65, Swim: 6 };

// live: seconds the attack can hurt. parts: which nodes do the damage, with a radius in metres.
export const ATTACKS = {
  Bite:      { live: [0.36, 0.52], parts: [['jaw_bottom', 1.5, 2.6]] },
  Lunge:     { live: [0.42, 0.64], parts: [['jaw_bottom', 1.7, 2.6]] },
  Thrash:    { live: [0.22, 1.30], parts: [['jaw_bottom', 1.5, 2.6]] },
  TailSwing: { live: [0.46, 0.78], parts: [['tail_5', 1.3], ['tail_8', 1.1], ['tail_11', 1.0], ['tail_13', 0.9]] },
  TailBash:  { live: [0.48, 0.66], parts: [['tail_6', 1.2], ['tail_9', 1.2], ['tail_12', 1.2]] },
  DeathRoll: { live: [0.30, 1.60], parts: [['jaw_bottom', 1.5, 2.6], ['pelvis', 2.4]] },
  Land:      { live: [0.02, 0.16], parts: [['neck', 2.6], ['jaw_bottom', 1.6, 2.6]] },
};
// Root travel: [start, end, metres] segments, timed so planted feet stay put.
const TRAVEL = { Lunge: [[0.36, 0.57, 3.2], [0.70, 1.20, 1.45]], DeathRoll: [[0.30, 1.60, 1.5]] };
const SPORES = [0.42, 0.68, 0.94];
const CANCEL = { Land: 0.40, Bite: 0.66, Lunge: 0.90, TailSwing: 0.92, TailBash: 0.86, Thrash: 1.45, Brake: 0.72, Hit: 0.28, MortarFire: 1.40, DeathRoll: 1.80 };

const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const approach = (v, to, step) => (v < to ? Math.min(v + step, to) : Math.max(v - step, to));

const GLOWS = { SporeGlow: 1, Eye: 1, WeakSpot: 1 }; // materials that pulse, fade and flare

export class Croc {
  constructor(gltf, options = {}) {
    Object.assign(this, {
      groundAt: () => 0, waterAt: () => -Infinity, onHit() {}, onSpore() {}, onDeath() {}, onLand() {}, onStep() {},
      gravity: 20, pounceSpeed: 11, pounceLift: 8.5, acceleration: 9, stepHeight: 1.4, sporeGravity: 14,
      waterBoost: 2.6, maxSwim: 13,  // swims this many times faster than it moves on land, up to maxSwim m/s
      turnRate: { crawl: 0.9, walk: 1.2, trot: 1.35, charge: 0.9 },
    }, options);
    this.object = gltf.scene;
    this.object.rotation.order = 'YXZ';
    this.node = {};
    this.object.traverse((o) => { this.node[o.name] = o; o.frustumCulled = false; });
    this.draft = this.node.pelvis.userData.draft ?? 3.45; // how far the feet hang below the surface when it floats
    this.glow = {};                // own copies, so each croc glows by itself
    this.object.traverse((o) => {
      const name = o.material?.name;
      if (GLOWS[name]) { this.glow[name] ??= Object.assign(o.material.clone(), { userData: { level: o.material.emissiveIntensity } }); o.material = this.glow[name]; }
    });
    this.flare = 0; this.clock = 0;
    this.mixer = new THREE.AnimationMixer(this.object);
    this.actions = {};
    for (const clip of gltf.animations) {
      const a = (this.actions[clip.name] = this.mixer.clipAction(clip));
      if (!LOOPS.includes(clip.name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    }
    this.mode = 'ground';          // 'ground' | 'air' | 'dead'
    this.move = null;              // one-shot playing now
    this.time = 0;
    this.attackId = 0;
    this.speed = 0;
    this.heading = this.object.rotation.y;
    this.velocity = new V3();
    this.input = { direction: null, gait: 'walk' };
    this.gaze = null;
    this.look = { yaw: 0, pitch: 0 };
    this.base = new Map();
    this.prey = null;
    this.brain = { wait: 0.6, last: '' };
    this.debris = [];
    this.feet = {};
    this.blocked = false;
    this.swimming = false;
    this.down = 0;                 // seconds left on the ground after collapse()
    this.#play('Idle', 0);
  }

  // ---- commands ----------------------------------------------------------
  drive(direction, gait = 'walk') {
    const ok = direction && Math.hypot(direction.x, direction.z) > 1e-3;
    this.input.direction = ok ? new V3(direction.x, 0, direction.z).normalize() : null;
    this.input.gait = GAITS[gait] ? gait : 'walk';
  }
  lookAt(point) { this.gaze = point ? (this.gaze ?? new V3()).copy(point) : null; }
  bite() { return this.#start('Bite'); }
  lunge() { return this.#start('Lunge'); }
  thrash() { return this.#start('Thrash'); }
  tailSwing() { return this.#start('TailSwing'); }
  tailBash() { return this.#start('TailBash'); }
  deathRoll() { return this.#start('DeathRoll'); }
  pounce() { return this.#start('PounceStart'); }
  /** Three spore rounds. With a target they arc onto it, otherwise they fall 25 m ahead. */
  mortar(target = null) { this.sporeTarget = target ? new V3().copy(target) : null; return this.#start('MortarFire'); }
  /** Brings it down. It lies gasping with the throat exposed, then gets back up. */
  collapse(seconds = 5) {
    if (this.mode !== 'ground' || this.collapsed || this.swimming) return false;
    this.down = seconds; this.speed = 0; this.#once('Collapse', 0.1);
    return true;
  }
  get collapsed() { return this.move === 'Collapse' || this.move === 'Collapsed'; }
  /** The glowing throat. exposed is true only while the jaws are wide enough to shoot or stab through. */
  get weakSpot() {
    const throat = this.node.throat, gape = this.node.jaw_bottom.quaternion.angleTo(this.node.jaw_top.quaternion);
    return { center: throat.getWorldPosition(new V3()), radius: 0.55, exposed: this.mode !== 'dead' && gape > 0.42 };
  }
  hurt() { if (this.collapsed) { this.flare = 1; return; } if (this.mode === 'ground') { this.move = null; this.#once('Hit', 0.05); } }
  die() {
    if (this.mode === 'dead') return;
    this.mode = 'dead'; this.down = 0; this.prey = null; this.gaze = null; this.speed = 0;
    this.#once('Death', 0.12);
    this.onDeath();
  }
  /** Back to life for respawning. Parts you detached return too. */
  revive() {
    this.mode = 'ground'; this.move = null; this.down = 0;
    for (const d of this.debris) d.object.removeFromParent();
    this.debris.length = 0;
    this.object.traverse((o) => { if (o.userData.detached) { o.visible = true; o.userData.detached = false; } });
    this.#play('Idle', 0);
  }
  /** Hands control to the built-in brain. Pass an Object3D or { position }, or null to stop. */
  hunt(prey) { this.prey = prey; if (!prey) { this.drive(null); this.lookAt(null); } }

  /**
   * Knocks off one part and everything attached to it: jaw_top, jaw_bottom, mortar_base, plates_L, plates_R,
   * plate_L1 to plate_R3, tail_1 to tail_13, foreleg_L, hindleg_R and so on. Returns the loose piece.
   */
  detach(name, push = new V3((Math.random() - 0.5) * 6, 5, (Math.random() - 0.5) * 6)) {
    const part = this.node[name];
    if (!part || !part.visible || !this.object.parent) return null;
    this.object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(part), centre = box.getCenter(new V3());
    const piece = new THREE.Group(), copy = part.clone(true);
    part.matrixWorld.decompose(copy.position, copy.quaternion, copy.scale);
    piece.position.copy(centre); copy.position.sub(centre);
    piece.add(copy); this.object.parent.add(piece);
    part.visible = false; part.userData.detached = true;
    this.debris.push({ object: piece, velocity: push.clone(), spin: new V3().randomDirection().multiplyScalar(3), still: false });
    return piece;
  }

  get forward() { return new V3(Math.sin(this.heading), 0, Math.cos(this.heading)); }
  get busy() { return this.move !== null || this.mode !== 'ground'; }

  // ---- frame -------------------------------------------------------------
  update(dt) {
    dt = Math.min(dt, 0.1);
    if (this.prey) this.#think(dt);
    if (this.mode === 'air') this.#air(dt); else this.#ground(dt);
    this.object.rotation.y = this.heading;

    for (const [n, q] of this.base) n.quaternion.copy(q); // undo last frame's live look before the clip writes
    this.mixer.update(dt);
    this.#gazeLive(dt);
    this.object.updateMatrixWorld(true);
    this.#strike();
    this.#footfalls();
    for (const d of this.debris) this.#tumble(d, dt);
    this.#shine(dt);
  }

  #ground(dt) {
    const pos = this.object.position, before = this.time;
    if (this.move) {
      this.time += dt;
      const t = this.time, passed = (at) => before < at && t >= at, name = this.move;
      for (const [a, b, metres] of TRAVEL[name] ?? []) this.#travel((smooth(t, a, b) - smooth(before, a, b)) * metres);
      if (name === 'Brake') {
        const p = (x) => { const u = clamp(x / 0.7, 0, 1); return u - (u * u) / 2; };
        this.#travel((p(t) - p(before)) * this.brakeFrom * 0.7);
      }
      if (name === 'MortarFire') SPORES.forEach((at, i) => { if (passed(at)) this.#spore(i); });
      if (name === 'PounceStart') {
        this.#travel(this.speed * dt);
        if (passed(0.44)) {
          this.velocity.copy(this.forward).multiplyScalar(this.pounceSpeed + this.speed * 0.3); this.velocity.y = this.pounceLift;
          this.move = null; this.mode = 'air'; this.airTime = 0; return;
        }
      }
      if (name === 'Collapsed') { this.down -= dt; if (this.down <= 0) this.#once('GetUp', 0.12); }
      const length = name === 'Collapsed' ? Infinity : this.actions[name].getClip().duration;
      if (name === 'Collapse' && t >= length - 0.03) { this.#once('Collapsed', 0.05); return; }
      if (this.mode !== 'dead' && (t >= length - 0.02 || (this.input.direction && t >= CANCEL[name]))) { this.move = null; this.speed = 0; }
    }
    if (!this.move && this.mode === 'ground') {
      const { direction, gait } = this.input, wet = this.swimming;
      if (!direction && this.speed > 9 && !wet) { this.brakeFrom = this.speed; this.speed = 0; this.#once('Brake', 0.08); return; }
      if (direction) {
        const off = wrap(Math.atan2(direction.x, direction.z) - this.heading), rate = this.turnRate[gait];
        this.heading += clamp(off, -rate * dt, rate * dt);
        const steep = !wet && this.slope > 0.2, land = CLIP_SPEED[GAITS[gait]], top = wet ? Math.min(land * this.waterBoost, this.maxSwim) : steep ? CLIP_SPEED.Climb : land;
        this.speed = approach(this.speed, top * Math.max(0.45, Math.cos(off)), this.acceleration * dt);
      } else this.speed = approach(this.speed, 0, this.acceleration * dt);
      this.#travel(this.speed * dt);
      const s = this.speed, clip = wet ? (s < 0.5 ? 'Float' : 'Swim') : s < 0.25 ? 'Idle' : this.slope > 0.2 ? 'Climb' : s > 7.5 ? 'Charge' : s > 3.1 ? 'Trot' : gait === 'crawl' && s < 1.4 ? 'Crawl' : 'Walk';
      this.#play(clip, wet || this.wasWet ? 0.45 : 0.22);
      this.wasWet = wet;
      if (CLIP_SPEED[clip]) this.actions[clip].timeScale = clamp(s / CLIP_SPEED[clip], wet ? 0.55 : 0.35, wet ? 1.9 : 1.6);
    }
    // sit on the terrain: height from under the feet, pitch and roll from its slope
    const f = this.forward, r = new V3(f.z, 0, -f.x), g = (a, b) => this.groundAt(pos.x + f.x * a + r.x * b, pos.z + f.z * a + r.z * b);
    const front = g(2.6, 0), rear = g(-4.2, 0), left = g(-0.8, 2.2), right = g(-0.8, -2.2);
    this.slope = Math.atan2(front - rear, 6.8);
    const bed = rear + (front - rear) * (4.2 / 6.8), surface = this.waterAt(pos.x, pos.z), depth = surface - bed;
    // starts to swim a little before it floats, and keeps swimming a little after, so the bank does not flicker
    this.swimming = this.mode === 'ground' && !this.collapsed && depth > this.draft * (this.swimming ? 0.62 : 0.76);
    const afloat = surface - this.draft > bed, wave = afloat && this.mode === 'ground' ? Math.sin(this.clock * 1.7) * 0.07 : 0;
    if (afloat) this.slope = 0;
    const k = 1 - Math.exp(-(afloat ? 4 : 9) * dt);
    this.object.rotation.x += (-this.slope - this.object.rotation.x) * k;
    this.object.rotation.z += ((afloat ? 0 : Math.atan2(left - right, 4.4)) - this.object.rotation.z) * k;
    const sinks = this.mode === 'dead' && afloat ? 0.9 : 0; // a dead croc wallows lower
    pos.y = THREE.MathUtils.damp(pos.y, Math.max(bed, surface - this.draft - sinks) + wave, afloat ? 5 : 14, dt);
  }

  #air(dt) {
    const pos = this.object.position;
    this.airTime += dt;
    this.velocity.y -= this.gravity * dt;
    const x = pos.x, z = pos.z;
    pos.addScaledVector(this.velocity, dt);
    if (this.groundAt(pos.x, pos.z) > pos.y + this.stepHeight) { pos.x = x; pos.z = z; }
    if (this.airTime > 0.07) this.#play('Pounce', 0.12);
    this.object.rotation.x *= Math.exp(-4 * dt); this.object.rotation.z *= Math.exp(-4 * dt);
    const bed = this.groundAt(pos.x, pos.z), wet = this.waterAt(pos.x, pos.z) - this.draft, floor = Math.max(bed, wet);
    if (this.velocity.y < 0 && pos.y <= floor && wet > bed) { // splashes down and swims on
      this.mode = 'ground'; this.swimming = true; this.speed = Math.hypot(this.velocity.x, this.velocity.z) * 0.6; this.velocity.set(0, 0, 0);
      this.#play('Swim', 0.25); this.onLand({ water: true });
      return;
    }
    if (this.velocity.y < 0 && pos.y <= floor) {
      pos.y = floor; this.mode = 'ground'; this.speed = 0; this.velocity.set(0, 0, 0);
      this.#once('Land', 0.06);
      this.onLand({ water: false });
    }
  }

  // ---- the brain: stalk, close in, choose an attack by range and angle -----
  #think(dt) {
    if (this.mode === 'dead') return;
    const target = this.prey.position ?? this.prey, to = new V3().subVectors(target, this.object.position).setY(0);
    const range = to.length(), angle = wrap(Math.atan2(to.x, to.z) - this.heading), side = Math.abs(angle);
    this.lookAt(new V3().copy(target).setY((target.y ?? 0) + 1.2));
    this.brain.wait -= dt;
    if (this.busy) { this.drive(null); return; }
    const mortarOk = !this.swimming;
    const pick = (...names) => { // avoids repeating itself
      const list = names.filter((n) => n !== this.brain.last), name = (list.length ? list : names)[Math.floor(Math.random() * (list.length || names.length))];
      this.brain.last = name; this.brain.wait = 0.35 + Math.random() * 0.7;
      name === 'mortar' ? this.mortar(target) : this[name]();
    };
    if (this.brain.wait <= 0) {
      if (range < 11.5 && side < 0.35) return this.swimming ? pick('bite', 'deathRoll', 'thrash') : pick('bite', 'bite', 'thrash', 'deathRoll');
      if (range < 14.5 && side < 0.22) return pick('lunge');
      if (range < 12 && side > 2.5) return pick('tailBash', 'tailSwing');
      if (range < 12 && side > 1.5) return pick('tailSwing');
      if (range > 17 && range < 22 && side < 0.15 && Math.random() < dt * 0.9) return pick('pounce');
      if (mortarOk && range > 26 && Math.random() < dt * 0.25) return pick('mortar');
    }
    if (range < 9.5 && side < 0.35) { this.drive(null); return; }
    const gait = range > 30 ? 'trot' : range > 20 ? (this.speed > 7 || Math.random() < dt * 0.6 ? 'charge' : 'crawl') : range > 12 ? (this.speed > 7 ? 'charge' : 'trot') : 'walk';
    this.drive(to, side > 1.1 ? 'walk' : gait);
  }

  // ---- live parts ---------------------------------------------------------
  #gazeLive(dt) {
    const { neck, head } = this.node;
    let yaw = 0, pitch = 0;
    const free = !this.move || this.move === 'MortarFire' || this.move === 'Brake';
    if (this.gaze && free && this.mode === 'ground') {
      const from = neck.getWorldPosition(new V3()), d = new V3().subVectors(this.gaze, from);
      yaw = wrap(Math.atan2(d.x, d.z) - this.heading);
      yaw = Math.abs(yaw) > 2.3 ? 0 : clamp(yaw, -0.75, 0.75); // gives up on what is behind it
      pitch = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)) - this.object.rotation.x, -0.35, 0.12);
    }
    const k = 1 - Math.exp(-(free ? 5 : 14) * dt);
    this.look.yaw += (yaw - this.look.yaw) * k; this.look.pitch += (pitch - this.look.pitch) * k;
    this.base.clear();
    for (const n of [neck, head]) this.base.set(n, n.quaternion.clone());
    const e = new THREE.Euler(this.look.pitch / 2, this.look.yaw / 2, 0, 'YXZ'), q = new THREE.Quaternion().setFromEuler(e);
    neck.quaternion.premultiply(q); head.quaternion.premultiply(q);
  }
  #strike() {
    const a = ATTACKS[this.move];
    if (!a || this.time < a.live[0] || this.time > a.live[1]) return;
    const spheres = a.parts.filter(([n]) => this.node[n].visible).map(([n, radius, ahead = 0]) => ({ center: this.node[n].localToWorld(new V3(0, 0, ahead)), radius }));
    if (spheres.length) this.onHit({ name: this.move, id: this.attackId, spheres }); // same id for the whole attack: count it once
  }
  #spore(i) {
    if (!this.node.mortar.visible || !this.node.mortar_base.visible) return;
    this.object.updateMatrixWorld(true);
    const origin = this.node.mortar.localToWorld(new V3(...this.node.mortar.userData.muzzles[i]));
    const target = this.sporeTarget ? this.sporeTarget.clone() : this.object.position.clone().addScaledVector(this.forward, 25);
    target.x += (Math.random() - 0.5) * 5; target.z += (Math.random() - 0.5) * 5;
    const d = target.sub(origin), flat = Math.hypot(d.x, d.z), t = 1.1 + flat * 0.035, g = this.sporeGravity;
    this.onSpore({ origin, velocity: new V3(d.x / t, d.y / t + (g * t) / 2, d.z / t), gravity: g });
  }
  #footfalls() {
    const clip = this.current.getClip().name, cycle = { Crawl: [0, 0.25, 0.5, 0.75], Walk: [0, 0.25, 0.5, 0.75], Trot: [0, 0.54, 0.5, 0.04], Charge: [0, 0.5, 0.12, 0.62], Climb: [0, 0.54, 0.5, 0.04] }[clip];
    const u = this.current.time / this.current.getClip().duration;
    ['foot_L', 'paw_L', 'foot_R', 'paw_R'].forEach((foot, i) => { // clip phase 0 is touchdown
      const down = !!cycle && (u + cycle[i]) % 1 < 0.35;
      if (down && !this.feet[foot]) this.onStep({ foot, position: this.node[foot].getWorldPosition(new V3()) });
      this.feet[foot] = down;
    });
  }
  #shine(dt) {
    this.clock += dt;
    this.flare = Math.max(0, this.flare - dt * 2.5);
    const { SporeGlow, Eye, WeakSpot } = this.glow, dead = this.mode === 'dead';
    const charging = this.move === 'MortarFire' ? 1 + 1.3 * smooth(this.time, 0, 0.4) * (1 - smooth(this.time, 0.95, 1.5)) : 1;
    const to = (m, level, rate) => { if (m) m.emissiveIntensity += (m.userData.level * level - m.emissiveIntensity) * (1 - Math.exp(-rate * dt)); };
    to(SporeGlow, dead ? 0 : charging * (0.85 + 0.15 * Math.sin(this.clock * 2.2)), dead ? 1.2 : 10);
    to(Eye, dead ? 0 : 1, 2);
    to(WeakSpot, dead ? 0.1 : (this.collapsed ? 1.5 + 0.7 * Math.sin(this.clock * 6.3) : 0.7) + 3 * this.flare, 14);
  }
  #tumble(d, dt) {
    if (d.still) return;
    const o = d.object, ground = this.groundAt(o.position.x, o.position.z);
    d.velocity.y -= 18 * dt; o.position.addScaledVector(d.velocity, dt);
    const w = d.spin.length();
    if (w > 0.01) o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(d.spin.clone().divideScalar(w), w * dt));
    const sunk = ground - new THREE.Box3().setFromObject(o).min.y;
    if (sunk > 0) {
      o.position.y += sunk; d.velocity.y *= -0.25; d.velocity.x *= 0.6; d.velocity.z *= 0.6; d.spin.multiplyScalar(0.5);
      if (d.velocity.lengthSq() < 0.4) { d.still = true; o.position.y -= new THREE.Box3().setFromObject(o, true).min.y - ground - 0.01; }
    }
  }

  // ---- plumbing ----------------------------------------------------------
  #start(name) {
    if (this.mode !== 'ground' || (this.move && !(this.time >= (CANCEL[this.move] ?? Infinity)))) return false;
    this.#once(name);
    return true;
  }
  #travel(metres) {
    const p = this.object.position, f = this.forward, reach = 5.5;
    const ahead = this.groundAt(p.x + f.x * reach, p.z + f.z * reach) - Math.max(this.groundAt(p.x + f.x * (reach - 1.5), p.z + f.z * (reach - 1.5)), this.swimming ? p.y : -Infinity);
    this.blocked = metres > 0 && ahead > this.stepHeight + 0.6; // steeper than about 53 degrees counts as a wall
    if (this.blocked) { this.speed = 0; return; }
    p.x += f.x * metres; p.z += f.z * metres;
  }
  #once(name, fade = 0.09) { this.move = name; this.time = 0; this.attackId++; this.#play(name, fade, true); }
  #play(name, fade, restart = false) {
    const next = this.actions[name], last = this.current;
    if (last === next && !restart) return;
    const walks = ['Crawl', 'Walk'], runs = ['Trot', 'Climb'], from = last?.getClip().name;
    const phase = last && [walks, runs].some((g) => g.includes(name) && g.includes(from)) ? last.time / last.getClip().duration : 0;
    next.reset(); next.timeScale = 1; next.time = phase * next.getClip().duration; next.play();
    if (last && last !== next) { if (fade) { last.fadeOut(fade); next.fadeIn(fade); } else last.stop(); }
    this.current = next;
  }
}
