import * as THREE from 'three';
import { makeDustTexture } from './textures.js';

export function buildParticles(scene) {
  const MAX = 180;
  const tex = makeDustTexture();
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.72, color: 0xdcc49a }),
    MAX
  );
  mesh.frustumCulled = false;
  scene.add(mesh);

  const parts = Array.from({ length: MAX }, () => ({
    life: 0,
    age: 0,
    x: 0,
    y: -99,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    size: 0.4,
    grow: 0.6,
  }));
  let cursor = 0;
  let smokeTimer = 0;
  const dummy = new THREE.Object3D();

  const spawn = (x, y, z, vx, vy, vz, size, grow, life) => {
    const p = parts[cursor];
    cursor = (cursor + 1) % MAX;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.size = size;
    p.grow = grow;
    p.life = life;
    p.age = 0;
  };

  return {
    emit(phys, chimneyTops, dt, gas) {
      const b = phys.bus;
      const rear = b.wheels[0];
      const speed = Math.abs(b.vx);

      if (phys.state.mode === 'drive' && rear.pen > 0 && speed > 0.7) {
        const rate = Math.min(20, speed * 2.2);
        if (Math.random() < rate * dt) {
          const z = (Math.random() < 0.5 ? -1.0 : 1.0) + (Math.random() - 0.5) * 0.2;
          spawn(rear.wx - 0.35, rear.wy - 0.28, z, -0.5 - Math.random() * 1.1, 0.35 + Math.random() * 0.55, (Math.random() - 0.5) * 0.35, 0.38 + Math.random() * 0.25, 0.85, 0.85 + Math.random() * 0.6);
        }
      }

      if (phys.state.mode === 'drive' && gas > 0 && Math.random() < 7 * dt) {
        spawn(b.x - 3.8, b.y - 0.55, -0.85, -1.2, 0.45 + Math.random() * 0.3, 0, 0.24, 0.52, 0.65);
      }

      smokeTimer += dt;
      if (smokeTimer > 0.4 && chimneyTops?.length) {
        smokeTimer = 0;
        for (const top of chimneyTops) {
          if (Math.abs(top.x - b.x) < 120) {
            spawn(top.x, top.y, top.z, 0.8 + Math.random() * 0.4, 1.4 + Math.random() * 0.5, (Math.random() - 0.5) * 0.3, 1.4, 1.6, 4.0);
          }
        }
      }
    },
    update(dt, camera) {
      for (let i = 0; i < MAX; i++) {
        const p = parts[i];
        if (p.life <= 0) {
          dummy.position.set(0, -99, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        p.age += dt;
        if (p.age >= p.life) {
          p.life = 0;
          continue;
        }
        const drag = Math.exp(-dt * 1.4);
        p.vx *= drag;
        p.vy = p.vy * drag + 0.1 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const r = p.age / p.life;
        const sc = (p.size + p.grow * p.age) * (1 - r * 0.38);
        dummy.position.set(p.x, p.y, p.z);
        dummy.quaternion.copy(camera.quaternion);
        dummy.scale.setScalar(Math.max(0.01, sc * (1 - r * 0.42)));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    clear() {
      for (const p of parts) {
        p.life = 0;
        p.y = -99;
      }
    },
  };
}
