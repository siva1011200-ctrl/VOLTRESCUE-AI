import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { IncidentRecord } from '../../types';
import {
  AMBER_WARN,
  CRIMSON_FAULT,
  CYAN_PULSE,
  NEON_BLUE,
  OBSIDIAN_BG,
  SLATE_OFFLINE,
  addStudioLightingRig,
  createLabelTexture,
  createParticleField,
  createStudioEngine,
} from '../engine';
import { createBrushedMetalMaps, createShowroomFloorMaps } from '../materials';

export interface IncidentTimelineSceneController {
  dispose: () => void;
}

function sevHex(sev: IncidentRecord['severity']): number {
  if (sev === 'Critical') return CRIMSON_FAULT;
  if (sev === 'High') return AMBER_WARN;
  if (sev === 'Medium') return NEON_BLUE;
  return SLATE_OFFLINE;
}

export function mountIncidentTimelineScene(
  container: HTMLElement,
  incidents: IncidentRecord[],
  onSelectIncident: (id: string) => void
): IncidentTimelineSceneController {
  const engine = createStudioEngine(container, { fov: 38, bgColor: OBSIDIAN_BG, fogDensity: 0.025 });
  const { scene, camera, renderer, isSoftwareGl } = engine;
  camera.position.set(0, 4.0, 10.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minDistance = 4.5;
  controls.maxDistance = 18;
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
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const steelMaps = createBrushedMetalMaps(renderer, '#55657a', 2, 1);
  const titaniumMat = new THREE.MeshPhysicalMaterial({
    map: steelMaps.map,
    metalness: 0.92,
    roughness: 0.26,
    clearcoat: 0.4,
  });

  const items = incidents.slice(0, 8);
  const curvePts = items.map((_, i) => {
    const x = -5.2 + (i / Math.max(1, items.length - 1)) * 10.4;
    const z = Math.sin(i * 0.85) * 1.45;
    const y = 1.38 + Math.cos(i * 0.65) * 0.36;
    return new THREE.Vector3(x, y, z);
  });

  if (curvePts.length > 1) {
    const curve = new THREE.CatmullRomCurve3(curvePts);
    scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 64, 0.036, 12, false),
        titaniumMat
      )
    );
    scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 64, 0.014, 8, false),
        new THREE.MeshBasicMaterial({ color: CYAN_PULSE, transparent: true, opacity: 0.72 })
      )
    );
  }

  const pickables: THREE.Object3D[] = [];
  const capsules: { group: THREE.Group; baseY: number; phase: number }[] = [];

  items.forEach((inc, i) => {
    const pt = curvePts[i];
    const hex = sevHex(inc.severity);

    // Machined brushed-steel vertical stanchion grounded to floor
    const stanchion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.042, pt.y, 16),
      titaniumMat
    );
    stanchion.position.set(pt.x, pt.y / 2, pt.z);
    scene.add(stanchion);

    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.06, 24),
      titaniumMat
    );
    foot.position.set(pt.x, 0.03, pt.z);
    scene.add(foot);

    // Layered industrial optical capsule marker (replaces low-poly octahedron)
    const g = new THREE.Group();
    g.position.copy(pt);

    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(inc.severity === 'Critical' ? 0.36 : 0.28, 0.042, 14, 40),
      titaniumMat
    );
    g.add(bezel);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(inc.severity === 'Critical' ? 0.26 : 0.2, 28, 20),
      new THREE.MeshPhysicalMaterial({
        color: 0x0b1628,
        emissive: hex,
        emissiveIntensity: 1.0,
        metalness: 0.25,
        roughness: 0.08,
        clearcoat: 1.0,
      })
    );
    core.userData = { incidentId: inc.id };
    g.add(core);
    pickables.push(core);

    const lbl = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createLabelTexture(inc.id, inc.severity.toUpperCase(), `#${hex.toString(16).padStart(6, '0')}`),
        transparent: true,
        depthWrite: false,
      })
    );
    lbl.scale.set(1.42, 0.44, 1);
    lbl.position.y = 0.72;
    g.add(lbl);

    scene.add(g);
    capsules.push({ group: g, baseY: pt.y, phase: i * 0.65 });
  });

  const particles = createParticleField(60, [16, 5, 14], 0xbfeaff, 0.032);
  scene.add(particles);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  const onDown = (e: PointerEvent) => { downPos = { x: e.clientX, y: e.clientY }; };
  const onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits.length > 0) {
      onSelectIncident(hits[0].object.userData.incidentId as string);
    }
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  const ro = new ResizeObserver(() => engine.resize());
  ro.observe(container);
  if (!isSoftwareGl) renderer.compile(scene, camera);

  let frameId = 0;
  let disposed = false;

  const tick = () => {
    if (disposed) return;
    const t = performance.now() * 0.001;
    capsules.forEach((c) => {
      c.group.rotation.y = Math.sin(t * 0.55 + c.phase) * 0.45;
    });
    particles.rotation.y = t * 0.012;
    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };
  frameId = engine.scheduleNext(tick);

  return {
    dispose() {
      disposed = true;
      engine.cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      engine.dispose();
    },
  };
}
