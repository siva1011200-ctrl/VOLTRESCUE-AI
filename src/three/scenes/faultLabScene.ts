import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  AMBER_WARN,
  CRIMSON_FAULT,
  CYAN_PULSE,
  NEON_BLUE,
  OBSIDIAN_BG,
  addStudioLightingRig,
  createContactShadow,
  createParticleField,
  createStudioEngine,
} from '../engine';
import {
  createBrushedMetalMaps,
  createPcbTexture,
  createShowroomFloorMaps,
} from '../materials';

export interface FaultLabSceneController {
  setCategory: (category: string) => void;
  setExploded: (exploded: boolean) => void;
  dispose: () => void;
}

const CATEGORY_TO_COMPONENT: Record<string, number> = {
  'Bay Lock Actuator': 0,
  'Thermal Inverter': 1,
  'OCPP Heartbeat Loss': 2,
  'DC Bus Voltage Drop': 3,
};

export function mountFaultLabScene(container: HTMLElement): FaultLabSceneController {
  const engine = createStudioEngine(container, {
    fov: 38,
    bgColor: OBSIDIAN_BG,
    fogDensity: 0.028,
  });
  const { scene, camera, renderer, isSoftwareGl } = engine;

  camera.position.set(4.3, 2.65, 5.0);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 3.0;
  controls.maxDistance = 12;
  controls.target.set(0, 1.38, 0);
  controls.update();

  addStudioLightingRig(scene, { keyIntensity: 2.6, rimColor: 0x7ee7ff, isSoftwareGl });

  const floorMaps = createShowroomFloorMaps(renderer, 8);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshPhysicalMaterial({
      map: floorMaps.map,
      bumpMap: floorMaps.bumpMap,
      bumpScale: 0.008,
      roughnessMap: floorMaps.roughnessMap,
      metalness: 0.25,
      roughness: 0.56,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const steelMaps = createBrushedMetalMaps(renderer, '#6b7b90', 1, 1);
  const pcbTex = createPcbTexture(renderer);

  const aluminumMat = new THREE.MeshPhysicalMaterial({
    map: steelMaps.map,
    bumpMap: steelMaps.bumpMap,
    bumpScale: 0.005,
    metalness: 0.92,
    roughness: 0.26,
    clearcoat: 0.35,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc87544,
    metalness: 0.94,
    roughness: 0.24,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc9a857,
    metalness: 0.94,
    roughness: 0.22,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2ecf6,
    metalness: 0.96,
    roughness: 0.12,
  });
  const darkHousing = () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x1a2434,
      metalness: 0.78,
      roughness: 0.3,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });

  // Heavy machined test-bench turntable pedestal
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(2.05, 2.25, 0.16, 48),
    aluminumMat
  );
  ped.position.y = 0.08;
  ped.receiveShadow = true;
  scene.add(ped);
  scene.add(createContactShadow(2.4, 0.65));

  // Real extruded aluminum corner frame rails (replaces crude wireframe box)
  const framePositions: [number, number][] = [
    [-1.28, -0.68], [1.28, -0.68],
    [-1.28, 0.68], [1.28, 0.68],
  ];
  framePositions.forEach(([fx, fz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, 2.76, 0.065), aluminumMat);
    post.position.set(fx, 1.54, fz);
    scene.add(post);
  });
  for (const ry of [0.18, 2.9]) {
    const barF = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.065, 0.065), aluminumMat);
    barF.position.set(0, ry, 0.68);
    scene.add(barF);
    const barB = barF.clone();
    barB.position.z = -0.68;
    scene.add(barB);
    const barL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 1.42), aluminumMat);
    barL.position.set(-1.28, ry, 0);
    scene.add(barL);
    const barR = barL.clone();
    barR.position.x = 1.28;
    scene.add(barR);
  }

  // 4 Detailed industrial hardware sub-assemblies
  const components: {
    group: THREE.Group;
    mat: THREE.MeshPhysicalMaterial;
    basePos: THREE.Vector3;
    expPos: THREE.Vector3;
  }[] = [];

  // 0: Bay 07 Solenoid Lock Actuator (cast housing + copper winding coil + stainless plunger)
  const bayGroup = new THREE.Group();
  const bayMat = darkHousing();
  const bayBracket = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.56, 0.66), bayMat);
  bayBracket.castShadow = true;
  bayGroup.add(bayBracket);
  const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.54, 28), copperMat);
  coil.rotation.z = Math.PI / 2;
  coil.position.set(0.05, 0.0, 0.36);
  bayGroup.add(coil);
  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.62, 20), chromeMat);
  plunger.rotation.z = Math.PI / 2;
  plunger.position.set(0.46, 0, 0.36);
  bayGroup.add(plunger);
  const limitPcb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.02), new THREE.MeshStandardMaterial({ map: pcbTex }));
  limitPcb.position.set(-0.28, -0.08, 0.35);
  bayGroup.add(limitPcb);
  bayGroup.position.set(-0.32, 0.88, 0);
  scene.add(bayGroup);
  components.push({
    group: bayGroup,
    mat: bayMat,
    basePos: new THREE.Vector3(-0.32, 0.88, 0),
    expPos: new THREE.Vector3(-1.38, 0.88, 0.72),
  });

  // 1: Thermal Inverter Plenum (extruded aluminum body + 14 real heatsink fins + twin multi-blade axial fans)
  const invGroup = new THREE.Group();
  const invMat = darkHousing();
  const invBox = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.44, 0.78), invMat);
  invBox.castShadow = true;
  invGroup.add(invBox);
  for (let f = 0; f < 14; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.18, 0.74), aluminumMat);
    fin.position.set(-0.84 + f * 0.129, 0.30, 0);
    invGroup.add(fin);
  }
  const fans: THREE.Group[] = [];
  for (const fx of [-0.50, 0.50]) {
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 12, 32), aluminumMat);
    shroud.position.set(fx, 0, 0.41);
    invGroup.add(shroud);
    const fanRotor = new THREE.Group();
    fanRotor.position.set(fx, 0, 0.40);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16), chromeMat);
    hub.rotation.x = Math.PI / 2;
    fanRotor.add(hub);
    for (let b = 0; b < 7; b++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.042, 0.12, 0.012),
        new THREE.MeshStandardMaterial({ color: 0x2a374b, metalness: 0.5, roughness: 0.35 })
      );
      const a = (b / 7) * Math.PI * 2;
      blade.position.set(Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0);
      blade.rotation.z = a;
      blade.rotation.x = 0.42;
      fanRotor.add(blade);
    }
    invGroup.add(fanRotor);
    fans.push(fanRotor);
  }
  invGroup.position.set(0, 1.72, 0);
  scene.add(invGroup);
  components.push({
    group: invGroup,
    mat: invMat,
    basePos: new THREE.Vector3(0, 1.72, 0),
    expPos: new THREE.Vector3(0.32, 2.08, 0.92),
  });

  // 2: OCPP 2.0.1 Gateway Module (real high-res PCB + RF shields + gold SMA antennas)
  const commsGroup = new THREE.Group();
  const commsMat = darkHousing();
  const commsTray = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.22, 0.68), commsMat);
  commsGroup.add(commsTray);
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.025, 0.58),
    new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.38, metalness: 0.25 })
  );
  pcb.position.y = 0.12;
  commsGroup.add(pcb);
  for (const ax of [-0.30, 0.30]) {
    const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 12), brassMat);
    sma.position.set(ax, 0.15, -0.22);
    commsGroup.add(sma);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.44, 12), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }));
    ant.position.set(ax, 0.38, -0.22);
    commsGroup.add(ant);
  }
  commsGroup.position.set(0.34, 2.40, 0);
  scene.add(commsGroup);
  components.push({
    group: commsGroup,
    mat: commsMat,
    basePos: new THREE.Vector3(0.34, 2.40, 0),
    expPos: new THREE.Vector3(1.18, 2.74, -0.52),
  });

  // 3: DC Bus Rectifier Rail (laminated copper busbars + ceramic standoffs + electrolytic cap bank)
  const busGroup = new THREE.Group();
  const busMat = darkHousing();
  const busBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.82, 0.48), busMat);
  busGroup.add(busBack);
  for (const bx of [-0.10, 0.0, 0.10]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.62, 0.08), copperMat);
    bar.position.set(bx, 0, 0.28);
    busGroup.add(bar);
  }
  for (let c = 0; c < 4; c++) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.22, 20),
      new THREE.MeshStandardMaterial({ color: 0x162544, metalness: 0.72, roughness: 0.28 })
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0.22, -0.55 + c * 0.36, 0.12);
    busGroup.add(cap);
  }
  busGroup.position.set(0.84, 1.32, -0.14);
  scene.add(busGroup);
  components.push({
    group: busGroup,
    mat: busMat,
    basePos: new THREE.Vector3(0.84, 1.32, -0.14),
    expPos: new THREE.Vector3(1.78, 1.32, -0.45),
  });

  // Thin precision optical laser scan plane
  const scanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.05, 1.72),
    new THREE.MeshBasicMaterial({
      color: CYAN_PULSE,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scanner.rotation.x = Math.PI / 2;
  scanner.position.y = 1.5;
  scene.add(scanner);

  const scanBorder = new THREE.Mesh(
    new THREE.BoxGeometry(3.08, 0.014, 1.74),
    new THREE.MeshBasicMaterial({ color: CYAN_PULSE, transparent: true, opacity: 0.85 })
  );
  scanBorder.position.y = 1.5;
  scene.add(scanBorder);

  const particles = createParticleField(60, [12, 5, 12], 0xbfeaff, 0.032);
  scene.add(particles);

  let activeIdx = 0;
  let exploded = false;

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

    const scanY = 1.5 + Math.sin(t * 1.25) * 1.22;
    scanner.position.y = scanY;
    scanBorder.position.y = scanY;

    fans.forEach((f, idx) => {
      f.rotation.z += dt * (idx === 0 ? 7.5 : -7.5);
    });

    components.forEach((comp, idx) => {
      const target = exploded ? comp.expPos : comp.basePos;
      comp.group.position.x = THREE.MathUtils.damp(comp.group.position.x, target.x, 4.5, dt);
      comp.group.position.y = THREE.MathUtils.damp(comp.group.position.y, target.y, 4.5, dt);
      comp.group.position.z = THREE.MathUtils.damp(comp.group.position.z, target.z, 4.5, dt);

      const isFault = idx === activeIdx;
      if (isFault) {
        const pulse = 0.25 + Math.abs(Math.sin(t * 3.8)) * 0.55;
        const c = idx === 1 ? AMBER_WARN : idx === 2 ? NEON_BLUE : CRIMSON_FAULT;
        comp.mat.emissive.setHex(c);
        comp.mat.emissiveIntensity = pulse;
      } else {
        comp.mat.emissive.setHex(0x000000);
        comp.mat.emissiveIntensity = 0;
      }
    });

    particles.rotation.y = t * 0.02;
    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };

  frameId = engine.scheduleNext(tick);

  return {
    setCategory(category) {
      activeIdx = CATEGORY_TO_COMPONENT[category] ?? 0;
    },
    setExploded(val) {
      exploded = val;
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
