import './style.css';
import * as THREE from 'three';
import { DRIVER_NAME, ROUTES, buildRouteData } from './route.js';
import { DT, FARE_PER_PASSENGER, MAX_PASSENGERS, createBusPhysics } from './physics.js';
import { buildWorld } from './world.js';
import { buildBus } from './bus.js';
import { buildCharacter } from './character.js';
import { buildParticles } from './particles.js';
import { createAudio } from './audio.js';

// --- DOM refs ---
const canvas = document.querySelector('#game-canvas');
const locLabel = document.querySelector('#location-label');
const passChip = document.querySelector('#pass-chip');
const fareChip = document.querySelector('#fare-chip');
const nextStopChip = document.querySelector('#next-stop-chip');
const routeTrack = document.querySelector('#route-track');
const routeFill = document.querySelector('#route-fill');
const truckMarker = document.querySelector('#truck-marker');
const toastEl = document.querySelector('#town-toast');
const toastHi = document.querySelector('#toast-hi');
const toastEn = document.querySelector('#toast-en');
const btnRoutes = document.querySelector('#btn-routes');
const btnHorn = document.querySelector('#btn-horn');
const btnMute = document.querySelector('#btn-mute');
const btnView = document.querySelector('#btn-view');
const hintText = document.querySelector('#hint-text');
const actionBtn = document.querySelector('#action-btn');
const actionLabel = document.querySelector('#action-label');
const worldLabels = document.querySelector('#world-labels');

const recCard = document.querySelector('#receiver-card');
const recName = document.querySelector('#rec-name');
const recRole = document.querySelector('#rec-role');
const recGreeting = document.querySelector('#rec-greeting');
const recStats = document.querySelector('#rec-stats');
const recClose = document.querySelector('#rec-close');

const routeDialog = document.querySelector('#route-dialog');
const routeGrid = document.querySelector('#route-grid');
const btnStart = document.querySelector('#btn-start');

const endDialog = document.querySelector('#end-dialog');
const endRouteTag = document.querySelector('#end-route-tag');
const endTitle = document.querySelector('#end-title');
const endScore = document.querySelector('#end-score');
const endSummary = document.querySelector('#end-summary');
const endBest = document.querySelector('#end-best');
const btnAgain = document.querySelector('#btn-again');
const btnChooseEnd = document.querySelector('#btn-choose-end');

const touchGas = document.querySelector('#touch-gas');
const touchBrake = document.querySelector('#touch-brake');

// Gauges
const needleFuel = document.querySelector('#needle-fuel');
const needleSpeed = document.querySelector('#needle-speed');
const needleRpm = document.querySelector('#needle-rpm');
const odoText = document.querySelector('#odo-text');
const stopsText = document.querySelector('#stops-text');
const lowLamp = document.querySelector('#low-lamp');

// --- Renderer & Scene ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xe8d7b8, 0.0056);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.15, 360);
const hemi = new THREE.HemisphereLight(0xd4eeff, 0x9b8c58, 1.2);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffe0ad, 2.35);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 18, bottom: -18, near: 1, far: 120 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

// --- Core entities ---
let selectedRouteId = ROUTES[0].id;
let routeData = buildRouteData(selectedRouteId);
let world = buildWorld(scene, routeData);
const busVis = buildBus(scene);
const anand = buildCharacter(scene);
const particles = buildParticles(scene);
const phys = createBusPhysics(routeData);
const audio = createAudio();

// Camera modes while driving: 0 = 3D Road, 1 = Driver Cab, 2 = Side Hill
const VIEW_NAMES = ['3D Road', 'Driver Cab', 'Side Hill'];
let camMode = 0;
const camTargetPos = new THREE.Vector3();
const camLookAt = new THREE.Vector3();
const camSmoothPos = new THREE.Vector3(-12, 4.5, 6.2);
const camSmoothLook = new THREE.Vector3(6, 1.8, -0.5);

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// --- Input state ---
const keys = new Set();
let touchGasOn = false;
let touchBrakeOn = false;
const touchWalkDir = { up: false, down: false, left: false, right: false };

let currentAction = null; // { kind: 'exit'|'board'|'receiver'|'fuel'|'chai', stopEntity?, label }
let toastTimer = 0;
let simAcc = 0;
let elapsed = 0;
let lastFrame = performance.now();
let sputtered = false;
let endShown = false;
let endDelay = 0;
let nFuel = 0.78;
let nSpeed = 0;
let nRpm = 0;
let pinEls = [];

function showToast(hi, en) {
  toastHi.textContent = hi;
  toastEn.textContent = en;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

function updateMuteUi() {
  btnMute.classList.toggle('muted', audio.muted);
  btnMute.setAttribute('aria-pressed', String(audio.muted));
}
updateMuteUi();

// --- Build dynamic route chooser cards ---
function renderRouteGrid() {
  routeGrid.innerHTML = '';
  for (const r of ROUTES) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'route-card' + (r.id === selectedRouteId ? ' selected' : '');
    card.innerHTML = `
      <div class="rc-top">
        <strong>${r.name}</strong>
        <span class="rc-km">${r.realKm} km</span>
      </div>
      <span class="rc-hi">${r.hindi}</span>
      <span class="rc-meta">${r.stops.length} stops · ${r.tag} · ${r.cropsDesc}</span>
    `;
    card.addEventListener('click', () => {
      selectedRouteId = r.id;
      loadRoute(r.id, false);
      renderRouteGrid();
    });
    routeGrid.appendChild(card);
  }
}

function rebuildRouteStrip() {
  routeTrack.querySelectorAll('.route-pin').forEach((el) => el.remove());
  pinEls = routeData.stops.map((s) => {
    const pct = (s.km / routeData.realKmTotal) * 100;
    const span = document.createElement('span');
    span.className = 'route-pin' + (s.isGoal ? ' goal' : '');
    span.style.left = `${pct.toFixed(1)}%`;
    span.innerHTML = `<i></i><small>${s.name.split(' ')[0]}</small>`;
    routeTrack.appendChild(span);
    return { el: span, stop: s };
  });
}

function loadRoute(routeId, closeModal = false) {
  selectedRouteId = routeId;
  world.dispose();
  routeData = buildRouteData(routeId);
  world = buildWorld(scene, routeData);
  scene.fog.color.setHex(routeData.meta.fogColor);
  scene.fog.density = routeData.meta.fogDensity;

  phys.reset(routeData);
  anand.hide();
  particles.clear();
  recCard.hidden = true;
  endShown = false;
  endDelay = 0;
  sputtered = false;
  rebuildRouteStrip();

  if (closeModal) {
    if (routeDialog.open) routeDialog.close();
    if (endDialog.open) endDialog.close();
    phys.state.mode = 'drive';
    document.body.dataset.state = 'drive';
    audio.wake();
    audio.horn();
    showToast(routeData.meta.hindi, `BASTI → LUCKNOW (${routeData.realKmTotal} KM · ${routeData.stops.length} STOPS)`);
  } else {
    phys.state.mode = 'select';
    document.body.dataset.state = 'select';
  }
  updateCamera(0.016, true);
  updateHud(true);
}

// --- Walk / Bus interaction transitions ---
function stepDownFromBus() {
  if (phys.state.mode !== 'drive') return;
  if (Math.abs(phys.bus.vx) > 2.2) {
    showToast('पहले बस रोकें!', 'SLOW DOWN / HOLD S TO STOP FIRST');
    return;
  }
  phys.bus.vx = 0;
  phys.bus.doorTarget = 1;
  phys.state.mode = 'walk';
  document.body.dataset.state = 'walk';
  busVis.setCabView(false);
  audio.door();
  const door = phys.getDoorWorldPos();
  anand.spawn(door.x, door.y, door.z - 0.55, Math.PI / 2);
  showToast('आनंद बस से उतर गए', 'WALK WITH WASD/ARROWS · TALK TO RECEIVER, CHAI & DIESEL');
}

function boardBus() {
  if (phys.state.mode !== 'walk') return;
  recCard.hidden = true;
  anand.hide();
  phys.bus.doorTarget = 0;
  phys.state.mode = 'drive';
  document.body.dataset.state = 'drive';
  busVis.setCabView(camMode === 1);
  audio.door();
  showToast('सफ़र जारी रखें', 'BOARDED BUS · HOLD W / SPACE TO DRIVE');
}

function interactWithStopReceiver(se) {
  const st = se.stop;
  let msg = '';
  if (!st.served) {
    st.served = true;
    phys.state.stopsServed++;
    const alighted = st.isGoal ? phys.state.passengers : Math.min(phys.state.passengers, st.alighting);
    const fare = alighted * FARE_PER_PASSENGER;
    phys.state.passengers -= alighted;
    phys.state.totalAlighted += alighted;
    phys.state.fares += fare;

    const room = MAX_PASSENGERS - phys.state.passengers;
    const boarded = st.isGoal ? 0 : Math.min(room, st.waiting);
    phys.state.passengers += boarded;
    phys.state.totalBoarded += boarded;

    audio.board();
    msg = `${alighted} उतरे (+₹${fare}) · ${boarded} नई सवारी चढ़ीं! कुल: ${phys.state.passengers}`;
  } else {
    msg = 'इस स्टॉप की सभी सवारियाँ हो चुकी हैं। आगे बढ़ो आनंद भाई!';
  }
  recName.textContent = st.receiver;
  recRole.textContent = `${st.role} · ${st.name} (${st.km} km)`;
  recGreeting.textContent = `“${st.greeting}”`;
  recStats.textContent = msg;
  recCard.hidden = false;
}

function executeAction() {
  if (!currentAction) return;
  audio.wake();
  if (currentAction.kind === 'exit') stepDownFromBus();
  else if (currentAction.kind === 'board') boardBus();
  else if (currentAction.kind === 'receiver') interactWithStopReceiver(currentAction.stopEntity);
  else if (currentAction.kind === 'fuel') {
    const st = currentAction.stopEntity.stop;
    st.fuelUsed = true;
    phys.state.fuel = 1;
    phys.state.dryTime = 0;
    audio.canPickup();
    showToast('डीज़ल टैंक फुल!', 'BUS DIESEL REFILLED 100%');
  } else if (currentAction.kind === 'chai') {
    const st = currentAction.stopEntity.stop;
    st.chaiUsed = true;
    phys.state.chaiCount++;
    audio.chai();
    showToast('गरमा-गरम कटिंग चाय!', '+20 BONUS · ANAND REFRESHED');
  }
}

function cycleView() {
  camMode = (camMode + 1) % 3;
  btnView.textContent = VIEW_NAMES[camMode];
  if (phys.state.mode === 'drive') busVis.setCabView(camMode === 1);
}

function openEndDialog() {
  endShown = true;
  document.body.dataset.state = 'over';
  const win = phys.state.why === 'finish';
  audio.end(win);
  const score = phys.getScore();
  const prevBest = Number(localStorage.getItem('dr_best') || 0);
  const best = Math.max(prevBest, score);
  localStorage.setItem('dr_best', String(best));

  endRouteTag.textContent = `${routeData.meta.name.toUpperCase()} · ${routeData.realKmTotal} KM`;
  endTitle.textContent = win ? 'लखनऊ पहुँच गए · Safar Complete!' : 'डीज़ल ख़त्म · Out of Diesel';
  endScore.textContent = String(score);
  endSummary.textContent = `${DRIVER_NAME} drove ${Math.round(routeData.worldToKm(phys.state.dist))} km, served ${phys.state.stopsServed}/${routeData.stops.length} stops, carried ${phys.state.totalBoarded} passengers, earned ₹${phys.state.fares}, and had ${phys.state.chaiCount} chai stops.`;
  endBest.textContent = score > prevBest ? `New Best Score: ${best}` : `Best Score: ${best}`;
  if (!endDialog.open) endDialog.showModal();
}

// --- Events ---
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const code = e.code;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code) && !routeDialog.open && !endDialog.open) {
    e.preventDefault();
  }
  keys.add(code);
  if (e.repeat) return;

  if (code === 'KeyE') {
    if (!recCard.hidden) recCard.hidden = true;
    else if (currentAction) executeAction();
  } else if (code === 'KeyV') cycleView();
  else if (code === 'KeyH') audio.horn();
  else if (code === 'KeyM') {
    audio.setMuted(!audio.muted);
    updateMuteUi();
  } else if (code === 'KeyR' && !routeDialog.open) {
    loadRoute(selectedRouteId, true);
  } else if (code === 'Space' && !recCard.hidden) {
    recCard.hidden = true;
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

actionBtn.addEventListener('click', () => {
  executeAction();
  actionBtn.blur();
});
recClose.addEventListener('click', () => (recCard.hidden = true));
btnRoutes.addEventListener('click', () => {
  if (endDialog.open) endDialog.close();
  renderRouteGrid();
  if (!routeDialog.open) routeDialog.showModal();
});
btnStart.addEventListener('click', () => loadRoute(selectedRouteId, true));
btnAgain.addEventListener('click', () => loadRoute(selectedRouteId, true));
btnChooseEnd.addEventListener('click', () => {
  endDialog.close();
  renderRouteGrid();
  routeDialog.showModal();
});
btnView.addEventListener('click', () => {
  cycleView();
  btnView.blur();
});
btnHorn.addEventListener('click', () => {
  audio.horn();
  btnHorn.blur();
});
btnMute.addEventListener('click', () => {
  audio.setMuted(!audio.muted);
  updateMuteUi();
  btnMute.blur();
});

touchGas.addEventListener('pointerdown', (e) => { e.preventDefault(); touchGasOn = true; audio.wake(); });
touchGas.addEventListener('pointerup', () => (touchGasOn = false));
touchGas.addEventListener('pointercancel', () => (touchGasOn = false));
touchBrake.addEventListener('pointerdown', (e) => { e.preventDefault(); touchBrakeOn = true; audio.wake(); });
touchBrake.addEventListener('pointerup', () => (touchBrakeOn = false));
touchBrake.addEventListener('pointercancel', () => (touchBrakeOn = false));

document.querySelectorAll('.dpad-btn').forEach((btn) => {
  const dir = btn.dataset.dir;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); touchWalkDir[dir] = true; audio.wake(); });
  btn.addEventListener('pointerup', () => (touchWalkDir[dir] = false));
  btn.addEventListener('pointercancel', () => (touchWalkDir[dir] = false));
});

// --- Compute context action & floating world labels ---
const tmpProj = new THREE.Vector3();
function updateInteractions() {
  currentAction = null;
  worldLabels.innerHTML = '';

  const addLabel = (worldPos, text, cls = '') => {
    tmpProj.copy(worldPos);
    tmpProj.y += 2.1;
    tmpProj.project(camera);
    if (tmpProj.z > 1 || tmpProj.z < -1) return;
    const rawX = (tmpProj.x * 0.5 + 0.5) * window.innerWidth;
    const rawY = (-tmpProj.y * 0.5 + 0.5) * window.innerHeight;
    if (rawX < -80 || rawX > window.innerWidth + 80 || rawY < -40 || rawY > window.innerHeight + 40) return;
    const x = Math.max(76, Math.min(window.innerWidth - 76, rawX));
    const y = Math.max(90, Math.min(window.innerHeight - 60, rawY));
    const d = document.createElement('div');
    d.className = `w-lbl ${cls}`;
    d.style.left = `${x}px`;
    d.style.top = `${y}px`;
    d.textContent = text;
    worldLabels.appendChild(d);
  };

  if (phys.state.mode === 'drive') {
    const nearStop = phys.getNearestStop(15);
    if (Math.abs(phys.bus.vx) < 2.2) {
      currentAction = { kind: 'exit', label: nearStop ? `Step Down at ${nearStop.name}` : 'Step Down & Walk' };
    }
    hintText.innerHTML = nearStop
      ? `Stop: <strong>${nearStop.name}</strong> · Hold <kbd>S</kbd> to halt, then press <kbd>E</kbd> to step down!`
      : `Hold <kbd>W</kbd>/<kbd>Space</kbd> Drive · <kbd>S</kbd> Brake/Reverse · <kbd>H</kbd> Horn · <kbd>V</kbd> Camera`;
  } else if (phys.state.mode === 'walk') {
    hintText.innerHTML = `Walking as <strong>ANAND</strong> · <kbd>WASD</kbd>/Arrows Walk · Walk to Receiver / Chai / Diesel or Bus Door (<kbd>E</kbd>)`;

    const door = phys.getDoorWorldPos();
    const doorVec = new THREE.Vector3(door.x, door.y, door.z);
    addLabel(doorVec, 'Bus Door (Board)', 'bus');

    let bestDist = 3.2;
    if (anand.pos.distanceTo(doorVec) < bestDist) {
      bestDist = anand.pos.distanceTo(doorVec);
      currentAction = { kind: 'board', label: 'Board Bus (Drive)' };
    }

    for (const se of world.stopEntities) {
      if (Math.abs(se.stop.x - anand.pos.x) > 26) continue;
      addLabel(se.receiverPos, `${se.stop.receiver} (Receiver)`, '');
      const dRec = anand.pos.distanceTo(se.receiverPos);
      if (dRec < 3.4 && dRec < bestDist + 0.5) {
        bestDist = dRec;
        currentAction = { kind: 'receiver', stopEntity: se, label: `Talk: ${se.stop.receiver}` };
      }

      if (se.fuelPos && !se.stop.fuelUsed) {
        addLabel(se.fuelPos, 'Diesel Pump', 'fuel');
        const df = anand.pos.distanceTo(se.fuelPos);
        if (df < 3.0) currentAction = { kind: 'fuel', stopEntity: se, label: 'Refuel Diesel (100%)' };
      }
      if (se.chaiPos && !se.stop.chaiUsed) {
        addLabel(se.chaiPos, 'Sharma Chai', 'chai');
        const dc = anand.pos.distanceTo(se.chaiPos);
        if (dc < 3.0) currentAction = { kind: 'chai', stopEntity: se, label: 'Drink Cutting Chai' };
      }
    }
  }

  if (currentAction) {
    actionLabel.textContent = currentAction.label;
    actionBtn.hidden = false;
  } else {
    actionBtn.hidden = true;
  }
}

// --- HUD & analog SVG dials ---
function updateHud(snap = false) {
  const km = routeData.worldToKm(phys.state.dist);
  const pct = (km / routeData.realKmTotal) * 100;
  routeFill.style.width = `${pct.toFixed(2)}%`;
  truckMarker.style.left = `${pct.toFixed(2)}%`;

  pinEls.forEach(({ el, stop }) => {
    el.classList.toggle('done', stop.served);
  });

  const nextStop = routeData.stops.find((s) => s.x > phys.bus.x - 4 && !s.served) || routeData.stops.at(-1);
  const curStop = phys.getNearestStop(22);
  locLabel.textContent = curStop
    ? `${curStop.hindi} · ${curStop.name} (${Math.round(km)} km)`
    : `${routeData.meta.name} (${Math.round(km)} km)`;

  passChip.textContent = `👥 ${phys.state.passengers}/${MAX_PASSENGERS}`;
  fareChip.textContent = `₹${phys.state.fares}`;
  nextStopChip.textContent = nextStop
    ? `Next: ${nextStop.name.split(' ')[0]} ${Math.max(0, Math.round(routeData.worldToKm(nextStop.x - phys.bus.x)))} km`
    : 'Lucknow';

  const speedKmh = Math.max(0, Math.abs(phys.bus.vx) * 3.6);
  const rpmNorm = Math.min(1, audio.rpm / 3800);
  if (snap) {
    nFuel = phys.state.fuel;
    nSpeed = speedKmh / 80;
    nRpm = rpmNorm;
  } else {
    nFuel += (phys.state.fuel - nFuel) * 0.14;
    nSpeed += (Math.min(1.02, speedKmh / 80) - nSpeed) * 0.16;
    nRpm += (rpmNorm - nRpm) * 0.2;
  }
  needleFuel.setAttribute('transform', `rotate(${(-110 + nFuel * 220).toFixed(1)})`);
  needleSpeed.setAttribute('transform', `rotate(${(-125 + nSpeed * 250).toFixed(1)})`);
  needleRpm.setAttribute('transform', `rotate(${(-125 + nRpm * 250).toFixed(1)})`);
  odoText.textContent = String(Math.round(km)).padStart(3, '0');
  stopsText.textContent = `${phys.state.stopsServed}/${routeData.stops.length}`;
  lowLamp.classList.toggle('on', phys.state.fuel < 0.22 && phys.state.mode === 'drive');
}

// --- Camera ---
function updateCamera(dt, instant = false) {
  const b = phys.bus;
  const roadY = routeData.getRoadHeight(b.x);

  if (phys.state.mode === 'walk') {
    // Smooth 3rd-person camera framing Anand & the bus stop diorama!
    camTargetPos.set(anand.pos.x - 4.8, anand.pos.y + 3.8, anand.pos.z + 7.2);
    camLookAt.set(anand.pos.x + 1.4, anand.pos.y + 1.15, anand.pos.z - 1.4);
    camera.fov = 52;
  } else if (camMode === 0 || phys.state.mode === 'select') {
    camTargetPos.set(b.x - 10.6, Math.max(roadY + 3.6, b.y + 2.4), 5.8);
    camLookAt.set(b.x + 7.5, roadY + 1.5, -1.0);
    camera.fov = 54;
  } else if (camMode === 1) {
    const c = Math.cos(b.pitch);
    const s = Math.sin(b.pitch);
    const lx = 3.2;
    const ly = 1.28;
    camTargetPos.set(b.x + lx * c - ly * s, b.y + lx * s + ly * c, 0.5);
    camLookAt.set(b.x + 15 * c + 0.35 * s, b.y + 15 * s - 0.35 * c, 0.05);
    camera.fov = 64;
  } else {
    camTargetPos.set(b.x + 2.5, Math.max(roadY + 2.6, b.y + 1.8), 16.5);
    camLookAt.set(b.x + 2.0, roadY + 1.2, -0.5);
    camera.fov = 40;
  }

  camera.updateProjectionMatrix();
  if (instant || (camMode === 1 && phys.state.mode === 'drive')) {
    camSmoothPos.copy(camTargetPos);
    camSmoothLook.copy(camLookAt);
  } else {
    const k = 1 - Math.exp(-dt * 5.0);
    camSmoothPos.lerp(camTargetPos, k);
    camSmoothLook.lerp(camLookAt, k);
  }
  camera.position.copy(camSmoothPos);
  camera.lookAt(camSmoothLook);

  const fx = phys.state.mode === 'walk' ? anand.pos.x : b.x;
  sun.target.position.set(fx + 4, roadY, 0);
  sun.position.set(fx + 28, roadY + 24, -44);
}

const callbacks = {
  onStopArrive(st) {
    audio.horn();
    showToast(`${st.hindi} · ${st.name}`, `Slow down (S) & press E to step down & meet ${st.receiver}!`);
  },
  onCan() {
    audio.canPickup();
    showToast('डीज़ल ड्रम मिला!', '+38% DIESEL ADDED');
  },
  onLand(power) {
    audio.land(power);
  },
  onEnd() {
    endDelay = 0;
  },
};

// Expose clean debug hook
window.DR = { phys, ROUTES, loadRoute, stepDownFromBus, boardBus, anand, camera };

// --- Init route selector modal immediately ---
rebuildRouteStrip();
renderRouteGrid();
updateCamera(0.016, true);
busVis.update(phys, 0);
updateHud(true);
routeDialog.showModal();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  elapsed += dt;

  const gasInput =
    touchGasOn || keys.has('Space') || keys.has('KeyW') || keys.has('KeyD') || keys.has('ArrowUp') || keys.has('ArrowRight');
  const brakeInput =
    touchBrakeOn || keys.has('KeyS') || keys.has('KeyA') || keys.has('ArrowDown') || keys.has('ArrowLeft');

  simAcc += dt;
  while (simAcc >= DT) {
    phys.step(gasInput, brakeInput, callbacks);
    simAcc -= DT;
  }

  // Walking movement for 3D ANAND
  if (phys.state.mode === 'walk') {
    const ix =
      (keys.has('KeyD') || keys.has('ArrowRight') || touchWalkDir.right ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') || touchWalkDir.left ? 1 : 0);
    const iz =
      (keys.has('KeyS') || keys.has('ArrowDown') || touchWalkDir.down ? 1 : 0) -
      (keys.has('KeyW') || keys.has('ArrowUp') || touchWalkDir.up ? 1 : 0);
    anand.update(dt, ix, iz, phys, () => audio.footstep());
  }

  if (phys.state.mode === 'drive') {
    if (phys.state.fuel < 0.22 && phys.state.fuel > 0) audio.lowFuel();
    if (phys.state.fuel <= 0 && !sputtered) {
      sputtered = true;
      audio.sputter();
    }
    if (phys.state.fuel > 0) sputtered = false;
  } else if (phys.state.mode === 'over' && !endShown) {
    endDelay += dt;
    if (endDelay > 0.65) openEndDialog();
  }

  const focusX = phys.state.mode === 'walk' ? anand.pos.x : phys.bus.x;
  const grounded = (phys.bus.wheels[0].pen > 0 ? 0.6 : 0) + (phys.bus.wheels[1].pen > 0 ? 0.4 : 0);
  audio.update({
    speed: Math.abs(phys.bus.vx),
    gas: gasInput && phys.state.mode === 'drive' && phys.state.fuel > 0 ? 1 : 0,
    ground: grounded,
    alive: phys.state.fuel > 0 && phys.state.mode !== 'over',
    walking: phys.state.mode === 'walk',
    dt,
  });

  busVis.update(phys, elapsed);
  world.update(elapsed, focusX, phys.state.cans, phys.bus);
  particles.emit(phys, world.chimneyTops, dt, gasInput ? 1 : 0);
  particles.update(dt, camera);
  updateCamera(dt, false);
  updateInteractions();
  updateHud(false);

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
