import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  AMBER_WARN,
  CRIMSON_FAULT,
  CYAN_PULSE,
  EMERALD_OK,
  HOLO_TEAL,
  NEON_BLUE,
  OBSIDIAN_BG,
  addStudioLightingRig,
  createContactShadow,
  createParticleField,
  createStudioEngine,
} from '../engine';
import {
  createBrushedMetalMaps,
  createCarbonFiberMaps,
  createShowroomFloorMaps,
} from '../materials';
import { createSwapStationCabinet } from '../models/scooterModel';

export interface RecoveryWorkflowSceneController {
  setStage: (stageIndex: number) => void;
  dispose: () => void;
}

const STAGE_COLORS = [
  CRIMSON_FAULT, // 0 Detect
  AMBER_WARN,    // 1 Diagnose
  NEON_BLUE,     // 2 Troubleshoot
  CYAN_PULSE,    // 3 Dispatch
  HOLO_TEAL,     // 4 Repair
  EMERALD_OK,    // 5 Verify
];

/**
 * Industrial carbon-fiber autonomous inspection quad-drone with 4 shrouded
 * ducted rotor arms, spinning propellers, and gimbaled LiDAR optical camera.
 */
function createInspectionDrone(renderer: THREE.WebGLRenderer): {
  group: THREE.Group;
  rotors: THREE.Mesh[];
  beaconMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const rotors: THREE.Mesh[] = [];
  const carbonMaps = createCarbonFiberMaps(renderer, 4);

  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: carbonMaps.map,
    bumpMap: carbonMaps.bumpMap,
    bumpScale: 0.008,
    metalness: 0.35,
    roughness: 0.34,
    clearcoat: 0.8,
  });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0x3b485e,
    metalness: 0.9,
    roughness: 0.25,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: CYAN_PULSE,
    emissive: CYAN_PULSE,
    emissiveIntensity: 2.2,
  });

  // Sculpted fuselage shell
  const hull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), carbonMat);
  hull.scale.set(1.35, 0.42, 0.95);
  group.add(hull);

  // Under-belly gimbaled optical/LiDAR camera turret
  const turret = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 16), alloyMat);
  turret.position.set(0.08, -0.13, 0);
  group.add(turret);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 20), beaconMat);
  lens.rotation.z = Math.PI / 2;
  lens.position.set(0.16, -0.13, 0);
  group.add(lens);

  // 4 Shrouded ducted rotor arms
  const offsets: [number, number][] = [
    [0.34, 0.28], [0.34, -0.28],
    [-0.34, 0.28], [-0.34, -0.28],
  ];
  offsets.forEach(([ox, oz]) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.032, 0.048), alloyMat);
    arm.position.set(ox * 0.5, 0.01, oz * 0.5);
    arm.rotation.y = -Math.atan2(oz, ox);
    group.add(arm);

    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 12, 28), carbonMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(ox, 0.03, oz);
    group.add(shroud);

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.008, 0.032),
      new THREE.MeshStandardMaterial({ color: 0x0e1522, metalness: 0.5, roughness: 0.3 })
    );
    blade.position.set(ox, 0.032, oz);
    group.add(blade);
    rotors.push(blade);

    const led = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), beaconMat);
    led.position.set(ox * 1.15, 0.03, oz * 1.15);
    group.add(led);
  });

  return { group, rotors, beaconMat };
}

export function mountRecoveryWorkflowScene(
  container: HTMLElement,
  initialStage: number
): RecoveryWorkflowSceneController {
  const engine = createStudioEngine(container, { fov: 38, bgColor: OBSIDIAN_BG, fogDensity: 0.024 });
  const { scene, camera, renderer, isSoftwareGl } = engine;
  camera.position.set(0.6, 3.3, 8.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4.2;
  controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.target.set(0, 1.35, 0);
  controls.update();

  addStudioLightingRig(scene, { keyIntensity: 2.6, rimColor: 0x7ee7ff, isSoftwareGl });

  const floorMaps = createShowroomFloorMaps(renderer, 9);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 42),
    new THREE.MeshPhysicalMaterial({
      map: floorMaps.map,
      bumpMap: floorMaps.bumpMap,
      bumpScale: 0.008,
      roughnessMap: floorMaps.roughnessMap,
      metalness: 0.25,
      roughness: 0.58,
      clearcoat: 0.35,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const steelMaps = createBrushedMetalMaps(renderer, '#3e4c60', 3, 1);
  const trackRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.25, 0.065, 12, 72),
    new THREE.MeshStandardMaterial({
      map: steelMaps.map,
      metalness: 0.9,
      roughness: 0.28,
    })
  );
  trackRing.rotation.x = Math.PI / 2;
  trackRing.position.y = 0.03;
  scene.add(trackRing);

  // Centerpiece photorealistic Gen-4 EV swap station
  const station = createSwapStationCabinet(renderer);
  station.group.position.set(0, 0, 0);
  scene.add(station.group);
  scene.add(createContactShadow(3.4, 0.72));

  // Precision optical laser scan ring
  const scanRingMat = new THREE.MeshBasicMaterial({
    color: STAGE_COLORS[initialStage] ?? CRIMSON_FAULT,
    transparent: true,
    opacity: 0.72,
  });
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.022, 12, 84), scanRingMat);
  scanRing.rotation.x = Math.PI / 2;
  scanRing.position.y = 1.5;
  scene.add(scanRing);

  // Realistic autonomous carbon inspection drone
  const drone = createInspectionDrone(renderer);
  drone.group.position.set(4.5, 2.2, 2.2);
  scene.add(drone.group);

  // 6 recessed brushed-steel industrial milestone floor pads
  const milestones: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * 4.25;
    const pz = Math.sin(a) * 3.5;

    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.09, 32),
      new THREE.MeshStandardMaterial({
        map: steelMaps.map,
        metalness: 0.88,
        roughness: 0.3,
      })
    );
    pad.position.set(px, 0.045, pz);
    pad.receiveShadow = true;
    scene.add(pad);

    const ledMat = new THREE.MeshStandardMaterial({
      color: STAGE_COLORS[i],
      emissive: STAGE_COLORS[i],
      emissiveIntensity: i <= initialStage ? 1.9 : 0.18,
      roughness: 0.2,
    });
    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 10, 32), ledMat);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.set(px, 0.095, pz);
    scene.add(ledRing);
    milestones.push(ledMat);
  }

  // Smooth optical-glass verification dome (replaces low-poly wireframe sphere)
  const verifyDomeMat = new THREE.MeshPhysicalMaterial({
    color: EMERALD_OK,
    emissive: EMERALD_OK,
    emissiveIntensity: 0.15,
    metalness: 0.05,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const verifyDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.45, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    verifyDomeMat
  );
  scene.add(verifyDome);

  const particles = createParticleField(80, [16, 6, 14], 0xbfeaff, 0.036);
  scene.add(particles);

  let stage = initialStage;
  const ro = new ResizeObserver(() => engine.resize());
  ro.observe(container);
  if (!isSoftwareGl) renderer.compile(scene, camera);

  let frameId = 0;
  let lastTime = performance.now();
  let disposed = false;

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const t = now * 0.001;

    const targetColor = new THREE.Color(STAGE_COLORS[stage] ?? CYAN_PULSE);
    scanRingMat.color.lerp(targetColor, Math.min(1, dt * 4));
    drone.beaconMat.color.lerp(targetColor, Math.min(1, dt * 4));
    drone.beaconMat.emissive.lerp(targetColor, Math.min(1, dt * 4));
    scanRing.position.y = 1.45 + Math.sin(t * (stage === 1 ? 2.6 : 1.25)) * 1.12;

    let dx = 4.6; let dy = 2.55; let dz = 1.65;
    if (stage === 2) { dx = 3.2; dy = 2.15; dz = 1.85; }
    if (stage === 3) { dx = 2.3 + Math.cos(t * 1.1) * 0.7; dy = 1.85; dz = 2.2; }
    if (stage === 4) { dx = -0.3; dy = 1.38 + Math.sin(t * 2) * 0.1; dz = 1.85; }
    if (stage === 5) { dx = Math.cos(t * 0.9) * 3.2; dy = 2.55; dz = Math.sin(t * 0.9) * 2.4; }
    drone.group.position.x = THREE.MathUtils.damp(drone.group.position.x, dx, 3.0, dt);
    drone.group.position.y = THREE.MathUtils.damp(drone.group.position.y, dy, 3.0, dt);
    drone.group.position.z = THREE.MathUtils.damp(drone.group.position.z, dz, 3.0, dt);
    drone.group.lookAt(0, 1.35, 0);
    drone.rotors.forEach((b, i) => {
      b.rotation.y += dt * (i % 2 === 0 ? 28 : -28);
    });

    const pack = station.bayPacks[1];
    if (pack) {
      const targetZ = stage === 2 || stage === 4 ? 0.86 : 0.56;
      pack.position.z = THREE.MathUtils.damp(pack.position.z, targetZ, 3.5, dt);
    }

    milestones.forEach((m, i) => {
      m.emissiveIntensity = i === stage ? 2.4 : i < stage ? 1.15 : 0.15;
    });

    verifyDomeMat.opacity = THREE.MathUtils.damp(verifyDomeMat.opacity, stage === 5 ? 0.12 : 0, 3.0, dt);
    particles.rotation.y = t * 0.015;

    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };
  frameId = engine.scheduleNext(tick);

  return {
    setStage(idx) {
      stage = Math.max(0, Math.min(5, idx));
    },
    dispose() {
      disposed = true;
      engine.cancelFrame(frameId);
      ro.disconnect();
      controls.dispose();
      engine.dispose();
    },
  };
}
