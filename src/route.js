// Real Basti -> Lucknow corridor (NH-27 / UP rural link feel)
// 420 playable world metres mapped smoothly to 200 real km

export const DRIVER_NAME = 'ANAND';
export const DRIVER_HINDI = 'आनंद';
export const VEHICLE_PLATE = 'UP 51 A 2026'; // UP 51 = Basti district RTO

export const FINISH_X = 420;
export const REAL_KM_TOTAL = 200;
export const ROAD_HALF_WIDTH = 2.05; // 4.1 m typical rural single/intermediate lane tar road

export const worldToKm = (x) => Math.max(0, Math.min(REAL_KM_TOTAL, (x / FINISH_X) * REAL_KM_TOTAL));
export const kmToWorld = (km) => (km / REAL_KM_TOTAL) * FINISH_X;

export const MILESTONES = [
  { km: 0, x: kmToWorld(0), name: 'Basti', hindi: 'बस्ती', sub: 'District Basti · Start', type: 'start' },
  { km: 34, x: kmToWorld(34), name: 'Harraiya', hindi: 'हर्रैया', sub: 'District Basti', type: 'town' },
  { km: 68, x: kmToWorld(68), name: 'Ayodhya', hindi: 'अयोध्या', sub: 'Saryu Pul', type: 'bridge' },
  { km: 118, x: kmToWorld(118), name: 'Rudauli', hindi: 'रुदौली', sub: 'District Ayodhya', type: 'town' },
  { km: 167, x: kmToWorld(167), name: 'Barabanki', hindi: 'बाराबंकी', sub: 'District Barabanki', type: 'town' },
  { km: 200, x: FINISH_X, name: 'Lucknow', hindi: 'लखनऊ', sub: 'City of Nawabs · Goal', type: 'finish' },
];

// Deterministic seeded PRNG (Mulberry32 style)
export function createRng(seed = 27200) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 2D value noise for subtle natural soil & verge undulation
export function hash2(ix, iz) {
  let n = Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 0x4bf19f61);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function noise2(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return (a * (1 - ux) + b * ux) * (1 - uz) + (c * (1 - ux) + d * ux) * uz;
}

export const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// Saryu River Bridge span near Ayodhya (km 68 -> x ≈ 142.8)
export const BRIDGE_CENTER_X = kmToWorld(68);
export const BRIDGE_HALF_LEN = 18;

// Build rural Purvanchal / Awadh road profile: gentle plains punctuated by puliya (culverts),
// speed breakers, worn village rises, and the arched Saryu bridge!
const rand = createRng(5132026);
const controlPoints = [
  [-55, 0.25],
  [-30, 0.25],
  [-12, 0.22],
  [0, 0.25],    // Basti start - flat & clear
  [9, 0.28],
  [17, 1.05],   // First gentle puliya
  [25, 0.22],
  [33, 0.85],
  [41, 0.25],
];

{
  let x = 41;
  const push = (dx, y) => {
    x += dx;
    controlPoints.push([x, y]);
  };

  let idx = 0;
  while (x < FINISH_X - 18) {
    // Smooth bridge rise around Ayodhya / Saryu Pul
    if (x > BRIDGE_CENTER_X - BRIDGE_HALF_LEN - 14 && x < BRIDGE_CENTER_X + BRIDGE_HALF_LEN) {
      if (x < BRIDGE_CENTER_X - BRIDGE_HALF_LEN + 2) {
        push(BRIDGE_CENTER_X - BRIDGE_HALF_LEN - x, 0.35);
        push(8, 2.35);
        push(10, 2.55); // flat-ish deck center
        push(10, 2.55);
        push(8, 2.35);
        push(10, 0.35);
        continue;
      }
    }

    const prog = Math.min(1, x / FINISH_X);
    const kind = idx % 5;

    if (kind === 2) {
      // Rural speed-breaker / double culvert bumps (gaav ki puliya)
      const h = 0.52 + 0.24 * rand();
      push(4.6 + rand() * 1.4, 0.22 + h);
      push(3.8 + rand() * 1.2, 0.22);
      push(4.4 + rand() * 1.3, 0.22 + h * 0.9);
      push(4.8 + rand() * 1.5, 0.2);
    } else if (kind === 4) {
      // Taller village canal/embankment crossing
      const peak = 1.65 + 1.05 * prog + rand() * 0.45;
      push(8.5 + rand() * 2, 0.25 + peak);
      push(9.5 + rand() * 2.5, 0.2 + rand() * 0.25);
    } else {
      // Rolling rural road swell
      const peak = 0.9 + 0.95 * prog + rand() * 0.55;
      push(6.8 + rand() * 2.2, 0.25 + peak);
      push(7.5 + rand() * 2.4, 0.16 + rand() * 0.26);
    }
    idx++;
  }

  // Smooth approach into Lucknow welcome arch & generous run-off
  controlPoints.push([FINISH_X - 8, 0.3]);
  controlPoints.push([FINISH_X, 0.3]);
  controlPoints.push([FINISH_X + 26, 0.3]);
  controlPoints.push([FINISH_X + 90, 0.3]);
}

// Lookup index for fast O(1) road height evaluation
const MIN_X = controlPoints[0][0];
const MAX_X = controlPoints[controlPoints.length - 1][0];
const lut = [];
{
  let i = 1;
  for (let xi = Math.floor(MIN_X); xi <= Math.ceil(MAX_X); xi++) {
    while (i < controlPoints.length - 1 && controlPoints[i][0] < xi) i++;
    lut.push(i);
  }
}

export function getRoadHeight(x) {
  if (x <= MIN_X) return controlPoints[0][1];
  if (x >= MAX_X) return controlPoints[controlPoints.length - 1][1];
  let i = lut[Math.floor(x - MIN_X)] || 1;
  while (i < controlPoints.length - 1 && controlPoints[i][0] < x) i++;
  const [x0, y0] = controlPoints[i - 1];
  const [x1, y1] = controlPoints[i];
  const t = (x - x0) / Math.max(1e-4, x1 - x0);
  const s = 0.5 - 0.5 * Math.cos(t * Math.PI);
  return y0 + (y1 - y0) * s;
}

export function getRoadSlope(x) {
  const dx = 0.25;
  return (getRoadHeight(x + dx) - getRoadHeight(x - dx)) / (2 * dx);
}

export function isOnBridge(x) {
  return Math.abs(x - BRIDGE_CENTER_X) < BRIDGE_HALF_LEN;
}

// Full terrain height (road crown, slight shoulders, flat UP Gangetic plains with subtle furrows)
export function getTerrainHeight(x, z) {
  const roadY = getRoadHeight(x);
  const az = Math.abs(z);

  // Under the Ayodhya Saryu bridge, drop terrain down to riverbed
  if (isOnBridge(x)) {
    const riverBlend = 1 - smoothstep(BRIDGE_HALF_LEN - 5, BRIDGE_HALF_LEN, Math.abs(x - BRIDGE_CENTER_X));
    if (az <= ROAD_HALF_WIDTH + 0.55) {
      return roadY;
    }
    const bankDrop = smoothstep(ROAD_HALF_WIDTH + 0.6, ROAD_HALF_WIDTH + 4.2, az);
    const waterLevel = -0.95;
    return roadY * (1 - bankDrop * riverBlend) + waterLevel * (bankDrop * riverBlend);
  }

  // Slight crown on the tar road
  if (az <= ROAD_HALF_WIDTH) {
    const crown = (1 - (az / ROAD_HALF_WIDTH) ** 2) * 0.045;
    return roadY + crown;
  }

  // Grassy/dusty shoulder slope gently down into farmland (typical slightly raised gaav sadak)
  const shoulderT = smoothstep(ROAD_HALF_WIDTH, ROAD_HALF_WIDTH + 2.6, az);
  const fieldBase = -0.18 + (noise2(x * 0.045 + 11, z * 0.045 + 7) - 0.5) * 0.26;
  const vergeY = roadY * (1 - shoulderT) + Math.min(fieldBase, roadY - 0.14) * shoulderT;

  // Raised earthen medh (bund) separating farm plots every 24m along X
  let medh = 0;
  if (az > ROAD_HALF_WIDTH + 2.3) {
    const plotLen = 22;
    const modX = ((x + (z < 0 ? 5 : 14)) % plotLen + plotLen) % plotLen;
    const dEdge = Math.min(modX, plotLen - modX);
    if (dEdge < 0.7) {
      medh = (1 - dEdge / 0.7) * 0.26;
    }
    // Gentle long embankment parallel to distant horizon
    if (az > 38) {
      medh += smoothstep(38, 72, az) * (0.45 + 0.85 * noise2(x * 0.03, z * 0.03));
    }
  }

  return vergeY + medh;
}

// Distinct UP crop types for the fields on both sides of the road
// 'sarso' = bright yellow mustard, 'gehu' = golden-green wheat,
// 'ganna' = tall sugarcane, 'dhaan' = bright emerald paddy, 'sabzi' = dark furrowed veg/arhar
export const CROP_TYPES = ['sarso', 'gehu', 'ganna', 'dhaan', 'sabzi'];

export function getCropAt(x, z) {
  const sideOffset = z < 0 ? 5 : 14;
  const plotLen = 22;
  const plotX = Math.floor((x + sideOffset) / plotLen);
  const plotZ = Math.floor((Math.abs(z) - 4.4) / 22);
  // Deterministic varied pattern so neighboring plots always look different
  const pattern = ['sarso', 'gehu', 'ganna', 'dhaan', 'sarso', 'sabzi', 'ganna', 'gehu'];
  const h = Math.abs(Math.imul(plotX, 73) + Math.imul(plotZ, 31) + (z < 0 ? 3 : 11));
  return pattern[h % pattern.length];
}

// Pick fuel jerrycan spots near gentle road crests (~60-68m apart)
const crests = controlPoints
  .filter((p, i) => i > 2 && i < controlPoints.length - 4 && p[1] >= controlPoints[i - 1][1] && p[1] >= controlPoints[i + 1][1])
  .map((p) => p[0]);

export const CAN_XS = [];
{
  let target = 56;
  while (target < FINISH_X - 42) {
    const best = crests.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
    if (best > (CAN_XS.at(-1) ?? 0) + 32 && best < FINISH_X - 28 && !isOnBridge(best)) {
      CAN_XS.push(best);
    } else if (!isOnBridge(target)) {
      CAN_XS.push(target);
    }
    target += 64;
  }
}

export const ROAD_CONTROL_POINTS = controlPoints;
