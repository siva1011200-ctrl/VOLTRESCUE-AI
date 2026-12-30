import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Technician } from '../../types';
import {
  AMBER_WARN,
  CYAN_PULSE,
  EMERALD_OK,
  OBSIDIAN_BG,
  addStudioLightingRig,
  createContactShadow,
  createLabelTexture,
  createParticleField,
  createStudioEngine,
} from '../engine';
import {
  createAsphaltMaps,
  createBrushedMetalMaps,
  createServiceVanModel,
} from '../materials';

export interface TechDispatchSceneController {
  syncTechs: (techs: Technician[]) => void;
  dispose: () => void;
}

function techColor(status: Technician['status']): number {
  return status === 'available' ? EMERALD_OK : status === 'en_route' ? CYAN_PULSE : AMBER_WARN;
}

export function mountTechDispatchScene(
  container: HTMLElement,
  initialTechs: Technician[]
): TechDispatchSceneController {
  const engine = createStudioEngine(container, { fov: 38, bgColor: OBSIDIAN_BG, fogDensity: 0.024 });
  const { scene, camera, renderer, isSoftwareGl } = engine;
  camera.position.set(0, 7.6, 11.4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.autoRotate = !isSoftwareGl;
  controls.autoRotateSpeed = 0.25;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.target.set(0, 0.5, 0);
  controls.update();

  addStudioLightingRig(scene, { keyIntensity: 2.5, rimColor: 0x7ee7ff, isSoftwareGl });

  // Textured urban asphalt service yard
  const asphalt = createAsphaltMaps(renderer, 10);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 38),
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

  const steelMaps = createBrushedMetalMaps(renderer, '#5c6b80', 1, 1);
  const steelMat = new THREE.MeshPhysicalMaterial({
    map: steelMaps.map,
    metalness: 0.9,
    roughness: 0.28,
    clearcoat: 0.35,
  });

  // 3 Miniature industrial swap-station target hubs
  const hubPos = [
    new THREE.Vector3(-4.2, 0, -2.0),
    new THREE.Vector3(3.8, 0, -1.6),
    new THREE.Vector3(0.4, 0, 2.8),
  ];
  hubPos.forEach((p, idx) => {
    const g = new THREE.Group();
    g.position.copy(p);
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.82, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: 0x162030, roughness: 0.72 })
    );
    pad.position.y = 0.04;
    g.add(pad);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.42), steelMat);
    cab.position.y = 0.56;
    cab.castShadow = true;
    g.add(cab);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.62), steelMat);
    canopy.position.set(0, 1.12, 0.06);
    g.add(canopy);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.03, 0.04),
      new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0xff5a6e : CYAN_PULSE,
        emissive: idx === 0 ? 0xff5a6e : CYAN_PULSE,
        emissiveIntensity: 2.0,
      })
    );
    led.position.set(0, 1.08, 0.36);
    g.add(led);
    scene.add(g);
    const hubShadow = createContactShadow(1.1, 0.6);
    hubShadow.position.set(p.x, 0.008, p.z);
    scene.add(hubShadow);
  });

  // Sculpted realistic EV Field Service Vans
  const unitMap = new Map<
    string,
    {
      group: THREE.Group;
      accentMat: THREE.MeshStandardMaterial;
      home: THREE.Vector3;
      target: THREE.Vector3;
      status: Technician['status'];
      phase: number;
    }
  >();

  initialTechs.forEach((t, i) => {
    const angle = (i / initialTechs.length) * Math.PI * 2;
    const home = new THREE.Vector3(Math.cos(angle) * 5.0, 0, Math.sin(angle) * 3.6);
    const target = hubPos[i % hubPos.length].clone();

    const color = techColor(t.status);
    const accentMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });

    const g = new THREE.Group();
    const van = createServiceVanModel(0x1e2b3e, accentMat);
    van.scale.setScalar(1.08);
    g.add(van);

    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createLabelTexture(t.initials, t.name.split(' ')[0], `#${color.toString(16).padStart(6, '0')}`),
        transparent: true,
        depthWrite: false,
      })
    );
    sprite.scale.set(1.25, 0.38, 1);
    sprite.position.y = 1.05;
    g.add(sprite);

    g.position.copy(home);
    scene.add(g);
    unitMap.set(t.id, { group: g, accentMat, home, target, status: t.status, phase: i * 1.1 });
  });

  const particles = createParticleField(60, [16, 5, 14], 0xbfeaff, 0.032);
  scene.add(particles);

  const ro = new ResizeObserver(() => engine.resize());
  ro.observe(container);
  if (!isSoftwareGl) renderer.compile(scene, camera);

  let frameId = 0;
  let disposed = false;

  const tick = () => {
    if (disposed) return;
    const t = performance.now() * 0.001;
    unitMap.forEach((u) => {
      if (u.status === 'en_route') {
        const uVal = (Math.sin(t * 0.52 + u.phase) + 1) * 0.5;
        const dir = Math.cos(t * 0.52 + u.phase);
        u.group.position.lerpVectors(u.home, u.target, uVal * 0.76);
        u.group.position.y = 0;
        const look = dir >= 0 ? u.target : u.home;
        u.group.lookAt(look.x, 0, look.z);
        u.group.rotateY(-Math.PI / 2);
      } else if (u.status === 'on_site') {
        const ang = t * 0.55 + u.phase;
        u.group.position.x = u.target.x + Math.cos(ang) * 1.35;
        u.group.position.z = u.target.z + Math.sin(ang) * 1.35;
        u.group.position.y = 0;
        u.group.lookAt(u.target.x, 0, u.target.z);
      } else {
        u.group.position.set(u.home.x, 0, u.home.z);
        u.group.lookAt(0, 0, 0);
        u.group.rotateY(-Math.PI / 2);
      }
    });
    particles.rotation.y = t * 0.012;
    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };
  frameId = engine.scheduleNext(tick);

  return {
    syncTechs(techs) {
      techs.forEach((t) => {
        const u = unitMap.get(t.id);
        if (!u) return;
        u.status = t.status;
        const color = techColor(t.status);
        u.accentMat.color.setHex(color);
        u.accentMat.emissive.setHex(color);
      });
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
