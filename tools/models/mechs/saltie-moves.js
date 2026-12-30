// Movement and combat controller for CR-95S Salt Croc Mk2 (three.js).
//
//   const gltf = await new GLTFLoader().loadAsync('CR-95S_Salt_Croc_Mk2.glb');
//   const croc = new SaltCroc(gltf, {
//     groundAt: (x, z) => 0,                  // terrain height
//     waterAt:  (x, z) => -Infinity,          // water surface height (optional)
//     onShot: ({ origin, direction }) => {},  // main gun fired
//     onHit:  ({ name, reach }) => {},        // claw is live: test reach metres in front
//     onLand: ({ speed }) => {}, onStep: ({ foot, position }) => {},
//   });
//   scene.add(croc.object);
//
//   croc.drive(direction, 'run');   // world-space Vector3, 'walk' or 'run'; null to stop
//   croc.aimAt(point);              // torso and cannon track a world point; null to release
//   croc.jump(); croc.dash(); croc.roll(); croc.crouch(true); croc.climb(1);
//   croc.fire(); croc.strike(); croc.breach(); croc.twistFire(); croc.hurt();
//   every frame: croc.update(dt);
import * as THREE from 'three';

const LOOPS = ['Idle', 'Walk', 'Run', 'Wade', 'Leap', 'Crouch', 'Climb', 'Descent'];

// Speeds (m/s) at which each clip's feet hold the ground.
export const CLIP_SPEED = { Walk: 3.47, Run: 11.6, Wade: 1.83, Climb: 2.31 };

// Root travel for the one-shots: [start, end, metres].
const TRAVEL = { Dash: [0.16, 0.60, 9], Roll: [0.16, 0.90, 10], Breach: [0.24, 0.42, 2.5] };
const SHOTS = { BraceFire: [0.40], TwistFire: [0.34, 0.62] };
const HITS = {
  TwistStrike: { at: 0.34, until: 0.50, reach: 5.8 },
  Breach: { at: 0.36, until: 0.50, reach: 7.0 },
};
// Moving again cuts the recovery short from these times on.
const CANCEL = { Land: 0.45, BraceFire: 0.85, TwistFire: 0.98, TwistStrike: 0.68, Breach: 0.86, Roll: 0.95, Pivot: 0.74, Slide: 0.72, Hit: 0.3 };
const ROLL_SAFE = [0.20, 0.80]; // use croc.evading for dodge frames

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp = THREE.MathUtils.clamp;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const approach = (v, to, step) => (v < to ? Math.min(v + step, to) : Math.max(v - step, to));

export class SaltCroc {
  constructor(gltf, options = {}) {
    Object.assign(this, {
      groundAt: () => 0, waterAt: () => -Infinity,
      onShot() {}, onHit() {}, onLand() {}, onStep() {},
      gravity: 18, jumpSpeed: 16, acceleration: 14, wadeDepth: 1.2, stepHeight: 1.6,
      turnRate: { walk: 1.9, run: 1.5, wade: 1.0, air: 0.5 }, twistLimit: 1.9, twistRate: 2.4, reload: 0.95,
    }, options);

    this.object = gltf.scene;
    this.object.rotation.order = 'YXZ';
    this.node = {};
    this.object.traverse((o) => { this.node[o.name] = o; o.frustumCulled = false; });
    this.hoses = new Hoses(this.node);
    this.muzzle = this.node.barrel_R.userData.muzzle;

    this.mixer = new THREE.AnimationMixer(this.object);
    this.actions = {};
    for (const clip of gltf.animations) {
      const a = (this.actions[clip.name] = this.mixer.clipAction(clip));
      if (!LOOPS.includes(clip.name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
    }

    this.mode = 'ground';      // 'ground' | 'air' | 'climb'
    this.move = null;          // one-shot playing now
    this.time = 0;             // seconds into it
    this.velocity = new THREE.Vector3();
    this.speed = 0;
    this.heading = this.object.rotation.y;
    this.twist = 0;
    this.crouching = false;
    this.blocked = false;      // true while a step higher than stepHeight is in the way
    this.input = { direction: null, gait: 'walk' };
    this.climbing = 0;
    this.cooldown = 0;
    this.airTime = 0;
    this.jumped = false;
    this.kick = 0;             // recoil while on the move, 1 to 0
    this.aim = null;
    this.aimWeight = 0;
    this.base = new Map();     // clean clip pose under the live aim
    this.feet = { L: true, R: true };
    this.#play('Idle', 0);
  }

  // ---- commands ----------------------------------------------------------
  /** World-space direction (y is ignored) and gait. null stops; from a run that is a skid. */
  drive(direction, gait = 'walk') {
    const d = direction && Math.hypot(direction.x, direction.z) > 1e-3 ? direction : null;
    this.input.direction = d ? new THREE.Vector3(d.x, 0, d.z).normalize() : null;
    this.input.gait = gait;
  }
  aimAt(point) { this.aim = point ? (this.aim ?? new THREE.Vector3()).copy(point) : null; }
  crouch(on) { this.crouching = on; }
  jump() {
    if (this.mode === 'climb') return this.#leaveWall(true);
    if (this.#free && this.mode === 'ground') { this.#once('JumpLaunch', 0.06); return true; }
    return false;
  }
  dash() { return this.#start('Dash'); }
  roll() { return this.#start('Roll'); }
  strike() { return this.#start('TwistStrike'); }
  breach() { return this.#start('Breach'); }
  twistFire() { return this.cooldown <= 0 && this.#start('TwistFire'); }
  hurt() { if (this.mode === 'ground') { this.move = null; this.#once('Hit', 0.05); } }

  /** Plants and braces when standing still; fires from the hip when moving, airborne or crouched. */
  fire() {
    if (this.cooldown > 0 || (this.move && this.move !== 'Slide' && this.move !== 'Land')) return false;
    if (this.mode === 'climb') return false;
    if (this.mode === 'ground' && !this.move && !this.crouching && this.speed < 0.5 && !this.input.direction) {
      this.#once('BraceFire', 0.08);
    } else {
      this.kick = 1;
      this.shootNow = true;
    }
    this.cooldown = this.reload;
    return true;
  }

  /** 1 climbs up, -1 down, 0 holds. Face the wall first. null lets go. */
  climb(direction) {
    if (direction === null) { if (this.mode === 'climb') this.#leaveWall(false); return; }
    if (this.mode !== 'climb') {
      if (this.move) return;
      this.mode = 'climb'; this.velocity.set(0, 0, 0); this.speed = 0;
      this.#play('Climb', 0.18);
    }
    this.climbing = direction;
  }

  get grounded() { return this.mode === 'ground'; }
  get evading() { return this.move === 'Roll' && this.time > ROLL_SAFE[0] && this.time < ROLL_SAFE[1]; }
  get forward() { return new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading)); }

  // ---- frame -------------------------------------------------------------
  update(dt) {
    dt = Math.min(dt, 0.1);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.kick = Math.max(0, this.kick - dt / 0.34);
    const pos = this.object.position;

    if (this.mode === 'ground') this.#ground(dt, pos);
    else if (this.mode === 'air') this.#air(dt, pos);
    else this.#wall(dt, pos);
    this.object.rotation.y = this.heading;

    // The mixer skips values that did not change, so give it back a clean pose first.
    for (const [node, q] of this.base) node.quaternion.copy(q);
    this.node.barrel_R.position.copy(this.barrelBase ?? this.node.barrel_R.position);
    this.mixer.update(dt);
    this.#aimLive(dt);
    this.#footfalls();

    if (this.shootNow) { this.shootNow = false; this.#shoot(); }
  }

  // ---- ground ------------------------------------------------------------
  #ground(dt, pos) {
    const before = this.time;
    if (this.move) this.time += dt;
    const floor = this.groundAt(pos.x, pos.z);

    if (this.move) {
      this.#oneShot(before, pos);
      if (this.mode !== 'ground') return;
    }
    if (!this.move) {
      const depth = this.waterAt(pos.x, pos.z) - floor;
      const wading = depth > this.wadeDepth;
      const { direction, gait } = this.input;
      const running = gait === 'run' && !wading;
      if (!direction && this.speed > 8) { this.slideFrom = this.speed; this.#once('Slide', 0.08); return; }

      if (direction && !this.crouching) {
        const want = Math.atan2(direction.x, direction.z);
        const off = wrap(want - this.heading);
        if (Math.abs(off) > 2.2 && this.speed < 5) { this.pivot = { from: this.heading, by: off }; this.#once('Pivot', 0.08); return; }
        const rate = wading ? this.turnRate.wade : running ? this.turnRate.run : this.turnRate.walk;
        this.heading += clamp(off, -rate * dt, rate * dt);
        const top = wading ? CLIP_SPEED.Wade : running ? CLIP_SPEED.Run : CLIP_SPEED.Walk;
        this.speed = approach(this.speed, top * Math.max(0.35, Math.cos(off)), this.acceleration * dt);
      } else {
        this.speed = approach(this.speed, 0, this.acceleration * dt);
      }
      this.#travel(this.speed * dt, pos);

      // pick the clip from the actual speed and keep the feet locked to the ground
      const clip = this.speed < 0.4 ? (this.crouching ? 'Crouch' : 'Idle') : wading ? 'Wade' : this.speed > 6 ? 'Run' : 'Walk';
      this.#play(clip, clip === 'Crouch' || this.current === this.actions.Crouch ? 0.32 : 0.2);
      if (CLIP_SPEED[clip]) this.actions[clip].timeScale = clamp(this.speed / CLIP_SPEED[clip], 0.4, 1.5);
    }

    const here = this.groundAt(pos.x, pos.z);
    if (pos.y - here > this.stepHeight) { // walked off an edge
      this.velocity.copy(this.forward).multiplyScalar(this.speed);
      this.move = null; this.mode = 'air'; this.airTime = 0; this.jumped = false; this.#play('Descent', 0.25);
    } else {
      pos.y = THREE.MathUtils.damp(pos.y, here, 14, dt);
    }
  }

  #oneShot(before, pos) {
    const name = this.move, t = this.time, passed = (at) => before < at && t >= at;
    const span = TRAVEL[name];
    if (span) {
      const p = (x) => THREE.MathUtils.smoothstep(x, span[0], span[1]);
      this.#travel((p(t) - p(before)) * span[2], pos);
    }
    if (name === 'Slide') { // skids to a halt over 0.7 s
      const p = (x) => { const u = clamp(x / 0.7, 0, 1); return u - (u * u) / 2; };
      this.#travel((p(t) - p(before)) * this.slideFrom * 0.7, pos);
      this.speed = this.slideFrom * Math.max(0, 1 - t / 0.7);
    }
    if (name === 'Pivot') this.heading = this.pivot.from + this.pivot.by * THREE.MathUtils.smoothstep(t, 0.10, 0.70);
    if (name === 'JumpLaunch') {
      this.#travel(this.speed * (t - before), pos);
      if (passed(0.50)) {
        this.velocity.copy(this.forward).multiplyScalar(this.speed); this.velocity.y = this.jumpSpeed;
        this.move = null; this.mode = 'air'; this.airTime = 0; this.jumped = true; return;
      }
    }
    for (const at of SHOTS[name] ?? []) if (passed(at)) { this.shootNow = true; this.cooldown = this.reload; }
    const hit = HITS[name];
    if (hit && passed(hit.at)) this.onHit({ name, reach: hit.reach, duration: hit.until - hit.at });
    const done = t >= this.actions[name].getClip().duration - 0.02 || (this.input.direction && t >= CANCEL[name]);
    if (this.move === name && done) {
      this.move = null;
      this.speed = this.input.direction && name === 'Dash' ? 9 : 0;
    }
  }

  // ---- air ---------------------------------------------------------------
  #air(dt, pos) {
    this.airTime += dt;
    this.velocity.y -= this.gravity * dt;
    const { direction } = this.input;
    if (direction) { // a little steering in flight
      const off = wrap(Math.atan2(direction.x, direction.z) - this.heading);
      this.heading += clamp(off, -this.turnRate.air * dt, this.turnRate.air * dt);
      this.velocity.x += direction.x * 4 * dt; this.velocity.z += direction.z * 4 * dt;
    }
    const y = pos.y, x = pos.x, z = pos.z;
    pos.addScaledVector(this.velocity, dt);
    if (this.groundAt(pos.x, pos.z) > y + this.stepHeight && this.groundAt(x, z) <= y + 0.01) { // hit a cliff face
      pos.x = x; pos.z = z; this.velocity.x = this.velocity.z = 0; this.blocked = true;
    }
    if (!this.jumped || this.velocity.y < 0.35 * -this.jumpSpeed) this.#play('Descent', 0.28);
    else if (this.airTime > 0.12) this.#play('Leap', 0.24);
    const floor = this.groundAt(pos.x, pos.z);
    if (this.velocity.y < 0 && pos.y <= floor) {
      const speed = -this.velocity.y;
      pos.y = floor; this.mode = 'ground'; this.speed = 0; this.velocity.set(0, 0, 0);
      this.#once('Land', 0.07);
      this.onLand({ speed });
    }
  }

  // ---- wall --------------------------------------------------------------
  #wall(dt, pos) {
    this.actions.Climb.timeScale = this.climbing;
    pos.y += this.climbing * CLIP_SPEED.Climb * dt;
    const f = this.forward, floor = this.groundAt(pos.x, pos.z);
    if (this.climbing < 0 && pos.y <= floor) { pos.y = floor; this.mode = 'ground'; return; }
    if (this.climbing > 0 && this.groundAt(pos.x + f.x * 4.5, pos.z + f.z * 4.5) <= pos.y + 0.6) this.#leaveWall(false, true);
  }
  #leaveWall(kickOff, vault = false) {
    this.mode = 'air'; this.airTime = 0; this.jumped = vault || kickOff;
    this.velocity.copy(this.forward).multiplyScalar(vault ? 7 : kickOff ? -6 : 0);
    this.velocity.y = vault ? 9 : kickOff ? 9 : 0;
    return true;
  }

  // ---- live torso twist and gun aim ---------------------------------------
  #aimLive(dt) {
    const { torso, forearm_R: arm, barrel_R: barrel } = this.node;
    const live = this.aim && this.mode !== 'climb' && ![ 'Roll', 'TwistFire', 'TwistStrike', 'Breach', 'Hit', 'Dash' ].includes(this.move);
    this.aimWeight = approach(this.aimWeight, live ? 1 : 0, dt / 0.25);
    let want = 0;
    if (this.aim) {
      const p = this.object.position;
      want = clamp(wrap(Math.atan2(this.aim.x - p.x, this.aim.z - p.z) - this.heading), -this.twistLimit, this.twistLimit);
    }
    this.twist = approach(this.twist, live ? want : 0, this.twistRate * dt);

    this.base.clear();
    for (const n of [torso, arm]) this.base.set(n, n.quaternion.clone());
    this.barrelBase = barrel.position.clone();
    if (Math.abs(this.twist) < 1e-4 && this.aimWeight === 0 && this.kick === 0) return;

    // the clip's own turn is cancelled as the live aim takes over
    this.object.updateMatrixWorld(true);
    const w = this.aimWeight, q = new THREE.Quaternion(), dir = new THREE.Vector3();
    dir.set(0, 0, 1).applyQuaternion(torso.getWorldQuaternion(q));
    const own = wrap(Math.atan2(dir.x, dir.z) - this.heading);
    torso.quaternion.premultiply(q.setFromAxisAngle(UP, this.twist - own * w));
    if (this.kick) torso.quaternion.multiply(q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.10 * this.#recoil));
    torso.updateMatrixWorld(true);

    if (w > 0) {
      const from = new THREE.Vector3(), to = new THREE.Vector3(), turn = new THREE.Quaternion();
      const parent = arm.parent.getWorldQuaternion(new THREE.Quaternion());
      for (let i = 0; i < 2; i++) { // second pass corrects for the muzzle having moved
        barrel.getWorldPosition(from);
        dir.set(0, 0, 1).applyQuaternion(barrel.getWorldQuaternion(q));
        to.copy(this.aim ?? from).sub(from);
        if (to.lengthSq() < 9) break;
        turn.setFromUnitVectors(dir, to.normalize());
        const angle = 2 * Math.acos(clamp(Math.abs(turn.w), 0, 1));
        turn.slerp(q.identity(), 1 - w * Math.min(1, 0.8 / Math.max(angle, 1e-4))); // at most 45 degrees
        arm.quaternion.premultiply(parent).premultiply(turn).premultiply(parent.clone().invert());
        arm.updateMatrixWorld(true);
      }
    }
    if (this.kick) barrel.position.add(new THREE.Vector3(0, 0, -0.95 * this.#recoil).applyQuaternion(barrel.quaternion));
    this.object.updateMatrixWorld(true);
    this.hoses.solve();
  }
  get #recoil() { const u = 1 - this.kick; return u < 0.1 ? u / 0.1 : (1 - (u - 0.1) / 0.9) ** 2; }

  #shoot() {
    const barrel = this.node.barrel_R;
    this.object.updateMatrixWorld(true);
    this.onShot({
      origin: barrel.localToWorld(new THREE.Vector3(0, 0, this.muzzle)),
      direction: Z.clone().applyQuaternion(barrel.getWorldQuaternion(new THREE.Quaternion())),
    });
  }

  #footfalls() {
    const walking = !this.move && this.mode === 'ground' && this.speed > 0.4;
    const action = this.current, d = action.getClip().duration, u = (action.time % d) / d;
    for (const [foot, at] of [['L', 0], ['R', 0.5]]) {
      const planted = walking && ((u - at + 1) % 1) < 0.4;
      if (planted && !this.feet[foot]) this.onStep({ foot, position: this.node[`foot_${foot}`].getWorldPosition(new THREE.Vector3()) });
      this.feet[foot] = planted;
    }
  }

  // ---- plumbing ----------------------------------------------------------
  get #free() { return !this.move || this.move === 'Slide' || (this.move === 'Land' && this.time > 0.35); }
  #start(name) { if (!this.#free || this.mode !== 'ground') return false; this.#once(name); return true; }
  #travel(metres, pos) {
    const f = this.forward, reach = 2.2;
    const step = this.groundAt(pos.x + f.x * (metres + reach), pos.z + f.z * (metres + reach)) - pos.y;
    this.blocked = step > this.stepHeight;
    if (this.blocked) { this.speed = 0; return; }
    pos.x += f.x * metres; pos.z += f.z * metres;
  }
  #once(name, fade = 0.08) { this.move = name; this.time = 0; this.#play(name, fade, true); }
  #play(name, fade, restart = false) {
    const next = this.actions[name], last = this.current;
    if (last === next && !restart) return;
    const phase = last && ['Walk', 'Run', 'Wade'].includes(name) && ['Walk', 'Run', 'Wade'].includes(last.getClip().name)
      ? last.time / last.getClip().duration : 0; // stay in step when the gait changes
    next.reset(); next.timeScale = 1; next.time = phase * next.getClip().duration; next.play();
    if (last && last !== next) { if (fade) { last.fadeOut(fade); next.fadeIn(fade); } else last.stop(); }
    this.current = next;
  }
}

// Keeps the ammo feed chute and the waist rams attached while the torso is turned by code.
// The clips already contain solved chutes and rams; this only runs on top of live aiming.
class Hoses {
  constructor(node) {
    this.node = node;
    this.feed = node.pelvis.userData.feed; // attachment points baked into the GLB
    this.links = Array.from({ length: this.feed.links }, (_, i) => node[`link_${i + 1}`]);
    this.rams = ['waist_L', 'waist_R'].map((n) => {
      const [sleeve, mid, rod] = ['sleeve', 'mid', 'rod'].map((p) => node[`${n}_${p}`]);
      node.pelvis.updateWorldMatrix(true, true);
      const length = sleeve.getWorldPosition(new THREE.Vector3()).distanceTo(rod.getWorldPosition(new THREE.Vector3()));
      return { sleeve, mid, rod, length, midRest: mid.position.clone(), qs: sleeve.quaternion.clone(), qr: rod.quaternion.clone() };
    });
  }

  solve() {
    const { pelvis, forearm_R: arm } = this.node, f = this.feed, V = THREE.Vector3;
    const pq = pelvis.getWorldQuaternion(new THREE.Quaternion()), pinv = pq.clone().invert();
    const vec = (a) => new V(...a);
    // work in pelvis space
    const A = vec(f.start), B = pelvis.worldToLocal(arm.localToWorld(vec(f.end)));
    const aq = arm.getWorldQuaternion(new THREE.Quaternion());
    const out = vec(f.out).multiplyScalar(0.45), back = vec(f.back).applyQuaternion(aq).applyQuaternion(pinv).multiplyScalar(0.15);
    const N = 32, pts = Array.from({ length: N + 1 }, () => new V()), c1 = new V(), c2 = new V();
    const curve = (sag) => { // hanging cubic; more sag means a longer curve
      c1.copy(A).add(out); c1.y -= sag; c2.copy(B).add(back); c2.y -= sag * 0.9;
      let length = 0;
      pts.forEach((p, i) => {
        const t = i / N, s = 1 - t, a = s * s * s, b = 3 * t * s * s, c = 3 * t * t * s, d = t * t * t;
        p.set(A.x * a + c1.x * b + c2.x * c + B.x * d, A.y * a + c1.y * b + c2.y * c + B.y * d, A.z * a + c1.z * b + c2.z * c + B.z * d);
        if (i) length += p.distanceTo(pts[i - 1]);
      });
      return length;
    };
    let lo = 0, hi = 6, total = 0;
    for (let i = 0; i < 14; i++) { const s = (lo + hi) / 2; total = curve(s); if (total < f.length) lo = s; else hi = s; }

    const side = new V().crossVectors(new V(0, -1, 0), new V().subVectors(B, A).setY(0));
    if (side.length() < 0.05) side.set(1, 0, 0); else side.normalize();
    const n = this.links.length, ends = [A.clone()];
    for (let i = 1, k = 1, run = 0; i <= n; i++) {
      const want = (total * i) / n;
      while (k < N && run + pts[k].distanceTo(pts[k - 1]) < want) { run += pts[k].distanceTo(pts[k - 1]); k++; }
      ends.push(pts[k - 1].clone().lerp(pts[k], clamp((want - run) / pts[k].distanceTo(pts[k - 1]), 0, 1)));
    }
    const m = new THREE.Matrix4(), x = new V(), y = new V(), z = new V();
    this.links.forEach((link, i) => {
      z.subVectors(ends[i + 1], ends[i]).normalize();
      x.copy(side).addScaledVector(z, -side.dot(z)).normalize().multiplyScalar(f.side);
      y.crossVectors(z, x);
      link.position.addVectors(ends[i], ends[i + 1]).multiplyScalar(0.5);
      link.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
    });

    for (const r of this.rams) {
      const a = r.sleeve.getWorldPosition(new V()), b = r.rod.getWorldPosition(new V()), d = b.clone().sub(a), length = d.length();
      d.normalize();
      for (const [part, rest] of [[r.sleeve, r.qs], [r.rod, r.qr]]) {
        const parent = part.parent.getWorldQuaternion(new THREE.Quaternion()), q = parent.clone().multiply(rest);
        const swing = new THREE.Quaternion().setFromUnitVectors(Z.clone().applyQuaternion(q), d);
        part.quaternion.copy(parent.invert().multiply(swing.multiply(q)));
      }
      r.mid.position.copy(r.midRest); r.mid.position.z += (length - r.length) / 2;
    }
  }
}
