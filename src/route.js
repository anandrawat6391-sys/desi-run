// 5 real/authentic Basti -> Lucknow bus corridors (UP 51 · Anand Bus Seva)
// Each route is 1,450 m – 1,820 m long (~3–5 min real play with detailed stops!)

export const DRIVER_NAME = 'ANAND';
export const DRIVER_HINDI = 'आनंद';
export const VEHICLE_PLATE = 'UP 51 B 2026'; // UP 51 = Basti district RTO
export const ROAD_HALF_WIDTH = 2.25; // 4.5 m rural single/intermediate lane bus road

export const ROUTES = [
  {
    id: 'nh27-ayodhya',
    name: 'NH-27 Ayodhya Route',
    hindi: 'अयोध्या · सरयू पुल मार्ग',
    realKm: 200,
    worldLen: 1450,
    tag: 'Balanced · Bridge',
    cropsDesc: 'Sarso, Gehu, Ganna & Saryu River',
    cropPattern: ['sarso', 'gehu', 'ganna', 'dhaan', 'sarso', 'sabzi', 'gehu', 'ganna'],
    fogColor: 0xe8d7b8,
    fogDensity: 0.0056,
    hasBridge: true,
    bridgeKm: 68,
    bumpFactor: 0.9,
    stops: [
      {
        km: 0,
        name: 'Basti Bus Adda',
        hindi: 'बस्ती बस अड्डा',
        receiver: 'Ramesh Verma',
        role: 'Depot Incharge',
        greeting: 'आनंद भाई, लखनऊ की पहली बस तैयार है! सवारियाँ बैठा लो।',
        waiting: 8,
        alighting: 0,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 34,
        name: 'Harraiya',
        hindi: 'हर्रैया',
        receiver: 'Dinesh Pandey',
        role: 'Stand Supervisor',
        greeting: 'हर्रैया पहुँच गए! 5 सवारी अयोध्या और लखनऊ जाने वाली हैं।',
        waiting: 5,
        alighting: 2,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 52,
        name: 'Vikramjot',
        hindi: 'विक्रमजोत',
        receiver: 'Santosh Yadav',
        role: 'Chai & Stand Babu',
        greeting: 'आगे सरयू पुल आ रहा है, थोड़ा डीज़ल और चाय ले लो आनंद भाई।',
        waiting: 4,
        alighting: 1,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 76,
        name: 'Ayodhya Bypass',
        hindi: 'अयोध्या बाईपास',
        receiver: 'Pankaj Tiwari',
        role: 'Traffic Clerk',
        greeting: 'जय श्री राम! सरयू पार करके बढ़िया आए, यहाँ की सवारियाँ उतार दो।',
        waiting: 7,
        alighting: 4,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 118,
        name: 'Rudauli',
        hindi: 'रुदौली',
        receiver: 'Salim Ansari',
        role: 'Stand Receiver',
        greeting: 'रुदौली मंडी से भारी सवारी हैं, लखनऊ अब सिर्फ़ 82 किमी है!',
        waiting: 6,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 167,
        name: 'Barabanki',
        hindi: 'बाराबंकी',
        receiver: 'Vinod Maurya',
        role: 'District Checker',
        greeting: 'बाराबंकी रजिस्टर चेक हो गया। अब सीधा लखनऊ बस अड्डा!',
        waiting: 5,
        alighting: 4,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 200,
        name: 'Lucknow Alambagh',
        hindi: 'लखनऊ आलमबाग़',
        receiver: 'Rajesh Shukla',
        role: 'Terminal Master',
        greeting: 'शाबाश आनंद! पूरी बस सही-सलामत नवाबों के शहर लखनऊ पहुँचा दी!',
        waiting: 0,
        alighting: 99,
        hasFuel: false,
        hasChai: true,
        isGoal: true,
      },
    ],
  },
  {
    id: 'babhnan-gonda',
    name: 'Babhnan – Gonda Gaav',
    hindi: 'बभनान · गोंडा गाँव मार्ग',
    realKm: 224,
    worldLen: 1650,
    tag: 'Bumpy Rural',
    cropsDesc: 'Tall Ganna (Sugarcane) & Sarso',
    cropPattern: ['ganna', 'ganna', 'sarso', 'gehu', 'ganna', 'sabzi', 'sarso', 'dhaan'],
    fogColor: 0xe6d3ae,
    fogDensity: 0.006,
    hasBridge: false,
    bridgeKm: -1,
    bumpFactor: 1.2,
    stops: [
      {
        km: 0,
        name: 'Basti Depot',
        hindi: 'बस्ती डिपो',
        receiver: 'Ramesh Verma',
        role: 'Depot Incharge',
        greeting: 'आज गोंडा वाला गाँव का रास्ता है — गन्ने के खेत और कच्ची पुलिया!',
        waiting: 7,
        alighting: 0,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 26,
        name: 'Gaur Bazar',
        hindi: 'गौर बाज़ार',
        receiver: 'Harish Chauhan',
        role: 'Stop Agent',
        greeting: 'गौर बाज़ार में सुबह से इंतज़ार हो रहा था, सवारियाँ चढ़ा लो।',
        waiting: 5,
        alighting: 1,
        hasFuel: false,
        hasChai: true,
      },
      {
        km: 48,
        name: 'Babhnan Mill',
        hindi: 'बभनान चीनी मिल',
        receiver: 'Mahesh Gupta',
        role: 'Mill Gate Babu',
        greeting: 'चीनी मिल की छुट्टी हुई है! 6 सवारी बैठा लो और डीज़ल भरवा लो।',
        waiting: 6,
        alighting: 2,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 76,
        name: 'Mankapur',
        hindi: 'मनकापुर',
        receiver: 'Ajay Srivastava',
        role: 'Stand Clerk',
        greeting: 'मनकापुर जंक्शन से सवारियाँ गोंडा-लखनऊ की हैं।',
        waiting: 5,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 108,
        name: 'Gonda Bus Stand',
        hindi: 'गोंडा बस अड्डा',
        receiver: 'Brijesh Singh',
        role: 'Stand Master',
        greeting: 'आधा सफ़र पूरा आनंद भाई! एक कप कटिंग चाय पियो और निकलो।',
        waiting: 7,
        alighting: 4,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 146,
        name: 'Colonelganj',
        hindi: 'कर्नलगंज',
        receiver: 'Irfan Khan',
        role: 'Stand Receiver',
        greeting: 'कर्नलगंज पुलिया पार करके अब बाराबंकी पास आ गया!',
        waiting: 4,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 190,
        name: 'Barabanki',
        hindi: 'बाराबंकी',
        receiver: 'Vinod Maurya',
        role: 'District Checker',
        greeting: 'अंतिम पड़ाव लखनऊ सिर्फ़ 34 किमी दूर है!',
        waiting: 4,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 224,
        name: 'Lucknow Kaiserbagh',
        hindi: 'लखनऊ कैसरबाग़',
        receiver: 'Rajesh Shukla',
        role: 'Terminal Master',
        greeting: 'गोंडा रूट जीत लिया आनंद भाई! कैसरबाग़ डिपो में स्वागत है!',
        waiting: 0,
        alighting: 99,
        hasFuel: false,
        hasChai: true,
        isGoal: true,
      },
    ],
  },
  {
    id: 'tanda-sultanpur',
    name: 'Tanda – Sultanpur Long',
    hindi: 'टांडा · सुल्तानपुर लंबा मार्ग',
    realKm: 248,
    worldLen: 1820,
    tag: 'Longest · 248 km',
    cropsDesc: 'Lush Dhaan (Paddy) & Gehu Plains',
    cropPattern: ['dhaan', 'dhaan', 'gehu', 'sarso', 'dhaan', 'sabzi', 'gehu', 'dhaan'],
    fogColor: 0xdde7dc,
    fogDensity: 0.005,
    hasBridge: true,
    bridgeKm: 38,
    bumpFactor: 0.95,
    stops: [
      {
        km: 0,
        name: 'Basti Depot',
        hindi: 'बस्ती डिपो',
        receiver: 'Ramesh Verma',
        role: 'Depot Incharge',
        greeting: 'ये सबसे लंबा अवध टूर है — 248 किमी! डीज़ल पर नज़र रखना।',
        waiting: 8,
        alighting: 0,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 22,
        name: 'Kalwari Ghat',
        hindi: 'कलवारी घाट',
        receiver: 'Deepak Nishad',
        role: 'Ghat Checker',
        greeting: 'आगे घाघरा/सरयू पुल है, सवारियों का टिकट चेक कर लो।',
        waiting: 4,
        alighting: 1,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 46,
        name: 'Tanda',
        hindi: 'टांडा',
        receiver: 'Imran Siddiqui',
        role: 'Stand Supervisor',
        greeting: 'टांडा से बुनकर बाज़ार की 6 सवारी सुल्तानपुर जा रही हैं।',
        waiting: 6,
        alighting: 2,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 72,
        name: 'Akbarpur',
        hindi: 'अकबरपुर',
        receiver: 'Kailash Pal',
        role: 'District Receiver',
        greeting: 'अम्बेडकर नगर ज़िले की तरफ़ से नमस्कार आनंद भाई!',
        waiting: 6,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 124,
        name: 'Sultanpur',
        hindi: 'सुल्तानपुर',
        receiver: 'Suresh Mishra',
        role: 'Station Master',
        greeting: 'आधा सफ़र पूरा! सुल्तानपुर में डीज़ल टैंक फुल करवा लो।',
        waiting: 7,
        alighting: 5,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 192,
        name: 'Haidergarh',
        hindi: 'हैदरगढ़',
        receiver: 'Omprakash Dubey',
        role: 'Stand Clerk',
        greeting: 'हैदरगढ़ से लखनऊ अब बस एक सीधा दौड़ है!',
        waiting: 5,
        alighting: 4,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 248,
        name: 'Lucknow Charbagh',
        hindi: 'लखनऊ चारबाग़',
        receiver: 'Rajesh Shukla',
        role: 'Terminal Master',
        greeting: 'वाह आनंद! 248 किमी का सबसे लंबा रूट सफलता से पूरा हुआ!',
        waiting: 0,
        alighting: 99,
        hasFuel: false,
        hasChai: true,
        isGoal: true,
      },
    ],
  },
  {
    id: 'harraiya-bikapur',
    name: 'Captainganj – Bikapur',
    hindi: 'कप्तानगंज · बीकापुर ग्रामीण',
    realKm: 215,
    worldLen: 1560,
    tag: 'Mustard Fields',
    cropsDesc: 'Bright Sarso (Mustard) & Sabzi',
    cropPattern: ['sarso', 'sarso', 'sabzi', 'gehu', 'sarso', 'dhaan', 'sarso', 'ganna'],
    fogColor: 0xefe0b6,
    fogDensity: 0.0054,
    hasBridge: false,
    bridgeKm: -1,
    bumpFactor: 1.05,
    stops: [
      {
        km: 0,
        name: 'Basti Depot',
        hindi: 'बस्ती डिपो',
        receiver: 'Ramesh Verma',
        role: 'Depot Incharge',
        greeting: 'चारों तरफ़ पीली सरसों खिली है! मज़े से चलाओ आनंद भाई।',
        waiting: 7,
        alighting: 0,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 20,
        name: 'Captainganj',
        hindi: 'कप्तानगंज',
        receiver: 'Manoj Kumar',
        role: 'Stand Clerk',
        greeting: 'कप्तानगंज चौक से 5 सवारी चढ़ने को खड़ी हैं।',
        waiting: 5,
        alighting: 1,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 42,
        name: 'Harraiya Mandi',
        hindi: 'हर्रैया मंडी',
        receiver: 'Raju Sahu',
        role: 'Mandi Receiver',
        greeting: 'ताज़ी सब्ज़ी और सवारी तैयार हैं! गरम चाय पियो।',
        waiting: 6,
        alighting: 2,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 98,
        name: 'Bikapur',
        hindi: 'बीकापुर',
        receiver: 'Kamlesh Tiwari',
        role: 'Stop Agent',
        greeting: 'बीकापुर की पुलिया थोड़ी ऊँची है, आराम से ले जाना!',
        waiting: 6,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 132,
        name: 'Kumarganj',
        hindi: 'कुमारगंज',
        receiver: 'Pradeep Patel',
        role: 'Stand Receiver',
        greeting: 'कृषि विश्वविद्यालय वाली सवारी लखनऊ जा रही हैं।',
        waiting: 5,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 174,
        name: 'Haidergarh',
        hindi: 'हैदरगढ़',
        receiver: 'Omprakash Dubey',
        role: 'Stand Clerk',
        greeting: 'आख़िरी 41 किमी! टैंक चेक कर लो आनंद भाई।',
        waiting: 4,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 215,
        name: 'Lucknow Kamta',
        hindi: 'लखनऊ कमता',
        receiver: 'Rajesh Shukla',
        role: 'Terminal Master',
        greeting: 'कमता बस स्टेशन पहुँच गए! बहुत बढ़िया सफ़र रहा आनंद!',
        waiting: 0,
        alighting: 99,
        hasFuel: false,
        hasChai: true,
        isGoal: true,
      },
    ],
  },
  {
    id: 'nawabganj-ramsnehi',
    name: 'Makhauda – Ramsnehi',
    hindi: 'मखौड़ा · रामसनेही घाट मार्ग',
    realKm: 210,
    worldLen: 1520,
    tag: 'Morning Mist',
    cropsDesc: 'Mixed Dhaan, Sarso & Heritage Stops',
    cropPattern: ['sarso', 'dhaan', 'ganna', 'gehu', 'sabzi', 'sarso', 'dhaan', 'gehu'],
    fogColor: 0xe2dfd2,
    fogDensity: 0.0072,
    hasBridge: true,
    bridgeKm: 132,
    bumpFactor: 1.0,
    stops: [
      {
        km: 0,
        name: 'Basti Depot',
        hindi: 'बस्ती डिपो',
        receiver: 'Ramesh Verma',
        role: 'Depot Incharge',
        greeting: 'सुबह का हल्का कोहरा है, हॉर्न बजाते हुए चलना आनंद भाई!',
        waiting: 6,
        alighting: 0,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 28,
        name: 'Parasrampur',
        hindi: 'परसरामपुर',
        receiver: 'Shyam Narayan',
        role: 'Village Headman',
        greeting: 'परसरामपुर के लोग दर्शन को मखौड़ा और लखनऊ जा रहे हैं।',
        waiting: 6,
        alighting: 1,
        hasFuel: false,
        hasChai: true,
      },
      {
        km: 52,
        name: 'Makhauda Dham',
        hindi: 'मखौड़ा धाम',
        receiver: 'Pt. Ashok Shukla',
        role: 'Dham Coordinator',
        greeting: 'मखौड़ा धाम में स्वागत है! प्रसाद लो, सवारियाँ चढ़ा लो।',
        waiting: 5,
        alighting: 2,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 84,
        name: 'Nawabganj',
        hindi: 'नवाबगंज',
        receiver: 'Farooq Ahmed',
        role: 'Stand Receiver',
        greeting: 'नवाबगंज से डीज़ल भरवा लो, आगे घाट का पुल है।',
        waiting: 6,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 136,
        name: 'Ramsnehi Ghat',
        hindi: 'रामसनेही घाट',
        receiver: 'Gopal Yadav',
        role: 'Ghat Supervisor',
        greeting: 'रामसनेही घाट पुल पार करके अब सिर्फ़ 74 किमी बचा है!',
        waiting: 5,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 170,
        name: 'Safdarganj',
        hindi: 'सफ़दरगंज',
        receiver: 'Rakesh Verma',
        role: 'Stand Babu',
        greeting: 'सफ़दरगंज से सीधे लखनऊ रवाना हो जाओ आनंद भाई!',
        waiting: 4,
        alighting: 3,
        hasFuel: true,
        hasChai: true,
      },
      {
        km: 210,
        name: 'Lucknow Alambagh',
        hindi: 'लखनऊ आलमबाग़',
        receiver: 'Rajesh Shukla',
        role: 'Terminal Master',
        greeting: 'कोहरे वाले रूट पर भी समय से पहुँच गए आनंद भाई! शाबाश!',
        waiting: 0,
        alighting: 99,
        hasFuel: false,
        hasChai: true,
        isGoal: true,
      },
    ],
  },
];

// Deterministic PRNG
export function createRng(seed = 5132026) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
  return (
    (hash2(ix, iz) * (1 - ux) + hash2(ix + 1, iz) * ux) * (1 - uz) +
    (hash2(ix, iz + 1) * (1 - ux) + hash2(ix + 1, iz + 1) * ux) * uz
  );
}

export const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// Build complete runtime data for a chosen route
export function buildRouteData(routeId = ROUTES[0].id) {
  const meta = ROUTES.find((r) => r.id === routeId) || ROUTES[0];
  const worldLen = meta.worldLen;
  const realKmTotal = meta.realKm;

  const kmToWorld = (km) => (km / realKmTotal) * worldLen;
  const worldToKm = (x) => Math.max(0, Math.min(realKmTotal, (x / worldLen) * realKmTotal));

  const stops = meta.stops.map((s, idx) => ({
    ...s,
    idx,
    x: kmToWorld(s.km),
    visited: idx === 0,
    fuelUsed: false,
    chaiUsed: false,
    served: false,
  }));

  const bridgeCenterX = meta.hasBridge ? kmToWorld(meta.bridgeKm) : -9999;
  const bridgeHalfLen = 22;

  const isOnBridge = (x) => meta.hasBridge && Math.abs(x - bridgeCenterX) < bridgeHalfLen;

  // Check if x is near any flat bus-stop bay (so bus parks smoothly on level ground!)
  const stopFlatFactor = (x) => {
    let best = 0;
    for (const s of stops) {
      const d = Math.abs(x - s.x);
      if (d < 18) best = Math.max(best, 1 - smoothstep(11, 18, d));
    }
    return best;
  };

  // Seeded road profile over full 1.45 km – 1.82 km length
  const seed = meta.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
  const rand = createRng(seed);
  const cp = [
    [-55, 0.25],
    [-22, 0.25],
    [0, 0.25],
    [14, 0.25],
  ];

  let curX = 14;
  let stepIdx = 0;
  const push = (dx, y) => {
    curX += dx;
    cp.push([curX, y]);
  };

  while (curX < worldLen + 15) {
    // Bridge deck ramp
    if (meta.hasBridge && curX < bridgeCenterX - bridgeHalfLen + 2 && curX > bridgeCenterX - bridgeHalfLen - 20) {
      push(bridgeCenterX - bridgeHalfLen - curX, 0.35);
      push(11, 2.55);
      push(11, 2.7);
      push(11, 2.7);
      push(11, 2.55);
      push(11, 0.35);
      continue;
    }

    const nearStop = stopFlatFactor(curX + 9);
    if (nearStop > 0.35) {
      push(10, 0.25);
      continue;
    }

    const bf = meta.bumpFactor;
    const kind = stepIdx % 6;
    if (kind === 2) {
      // Rural speed breakers / double puliya humps
      const h = (0.45 + 0.28 * rand()) * bf;
      push(6 + rand() * 2, 0.25 + h);
      push(5 + rand() * 1.5, 0.22);
      push(5.5 + rand() * 1.5, 0.25 + h * 0.85);
      push(6.5 + rand() * 2, 0.22);
    } else if (kind === 4) {
      // Taller village canal/embankment crossing
      const h = (1.35 + 1.15 * rand()) * bf;
      push(12 + rand() * 3, 0.25 + h);
      push(13 + rand() * 3, 0.2 + rand() * 0.22);
    } else {
      // Gentle rolling Purvanchal rural road
      const h = (0.65 + 0.9 * rand()) * bf;
      push(11 + rand() * 4, 0.22 + h);
      push(12 + rand() * 4, 0.16 + rand() * 0.22);
    }
    stepIdx++;
  }

  cp.push([worldLen + 45, 0.25], [worldLen + 110, 0.25]);

  // Fast LUT for height queries
  const minX = cp[0][0];
  const maxX = cp[cp.length - 1][0];
  const lut = [];
  let li = 1;
  for (let xi = Math.floor(minX); xi <= Math.ceil(maxX); xi++) {
    while (li < cp.length - 1 && cp[li][0] < xi) li++;
    lut.push(li);
  }

  function getRoadHeight(x) {
    if (x <= minX) return cp[0][1];
    if (x >= maxX) return cp[cp.length - 1][1];
    let i = lut[Math.floor(x - minX)] || 1;
    while (i < cp.length - 1 && cp[i][0] < x) i++;
    const [x0, y0] = cp[i - 1];
    const [x1, y1] = cp[i];
    const t = (x - x0) / Math.max(1e-4, x1 - x0);
    const s = 0.5 - 0.5 * Math.cos(t * Math.PI);
    return y0 + (y1 - y0) * s;
  }

  function getTerrainHeight(x, z) {
    const roadY = getRoadHeight(x);
    const az = Math.abs(z);

    // Bridge river drop
    if (isOnBridge(x)) {
      const riverBlend = 1 - smoothstep(bridgeHalfLen - 6, bridgeHalfLen, Math.abs(x - bridgeCenterX));
      if (az <= ROAD_HALF_WIDTH + 0.55) return roadY;
      const bankDrop = smoothstep(ROAD_HALF_WIDTH + 0.6, ROAD_HALF_WIDTH + 4.4, az);
      return roadY * (1 - bankDrop * riverBlend) + -1.1 * (bankDrop * riverBlend);
    }

    // Flat paved bus-stop apron on north side (z < -ROAD_HALF_WIDTH)
    const sf = stopFlatFactor(x);
    if (sf > 0 && z < 0 && az < 9.2) {
      return roadY * sf + (roadY - 0.08) * (1 - sf);
    }

    if (az <= ROAD_HALF_WIDTH) {
      return roadY + (1 - (az / ROAD_HALF_WIDTH) ** 2) * 0.04;
    }

    const shoulderT = smoothstep(ROAD_HALF_WIDTH, ROAD_HALF_WIDTH + 2.8, az);
    const fieldBase = -0.18 + (noise2(x * 0.04 + 11, z * 0.04 + 7) - 0.5) * 0.28;
    let y = roadY * (1 - shoulderT) + Math.min(fieldBase, roadY - 0.14) * shoulderT;

    // Raised earthen medh dividers separating farm plots
    if (az > ROAD_HALF_WIDTH + 2.4) {
      const plotLen = 24;
      const modX = (((x + (z < 0 ? 5 : 14)) % plotLen) + plotLen) % plotLen;
      const dEdge = Math.min(modX, plotLen - modX);
      if (dEdge < 0.72) y += (1 - dEdge / 0.72) * 0.25;
      if (az > 42) y += smoothstep(42, 78, az) * (0.45 + 0.8 * noise2(x * 0.03, z * 0.03));
    }
    return y;
  }

  function getCropAt(x, z) {
    const sideOffset = z < 0 ? 5 : 14;
    const plotLen = 24;
    const plotX = Math.floor((x + sideOffset) / plotLen);
    const plotZ = Math.floor((Math.abs(z) - 4.8) / 24);
    const h = Math.abs(Math.imul(plotX, 73) + Math.imul(plotZ, 31) + (z < 0 ? 3 : 11));
    return meta.cropPattern[h % meta.cropPattern.length];
  }

  // Roadside bonus diesel jerrycans placed evenly between stops too!
  const canXs = [];
  for (let x = 95; x < worldLen - 65; x += 155) {
    if (!isOnBridge(x) && stopFlatFactor(x) < 0.2) canXs.push(x);
  }

  return {
    meta,
    worldLen,
    realKmTotal,
    stops,
    bridgeCenterX,
    bridgeHalfLen,
    canXs,
    kmToWorld,
    worldToKm,
    isOnBridge,
    stopFlatFactor,
    getRoadHeight,
    getTerrainHeight,
    getCropAt,
  };
}
