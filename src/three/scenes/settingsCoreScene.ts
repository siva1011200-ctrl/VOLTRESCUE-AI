import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  CYAN_PULSE,
  HOLO_TEAL,
  NEON_BLUE,
  OBSIDIAN_BG,
  addStudioLightingRig,
  createParticleField,
  createStudioEngine,
} from '../engine';
import { createBrushedMetalMaps } from '../materials';

export interface SettingsCoreSceneController {
  syncSettings: (confidence: number, autoExec: boolean, autoReroute: boolean, autoPack: boolean) => void;
  dispose: () => void;
}

export function mountSettingsCoreScene(container: HTMLElement): SettingsCoreSceneController {
  const engine = createStudioEngine(container, { fov: 38, bgColor: OBSIDIAN_BG, fogDensity: 0.032 });
  const { scene, camera, renderer, isSoftwareGl } = engine;
  camera.position.set(0, 1.25, 5.4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enableZoom = false;
  controls.autoRotate = !isSoftwareGl;
  controls.autoRotateSpeed = 0.45;
  controls.target.set(0, 0, 0);
  controls.update();

  addStudioLightingRig(scene, { keyIntensity: 2.5, rimColor: 0x7ee7ff, isSoftwareGl });

  const steelMaps = createBrushedMetalMaps(renderer, '#5b6a80', 2, 1);
  const titaniumMat = new THREE.MeshPhysicalMaterial({
    map: steelMaps.map,
    bumpMap: steelMaps.bumpMap,
    bumpScale: 0.004,
    metalness: 0.94,
    roughness: 0.24,
    clearcoat: 0.45,
  });

  // Optical sapphire lens core
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b2c44,
    emissive: CYAN_PULSE,
    emissiveIntensity: 0.95,
    metalness: 0.22,
    roughness: 0.06,
    clearcoat: 1.0,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.76, 40, 32), coreMat);
  scene.add(core);

  // Outer machined equatorial containment band with fastener lugs
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.032, 14, 64), titaniumMat);
  band.rotation.x = Math.PI / 2;
  scene.add(band);

  // 3 Concentric precision titanium & glass gimbal rings reacting to toggles
  const ring1Mat = new THREE.MeshStandardMaterial({ color: CYAN_PULSE, emissive: CYAN_PULSE, emissiveIntensity: 1.6 });
  const ring1Group = new THREE.Group();
  ring1Group.add(new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.045, 16, 72), titaniumMat));
  ring1Group.add(new THREE.Mesh(new THREE.TorusGeometry(1.31, 0.012, 10, 72), ring1Mat));
  scene.add(ring1Group);

  const ring2Mat = new THREE.MeshStandardMaterial({ color: NEON_BLUE, emissive: NEON_BLUE, emissiveIntensity: 1.4 });
  const ring2Group = new THREE.Group();
  ring2Group.add(new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.038, 16, 72), titaniumMat));
  ring2Group.add(new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.011, 10, 72), ring2Mat));
  ring2Group.rotation.x = Math.PI / 2.2;
  scene.add(ring2Group);

  const ring3Mat = new THREE.MeshStandardMaterial({ color: HOLO_TEAL, emissive: HOLO_TEAL, emissiveIntensity: 1.5 });
  const ring3Group = new THREE.Group();
  ring3Group.add(new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.032, 16, 72), titaniumMat));
  ring3Group.add(new THREE.Mesh(new THREE.TorusGeometry(1.94, 0.01, 10, 72), ring3Mat));
  ring3Group.rotation.y = Math.PI / 3;
  scene.add(ring3Group);

  // Outer smooth frosted optical glass shield sphere
  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(2.12, 36, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0xaeeeff,
      metalness: 0.05,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.06,
      depthWrite: false,
    })
  );
  scene.add(shield);

  const particles = createParticleField(60, [10, 5, 10], 0xbfeaff, 0.032);
  scene.add(particles);

  let conf = 90;
  let execOn = true;
  let rerouteOn = true;
  let packOn = true;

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

    const factor = 0.6 + ((conf - 75) / 24) * 0.9;
    core.rotation.y += dt * 0.38 * factor;
    band.rotation.z += dt * 0.25;
    ring1Group.rotation.z += dt * (execOn ? 0.85 : 0.12);
    ring2Group.rotation.x += dt * (rerouteOn ? 0.68 : 0.1);
    ring3Group.rotation.y -= dt * (packOn ? 0.72 : 0.1);
    coreMat.emissiveIntensity = 0.45 + ((conf - 75) / 24) * 1.1;
    ring1Mat.emissiveIntensity = execOn ? 1.85 : 0.16;
    ring2Mat.emissiveIntensity = rerouteOn ? 1.65 : 0.16;
    ring3Mat.emissiveIntensity = packOn ? 1.75 : 0.16;
    particles.rotation.y = now * 0.000018;

    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };
  frameId = engine.scheduleNext(tick);

  return {
    syncSettings(confidence, autoExec, autoReroute, autoPack) {
      conf = confidence;
      execOn = autoExec;
      rerouteOn = autoReroute;
      packOn = autoPack;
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
