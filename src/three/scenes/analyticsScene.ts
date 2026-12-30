import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  CYAN_PULSE,
  HOLO_TEAL,
  NEON_BLUE,
  OBSIDIAN_BG,
  addStudioLightingRig,
  createContactShadow,
  createParticleField,
  createStudioEngine,
} from '../engine';
import { createBrushedMetalMaps, createShowroomFloorMaps } from '../materials';

export interface AnalyticsBarPoint {
  label: string;
  ai: number;
  field: number;
  mttr: number;
}

export interface AnalyticsSceneController {
  setSeries: (series: AnalyticsBarPoint[]) => void;
  dispose: () => void;
}

export function mountAnalyticsScene(
  container: HTMLElement,
  initialSeries: AnalyticsBarPoint[]
): AnalyticsSceneController {
  const engine = createStudioEngine(container, { fov: 38, bgColor: OBSIDIAN_BG, fogDensity: 0.024 });
  const { scene, camera, renderer, isSoftwareGl } = engine;
  camera.position.set(5.2, 4.9, 8.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.autoRotate = !isSoftwareGl;
  controls.autoRotateSpeed = 0.28;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.target.set(0, 1.35, 0);
  controls.update();

  addStudioLightingRig(scene, { keyIntensity: 2.5, rimColor: 0x7ee7ff, isSoftwareGl });

  const floorMaps = createShowroomFloorMaps(renderer, 9);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshPhysicalMaterial({
      map: floorMaps.map,
      bumpMap: floorMaps.bumpMap,
      bumpScale: 0.008,
      roughnessMap: floorMaps.roughnessMap,
      metalness: 0.28,
      roughness: 0.56,
      clearcoat: 0.35,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const steelMaps = createBrushedMetalMaps(renderer, '#4a5a70', 2, 1);
  const titaniumMat = new THREE.MeshPhysicalMaterial({
    map: steelMaps.map,
    metalness: 0.92,
    roughness: 0.26,
    clearcoat: 0.4,
  });

  // Machined brushed-aluminum base plinth
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.14, 2.8),
    titaniumMat
  );
  basePlate.position.y = 0.07;
  basePlate.receiveShadow = true;
  scene.add(basePlate);
  scene.add(createContactShadow(4.6, 0.6));

  const bezelRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.45, 0.025, 12, 84),
    titaniumMat
  );
  bezelRing.rotation.x = Math.PI / 2;
  bezelRing.position.y = 0.025;
  scene.add(bezelRing);

  const barsGroup = new THREE.Group();
  scene.add(barsGroup);

  const particles = createParticleField(60, [14, 6, 14], 0xbfeaff, 0.032);
  scene.add(particles);

  let targets: {
    aiMesh: THREE.Mesh;
    fieldMesh: THREE.Mesh;
    aiCap: THREE.Mesh;
    fieldCap: THREE.Mesh;
    aiH: number;
    fieldH: number;
  }[] = [];

  const rebuildBars = (series: AnalyticsBarPoint[]) => {
    while (barsGroup.children.length) {
      const c = barsGroup.children[0] as THREE.Mesh;
      barsGroup.remove(c);
      c.geometry?.dispose();
    }
    targets = [];
    const maxTotal = Math.max(...series.map((s) => s.ai + s.field), 1);
    const span = Math.min(6.2, series.length * 1.15);
    const step = series.length > 1 ? span / (series.length - 1) : 0;

    const linePts: THREE.Vector3[] = [];
    series.forEach((pt, idx) => {
      const x = -span / 2 + idx * step;
      const aiH = (pt.ai / maxTotal) * 3.0 + 0.18;
      const fieldH = (pt.field / maxTotal) * 3.0 + 0.12;

      // Translucent architectural glass-and-metal column for AI autonomous share
      const aiMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.31, 1, 28),
        new THREE.MeshPhysicalMaterial({
          color: 0x0a3954,
          emissive: CYAN_PULSE,
          emissiveIntensity: 0.42,
          metalness: 0.35,
          roughness: 0.1,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.88,
        })
      );
      aiMesh.position.set(x, 0.14, 0);
      aiMesh.castShadow = true;
      barsGroup.add(aiMesh);

      const aiCap = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.015, 10, 28),
        new THREE.MeshBasicMaterial({ color: CYAN_PULSE })
      );
      aiCap.rotation.x = Math.PI / 2;
      barsGroup.add(aiCap);

      // Stacked cobalt glass-and-metal segment for field tech dispatch share
      const fieldMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.27, 1, 28),
        new THREE.MeshPhysicalMaterial({
          color: 0x162b5c,
          emissive: NEON_BLUE,
          emissiveIntensity: 0.35,
          metalness: 0.42,
          roughness: 0.12,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.88,
        })
      );
      fieldMesh.position.set(x, 0.14, 0);
      fieldMesh.castShadow = true;
      barsGroup.add(fieldMesh);

      const fieldCap = new THREE.Mesh(
        new THREE.TorusGeometry(0.25, 0.015, 10, 28),
        new THREE.MeshBasicMaterial({ color: NEON_BLUE })
      );
      fieldCap.rotation.x = Math.PI / 2;
      barsGroup.add(fieldCap);

      // Ground collar ring
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.38, 0.05, 28),
        titaniumMat
      );
      collar.position.set(x, 0.165, 0);
      barsGroup.add(collar);

      // Hairline vertical drop pin to MTTR spline ribbon
      const topY = aiH + fieldH + 0.72;
      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, topY - 0.14, 8),
        new THREE.MeshBasicMaterial({ color: HOLO_TEAL, transparent: true, opacity: 0.38 })
      );
      pin.position.set(x, 0.14 + (topY - 0.14) / 2, 0.58);
      barsGroup.add(pin);

      targets.push({ aiMesh, fieldMesh, aiCap, fieldCap, aiH, fieldH });
      linePts.push(new THREE.Vector3(x, topY, 0.58));
    });

    if (linePts.length > 1) {
      const curve = new THREE.CatmullRomCurve3(linePts);
      barsGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, 40, 0.032, 10, false),
          new THREE.MeshPhysicalMaterial({
            color: HOLO_TEAL,
            emissive: HOLO_TEAL,
            emissiveIntensity: 0.75,
            metalness: 0.65,
            roughness: 0.18,
          })
        )
      );
      linePts.forEach((pt) => {
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), titaniumMat);
        node.position.copy(pt);
        barsGroup.add(node);
      });
    }
  };

  rebuildBars(initialSeries);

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

    targets.forEach((b) => {
      b.aiMesh.scale.y = THREE.MathUtils.damp(b.aiMesh.scale.y, b.aiH, 5, dt);
      b.aiMesh.position.y = 0.14 + b.aiMesh.scale.y / 2;
      b.aiCap.position.set(b.aiMesh.position.x, 0.14 + b.aiMesh.scale.y, 0);

      b.fieldMesh.scale.y = THREE.MathUtils.damp(b.fieldMesh.scale.y, b.fieldH, 5, dt);
      b.fieldMesh.position.y = 0.14 + b.aiMesh.scale.y + b.fieldMesh.scale.y / 2;
      b.fieldCap.position.set(b.fieldMesh.position.x, 0.14 + b.aiMesh.scale.y + b.fieldMesh.scale.y, 0);
    });

    particles.rotation.y = now * 0.000012;
    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };
  frameId = engine.scheduleNext(tick);

  return {
    setSeries(series) {
      rebuildBars(series);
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
