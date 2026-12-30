import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  CRIMSON_FAULT,
  CYAN_PULSE,
  EMERALD_OK,
  HOLO_TEAL,
  OBSIDIAN_BG,
  addStudioLightingRig,
  createLabelTexture,
  createParticleField,
  createStudioEngine,
} from '../engine';
import {
  createAsphaltMaps,
  createBrushedMetalMaps,
  createBuildingFacadeTexture,
  createRealisticBuilding,
} from '../materials';

export interface DriverImpactSceneController {
  setSelectedRoute: (riderId: string, altLabel: string) => void;
  dispose: () => void;
}

function createMiniHub(
  steelMat: THREE.Material,
  statusHex: number
): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.74, 0.08, 32),
    new THREE.MeshStandardMaterial({ color: 0x161f2e, roughness: 0.72 })
  );
  pad.position.y = 0.04;
  g.add(pad);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.96, 0.36), steelMat);
  cab.position.y = 0.52;
  cab.castShadow = true;
  g.add(cab);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 0.58), steelMat);
  canopy.position.set(0, 1.04, 0.06);
  g.add(canopy);
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.036, 0.04),
    new THREE.MeshStandardMaterial({
      color: statusHex,
      emissive: statusHex,
      emissiveIntensity: 2.1,
    })
  );
  led.position.set(0, 1.00, 0.33);
  g.add(led);
  return g;
}

export function mountDriverImpactScene(container: HTMLElement): DriverImpactSceneController {
  const engine = createStudioEngine(container, { fov: 38, bgColor: OBSIDIAN_BG, fogDensity: 0.022 });
  const { scene, camera, renderer, isSoftwareGl } = engine;
  camera.position.set(0, 6.0, 10.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.autoRotate = !isSoftwareGl;
  controls.autoRotateSpeed = 0.26;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.target.set(0, 0.7, 0);
  controls.update();

  addStudioLightingRig(scene, { keyIntensity: 2.5, rimColor: 0x7ee7ff, isSoftwareGl });

  const asphalt = createAsphaltMaps(renderer, 10);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshStandardMaterial({
      map: asphalt.map,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.012,
      roughnessMap: asphalt.roughnessMap,
      metalness: 0.12,
      roughness: 0.88,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const facadeTex = createBuildingFacadeTexture(renderer, 63);
  const bgCoords: [number, number, number][] = [
    [-6.8, -4.6, 2.2], [-3.2, -5.8, 3.0], [1.8, -5.6, 2.5], [6.4, -4.2, 2.8],
    [6.6, 3.8, 2.0], [-6.6, 3.8, 2.4],
  ];
  bgCoords.forEach(([x, z, h]) => {
    const b = createRealisticBuilding(1.2, h, 1.1, facadeTex);
    b.position.set(x, 0, z);
    scene.add(b);
  });

  const steelMaps = createBrushedMetalMaps(renderer, '#5b6a80', 1, 1);
  const steelMat = new THREE.MeshPhysicalMaterial({
    map: steelMaps.map,
    metalness: 0.9,
    roughness: 0.28,
    clearcoat: 0.35,
  });

  // Faulted hub (left-center)
  const faultPos = new THREE.Vector3(-3.6, 0, 0.4);
  const faultHub = createMiniHub(steelMat, CRIMSON_FAULT);
  faultHub.position.copy(faultPos);
  scene.add(faultHub);
  const faultSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createLabelTexture('FAULT HUB', 'REROUTING', '#ff5a6e'),
      transparent: true,
      depthWrite: false,
    })
  );
  faultSprite.scale.set(1.9, 0.56, 1);
  faultSprite.position.set(faultPos.x, 1.95, faultPos.z);
  scene.add(faultSprite);

  const altPositions = [
    { key: 'ST-305', pos: new THREE.Vector3(3.4, 0, -2.0), label: 'ST-305' },
    { key: 'ST-118', pos: new THREE.Vector3(4.2, 0, 1.2), label: 'ST-118' },
    { key: 'ST-610', pos: new THREE.Vector3(1.2, 0, 3.0), label: 'ST-610' },
    { key: 'ST-224', pos: new THREE.Vector3(0.4, 0, -3.1), label: 'ST-224' },
  ];

  const curves: { key: string; curve: THREE.QuadraticBezierCurve3; mat: THREE.MeshBasicMaterial; pod: THREE.Mesh }[] = [];

  altPositions.forEach((alt, idx) => {
    const tower = createMiniHub(steelMat, EMERALD_OK);
    tower.position.copy(alt.pos);
    scene.add(tower);

    const lbl = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createLabelTexture(alt.label, 'READY', '#10b981'),
        transparent: true,
        depthWrite: false,
      })
    );
    lbl.scale.set(1.45, 0.44, 1);
    lbl.position.set(alt.pos.x, 1.8, alt.pos.z);
    scene.add(lbl);

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(faultPos.x, 0.9, faultPos.z),
      new THREE.Vector3((faultPos.x + alt.pos.x) / 2, 2.25 + idx * 0.25, (faultPos.z + alt.pos.z) / 2),
      new THREE.Vector3(alt.pos.x, 0.9, alt.pos.z)
    );
    const mat = new THREE.MeshBasicMaterial({
      color: idx === 0 ? CYAN_PULSE : HOLO_TEAL,
      transparent: true,
      opacity: idx === 0 ? 0.9 : 0.3,
    });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.032, 8, false), mat));

    const pod = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.06, 0.18, 4, 8),
      new THREE.MeshBasicMaterial({ color: 0xf4fbff })
    );
    scene.add(pod);
    curves.push({ key: alt.key, curve, mat, pod });
  });

  const particles = createParticleField(60, [16, 5, 14], 0xbfeaff, 0.032);
  scene.add(particles);

  let activeKey = 'ST-305';
  const ro = new ResizeObserver(() => engine.resize());
  ro.observe(container);
  if (!isSoftwareGl) renderer.compile(scene, camera);

  let frameId = 0;
  let disposed = false;

  const tick = () => {
    if (disposed) return;
    const t = performance.now() * 0.001;
    curves.forEach((c, idx) => {
      const isActive = c.key === activeKey;
      c.mat.color.setHex(isActive ? CYAN_PULSE : HOLO_TEAL);
      c.mat.opacity = isActive ? 0.92 : 0.24;
      const u = (t * (isActive ? 0.52 : 0.26) + idx * 0.21) % 1;
      c.curve.getPointAt(u, c.pod.position);
      const tangent = c.curve.getTangentAt(u);
      c.pod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      c.pod.scale.setScalar(isActive ? 1.15 : 0.65);
    });
    particles.rotation.y = t * 0.012;
    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };
  frameId = engine.scheduleNext(tick);

  return {
    setSelectedRoute(_riderId, altLabel) {
      activeKey = altLabel.split(' · ')[0] || 'ST-305';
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
