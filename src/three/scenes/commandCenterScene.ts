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
  createLabelTexture,
  createParticleField,
  createStudioEngine,
} from '../engine';
import { createBrushedMetalMaps, createShowroomFloorMaps } from '../materials';

export interface CommandCenterSceneController {
  setMetrics: (faultyCount: number, activeIncidents: number) => void;
  dispose: () => void;
}

export function mountCommandCenterScene(container: HTMLElement): CommandCenterSceneController {
  const engine = createStudioEngine(container, {
    fov: 38,
    bgColor: OBSIDIAN_BG,
    fogDensity: 0.024,
  });
  const { scene, camera, renderer, isSoftwareGl } = engine;

  camera.position.set(0.4, 5.6, 11.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.autoRotate = !isSoftwareGl;
  controls.autoRotateSpeed = 0.32;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.minDistance = 5.5;
  controls.maxDistance = 19;
  controls.target.set(0, 1.15, 0);
  controls.update();

  addStudioLightingRig(scene, { keyIntensity: 2.5, rimColor: 0x7ee7ff, isSoftwareGl });

  const floorMaps = createShowroomFloorMaps(renderer, 10);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 44),
    new THREE.MeshPhysicalMaterial({
      map: floorMaps.map,
      bumpMap: floorMaps.bumpMap,
      bumpScale: 0.008,
      roughnessMap: floorMaps.roughnessMap,
      metalness: 0.28,
      roughness: 0.56,
      clearcoat: 0.4,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const steelMaps = createBrushedMetalMaps(renderer, '#4c5b70', 3, 1);
  const titaniumMat = new THREE.MeshPhysicalMaterial({
    map: steelMaps.map,
    bumpMap: steelMaps.bumpMap,
    bumpScale: 0.004,
    metalness: 0.92,
    roughness: 0.26,
    clearcoat: 0.45,
  });
  const darkAnodized = new THREE.MeshStandardMaterial({
    color: 0x111926,
    metalness: 0.85,
    roughness: 0.34,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x99e6ff,
    metalness: 0.08,
    roughness: 0.06,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  // Circular architectural brushed-steel & tempered-glass NOC command table
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(5.55, 5.95, 0.26, 64), darkAnodized);
  dais.position.y = 0.13;
  dais.receiveShadow = true;
  dais.castShadow = true;
  scene.add(dais);

  const bevelRim = new THREE.Mesh(new THREE.TorusGeometry(5.55, 0.06, 14, 72), titaniumMat);
  bevelRim.rotation.x = Math.PI / 2;
  bevelRim.position.y = 0.26;
  scene.add(bevelRim);

  const glassTable = new THREE.Mesh(new THREE.CylinderGeometry(5.32, 5.32, 0.03, 64), glassMat);
  glassTable.position.y = 0.275;
  scene.add(glassTable);

  const accentLine = new THREE.Mesh(
    new THREE.TorusGeometry(5.32, 0.015, 10, 72),
    new THREE.MeshStandardMaterial({
      color: CYAN_PULSE,
      emissive: CYAN_PULSE,
      emissiveIntensity: 1.75,
    })
  );
  accentLine.rotation.x = Math.PI / 2;
  accentLine.position.y = 0.28;
  scene.add(accentLine);

  // Central machined titanium multi-axis optical compute gyroscope
  const coreGroup = new THREE.Group();
  coreGroup.position.y = 2.05;
  scene.add(coreGroup);

  const coreLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 36, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x0b2c44,
      emissive: CYAN_PULSE,
      emissiveIntensity: 0.9,
      metalness: 0.25,
      roughness: 0.06,
      clearcoat: 1.0,
    })
  );
  coreGroup.add(coreLens);

  const coreBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.025, 12, 48),
    titaniumMat
  );
  coreBand.rotation.x = Math.PI / 2;
  coreGroup.add(coreBand);

  const gyro1 = new THREE.Group();
  const g1Ring = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.038, 16, 64), titaniumMat);
  gyro1.add(g1Ring);
  const g1Light = new THREE.Mesh(
    new THREE.TorusGeometry(0.94, 0.01, 8, 64),
    new THREE.MeshBasicMaterial({ color: CYAN_PULSE })
  );
  gyro1.add(g1Light);
  coreGroup.add(gyro1);

  const gyro2 = new THREE.Group();
  const g2Ring = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.032, 16, 64), darkAnodized);
  gyro2.add(g2Ring);
  const g2Light = new THREE.Mesh(
    new THREE.TorusGeometry(1.30, 0.009, 8, 64),
    new THREE.MeshBasicMaterial({ color: HOLO_TEAL })
  );
  gyro2.add(g2Light);
  gyro2.rotation.x = Math.PI / 2.6;
  coreGroup.add(gyro2);

  // Machined floor projector pedestal beneath core
  const projBase = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.92, 0.22, 32), titaniumMat);
  projBase.position.y = 0.37;
  scene.add(projBase);
  scene.add(createContactShadow(1.8, 0.55));

  // 6 sculpted industrial glass-and-aluminum sector relay monoliths
  const sectorDefs = [
    { label: 'ZONE 01', sub: '98% OK', color: EMERALD_OK },
    { label: 'ZONE 02', sub: '96% OK', color: CYAN_PULSE },
    { label: 'ZONE 03', sub: 'FAULT', color: CRIMSON_FAULT },
    { label: 'ZONE 04', sub: 'MAINT', color: AMBER_WARN },
    { label: 'ZONE 05', sub: '99% OK', color: HOLO_TEAL },
    { label: 'ZONE 06', sub: 'SYNC', color: NEON_BLUE },
  ];

  const packets: { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; speed: number; offset: number }[] = [];
  let faultRing: THREE.Mesh | null = null;

  sectorDefs.forEach((sec, i) => {
    const angle = (i / 6) * Math.PI * 2 + 0.3;
    const r = 4.15;
    const sx = Math.cos(angle) * r;
    const sz = Math.sin(angle) * r;
    const towerH = 1.05 + (i % 3) * 0.38;

    const tower = new THREE.Group();
    tower.position.set(sx, 0.26, sz);
    tower.lookAt(0, 0.26, 0);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.50, 0.14, 32),
      titaniumMat
    );
    plinth.position.y = 0.07;
    tower.add(plinth);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, towerH, 0.34),
      darkAnodized
    );
    body.position.y = 0.14 + towerH / 2;
    body.castShadow = true;
    tower.add(body);

    // Side cooling fins
    for (const s of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, towerH * 0.88, 0.38), titaniumMat);
      fin.position.set(s * 0.24, 0.14 + towerH / 2, 0);
      tower.add(fin);
    }

    // Translucent glass blade shroud + crisp status LED edge
    const ledBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.045, 0.38),
      new THREE.MeshStandardMaterial({
        color: sec.color,
        emissive: sec.color,
        emissiveIntensity: 2.0,
      })
    );
    ledBlade.position.y = 0.18 + towerH;
    tower.add(ledBlade);

    const verticalStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, towerH * 0.84, 0.02),
      new THREE.MeshStandardMaterial({
        color: sec.color,
        emissive: sec.color,
        emissiveIntensity: 1.8,
      })
    );
    verticalStrip.position.set(0, 0.14 + towerH / 2, 0.18);
    tower.add(verticalStrip);

    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createLabelTexture(sec.label, sec.sub, `#${sec.color.toString(16).padStart(6, '0')}`),
        transparent: true,
        depthWrite: false,
      })
    );
    sprite.scale.set(1.78, 0.52, 1);
    sprite.position.y = 0.82 + towerH;
    tower.add(sprite);

    if (sec.color === CRIMSON_FAULT) {
      faultRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.02, 10, 40),
        new THREE.MeshBasicMaterial({ color: CRIMSON_FAULT, transparent: true, opacity: 0.78 })
      );
      faultRing.rotation.x = Math.PI / 2;
      faultRing.position.y = 0.08;
      tower.add(faultRing);
    }

    scene.add(tower);

    // Fiber-optic parabolic data arc
    const start = new THREE.Vector3(sx, 0.44 + towerH, sz);
    const mid = new THREE.Vector3(sx * 0.48, 3.05 + (i % 2) * 0.35, sz * 0.48);
    const end = new THREE.Vector3(0, 2.05, 0);
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.016, 8, false),
        new THREE.MeshBasicMaterial({ color: sec.color, transparent: true, opacity: 0.45 })
      )
    );

    const packet = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.032, 0.12, 4, 8),
      new THREE.MeshBasicMaterial({ color: 0xf4fbff })
    );
    scene.add(packet);
    packets.push({ mesh: packet, curve, speed: 0.25 + (i % 3) * 0.08, offset: i * 0.17 });
  });

  const particles = createParticleField(80, [18, 7, 18], 0xbfeaff, 0.036);
  scene.add(particles);

  const ro = new ResizeObserver(() => engine.resize());
  ro.observe(container);
  if (!isSoftwareGl) renderer.compile(scene, camera);

  let frameId = 0;
  let lastTime = performance.now();
  let disposed = false;
  let alertIntensity = 1;

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const t = now * 0.001;

    gyro1.rotation.z += dt * 0.46;
    gyro1.rotation.x = Math.sin(t * 0.5) * 0.42;
    gyro2.rotation.y -= dt * 0.62;
    coreGroup.position.y = 2.05 + Math.sin(t * 1.2) * 0.08;

    if (faultRing) {
      const pulse = 1 + Math.sin(t * 4.5) * 0.22 * alertIntensity;
      faultRing.scale.set(pulse, pulse, 1);
      (faultRing.material as THREE.MeshBasicMaterial).opacity = 0.3 + Math.abs(Math.sin(t * 4)) * 0.5;
    }

    packets.forEach((p) => {
      const u = (t * p.speed + p.offset) % 1;
      p.curve.getPointAt(u, p.mesh.position);
      const tangent = p.curve.getTangentAt(u);
      p.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    });

    particles.rotation.y = t * 0.015;
    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };

  frameId = engine.scheduleNext(tick);

  return {
    setMetrics(faultyCount, activeIncidents) {
      alertIntensity = Math.min(1.6, 0.7 + (faultyCount + activeIncidents) * 0.1);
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
