// Heavy 120Hz 2.5D Passenger Bus physics solver (UP 51 · Anand Bus Seva)
export const DT = 1 / 120;
export const WHEELBASE = 4.15;
export const WHEEL_RADIUS = 0.48;
export const COM = { x: 0, y: 1.15 }; // Centered under bus chassis
export const MAX_PASSENGERS = 36;
export const FARE_PER_PASSENGER = 45;

export const FUEL_CFG = {
  start: 0.78,
  gasDrain: 1 / 92,   // Lasts ~92 s full throttle -> rewards stop refueling across 3-5 min journey!
  idleDrain: 1 / 260,
  canRefill: 0.38,
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createBusPhysics(routeData) {
  let rd = routeData;

  const bus = {
    x: 0,
    y: 1.2,
    vx: 0,
    vy: 0,
    pitch: 0,
    omega: 0,
    mass: 6800,
    inertia: 34000,
    doorOpen: 0, // 0 closed .. 1 open
    doorTarget: 0,
    wheels: [
      { ax: -WHEELBASE * 0.5, s: 0, sv: 0, w: 0, angle: 0, pen: 0, slip: 0, load: 0, wx: 0, wy: 0 },
      { ax: WHEELBASE * 0.5, s: 0, sv: 0, w: 0, angle: 0, pen: 0, slip: 0, load: 0, wx: 0, wy: 0 },
    ],
  };

  const state = {
    mode: 'select', // 'select' | 'drive' | 'walk' | 'over'
    why: '',
    fuel: FUEL_CFG.start,
    time: 0,
    dist: 0,
    dryTime: 0,
    passengers: 0,
    totalBoarded: 0,
    totalAlighted: 0,
    fares: 0,
    stopsServed: 0,
    chaiCount: 0,
    impactEvent: 0,
    cans: [],
  };

  function reset(newRouteData) {
    if (newRouteData) rd = newRouteData;
    const startX = 2.0;
    const r0 = rd.getRoadHeight(startX - WHEELBASE * 0.5);
    const r1 = rd.getRoadHeight(startX + WHEELBASE * 0.5);
    const pitch = Math.atan2(r1 - r0, WHEELBASE);

    bus.x = startX;
    bus.y = (r0 + r1) * 0.5 + 1.02;
    bus.vx = 0;
    bus.vy = 0;
    bus.pitch = pitch;
    bus.omega = 0;
    bus.doorOpen = 0;
    bus.doorTarget = 0;
    for (const w of bus.wheels) {
      w.s = 0;
      w.sv = 0;
      w.w = 0;
      w.angle = 0;
      w.pen = 0;
      w.slip = 0;
      w.load = 0;
    }

    rd.stops.forEach((s, i) => {
      s.visited = i === 0;
      s.served = false;
      s.fuelUsed = false;
      s.chaiUsed = false;
    });

    state.why = '';
    state.fuel = FUEL_CFG.start;
    state.time = 0;
    state.dist = startX;
    state.dryTime = 0;
    state.passengers = 6; // Starting passengers already aboard from Basti Depot!
    state.totalBoarded = 6;
    state.totalAlighted = 0;
    state.fares = 0;
    state.stopsServed = 0;
    state.chaiCount = 0;
    state.impactEvent = 0;
    state.cans = rd.canXs.map((x, idx) => ({ x, idx, got: false, anim: -1 }));

    syncWheels();
  }

  function syncWheels() {
    const c = Math.cos(bus.pitch);
    const s = Math.sin(bus.pitch);
    for (const w of bus.wheels) {
      const ry = WHEEL_RADIUS - 1.02 + w.s;
      w.wx = bus.x + w.ax * c - ry * s;
      w.wy = bus.y + w.ax * s + ry * c;
    }
  }

  function getNearestStop(maxDist = 18) {
    let best = null;
    let bestD = maxDist;
    for (const st of rd.stops) {
      const d = Math.abs(bus.x - st.x);
      if (d < bestD) {
        bestD = d;
        best = st;
      }
    }
    return best;
  }

  function getDoorWorldPos() {
    const c = Math.cos(bus.pitch);
    const s = Math.sin(bus.pitch);
    const lx = 2.15;
    const lz = -1.95; // Step directly onto the platform side facing Receiver, Chai & Diesel!
    return {
      x: bus.x + lx * c,
      y: rd.getTerrainHeight(bus.x + lx * c, lz),
      z: lz,
      s,
    };
  }

  function endRun(why) {
    if (state.mode === 'over') return;
    state.mode = 'over';
    state.why = why;
    bus.doorTarget = 1;
  }

  function step(gasInput, brakeInput, callbacks = {}) {
    // Animate bus door smoothly
    bus.doorOpen += (bus.doorTarget - bus.doorOpen) * Math.min(1, DT * 5.2);

    const driving = state.mode === 'drive';
    let gas = 0;
    let brake = 0;
    let reverse = 0;

    if (driving) {
      state.time += DT;
      const effGas = gasInput && state.fuel > 0 ? 1 : 0;
      const drain = effGas ? FUEL_CFG.gasDrain : FUEL_CFG.idleDrain;
      state.fuel = Math.max(0, state.fuel - drain * DT);
      gas = effGas;
      if (brakeInput) {
        if (bus.vx > 0.35) brake = 1;
        else if (state.fuel > 0) reverse = 0.55;
        else brake = 1;
      } else if (!gas) {
        brake = 0.14;
      }
    } else {
      // Parked while selecting route, walking outside, or finished
      brake = 1;
    }

    const c = Math.cos(bus.pitch);
    const s = Math.sin(bus.pitch);
    let fx = 0;
    let fy = -bus.mass * 9.81;
    let tau = 0;

    const springK = [220000, 210000];
    const dampC = [24000, 22000];
    let maxLand = 0;

    bus.wheels.forEach((w, idx) => {
      const ry = WHEEL_RADIUS - 1.02 + w.s;
      const rx = w.ax * c - ry * s;
      const rzY = w.ax * s + ry * c;
      const wx = bus.x + rx;
      const wy = bus.y + rzY;
      w.wx = wx;
      w.wy = wy;

      const vx = bus.vx - bus.omega * rzY - s * w.sv;
      const vy = bus.vy + bus.omega * rx + c * w.sv;

      let bestDist = 9;
      let cx = wx;
      let cy = wy;
      for (let k = -6; k <= 6; k++) {
        const sx = wx + (k / 6) * WHEEL_RADIUS * 0.92;
        const sy = rd.getRoadHeight(sx);
        const d = Math.hypot(sx - wx, sy - wy);
        if (d < bestDist) {
          bestDist = d;
          cx = sx;
          cy = sy;
        }
      }
      if (rd.getRoadHeight(wx) > wy) bestDist = -bestDist;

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
        normalF = clamp(1200000 * Math.min(pen, 0.16) - 18000 * vn, 0, 260000);
        if (w.pen <= 0 && normalF > 70000) {
          maxLand = Math.max(maxLand, clamp((normalF - 70000) / 140000, 0, 1));
        }

        const tx = ny;
        const ty = -nx;
        const vt = vx * tx + vy * ty;
        w.slip = w.w * WHEEL_RADIUS - vt;
        const mu = 1.25;
        tangentF = clamp(w.slip * 21000, -mu * normalF, mu * normalF);
      } else {
        w.slip = 0;
      }

      // Heavy realistic diesel passenger bus pace (max ~10.8 m/s ≈ 39 km/h -> scenic 2.5–4 min journey!)
      const bias = idx === 0 ? 1.0 : 0.45;
      const vmax = 10.8;
      const driveT =
        gas * 14500 * bias * clamp(1 - (w.w * WHEEL_RADIUS) / vmax, 0, 1) -
        reverse * 7500 * bias * clamp(1 + (w.w * WHEEL_RADIUS) / 4.2, 0, 1);
      const dragT = clamp(w.w * 28, -1, 1) * (brake * 18000 + 260 + (gas || reverse ? 0 : 480));
      w.w += ((driveT - dragT - tangentF * WHEEL_RADIUS) / 28) * DT;
      w.angle -= w.w * DT;
      w.pen = pen;
      w.load = normalF;

      const worldFx = normalF * nx + tangentF * ny;
      const worldFy = normalF * ny - tangentF * nx;
      const fLat = -worldFx * s + worldFy * c;
      const fLong = worldFx * c + worldFy * s;

      let springF = springK[idx] * w.s + dampC[idx] * w.sv;
      if (w.s > 0.16) springF += 1200000 * (w.s - 0.16);
      if (w.s < -0.18) springF += 950000 * (w.s + 0.18);
      w.sv += ((fLat - springF) / 360 - 9.81 * c) * DT;
      w.s = clamp(w.s + w.sv * DT, -0.24, 0.22);

      const appFx = fLong * c - springF * s;
      const appFy = fLong * s + springF * c;
      fx += appFx;
      fy += appFy;
      tau += rx * appFy - rzY * appFx;
    });

    // Strong bus stability so passenger bus rides firmly and never flips unfairly
    tau -= bus.omega * 52000;
    if (Math.abs(bus.pitch) > 0.28) {
      tau -= Math.sign(bus.pitch) * (Math.abs(bus.pitch) - 0.28) * 140000;
    }

    // Air drag
    fx -= bus.vx * Math.abs(bus.vx) * 26;

    bus.vx += (fx / bus.mass) * DT;
    bus.vy += (fy / bus.mass) * DT;
    bus.omega += (tau / bus.inertia) * DT;

    bus.vx = clamp(bus.vx, -4.5, 11.4);
    bus.x += bus.vx * DT;
    bus.y += bus.vy * DT;
    bus.pitch = clamp(bus.pitch + bus.omega * DT, -0.45, 0.45);

    if (bus.x < -4) {
      bus.x = -4;
      if (bus.vx < 0) bus.vx = 0;
    }

    // Keep parking rock steady while walking or on route select
    if (!driving && Math.abs(bus.vx) < 0.08) {
      bus.vx = 0;
      bus.w = 0;
    }

    syncWheels();

    if (maxLand > 0.18 && driving) {
      state.impactEvent = Math.min(1, state.impactEvent + maxLand);
      callbacks.onLand?.(maxLand);
    }

    if (driving) {
      state.dist = Math.max(state.dist, Math.min(rd.worldLen, bus.x));

      // Check passing stops
      for (const st of rd.stops) {
        if (!st.visited && bus.x >= st.x - 14) {
          st.visited = true;
          callbacks.onStopArrive?.(st);
        }
      }

      // Bonus roadside diesel drums/jerrycans
      for (const can of state.cans) {
        if (can.got) continue;
        if (Math.abs(can.x - bus.x) < 4.2) {
          can.got = true;
          can.anim = 0;
          state.fuel = Math.min(1, state.fuel + FUEL_CFG.canRefill);
          state.dryTime = 0;
          callbacks.onCan?.(can);
        }
      }

      // Lucknow terminal reached!
      if (bus.x >= rd.worldLen - 3) {
        // Auto-alight all passengers for final fare payout
        const lastStop = rd.stops[rd.stops.length - 1];
        if (lastStop && !lastStop.served) {
          lastStop.served = true;
          state.totalAlighted += state.passengers;
          state.fares += state.passengers * FARE_PER_PASSENGER;
          state.passengers = 0;
          state.stopsServed++;
        }
        endRun('finish');
        callbacks.onEnd?.('finish');
      }

      // Out of diesel
      if (state.fuel <= 0) {
        state.dryTime += DT;
        if (Math.abs(bus.vx) < 0.35 && state.dryTime > 1.0) {
          endRun('dry');
          callbacks.onEnd?.('dry');
        }
      }
    }

    for (const can of state.cans) {
      if (can.anim >= 0) can.anim = Math.min(1, can.anim + DT * 2.4);
    }
    state.impactEvent = Math.max(0, state.impactEvent - DT * 2.4);
  }

  function getScore() {
    const km = Math.round(rd.worldToKm(state.dist));
    return Math.round(km * 2 + state.fares * 0.25 + state.stopsServed * 60 + state.chaiCount * 20);
  }

  reset(routeData);

  return {
    bus,
    state,
    get routeData() {
      return rd;
    },
    reset,
    step,
    getNearestStop,
    getDoorWorldPos,
    getScore,
  };
}
