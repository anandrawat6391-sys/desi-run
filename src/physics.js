// Custom lightweight 120Hz 2.5D suspension + loose-cargo physics solver
// Zero WASM dependencies -> instant load on mobile & desktop!
import { CAN_XS, FINISH_X, getRoadHeight, worldToKm } from './route.js';

export const DT = 1 / 120;
export const WHEELBASE = 2.86;
export const WHEEL_RADIUS = 0.39;
export const COM = { x: 1.4, y: 0.78 };

export const FUEL_CFG = {
  start: 0.56,
  gasDrain: 1 / 13.5,
  idleDrain: 1 / 24,
  perCargoPts: 25,
  timeLimit: 78,
};

// 8 authentic rural cargo items in the back of Anand's pickup
export const CARGO_DEFS = [
  { kind: 'sack', half: [0.34, 0.16, 0.28], mass: 11, x: -0.66, z: 0.32, yLayer: 0 },
  { kind: 'sack', half: [0.34, 0.16, 0.28], mass: 11, x: -0.66, z: -0.32, yLayer: 0 },
  { kind: 'crate', half: [0.3, 0.18, 0.26], mass: 9, x: 0.32, z: 0.32, yLayer: 0 },
  { kind: 'crate', half: [0.3, 0.18, 0.26], mass: 9, x: 0.32, z: -0.32, yLayer: 0 },
  { kind: 'sarso', half: [0.28, 0.16, 0.25], mass: 8, x: -0.18, z: 0.28, yLayer: 1 },
  { kind: 'sack', half: [0.32, 0.15, 0.26], mass: 10, x: -0.7, z: -0.24, yLayer: 1 },
  { kind: 'crate', half: [0.28, 0.16, 0.24], mass: 8, x: 0.34, z: -0.16, yLayer: 1 },
  { kind: 'ganna', half: [0.62, 0.16, 0.28], mass: 14, x: -0.22, z: 0.0, yLayer: 2 },
];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createPhysics() {
  const truck = {
    x: 0,
    y: 1,
    vx: 0,
    vy: 0,
    pitch: 0,
    omega: 0,
    mass: 1380,
    inertia: 1950,
    wheels: [
      { ax: -COM.x, s: 0, sv: 0, w: 0, angle: 0, pen: 0, slip: 0, load: 0, wx: 0, wy: 0 },
      { ax: WHEELBASE - COM.x, s: 0, sv: 0, w: 0, angle: 0, pen: 0, slip: 0, load: 0, wx: 0, wy: 0 },
    ],
  };

  const cargo = CARGO_DEFS.map((d) => ({
    ...d,
    // Position in truck-local space while aboard, or world space when ejected
    aboard: true,
    lx: d.x,
    ly: 0.9,
    lvx: 0,
    lvy: 0,
    rot: 0,
    rotV: 0,
    wx: 0,
    wy: 0,
    wz: d.z,
    wvx: 0,
    wvy: 0,
    wvz: 0,
    wRotZ: 0,
    wRotX: 0,
    wRotVZ: 0,
    wRotVX: 0,
  }));

  const state = {
    mode: 'ready', // 'ready' | 'drive' | 'over'
    why: '',
    fuel: FUEL_CFG.start,
    time: 0,
    dist: 0,
    dryTime: 0,
    airTime: 0,
    cans: CAN_XS.map((x, idx) => ({ x, idx, got: false, anim: -1 })),
    loadCount: CARGO_DEFS.length,
    impactEvent: 0,
  };

  const reset = (startX = 0) => {
    const r0 = getRoadHeight(startX);
    const r1 = getRoadHeight(startX + WHEELBASE);
    const pitch = Math.atan2(r1 - r0, WHEELBASE);
    const c = Math.cos(pitch);
    const s = Math.sin(pitch);

    truck.x = startX + COM.x * c - COM.y * s;
    truck.y = r0 + 0.04 + COM.x * s + COM.y * c;
    truck.vx = 0;
    truck.vy = 0;
    truck.pitch = pitch;
    truck.omega = 0;

    for (const w of truck.wheels) {
      w.s = 0;
      w.sv = 0;
      w.w = 0;
      w.angle = 0;
      w.pen = 0;
      w.slip = 0;
      w.load = 0;
    }

    cargo.forEach((item, i) => {
      const def = CARGO_DEFS[i];
      item.aboard = true;
      item.lx = def.x;
      item.ly = 0.72 + def.half[1] + def.yLayer * 0.34;
      item.lvx = 0;
      item.lvy = 0;
      item.rot = (i % 2 ? 0.03 : -0.025);
      item.rotV = 0;
      item.wz = def.z;
      item.wRotX = 0;
    });

    state.mode = 'ready';
    state.why = '';
    state.fuel = FUEL_CFG.start;
    state.time = 0;
    state.dist = 0;
    state.dryTime = 0;
    state.airTime = 0;
    state.cans.forEach((can) => {
      can.got = false;
      can.anim = -1;
    });
    state.loadCount = CARGO_DEFS.length;
    state.impactEvent = 0;

    syncCargoWorld();
    syncWheelWorld();
  };

  function syncWheelWorld() {
    const c = Math.cos(truck.pitch);
    const s = Math.sin(truck.pitch);
    for (const w of truck.wheels) {
      const ry = WHEEL_RADIUS - COM.y - 0.08 + w.s;
      w.wx = truck.x + w.ax * c - ry * s;
      w.wy = truck.y + w.ax * s + ry * c;
    }
  }

  function syncCargoWorld() {
    const c = Math.cos(truck.pitch);
    const s = Math.sin(truck.pitch);
    for (const item of cargo) {
      if (item.aboard) {
        const dx = item.lx - COM.x;
        const dy = item.ly - COM.y;
        item.wx = truck.x + dx * c - dy * s;
        item.wy = truck.y + dx * s + dy * c;
        item.wz = item.z;
        item.wRotZ = truck.pitch + item.rot;
      }
    }
  }

  const endRun = (why) => {
    if (state.mode === 'over') return;
    state.mode = 'over';
    state.why = why;
    state.loadCount = cargo.filter((it) => it.aboard).length;
  };

  function step(holdingGas, callbacks = {}) {
    let gas = 0;
    let brake = 0;

    if (state.mode === 'drive') {
      state.time += DT;
      const drain = holdingGas ? FUEL_CFG.gasDrain : FUEL_CFG.idleDrain;
      state.fuel = Math.max(0, state.fuel - drain * DT);
      gas = holdingGas && state.fuel > 0 ? 1 : 0;
      brake = holdingGas ? 0 : state.fuel > 0 ? 0.34 : 0.12;
    } else if (state.mode === 'over') {
      brake = state.why === 'finish' ? 0.55 : 0.9;
    }

    const c = Math.cos(truck.pitch);
    const s = Math.sin(truck.pitch);
    let fx = 0;
    let fy = -truck.mass * 9.81;
    let tau = 0;

    const springK = [64000, 58000];
    const dampC = [4800, 4400];
    const assist = state.mode === 'drive' ? clamp((36 - truck.x) / 18, 0, 1) : 0.6;
    const prevAxleV = truck.vx;
    const prevVy = truck.vy;
    const prevOmega = truck.omega;

    let maxLanding = 0;
    truck.wheels.forEach((w, idx) => {
      const ry = WHEEL_RADIUS - COM.y - 0.08 + w.s;
      const rx = w.ax * c - ry * s;
      const rzY = w.ax * s + ry * c;
      const wx = truck.x + rx;
      const wy = truck.y + rzY;
      w.wx = wx;
      w.wy = wy;

      // Point velocity at wheel hub
      const vx = truck.vx - truck.omega * rzY - s * w.sv;
      const vy = truck.vy + truck.omega * rx + c * w.sv;

      // Find closest road contact along wheel arc
      let bestDist = 9;
      let cx = wx;
      let cy = wy;
      for (let k = -8; k <= 8; k++) {
        const sx = wx + (k / 8) * WHEEL_RADIUS * 0.95;
        const sy = getRoadHeight(sx);
        const d = Math.hypot(sx - wx, sy - wy);
        if (d < bestDist) {
          bestDist = d;
          cx = sx;
          cy = sy;
        }
      }
      if (getRoadHeight(wx) > wy) bestDist = -bestDist;

      let normalF = 0;
      let tangentF = 0;
      let nx = 0;
      let ny = 1;
      const pen = WHEEL_RADIUS - bestDist;

      if (pen > 0) {
        const absD = Math.max(1e-4, Math.abs(bestDist));
        nx = (wx - cx) / absD;
        ny = (wy - cy) / absD;
        if (ny < 0) {
          nx = -nx;
          ny = -ny;
        }

        const vn = vx * nx + vy * ny;
        normalF = clamp(320000 * Math.min(pen, 0.14) - 3400 * vn, 0, 88000);
        if (w.pen <= 0 && normalF > 18000) {
          maxLanding = Math.max(maxLanding, clamp((normalF - 18000) / 36000, 0, 1));
        }

        const tx = ny;
        const ty = -nx;
        const vt = vx * tx + vy * ty;
        w.slip = w.w * WHEEL_RADIUS - vt;
        const mu = 1.28;
        tangentF = clamp(w.slip * 5200, -mu * normalF, mu * normalF);
      } else {
        w.slip = 0;
      }

      // Rear-biased diesel pickup torque curve
      const bias = idx === 0 ? 1.0 : 0.48;
      const vmax = 14.8;
      const engineT = gas * 3900 * bias * clamp(1 - (w.w * WHEEL_RADIUS) / vmax, 0, 1);
      const dragT = clamp(w.w * 35, -1, 1) * (brake * 2800 + 55 + (gas ? 0 : 140));
      w.w += ((engineT - dragT - tangentF * WHEEL_RADIUS) / 7.5) * DT;
      w.angle -= w.w * DT;
      w.pen = pen;
      w.load = normalF;

      const worldFx = normalF * nx + tangentF * ny;
      const worldFy = normalF * ny - tangentF * nx;

      // Project wheel contact force onto truck suspension axis
      const fLat = -worldFx * s + worldFy * c;
      const fLong = worldFx * c + worldFy * s;

      let springF = springK[idx] * w.s + dampC[idx] * w.sv * (w.sv > 0 ? 0.92 : 1.25) * (1 + assist * 0.5);
      if (w.s > 0.14) springF += 420000 * (w.s - 0.14);
      if (w.s < -0.18) springF += 320000 * (w.s + 0.18);

      w.sv += ((fLat - springF) / 86 - 9.81 * c) * DT;
      w.s = clamp(w.s + w.sv * DT, -0.24, 0.22);

      const appFx = fLong * c - springF * s;
      const appFy = fLong * s + springF * c;
      fx += appFx;
      fy += appFy;
      tau += rx * appFy - rzY * appFx;
    });

    // Pitch control & airborne feel (balanced so truck feels heavy & grounded like a real UP pickup!)
    const airborne = truck.wheels[0].pen <= 0 && truck.wheels[1].pen <= 0;
    state.airTime = airborne ? state.airTime + DT : 0;

    if (state.mode === 'drive') {
      const pitchScale = airborne ? 0.65 : 0.18;
      const pitchDrive = (gas > 0 ? 2200 * (0.35 + 0.65 * clamp(truck.x / 100, 0, 1)) : -2400) * pitchScale;
      tau += pitchDrive - truck.omega * (airborne ? 2800 : 4200 + assist * 1500);
      // Slight gentle squat torque under throttle
      tau += gas * 420;
      // Soft restoring stabilization when leaning slightly steep so casual play feels fair
      if (!airborne && Math.abs(truck.pitch) > 0.45) {
        tau -= Math.sign(truck.pitch) * (Math.abs(truck.pitch) - 0.45) * 4500;
      }
    } else {
      tau -= truck.omega * 3200;
    }

    // Air drag
    fx -= truck.vx * Math.abs(truck.vx) * 2.8;

    truck.vx += (fx / truck.mass) * DT;
    truck.vy += (fy / truck.mass) * DT;
    truck.omega += (tau / truck.inertia) * DT;

    // Gentle speed cap
    truck.vx = clamp(truck.vx, -8, 15.8);
    truck.x += truck.vx * DT;
    truck.y += truck.vy * DT;
    truck.pitch += truck.omega * DT;

    // Prevent driving behind Basti starting yard
    if (truck.x < -8) {
      truck.x = -8;
      if (truck.vx < 0) truck.vx = 0;
    }

    // Truck acceleration in local frame (drives cargo jostling!)
    const accX = (truck.vx - prevAxleV) / DT;
    const accY = (truck.vy - prevVy) / DT;
    const angAcc = (truck.omega - prevOmega) / DT;
    const localAccX = accX * c + accY * s;
    const localAccY = -accX * s + accY * c;

    // Update loose cargo in truck bed & outside when spilled
    const bedFloorY = 0.72;
    const bedMinX = -1.04;
    const bedMaxX = 0.86;

    for (let i = 0; i < cargo.length; i++) {
      const it = cargo[i];
      if (it.aboard) {
        const dx = it.lx - COM.x;
        const dy = it.ly - COM.y;
        const baseY = bedFloorY + it.half[1] + it.yLayer * 0.34;
        // Gravity + pseudo-forces from truck braking, acceleration, bumps & pitch
        const gx = -9.81 * s - localAccX * 0.55 + angAcc * dy * 0.25;
        const gy = -9.81 * c - localAccY * 0.55 - angAcc * dx * 0.25;

        const grip = assist * 14 + (it.kind === 'ganna' ? 6.5 : 5.4);
        it.lvx += (gx - it.lvx * grip) * DT;
        it.lvy += (gy - it.lvy * 3.8) * DT;
        it.lx += it.lvx * DT;
        it.ly += it.lvy * DT;

        if (it.ly < baseY) {
          it.ly = baseY;
          if (it.lvy < -0.6) it.rotV += (Math.random() - 0.5) * Math.abs(it.lvy) * 1.1;
          it.lvy = Math.max(0, -it.lvy * 0.14);
          it.lvx *= 0.86;
        }

        // Bed front wall (against cab)
        if (it.lx + it.half[0] > bedMaxX) {
          it.lx = bedMaxX - it.half[0];
          it.lvx = -Math.abs(it.lvx) * 0.22;
        }

        // Rear tailgate check: spill only when bouncing sharply above resting height or pitching steeply!
        const jumped = it.ly > baseY + 0.14;
        const steepTilt = truck.pitch > 0.42;
        if (it.lx - it.half[0] < bedMinX) {
          if ((jumped || steepTilt) && assist < 0.25 && it.lvx < -0.55) {
            // Eject cargo into world space!
            it.aboard = false;
            it.wx = truck.x + dx * c - dy * s;
            it.wy = truck.y + dx * s + dy * c;
            it.wz = it.z;
            it.wvx = truck.vx + it.lvx * c - it.lvy * s - 1.2;
            it.wvy = truck.vy + it.lvx * s + it.lvy * c + 1.4;
            it.wvz = (Math.random() - 0.5) * 1.1;
            it.wRotZ = truck.pitch + it.rot;
            it.wRotVZ = (Math.random() - 0.5) * 5.2;
            it.wRotVX = (Math.random() - 0.5) * 3.0;
          } else {
            it.lx = bedMinX + it.half[0];
            it.lvx = Math.abs(it.lvx) * 0.22;
          }
        }

        // Settle rotation inside bed
        it.rotV += (-it.rot * 28 - it.rotV * 6.5 - angAcc * 0.22) * DT;
        it.rot = clamp(it.rot + it.rotV * DT, -0.45, 0.45);
      } else {
        // Free-falling spilled cargo onto the road/grass
        it.wvy -= 9.81 * DT;
        it.wx += it.wvx * DT;
        it.wy += it.wvy * DT;
        it.wz += it.wvz * DT;
        it.wRotZ += it.wRotVZ * DT;
        it.wRotX += it.wRotVX * DT;
        const gy = getRoadHeight(it.wx) + it.half[1] * 0.75;
        if (it.wy < gy) {
          it.wy = gy;
          it.wvy = Math.abs(it.wvy) * 0.24;
          it.wvx *= 0.82;
          it.wvz *= 0.8;
          it.wRotVZ *= 0.72;
          it.wRotVX *= 0.72;
        }
      }
    }

    syncCargoWorld();
    syncWheelWorld();

    if (maxLanding > 0.14 && state.mode === 'drive') {
      state.impactEvent = Math.min(1, state.impactEvent + maxLanding);
      callbacks.onLand?.(maxLanding);
    }

    if (state.mode === 'drive') {
      state.dist = Math.max(state.dist, Math.min(FINISH_X, truck.x));
      state.loadCount = cargo.filter((it) => it.aboard).length;

      // Diesel jerrycan pickups
      for (const can of state.cans) {
        if (can.got) continue;
        const cx = can.x - truck.x;
        const cy = getRoadHeight(can.x) + 0.42 - truck.y;
        const lx = cx * c + cy * s + COM.x;
        const ly = -cx * s + cy * c + COM.y;
        if (lx > -1.3 && lx < 3.9 && ly > -1.2 && ly < 2.2) {
          can.got = true;
          can.anim = 0;
          state.fuel = 1;
          state.dryTime = 0;
          callbacks.onCan?.(can);
        }
      }

      // Check rollover (cab/roof hits ground upside down)
      const roofPts = [
        [1.1, 1.85],
        [1.65, 1.86],
        [2.05, 1.75],
      ];
      if (Math.cos(truck.pitch) < 0.34) {
        for (const [rx, ry] of roofPts) {
          const dx = rx - COM.x;
          const dy = ry - COM.y;
          const px = truck.x + dx * c - dy * s;
          const py = truck.y + dx * s + dy * c;
          if (py < getRoadHeight(px) + 0.08) {
            endRun('tip');
            callbacks.onEnd?.('tip');
            break;
          }
        }
      }

      // Reached Lucknow!
      if (truck.x >= FINISH_X) {
        endRun('finish');
        callbacks.onEnd?.('finish');
      }

      // Out of diesel
      if (state.fuel <= 0) {
        state.dryTime += DT;
        if ((Math.abs(truck.vx) < 0.55 && state.dryTime > 0.7) || state.dryTime > 4.0 || state.time > FUEL_CFG.timeLimit) {
          endRun('dry');
          callbacks.onEnd?.('dry');
        }
      }
    }

    // Advance pickup animations
    for (const can of state.cans) {
      if (can.anim >= 0) can.anim = Math.min(1, can.anim + DT * 2.5);
    }

    state.impactEvent = Math.max(0, state.impactEvent - DT * 2.5);
  }

  function getScore() {
    const km = Math.round(worldToKm(state.dist));
    const deliveredBonus = state.loadCount * FUEL_CFG.perCargoPts * Math.min(1, state.dist / FINISH_X);
    return Math.round(km + deliveredBonus);
  }

  reset(0);

  return {
    truck,
    cargo,
    state,
    reset,
    step,
    start() {
      if (state.mode === 'ready') state.mode = 'drive';
    },
    getScore,
  };
}
