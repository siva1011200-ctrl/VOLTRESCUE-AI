import * as THREE from 'three';
import { roundRect } from './engine';

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  srgb: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

/** Deterministic pseudo-random generator for clean reproducible surface grain */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Honed dark basalt concrete showroom floor tiles with realistic micro-pitting,
 * subtle slab color variation, recessed grout seams, and specular polish drift.
 */
export function createShowroomFloorMaps(
  renderer: THREE.WebGLRenderer,
  repeat = 8
): PBRMapSet {
  const size = 512;
  const rng = mulberry32(1042);

  const cMap = document.createElement('canvas');
  cMap.width = cMap.height = size;
  const ctxC = cMap.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = cBump.height = size;
  const ctxB = cBump.getContext('2d')!;

  const cRough = document.createElement('canvas');
  cRough.width = cRough.height = size;
  const ctxR = cRough.getContext('2d')!;

  const tiles = 2;
  const tileSize = size / tiles;

  for (let ty = 0; ty < tiles; ty++) {
    for (let tx = 0; tx < tiles; tx++) {
      const shade = 18 + Math.floor(rng() * 8);
      ctxC.fillStyle = `rgb(${shade - 2}, ${shade + 2}, ${shade + 10})`;
      ctxC.fillRect(tx * tileSize, ty * tileSize, tileSize, tileSize);

      const roughBase = 74 + Math.floor(rng() * 24);
      ctxR.fillStyle = `rgb(${roughBase}, ${roughBase}, ${roughBase})`;
      ctxR.fillRect(tx * tileSize, ty * tileSize, tileSize, tileSize);

      ctxB.fillStyle = 'rgb(140, 140, 140)';
      ctxB.fillRect(tx * tileSize, ty * tileSize, tileSize, tileSize);
    }
  }

  // Organic concrete aggregate clouding & subtle micro-scuffs
  for (let i = 0; i < 48; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 30 + rng() * 90;
    const g = ctxC.createRadialGradient(x, y, 0, x, y, r);
    const bright = rng() > 0.5;
    g.addColorStop(0, bright ? 'rgba(65, 80, 105, 0.08)' : 'rgba(4, 7, 14, 0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctxC.fillStyle = g;
    ctxC.fillRect(x - r, y - r, r * 2, r * 2);

    const gR = ctxR.createRadialGradient(x, y, 0, x, y, r);
    gR.addColorStop(0, bright ? 'rgba(35,35,35,0.28)' : 'rgba(130,130,130,0.26)');
    gR.addColorStop(1, 'rgba(0,0,0,0)');
    ctxR.fillStyle = gR;
    ctxR.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine stone aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = 12 + Math.floor(rng() * 34);
    ctxC.fillStyle = `rgba(${v}, ${v + 4}, ${v + 12}, 0.25)`;
    ctxC.fillRect(x, y, 1.5, 1.5);
    const bv = 100 + Math.floor(rng() * 75);
    ctxB.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.35)`;
    ctxB.fillRect(x, y, 1.5, 1.5);
  }

  // Crisp recessed slab expansion joints
  ctxC.strokeStyle = '#04060b';
  ctxC.lineWidth = 4;
  ctxB.strokeStyle = 'rgb(20, 20, 20)';
  ctxB.lineWidth = 5;
  ctxR.strokeStyle = 'rgb(220, 220, 220)';
  ctxR.lineWidth = 6;
  for (let i = 0; i <= tiles; i++) {
    const p = i * tileSize;
    ctxC.beginPath(); ctxC.moveTo(p, 0); ctxC.lineTo(p, size); ctxC.stroke();
    ctxC.beginPath(); ctxC.moveTo(0, p); ctxC.lineTo(size, p); ctxC.stroke();
    ctxB.beginPath(); ctxB.moveTo(p, 0); ctxB.lineTo(p, size); ctxB.stroke();
    ctxB.beginPath(); ctxB.moveTo(0, p); ctxB.lineTo(size, p); ctxB.stroke();
    ctxR.beginPath(); ctxR.moveTo(p, 0); ctxR.lineTo(p, size); ctxR.stroke();
    ctxR.beginPath(); ctxR.moveTo(0, p); ctxR.lineTo(size, p); ctxR.stroke();
  }

  return {
    map: finalizeTexture(cMap, renderer, true, repeat, repeat),
    bumpMap: finalizeTexture(cBump, renderer, false, repeat, repeat),
    roughnessMap: finalizeTexture(cRough, renderer, false, repeat, repeat),
  };
}

/**
 * Fine anisotropic brushed stainless steel / anodized aluminum texture set.
 */
export function createBrushedMetalMaps(
  renderer: THREE.WebGLRenderer,
  baseHex = '#68778c',
  repeatX = 1,
  repeatY = 1
): PBRMapSet {
  const size = 512;
  const rng = mulberry32(2088);

  const cMap = document.createElement('canvas');
  cMap.width = cMap.height = size;
  const ctxC = cMap.getContext('2d')!;
  ctxC.fillStyle = baseHex;
  ctxC.fillRect(0, 0, size, size);

  const cBump = document.createElement('canvas');
  cBump.width = cBump.height = size;
  const ctxB = cBump.getContext('2d')!;
  ctxB.fillStyle = 'rgb(128,128,128)';
  ctxB.fillRect(0, 0, size, size);

  const cRough = document.createElement('canvas');
  cRough.width = cRough.height = size;
  const ctxR = cRough.getContext('2d')!;
  ctxR.fillStyle = 'rgb(88,88,88)';
  ctxR.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const delta = Math.floor((rng() - 0.5) * 32);
    const alpha = 0.08 + rng() * 0.14;
    ctxC.strokeStyle = delta > 0 ? `rgba(255,255,255,${alpha})` : `rgba(10,16,28,${alpha})`;
    ctxC.lineWidth = 1;
    ctxC.beginPath();
    ctxC.moveTo(0, y + 0.5);
    ctxC.lineTo(size, y + 0.5);
    ctxC.stroke();

    const bv = Math.max(0, Math.min(255, 128 + delta * 1.4));
    ctxB.strokeStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.beginPath();
    ctxB.moveTo(0, y + 0.5);
    ctxB.lineTo(size, y + 0.5);
    ctxB.stroke();

    const rv = Math.max(40, Math.min(140, 88 - delta));
    ctxR.strokeStyle = `rgb(${rv},${rv},${rv})`;
    ctxR.beginPath();
    ctxR.moveTo(0, y + 0.5);
    ctxR.lineTo(size, y + 0.5);
    ctxR.stroke();
  }

  return {
    map: finalizeTexture(cMap, renderer, true, repeatX, repeatY),
    bumpMap: finalizeTexture(cBump, renderer, false, repeatX, repeatY),
    roughnessMap: finalizeTexture(cRough, renderer, false, repeatX, repeatY),
  };
}

/**
 * 2x2 twill carbon fiber weave for scooter trim, fenders, and drone chassis.
 */
export function createCarbonFiberMaps(
  renderer: THREE.WebGLRenderer,
  repeat = 6
): PBRMapSet {
  const size = 128;
  const cell = 16;

  const cMap = document.createElement('canvas');
  cMap.width = cMap.height = size;
  const ctxC = cMap.getContext('2d')!;
  ctxC.fillStyle = '#0d1118';
  ctxC.fillRect(0, 0, size, size);

  const cBump = document.createElement('canvas');
  cBump.width = cBump.height = size;
  const ctxB = cBump.getContext('2d')!;
  ctxB.fillStyle = 'rgb(80,80,80)';
  ctxB.fillRect(0, 0, size, size);

  const cRough = document.createElement('canvas');
  cRough.width = cRough.height = size;
  const ctxR = cRough.getContext('2d')!;
  ctxR.fillStyle = 'rgb(110,110,110)';
  ctxR.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const diag = ((x / cell) + (y / cell)) % 2 === 0;
      const g = diag
        ? ctxC.createLinearGradient(x, y, x + cell, y)
        : ctxC.createLinearGradient(x, y, x, y + cell);
      g.addColorStop(0, '#0f131b');
      g.addColorStop(0.5, '#2b3340');
      g.addColorStop(1, '#0d1118');
      ctxC.fillStyle = g;
      ctxC.fillRect(x, y, cell, cell);

      ctxB.fillStyle = diag ? 'rgb(185,185,185)' : 'rgb(110,110,110)';
      ctxB.fillRect(x + 1, y + 1, cell - 2, cell - 2);

      ctxR.fillStyle = diag ? 'rgb(60,60,60)' : 'rgb(120,120,120)';
      ctxR.fillRect(x, y, cell, cell);
    }
  }

  return {
    map: finalizeTexture(cMap, renderer, true, repeat, repeat),
    bumpMap: finalizeTexture(cBump, renderer, false, repeat, repeat),
    roughnessMap: finalizeTexture(cRough, renderer, false, repeat, repeat),
  };
}

/**
 * Molded rubber tire tread chevron pattern (bump + roughness).
 */
export function createTireTreadMaps(renderer: THREE.WebGLRenderer): PBRMapSet {
  const w = 512;
  const h = 256;

  const cMap = document.createElement('canvas');
  cMap.width = w; cMap.height = h;
  const ctxC = cMap.getContext('2d')!;
  ctxC.fillStyle = '#111419';
  ctxC.fillRect(0, 0, w, h);

  const cBump = document.createElement('canvas');
  cBump.width = w; cBump.height = h;
  const ctxB = cBump.getContext('2d')!;
  ctxB.fillStyle = 'rgb(190,190,190)';
  ctxB.fillRect(0, 0, w, h);

  const cRough = document.createElement('canvas');
  cRough.width = w; cRough.height = h;
  const ctxR = cRough.getContext('2d')!;
  ctxR.fillStyle = 'rgb(215,215,215)';
  ctxR.fillRect(0, 0, w, h);

  // Center circumferential groove
  ctxC.fillStyle = '#07090d';
  ctxC.fillRect(0, h / 2 - 5, w, 10);
  ctxB.fillStyle = 'rgb(25,25,25)';
  ctxB.fillRect(0, h / 2 - 5, w, 10);

  // Angled water-channeling sipes
  ctxC.strokeStyle = '#05070a';
  ctxC.lineWidth = 8;
  ctxB.strokeStyle = 'rgb(20,20,20)';
  ctxB.lineWidth = 9;
  for (let x = -64; x < w + 64; x += 32) {
    ctxC.beginPath(); ctxC.moveTo(x, h / 2 - 12); ctxC.lineTo(x + 22, h / 2 - 78); ctxC.stroke();
    ctxC.beginPath(); ctxC.moveTo(x, h / 2 + 12); ctxC.lineTo(x + 22, h / 2 + 78); ctxC.stroke();
    ctxB.beginPath(); ctxB.moveTo(x, h / 2 - 12); ctxB.lineTo(x + 22, h / 2 - 78); ctxB.stroke();
    ctxB.beginPath(); ctxB.moveTo(x, h / 2 + 12); ctxB.lineTo(x + 22, h / 2 + 78); ctxB.stroke();
  }

  return {
    map: finalizeTexture(cMap, renderer, true, 6, 1),
    bumpMap: finalizeTexture(cBump, renderer, false, 6, 1),
    roughnessMap: finalizeTexture(cRough, renderer, false, 6, 1),
  };
}

/**
 * Stitched micro-pebble automotive leather for scooter saddle.
 */
export function createLeatherMaps(renderer: THREE.WebGLRenderer): PBRMapSet {
  const size = 256;
  const rng = mulberry32(4111);

  const cMap = document.createElement('canvas');
  cMap.width = cMap.height = size;
  const ctxC = cMap.getContext('2d')!;
  ctxC.fillStyle = '#151922';
  ctxC.fillRect(0, 0, size, size);

  const cBump = document.createElement('canvas');
  cBump.width = cBump.height = size;
  const ctxB = cBump.getContext('2d')!;
  ctxB.fillStyle = 'rgb(120,120,120)';
  ctxB.fillRect(0, 0, size, size);

  const cRough = document.createElement('canvas');
  cRough.width = cRough.height = size;
  const ctxR = cRough.getContext('2d')!;
  ctxR.fillStyle = 'rgb(175,175,175)';
  ctxR.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1 + rng() * 1.8;
    const v = 18 + Math.floor(rng() * 16);
    ctxC.fillStyle = `rgb(${v},${v + 3},${v + 9})`;
    ctxC.beginPath(); ctxC.arc(x, y, r, 0, Math.PI * 2); ctxC.fill();

    const bv = 135 + Math.floor(rng() * 65);
    ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.beginPath(); ctxB.arc(x, y, r, 0, Math.PI * 2); ctxB.fill();
  }

  return {
    map: finalizeTexture(cMap, renderer, true, 3, 3),
    bumpMap: finalizeTexture(cBump, renderer, false, 3, 3),
    roughnessMap: finalizeTexture(cRough, renderer, false, 3, 3),
  };
}

/**
 * Louvered industrial cooling vent grille texture with recessed dark slots.
 */
export function createVentGrillTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1b2433';
  ctx.fillRect(0, 0, w, h);

  for (let y = 16; y < h - 16; y += 16) {
    ctx.fillStyle = '#05080f';
    roundRect(ctx, 18, y, w - 36, 9, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(148, 175, 210, 0.25)';
    ctx.fillRect(18, y + 9, w - 36, 2);
  }
  return finalizeTexture(canvas, renderer, true, 1, 1);
}

/**
 * High-resolution scooter TFT glass cockpit display texture.
 */
export function createCockpitDisplayTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#040912';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.5)';
  ctx.lineWidth = 4;
  roundRect(ctx, 10, 10, w - 20, h - 20, 20);
  ctx.stroke();

  // Speedometer arc
  ctx.strokeStyle = 'rgba(30, 58, 88, 0.7)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(138, 138, 82, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();

  ctx.strokeStyle = '#00e5ff';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(138, 138, 82, Math.PI * 0.75, Math.PI * 1.45);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 56px Manrope, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('00', 138, 148);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('KM/H · READY', 138, 182);

  // Right side telemetry
  ctx.textAlign = 'left';
  ctx.fillStyle = '#10b981';
  ctx.font = '700 44px Manrope, system-ui, sans-serif';
  ctx.fillText('94%', 276, 106);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('PACK SOC · 72V', 276, 132);
  ctx.fillStyle = '#00e5ff';
  ctx.font = '700 28px Manrope, system-ui, sans-serif';
  ctx.fillText('118 km', 276, 182);
  ctx.fillStyle = '#64748b';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('RANGE · SPORT MODE', 276, 206);

  return finalizeTexture(canvas, renderer, true, 1, 1);
}

/**
 * Architectural curtain-wall glass facade with realistic mullions and muted
 * randomly illuminated office floors so surrounding cityscapes look genuine.
 */
export function createBuildingFacadeTexture(
  renderer: THREE.WebGLRenderer,
  seed = 77
): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const rng = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#080e1a';
  ctx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 20;
  const cw = w / cols;
  const rh = h / rows;

  for (let r = 0; r < rows; r++) {
    const floorLitChance = rng() > 0.45 ? 0.35 : 0.08;
    for (let c = 0; c < cols; c++) {
      const x = c * cw + 3;
      const y = r * rh + 4;
      const lit = rng() < floorLitChance;
      if (lit) {
        const warm = rng() > 0.55;
        ctx.fillStyle = warm
          ? `rgba(215, 224, 238, ${0.14 + rng() * 0.22})`
          : `rgba(72, 168, 224, ${0.12 + rng() * 0.24})`;
      } else {
        ctx.fillStyle = `rgba(18, 28, 48, ${0.65 + rng() * 0.25})`;
      }
      ctx.fillRect(x, y, cw - 6, rh - 7);
    }
  }

  // Crisp aluminum mullions
  ctx.strokeStyle = '#050810';
  ctx.lineWidth = 2;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath(); ctx.moveTo(c * cw, 0); ctx.lineTo(c * cw, h); ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath(); ctx.moveTo(0, r * rh); ctx.lineTo(w, r * rh); ctx.stroke();
  }

  return finalizeTexture(canvas, renderer, true, 1, 1);
}

/**
 * Realistic urban asphalt terrain texture with aggregate mineral speckle.
 */
export function createAsphaltMaps(renderer: THREE.WebGLRenderer, repeat = 10): PBRMapSet {
  const size = 512;
  const rng = mulberry32(991);
  const cMap = document.createElement('canvas');
  cMap.width = cMap.height = size;
  const ctxC = cMap.getContext('2d')!;
  ctxC.fillStyle = '#0d1118';
  ctxC.fillRect(0, 0, size, size);

  const cBump = document.createElement('canvas');
  cBump.width = cBump.height = size;
  const ctxB = cBump.getContext('2d')!;
  ctxB.fillStyle = 'rgb(120,120,120)';
  ctxB.fillRect(0, 0, size, size);

  const cRough = document.createElement('canvas');
  cRough.width = cRough.height = size;
  const ctxR = cRough.getContext('2d')!;
  ctxR.fillStyle = 'rgb(208,208,208)';
  ctxR.fillRect(0, 0, size, size);

  for (let i = 0; i < 11000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = 10 + Math.floor(rng() * 32);
    ctxC.fillStyle = `rgba(${v},${v + 2},${v + 6},0.45)`;
    ctxC.fillRect(x, y, 2, 2);
    const bv = 70 + Math.floor(rng() * 120);
    ctxB.fillStyle = `rgba(${bv},${bv},${bv},0.5)`;
    ctxB.fillRect(x, y, 2, 2);
  }

  // Subtle city street block markings
  ctxC.strokeStyle = 'rgba(100, 125, 160, 0.16)';
  ctxC.lineWidth = 3;
  ctxC.strokeRect(12, 12, size - 24, size - 24);
  ctxC.beginPath();
  ctxC.moveTo(size / 2, 0); ctxC.lineTo(size / 2, size);
  ctxC.moveTo(0, size / 2); ctxC.lineTo(size, size / 2);
  ctxC.stroke();

  return {
    map: finalizeTexture(cMap, renderer, true, repeat, repeat),
    bumpMap: finalizeTexture(cBump, renderer, false, repeat, repeat),
    roughnessMap: finalizeTexture(cRough, renderer, false, repeat, repeat),
  };
}

/**
 * Realistic green/slate industrial BMS gateway PCB texture with copper traces,
 * IC packages, gold vias, and silkscreen markings.
 */
export function createPcbTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#092a26';
  ctx.fillRect(0, 0, w, h);

  // Fine copper trace bus
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const y = 24 + i * 15;
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(140 + (i % 5) * 28, y);
    ctx.lineTo(165 + (i % 5) * 28, y + (i % 2 === 0 ? 12 : -12));
    ctx.lineTo(w - 24, y + (i % 2 === 0 ? 12 : -12));
    ctx.stroke();
  }

  // IC chips & gold pads
  const chips = [
    [60, 56, 86, 86],
    [195, 78, 120, 120],
    [356, 62, 92, 62],
    [356, 152, 92, 98],
  ];
  chips.forEach(([x, y, cw, ch]) => {
    ctx.fillStyle = '#11161f';
    roundRect(ctx, x, y, cw, ch, 6);
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('VR-OCPP-2.0.1 REV4', 28, 30);
  ctx.fillText('BMS TELEMETRY MCU', 196, 230);

  // Mounting hole rings
  [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]].forEach(([mx, my]) => {
    ctx.fillStyle = '#d4af37';
    ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#05080d';
    ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
  });

  return finalizeTexture(canvas, renderer, true, 1, 1);
}

/**
 * Helper to create a curved, setback architectural skyscraper tower with
 * realistic curtain-wall glass facade and rooftop HVAC penthouse.
 */
export function createRealisticBuilding(
  w: number,
  h: number,
  d: number,
  facadeTex: THREE.Texture
): THREE.Group {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: facadeTex,
    color: 0x8ea6c8,
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x101724,
    metalness: 0.65,
    roughness: 0.55,
  });

  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
  main.position.y = h / 2;
  g.add(main);

  // Architectural crown setback
  const tierH = h * 0.16;
  const setback = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.74, tierH, d * 0.74),
    glassMat
  );
  setback.position.y = h + tierH / 2;
  g.add(setback);

  // Rooftop mechanical parapet
  const parapet = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.42, 0.28, d * 0.42),
    roofMat
  );
  parapet.position.y = h + tierH + 0.14;
  g.add(parapet);

  return g;
}

/**
 * Sculpted miniature EV field service van (replaces blocky box+cone placeholders).
 */
export function createServiceVanModel(
  bodyColor: number,
  accentMat: THREE.MeshStandardMaterial
): THREE.Group {
  const van = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(-0.54, 0.10);
  shape.lineTo(0.56, 0.10);
  shape.quadraticCurveTo(0.62, 0.12, 0.60, 0.24);
  shape.lineTo(0.46, 0.46);
  shape.lineTo(0.24, 0.54);
  shape.lineTo(-0.48, 0.54);
  shape.quadraticCurveTo(-0.56, 0.52, -0.56, 0.42);
  shape.lineTo(-0.56, 0.14);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  bodyGeo.center();
  const body = new THREE.Mesh(
    bodyGeo,
    new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      metalness: 0.78,
      roughness: 0.24,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
  );
  body.position.y = 0.28;
  body.castShadow = true;
  van.add(body);

  // Tinted panoramic windshield glass
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.14, 0.39),
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1628,
      metalness: 0.9,
      roughness: 0.08,
      clearcoat: 1.0,
    })
  );
  glass.position.set(0.32, 0.39, 0);
  glass.rotation.z = -0.52;
  van.add(glass);

  // Side accent livery stripe
  for (const s of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.025, 0.015), accentMat);
    stripe.position.set(-0.04, 0.24, s * 0.255);
    van.add(stripe);
  }

  // Roof utility lightbar
  const rack = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.035, 0.30),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.3 })
  );
  rack.position.set(-0.14, 0.54, 0);
  van.add(rack);

  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.24), accentMat);
  beacon.position.set(0.18, 0.54, 0);
  van.add(beacon);

  // Headlight bar
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.035, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xeffaff, emissive: 0xd9f7ff, emissiveIntensity: 2.5 })
  );
  head.position.set(0.585, 0.22, 0);
  van.add(head);

  // 4 realistic rubber tires with alloy hubs
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0e13, roughness: 0.9, metalness: 0.06 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.2 });
  const wheelCoords: [number, number][] = [
    [0.34, 0.22], [0.34, -0.22],
    [-0.32, 0.22], [-0.32, -0.22],
  ];
  wheelCoords.forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.075, 20), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(wx, 0.115, wz);
    van.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.082, 16), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(wx, 0.115, wz);
    van.add(rim);
  });

  return van;
}
