import * as THREE from 'three';

export const OBSIDIAN_BG = 0x050811;
export const MIDNIGHT_NAVY = 0x090f1d;
export const CYAN_PULSE = 0x00e5ff;
export const NEON_BLUE = 0x3b82f6;
export const HOLO_TEAL = 0x14b8a6;
export const EMERALD_OK = 0x10b981;
export const AMBER_WARN = 0xf59e0b;
export const CRIMSON_FAULT = 0xff5a6e;
export const SLATE_OFFLINE = 0x64748b;

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Custom automotive-showroom PMREM environment built from overhead linear LED
 * softboxes, warm/cool studio bounce cards, and dark floor horizon so clearcoat
 * paint, chrome, brushed steel, and glass exhibit crisp real-world reflections.
 */
function buildShowroomEnvScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x04070e);

  const addPanel = (
    w: number,
    h: number,
    color: number,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0]
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  // Overhead longitudinal automotive softbox light strips
  addPanel(22, 2.2, 0xf2f7ff, 5.2, [0, 11, -2.5], [0, 0, 0]);
  addPanel(22, 1.8, 0xe8f4ff, 4.4, [0, 11, 3.8], [0, 0, 0]);
  addPanel(16, 1.1, 0x99ecff, 3.6, [-6.5, 9.5, 0], [0, 0, 0]);

  // Tall side rim diffusers for crisp metallic body edge highlights
  addPanel(3.6, 12, 0xd8eeff, 3.2, [13, 4.5, 7], [0, 1.5, 0]);
  addPanel(3.2, 10, 0x00d9ff, 2.6, [-13, 4.0, -5], [0, 1.5, 0]);
  addPanel(12, 2.8, 0xc8e0ff, 2.2, [0, 3.5, 14], [0, 1, 0]);
  addPanel(14, 3.2, 0x1a3f66, 2.0, [0, 4.0, -14], [0, 1, 0]);

  // Subtle dark slate bounce ground so lower panels don't clip to dead black
  addPanel(40, 40, 0x101828, 0.85, [0, -6, 0], [0, 0, 0]);

  // Accent overhead ring strip for showroom turntable gloss
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 5.2, 48),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xdcf6ff).multiplyScalar(2.8),
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 9.2, 0);
  envScene.add(ring);

  return envScene;
}

export interface StudioEngine {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  isSoftwareGl: boolean;
  resize: () => void;
  dispose: () => void;
  scheduleNext: (cb: () => void) => number;
  cancelFrame: (id: number) => void;
}

export function createStudioEngine(
  container: HTMLElement,
  opts: {
    fov?: number;
    near?: number;
    far?: number;
    bgColor?: number;
    fogDensity?: number;
    exposure?: number;
    alpha?: boolean;
  } = {}
): StudioEngine {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: opts.alpha ?? false,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1.18;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const bg = opts.bgColor ?? OBSIDIAN_BG;
  if (!opts.alpha) {
    scene.background = new THREE.Color(bg);
  }
  scene.fog = new THREE.FogExp2(bg, opts.fogDensity ?? 0.028);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const envScene = buildShowroomEnvScene();
  const envTex = pmremGenerator.fromScene(envScene, 0.025).texture;
  scene.environment = envTex;
  envScene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(
    opts.fov ?? 38,
    width / height,
    opts.near ?? 0.08,
    opts.far ?? 180
  );

  const resize = () => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  let timerHandle = 0;
  let rafHandle = 0;

  const scheduleNext = (cb: () => void): number => {
    if (isSoftwareGl) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (!sync) {
            timerHandle = window.setTimeout(cb, 80);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            timerHandle = window.setTimeout(poll, 8);
          } else {
            gl.deleteSync(sync);
            timerHandle = window.setTimeout(cb, 80);
          }
        };
        timerHandle = window.setTimeout(poll, 8);
        return timerHandle;
      }
      timerHandle = window.setTimeout(cb, 90);
      return timerHandle;
    }
    rafHandle = window.requestAnimationFrame(cb);
    return rafHandle;
  };

  const cancelFrame = (id: number) => {
    window.cancelAnimationFrame(id);
    window.cancelAnimationFrame(rafHandle);
    window.clearTimeout(id);
    window.clearTimeout(timerHandle);
  };

  const dispose = () => {
    window.cancelAnimationFrame(rafHandle);
    window.clearTimeout(timerHandle);
    const disposedTextures = new Set<THREE.Texture>();
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.Points).isPoints || (obj as THREE.Sprite).isSprite) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => disposeMaterial(m, disposedTextures));
        } else if (mat) {
          disposeMaterial(mat, disposedTextures);
        }
      }
    });
    envTex.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return { renderer, scene, camera, isSoftwareGl, resize, dispose, scheduleNext, cancelFrame };
}

function disposeMaterial(mat: THREE.Material, seen: Set<THREE.Texture>) {
  const m = mat as THREE.MeshPhysicalMaterial;
  const maps = [
    m.map,
    m.normalMap,
    m.bumpMap,
    m.roughnessMap,
    m.metalnessMap,
    m.emissiveMap,
    m.aoMap,
    m.alphaMap,
  ];
  for (const tex of maps) {
    if (tex && !seen.has(tex)) {
      seen.add(tex);
      tex.dispose();
    }
  }
  mat.dispose();
}

export function createGridTexture(
  renderer: THREE.WebGLRenderer,
  opts: { lineColor?: string; bgColor?: string; cells?: number; accentColor?: string } = {}
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = opts.bgColor ?? '#080d16';
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural stone/concrete grain instead of flat Tron fill
  for (let i = 0; i < 3800; i++) {
    const x = (i * 73) % size;
    const y = (i * 197 + Math.floor(i / 7) * 19) % size;
    const alpha = 0.015 + ((i * 29) % 10) * 0.0025;
    ctx.fillStyle = i % 2 === 0 ? `rgba(180, 200, 225, ${alpha})` : `rgba(0, 0, 0, ${alpha * 1.4})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const cells = opts.cells ?? 4;
  const step = size / cells;
  ctx.strokeStyle = opts.lineColor ?? 'rgba(120, 155, 190, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= cells; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  ctx.strokeStyle = opts.accentColor ?? 'rgba(0, 229, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

export function createRadialGlowTexture(
  hexColor = '#00e5ff',
  innerAlpha = 0.85
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, hexToRgba(hexColor, innerAlpha));
  grad.addColorStop(0.32, hexToRgba(hexColor, innerAlpha * 0.42));
  grad.addColorStop(0.68, hexToRgba(hexColor, innerAlpha * 0.11));
  grad.addColorStop(1, hexToRgba(hexColor, 0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLabelTexture(
  title: string,
  subtitle = '',
  accentHex = '#00e5ff'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext('2d')!;

  // Sleek dark anodized glass badge with hairline accent bar
  ctx.fillStyle = 'rgba(6, 11, 22, 0.9)';
  roundRect(ctx, 12, 12, 488, 124, 16);
  ctx.fill();

  ctx.strokeStyle = 'rgba(180, 210, 240, 0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Left vertical precision accent line
  ctx.fillStyle = accentHex;
  roundRect(ctx, 26, 30, 7, 88, 4);
  ctx.fill();

  ctx.fillStyle = '#edf2f9';
  ctx.font = '700 40px Manrope, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 52, subtitle ? 56 : 74);

  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = '600 25px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, 52, 98);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createParticleField(
  count = 100,
  spread: [number, number, number] = [24, 10, 24],
  color = 0xbfeaff,
  size = 0.042
): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread[0];
    positions[i * 3 + 1] = Math.random() * spread[1] + 0.4;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread[2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

export function createContactShadow(
  radius = 2.6,
  opacity = 0.7,
  color = '#000000'
): THREE.Mesh {
  const tex = createRadialGlowTexture(color, opacity);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.006;
  return mesh;
}

export function createStationAccentTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Deep anti-glare OLED bezel background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 1024);
  bgGrad.addColorStop(0, '#070e1b');
  bgGrad.addColorStop(0.5, '#050a14');
  bgGrad.addColorStop(1, '#081120');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle metallic outer frame + corner ticks
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.5)';
  ctx.lineWidth = 4;
  roundRect(ctx, 20, 20, 472, 984, 24);
  ctx.stroke();

  // Header bar
  ctx.fillStyle = '#edf3fa';
  ctx.font = '800 38px Manrope, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VOLTRESCUE', 48, 86);
  ctx.fillStyle = '#00e5ff';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('GEN-4 SWAP UNIT', 48, 120);

  // Online dot
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(432, 82, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText('ONLINE', 456, 120);

  // Thin divider
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 152);
  ctx.lineTo(464, 152);
  ctx.stroke();

  // Crisp charge gauge ring
  ctx.strokeStyle = 'rgba(30, 58, 88, 0.85)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(256, 336, 124, 0, Math.PI * 2);
  ctx.stroke();

  const arcGrad = ctx.createLinearGradient(132, 212, 380, 460);
  arcGrad.addColorStop(0, '#00e5ff');
  arcGrad.addColorStop(1, '#10b981');
  ctx.strokeStyle = arcGrad;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(256, 336, 124, -Math.PI / 2, Math.PI * 1.38);
  ctx.stroke();

  ctx.fillStyle = '#f1f5f9';
  ctx.textAlign = 'center';
  ctx.font = '800 76px Manrope, system-ui, sans-serif';
  ctx.fillText('96%', 256, 332);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('STATION SOC', 256, 386);

  // Real battery slot mini matrix (8 bays)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('BAY TELEMETRY', 48, 534);

  const labels = ['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08'];
  const vals = [100, 88, 98, 94, 100, 72, 99, 96];
  for (let i = 0; i < 8; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 48 + col * 218;
    const y = 562 + row * 72;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    roundRect(ctx, x, y, 198, 56, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(labels[i], x + 16, y + 35);

    ctx.fillStyle = vals[i] >= 90 ? '#10b981' : vals[i] >= 80 ? '#00e5ff' : '#f59e0b';
    ctx.textAlign = 'right';
    ctx.fillText(`${vals[i]}%`, x + 182, y + 35);
    ctx.textAlign = 'left';
  }

  // Bottom electrical metrics strip
  ctx.fillStyle = '#64748b';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('BUS: 72.4V DC', 48, 902);
  ctx.textAlign = 'right';
  ctx.fillText('TEMP: 28.4°C', 464, 902);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00e5ff';
  ctx.font = '700 24px Manrope, system-ui, sans-serif';
  ctx.fillText('TAP RFID TO SWAP', 256, 956);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

export function addStudioLightingRig(
  scene: THREE.Scene,
  opts: { keyColor?: number; keyIntensity?: number; rimColor?: number; isSoftwareGl?: boolean } = {}
) {
  const hemi = new THREE.HemisphereLight(0xdceaff, 0x0b1220, 0.85);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(opts.keyColor ?? 0xfff8f0, opts.keyIntensity ?? 2.8);
  key.position.set(6.5, 11.5, 7.5);
  if (!opts.isSoftwareGl) {
    key.castShadow = true;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 36;
    const d = 10;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.00035;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 2.5;
  }
  scene.add(key);

  // Cool architectural rim light sculpting metallic silhouettes
  const cyanRim = new THREE.DirectionalLight(opts.rimColor ?? 0x8be9ff, 2.0);
  cyanRim.position.set(-8, 5.5, -6.5);
  scene.add(cyanRim);

  // Subtle side fill separating dark tire/chassis surfaces from floor
  const sideFill = new THREE.DirectionalLight(0x6da4ff, 0.95);
  sideFill.position.set(-6, 3.2, 8);
  scene.add(sideFill);

  const blueFill = new THREE.PointLight(NEON_BLUE, 14, 24, 1.8);
  blueFill.position.set(5.5, 4.2, -4.5);
  scene.add(blueFill);

  return { hemi, key, cyanRim, blueFill };
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
