import * as THREE from 'three';
import { createRng } from './route.js';

function configureTex(canvas, { repeat = false, srgb = true, aniso = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = aniso;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

// Authentic "gaav ka sadak": weathered charcoal bitumen, cracks, tar patches,
// dusty brown edges, tyre polish lines, and faded white center line ("beech me lakeer")!
export function makeRoadTexture() {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const rng = createRng(1101);

  ctx.fillStyle = '#333230';
  ctx.fillRect(0, 0, W, H);

  for (const [start, end] of [[0, H * 0.2], [H, H * 0.8]]) {
    const g = ctx.createLinearGradient(0, start, 0, end);
    g.addColorStop(0, 'rgba(138, 108, 69, 0.92)');
    g.addColorStop(0.35, 'rgba(116, 94, 66, 0.55)');
    g.addColorStop(1, 'rgba(51, 50, 48, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, Math.min(start, end), W, Math.abs(end - start));
  }

  for (const ty of [H * 0.31, H * 0.69]) {
    const tg = ctx.createLinearGradient(0, ty - 28, 0, ty + 28);
    tg.addColorStop(0, 'rgba(20, 20, 20, 0)');
    tg.addColorStop(0.5, 'rgba(18, 18, 17, 0.36)');
    tg.addColorStop(1, 'rgba(20, 20, 20, 0)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, ty - 28, W, 56);
  }

  for (let i = 0; i < 20000; i++) {
    const v = 30 + Math.floor(rng() * 58);
    ctx.fillStyle = `rgba(${v + 4}, ${v + 1}, ${v - 2}, ${0.22 + rng() * 0.32})`;
    ctx.fillRect(rng() * W, rng() * H, 1.4, 1.4);
  }

  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = 'rgba(24, 24, 24, 0.34)';
    ctx.beginPath();
    ctx.ellipse(rng() * W, H * (0.14 + rng() * 0.72), 24 + rng() * 68, 14 + rng() * 30, (rng() - 0.5) * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(14, 13, 12, 0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    let x = rng() * W;
    let y = H * (0.08 + rng() * 0.84);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 28;
      y += (rng() - 0.5) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Faded cream edge lines
  for (const ey of [H * 0.085, H * 0.915]) {
    ctx.fillStyle = 'rgba(228, 220, 200, 0.5)';
    ctx.fillRect(0, ey - 3, W, 6);
  }

  // Bold weathered dashed white CENTER LINE ("beech me lakeer")
  const cy = H * 0.5;
  ctx.fillStyle = 'rgba(247, 241, 222, 0.94)';
  ctx.fillRect(24, cy - 9, 192, 18);
  ctx.fillRect(280, cy - 9, 192, 18);

  for (let i = 0; i < 850; i++) {
    ctx.fillStyle = `rgba(52, 49, 44, ${0.15 + rng() * 0.34})`;
    ctx.fillRect(rng() * W, cy - 10 + rng() * 20, 2 + rng() * 4, 2 + rng() * 3);
  }

  return configureTex(c, { repeat: true, srgb: true, aniso: 16 });
}

export function makeRoadBumpTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = createRng(2202);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 10000; i++) {
    const v = 92 + Math.floor(rng() * 72);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  return configureTex(c, { repeat: true, srgb: false, aniso: 8 });
}

export function makeFieldGroundTexture(crop) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = createRng(crop.charCodeAt(0) * 137 + crop.charCodeAt(1) * 31);
  const palettes = {
    sarso: { base: '#5f6f23', furrow: '#3f4a16', fleck: '#f6d024', fleck2: '#dba814' },
    gehu: { base: '#7c9031', furrow: '#536222', fleck: '#cebe47', fleck2: '#9fb03b' },
    ganna: { base: '#4a5e2a', furrow: '#2f3d19', fleck: '#3d7427', fleck2: '#6a9636' },
    dhaan: { base: '#3d752c', furrow: '#285224', fleck: '#67ad3d', fleck2: '#4d8a32' },
    sabzi: { base: '#6f5133', furrow: '#4c351e', fleck: '#4f7f2e', fleck2: '#8a6842' },
  };
  const p = palettes[crop] || palettes.gehu;
  ctx.fillStyle = p.base;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = p.furrow;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, y, 256, 6);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rng() < 0.55 ? p.fleck : p.fleck2;
    ctx.globalAlpha = 0.28 + rng() * 0.4;
    ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 6, 2 + rng() * 5);
  }
  ctx.globalAlpha = 1;
  return configureTex(c, { repeat: true, srgb: true, aniso: 8 });
}

export function makeShoulderTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = createRng(4404);
  ctx.fillStyle = '#8d7047';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const r = rng();
    ctx.fillStyle = r < 0.45 ? '#6e5633' : r < 0.8 ? '#a88757' : '#586d2c';
    ctx.globalAlpha = 0.28 + rng() * 0.45;
    ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 7, 2 + rng() * 6);
  }
  ctx.globalAlpha = 1;
  return configureTex(c, { repeat: true, srgb: true, aniso: 8 });
}

// UP Roadways / ANAND BUS SEVA passenger bus side livery
export function makeBusSideTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Iconic UP rural bus cream upper half
  ctx.fillStyle = '#f3ead2';
  ctx.fillRect(0, 0, 1024, 210);
  // Deep UP Roadways crimson/maroon lower skirt
  ctx.fillStyle = '#a8291e';
  ctx.fillRect(0, 226, 1024, 158);
  // Marigold yellow belt stripe
  ctx.fillStyle = '#f2bf19';
  ctx.fillRect(0, 204, 1024, 28);
  ctx.fillStyle = '#186a44';
  ctx.fillRect(0, 232, 1024, 10);

  // Subtle bus lettering along lower panel
  ctx.fillStyle = '#fff5cf';
  ctx.textAlign = 'center';
  ctx.font = '800 54px "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText('आनंद बस सेवा  ·  बस्ती  —  लखनऊ', 512, 304);
  ctx.fillStyle = '#ffd859';
  ctx.font = '700 30px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText('ANAND TRAVELS  ·  UP 51 B 2026  ·  EXPRESS', 512, 352);

  // Wheel arch dark accents
  ctx.fillStyle = '#201e1c';
  for (const ax of [190, 780]) {
    ctx.beginPath();
    ctx.arc(ax, 384, 78, Math.PI, 0);
    ctx.fill();
  }

  return configureTex(c, { srgb: true, aniso: 16 });
}

export function makeBusFrontTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f3ead2';
  ctx.fillRect(0, 0, 512, 260);
  ctx.fillStyle = '#a8291e';
  ctx.fillRect(0, 282, 512, 230);
  ctx.fillStyle = '#f2bf19';
  ctx.fillRect(0, 256, 512, 30);

  // Overhead destination board
  ctx.fillStyle = '#141a15';
  ctx.fillRect(36, 20, 440, 82);
  ctx.strokeStyle = '#f2bf19';
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 20, 440, 82);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd84d';
  ctx.font = '800 40px "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText('बस्ती → लखनऊ', 256, 76);

  // Radiator grille
  ctx.fillStyle = '#222324';
  ctx.fillRect(108, 322, 296, 98);
  ctx.fillStyle = '#c9c4b8';
  for (let y = 336; y <= 406; y += 16) ctx.fillRect(118, y, 276, 6);

  // Yellow UP 51 license plate
  ctx.fillStyle = '#f2bf19';
  ctx.fillRect(156, 440, 200, 46);
  ctx.strokeStyle = '#1b1712';
  ctx.lineWidth = 4;
  ctx.strokeRect(156, 440, 200, 46);
  ctx.fillStyle = '#18140d';
  ctx.font = '800 24px "Chakra Petch", monospace';
  ctx.fillText('UP 51 B 2026', 256, 472);

  return configureTex(c, { srgb: true, aniso: 8 });
}

export function makeBusRearTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f3ead2';
  ctx.fillRect(0, 0, 512, 240);
  ctx.fillStyle = '#a8291e';
  ctx.fillRect(0, 266, 512, 246);
  ctx.fillStyle = '#f2bf19';
  ctx.fillRect(0, 236, 512, 36);

  // Painted yellow banner: HORN OK PLEASE
  ctx.fillStyle = '#166e46';
  ctx.fillRect(28, 28, 456, 74);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd84d';
  ctx.font = '900 38px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText('HORN  OK  PLEASE', 256, 78);

  ctx.fillStyle = '#fff5d1';
  ctx.font = '800 44px "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText('बस्ती  ↔  लखनऊ', 256, 336);

  ctx.fillStyle = '#ffe066';
  ctx.font = '700 28px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText('DRIVER: ANAND · UP 51 B 2026', 256, 396);

  // Lotus / marigold decorative circles
  for (const lx of [68, 444]) {
    ctx.fillStyle = '#f2bf19';
    ctx.beginPath();
    ctx.arc(lx, 326, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#186a44';
    ctx.beginPath();
    ctx.arc(lx, 326, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTex(c, { srgb: true, aniso: 8 });
}

export function makeMilestoneTexture(townHindi, townEn, kmLabel) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2bf19';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#f0ece1';
  ctx.fillRect(0, 128, 256, 256);
  ctx.strokeStyle = '#25211d';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 376);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1b1612';
  ctx.font = '800 32px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText('UP · BUS', 128, 76);
  ctx.font = '800 40px "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText(townHindi, 128, 200);
  ctx.font = '700 26px "Chakra Petch", system-ui, sans-serif';
  ctx.fillStyle = '#332c24';
  ctx.fillText(townEn.toUpperCase(), 128, 242);
  ctx.font = '900 54px "Chakra Petch", system-ui, sans-serif';
  ctx.fillStyle = '#181410';
  ctx.fillText(kmLabel, 128, 326);
  return configureTex(c, { srgb: true, aniso: 8 });
}

export function makeSignboardTexture(titleHi, titleEn, subText, bg = '#0f6a44') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#f8f6ef';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 484, 228);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 52px "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText(titleHi, 256, 98);
  ctx.font = '800 36px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText(titleEn, 256, 156);
  ctx.fillStyle = '#ffe173';
  ctx.font = '700 25px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText(subText, 256, 208);
  return configureTex(c, { srgb: true, aniso: 8 });
}

export function makeDustTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(218, 190, 142, 0.92)');
  g.addColorStop(0.45, 'rgba(196, 162, 114, 0.55)');
  g.addColorStop(1, 'rgba(176, 140, 96, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return configureTex(c, { srgb: true, aniso: 4 });
}
