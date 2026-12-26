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

// Authentic "gaav ka sadak": dark weathered charcoal tar, cracked edges,
// dusty brown-ochre shoulders creeping in, tyre polish tracks, AND crisp faded white center line (beech me lakeer)!
export function makeRoadTexture() {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const rng = createRng(1101);

  // Base weathered bitumen asphalt
  ctx.fillStyle = '#333230';
  ctx.fillRect(0, 0, W, H);

  // Subtle dusty brown soil creep from both road edges (V axis runs across road width: 0..H)
  const edgeGradTop = ctx.createLinearGradient(0, 0, 0, H * 0.22);
  edgeGradTop.addColorStop(0, 'rgba(138, 108, 69, 0.92)');
  edgeGradTop.addColorStop(0.35, 'rgba(116, 94, 66, 0.55)');
  edgeGradTop.addColorStop(1, 'rgba(51, 50, 48, 0)');
  ctx.fillStyle = edgeGradTop;
  ctx.fillRect(0, 0, W, H * 0.22);

  const edgeGradBot = ctx.createLinearGradient(0, H, 0, H * 0.78);
  edgeGradBot.addColorStop(0, 'rgba(138, 108, 69, 0.92)');
  edgeGradBot.addColorStop(0.35, 'rgba(116, 94, 66, 0.55)');
  edgeGradBot.addColorStop(1, 'rgba(51, 50, 48, 0)');
  ctx.fillStyle = edgeGradBot;
  ctx.fillRect(0, H * 0.78, W, H * 0.22);

  // Subtle darker wheel-track polish lines
  for (const ty of [H * 0.31, H * 0.69]) {
    const tg = ctx.createLinearGradient(0, ty - 28, 0, ty + 28);
    tg.addColorStop(0, 'rgba(20, 20, 20, 0)');
    tg.addColorStop(0.5, 'rgba(18, 18, 17, 0.36)');
    tg.addColorStop(1, 'rgba(20, 20, 20, 0)');
    ctx.fillStyle = tg;
    ctx.fillRect(0, ty - 28, W, 56);
  }

  // Asphalt aggregate stones & gritty rural texture
  for (let i = 0; i < 22000; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const v = 30 + Math.floor(rng() * 58);
    const sz = rng() < 0.85 ? 1.3 : 2.3;
    ctx.fillStyle = `rgba(${v + 4}, ${v + 1}, ${v - 2}, ${0.22 + rng() * 0.32})`;
    ctx.fillRect(x, y, sz, sz);
  }

  // Patchy tar repairs typical of UP village roads
  for (let i = 0; i < 7; i++) {
    const px = rng() * W;
    const py = H * (0.14 + rng() * 0.72);
    const pw = 24 + rng() * 68;
    const ph = 14 + rng() * 34;
    ctx.fillStyle = 'rgba(26, 26, 26, 0.35)';
    ctx.beginPath();
    ctx.ellipse(px, py, pw, ph, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thin bitumen hairline cracks
  ctx.strokeStyle = 'rgba(14, 13, 12, 0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    let x = rng() * W;
    let y = H * (0.08 + rng() * 0.84);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rng() - 0.5) * 28;
      y += (rng() - 0.5) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Worn edge grass-dust tufts / tiny broken asphalt bites
  for (let i = 0; i < 120; i++) {
    const x = rng() * W;
    const side = rng() < 0.5 ? 0 : 1;
    const y = side ? H - rng() * 24 : rng() * 24;
    ctx.fillStyle = rng() < 0.55 ? 'rgba(122, 97, 60, 0.82)' : 'rgba(72, 92, 38, 0.58)';
    ctx.beginPath();
    ctx.arc(x, y, 4 + rng() * 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iconic worn edge lines (thin faded white-cream shoulders)
  for (const ey of [H * 0.085, H * 0.915]) {
    ctx.fillStyle = 'rgba(228, 220, 200, 0.48)';
    ctx.fillRect(0, ey - 3, W, 6);
  }

  // THE CENTER LINE ("beech me lakeer") - bold, slightly weathered dashed white stripe!
  const cy = H * 0.5;
  ctx.fillStyle = 'rgba(246, 240, 222, 0.92)';
  // Two crisp dashes per 512px tile (= ~8m road)
  ctx.fillRect(24, cy - 8.5, 190, 17);
  ctx.fillRect(280, cy - 8.5, 190, 17);

  // Subtle weathered tire scuffing over the white center line so it looks real, not plastic
  for (let i = 0; i < 950; i++) {
    const x = rng() * W;
    const y = cy - 10 + rng() * 20;
    ctx.fillStyle = `rgba(52, 49, 44, ${0.15 + rng() * 0.35})`;
    ctx.fillRect(x, y, 2 + rng() * 4, 2 + rng() * 3);
  }

  // Scattered dried straw & tiny pebbles near edges
  for (let i = 0; i < 260; i++) {
    const x = rng() * W;
    const side = rng() < 0.5 ? rng() * H * 0.16 : H * (0.84 + rng() * 0.16);
    ctx.strokeStyle = 'rgba(186, 152, 86, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, side);
    ctx.lineTo(x + (rng() - 0.5) * 14, side + (rng() - 0.5) * 8);
    ctx.stroke();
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
  for (let i = 0; i < 12000; i++) {
    const v = 90 + Math.floor(rng() * 76);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  return configureTex(c, { repeat: true, srgb: false, aniso: 8 });
}

// Crop-field ground textures for UP khet plots (sarso, gehu, ganna, dhaan, sabzi)
export function makeFieldGroundTexture(crop) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = createRng(crop.charCodeAt(0) * 137 + crop.charCodeAt(1) * 31);

  const palettes = {
    sarso: { base: '#5f6f23', furrow: '#3f4a16', fleck: '#f2c822', fleck2: '#d9a416' },
    gehu: { base: '#798d2f', furrow: '#536222', fleck: '#c8b847', fleck2: '#9fb03b' },
    ganna: { base: '#4a5d29', furrow: '#2f3d19', fleck: '#3f7328', fleck2: '#6a9636' },
    dhaan: { base: '#3d742c', furrow: '#285224', fleck: '#67a83c', fleck2: '#4d8a32' },
    sabzi: { base: '#6f5133', furrow: '#4c351e', fleck: '#4d7a2d', fleck2: '#8a6842' },
  };
  const p = palettes[crop] || palettes.gehu;
  ctx.fillStyle = p.base;
  ctx.fillRect(0, 0, 256, 256);

  // Neat plowed furrow stripes
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = p.furrow;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, y, 256, 6);
  }
  ctx.globalAlpha = 1;

  // Natural foliage / soil blotches
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rng() < 0.55 ? p.fleck : p.fleck2;
    ctx.globalAlpha = 0.25 + rng() * 0.4;
    const x = rng() * 256;
    const y = rng() * 256;
    ctx.fillRect(x, y, 2 + rng() * 6, 2 + rng() * 5);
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
  ctx.fillStyle = '#8b6e45';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const r = rng();
    ctx.fillStyle = r < 0.45 ? '#6e5633' : r < 0.8 ? '#a48354' : '#586d2c';
    ctx.globalAlpha = 0.28 + rng() * 0.45;
    ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 7, 2 + rng() * 6);
  }
  ctx.globalAlpha = 1;
  return configureTex(c, { repeat: true, srgb: true, aniso: 8 });
}

// Truck door paintwork: "ANAND" / "आनंद" / "BASTI → LUCKNOW"
export function makeDoorLogoTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Deep teal-blue Mahindra/Tata pickup paint base
  ctx.fillStyle = '#1d5b6e';
  ctx.fillRect(0, 0, 512, 256);

  // Marigold/yellow & crimson desi border pinstripe
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 220);
  ctx.strokeStyle = '#c83e26';
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, 452, 196);

  // Driver name boldly painted
  ctx.fillStyle = '#fff6d6';
  ctx.textAlign = 'center';
  ctx.font = '800 84px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText('ANAND', 256, 122);

  ctx.fillStyle = '#ffd152';
  ctx.font = '700 40px "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText('आनंद · बस्ती — लखनऊ', 256, 178);

  ctx.fillStyle = '#cde8ef';
  ctx.font = '700 22px "Chakra Petch", monospace';
  ctx.fillText('UP 51 · RURAL CARRIER', 256, 212);

  return configureTex(c, { srgb: true, aniso: 8 });
}

// Classic Indian truck rear tailgate art
export function makeTailgateTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#8b3e1f';
  ctx.fillRect(0, 0, 512, 256);

  // Horizontal wooden plank lines
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = 52; y < 256; y += 52) ctx.fillRect(0, y, 512, 4);

  // Painted yellow & green band
  ctx.fillStyle = '#f0b408';
  ctx.fillRect(14, 14, 484, 52);
  ctx.fillStyle = '#186a44';
  ctx.fillRect(14, 188, 484, 54);

  // Lotus/marigold dots
  for (const x of [50, 462]) {
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(x, 128, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x, 128, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1f160e';
  ctx.font = '900 32px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText('HORN  OK  PLEASE', 256, 51);

  ctx.fillStyle = '#fff5cf';
  ctx.font = '800 36px "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText('बस्ती  →  लखनऊ', 256, 138);

  ctx.fillStyle = '#ffd859';
  ctx.font = '800 26px "Chakra Petch", monospace';
  ctx.fillText('DRIVER: ANAND  ·  UP 51 A 2026', 256, 224);

  return configureTex(c, { srgb: true, aniso: 8 });
}

// UP yellow-top / white-body PWD milestone stone texture
export function makeMilestoneTexture(townHindi, townEn, kmLabel) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Top yellow cap (UP State / NH style)
  ctx.fillStyle = '#f2bf19';
  ctx.fillRect(0, 0, 256, 128);
  // Lower white concrete body
  ctx.fillStyle = '#f0ece1';
  ctx.fillRect(0, 128, 256, 256);

  // Subtle grime at base
  const g = ctx.createLinearGradient(0, 280, 0, 384);
  g.addColorStop(0, 'rgba(120,90,56,0)');
  g.addColorStop(1, 'rgba(110,82,48,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 280, 256, 104);

  ctx.strokeStyle = '#25211d';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 376);
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1b1612';
  ctx.font = '800 32px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText('UP · NH27', 128, 76);

  ctx.font = '800 42px "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText(townHindi, 128, 200);

  ctx.font = '700 28px "Chakra Petch", system-ui, sans-serif';
  ctx.fillStyle = '#332c24';
  ctx.fillText(townEn.toUpperCase(), 128, 242);

  ctx.font = '900 58px "Chakra Petch", system-ui, sans-serif';
  ctx.fillStyle = '#181410';
  ctx.fillText(kmLabel, 128, 326);

  return configureTex(c, { srgb: true, aniso: 8 });
}

// Green highway signboard texture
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
  ctx.font = '800 56px "Noto Sans Devanagari", system-ui, sans-serif';
  ctx.fillText(titleHi, 256, 98);

  ctx.font = '800 40px "Chakra Petch", system-ui, sans-serif';
  ctx.fillText(titleEn, 256, 158);

  ctx.fillStyle = '#ffe173';
  ctx.font = '700 26px "Chakra Petch", system-ui, sans-serif';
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
