import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  CYAN_PULSE,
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

export interface AIAgentsSceneController {
  syncState: (currentStep: number, selectedAgentId: number, verified: boolean) => void;
  dispose: () => void;
}

const AGENT_NAMES = ['01 DETECT', '02 DIAGNOSE', '03 TROUBLESHOOT', '04 DISPATCH', '05 REROUTE', '06 VERIFY'];

export function mountAIAgentsScene(
  container: HTMLElement,
  onSelectAgent: (id: number) => void
): AIAgentsSceneController {
  const engine = createStudioEngine(container, {
    fov: 38,
    bgColor: OBSIDIAN_BG,
    fogDensity: 0.025,
  });
  const { scene, camera, renderer, isSoftwareGl } = engine;

  camera.position.set(0, 5.2, 10.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.autoRotate = !isSoftwareGl;
  controls.autoRotateSpeed = 0.32;
  controls.minDistance = 5;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.target.set(0, 1.35, 0);
  controls.update();

  addStudioLightingRig(scene, { keyIntensity: 2.5, rimColor: 0x7ee7ff, isSoftwareGl });

  const floorMaps = createShowroomFloorMaps(renderer, 9);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 38),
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

  const steelMaps = createBrushedMetalMaps(renderer, '#55657a', 2, 1);
  const titaniumMat = new THREE.MeshPhysicalMaterial({
    map: steelMaps.map,
    metalness: 0.92,
    roughness: 0.26,
    clearcoat: 0.45,
  });
  const darkAlloy = new THREE.MeshStandardMaterial({
    color: 0x101826,
    metalness: 0.85,
    roughness: 0.32,
  });

  // Central precision glass-and-titanium neural orchestrator hub
  const hubPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 1.15, 0.22, 48),
    titaniumMat
  );
  hubPedestal.position.y = 0.11;
  scene.add(hubPedestal);
  scene.add(createContactShadow(1.6, 0.6));

  const centerSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 36, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x0b2a42,
      emissive: CYAN_PULSE,
      emissiveIntensity: 0.95,
      metalness: 0.25,
      roughness: 0.08,
      clearcoat: 1.0,
    })
  );
  centerSphere.position.y = 1.65;
  scene.add(centerSphere);

  const centerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.032, 14, 64),
    titaniumMat
  );
  centerRing.position.y = 1.65;
  scene.add(centerRing);

  const outerRail = new THREE.Mesh(
    new THREE.TorusGeometry(3.55, 0.028, 12, 84),
    titaniumMat
  );
  outerRail.rotation.x = Math.PI / 2;
  outerRail.position.y = 0.08;
  scene.add(outerRail);

  const nodes: {
    id: number;
    group: THREE.Group;
    lensMat: THREE.MeshPhysicalMaterial;
    halo: THREE.Mesh;
    haloMat: THREE.MeshBasicMaterial;
  }[] = [];
  const pickables: THREE.Object3D[] = [];
  const packets: { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; idx: number }[] = [];

  for (let i = 0; i < 6; i++) {
    const id = i + 1;
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const r = 3.55;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;

    // Grounded machined projector pedestal
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.44, 0.16, 32),
      titaniumMat
    );
    ped.position.set(x, 0.08, z);
    scene.add(ped);

    const g = new THREE.Group();
    g.position.set(x, 1.65, z);

    // Optical sapphire lens core inside anodized gimbal housing
    const housing = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.042, 14, 48),
      darkAlloy
    );
    g.add(housing);

    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b2238,
      emissive: NEON_BLUE,
      emissiveIntensity: 0.45,
      metalness: 0.25,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 22), lensMat);
    g.add(lens);

    const haloMat = new THREE.MeshBasicMaterial({
      color: CYAN_PULSE,
      transparent: true,
      opacity: 0.52,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.014, 10, 48), haloMat);
    g.add(halo);

    // Vertical machined support column
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.048, 1.15, 16),
      titaniumMat
    );
    stalk.position.set(x, 0.72, z);
    scene.add(stalk);

    const label = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createLabelTexture(AGENT_NAMES[i], `AGENT 0${id}`, '#00e5ff'),
        transparent: true,
        depthWrite: false,
      })
    );
    label.scale.set(1.82, 0.54, 1);
    label.position.y = 1.05;
    g.add(label);

    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.78, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.userData = { agentId: id };
    g.add(hit);
    pickables.push(hit);

    scene.add(g);
    nodes.push({ id, group: g, lensMat, halo, haloMat });

    // Fiber-optic conduit arc to next agent in ring
    const nextAngle = (((i + 1) % 6) / 6) * Math.PI * 2 - Math.PI / 2;
    const nx = Math.cos(nextAngle) * r;
    const nz = Math.sin(nextAngle) * r;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x, 1.65, z),
      new THREE.Vector3((x + nx) * 0.56, 2.45, (z + nz) * 0.56),
      new THREE.Vector3(nx, 1.65, nz)
    );
    scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 28, 0.018, 8, false),
        new THREE.MeshBasicMaterial({ color: HOLO_TEAL, transparent: true, opacity: 0.32 })
      )
    );
    const pkt = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.036, 0.14, 4, 8),
      new THREE.MeshBasicMaterial({ color: 0xe6fbff })
    );
    scene.add(pkt);
    packets.push({ mesh: pkt, curve, idx: i });
  }

  const particles = createParticleField(80, [16, 6, 16], 0xbfeaff, 0.034);
  scene.add(particles);

  let currentStep = 3;
  let selectedId = 3;
  let verified = false;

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
      onSelectAgent(hits[0].object.userData.agentId as number);
    }
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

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

    centerRing.rotation.y += dt * 0.52;
    centerRing.rotation.x = Math.sin(t * 0.45) * 0.35;

    nodes.forEach((n, idx) => {
      const done = n.id < currentStep || (n.id === 6 && verified);
      const running = n.id === currentStep && !done;
      const isSel = n.id === selectedId;

      n.group.position.y = 1.65 + Math.sin(t * 1.4 + idx) * 0.06;
      n.halo.rotation.y = t * (running ? 1.9 : 0.6);
      n.halo.rotation.x = Math.PI / 3;

      if (done) {
        n.lensMat.emissive.setHex(HOLO_TEAL);
        n.lensMat.emissiveIntensity = 1.25;
        n.haloMat.color.setHex(HOLO_TEAL);
      } else if (running) {
        n.lensMat.emissive.setHex(CYAN_PULSE);
        n.lensMat.emissiveIntensity = 1.45 + Math.sin(t * 4.5) * 0.45;
        n.haloMat.color.setHex(CYAN_PULSE);
      } else {
        n.lensMat.emissive.setHex(NEON_BLUE);
        n.lensMat.emissiveIntensity = 0.25;
        n.haloMat.color.setHex(NEON_BLUE);
      }
      n.halo.scale.setScalar(isSel ? 1.22 : 1.0);
    });

    packets.forEach((p) => {
      const u = (t * 0.48 + p.idx * 0.18) % 1;
      p.curve.getPointAt(u, p.mesh.position);
      const tangent = p.curve.getTangentAt(u);
      p.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      p.mesh.visible = p.idx < currentStep || verified;
    });

    particles.rotation.y = t * 0.015;
    controls.update();
    renderer.render(scene, camera);
    frameId = engine.scheduleNext(tick);
  };

  frameId = engine.scheduleNext(tick);

  return {
    syncState(step, selId, ver) {
      currentStep = step;
      selectedId = selId;
      verified = ver;
    },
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
