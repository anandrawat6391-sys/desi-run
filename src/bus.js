import * as THREE from 'three';
import { MAX_PASSENGERS, WHEELBASE, WHEEL_RADIUS } from './physics.js';
import { makeBusFrontTexture, makeBusRearTexture, makeBusSideTexture } from './textures.js';

// UP 51 Anand Bus Seva — Full rural Indian passenger bus with animated door & seated passengers!
export function buildBus(scene) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  // Shift mesh down so root origin is at bus physics COM (approx 1.02m above wheel base)
  body.position.set(0, -1.02, 0);
  root.add(body);

  const sideMat = new THREE.MeshStandardMaterial({ map: makeBusSideTexture(), roughness: 0.45, metalness: 0.12 });
  const frontMat = new THREE.MeshStandardMaterial({ map: makeBusFrontTexture(), roughness: 0.45, metalness: 0.12 });
  const rearMat = new THREE.MeshStandardMaterial({ map: makeBusRearTexture(), roughness: 0.48, metalness: 0.1 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.55 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xa8291e, roughness: 0.55 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf2bf19, roughness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x222325, roughness: 0.72, metalness: 0.35 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.25, metalness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x89aab8,
    roughness: 0.14,
    transparent: true,
    opacity: 0.42,
  });
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x201f1d, roughness: 0.96 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd9c28a, roughness: 0.5, metalness: 0.35 });

  const LEN = 7.4;
  const WID = 2.3;
  const HGT = 2.42;

  const addBox = (parent, w, h, d, x, y, z, mat, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    parent.add(m);
    return m;
  };

  // Chassis base skirt
  addBox(body, LEN - 0.1, 0.3, WID - 0.25, 0, 0.58, 0, darkMat);

  // Main painted passenger bus shell (lower body solid, upper window band)
  // Using BoxGeometry with per-face materials: [+x front, -x back, +y roof, -y bottom, +z right/near, -z left/far]
  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(LEN, 1.15, WID), [
    frontMat,
    rearMat,
    creamMat,
    darkMat,
    sideMat,
    sideMat,
  ]);
  lowerHull.position.set(0, 1.28, 0);
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;
  body.add(lowerHull);

  // Window pillars + tinted glass band
  addBox(body, LEN - 0.04, 0.78, WID - 0.06, 0, 2.24, 0, glassMat, false);
  for (let px = -3.45; px <= 3.45; px += 1.15) {
    for (const s of [-1, 1]) {
      addBox(body, 0.12, 0.84, 0.12, px, 2.24, s * (WID * 0.5 - 0.02), creamMat);
    }
  }

  // Front destination fascia & upper cream band
  const frontTop = addBox(body, 0.22, 0.42, WID, LEN * 0.5 - 0.11, 2.86, 0, frontMat);
  void frontTop;
  // Roof slab + slight crown
  addBox(body, LEN + 0.04, 0.24, WID + 0.04, 0, 2.74, 0, creamMat);
  addBox(body, LEN - 0.16, 0.08, WID - 0.24, 0, 2.88, 0, redMat, false);

  // Roof luggage rack + suitcases & cloth gathri bundles!
  for (const s of [-0.95, 0.95]) {
    addBox(body, 4.9, 0.08, 0.06, -0.4, 3.06, s, darkMat, false);
  }
  for (let rx = -2.85; rx <= 2.05; rx += 1.2) {
    for (const s of [-0.95, 0.95]) {
      addBox(body, 0.06, 0.22, 0.06, rx, 2.95, s, darkMat, false);
    }
  }
  const luggageColors = [0x8b4a2b, 0x2f5f8f, 0xd4a428, 0xc2483b, 0x5c7f3b];
  [
    [-2.0, 0.45, 0.85, 0.34, 0.55],
    [-1.0, -0.35, 0.92, 0.38, 0.62],
    [0.15, 0.25, 0.78, 0.32, 0.58],
    [1.05, -0.32, 0.72, 0.36, 0.52],
    [-0.35, 0.48, 0.7, 0.3, 0.45],
  ].forEach(([lx, lz, lw, lh, ld], i) => {
    addBox(body, lw, lh, ld, lx, 2.9 + lh * 0.5, lz, new THREE.MeshStandardMaterial({ color: luggageColors[i], roughness: 0.85 }));
  });

  // Heavy front & rear bumpers
  addBox(body, 0.28, 0.28, WID + 0.08, LEN * 0.5 + 0.05, 0.72, 0, darkMat);
  addBox(body, 0.24, 0.24, WID + 0.06, -LEN * 0.5 - 0.04, 0.72, 0, darkMat);

  // Twin headlights & tail lamps
  for (const s of [-0.74, 0.74]) {
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff5d4, emissive: 0xffd27a, emissiveIntensity: 0.95 })
    );
    lamp.rotation.z = Math.PI / 2;
    lamp.position.set(LEN * 0.5 + 0.04, 1.05, s);
    body.add(lamp);

    addBox(body, 0.1, 0.26, 0.22, -LEN * 0.5 - 0.02, 1.05, s, new THREE.MeshStandardMaterial({ color: 0xd9261e, emissive: 0x550806 }), false);
  }

  // Side mirrors
  for (const s of [-1, 1]) {
    addBox(body, 0.08, 0.36, 0.14, LEN * 0.5 - 0.25, 2.15, s * (WID * 0.5 + 0.18), darkMat, false);
    addBox(body, 0.18, 0.05, 0.22, LEN * 0.5 - 0.25, 2.15, s * (WID * 0.5 + 0.08), darkMat, false);
  }

  // Animated folding passenger door on -Z (platform side, matching real Indian left-hand boarding!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(2.05, 1.65, -(WID * 0.5 + 0.02));
  const doorPanel = addBox(doorPivot, 0.82, 1.88, 0.08, 0.41, 0, 0, yellowMat, false);
  const doorGlass = addBox(doorPivot, 0.62, 0.68, 0.09, 0.41, 0.42, 0, glassMat, false);
  void doorPanel;
  void doorGlass;
  body.add(doorPivot);

  // Step board below door
  addBox(body, 0.96, 0.1, 0.28, 2.46, 0.58, -(WID * 0.5 + 0.05), darkMat, false);

  // Visible seated passengers inside the bus (heads appearing at windows as ridership grows!)
  const seatHeads = [];
  const headColors = [0xf2c94c, 0x2f80ed, 0xe86c3a, 0x27ae60, 0x9b51e0, 0xf2f2f2, 0xd6336c, 0x16a085];
  let idx = 0;
  for (let px = -2.8; px <= 1.4; px += 0.72) {
    for (const pz of [-0.62, 0.62]) {
      const pGroup = new THREE.Group();
      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.34, 0.32),
        new THREE.MeshStandardMaterial({ color: headColors[idx % headColors.length], roughness: 0.9 })
      );
      torso.position.y = 1.98;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x8f6240, roughness: 0.88 })
      );
      head.position.y = 2.26;
      pGroup.add(torso, head);
      pGroup.position.set(px, 0, pz);
      body.add(pGroup);
      seatHeads.push(pGroup);
      idx++;
    }
  }

  // First-person Driver Cab elements (big bus wheel lowered so road is wide open!)
  const cabGroup = new THREE.Group();
  const dash = addBox(cabGroup, 0.45, 0.28, WID - 0.16, LEN * 0.5 - 0.35, 1.85, 0, darkMat, false);
  void dash;
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 22), darkMat);
  steerWheel.position.set(LEN * 0.5 - 0.62, 1.92, 0.52);
  steerWheel.rotation.y = Math.PI / 2;
  steerWheel.rotation.x = 0.58;
  cabGroup.add(steerWheel);
  const bellGroup = new THREE.Group();
  bellGroup.position.set(LEN * 0.5 - 0.5, 2.58, 0.0);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 4), redMat);
  cord.position.y = -0.09;
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.068, 10), chromeMat);
  bell.position.y = -0.2;
  bellGroup.add(cord, bell);
  cabGroup.add(bellGroup);
  cabGroup.visible = false;
  body.add(cabGroup);

  // Wheels (2 axles visually wide like a real bus)
  const wheelGeo = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.36, 18);
  wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.55, WHEEL_RADIUS * 0.55, 0.38, 12);
  rimGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.BoxGeometry(WHEEL_RADIUS * 0.88, 0.1, 0.4);

  const wheelGroups = [[], []];
  for (let axle = 0; axle < 2; axle++) {
    const ax = axle === 0 ? -WHEELBASE * 0.5 : WHEELBASE * 0.5;
    for (const s of [-1, 1]) {
      const wg = new THREE.Group();
      const spin = new THREE.Group();
      const tyre = new THREE.Mesh(wheelGeo, tyreMat);
      tyre.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      const hub = new THREE.Mesh(hubGeo, darkMat);
      spin.add(tyre, rim, hub);
      wg.add(spin);
      wg.position.set(ax, WHEEL_RADIUS, s * (WID * 0.5 - 0.14));
      body.add(wg);
      wheelGroups[axle].push({ wg, spin });
    }
  }

  // Slight marquee garland on front top
  for (let i = -4; i <= 4; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 6, 6),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0xff9f1c : 0xffd100, roughness: 0.7 })
    );
    m.position.set(LEN * 0.5 + 0.03, 2.58, i * 0.22);
    body.add(m);
  }

  scene.add(root);

  return {
    root,
    body,
    len: LEN,
    wid: WID,
    setCabView(isCab) {
      cabGroup.visible = isCab;
      lowerHull.visible = true;
    },
    update(phys, time) {
      const b = phys.bus;
      root.position.set(b.x, b.y, 0);
      root.rotation.set(0, 0, b.pitch);

      b.wheels.forEach((w, axle) => {
        const yOff = WHEEL_RADIUS + w.s;
        for (const pair of wheelGroups[axle]) {
          pair.wg.position.y = yOff;
          pair.spin.rotation.z = w.angle;
        }
      });

      // Swing open folding passenger door
      doorPivot.rotation.y = -b.doorOpen * 1.45;

      // Show passengers proportionally inside windows
      const visCount = Math.round((phys.state.passengers / MAX_PASSENGERS) * seatHeads.length);
      seatHeads.forEach((p, i) => {
        p.visible = i < Math.max(phys.state.passengers > 0 ? 1 : 0, visCount);
      });

      // Gentle charm sway & steering vibration
      bellGroup.rotation.z = Math.sin(time * 4.2) * 0.1 - b.pitch * 0.8;
      steerWheel.rotation.z = Math.sin(time * 3.1) * 0.04;
    },
  };
}
