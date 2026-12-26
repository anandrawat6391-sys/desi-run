import * as THREE from 'three';
import { CARGO_DEFS, COM, WHEELBASE, WHEEL_RADIUS } from './physics.js';
import { makeDoorLogoTexture, makeTailgateTexture } from './textures.js';

export function buildTruck(scene) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.set(-COM.x, -COM.y, 0);
  root.add(body);

  const paintBlue = new THREE.MeshStandardMaterial({ color: 0x1d5b6e, roughness: 0.48, metalness: 0.25 });
  const trimYellow = new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.42, metalness: 0.15 });
  const trimRed = new THREE.MeshStandardMaterial({ color: 0xc83e26, roughness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b522a, roughness: 0.92 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.72, metalness: 0.35 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.22, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9ab8c4, roughness: 0.15, transparent: true, opacity: 0.45 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x232220, roughness: 0.96 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd9c28a, roughness: 0.55, metalness: 0.35 });

  const addBox = (parent, w, h, d, x, y, z, mat, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    parent.add(m);
    return m;
  };

  // Steel chassis frame
  addBox(body, 4.5, 0.2, 1.5, 1.25, 0.56, 0, darkMetal);

  // Rear wooden cargo bed (dala)
  addBox(body, 2.02, 0.12, 1.88, -0.05, 0.72, 0, woodMat);
  for (const s of [-1, 1]) {
    addBox(body, 2.04, 0.62, 0.08, -0.05, 1.04, s * 0.92, woodMat);
    // Yellow decorative desi side rail stripe
    addBox(body, 2.06, 0.11, 0.1, -0.05, 1.24, s * 0.92, trimYellow, false);
    addBox(body, 2.06, 0.08, 0.1, -0.05, 0.92, s * 0.92, trimRed, false);
  }

  // Painted rear tailgate ("HORN OK PLEASE", "बस्ती → लखनऊ", "DRIVER: ANAND")
  const tailgateMat = new THREE.MeshStandardMaterial({ map: makeTailgateTexture(), roughness: 0.65 });
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 1.88), [
    woodMat, tailgateMat, woodMat, woodMat, woodMat, woodMat,
  ]);
  tailgate.position.set(-1.05, 1.04, 0);
  tailgate.castShadow = true;
  body.add(tailgate);

  // Rear mudguards & tail lamps
  for (const s of [-1, 1]) {
    addBox(body, 0.18, 0.18, 0.24, -1.08, 0.64, s * 0.68, new THREE.MeshStandardMaterial({ color: 0xcc2218, emissive: 0x440804 }), false);
  }

  // Cab lower body + doors with "ANAND" branding
  addBox(body, 1.48, 0.62, 1.78, 1.65, 1.02, 0, paintBlue);
  const doorTex = makeDoorLogoTexture();
  const doorDecalMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.48 });
  for (const s of [-1, 1]) {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.52), doorDecalMat);
    decal.position.set(1.62, 1.03, s * 0.9);
    if (s < 0) decal.rotation.y = Math.PI;
    body.add(decal);
  }

  // Hood / bonnet
  addBox(body, 1.15, 0.54, 1.66, 2.86, 0.96, 0, paintBlue);
  // Decorative saffron stripe along hood
  addBox(body, 1.17, 0.1, 1.68, 2.86, 1.1, 0, trimYellow, false);

  // Bold front bumper & rural bull-bar
  addBox(body, 0.22, 0.26, 1.84, 3.5, 0.66, 0, chromeMat);
  for (const s of [-0.45, 0.45]) {
    addBox(body, 0.08, 0.52, 0.08, 3.56, 0.92, s, darkMetal, false);
  }
  addBox(body, 0.08, 0.08, 1.1, 3.56, 1.14, 0, darkMetal, false);

  // Round headlights
  for (const s of [-0.58, 0.58]) {
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff3cc, emissive: 0xffd27a, emissiveIntensity: 0.9 })
    );
    lamp.rotation.z = Math.PI / 2;
    lamp.position.set(3.46, 0.98, s);
    body.add(lamp);
  }

  // Cab roof & pillars
  addBox(body, 1.38, 0.12, 1.76, 1.62, 1.92, 0, paintBlue);
  addBox(body, 1.42, 0.1, 1.8, 1.62, 2.02, 0, trimYellow, false); // iconic yellow top crown
  for (const px of [1.02, 2.26]) {
    for (const pz of [-0.82, 0.82]) {
      addBox(body, 0.1, 0.64, 0.1, px, 1.6, pz, paintBlue);
    }
  }
  // Rear cab glass & windshield
  addBox(body, 0.06, 0.52, 1.54, 1.0, 1.6, 0, glassMat, false);
  const ws = addBox(body, 0.06, 0.56, 1.56, 2.31, 1.6, 0, glassMat, false);
  ws.rotation.z = 0.22;

  // Small fluttering marigold/saffron toran strip above windshield
  for (let i = -3; i <= 3; i++) {
    const petal = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 6, 6),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0xff9f1c : 0xffd100, roughness: 0.7 })
    );
    petal.position.set(2.38, 1.9, i * 0.2);
    body.add(petal);
  }

  // Driver ANAND sitting inside the cab (light kurta + red gamcha!)
  const driverGroup = new THREE.Group();
  const kurta = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.36), new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.85 }));
  kurta.position.y = 1.28;
  const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.39), new THREE.MeshStandardMaterial({ color: 0xc93122, roughness: 0.9 }));
  gamcha.position.y = 1.48;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: 0x9b6b45, roughness: 0.85 }));
  head.position.y = 1.66;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.9 }));
  hair.position.y = 1.69;
  driverGroup.add(kurta, gamcha, head, hair);
  driverGroup.position.set(1.56, 0, 0.38);
  body.add(driverGroup);

  // Exhaust pipe pointing out behind left rear wheel
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.55, 8), darkMetal);
  exhaust.rotation.z = Math.PI / 2;
  exhaust.position.set(-0.98, 0.44, -0.62);
  body.add(exhaust);

  // Side mirrors
  for (const s of [-1, 1]) {
    addBox(body, 0.08, 0.24, 0.12, 2.24, 1.54, s * 1.0, darkMetal, false);
  }

  // First-person cab interior accessories (shown only in Driver view!)
  const fpCabGroup = new THREE.Group();
  const dashBoard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 1.66), new THREE.MeshStandardMaterial({ color: 0x33302b, roughness: 0.85 }));
  dashBoard.position.set(2.14, 1.18, 0);
  fpCabGroup.add(dashBoard);
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.019, 8, 22), darkMetal);
  steerWheel.position.set(1.94, 1.26, 0.38);
  steerWheel.rotation.y = Math.PI / 2;
  steerWheel.rotation.x = 0.42;
  fpCabGroup.add(steerWheel);
  // Subtle hanging brass bell & cord centered near top of windshield
  const charm = new THREE.Group();
  charm.position.set(2.12, 1.88, -0.05);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4), trimRed);
  cord.position.y = -0.08;
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.056, 10), chromeMat);
  bell.position.y = -0.17;
  charm.add(cord, bell);
  fpCabGroup.add(charm);
  fpCabGroup.visible = false;
  body.add(fpCabGroup);

  // --- 4 Wheels ---
  const wheelGeo = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.28, 18);
  wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(WHEEL_RADIUS * 0.56, WHEEL_RADIUS * 0.56, 0.3, 12);
  rimGeo.rotateX(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(WHEEL_RADIUS * 0.9, 0.08, 0.31);

  const wheelGroups = [[], []];
  for (let axle = 0; axle < 2; axle++) {
    for (const s of [-1, 1]) {
      const wg = new THREE.Group();
      const spin = new THREE.Group();
      const tyre = new THREE.Mesh(wheelGeo, tyreMat);
      tyre.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      const spoke = new THREE.Mesh(spokeGeo, darkMetal);
      spin.add(tyre, rim, spoke);
      wg.add(spin);
      wg.position.set(axle * WHEELBASE, WHEEL_RADIUS, s * 0.88);
      body.add(wg);
      wheelGroups[axle].push({ wg, spin });
    }
  }

  scene.add(root);

  // --- 8 Loose Cargo Meshes (gehu sacks, mandi crates, sarso crate, ganna bundle) ---
  const sackMat = new THREE.MeshStandardMaterial({ color: 0xc29f6d, roughness: 0.98 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xb8763c, roughness: 0.88 });
  const sarsoMat = new THREE.MeshStandardMaterial({ color: 0xe6b81d, roughness: 0.85 });
  const gannaMat = new THREE.MeshStandardMaterial({ color: 0x4b7d2c, roughness: 0.86 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x997744, roughness: 1 });

  const cargoMeshes = CARGO_DEFS.map((d) => {
    const g = new THREE.Group();
    if (d.kind === 'ganna') {
      // Bundle of tied sugarcane stalks!
      for (const oy of [-0.07, 0.06]) {
        for (const oz of [-0.14, 0, 0.14]) {
          const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, d.half[0] * 2.1, 7), gannaMat);
          stalk.rotation.z = Math.PI / 2;
          stalk.position.set(0, oy, oz);
          stalk.castShadow = true;
          g.add(stalk);
        }
      }
      for (const rx of [-0.32, 0.32]) {
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 12), ropeMat);
        tie.rotation.y = Math.PI / 2;
        tie.position.x = rx;
        g.add(tie);
      }
    } else if (d.kind === 'sack') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(d.half[0] * 2, d.half[1] * 2, d.half[2] * 2), sackMat);
      m.castShadow = true;
      g.add(m);
    } else if (d.kind === 'sarso') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(d.half[0] * 2, d.half[1] * 2, d.half[2] * 2), sarsoMat);
      m.castShadow = true;
      g.add(m);
    } else {
      const m = new THREE.Mesh(new THREE.BoxGeometry(d.half[0] * 2, d.half[1] * 2, d.half[2] * 2), crateMat);
      m.castShadow = true;
      g.add(m);
    }
    scene.add(g);
    return g;
  });

  return {
    root,
    body,
    cargoMeshes,
    setCabView(isCab) {
      fpCabGroup.visible = isCab;
      driverGroup.visible = !isCab;
    },
    update(phys, time) {
      const t = phys.truck;
      root.position.set(t.x, t.y, 0);
      root.rotation.set(0, 0, t.pitch);

      // Update wheel vertical suspension & spin
      t.wheels.forEach((w, axle) => {
        const yOff = WHEEL_RADIUS - 0.08 + w.s;
        for (const pair of wheelGroups[axle]) {
          pair.wg.position.y = yOff;
          pair.spin.rotation.z = w.angle;
        }
      });

      // Subtle Anand lean with acceleration + swinging bell in cab view
      driverGroup.rotation.z = THREE.MathUtils.clamp(-t.vx * 0.015 + t.omega * 0.1, -0.18, 0.18);
      charm.rotation.z = Math.sin(time * 5.2) * 0.12 - t.pitch * 0.7;
      steerWheel.rotation.z = Math.sin(time * 3.1) * 0.06;

      // Sync loose cargo meshes
      phys.cargo.forEach((item, i) => {
        const m = cargoMeshes[i];
        m.position.set(item.wx, item.wy, item.wz);
        m.rotation.set(item.aboard ? 0 : item.wRotX, 0, item.wRotZ);
      });
    },
  };
}
