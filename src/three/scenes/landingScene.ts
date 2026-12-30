import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  CYAN_PULSE,
  OBSIDIAN_BG,
  addStudioLightingRig,
  createContactShadow,
  createParticleField,
  createRadialGlowTexture,
  createStudioEngine,
} from '../engine';
import {
  createBrushedMetalMaps,
  createBuildingFacadeTexture,
  createRealisticBuilding,
  createShowroomFloorMaps,
} from '../materials';
import { createElectricScooter, createSwapStationCabinet } from '../models/scooterModel';

export type LandingCameraPreset = 'hero' | 'closeup' | 'side' | 'overhead';

export interface LandingSceneController {
  setPreset: (preset: LandingCameraPreset) => void;
  setAutoRotate: (enabled: boolean) => void;
  setThermal: (enabled: boolean) => void;
  dispose: () => void;
}

const PRESETS: Record<
  LandingCameraPreset,
  { pos: THREE.Vector3; target: THREE.Vector3 }
> = {
  hero: { pos: new THREE.Vector3(3.6, 2.05, 6.1), target: new THREE.Vector3(0.45, 0.96, 0.05) },
  closeup: { pos: new THREE.Vector3(2.95, 1.3, 2.75), target: new THREE.Vector3(1.65, 0.88, 0.52) },
  side: { pos: new THREE.Vector3(5.6, 1.32, 0.72), target: new THREE.Vector3(1.45, 0.86, 0.48) },
  overhead: { pos: new THREE.Vector3(0.8, 7.6, 5.2), target: new THREE.Vector3(0.25, 0.55, 0.0) },
};

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

export function mountLandingScene(container: HTMLElement): LandingSceneController {
  const engine = createStudioEngine(container, {
    fov: 38,
    bgColor: OBSIDIAN_BG,
    fogDensity: 0.022,
    exposure: 1.24,
  });
  const { scene, camera, renderer, isSoftwareGl } = engine;

  camera.position.copy(PRESETS.hero.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 2.4;
  controls.maxDistance = 12;
  controls.maxPolarAngle = Math.PI / 2 - 0.035;
  controls.target.copy(PRESETS.hero.target);
  controls.update();

  // Studio automotive showroom lighting rig
  const lights = addStudioLightingRig(scene, {
    keyColor: 0xfff8f2,
    keyIntensity: 2.9,
    rimColor: 0x7ee7ff,
    isSoftwareGl,
  });

  // Mouse-responsive sculpted overhead fill spot
  const sweepLight = new THREE.PointLight(0xd9f6ff, 18, 16, 1.7);
  sweepLight.position.set(2.2, 4.4, 2.6);
  scene.add(sweepLight);

  // Honed dark basalt showroom floor tiles (real roughness + bump)
  const floorMaps = createShowroomFloorMaps(renderer, 10);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 58),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: floorMaps.map,
      bumpMap: floorMaps.bumpMap,
      bumpScale: 0.008,
      roughnessMap: floorMaps.roughnessMap,
      metalness: 0.28,
      roughness: 0.56,
      clearcoat: 0.45,
      clearcoatRoughness: 0.28,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Overhead automotive studio linear LED light bar truss (stationary)
  const fixtureMat = new THREE.MeshStandardMaterial({
    color: 0x1a2230,
    metalness: 0.85,
    roughness: 0.3,
  });
  const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xedf9ff });
  for (const zOff of [-1.8, 1.6]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 0.34), fixtureMat);
    housing.position.set(0.3, 5.4, zOff);
    scene.add(housing);
    const diffuser = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.22), ledStripMat);
    diffuser.rotation.x = Math.PI / 2;
    diffuser.position.set(0.3, 5.325, zOff);
    scene.add(diffuser);
  }

  // Stationary distant skyline with realistic curtain-wall glass skyscrapers
  const facadeTexA = createBuildingFacadeTexture(renderer, 77);
  const facadeTexB = createBuildingFacadeTexture(renderer, 193);
  const cityGroup = new THREE.Group();
  const towerCount = 18;
  for (let i = 0; i < towerCount; i++) {
    const angle = (i / towerCount) * Math.PI * 2 + 0.15;
    // Keep foreground clear behind camera
    if (Math.sin(angle) > 0.72) continue;
    const dist = 17 + (i % 3) * 4.5;
    const h = 7 + ((i * 29) % 13);
    const w = 2.6 + (i % 3) * 1.1;
    const d = 2.4 + (i % 2) * 1.0;
    const building = createRealisticBuilding(w, h, d, i % 2 === 0 ? facadeTexA : facadeTexB);
    building.position.set(Math.cos(angle) * dist, -0.02, Math.sin(angle) * dist);
    building.rotation.y = -angle;
    cityGroup.add(building);
  }
  scene.add(cityGroup);

  // Curved glass showroom perimeter curb / architectural divider
  const backWallMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1422,
    metalness: 0.72,
    roughness: 0.38,
    side: THREE.BackSide,
  });
  const wallArc = new THREE.Mesh(
    new THREE.CylinderGeometry(14.5, 14.5, 0.42, 64, 1, true, Math.PI * 0.55, Math.PI * 1.9),
    backWallMat
  );
  wallArc.position.y = 0.21;
  scene.add(wallArc);

  // Stationary industrial Gen-4 EV battery swapping station cabinet
  const station = createSwapStationCabinet(renderer);
  station.group.position.set(-1.38, 0, -0.78);
  station.group.rotation.y = 0.26;
  scene.add(station.group);
  const stationShadow = createContactShadow(3.3, 0.76);
  stationShadow.position.set(-1.38, 0.006, -0.78);
  scene.add(stationShadow);

  // Machined brushed-aluminum circular showroom turntable pedestal under scooter ONLY
  const padPos = new THREE.Vector3(1.72, 0, 0.52);
  const steelMaps = createBrushedMetalMaps(renderer, '#4a5668', 3, 1);
  const pedestalBase = new THREE.Group();
  pedestalBase.position.copy(padPos);
  scene.add(pedestalBase);

  // Outer stationary chamfered bezel ring
  const outerBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(1.64, 1.74, 0.09, 64),
    new THREE.MeshPhysicalMaterial({
      map: steelMaps.map,
      bumpMap: steelMaps.bumpMap,
      bumpScale: 0.004,
      metalness: 0.9,
      roughness: 0.28,
      clearcoat: 0.4,
    })
  );
  outerBezel.position.y = 0.045;
  outerBezel.receiveShadow = true;
  outerBezel.castShadow = true;
  pedestalBase.add(outerBezel);

  // Recessed LED perimeter accent strip
  const ringOuterMat = new THREE.MeshStandardMaterial({
    color: CYAN_PULSE,
    emissive: CYAN_PULSE,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });
  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.016, 12, 72),
    ringOuterMat
  );
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = 0.092;
  pedestalBase.add(ringOuter);

  // Subtle floor pool glow around pedestal
  const padGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.2),
    new THREE.MeshBasicMaterial({
      map: createRadialGlowTexture('#00e5ff', 0.24),
      transparent: true,
      depthWrite: false,
    })
  );
  padGlow.rotation.x = -Math.PI / 2;
  padGlow.position.y = 0.008;
  pedestalBase.add(padGlow);

  // Precision machined degree tick markers around stationary bezel
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x8cb8d8 });
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(major ? 0.016 : 0.009, 0.006, major ? 0.08 : 0.045),
      tickMat
    );
    tick.position.set(Math.sin(a) * 1.48, 0.093, Math.cos(a) * 1.48);
    tick.rotation.y = a;
    pedestalBase.add(tick);
  }

  // Independent rotating inner turntable deck + photorealistic electric scooter ONLY
  const scooterPivot = new THREE.Group();
  scooterPivot.position.set(padPos.x, 0.09, padPos.z);
  scene.add(scooterPivot);

  const innerDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.42, 0.012, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1019,
      metalness: 0.72,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );
  innerDeck.position.y = 0.004;
  innerDeck.receiveShadow = true;
  scooterPivot.add(innerDeck);

  const scooter = createElectricScooter({ renderer });
  scooter.group.position.set(0, 0.01, 0);
  scooterPivot.add(scooter.group);
  const scooterShadow = createContactShadow(1.32, 0.72);
  scooterShadow.position.y = 0.012;
  scooterPivot.add(scooterShadow);

  // Very subtle atmospheric dust motes
  const particles = createParticleField(90, [16, 6, 14], 0xcceeff, 0.036);
  scene.add(particles);

  let autoRotate = true;
  let thermalMode = false;
  let activeTransition = false;
  let pointerX = 0;
  let pointerY = 0;
  _targetPos.copy(PRESETS.hero.pos);
  _targetLook.copy(PRESETS.hero.target);

  controls.addEventListener('start', () => {
    activeTransition = false;
  });

  const onPointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  const ro = new ResizeObserver(() => engine.resize());
  ro.observe(container);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let frameId = 0;
  let lastTime = performance.now();
  let disposed = false;

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const t = now * 0.001;

    // Independently rotate ONLY the electric scooter around its vertical axis
    if (autoRotate) {
      scooterPivot.rotation.y += dt * 0.52;
    }

    // Subtle motorized breathing of Bay #2 battery pack
    const pack2 = station.bayPacks[1];
    if (pack2) {
      pack2.position.z = 0.65 + Math.sin(t * 1.35) * 0.055;
    }

    particles.rotation.y = t * 0.015;

    sweepLight.position.x = THREE.MathUtils.damp(sweepLight.position.x, padPos.x + pointerX * 2.2, 3.2, dt);
    sweepLight.position.z = THREE.MathUtils.damp(sweepLight.position.z, padPos.z + pointerY * 1.8, 3.2, dt);

    const desiredRim = thermalMode ? 0xf59e0b : 0x7ee7ff;
    lights.cyanRim.color.lerp(new THREE.Color(desiredRim), Math.min(1, dt * 4));
    sweepLight.color.lerp(new THREE.Color(thermalMode ? 0xf59e0b : 0xd9f6ff), Math.min(1, dt * 4));
    ringOuterMat.emissive.lerp(new THREE.Color(thermalMode ? 0xf59e0b : CYAN_PULSE), Math.min(1, dt * 4));

    if (activeTransition) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.5, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 4.5, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 4.5, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 4.5, dt);
      if (camera.position.distanceTo(_targetPos) < 0.03) {
        activeTransition = false;
      }
    }

    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };

  frameId = engine.scheduleNext(tick);

  return {
    setPreset(preset) {
      const p = PRESETS[preset];
      _targetPos.copy(p.pos);
      _targetLook.copy(p.target);
      activeTransition = true;
    },
    setAutoRotate(enabled) {
      autoRotate = enabled;
    },
    setThermal(enabled) {
      thermalMode = enabled;
      scooter.bodyMat.color.setHex(enabled ? 0x261a12 : 0x101826);
      scooter.accentMat.emissive.setHex(enabled ? 0xf59e0b : CYAN_PULSE);
    },
    dispose() {
      disposed = true;
      engine.cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      engine.dispose();
    },
  };
}
