import './style.css';
import * as THREE from 'three';
import {
  DRIVER_NAME,
  FINISH_X,
  MILESTONES,
  REAL_KM_TOTAL,
  getRoadHeight,
  worldToKm,
} from './route.js';
import { CARGO_DEFS, DT, createPhysics } from './physics.js';
import { buildWorld } from './world.js';
import { buildTruck } from './truck.js';
import { buildParticles } from './particles.js';
import { createAudio } from './audio.js';

// --- DOM refs ---
const canvas = document.querySelector('#game-canvas');
const locLabel = document.querySelector('#location-label');
const nextCanEl = document.querySelector('#next-can');
const routeFill = document.querySelector('#route-fill');
const truckMarker = document.querySelector('#truck-marker');
const toastEl = document.querySelector('#town-toast');
const toastHi = document.querySelector('#toast-hi');
const toastEn = document.querySelector('#toast-en');
const btnView = document.querySelector('#btn-view');
const btnMute = document.querySelector('#btn-mute');
const btnHorn = document.querySelector('#btn-horn');
const touchGas = document.querySelector('#touch-gas');
const endDialog = document.querySelector('#end-dialog');
const endTitle = document.querySelector('#end-title');
const endScore = document.querySelector('#end-score');
const endSummary = document.querySelector('#end-summary');
const endBest = document.querySelector('#end-best');
const btnAgain = document.querySelector('#btn-again');

// SVG gauge handles
const needleFuel = document.querySelector('#needle-fuel');
const needleSpeed = document.querySelector('#needle-speed');
const needleRpm = document.querySelector('#needle-rpm');
const odoText = document.querySelector('#odo-text');
const cargoText = document.querySelector('#cargo-text');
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
scene.fog = new THREE.FogExp2(0xe8d7b8, 0.0068);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.15, 360);

// Warm winter-morning Purvanchal sunlight + sky/ground fill
const hemi = new THREE.HemisphereLight(0xd2ecff, 0x9b8c58, 1.18);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffe0ad, 2.35);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {
  left: -24,
  right: 24,
  top: 16,
  bottom: -16,
  near: 1,
  far: 110,
});
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

// --- Build modules ---
const world = buildWorld(scene);
const truckVis = buildTruck(scene);
const particles = buildParticles(scene, world.chimneyTops);
const phys = createPhysics();
const audio = createAudio();

// --- Camera modes: 0 = 3D Road (shows center line, grass & fields!), 1 = Driver Cab, 2 = Side Hill ---
const VIEW_NAMES = ['3D Road', 'Driver Cab', 'Side Hill'];
let camMode = 0;
const camTargetPos = new THREE.Vector3();
const camLookAt = new THREE.Vector3();
const camSmoothPos = new THREE.Vector3(-8, 4.5, 6.2);
const camSmoothLook = new THREE.Vector3(6, 1.4, -0.5);

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// --- State ---
let holding = false;
let simAcc = 0;
let elapsed = 0;
let lastFrame = performance.now();
let lastMilestoneIdx = -1;
let toastTimer = 0;
let sputtered = false;
let endShown = false;
let endDelay = 0;
let shake = 0;

// Needle springs
let nFuel = 0.56;
let nSpeed = 0;
let nRpm = 0;

function showToast(hi, en) {
  toastHi.textContent = hi;
  toastEn.textContent = en;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function updateMuteUi() {
  btnMute.classList.toggle('muted', audio.muted);
  btnMute.setAttribute('aria-pressed', String(audio.muted));
  btnMute.setAttribute('aria-label', audio.muted ? 'Turn sound on (M)' : 'Turn sound off (M)');
}
updateMuteUi();

function cycleView() {
  camMode = (camMode + 1) % 3;
  btnView.textContent = VIEW_NAMES[camMode];
  truckVis.setCabView(camMode === 1);
  camera.near = camMode === 1 ? 0.08 : 0.2;
  camera.updateProjectionMatrix();
}

function beginDriving() {
  audio.wake();
  if (phys.state.mode === 'ready') {
    phys.start();
    document.body.dataset.state = 'drive';
    showToast('बस्ती से प्रस्थान', 'BASTI → LUCKNOW · SAFE DRIVE, ' + DRIVER_NAME);
  }
}

function restart() {
  if (endDialog.open) endDialog.close();
  holding = false;
  endShown = false;
  endDelay = 0;
  sputtered = false;
  lastMilestoneIdx = 0;
  shake = 0;
  phys.reset(0);
  particles.clear();
  truckVis.setCabView(camMode === 1);
  document.body.dataset.state = 'ready';
  updateHud(true);
}

function openEndDialog() {
  endShown = true;
  document.body.dataset.state = 'over';
  const win = phys.state.why === 'finish';
  audio.end(win);

  const score = phys.getScore();
  const prevBest = Number(localStorage.getItem('btl_best') || 0);
  const best = Math.max(prevBest, score);
  localStorage.setItem('btl_best', String(best));

  const titles = {
    finish: 'लखनऊ पहुँच गए · You Made It!',
    dry: 'डीज़ल ख़त्म · Out of Diesel',
    tip: 'गाड़ी पलट गई · Truck Tipped Over',
  };
  endTitle.textContent = titles[phys.state.why] || 'Run Over';
  endScore.textContent = String(score);

  const km = Math.round(worldToKm(phys.state.dist));
  endSummary.textContent = `${DRIVER_NAME} drove ${km} of ${REAL_KM_TOTAL} km from Basti and delivered ${phys.state.loadCount} of ${CARGO_DEFS.length} cargo items.`;
  endBest.textContent = score > prevBest ? `New Best Score: ${best}` : `Best Score: ${best}`;

  if (!endDialog.open) endDialog.showModal();
}

// --- Input bindings ---
const DRIVE_KEYS = new Set(['Space', 'ArrowUp', 'ArrowRight', 'KeyW', 'KeyD']);

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (DRIVE_KEYS.has(e.code) && !endDialog.open) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyV') cycleView();
  else if (e.code === 'KeyM') {
    audio.setMuted(!audio.muted);
    updateMuteUi();
  } else if (e.code === 'KeyH') audio.horn();
  else if (e.code === 'KeyR') restart();
  else if (DRIVE_KEYS.has(e.code) && phys.state.mode !== 'over') {
    holding = true;
    beginDriving();
  }
});

window.addEventListener('keyup', (e) => {
  if (DRIVE_KEYS.has(e.code)) holding = false;
});

const onPointerDown = (e) => {
  if (e.target.closest('button, dialog, .hud-controls')) return;
  if (phys.state.mode === 'over') return;
  holding = true;
  beginDriving();
};
const onPointerUp = () => {
  holding = false;
};
canvas.addEventListener('pointerdown', onPointerDown);
window.addEventListener('pointerup', onPointerUp);
window.addEventListener('pointercancel', onPointerUp);
window.addEventListener('blur', onPointerUp);

touchGas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  holding = true;
  beginDriving();
});
touchGas.addEventListener('pointerup', () => (holding = false));
touchGas.addEventListener('pointercancel', () => (holding = false));

btnView.addEventListener('click', () => {
  cycleView();
  btnView.blur();
});
btnMute.addEventListener('click', () => {
  audio.setMuted(!audio.muted);
  updateMuteUi();
  btnMute.blur();
});
btnHorn.addEventListener('click', () => {
  audio.horn();
  btnHorn.blur();
});
btnAgain.addEventListener('click', restart);
endDialog.addEventListener('close', () => {
  endDialog.returnValue = '';
});

// --- Update HUD & analog SVG needles ---
function updateHud(snap = false) {
  const km = worldToKm(phys.state.dist);
  const pct = (km / REAL_KM_TOTAL) * 100;
  routeFill.style.width = `${pct.toFixed(2)}%`;
  truckMarker.style.left = `${pct.toFixed(2)}%`;

  // Find current real district/town milestone
  let curIdx = 0;
  for (let i = 0; i < MILESTONES.length; i++) {
    if (km >= MILESTONES[i].km - 0.5) curIdx = i;
  }
  const cur = MILESTONES[curIdx];
  locLabel.textContent = `${cur.hindi} · ${cur.name} (${Math.round(km)} km)`;

  if (curIdx > lastMilestoneIdx && phys.state.mode === 'drive') {
    lastMilestoneIdx = curIdx;
    showToast(`${cur.hindi} · ${cur.name}`, `${cur.sub} (${cur.km} km)`);
  }

  // Next diesel jerrycan distance in real km
  const nextCan = phys.state.cans.find((c) => !c.got && c.x > phys.truck.x - 1);
  if (nextCan) {
    const gapKm = Math.max(1, Math.round(worldToKm(nextCan.x - phys.truck.x)));
    nextCanEl.textContent = `Next diesel ${gapKm} km`;
  } else {
    const remKm = Math.max(0, Math.round(REAL_KM_TOTAL - km));
    nextCanEl.textContent = `Lucknow ${remKm} km`;
  }

  // Analog needle smoothing
  const speedKmh = Math.max(0, phys.truck.wheels[0].w * 0.39 * 3.6);
  const rpmNorm = Math.min(1, audio.rpm / 4000);
  if (snap) {
    nFuel = phys.state.fuel;
    nSpeed = speedKmh / 80;
    nRpm = rpmNorm;
  } else {
    nFuel += (phys.state.fuel - nFuel) * 0.14;
    nSpeed += (Math.min(1.04, speedKmh / 80) - nSpeed) * 0.16;
    nRpm += (rpmNorm - nRpm) * 0.2;
  }

  const fuelDeg = -110 + nFuel * 220;
  const speedDeg = -125 + nSpeed * 250;
  const rpmDeg = -125 + nRpm * 250;
  needleFuel.setAttribute('transform', `rotate(${fuelDeg.toFixed(1)})`);
  needleSpeed.setAttribute('transform', `rotate(${speedDeg.toFixed(1)})`);
  needleRpm.setAttribute('transform', `rotate(${rpmDeg.toFixed(1)})`);

  odoText.textContent = String(Math.min(200, Math.round(km))).padStart(3, '0');
  cargoText.textContent = `${phys.state.loadCount}/${CARGO_DEFS.length}`;
  lowLamp.classList.toggle('on', phys.state.fuel < 0.25 && phys.state.mode === 'drive');
}

// --- Camera placement ---
function updateCamera(dt, instant = false) {
  const t = phys.truck;
  const c = Math.cos(t.pitch);
  const s = Math.sin(t.pitch);
  const roadY = getRoadHeight(t.x);

  const sx = (Math.random() - 0.5) * shake * 0.28;
  const sy = (Math.random() - 0.5) * shake * 0.22;

  if (camMode === 0) {
    // 3D Road Chase — low rear-three-quarter so the center stripe ("beech me lakeer"),
    // grassy edges ("kinare kinare ghaas"), AND multi-crop fields on BOTH sides shine!
    camTargetPos.set(t.x - 8.4, Math.max(roadY + 2.85, t.y + 2.2), 4.1);
    camLookAt.set(t.x + 8.5, roadY + 1.1, -0.35);
    camera.fov = 54;
  } else if (camMode === 1) {
    // First-person Driver Cab (Anand's seat looking right down the gaav ka sadak above the wheel!)
    const lx = 0.52;
    const ly = 0.94;
    camTargetPos.set(t.x + lx * c - ly * s, t.y + lx * s + ly * c, 0.34);
    camLookAt.set(t.x + 12 * c - (-0.42) * s, t.y + 12 * s + (-0.42) * c, 0.04);
    camera.fov = 64;
  } else {
    // Classic side-profile hill climber
    camTargetPos.set(t.x + 3.1, Math.max(roadY + 2.1, t.y + 1.45), 14.5);
    camLookAt.set(t.x + 2.6, Math.max(roadY + 0.9, t.y + 0.75), 0);
    camera.fov = 40;
  }

  camera.updateProjectionMatrix();

  if (instant || camMode === 1) {
    camSmoothPos.copy(camTargetPos);
    camSmoothLook.copy(camLookAt);
  } else {
    const k = 1 - Math.exp(-dt * 5.2);
    camSmoothPos.lerp(camTargetPos, k);
    camSmoothLook.lerp(camLookAt, k);
  }

  camera.position.set(camSmoothPos.x + sx, camSmoothPos.y + sy, camSmoothPos.z);
  camera.lookAt(camSmoothLook);

  // Move directional sun shadow frustum smoothly with truck
  sun.target.position.set(t.x + 4, roadY, 0);
  sun.position.set(t.x + 26, roadY + 22, -40);
}

// --- Physics callbacks ---
const callbacks = {
  onCan() {
    audio.canPickup();
    showToast('डीज़ल मिल गया!', 'DIESEL REFILLED 100%');
  },
  onLand(power) {
    audio.land(power);
    shake = Math.min(1, shake + power * 0.65);
  },
  onEnd() {
    endDelay = 0;
  },
};

// Expose lightweight debug handle for inspection
window.BTL = { phys, world, camera, cycleView, restart, setHold: (v) => (holding = v) };

// --- Main render loop ---
updateCamera(0.016, true);
truckVis.update(phys, 0);
updateHud(true);

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  elapsed += dt;
  shake = Math.max(0, shake - dt * 2.4);

  simAcc += dt;
  while (simAcc >= DT) {
    phys.step(holding, callbacks);
    simAcc -= DT;
  }

  const state = phys.state;
  const gasActive = state.mode === 'drive' && holding && state.fuel > 0 ? 1 : 0;

  if (state.mode === 'drive') {
    if (state.fuel < 0.25 && state.fuel > 0) audio.lowFuel();
    if (state.fuel <= 0 && !sputtered) {
      sputtered = true;
      audio.sputter();
    }
    if (state.fuel > 0) sputtered = false;
  } else if (state.mode === 'over' && !endShown) {
    endDelay += dt;
    if (endDelay > (state.why === 'tip' ? 0.9 : 0.55)) openEndDialog();
  }

  const grounded = (phys.truck.wheels[0].pen > 0 ? 0.6 : 0) + (phys.truck.wheels[1].pen > 0 ? 0.4 : 0);
  audio.update({
    speed: Math.abs(phys.truck.vx),
    gas: gasActive,
    ground: grounded,
    alive: state.fuel > 0 && state.mode !== 'over',
    dt,
  });

  truckVis.update(phys, elapsed);
  world.update(elapsed, state.cans, phys.truck);
  particles.emitFromTruck(phys, dt, gasActive);
  particles.update(dt, camera);
  updateCamera(dt, false);
  updateHud(false);

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
