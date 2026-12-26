import * as THREE from 'three';
import { ROAD_HALF_WIDTH, createRng } from './route.js';
import {
  makeFieldGroundTexture,
  makeMilestoneTexture,
  makeRoadBumpTexture,
  makeRoadTexture,
  makeShoulderTexture,
  makeSignboardTexture,
} from './textures.js';

export function buildWorld(scene, routeData) {
  const rd = routeData;
  const rng = createRng(rd.meta.id.length * 199 + rd.worldLen);
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const windUniform = { value: 0 };
  const chunks = [];
  const getChunk = (x) => {
    const CHUNK_LEN = 110;
    const idx = Math.floor((x + 60) / CHUNK_LEN);
    if (!chunks[idx]) {
      const g = new THREE.Group();
      g.userData.range = [idx * CHUNK_LEN - 60, (idx + 1) * CHUNK_LEN - 60];
      worldGroup.add(g);
      chunks[idx] = g;
    }
    return chunks[idx];
  };

  // --- 1. Sunlit UP Sky Dome ---
  const sunDir = new THREE.Vector3(0.42, 0.25, -0.87).normalize();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(320, 28, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uSun: { value: sunDir } },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSun;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, -0.1, 1.0);
          vec3 horizon = vec3(0.98, 0.86, 0.67);
          vec3 mid = vec3(0.68, 0.82, 0.94);
          vec3 zenith = vec3(0.28, 0.56, 0.86);
          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, h));
          col = mix(col, zenith, smoothstep(0.22, 0.85, h));
          float s = max(dot(normalize(vDir), uSun), 0.0);
          col += vec3(1.0, 0.78, 0.42) * (0.28 * pow(s, 7.0) + 0.65 * pow(s, 55.0));
          col += vec3(1.7, 1.4, 1.0) * exp(-pow((1.0 - s) * 900.0, 0.8));
          if (vDir.y < 0.0) col = mix(horizon, vec3(0.56, 0.49, 0.36), smoothstep(0.0, -0.15, vDir.y));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  sky.frustumCulled = false;
  worldGroup.add(sky);

  // --- 2. Long Gaav Ka Sadak (beech me lakeer dashed white center stripe) in 110m chunks ---
  const roadMat = new THREE.MeshStandardMaterial({
    map: makeRoadTexture(),
    bumpMap: makeRoadBumpTexture(),
    bumpScale: 0.032,
    roughness: 0.88,
    metalness: 0.04,
  });
  const shoulderTex = makeShoulderTexture();
  shoulderTex.repeat.set(16, 2.2);
  const shoulderMat = new THREE.MeshStandardMaterial({ map: shoulderTex, roughness: 0.96 });

  const X_MIN = -40;
  const X_MAX = rd.worldLen + 70;
  const CHUNK_LEN = 110;
  const SEG_LEN = 1.25;

  for (let cx0 = X_MIN; cx0 < X_MAX; cx0 += CHUNK_LEN) {
    const cx1 = Math.min(X_MAX, cx0 + CHUNK_LEN);
    const cg = getChunk(cx0 + 1);
    const nx = Math.ceil((cx1 - cx0) / SEG_LEN);
    const nzRoad = 4;

    const rPos = new Float32Array((nx + 1) * (nzRoad + 1) * 3);
    const rUV = new Float32Array((nx + 1) * (nzRoad + 1) * 2);
    const rIdx = [];

    for (let i = 0; i <= nx; i++) {
      const x = cx0 + (i / nx) * (cx1 - cx0);
      const ry = rd.getRoadHeight(x);
      for (let j = 0; j <= nzRoad; j++) {
        const v = j / nzRoad;
        const z = -ROAD_HALF_WIDTH + v * ROAD_HALF_WIDTH * 2;
        const crown = (1 - (z / ROAD_HALF_WIDTH) ** 2) * 0.04;
        const k = i * (nzRoad + 1) + j;
        rPos[k * 3] = x;
        rPos[k * 3 + 1] = ry + crown + 0.015;
        rPos[k * 3 + 2] = z;
        rUV[k * 2] = (x - X_MIN) / 8.0;
        rUV[k * 2 + 1] = v;
        if (i < nx && j < nzRoad) {
          const a = k;
          const b = k + (nzRoad + 1);
          rIdx.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    rg.setAttribute('uv', new THREE.BufferAttribute(rUV, 2));
    rg.setIndex(rIdx);
    rg.computeVertexNormals();
    const rm = new THREE.Mesh(rg, roadMat);
    rm.receiveShadow = true;
    cg.add(rm);

    // Dusty grass shoulders both sides
    for (const side of [-1, 1]) {
      const snz = 3;
      const sp = new Float32Array((nx + 1) * (snz + 1) * 3);
      const su = new Float32Array((nx + 1) * (snz + 1) * 2);
      const si = [];
      for (let i = 0; i <= nx; i++) {
        const x = cx0 + (i / nx) * (cx1 - cx0);
        for (let j = 0; j <= snz; j++) {
          const t = j / snz;
          const z = side * (ROAD_HALF_WIDTH + t * 3.3);
          const k = i * (snz + 1) + j;
          sp[k * 3] = x;
          sp[k * 3 + 1] = rd.getTerrainHeight(x, z);
          sp[k * 3 + 2] = z;
          su[k * 2] = (x - cx0) / 7;
          su[k * 2 + 1] = t;
          if (i < nx && j < snz) {
            const a = k;
            const b = k + (snz + 1);
            if (side > 0) si.push(a, a + 1, b, b, a + 1, b + 1);
            else si.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      }
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      sg.setAttribute('uv', new THREE.BufferAttribute(su, 2));
      sg.setIndex(si);
      sg.computeVertexNormals();
      const sm = new THREE.Mesh(sg, shoulderMat);
      sm.receiveShadow = true;
      cg.add(sm);
    }
  }

  // Far horizon plains following the camera/bus cleanly
  const horizonGeo = new THREE.PlaneGeometry(520, 260);
  horizonGeo.rotateX(-Math.PI / 2);
  const horizonMat = new THREE.MeshStandardMaterial({ color: 0x7e8a3c, roughness: 1 });
  const horizonBack = new THREE.Mesh(horizonGeo, horizonMat);
  const horizonFront = new THREE.Mesh(horizonGeo, horizonMat);
  worldGroup.add(horizonBack, horizonFront);

  // Wind sway helper
  function makeSwayMat(color, amp = 0.14, speed = 1.6) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uWindT = windUniform;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nuniform float uWindT;`)
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float wH = clamp(position.y, 0.0, 2.5);
          float ph = 0.0;
          #ifdef USE_INSTANCING
            ph = instanceMatrix[3].x * 0.42 + instanceMatrix[3].z * 0.34;
          #endif
          transformed.x += sin(uWindT * ${speed.toFixed(2)} + ph) * wH * wH * ${amp.toFixed(3)};`
        );
    };
    return m;
  }

  // Shared crop & verge geometries
  const fieldMats = {};
  for (const crop of ['sarso', 'gehu', 'ganna', 'dhaan', 'sabzi']) {
    const tex = makeFieldGroundTexture(crop);
    tex.repeat.set(3.2, 3.2);
    fieldMats[crop] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.96 });
  }
  const medhMat = new THREE.MeshStandardMaterial({ color: 0x8b6e45, roughness: 0.98 });
  const medhGeo = new THREE.BoxGeometry(0.9, 0.32, 24.4);

  const grassBladeGeo = (() => {
    const g = new THREE.BufferGeometry();
    const verts = [];
    const norms = [];
    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * Math.PI + (b % 2) * 0.25;
      const dx = Math.cos(a) * 0.17;
      const dz = Math.sin(a) * 0.17;
      const h = 0.36 + (b % 3) * 0.15;
      verts.push(-dx, 0, -dz, dx, 0, dz, 0.06 * dz, h, -0.06 * dx);
      norms.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
    return g;
  })();
  const vergeMat = makeSwayMat(0x608a2c, 0.16, 1.7);
  const reedGeo = new THREE.ConeGeometry(0.18, 1.1, 5, 1, true);
  reedGeo.translate(0, 0.54, 0);
  const reedMat = makeSwayMat(0xa0a356, 0.18, 1.4);

  const sarsoStemGeo = new THREE.CylinderGeometry(0.13, 0.32, 0.92, 5);
  sarsoStemGeo.translate(0, 0.44, 0);
  const sarsoHeadGeo = new THREE.DodecahedronGeometry(0.45, 0);
  sarsoHeadGeo.scale(1.4, 0.62, 1.4);
  sarsoHeadGeo.translate(0, 0.9, 0);
  const sarsoStemMat = makeSwayMat(0x3b6e24, 0.08, 1.5);
  const sarsoHeadMat = makeSwayMat(0xffffff, 0.09, 1.5);

  const gehuGeo = new THREE.CylinderGeometry(0.46, 0.3, 0.88, 5);
  gehuGeo.translate(0, 0.44, 0);
  const gehuMat = makeSwayMat(0xffffff, 0.13, 1.7);

  const gannaStalkGeo = new THREE.CylinderGeometry(0.08, 0.1, 2.35, 5);
  gannaStalkGeo.translate(0, 1.15, 0);
  const gannaTopGeo = new THREE.ConeGeometry(0.62, 0.92, 5);
  gannaTopGeo.translate(0, 2.25, 0);
  const gannaStalkMat = makeSwayMat(0x456e28, 0.06, 1.1);
  const gannaTopMat = makeSwayMat(0xffffff, 0.08, 1.1);

  const dhaanGeo = new THREE.ConeGeometry(0.54, 0.72, 5);
  dhaanGeo.translate(0, 0.34, 0);
  const dhaanMat = makeSwayMat(0xffffff, 0.11, 1.8);

  const sabziGeo = new THREE.IcosahedronGeometry(0.4, 0);
  sabziGeo.scale(1.25, 0.72, 1.25);
  sabziGeo.translate(0, 0.3, 0);
  const sabziMat = makeSwayMat(0xffffff, 0.05, 1.4);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.96 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6e24, roughness: 0.9 });
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 3.8, 6);
  trunkGeo.translate(0, 1.9, 0);
  const canopyGeo = new THREE.IcosahedronGeometry(2.15, 1);
  canopyGeo.scale(1.15, 0.85, 1.05);
  canopyGeo.translate(0, 4.6, 0);

  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  // --- 3. Populate Chunked Crop Fields, Grass Edges & Trees ---
  const plotLen = 24;
  const plotWid = 24;

  for (let cx0 = X_MIN; cx0 < X_MAX; cx0 += CHUNK_LEN) {
    const cx1 = Math.min(X_MAX, cx0 + CHUNK_LEN);
    const cg = getChunk(cx0 + 1);
    const grassSpots = [];
    const reedSpots = [];
    const cropSpots = { sarso: [], gehu: [], ganna: [], dhaan: [], sabzi: [] };
    const treeSpots = [];

    // Verge grass & reeds ("kinare kinare ghaas")
    for (let x = cx0; x < cx1; x += 0.95) {
      if (rd.isOnBridge(x)) continue;
      const sf = rd.stopFlatFactor(x);
      for (const side of [-1, 1]) {
        // Leave paved platform clear at bus stops on north side
        if (side < 0 && sf > 0.35) continue;
        const z = side * (ROAD_HALF_WIDTH + 0.16 + rng() * 2.4);
        grassSpots.push([x + (rng() - 0.5) * 0.6, rd.getTerrainHeight(x, z) - 0.03, z, 0.85 + rng() * 0.8, rng() * 6.28]);
        if (rng() < 0.24) {
          const rz = side * (ROAD_HALF_WIDTH + 1.65 + rng() * 1.4);
          reedSpots.push([x, rd.getTerrainHeight(x, rz) - 0.03, rz, 0.9 + rng() * 0.9, rng() * 6.28]);
        }
      }
    }

    // Farm plots (khet) on both sides
    for (const side of [-1, 1]) {
      for (let zBand = 0; zBand < 2; zBand++) {
        const zInner = side * (5.2 + zBand * plotWid);
        const zOuter = side * (5.2 + (zBand + 1) * plotWid);
        const zMin = Math.min(zInner, zOuter);
        const zMax = Math.max(zInner, zOuter);

        for (let px = Math.floor(cx0 / plotLen) * plotLen; px < cx1; px += plotLen) {
          if (px < cx0 - 0.1 || px >= cx1) continue;
          const xCenter = px + plotLen * 0.5;
          const zCenter = (zMin + zMax) * 0.5;
          if (rd.isOnBridge(xCenter)) continue;

          const crop = rd.getCropAt(xCenter, zCenter);
          const geo = new THREE.PlaneGeometry(plotLen + 0.2, plotWid + 0.2, 2, 1);
          geo.rotateX(-Math.PI / 2);
          const mesh = new THREE.Mesh(geo, fieldMats[crop]);
          mesh.position.set(xCenter, rd.getTerrainHeight(xCenter, zCenter), zCenter);
          mesh.receiveShadow = true;
          cg.add(mesh);

          if (zBand === 0) {
            const medh = new THREE.Mesh(medhGeo, medhMat);
            medh.position.set(px, rd.getTerrainHeight(px, zCenter) + 0.04, zCenter);
            cg.add(medh);
          }

          // Skip dense crops directly behind bus-stop platform
          const nearStop = side < 0 && zBand === 0 && rd.stopFlatFactor(xCenter) > 0.25;
          if (!nearStop) {
            const count = zBand === 0 ? (crop === 'ganna' ? 20 : 26) : 10;
            for (let c = 0; c < count; c++) {
              const fx = px + 1 + rng() * (plotLen - 2);
              const fz = zMin + 0.8 + rng() * (plotWid - 1.6);
              if (Math.abs(fz) < 5.6) continue;
              cropSpots[crop].push([fx, rd.getTerrainHeight(fx, fz), fz, 0.82 + rng() * 0.5, rng() * 6.28]);
            }
          }
        }
      }
    }

    // Trees along field edges
    for (let tx = cx0 + 6; tx < cx1; tx += 18 + rng() * 14) {
      if (rd.isOnBridge(tx) || rd.stopFlatFactor(tx) > 0.35) continue;
      const tz = -11 - rng() * 20;
      treeSpots.push([tx, rd.getTerrainHeight(tx, tz), tz, 0.82 + rng() * 0.5]);
      if (rng() < 0.26) {
        const zs = 15 + rng() * 16;
        treeSpots.push([tx + 5, rd.getTerrainHeight(tx + 5, zs), zs, 0.78 + rng() * 0.42]);
      }
    }

    // Build instanced meshes for this chunk
    const addInst = (spots, geo, mat, tint = null) => {
      if (!spots.length) return;
      const m = new THREE.InstancedMesh(geo, mat, spots.length);
      spots.forEach(([x, y, z, s, ry = 0], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, ry, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
        if (tint) {
          tmpCol.setHex(tint[i % tint.length]);
          m.setColorAt(i, tmpCol);
        }
      });
      if (tint) m.instanceColor.needsUpdate = true;
      cg.add(m);
    };

    addInst(grassSpots, grassBladeGeo, vergeMat);
    addInst(reedSpots, reedGeo, reedMat);
    addInst(cropSpots.sarso, sarsoStemGeo, sarsoStemMat);
    addInst(cropSpots.sarso, sarsoHeadGeo, sarsoHeadMat, [0xf6cf26, 0xffdc33, 0xe8ba15]);
    addInst(cropSpots.gehu, gehuGeo, gehuMat, [0xc2bd3e, 0xd4c244, 0xa8b535]);
    addInst(cropSpots.ganna, gannaStalkGeo, gannaStalkMat);
    addInst(cropSpots.ganna, gannaTopGeo, gannaTopMat, [0x2e6b21, 0x3f7f29, 0x558d2d]);
    addInst(cropSpots.dhaan, dhaanGeo, dhaanMat, [0x4c9e2e, 0x5cb338, 0x3c8a2a]);
    addInst(cropSpots.sabzi, sabziGeo, sabziMat, [0x3d7327, 0x4f8430, 0x2f5f20]);

    if (treeSpots.length) {
      const tr = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
      const ca = new THREE.InstancedMesh(canopyGeo, leafMat, treeSpots.length);
      treeSpots.forEach(([x, y, z, s], i) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, rng() * 6.28, 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        tr.setMatrixAt(i, dummy.matrix);
        ca.setMatrixAt(i, dummy.matrix);
        tmpCol.setHex([0x3b6e24, 0x4b7d2c, 0x2f5e1e, 0x5c8428][i % 4]);
        ca.setColorAt(i, tmpCol);
      });
      ca.instanceColor.needsUpdate = true;
      cg.add(tr, ca);
    }

    // Power poles & wires per chunk
    const elecMat = new THREE.MeshStandardMaterial({ color: 0x8b867d, roughness: 0.9 });
    const poleXs = [];
    for (let px = cx0 + 8; px < cx1; px += 30) {
      if (rd.isOnBridge(px) || rd.stopFlatFactor(px) > 0.35) continue;
      poleXs.push(px);
      const z = -6.8;
      const gy = rd.getTerrainHeight(px, z);
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 6.2, 0.2), elecMat);
      pole.position.set(px, gy + 3.0, z);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.6), elecMat);
      bar.position.set(px, gy + 5.6, z);
      cg.add(pole, bar);
    }
    const wv = [];
    for (let i = 0; i < poleXs.length - 1; i++) {
      const x0 = poleXs[i];
      const x1 = poleXs[i + 1];
      const y0 = rd.getTerrainHeight(x0, -6.8) + 5.6;
      const y1 = rd.getTerrainHeight(x1, -6.8) + 5.6;
      for (const wz of [-7.4, -6.8, -6.2]) {
        for (let s = 0; s < 8; s++) {
          const t0 = s / 8;
          const t1 = (s + 1) / 8;
          wv.push(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0 - 0.95 * t0 * (1 - t0), wz, x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1 - 0.95 * t1 * (1 - t1), wz);
        }
      }
    }
    if (wv.length) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(wv, 3));
      cg.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x22201d })));
    }
  }

  // --- 4. River Bridge (if this route crosses Saryu/Ghaghra/Gomti) ---
  if (rd.meta.hasBridge) {
    const cg = getChunk(rd.bridgeCenterX);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(rd.bridgeHalfLen * 2.5, 160).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x3a7ca5, roughness: 0.2, metalness: 0.35 })
    );
    water.position.set(rd.bridgeCenterX, -0.65, 0);
    cg.add(water);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.7 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd1492f, roughness: 0.65 });
    for (let x = rd.bridgeCenterX - rd.bridgeHalfLen; x <= rd.bridgeCenterX + rd.bridgeHalfLen; x += 3.0) {
      const y = rd.getRoadHeight(x);
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.24), Math.round(x) % 2 ? railMat : stripeMat);
        post.position.set(x, y + 0.45, s * (ROAD_HALF_WIDTH + 0.35));
        cg.add(post);
      }
    }
    for (const s of [-1, 1]) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(rd.bridgeHalfLen * 2, 0.16, 0.18), railMat);
      top.position.set(rd.bridgeCenterX, 3.45, s * (ROAD_HALF_WIDTH + 0.35));
      cg.add(top);
    }
  }

  // --- 5. UP Milestones every 20 km ---
  const stoneGeo = new THREE.BoxGeometry(0.66, 0.98, 0.3);
  for (let km = 20; km < rd.realKmTotal; km += 20) {
    const x = rd.kmToWorld(km);
    if (rd.isOnBridge(x) || rd.stopFlatFactor(x) > 0.35) continue;
    const rem = rd.realKmTotal - km;
    const mat = new THREE.MeshStandardMaterial({
      map: makeMilestoneTexture('लखनऊ', 'Lucknow', `${rem} KM`),
      roughness: 0.8,
    });
    const stone = new THREE.Mesh(stoneGeo, mat);
    const z = -ROAD_HALF_WIDTH - 0.8;
    stone.position.set(x, rd.getTerrainHeight(x, z) + 0.45, z);
    getChunk(x).add(stone);
  }

  // --- 6. Brick Kiln Chimneys (eent bhatta) along the plains ---
  const chimneyTops = [];
  for (const frac of [0.22, 0.56, 0.82]) {
    const bx = rd.worldLen * frac;
    const bz = -36;
    const by = rd.getTerrainHeight(bx, bz);
    const ch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 2.2, 22, 12),
      new THREE.MeshStandardMaterial({ color: 0xa64b2e, roughness: 0.95 })
    );
    ch.position.set(bx, by + 10.5, bz);
    getChunk(bx).add(ch);
    chimneyTops.push(new THREE.Vector3(bx, by + 21.5, bz));
  }

  // --- 7. DETAILED PASSENGER BUS STOPS with Receiver, Waiting Passengers, Chai Tapri & Diesel Drum! ---
  const stopEntities = [];
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xbbb4a6, roughness: 0.92 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x383e42, roughness: 0.65, metalness: 0.4 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f6a44, roughness: 0.6 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.9 });
  const khakiMat = new THREE.MeshStandardMaterial({ color: 0x9b895c, roughness: 0.88 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x1e3854, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8f6240, roughness: 0.88 });

  const makeRing = (color) => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.05, 24),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  };

  for (const st of rd.stops) {
    const cg = getChunk(st.x);
    const baseY = rd.getRoadHeight(st.x);
    const stopGroup = new THREE.Group();
    stopGroup.position.set(st.x, baseY, 0);

    // Concrete waiting platform on north side (-Z)
    const plat = new THREE.Mesh(new THREE.BoxGeometry(19, 0.24, 6.2), concreteMat);
    plat.position.set(0, 0.02, -5.6);
    plat.receiveShadow = true;
    stopGroup.add(plat);

    // Yellow curb stripe along bus bay
    const curb = new THREE.Mesh(new THREE.BoxGeometry(19, 0.26, 0.28), new THREE.MeshStandardMaterial({ color: 0xf2bf19 }));
    curb.position.set(0, 0.03, -2.6);
    stopGroup.add(curb);

    // Painted Bus Shelter
    const shelter = new THREE.Group();
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.7, 0.24), new THREE.MeshStandardMaterial({ color: 0xeae1cd, roughness: 0.9 }));
    backWall.position.set(0, 1.45, -7.8);
    shelter.add(backWall);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.18, 3.3), roofMat);
    roof.position.set(0, 2.95, -6.4);
    roof.rotation.x = 0.08;
    shelter.add(roof);
    for (const px of [-3.3, 3.3]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), steelMat);
      p.position.set(px, 1.45, -5.1);
      shelter.add(p);
    }
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 1.1, 0.12),
      new THREE.MeshStandardMaterial({
        map: makeSignboardTexture(
          st.hindi,
          st.name.toUpperCase(),
          `${st.km} KM · ${st.isGoal ? 'LUCKNOW TERMINAL' : 'RECEIVER: ' + st.receiver.toUpperCase()}`,
          st.isGoal ? '#8c4b1e' : '#0f6a44'
        ),
        roughness: 0.55,
      })
    );
    board.position.set(0, 3.45, -4.9);
    shelter.add(board);

    // Waiting bench
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.6), woodMat);
    bench.position.set(0, 0.58, -6.9);
    shelter.add(bench);
    stopGroup.add(shelter);

    // --- STOP RECEIVER / STATIONMASTER NPC ---
    const receiver = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.64, 0.44), khakiMat);
    rBody.position.y = 1.16;
    const rLegs = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.34), new THREE.MeshStandardMaterial({ color: 0x3f3c33 }));
    rLegs.position.y = 0.44;
    const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), skinMat);
    rHead.position.y = 1.66;
    const rCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.11, 10), capMat);
    rCap.position.y = 1.82;
    const rArm = new THREE.Group();
    rArm.position.set(0, 1.38, 0.28);
    const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.13), khakiMat);
    rSleeve.position.y = -0.24;
    const clipboard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.04), new THREE.MeshStandardMaterial({ color: 0xd9c28a }));
    clipboard.position.set(0.16, -0.45, 0);
    rArm.add(rSleeve, clipboard);
    receiver.add(rBody, rLegs, rHead, rCap, rArm);
    receiver.position.set(-1.4, 0.14, -3.55);
    stopGroup.add(receiver);

    const recRing = makeRing(0xffd233);
    recRing.position.set(-1.4, 0.16, -3.55);
    stopGroup.add(recRing);

    // --- Waiting Passengers ---
    const passColors = [0xe86c3a, 0x2f80ed, 0x27ae60, 0xd6336c, 0xf2c94c, 0x8e44ad];
    const passMeshes = [];
    const waitN = Math.min(6, st.waiting);
    for (let i = 0; i < waitN; i++) {
      const pg = new THREE.Group();
      const t = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.62, 0.38),
        new THREE.MeshStandardMaterial({ color: passColors[i % passColors.length], roughness: 0.9 })
      );
      t.position.y = 1.1;
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.3), new THREE.MeshStandardMaterial({ color: 0x383633 }));
      l.position.y = 0.4;
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), skinMat);
      h.position.y = 1.56;
      pg.add(t, l, h);
      pg.position.set(0.4 + i * 0.85, 0.14, -4.4 + (i % 2) * 0.65);
      stopGroup.add(pg);
      passMeshes.push(pg);
    }

    // --- Roadside Chai Tapri ---
    let chaiPos = null;
    let chaiRing = null;
    if (st.hasChai) {
      const chai = new THREE.Group();
      const cRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 2.4), new THREE.MeshStandardMaterial({ color: 0xb83c18 }));
      cRoof.position.y = 2.35;
      chai.add(cRoof);
      for (const px of [-1.4, 1.4]) {
        for (const pz of [-1.0, 1.0]) {
          const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.35, 6), woodMat);
          pp.position.set(px, 1.18, pz);
          chai.add(pp);
        }
      }
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.7), woodMat);
      counter.position.set(0, 0.55, 0.4);
      chai.add(counter);
      const cBoard = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.65, 0.08),
        new THREE.MeshStandardMaterial({ map: makeSignboardTexture('शर्मा चाय', 'CHAI TAPRI', 'CUTTING CHAI', '#b83c18') })
      );
      cBoard.position.set(0, 2.75, 1.1);
      chai.add(cBoard);
      chai.position.set(-6.4, 0.14, -5.6);
      stopGroup.add(chai);

      chaiRing = makeRing(0xff8c2b);
      chaiRing.position.set(-6.4, 0.16, -3.55);
      stopGroup.add(chaiRing);
      chaiPos = new THREE.Vector3(st.x - 6.4, baseY + 0.14, -3.55);
    }

    // --- Diesel Drum / Pump ---
    let fuelPos = null;
    let fuelRing = null;
    if (st.hasFuel) {
      const pump = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.75, 0.75), new THREE.MeshStandardMaterial({ color: 0xd12c24, roughness: 0.4 }));
      base.position.y = 0.95;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.28, 0.8), new THREE.MeshStandardMaterial({ color: 0xf2bf19 }));
      cap.position.y = 1.92;
      pump.add(base, cap);
      pump.position.set(6.8, 0.14, -4.5);
      stopGroup.add(pump);

      fuelRing = makeRing(0xff3b2f);
      fuelRing.position.set(6.8, 0.16, -3.3);
      stopGroup.add(fuelRing);
      fuelPos = new THREE.Vector3(st.x + 6.8, baseY + 0.14, -3.3);
    }

    // Grand Arch for Basti Start & Lucknow Goal (placed clear of bus stop platform & camera sightline!)
    if (st.idx === 0 || st.isGoal) {
      const mMain = new THREE.MeshStandardMaterial({ color: st.isGoal ? 0xe8d5b0 : 0x0f6a44, roughness: 0.75 });
      const archX = st.isGoal ? 10 : -13;
      const archSpan = ROAD_HALF_WIDTH + 4.6;
      for (const s of [-1, 1]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(1.0, 6.4, 0.95), mMain);
        pil.position.set(archX, 3.2, s * archSpan);
        stopGroup.add(pil);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.4, archSpan * 2 + 1), mMain);
      beam.position.set(archX, 6.2, 0);
      stopGroup.add(beam);
      const bSign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 1.7),
        new THREE.MeshStandardMaterial({
          map: makeSignboardTexture(
            st.isGoal ? 'लखनऊ' : 'ज़िला बस्ती',
            st.isGoal ? 'LUCKNOW · GOAL' : 'BASTI · START',
            st.isGoal ? 'WELL DONE ANAND · UP 51' : 'ANAND BUS SEVA · UP 51',
            st.isGoal ? '#8c4b1e' : '#0f6a44'
          ),
        })
      );
      bSign.position.set(archX - 0.5, 6.2, 0);
      bSign.rotation.y = -Math.PI / 2;
      stopGroup.add(bSign);
      const bSign2 = bSign.clone();
      bSign2.position.x = archX + 0.5;
      bSign2.rotation.y = Math.PI / 2;
      stopGroup.add(bSign2);
    }

    cg.add(stopGroup);
    stopEntities.push({
      stop: st,
      receiverPos: new THREE.Vector3(st.x - 1.4, baseY + 0.14, -3.55),
      fuelPos,
      chaiPos,
      recArm: rArm,
      recRing,
      fuelRing,
      chaiRing,
      passMeshes,
    });
  }

  // --- 8. Roadside Bonus Diesel Jerrycans ---
  const canMeshes = rd.canXs.map((x) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.64, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xd92b2b, roughness: 0.36, emissive: 0x3b0808 })
    );
    body.position.y = 0.32;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: 0xffc824 }));
    band.position.y = 0.35;
    g.add(body, band);
    g.scale.setScalar(1.38);
    const baseY = rd.getRoadHeight(x) + 0.2;
    g.position.set(x, baseY, 0.3);
    getChunk(x).add(g);
    return { g, x, baseY };
  });

  return {
    worldGroup,
    chimneyTops,
    stopEntities,
    dispose() {
      scene.remove(worldGroup);
    },
    update(time, focusX, cansState, busPos) {
      windUniform.value = time;
      horizonBack.position.set(focusX, -0.5, -150);
      horizonFront.position.set(focusX, -0.5, 150);

      // Cull chunks outside view radius for rock-solid 60 FPS across 1.8km!
      for (const ch of chunks) {
        if (!ch) continue;
        const [x0, x1] = ch.userData.range;
        ch.visible = focusX > x0 - 115 && focusX < x1 + 145;
      }

      // Stop receiver wave animation & marker visibility
      for (const se of stopEntities) {
        if (Math.abs(se.stop.x - focusX) > 90) continue;
        se.recArm.rotation.x = se.stop.served ? 0 : Math.sin(time * 6.5) * 0.45 - 0.6;
        se.recRing.visible = !se.stop.served;
        if (se.fuelRing) se.fuelRing.visible = !se.stop.fuelUsed;
        if (se.chaiRing) se.chaiRing.visible = !se.stop.chaiUsed;
        se.passMeshes.forEach((m) => (m.visible = !se.stop.served));
      }

      // Bonus jerrycan bob/pickup
      cansState.forEach((st, i) => {
        const cm = canMeshes[i];
        if (!cm) return;
        if (!st.got) {
          cm.g.visible = true;
          cm.g.position.set(cm.x, cm.baseY + Math.sin(time * 3 + i) * 0.09, 0.3);
          cm.g.rotation.y = time * 1.3 + i;
        } else if (st.anim >= 0 && st.anim < 1) {
          const t = st.anim;
          cm.g.position.set(
            cm.x + (busPos.x - cm.x) * t,
            cm.baseY + (busPos.y - cm.baseY) * t + Math.sin(t * Math.PI) * 1.8,
            0.3 * (1 - t)
          );
          cm.g.scale.setScalar(1.38 * (1 - t * 0.5));
        } else {
          cm.g.visible = false;
        }
      });
    },
  };
}
