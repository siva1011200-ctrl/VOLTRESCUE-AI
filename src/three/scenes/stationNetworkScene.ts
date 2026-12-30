import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Station, StationStatus } from '../../types';
import {
  AMBER_WARN,
  CRIMSON_FAULT,
  CYAN_PULSE,
  EMERALD_OK,
  OBSIDIAN_BG,
  SLATE_OFFLINE,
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

export interface StationNetworkSceneController {
  syncStations: (stations: Station[], selectedId: string, showRoutes: boolean) => void;
  focusStation: (stationId: string) => void;
  resetView: () => void;
  dispose: () => void;
}

function statusHex(status: StationStatus): number {
  if (status === 'operational') return EMERALD_OK;
  if (status === 'faulty') return CRIMSON_FAULT;
  if (status === 'maintenance') return AMBER_WARN;
  return SLATE_OFFLINE;
}

function mapToWorld(xPct: number, yPct: number): [number, number] {
  return [(xPct - 50) * 0.22, (yPct - 50) * 0.17];
}

export function mountStationNetworkScene(
  container: HTMLElement,
  initialStations: Station[],
  initialSelectedId: string,
  onSelectStation: (id: string) => void
): StationNetworkSceneController {
  const engine = createStudioEngine(container, {
    fov: 40,
    bgColor: OBSIDIAN_BG,
    fogDensity: 0.02,
  });
  const { scene, camera, renderer, isSoftwareGl } = engine;

  const defaultCam = new THREE.Vector3(0, 10.2, 13.8);
  const defaultTarget = new THREE.Vector3(0, 0.4, 0);
  camera.position.copy(defaultCam);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.08;
  controls.minDistance = 4.2;
  controls.maxDistance = 26;
  controls.target.copy(defaultTarget);
  controls.update();

  addStudioLightingRig(scene, { keyIntensity: 2.5, rimColor: 0x7ee7ff, isSoftwareGl });

  // Textured urban asphalt ground plane
  const asphalt = createAsphaltMaps(renderer, 12);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshStandardMaterial({
      map: asphalt.map,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.012,
      roughnessMap: asphalt.roughnessMap,
      metalness: 0.12,
      roughness: 0.88,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Realistic architectural scale-model skyscrapers with glass curtain-wall facades
  const facadeA = createBuildingFacadeTexture(renderer, 42);
  const facadeB = createBuildingFacadeTexture(renderer, 118);
  for (let i = 0; i < 32; i++) {
    const angle = (i * 2.3999) % (Math.PI * 2);
    const radius = 3.2 + (i % 6) * 1.95;
    const bx = Math.cos(angle) * radius * 1.25;
    const bz = Math.sin(angle) * radius * 0.92;
    // Avoid overlapping any station hub
    const tooClose = initialStations.some((s) => {
      const [sx, sz] = mapToWorld(s.x, s.y);
      return Math.hypot(bx - sx, bz - sz) < 1.85;
    });
    if (tooClose) continue;
    const h = 0.85 + ((i * 17) % 10) * 0.24;
    const w = 0.78 + (i % 3) * 0.34;
    const d = 0.72 + ((i + 1) % 3) * 0.28;
    const bldg = createRealisticBuilding(w, h, d, i % 2 === 0 ? facadeA : facadeB);
    bldg.position.set(bx, 0, bz);
    scene.add(bldg);
  }

  // Brushed stainless steel material shared across miniature swap station hubs
  const steelMaps = createBrushedMetalMaps(renderer, '#607086', 1, 1);
  const steelMat = new THREE.MeshPhysicalMaterial({
    map: steelMaps.map,
    metalness: 0.9,
    roughness: 0.28,
    clearcoat: 0.35,
  });

  const stationGroups = new Map<
    string,
    {
      group: THREE.Group;
      beaconMat: THREE.MeshStandardMaterial;
      ring: THREE.Mesh;
      ringMat: THREE.MeshBasicMaterial;
      hitMesh: THREE.Mesh;
    }
  >();
  const pickables: THREE.Object3D[] = [];

  // Build real miniature industrial EV swap-station hubs (replaces plain square boxes)
  initialStations.forEach((st) => {
    const [wx, wz] = mapToWorld(st.x, st.y);
    const g = new THREE.Group();
    g.position.set(wx, 0, wz);

    // Concrete mounting curb pad
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.74, 0.10, 32),
      new THREE.MeshStandardMaterial({ color: 0x161f2e, metalness: 0.35, roughness: 0.7 })
    );
    pad.position.y = 0.05;
    pad.receiveShadow = true;
    g.add(pad);

    // Miniature brushed-steel swap cabinet
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.34), steelMat);
    cab.position.y = 0.56;
    cab.castShadow = true;
    g.add(cab);

    // Recessed front technical fascia
    const face = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.76, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.45 })
    );
    face.position.set(0, 0.56, 0.17);
    g.add(face);

    // Cantilevered weather canopy roof
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.56), steelMat);
    canopy.position.set(0, 1.06, 0.08);
    g.add(canopy);

    const hex = statusHex(st.status);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 2.0,
    });
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.035, 0.04), beaconMat);
    ledBar.position.set(0, 1.02, 0.35);
    g.add(ledBar);

    const ringMat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: st.id === initialSelectedId ? 0.92 : 0.35,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.025, 10, 48), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);

    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createLabelTexture(st.id, `${st.availableBatteries}/${st.totalCapacity}`, `#${hex.toString(16).padStart(6, '0')}`),
        transparent: true,
        depthWrite: false,
      })
    );
    sprite.scale.set(1.62, 0.48, 1);
    sprite.position.y = 1.65;
    g.add(sprite);

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.1;
    hitMesh.userData = { stationId: st.id };
    g.add(hitMesh);
    pickables.push(hitMesh);

    scene.add(g);
    stationGroups.set(st.id, { group: g, beaconMat, ring, ringMat, hitMesh });
  });

  // Dynamic routes container
  const routesGroup = new THREE.Group();
  scene.add(routesGroup);

  // Subtle arterial road/fiber links
  const ambientPairs: [string, string][] = [
    ['ST-402', 'ST-305'],
    ['ST-402', 'ST-118'],
    ['ST-118', 'ST-512'],
    ['ST-512', 'ST-601'],
    ['ST-209', 'ST-419'],
    ['ST-305', 'ST-704'],
  ];
  ambientPairs.forEach(([a, b]) => {
    const sa = initialStations.find((s) => s.id === a);
    const sb = initialStations.find((s) => s.id === b);
    if (!sa || !sb) return;
    const [ax, az] = mapToWorld(sa.x, sa.y);
    const [bx, bz] = mapToWorld(sb.x, sb.y);
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(ax, 0.04, az),
      new THREE.Vector3(bx, 0.04, bz),
    ]);
    scene.add(
      new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.35 })
      )
    );
  });

  const particles = createParticleField(70, [24, 6, 20], 0xbfeaff, 0.036);
  scene.add(particles);

  let selectedId = initialSelectedId;
  let routePackets: { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; offset: number }[] = [];
  let transitioning = false;
  const targetCam = defaultCam.clone();
  const targetLook = defaultTarget.clone();

  controls.addEventListener('start', () => {
    transitioning = false;
  });

  const rebuildRoutes = (stations: Station[], selId: string, show: boolean) => {
    while (routesGroup.children.length) {
      const child = routesGroup.children[0] as THREE.Mesh;
      routesGroup.remove(child);
      child.geometry?.dispose();
    }
    routePackets = [];
    if (!show) return;
    const sel = stations.find((s) => s.id === selId);
    if (!sel) return;
    const [sx, sz] = mapToWorld(sel.x, sel.y);
    sel.nearby.forEach((alt, i) => {
      const tgt = stations.find((s) => s.id === alt.id);
      if (!tgt) return;
      const [tx, tz] = mapToWorld(tgt.x, tgt.y);
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sx, 0.9, sz),
        new THREE.Vector3((sx + tx) / 2, 2.8 + i * 0.45, (sz + tz) / 2),
        new THREE.Vector3(tx, 0.9, tz)
      );
      routesGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(curve, 32, 0.035, 8, false),
          new THREE.MeshBasicMaterial({ color: CYAN_PULSE, transparent: true, opacity: 0.78 })
        )
      );
      const packet = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, 0.16, 4, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      routesGroup.add(packet);
      routePackets.push({ mesh: packet, curve, offset: i * 0.4 });
    });
  };

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  const onPointerDown = (e: PointerEvent) => { downPos = { x: e.clientX, y: e.clientY }; };
  const onPointerUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (hits.length > 0) {
      onSelectStation(hits[0].object.userData.stationId as string);
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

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

    stationGroups.forEach((entry, id) => {
      const isSel = id === selectedId;
      const scale = isSel ? 1.12 + Math.sin(t * 3.8) * 0.08 : 1.0;
      entry.ring.scale.set(scale, scale, 1);
      entry.ringMat.opacity = isSel ? 0.92 : 0.35;
    });

    routePackets.forEach((p) => {
      const u = (t * 0.42 + p.offset) % 1;
      p.curve.getPointAt(u, p.mesh.position);
      const tangent = p.curve.getTangentAt(u);
      p.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    });

    if (transitioning) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCam.x, 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCam.y, 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCam.z, 4.5, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLook.x, 4.5, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLook.y, 4.5, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLook.z, 4.5, dt);
      if (camera.position.distanceTo(targetCam) < 0.05) {
        transitioning = false;
      }
    }

    particles.rotation.y = t * 0.012;
    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };

  frameId = engine.scheduleNext(tick);

  return {
    syncStations(stations, selId, showRoutes) {
      selectedId = selId;
      stations.forEach((st) => {
        const entry = stationGroups.get(st.id);
        if (!entry) return;
        const hex = statusHex(st.status);
        entry.beaconMat.color.setHex(hex);
        entry.beaconMat.emissive.setHex(hex);
        entry.ringMat.color.setHex(st.id === selId ? CYAN_PULSE : hex);
      });
      rebuildRoutes(stations, selId, showRoutes);
    },
    focusStation(stationId) {
      const entry = stationGroups.get(stationId);
      if (!entry) return;
      selectedId = stationId;
      const p = entry.group.position;
      targetLook.set(p.x, 0.7, p.z);
      targetCam.set(p.x + 4.4, 5.0, p.z + 5.6);
      transitioning = true;
    },
    resetView() {
      targetCam.copy(defaultCam);
      targetLook.copy(defaultTarget);
      transitioning = true;
    },
    dispose() {
      disposed = true;
      engine.cancelFrame(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      engine.dispose();
    },
  };
}
