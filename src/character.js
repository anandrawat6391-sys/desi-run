import * as THREE from 'three';

// Walkable articulated 3D character: Driver ANAND (ivory kurta, red gamcha, swinging limbs!)
export function buildCharacter(scene) {
  const root = new THREE.Group();
  root.visible = false;

  const skinMat = new THREE.MeshStandardMaterial({ color: 0x9b6b45, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.9 });
  const kurtaMat = new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.86 });
  const gamchaMat = new THREE.MeshStandardMaterial({ color: 0xc93122, roughness: 0.88 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x303842, roughness: 0.92 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.9 });

  // Soft ground shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 16),
    new THREE.MeshBasicMaterial({ color: 0x11100c, transparent: true, opacity: 0.34, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  // Hip pivot for legs
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.position.set(0, 0.82, -0.11);
  legR.position.set(0, 0.82, 0.11);
  for (const leg of [legL, legR]) {
    const calf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), pantsMat);
    calf.position.y = -0.36;
    calf.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.16), shoeMat);
    shoe.position.set(0.04, -0.76, 0);
    leg.add(calf, shoe);
    root.add(leg);
  }

  // Torso (ivory kurta + saffron/red UP gamcha across shoulders)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.42), kurtaMat);
  torso.position.y = 1.13;
  torso.castShadow = true;
  root.add(torso);

  const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.46), gamchaMat);
  gamcha.position.y = 1.42;
  root.add(gamcha);

  const gamchaTail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.08), gamchaMat);
  gamchaTail.position.set(0.16, 1.16, 0.16);
  root.add(gamchaTail);

  // Arms
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(0, 1.38, -0.28);
  armR.position.set(0, 1.38, 0.28);
  for (const arm of [armL, armR]) {
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.13), kurtaMat);
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), skinMat);
    hand.position.y = -0.58;
    arm.add(sleeve, hand);
    root.add(arm);
  }

  // Head + hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hair.position.y = 1.68;
  root.add(head, hair);

  scene.add(root);

  const pos = new THREE.Vector3();
  let yaw = 0;
  let phase = 0;
  let moving = false;

  return {
    root,
    pos,
    get yaw() {
      return yaw;
    },
    get moving() {
      return moving;
    },
    spawn(x, y, z, faceYaw = -Math.PI / 2) {
      pos.set(x, y, z);
      yaw = faceYaw;
      phase = 0;
      root.position.copy(pos);
      root.rotation.set(0, yaw, 0);
      root.visible = true;
    },
    hide() {
      root.visible = false;
      moving = false;
    },
    update(dt, inputX, inputZ, phys, onFootstep) {
      if (!root.visible) return;
      const rd = phys.routeData;
      const len = Math.hypot(inputX, inputZ);
      moving = len > 0.05;

      const speed = 4.6;
      if (moving) {
        const dx = (inputX / len) * speed * dt;
        const dz = (inputZ / len) * speed * dt;
        const nx = Math.max(phys.bus.x - 28, Math.min(phys.bus.x + 28, pos.x + dx));
        const nz = Math.max(-22, Math.min(22, pos.z + dz));

        // Soft collision around the solid bus body so Anand walks around it naturally
        const b = phys.bus;
        const inBusX = Math.abs(nx - b.x) < 3.95;
        const inBusZ = Math.abs(nz) < 1.32;
        if (!(inBusX && inBusZ)) {
          pos.x = nx;
          pos.z = nz;
        } else if (!inBusX) {
          pos.x = nx;
        } else if (Math.abs(pos.z) >= 1.3) {
          pos.x = nx;
        }

        const targetYaw = Math.atan2(-dz, dx);
        let diff = targetYaw - yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        yaw += diff * Math.min(1, dt * 12);

        const prevStep = Math.floor(phase / Math.PI);
        phase += dt * 9.5;
        if (Math.floor(phase / Math.PI) !== prevStep) onFootstep?.();
      } else {
        phase *= Math.exp(-dt * 10);
      }

      pos.y = rd.getTerrainHeight(pos.x, pos.z);
      root.position.copy(pos);
      root.rotation.set(0, yaw, 0);

      // Articulated walk swing
      const swing = moving ? Math.sin(phase) * 0.65 : 0;
      legL.rotation.z = swing;
      legR.rotation.z = -swing;
      armL.rotation.z = -swing * 0.75;
      armR.rotation.z = swing * 0.75;
      torso.position.y = 1.13 + (moving ? Math.abs(Math.sin(phase)) * 0.04 : 0);
    },
  };
}
