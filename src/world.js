import * as THREE from 'three';
import {
  BRIDGE_CENTER_X,
  BRIDGE_HALF_LEN,
  CAN_XS,
  FINISH_X,
  MILESTONES,
  REAL_KM_TOTAL,
  ROAD_HALF_WIDTH,
  createRng,
  getCropAt,
  getRoadHeight,
  getTerrainHeight,
  isOnBridge,
  worldToKm,
} from './route.js';
import {
  makeFieldGroundTexture,
  makeMilestoneTexture,
  makeRoadBumpTexture,
  makeRoadTexture,
  makeShoulderTexture,
  makeSignboardTexture,
} from './textures.js';

export function buildWorld(scene) {
  const rng = createRng(702026);
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const windUniform = { value: 0 };

  // --- 1. Sunlit UP Winter-Morning Sky Dome ---
  const sunDir = new THREE.Vector3(0.42, 0.24, -0.87).normalize();
  const skyGeo = new THREE.SphereGeometry(280, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSun: { value: sunDir },
    },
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
        vec3 horizon = vec3(0.98, 0.85, 0.66);
        vec3 mid = vec3(0.68, 0.82, 0.94);
        vec3 zenith = vec3(0.28, 0.56, 0.86);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, h));
        col = mix(col, zenith, smoothstep(0.22, 0.85, h));
        float s = max(dot(normalize(vDir), uSun), 0.0);
        col += vec3(1.0, 0.78, 0.42) * (0.28 * pow(s, 7.0) + 0.65 * pow(s, 55.0));
        col += vec3(1.8, 1.5, 1.1) * exp(-pow((1.0 - s) * 900.0, 0.8));
        // Subtle warm ground bounce below horizon
        if (vDir.y < 0.0) {
          col = mix(horizon, vec3(0.56, 0.49, 0.36), smoothstep(0.0, -0.15, vDir.y));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  // --- 2. The Gaav Ka Sadak (tar road with faded white center stripe "beech me lakeer") ---
  const X_MIN = -40;
  const X_MAX = FINISH_X + 70;
  const SEG_LEN = 0.75;
  const nx = Math.ceil((X_MAX - X_MIN) / SEG_LEN);
  const nzRoad = 6;
  const roadPos = new Float32Array((nx + 1) * (nzRoad + 1) * 3);
  const roadUV = new Float32Array((nx + 1) * (nzRoad + 1) * 2);
  const roadIdx = [];

  for (let i = 0; i <= nx; i++) {
    const x = X_MIN + (i / nx) * (X_MAX - X_MIN);
    const ry = getRoadHeight(x);
    for (let j = 0; j <= nzRoad; j++) {
      const v = j / nzRoad;
      const z = -ROAD_HALF_WIDTH + v * ROAD_HALF_WIDTH * 2;
      const crown = (1 - (z / ROAD_HALF_WIDTH) ** 2) * 0.045;
      const k = i * (nzRoad + 1) + j;
      roadPos[k * 3] = x;
      roadPos[k * 3 + 1] = ry + crown + 0.015;
      roadPos[k * 3 + 2] = z;
      // U runs along length (~8 m per dash cycle), V runs across width (center stripe at v = 0.5)
      roadUV[k * 2] = (x - X_MIN) / 7.8;
      roadUV[k * 2 + 1] = v;
      if (i < nx && j < nzRoad) {
        const a = k;
        const b = k + (nzRoad + 1);
        roadIdx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.BufferAttribute(roadPos, 3));
  roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUV, 2));
  roadGeo.setIndex(roadIdx);
  roadGeo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    map: makeRoadTexture(),
    bumpMap: makeRoadBumpTexture(),
    bumpScale: 0.035,
    roughness: 0.88,
    metalness: 0.04,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  worldGroup.add(roadMesh);

  // --- 3. Dusty/Grassy Shoulders & Farmland Ground with Distinct Crop Plots ---
  const shoulderTex = makeShoulderTexture();
  shoulderTex.repeat.set(95, 2.2);
  const shoulderMat = new THREE.MeshStandardMaterial({
    map: shoulderTex,
    roughness: 0.96,
    metalness: 0,
  });

  // Build sloped earthen shoulders on both sides (z from ±ROAD_HALF_WIDTH to ±5.0)
  for (const side of [-1, 1]) {
    const snz = 4;
    const sp = new Float32Array((nx + 1) * (snz + 1) * 3);
    const su = new Float32Array((nx + 1) * (snz + 1) * 2);
    const si = [];
    for (let i = 0; i <= nx; i++) {
      const x = X_MIN + (i / nx) * (X_MAX - X_MIN);
      for (let j = 0; j <= snz; j++) {
        const t = j / snz;
        const z = side * (ROAD_HALF_WIDTH + t * 3.1);
        const y = getTerrainHeight(x, z);
        const k = i * (snz + 1) + j;
        sp[k * 3] = x;
        sp[k * 3 + 1] = y;
        sp[k * 3 + 2] = z;
        su[k * 2] = (x - X_MIN) / 6;
        su[k * 2 + 1] = t;
        if (i < nx && j < snz) {
          const a = k;
          const b = k + (snz + 1);
          if (side > 0) si.push(a, a + 1, b, b, a + 1, b + 1);
          else si.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(su, 2));
    g.setIndex(si);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, shoulderMat);
    m.receiveShadow = true;
    worldGroup.add(m);
  }

  // Distinct ground texture material per crop type
  const fieldMats = {};
  for (const crop of ['sarso', 'gehu', 'ganna', 'dhaan', 'sabzi']) {
    const tex = makeFieldGroundTexture(crop);
    tex.repeat.set(3.2, 3.2);
    fieldMats[crop] = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.96,
      metalness: 0,
    });
  }

  // Build tiled farm plots (khet) on both sides (north z < 0 and south z > 0)
  const plotLen = 22;
  const plotWidth = 24;
  const medhMat = new THREE.MeshStandardMaterial({ color: 0x8b6e45, roughness: 0.98 });
  const medhGeo = new THREE.BoxGeometry(0.95, 0.34, plotWidth + 0.4);
  const medhInstData = [];

  // Lists of instanced crop positions by type
  const cropSpots = {
    sarso: [],
    gehu: [],
    ganna: [],
    dhaan: [],
    sabzi: [],
  };

  for (const side of [-1, 1]) {
    const sideOffset = side < 0 ? 5 : 14;
    for (let zBand = 0; zBand < 3; zBand++) {
      const zInner = side * (4.7 + zBand * plotWidth);
      const zOuter = side * (4.7 + (zBand + 1) * plotWidth);
      const zMin = Math.min(zInner, zOuter);
      const zMax = Math.max(zInner, zOuter);

      for (let xStart = -38; xStart < FINISH_X + 58; xStart += plotLen) {
        const xCenter = xStart + plotLen * 0.5;
        const zCenter = (zMin + zMax) * 0.5;

        // Skip water channel under Saryu bridge
        if (Math.abs(xCenter - BRIDGE_CENTER_X) < BRIDGE_HALF_LEN + 2 && zBand <= 2) {
          continue;
        }

        const crop = getCropAt(xCenter, zCenter);
        const geo = new THREE.PlaneGeometry(plotLen + 0.25, plotWidth + 0.25, 4, 2);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        for (let k = 0; k < pos.count; k++) {
          const px = xCenter + pos.getX(k);
          const pz = zCenter + pos.getZ(k);
          pos.setY(k, getTerrainHeight(px, pz));
        }
        geo.computeVertexNormals();
        const plotMesh = new THREE.Mesh(geo, fieldMats[crop]);
        plotMesh.position.set(xCenter, 0, zCenter);
        plotMesh.receiveShadow = true;
        worldGroup.add(plotMesh);

        // Earthen medh divider on leading plots
        if (zBand <= 1) {
          medhInstData.push([xStart, getTerrainHeight(xStart, zCenter) + 0.05, zCenter]);
        }

        // Populate 3D swaying crops on the nearest two bands on both sides
        if (zBand <= 1 && xCenter > -26 && xCenter < FINISH_X + 42) {
          const nearFactor = zBand === 0 ? 1.0 : 0.42;
          const countBase =
            crop === 'ganna' ? 32 :
            crop === 'sarso' ? 42 :
            crop === 'gehu' ? 46 :
            crop === 'dhaan' ? 38 : 26;
          const n = Math.floor(countBase * nearFactor);

          for (let c = 0; c < n; c++) {
            const cx = xStart + 1.0 + rng() * (plotLen - 2.0);
            const cz = zMin + 0.7 + rng() * (plotWidth - 1.4);
            // Leave room near roadside houses / milestones
            if (Math.abs(cz) < 5.0) continue;
            if (Math.abs(cx - BRIDGE_CENTER_X) < BRIDGE_HALF_LEN + 1.5) continue;
            cropSpots[crop].push([cx, getTerrainHeight(cx, cz), cz, 0.8 + rng() * 0.55, rng() * Math.PI * 2]);
          }
        }
        void sideOffset;
      }
    }
  }

  // Far horizon plains fill so there's zero void edge
  const horizonGeo = new THREE.PlaneGeometry(760, 260);
  horizonGeo.rotateX(-Math.PI / 2);
  const horizonMat = new THREE.MeshStandardMaterial({ color: 0x7e8a3c, roughness: 1 });
  const horizonBack = new THREE.Mesh(horizonGeo, horizonMat);
  horizonBack.position.set(FINISH_X * 0.5, -0.45, -140);
  worldGroup.add(horizonBack);
  const horizonFront = new THREE.Mesh(horizonGeo, horizonMat);
  horizonFront.position.set(FINISH_X * 0.5, -0.45, 140);
  worldGroup.add(horizonFront);

  // Medh earthen bunds
  if (medhInstData.length) {
    const medhInst = new THREE.InstancedMesh(medhGeo, medhMat, medhInstData.length);
    const dummy = new THREE.Object3D();
    medhInstData.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      medhInst.setMatrixAt(i, dummy.matrix);
    });
    medhInst.receiveShadow = true;
    worldGroup.add(medhInst);
  }

  // Helper to inject subtle wind sway into crop/grass materials
  function makeSwayMaterial(baseMat, amp = 0.08, speed = 1.6) {
    baseMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindT = windUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\nuniform float uWindT;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float wH = clamp(position.y, 0.0, 2.6);
          float phase = 0.0;
          #ifdef USE_INSTANCING
            phase = instanceMatrix[3].x * 0.45 + instanceMatrix[3].z * 0.35;
          #endif
          transformed.x += sin(uWindT * ${speed.toFixed(2)} + phase) * wH * wH * ${amp.toFixed(3)};
          transformed.z += cos(uWindT * ${(speed * 0.72).toFixed(2)} + phase * 1.3) * wH * ${(amp * 0.45).toFixed(3)};`
        );
    };
    return baseMat;
  }

  // --- 4. Lush Grass Lining BOTH Edges of the Road ("kinare kinare ghaas") ---
  const grassBladeGeo = (() => {
    const g = new THREE.BufferGeometry();
    // 3 crossed tapered grass blades per tuft for lush full silhouette
    const verts = [];
    const norms = [];
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI + (b % 2) * 0.25;
      const dx = Math.cos(a) * 0.16;
      const dz = Math.sin(a) * 0.16;
      const tilt = (b % 2 ? 0.12 : -0.1);
      const h = 0.34 + (b % 3) * 0.14;
      verts.push(
        -dx, 0, -dz,
        dx, 0, dz,
        tilt * dz, h, -tilt * dx
      );
      norms.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
    return g;
  })();

  const vergeGrassSpots = [];
  const reedSpots = [];
  for (let x = -22; x < FINISH_X + 36; x += 0.55) {
    if (isOnBridge(x)) continue;
    for (const side of [-1, 1]) {
      // Dense grass right up to the asphalt edge (2.08m..4.6m)
      const count = 2;
      for (let k = 0; k < count; k++) {
        const z = side * (ROAD_HALF_WIDTH + 0.08 + rng() * 2.55);
        const gx = x + (rng() - 0.5) * 0.5;
        vergeGrassSpots.push([gx, getTerrainHeight(gx, z) - 0.03, z, 0.75 + rng() * 0.9, rng() * Math.PI * 2]);
      }
      // Occasional tall wild sarkanda / grass clumps near ditch
      if (rng() < 0.26) {
        const z = side * (ROAD_HALF_WIDTH + 1.55 + rng() * 1.4);
        const rx = x + (rng() - 0.5) * 0.5;
        reedSpots.push([rx, getTerrainHeight(rx, z) - 0.04, z, 0.9 + rng() * 1.15, rng() * Math.PI * 2]);
      }
    }
  }

  const dummy = new THREE.Object3D();
  const vergeMat = makeSwayMaterial(
    new THREE.MeshStandardMaterial({ color: 0x5c8429, roughness: 0.9, side: THREE.DoubleSide }),
    0.16,
    1.8
  );
  const vergeMesh = new THREE.InstancedMesh(grassBladeGeo, vergeMat, vergeGrassSpots.length);
  const gColor = new THREE.Color();
  vergeGrassSpots.forEach(([x, y, z, s, ry], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s * 1.1, s * (0.8 + (i % 5) * 0.16), s * 1.1);
    dummy.updateMatrix();
    vergeMesh.setMatrixAt(i, dummy.matrix);
    // Natural mix of fresh green, dry straw-olive, and lush dark edge grass
    const pick = i % 7;
    if (pick === 0 || pick === 3) gColor.setHex(0x6c912d);
    else if (pick === 1) gColor.setHex(0x889935);
    else if (pick === 2) gColor.setHex(0x4b7422);
    else gColor.setHex(0x5d8728);
    vergeMesh.setColorAt(i, gColor);
  });
  vergeMesh.instanceColor.needsUpdate = true;
  worldGroup.add(vergeMesh);

  // Tall sarkanda / wild reeds near road shoulders
  const reedGeo = new THREE.ConeGeometry(0.18, 1.15, 5, 1, true);
  reedGeo.translate(0, 0.56, 0);
  const reedMat = makeSwayMaterial(
    new THREE.MeshStandardMaterial({ color: 0x9fa356, roughness: 0.9, side: THREE.DoubleSide }),
    0.18,
    1.4
  );
  const reedMesh = new THREE.InstancedMesh(reedGeo, reedMat, reedSpots.length);
  reedSpots.forEach(([x, y, z, s, ry], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s * 0.75, s, s * 0.75);
    dummy.updateMatrix();
    reedMesh.setMatrixAt(i, dummy.matrix);
  });
  worldGroup.add(reedMesh);

  // --- 5. Distinct 3D Multi-Crop Khet Foliage ("alag alag fasal") ---
  function addCropInstances(list, geo, mat, yScale = 1, tintPalette = null) {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const col = new THREE.Color();
    list.forEach(([x, y, z, s, ry], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(s, s * yScale, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (tintPalette) {
        col.setHex(tintPalette[i % tintPalette.length]);
        mesh.setColorAt(i, col);
      }
    });
    if (tintPalette) mesh.instanceColor.needsUpdate = true;
    worldGroup.add(mesh);
  }

  // (a) SARSO (Mustard) — iconic vivid yellow flowers on leafy green stems!
  const sarsoStemGeo = new THREE.CylinderGeometry(0.14, 0.34, 0.95, 6);
  sarsoStemGeo.translate(0, 0.45, 0);
  const sarsoStemMat = makeSwayMaterial(new THREE.MeshStandardMaterial({ color: 0x3b6e24, roughness: 0.92 }), 0.08, 1.5);
  const sarsoHeadGeo = new THREE.DodecahedronGeometry(0.46, 0);
  sarsoHeadGeo.scale(1.4, 0.65, 1.4);
  sarsoHeadGeo.translate(0, 0.92, 0);
  const sarsoHeadMat = makeSwayMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }), 0.09, 1.5);
  addCropInstances(cropSpots.sarso, sarsoStemGeo, sarsoStemMat, 0.95);
  addCropInstances(cropSpots.sarso, sarsoHeadGeo, sarsoHeadMat, 0.95, [0xf6cf26, 0xffdc33, 0xe8ba15, 0xf2c61e]);

  // (b) GEHU (Wheat) — swaying golden-green stalk clumps
  const gehuGeo = new THREE.CylinderGeometry(0.48, 0.32, 0.92, 6);
  gehuGeo.translate(0, 0.46, 0);
  const gehuMat = makeSwayMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 0.14, 1.7);
  addCropInstances(cropSpots.gehu, gehuGeo, gehuMat, 1.0, [0xc2bd3e, 0xd4c244, 0xa8b535, 0xd9b83d]);

  // (c) GANNA (Sugarcane — Basti special!) — tall dense stalks 2.3m–3.0m high!
  const gannaStalkGeo = new THREE.CylinderGeometry(0.08, 0.1, 2.35, 5);
  gannaStalkGeo.translate(0, 1.15, 0);
  const gannaStalkMat = makeSwayMaterial(new THREE.MeshStandardMaterial({ color: 0x456e28, roughness: 0.86 }), 0.06, 1.15);
  const gannaTopGeo = new THREE.ConeGeometry(0.62, 0.95, 6);
  gannaTopGeo.translate(0, 2.25, 0);
  const gannaTopMat = makeSwayMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), 0.08, 1.15);
  // Make sugarcane dense clusters
  const gannaCluster = [];
  for (const [x, y, z, s, ry] of cropSpots.ganna) {
    gannaCluster.push([x, y, z, s, ry]);
    gannaCluster.push([x + 0.42, y, z + 0.32, s * 0.92, ry + 1.1]);
  }
  addCropInstances(gannaCluster, gannaStalkGeo, gannaStalkMat, 1.05);
  addCropInstances(gannaCluster, gannaTopGeo, gannaTopMat, 1.05, [0x2e6b21, 0x3f7f29, 0x558d2d]);

  // (d) DHAAN (Paddy / Rice) — bright lush emerald green tufts
  const dhaanGeo = new THREE.ConeGeometry(0.56, 0.72, 6);
  dhaanGeo.translate(0, 0.34, 0);
  const dhaanMat = makeSwayMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }), 0.12, 1.9);
  addCropInstances(cropSpots.dhaan, dhaanGeo, dhaanMat, 0.92, [0x4c9e2e, 0x5cb338, 0x3c8a2a]);

  // (e) SABZI / ARHAR — bushy green rows over dark soil
  const sabziGeo = new THREE.IcosahedronGeometry(0.42, 0);
  sabziGeo.scale(1.25, 0.75, 1.25);
  sabziGeo.translate(0, 0.32, 0);
  const sabziMat = makeSwayMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 0.05, 1.4);
  addCropInstances(cropSpots.sabzi, sabziGeo, sabziMat, 0.9, [0x3d7327, 0x4f8430, 0x2f5f20]);

  // --- 6. Ayodhya Saryu River & Concrete Bridge ---
  {
    const waterGeo = new THREE.PlaneGeometry(BRIDGE_HALF_LEN * 2.5, 140);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x3a7ca5,
      roughness: 0.18,
      metalness: 0.35,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(BRIDGE_CENTER_X, -0.55, 0);
    worldGroup.add(water);

    const railMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.7 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd1492f, roughness: 0.65 });
    const pierMat = new THREE.MeshStandardMaterial({ color: 0xbcb3a3, roughness: 0.9 });

    for (let x = BRIDGE_CENTER_X - BRIDGE_HALF_LEN; x <= BRIDGE_CENTER_X + BRIDGE_HALF_LEN; x += 2.6) {
      const y = getRoadHeight(x);
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.24), Math.round(x) % 2 ? railMat : stripeMat);
        post.position.set(x, y + 0.45, side * (ROAD_HALF_WIDTH + 0.35));
        worldGroup.add(post);
      }
      if (Math.abs(x - BRIDGE_CENTER_X) % 10 < 2.6) {
        for (const side of [-1, 1]) {
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 4.2, 8), pierMat);
          pier.position.set(x, y - 2.1, side * (ROAD_HALF_WIDTH - 0.15));
          worldGroup.add(pier);
        }
      }
    }
    for (const side of [-1, 1]) {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(BRIDGE_HALF_LEN * 2, 0.16, 0.18), railMat);
      topRail.position.set(BRIDGE_CENTER_X, 3.35, side * (ROAD_HALF_WIDTH + 0.35));
      worldGroup.add(topRail);
    }
  }

  // --- 7. Real UP Milestones & Highway Signboards (Basti -> Harraiya -> Ayodhya -> Rudauli -> Barabanki -> Lucknow) ---
  const stoneGeo = new THREE.BoxGeometry(0.62, 0.92, 0.28);
  for (let km = 0; km <= REAL_KM_TOTAL; km += 10) {
    const x = (km / REAL_KM_TOTAL) * FINISH_X;
    if (isOnBridge(x)) continue;
    const rem = Math.max(0, REAL_KM_TOTAL - km);
    const label = km === 0 ? 'बस्ती' : km < 68 ? 'अयोध्या' : km < 167 ? 'लखनऊ' : 'लखनऊ';
    const labelEn = km === 0 ? 'Basti' : km < 68 ? 'Ayodhya' : 'Lucknow';
    const kmShow = km === 0 ? '0 KM' : km < 68 ? `${68 - km} KM` : `${rem} KM`;
    const mat = new THREE.MeshStandardMaterial({
      map: makeMilestoneTexture(label, labelEn, kmShow),
      roughness: 0.82,
    });
    const stone = new THREE.Mesh(stoneGeo, mat);
    const z = -ROAD_HALF_WIDTH - 0.72;
    stone.position.set(x, getTerrainHeight(x, z) + 0.42, z);
    stone.castShadow = true;
    stone.receiveShadow = true;
    worldGroup.add(stone);
  }

  // Major town green highway signboards
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c5b58, roughness: 0.7, metalness: 0.3 });
  for (const m of MILESTONES) {
    if (m.type === 'finish') continue;
    const x = m.x + (m.type === 'start' ? 2.5 : 0);
    const z = -ROAD_HALF_WIDTH - 1.55;
    const gy = getTerrainHeight(x, z);
    const group = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.4, 0.1),
      new THREE.MeshStandardMaterial({
        map: makeSignboardTexture(
          m.hindi,
          m.name.toUpperCase(),
          m.type === 'start' ? 'START · LUCKNOW 200 KM' : `${REAL_KM_TOTAL - m.km} KM TO LUCKNOW`,
          m.type === 'bridge' ? '#13538a' : '#0f6a44'
        ),
        roughness: 0.6,
      })
    );
    board.position.y = 2.75;
    board.castShadow = true;
    for (const px of [-0.95, 0.95]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 2.75, 8), poleMat);
      p.position.set(px, 1.35, 0);
      group.add(p);
    }
    group.add(board);
    group.position.set(x, gy, z);
    group.rotation.y = 0.25;
    worldGroup.add(group);
  }

  // --- 8. Basti Start Arch & Lucknow Rumi-Inspired Welcome Gate ---
  function buildArch(x, titleHi, titleEn, sub, colorMain, colorTrim) {
    const g = new THREE.Group();
    const gy = getRoadHeight(x);
    const mMain = new THREE.MeshStandardMaterial({ color: colorMain, roughness: 0.75 });
    const mTrim = new THREE.MeshStandardMaterial({ color: colorTrim, roughness: 0.6 });
    const spanZ = ROAD_HALF_WIDTH + 3.15;

    for (const s of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 5.4, 0.95), mMain);
      pillar.position.set(0, 2.7, s * spanZ);
      pillar.castShadow = true;
      g.add(pillar);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.38, 1.25), mTrim);
      cap.position.set(0, 5.45, s * spanZ);
      g.add(cap);
      // Small dome finial
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), mTrim);
      dome.position.set(0, 5.9, s * spanZ);
      g.add(dome);
    }

    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.3, spanZ * 2 + 1.0), mMain);
    beam.position.set(0, 5.45, 0);
    beam.castShadow = true;
    g.add(beam);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.55),
      new THREE.MeshStandardMaterial({
        map: makeSignboardTexture(titleHi, titleEn, sub, colorMain === 0xe8d5b0 ? '#8c4b1e' : '#0f6a44'),
        roughness: 0.55,
      })
    );
    sign.position.set(-0.5, 5.45, 0);
    sign.rotation.y = -Math.PI / 2;
    g.add(sign);

    const sign2 = sign.clone();
    sign2.position.set(0.5, 5.45, 0);
    sign2.rotation.y = Math.PI / 2;
    g.add(sign2);

    g.position.set(x, gy, 0);
    worldGroup.add(g);
  }

  buildArch(-2.2, 'ज़िला बस्ती', 'BASTI · START', 'DRIVER: ANAND · UP 51', 0x0f6a44, 0xf2bf19);
  buildArch(FINISH_X + 0.5, 'लखनऊ', 'LUCKNOW · 200 KM', 'नवाबों का शहर · WELCOME ANAND', 0xe8d5b0, 0xc87d2e);

  // --- 9. Neem, Mango & Date Palm Trees + Electricity Poles ---
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.96 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6e24, roughness: 0.9 });
  const mangoSpots = [];
  const palmSpots = [];

  for (let x = -28; x < FINISH_X + 52; x += 11 + rng() * 14) {
    if (isOnBridge(x)) continue;
    const z = -9.5 - rng() * 24;
    if (rng() < 0.25) palmSpots.push([x, getTerrainHeight(x, z), z, 0.85 + rng() * 0.45]);
    else mangoSpots.push([x, getTerrainHeight(x, z), z, 0.85 + rng() * 0.55]);
    // Occasional tree on near south side (far enough not to block camera!)
    if (rng() < 0.28) {
      const zs = 14 + rng() * 16;
      mangoSpots.push([x + 4, getTerrainHeight(x + 4, zs), zs, 0.78 + rng() * 0.4]);
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 3.8, 7);
  trunkGeo.translate(0, 1.9, 0);
  const canopyGeo = new THREE.IcosahedronGeometry(2.15, 1);
  canopyGeo.scale(1.15, 0.85, 1.05);
  canopyGeo.translate(0, 4.6, 0);
  const treeTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, mangoSpots.length);
  const treeCanopies = new THREE.InstancedMesh(canopyGeo, leafMat, mangoSpots.length);
  const leafCol = new THREE.Color();
  mangoSpots.forEach(([x, y, z, s], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rng() * 6.28, (rng() - 0.5) * 0.08);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    treeTrunks.setMatrixAt(i, dummy.matrix);
    treeCanopies.setMatrixAt(i, dummy.matrix);
    leafCol.setHex([0x3b6e24, 0x4b7d2c, 0x2f5e1e, 0x5c8428][i % 4]);
    treeCanopies.setColorAt(i, leafCol);
  });
  treeTrunks.castShadow = true;
  treeCanopies.castShadow = true;
  treeCanopies.instanceColor.needsUpdate = true;
  worldGroup.add(treeTrunks, treeCanopies);

  // Date palms (khajoor)
  const palmTrunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 6.4, 6);
  palmTrunkGeo.translate(0, 3.2, 0);
  const palmCrownGeo = new THREE.ConeGeometry(1.9, 1.35, 7);
  palmCrownGeo.rotateX(Math.PI);
  palmCrownGeo.translate(0, 6.3, 0);
  const pTrunks = new THREE.InstancedMesh(palmTrunkGeo, trunkMat, palmSpots.length);
  const pCrowns = new THREE.InstancedMesh(palmCrownGeo, new THREE.MeshStandardMaterial({ color: 0x45752a, roughness: 0.9 }), palmSpots.length);
  palmSpots.forEach(([x, y, z, s], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rng() * 6.28, (rng() - 0.5) * 0.14);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    pTrunks.setMatrixAt(i, dummy.matrix);
    pCrowns.setMatrixAt(i, dummy.matrix);
  });
  worldGroup.add(pTrunks, pCrowns);

  // Electricity poles + sagging overhead wires along north edge of road
  const elecMat = new THREE.MeshStandardMaterial({ color: 0x8b867d, roughness: 0.9 });
  const poleXs = [];
  for (let x = -18; x < FINISH_X + 35; x += 26) {
    if (isOnBridge(x)) continue;
    poleXs.push(x);
    const z = -6.2;
    const gy = getTerrainHeight(x, z);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 6.4, 0.2), elecMat);
    pole.position.set(x, gy + 3.0, z);
    pole.castShadow = true;
    worldGroup.add(pole);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.8), elecMat);
    bar.position.set(x, gy + 5.75, z);
    worldGroup.add(bar);
  }
  const wireVerts = [];
  for (let i = 0; i < poleXs.length - 1; i++) {
    const x0 = poleXs[i];
    const x1 = poleXs[i + 1];
    if (x1 - x0 > 35) continue;
    const y0 = getTerrainHeight(x0, -6.2) + 5.75;
    const y1 = getTerrainHeight(x1, -6.2) + 5.75;
    for (const wz of [-6.9, -6.2, -5.5]) {
      for (let s = 0; s < 10; s++) {
        const t0 = s / 10;
        const t1 = (s + 1) / 10;
        const sag0 = 1.05 * t0 * (1 - t0);
        const sag1 = 1.05 * t1 * (1 - t1);
        wireVerts.push(
          x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0 - sag0, wz,
          x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1 - sag1, wz
        );
      }
    }
  }
  const wireGeo = new THREE.BufferGeometry();
  wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wireVerts, 3));
  worldGroup.add(new THREE.LineSegments(wireGeo, new THREE.LineBasicMaterial({ color: 0x22201d })));

  // --- 10. Village Roadside Houses, Chai Dhaba, Brick Kiln Chimney & Cows ---
  const houseColors = [0xe8dcc4, 0xc97b5d, 0xbad0db, 0xe6cfa0];
  function addHouse(x, z, w, h, d, color) {
    const g = new THREE.Group();
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.92 })
    );
    walls.position.y = h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);
    // Flat parapet roof typical of UP rural pakka makan
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.35, 0.35, d + 0.35),
      new THREE.MeshStandardMaterial({ color: 0x7a6552, roughness: 0.95 })
    );
    roof.position.y = h + 0.15;
    g.add(roof);
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.9, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.85 })
    );
    door.position.set(0, 0.95, d / 2 + 0.03);
    g.add(door);
    g.position.set(x, getTerrainHeight(x, z) - 0.1, z);
    worldGroup.add(g);
  }

  for (const [hx, hz, w, h, d, ci] of [
    [16, -15, 6.2, 3.3, 4.4, 0],
    [23, -17, 4.8, 2.9, 3.9, 1],
    [72, -13, 6.8, 3.4, 4.8, 2],
    [250, -14, 7.2, 3.6, 5.0, 3],
    [260, -16.5, 5.0, 3.1, 4.0, 1],
    [352, -13.5, 6.4, 3.6, 4.6, 0],
    [362, -15.5, 5.6, 3.2, 4.2, 2],
  ]) {
    addHouse(hx, hz, w, h, d, houseColors[ci]);
  }

  // Roadside Chai-Nashta Dhaba near Harraiya
  {
    const dx = 79;
    const dz = -7.6;
    const g = new THREE.Group();
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.14, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x8b4f2f, roughness: 0.8 })
    );
    roof.position.y = 2.6;
    roof.rotation.x = 0.12;
    g.add(roof);
    for (const px of [-2.4, 2.4]) {
      for (const pz of [-1.4, 1.4]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), trunkMat);
        p.position.set(px, 1.3, pz);
        g.add(p);
      }
    }
    const dhabaBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.9, 0.08),
      new THREE.MeshStandardMaterial({
        map: makeSignboardTexture('शर्मा चाय ढाबा', 'CHAI · SAMOSA', 'STOP & REFRESH', '#b83c18'),
      })
    );
    dhabaBoard.position.set(0, 3.1, 1.6);
    g.add(dhabaBoard);
    g.position.set(dx, getTerrainHeight(dx, dz), dz);
    worldGroup.add(g);
  }

  // Tall Brick-Kiln Chimney (eent bhatta) — iconic Purvanchal horizon landmark!
  const chimneyTops = [];
  for (const [bx, bz] of [[96, -34], [295, -36]]) {
    const ch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 2.1, 20, 12),
      new THREE.MeshStandardMaterial({ color: 0xa64b2e, roughness: 0.95 })
    );
    const by = getTerrainHeight(bx, bz);
    ch.position.set(bx, by + 9.5, bz);
    worldGroup.add(ch);
    chimneyTops.push(new THREE.Vector3(bx, by + 19.6, bz));
  }

  // White/brown cows standing peacefully by the verge
  const cowMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.9 });
  const cows = [];
  for (const [cx, cz, ry] of [[38, -6.2, 0.4], [198, -6.8, -0.5], [326, -6.5, 0.25]]) {
    const cg = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.72, 0.62), cowMat);
    body.position.y = 0.95;
    cg.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.36), cowMat);
    head.position.set(0.88, 1.15, 0);
    cg.add(head);
    for (const lx of [-0.55, 0.55]) {
      for (const lz of [-0.2, 0.2]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.14), cowMat);
        leg.position.set(lx, 0.35, lz);
        cg.add(leg);
      }
    }
    cg.position.set(cx, getTerrainHeight(cx, cz), cz);
    cg.rotation.y = ry;
    worldGroup.add(cg);
    cows.push({ group: cg, head, baseY: ry });
  }

  // --- 11. Red/Yellow Diesel Jerrycan Pickups ---
  const canMeshes = CAN_XS.map((x) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.62, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xd92b2b, roughness: 0.38, metalness: 0.25, emissive: 0x3b0808 })
    );
    body.position.y = 0.31;
    body.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.12, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xffc824, roughness: 0.45 })
    );
    stripe.position.y = 0.34;
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5 })
    );
    handle.position.set(0, 0.66, 0);
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.15, 8),
      new THREE.MeshStandardMaterial({ color: 0xffc824, roughness: 0.4 })
    );
    spout.position.set(0.14, 0.66, 0);
    g.add(body, stripe, handle, spout);
    g.scale.setScalar(1.32);

    const y = getRoadHeight(x) + 0.16;
    g.position.set(x, y, 0.25);
    scene.add(g);
    return { g, x, baseY: y };
  });

  return {
    chimneyTops,
    update(time, cansState, truckPos) {
      windUniform.value = time;
      // Gentle cow head bob
      for (const cow of cows) {
        cow.head.position.y = 1.15 + Math.sin(time * 1.4 + cow.baseY * 4) * 0.06;
      }
      // Diesel jerrycan bob/pickup animation
      cansState.forEach((st, i) => {
        const cm = canMeshes[i];
        if (!cm) return;
        if (!st.got) {
          cm.g.visible = true;
          cm.g.position.set(cm.x, cm.baseY + Math.sin(time * 3.1 + i) * 0.08, 0.25);
          cm.g.rotation.set(0, time * 1.3 + i, 0);
          cm.g.scale.setScalar(1.32);
        } else if (st.anim >= 0 && st.anim < 1) {
          const t = st.anim;
          cm.g.position.set(
            cm.x + (truckPos.x - cm.x) * t,
            cm.baseY + (truckPos.y - cm.baseY) * t + Math.sin(t * Math.PI) * 1.8,
            0.25 * (1 - t)
          );
          cm.g.rotation.z = t * 6;
          cm.g.scale.setScalar(1.32 * (1 - t * 0.45));
        } else {
          cm.g.visible = false;
        }
      });
    },
  };
}
