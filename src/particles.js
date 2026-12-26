import * as THREE from 'three';
import { makeDustTexture } from './textures.js';

export function buildParticles(scene, chimneyTops = []) {
  const MAX = 220;
  const tex = makeDustTexture();
  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
    color: 0xdcc49a,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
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

  const dummy = new THREE.Object3D();
  let smokeTimer = 0;

  return {
    emitFromTruck(phys, dt, gas) {
      const t = phys.truck;
      const rear = t.wheels[0];
      const speed = Math.abs(t.vx);

      // Road dust kicked up behind rear tyres
      if (rear.pen > 0 && (speed > 0.6 || gas > 0)) {
        const rate = Math.min(26, speed * 2.2 + Math.abs(rear.slip) * 4.5);
        if (Math.random() < rate * dt) {
          const z = (Math.random() < 0.5 ? -0.88 : 0.88) + (Math.random() - 0.5) * 0.25;
          spawn(
            rear.wx - 0.25,
            rear.wy - 0.25,
            z,
            -0.6 - Math.random() * 1.1,
            0.35 + Math.random() * 0.65,
            (Math.random() - 0.5) * 0.4,
            0.32 + Math.random() * 0.25,
            0.85,
            0.85 + Math.random() * 0.7
          );
        }
      }

      // Faint dark diesel exhaust puff under throttle
      if (gas > 0 && Math.random() < 9 * dt) {
        const c = Math.cos(t.pitch);
        const s = Math.sin(t.pitch);
        const ex = t.x + (-2.4) * c;
        const ey = t.y + (-2.4) * s - 0.3;
        spawn(ex, ey, -0.62, -1.2, 0.5 + Math.random() * 0.4, (Math.random() - 0.5) * 0.2, 0.2, 0.48, 0.65);
      }

      // Distant brick kiln chimney smoke
      smokeTimer += dt;
      if (smokeTimer > 0.35 && chimneyTops.length) {
        smokeTimer = 0;
        for (const top of chimneyTops) {
          spawn(
            top.x,
            top.y,
            top.z,
            0.9 + Math.random() * 0.4,
            1.4 + Math.random() * 0.6,
            (Math.random() - 0.5) * 0.3,
            1.4,
            1.6,
            4.2
          );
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
        p.vy = p.vy * drag + 0.12 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const r = p.age / p.life;
        const sc = (p.size + p.grow * p.age) * (1 - r * 0.35);
        dummy.position.set(p.x, p.y, p.z);
        dummy.quaternion.copy(camera.quaternion);
        dummy.scale.setScalar(Math.max(0.01, sc * (1 - r * 0.45)));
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
