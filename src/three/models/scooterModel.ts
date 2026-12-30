import * as THREE from 'three';
import {
  CYAN_PULSE,
  EMERALD_OK,
  HOLO_TEAL,
  createStationAccentTexture,
} from '../engine';
import {
  createBrushedMetalMaps,
  createCarbonFiberMaps,
  createCockpitDisplayTexture,
  createLeatherMaps,
  createTireTreadMaps,
  createVentGrillTexture,
} from '../materials';

/**
 * Generates a real helical coil spring geometry (replaces stacked torus rings).
 */
function createHelicalSpringGeometry(
  radius: number,
  height: number,
  turns: number,
  wireRadius: number
): THREE.TubeGeometry {
  const points: THREE.Vector3[] = [];
  const samples = turns * 18;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const angle = t * turns * Math.PI * 2;
    points.push(
      new THREE.Vector3(
        Math.cos(angle) * radius,
        (t - 0.5) * height,
        Math.sin(angle) * radius
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, samples, wireRadius, 8, false);
}

/**
 * Sculpted automotive-profile tubeless tire + CNC 10-spoke split Y alloy rim,
 * drilled floating stainless brake rotor, carrier hub, bolts, and anodized caliper.
 */
function createWheelAssembly(
  outerR: number,
  tubeR: number,
  rubberMat: THREE.Material,
  alloyMat: THREE.Material,
  machinedFaceMat: THREE.Material,
  chromeMat: THREE.Material,
  caliperMat: THREE.Material,
  brakeSide: number
): THREE.Group {
  const wheel = new THREE.Group();

  // Sculpted low-profile tubeless tire cross-section via LatheGeometry
  const rimSeatR = outerR - tubeR * 0.92;
  const profile: THREE.Vector2[] = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI * 0.72 + (i / steps) * (Math.PI * 1.44);
    const rx = rimSeatR + tubeR * 0.52 + Math.cos(a) * (tubeR * 0.72);
    const ry = Math.sin(a) * (tubeR * 0.96);
    profile.push(new THREE.Vector2(rx, ry));
  }
  const tireGeo = new THREE.LatheGeometry(profile, 48);
  tireGeo.rotateX(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, rubberMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheel.add(tire);

  // Inner alloy wheel barrel
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rimSeatR + 0.015, rimSeatR + 0.015, tubeR * 1.38, 40, 1, true),
    alloyMat
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.material = (alloyMat as THREE.MeshStandardMaterial).clone();
  barrel.material.side = THREE.DoubleSide;
  wheel.add(barrel);

  // CNC diamond-cut outer rim lip flanges
  for (const s of [-1, 1]) {
    const lip = new THREE.Mesh(
      new THREE.TorusGeometry(rimSeatR + 0.012, 0.011, 12, 48),
      machinedFaceMat
    );
    lip.position.z = s * tubeR * 0.68;
    wheel.add(lip);
  }

  // Central hub motor housing with machined radial cooling fins
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, tubeR * 1.92, 32),
    alloyMat
  );
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);

  const hubCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.082, tubeR * 2.08, 24),
    machinedFaceMat
  );
  hubCap.rotation.x = Math.PI / 2;
  wheel.add(hubCap);

  // 5 paired split Y-spokes (10 sculpted tapered arms)
  const spokeShape = new THREE.Shape();
  spokeShape.moveTo(-0.016, 0.075);
  spokeShape.lineTo(0.016, 0.075);
  spokeShape.lineTo(0.028, rimSeatR + 0.005);
  spokeShape.lineTo(-0.005, rimSeatR + 0.005);
  spokeShape.closePath();
  const spokeGeo = new THREE.ExtrudeGeometry(spokeShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  spokeGeo.center();

  for (let i = 0; i < 5; i++) {
    const baseAngle = (i / 5) * Math.PI * 2;
    for (const pair of [-0.16, 0.16]) {
      const spoke = new THREE.Mesh(spokeGeo, alloyMat);
      const a = baseAngle + pair;
      const dist = (0.075 + rimSeatR) * 0.5;
      spoke.position.set(Math.cos(a) * dist, Math.sin(a) * dist, 0);
      spoke.rotation.z = a - Math.PI / 2 + pair * 0.45;
      spoke.castShadow = true;
      wheel.add(spoke);
    }
  }

  // Drilled stainless floating brake disc rotor
  const rotorOuter = rimSeatR * 0.86;
  const rotorInner = rimSeatR * 0.56;
  const rotorShape = new THREE.Shape();
  rotorShape.absarc(0, 0, rotorOuter, 0, Math.PI * 2, false);
  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0, rotorInner, 0, Math.PI * 2, true);
  rotorShape.holes.push(centerHole);
  // Real cooling drill holes
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2;
    const hole = new THREE.Path();
    hole.absarc(
      Math.cos(a) * ((rotorOuter + rotorInner) * 0.5),
      Math.sin(a) * ((rotorOuter + rotorInner) * 0.5),
      0.011,
      0,
      Math.PI * 2,
      true
    );
    rotorShape.holes.push(hole);
  }
  const rotorGeo = new THREE.ExtrudeGeometry(rotorShape, {
    depth: 0.008,
    bevelEnabled: false,
    curveSegments: 32,
  });
  const rotor = new THREE.Mesh(rotorGeo, chromeMat);
  rotor.position.z = brakeSide * (tubeR * 0.88);
  wheel.add(rotor);

  // Dark anodized floating rotor carrier + 6 bobbin bolts
  const carrier = new THREE.Mesh(
    new THREE.RingGeometry(0.08, rotorInner + 0.005, 24),
    alloyMat
  );
  carrier.position.z = brakeSide * (tubeR * 0.885);
  carrier.material = (alloyMat as THREE.MeshStandardMaterial).clone();
  carrier.material.side = THREE.DoubleSide;
  wheel.add(carrier);

  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2;
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.018, 6),
      chromeMat
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * rotorInner, Math.sin(a) * rotorInner, brakeSide * (tubeR * 0.885));
    wheel.add(bolt);
  }

  // Sculpted Brembo-style anodized hydraulic brake caliper
  const calShape = new THREE.Shape();
  calShape.moveTo(-0.048, -0.068);
  calShape.quadraticCurveTo(0.065, -0.072, 0.072, 0);
  calShape.quadraticCurveTo(0.065, 0.072, -0.048, 0.068);
  calShape.closePath();
  const caliperGeo = new THREE.ExtrudeGeometry(calShape, {
    depth: 0.064,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
  });
  caliperGeo.center();
  const caliper = new THREE.Mesh(caliperGeo, caliperMat);
  caliper.position.set(-rotorOuter * 0.72, rotorOuter * 0.56, brakeSide * (tubeR * 0.91));
  caliper.rotation.z = -0.68;
  wheel.add(caliper);

  // Brass tire valve stem
  const valve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.006, 0.032, 8),
    new THREE.MeshStandardMaterial({ color: 0xc8a45e, metalness: 0.92, roughness: 0.25 })
  );
  valve.position.set(0, -rimSeatR + 0.018, 0);
  wheel.add(valve);

  return wheel;
}

export function createElectricScooter(
  opts: { thermalMode?: boolean; renderer?: THREE.WebGLRenderer } = {}
): {
  group: THREE.Group;
  headlightMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  bodyMat: THREE.MeshPhysicalMaterial;
} {
  const group = new THREE.Group();
  const r = opts.renderer;

  const tireMaps = r ? createTireTreadMaps(r) : null;
  const carbonMaps = r ? createCarbonFiberMaps(r, 7) : null;
  const leatherMaps = r ? createLeatherMaps(r) : null;
  const metalMaps = r ? createBrushedMetalMaps(r, '#c4cedb', 1, 1) : null;
  const cockpitTex = r ? createCockpitDisplayTexture(r) : null;

  // Metallic automotive obsidian pearl clearcoat paint
  const obsidianPaint = new THREE.MeshPhysicalMaterial({
    color: opts.thermalMode ? 0x16293d : 0x101826,
    metalness: 0.9,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.055,
    reflectivity: 1.0,
  });

  // Secondary satin titanium body trim
  const titaniumTrim = new THREE.MeshPhysicalMaterial({
    color: 0x3b485b,
    map: metalMaps?.map ?? null,
    bumpMap: metalMaps?.bumpMap ?? null,
    bumpScale: 0.004,
    metalness: 0.92,
    roughness: 0.28,
    clearcoat: 0.4,
  });

  // Real 2x2 twill carbon fiber aero panels & fenders
  const carbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: carbonMaps?.map ?? null,
    bumpMap: carbonMaps?.bumpMap ?? null,
    bumpScale: 0.008,
    roughnessMap: carbonMaps?.roughnessMap ?? null,
    metalness: 0.28,
    roughness: 0.36,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  const satinChassis = new THREE.MeshStandardMaterial({
    color: 0x181f2b,
    metalness: 0.78,
    roughness: 0.42,
  });

  const brushedChrome = new THREE.MeshStandardMaterial({
    color: 0xe6edf5,
    metalness: 0.98,
    roughness: 0.09,
  });

  const goldForkMat = new THREE.MeshStandardMaterial({
    color: 0xd1b072,
    metalness: 0.95,
    roughness: 0.16,
  });

  const machinedAlloy = new THREE.MeshStandardMaterial({
    color: 0x1e2633,
    metalness: 0.88,
    roughness: 0.28,
  });

  const tireRubber = new THREE.MeshStandardMaterial({
    color: tireMaps ? 0xffffff : 0x111419,
    map: tireMaps?.map ?? null,
    bumpMap: tireMaps?.bumpMap ?? null,
    bumpScale: 0.015,
    roughnessMap: tireMaps?.roughnessMap ?? null,
    metalness: 0.05,
    roughness: 0.92,
  });

  const leatherSeat = new THREE.MeshPhysicalMaterial({
    color: leatherMaps ? 0xffffff : 0x151922,
    map: leatherMaps?.map ?? null,
    bumpMap: leatherMaps?.bumpMap ?? null,
    bumpScale: 0.012,
    roughnessMap: leatherMaps?.roughnessMap ?? null,
    metalness: 0.04,
    roughness: 0.76,
    sheen: 0.45,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0x3a4658),
  });

  const cyanAccent = new THREE.MeshStandardMaterial({
    color: CYAN_PULSE,
    emissive: CYAN_PULSE,
    emissiveIntensity: 2.1,
    roughness: 0.18,
    metalness: 0.1,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf5fdff,
    emissive: 0xdbf8ff,
    emissiveIntensity: 3.6,
    roughness: 0.04,
  });

  const glassLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f9ff,
    metalness: 0.05,
    roughness: 0.04,
    transmission: 0.75,
    transparent: true,
    opacity: 0.42,
    ior: 1.5,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xff2b4f,
    emissive: 0xff163d,
    emissiveIntensity: 3.0,
    roughness: 0.12,
  });

  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });

  const caliperMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e8c82,
    metalness: 0.78,
    roughness: 0.26,
    clearcoat: 0.8,
  });

  const wheelOuterR = 0.36;
  const tireTube = 0.098;
  const axleY = wheelOuterR + tireTube * 0.66; // flush ground contact

  // Front & rear wheels
  const rearWheel = createWheelAssembly(
    wheelOuterR * 0.98,
    tireTube,
    tireRubber,
    machinedAlloy,
    brushedChrome,
    brushedChrome,
    caliperMat,
    1
  );
  rearWheel.position.set(-0.92, axleY, 0);
  group.add(rearWheel);

  const frontWheel = createWheelAssembly(
    wheelOuterR,
    tireTube * 0.94,
    tireRubber,
    machinedAlloy,
    brushedChrome,
    brushedChrome,
    caliperMat,
    1
  );
  frontWheel.position.set(0.88, axleY, 0);
  group.add(frontWheel);

  // Machined aluminum twin swingarms + axle bolts + piggyback helical coil-over shocks
  for (const side of [-1, 1]) {
    const armShape = new THREE.Shape();
    armShape.moveTo(0, -0.042);
    armShape.lineTo(0.72, -0.058);
    armShape.lineTo(0.72, 0.052);
    armShape.lineTo(0, 0.036);
    armShape.closePath();
    const armGeo = new THREE.ExtrudeGeometry(armShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    armGeo.center();
    const arm = new THREE.Mesh(armGeo, titaniumTrim);
    arm.position.set(-0.56, axleY + 0.025, side * 0.165);
    arm.rotation.z = 0.06;
    arm.castShadow = true;
    group.add(arm);

    // Hex axle nut
    const axleNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.022, 6),
      brushedChrome
    );
    axleNut.rotation.x = Math.PI / 2;
    axleNut.position.set(-0.92, axleY, side * 0.19);
    group.add(axleNut);

    // Real helical coil-over rear shock with gold reservoir cylinder
    const shockGroup = new THREE.Group();
    const damper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.020, 0.017, 0.44, 16),
      brushedChrome
    );
    shockGroup.add(damper);

    const upperCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.040, 0.040, 0.048, 16),
      machinedAlloy
    );
    upperCap.position.y = 0.19;
    shockGroup.add(upperCap);

    const lowerCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.036, 16),
      caliperMat
    );
    lowerCollar.position.y = -0.14;
    shockGroup.add(lowerCollar);

    const springGeo = createHelicalSpringGeometry(0.039, 0.28, 7, 0.0075);
    const spring = new THREE.Mesh(springGeo, titaniumTrim);
    spring.position.y = 0.02;
    shockGroup.add(spring);

    // Piggyback nitrogen reservoir
    const res = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.13, 14),
      goldForkMat
    );
    res.position.set(-0.055, 0.14, 0);
    shockGroup.add(res);

    shockGroup.position.set(-0.78, axleY + 0.26, side * 0.16);
    shockGroup.rotation.z = -0.32;
    group.add(shockGroup);
  }

  // Sculpted carbon-fiber lower belly pan & battery vault
  const bellyShape = new THREE.Shape();
  bellyShape.moveTo(-0.48, 0.40);
  bellyShape.lineTo(0.46, 0.40);
  bellyShape.quadraticCurveTo(0.62, 0.44, 0.68, 0.62);
  bellyShape.lineTo(-0.48, 0.62);
  bellyShape.closePath();
  const bellyGeo = new THREE.ExtrudeGeometry(bellyShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.038,
    bevelSize: 0.028,
    bevelSegments: 4,
  });
  bellyGeo.center();
  const belly = new THREE.Mesh(bellyGeo, carbonMat);
  belly.position.set(0.04, 0.46, 0);
  belly.castShadow = true;
  belly.receiveShadow = true;
  group.add(belly);

  // Ribbed rubber floorboard deck inlays
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.012, 0.34),
      tireRubber
    );
    rib.position.set(-0.18 + i * 0.095, 0.59, 0);
    group.add(rib);
  }

  // Main sculpted obsidian clearcoat aerodynamic fairing shell
  const fairingShape = new THREE.Shape();
  fairingShape.moveTo(-1.04, 0.72);
  fairingShape.quadraticCurveTo(-0.98, 0.54, -0.44, 0.49);
  fairingShape.lineTo(0.32, 0.50);
  fairingShape.quadraticCurveTo(0.56, 0.52, 0.68, 0.76);
  fairingShape.quadraticCurveTo(0.84, 1.06, 0.76, 1.24);
  fairingShape.lineTo(0.56, 1.26);
  fairingShape.quadraticCurveTo(0.46, 0.96, 0.34, 0.64);
  fairingShape.lineTo(-0.24, 0.62);
  fairingShape.quadraticCurveTo(-0.34, 0.88, -0.42, 0.96);
  fairingShape.lineTo(-1.08, 0.92);
  fairingShape.closePath();

  const fairingGeo = new THREE.ExtrudeGeometry(fairingShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.042,
    bevelSegments: 6,
    curveSegments: 24,
  });
  fairingGeo.center();
  const fairing = new THREE.Mesh(fairingGeo, obsidianPaint);
  fairing.position.set(-0.08, 0.80, 0);
  fairing.castShadow = true;
  fairing.receiveShadow = true;
  group.add(fairing);

  // Sculpted side brushed-titanium aero wing blades + subtle cyan DRL light pipe
  for (const side of [-1, 1]) {
    const wingShape = new THREE.Shape();
    wingShape.moveTo(-0.56, 0);
    wingShape.lineTo(0.44, -0.02);
    wingShape.quadraticCurveTo(0.58, 0.02, 0.62, 0.14);
    wingShape.lineTo(0.38, 0.08);
    wingShape.lineTo(-0.48, 0.09);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 3,
    });
    wingGeo.center();
    const wing = new THREE.Mesh(wingGeo, titaniumTrim);
    wing.position.set(-0.18, 0.72, side * 0.232);
    wing.rotation.z = -0.11;
    wing.castShadow = true;
    group.add(wing);

    // Subtle under-floorboard ambient light strip
    const strip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 0.76, 4, 8),
      cyanAccent
    );
    strip.rotation.z = Math.PI / 2;
    strip.position.set(0.02, 0.37, side * 0.205);
    group.add(strip);

    // Side cooling vent louvers on rear fairing
    for (let v = 0; v < 3; v++) {
      const louver = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.014, 0.018),
        machinedAlloy
      );
      louver.position.set(-0.68, 0.75 + v * 0.04, side * 0.228);
      louver.rotation.z = 0.25;
      group.add(louver);
    }
  }

  // Ergonomic contoured multi-tier stitched leather saddle
  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.56, 0.0);
  seatShape.lineTo(0.34, 0.0);
  seatShape.quadraticCurveTo(0.42, 0.11, 0.26, 0.15);
  seatShape.quadraticCurveTo(0.04, 0.13, -0.06, 0.18);
  seatShape.lineTo(-0.46, 0.20);
  seatShape.quadraticCurveTo(-0.59, 0.16, -0.56, 0.0);
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.052,
    bevelSize: 0.042,
    bevelSegments: 5,
    curveSegments: 20,
  });
  seatGeo.center();
  const seat = new THREE.Mesh(seatGeo, leatherSeat);
  seat.position.set(-0.60, 1.03, 0);
  seat.castShadow = true;
  group.add(seat);

  // Curved tubular passenger grab rail behind seat
  const grabCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.88, 0.96, 0.18),
    new THREE.Vector3(-1.12, 1.03, 0.14),
    new THREE.Vector3(-1.18, 1.04, 0),
    new THREE.Vector3(-1.12, 1.03, -0.14),
    new THREE.Vector3(-0.88, 0.96, -0.18),
  ]);
  const grabRail = new THREE.Mesh(
    new THREE.TubeGeometry(grabCurve, 28, 0.018, 10, false),
    titaniumTrim
  );
  grabRail.castShadow = true;
  group.add(grabRail);

  // Carbon fiber rear wheel hugger fender
  const rearFender = new THREE.Mesh(
    new THREE.CylinderGeometry(
      wheelOuterR + 0.105,
      wheelOuterR + 0.105,
      0.22,
      32,
      1,
      true,
      Math.PI * 0.24,
      Math.PI * 0.62
    ),
    carbonMat
  );
  rearFender.rotation.x = Math.PI / 2;
  rearFender.position.set(-0.92, axleY, 0);
  rearFender.material = (carbonMat as THREE.MeshPhysicalMaterial).clone();
  rearFender.material.side = THREE.DoubleSide;
  group.add(rearFender);

  // License plate bracket + smoked LED blade taillight + rear turn signals
  const tailArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.028, 0.11),
    satinChassis
  );
  tailArm.position.set(-1.18, 0.84, 0);
  tailArm.rotation.z = 0.34;
  group.add(tailArm);

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.16, 0.20),
    satinChassis
  );
  plate.position.set(-1.31, 0.74, 0);
  plate.rotation.z = -0.36;
  group.add(plate);

  const tailLight = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.016, 0.22, 6, 12),
    taillightMat
  );
  tailLight.rotation.x = Math.PI / 2;
  tailLight.position.set(-1.08, 0.94, 0);
  group.add(tailLight);

  for (const s of [-1, 1]) {
    const rInd = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.011, 0.045, 4, 8),
      amberMat
    );
    rInd.rotation.x = Math.PI / 2;
    rInd.position.set(-1.26, 0.81, s * 0.14);
    group.add(rInd);
  }

  // Inverted USD telescopic front forks with titanium-gold anodized stanchions
  const rake = 0.31;
  for (const side of [-1, 1]) {
    // Upper outer gold tube
    const upperFork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.026, 0.48, 20),
      goldForkMat
    );
    upperFork.position.set(0.68, 0.87, side * 0.125);
    upperFork.rotation.z = rake;
    upperFork.castShadow = true;
    group.add(upperFork);

    // Lower inner chrome slider
    const lowerFork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.38, 20),
      brushedChrome
    );
    lowerFork.position.set(0.81, 0.54, side * 0.125);
    lowerFork.rotation.z = rake;
    lowerFork.castShadow = true;
    group.add(lowerFork);

    // Dust seal collar
    const seal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.026, 18),
      tireRubber
    );
    seal.position.set(0.76, 0.67, side * 0.125);
    seal.rotation.z = rake;
    group.add(seal);

    // Lower fork axle lug
    const lug = new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.068, 0.048),
      machinedAlloy
    );
    lug.position.set(0.88, axleY, side * 0.125);
    group.add(lug);

    // Side amber fork reflector
    const ref = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.095, 0.01),
      amberMat
    );
    ref.position.set(0.85, 0.58, side * 0.155);
    ref.rotation.z = rake;
    group.add(ref);
  }

  // CNC triple clamp bridge
  for (const ty of [1.04, 0.86]) {
    const clamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.032, 0.30),
      machinedAlloy
    );
    clamp.position.set(0.62 + (1.04 - ty) * 0.32, ty, 0);
    clamp.rotation.z = rake;
    group.add(clamp);
  }

  // Sculpted carbon-fiber front fender
  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(
      wheelOuterR + 0.105,
      wheelOuterR + 0.105,
      0.20,
      32,
      1,
      true,
      Math.PI * 0.34,
      Math.PI * 0.68
    ),
    carbonMat
  );
  frontFender.rotation.x = Math.PI / 2;
  frontFender.position.set(0.88, axleY, 0);
  frontFender.material = (carbonMat as THREE.MeshPhysicalMaterial).clone();
  frontFender.material.side = THREE.DoubleSide;
  group.add(frontFender);

  // Sculpted aerodynamic front headlight cowl with recessed LED projector optic
  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(-0.12, -0.22);
  cowlShape.lineTo(0.16, -0.18);
  cowlShape.quadraticCurveTo(0.24, 0.0, 0.12, 0.22);
  cowlShape.lineTo(-0.14, 0.20);
  cowlShape.closePath();
  const cowlGeo = new THREE.ExtrudeGeometry(cowlShape, {
    depth: 0.30,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.032,
    bevelSegments: 5,
  });
  cowlGeo.center();
  const cowl = new THREE.Mesh(cowlGeo, obsidianPaint);
  cowl.position.set(0.72, 1.07, 0);
  cowl.rotation.z = rake * 0.78;
  cowl.castShadow = true;
  group.add(cowl);

  // Recessed LED projector lens assembly + chrome reflector + acrylic cover + DRL ring
  const headBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.015, 14, 36),
    brushedChrome
  );
  headBezel.rotation.y = Math.PI / 2;
  headBezel.rotation.x = 0.22;
  headBezel.position.set(0.895, 1.045, 0);
  group.add(headBezel);

  const drlRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.090, 0.010, 12, 36),
    cyanAccent
  );
  drlRing.rotation.y = Math.PI / 2;
  drlRing.position.set(0.902, 1.045, 0);
  group.add(drlRing);

  const projector = new THREE.Mesh(
    new THREE.SphereGeometry(0.064, 24, 20),
    headlightMat
  );
  projector.scale.set(0.45, 1, 1);
  projector.position.set(0.885, 1.045, 0);
  group.add(projector);

  const outerGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.098, 24, 20),
    glassLensMat
  );
  outerGlass.scale.set(0.32, 1, 1);
  outerGlass.position.set(0.908, 1.045, 0);
  group.add(outerGlass);

  // Swept tapered fatbar handlebars (`TubeGeometry` curve)
  const barCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 1.38, -0.44),
    new THREE.Vector3(0.51, 1.39, -0.22),
    new THREE.Vector3(0.53, 1.37, 0),
    new THREE.Vector3(0.51, 1.39, 0.22),
    new THREE.Vector3(0.46, 1.38, 0.44),
  ]);
  const bar = new THREE.Mesh(
    new THREE.TubeGeometry(barCurve, 28, 0.018, 12, false),
    titaniumTrim
  );
  bar.castShadow = true;
  group.add(bar);

  // Bar riser stem
  const riser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.038, 0.16, 16),
    machinedAlloy
  );
  riser.position.set(0.55, 1.29, 0);
  riser.rotation.z = rake;
  group.add(riser);

  for (const side of [-1, 1]) {
    // Textured ergonomic rubber grips
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.15, 16),
      tireRubber
    );
    grip.rotation.x = Math.PI / 2;
    grip.rotation.y = side * -0.18;
    grip.position.set(0.475, 1.382, side * 0.37);
    group.add(grip);

    // Bar-end anodized weight caps
    const barEnd = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.024, 0.028, 16),
      brushedChrome
    );
    barEnd.rotation.x = Math.PI / 2;
    barEnd.position.set(0.46, 1.38, side * 0.455);
    group.add(barEnd);

    // Switchgear cube + brake fluid reservoir + sculpted lever
    const sw = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.058, 0.058),
      satinChassis
    );
    sw.position.set(0.50, 1.385, side * 0.25);
    group.add(sw);

    const lever = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.014, 0.145),
      brushedChrome
    );
    lever.position.set(0.545, 1.375, side * 0.34);
    lever.rotation.y = side * -0.22;
    group.add(lever);

    // Sequential front LED turn signal blade
    const signal = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.011, 0.055, 4, 8),
      headlightMat
    );
    signal.rotation.x = Math.PI / 2;
    signal.position.set(0.62, 1.29, side * 0.22);
    group.add(signal);

    // Forged angled mirror stalk + teardrop aero housing
    const stalkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.50, 1.41, side * 0.27),
      new THREE.Vector3(0.48, 1.54, side * 0.32),
      new THREE.Vector3(0.45, 1.61, side * 0.39),
    ]);
    const stalk = new THREE.Mesh(
      new THREE.TubeGeometry(stalkCurve, 14, 0.0075, 8, false),
      satinChassis
    );
    group.add(stalk);

    const mirrorShape = new THREE.Shape();
    mirrorShape.moveTo(0, -0.042);
    mirrorShape.quadraticCurveTo(0.14, -0.05, 0.155, 0.0);
    mirrorShape.quadraticCurveTo(0.14, 0.05, 0, 0.042);
    mirrorShape.closePath();
    const mirrorGeo = new THREE.ExtrudeGeometry(mirrorShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 3,
    });
    mirrorGeo.center();
    const mirror = new THREE.Mesh(mirrorGeo, obsidianPaint);
    mirror.position.set(0.44, 1.615, side * 0.435);
    mirror.rotation.y = Math.PI / 2 + side * -0.22;
    group.add(mirror);
  }

  // Digital TFT glass instrument cluster with high-res cockpit UI
  const dashFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.125, 0.022, 0.245),
    machinedAlloy
  );
  dashFrame.position.set(0.56, 1.43, 0);
  dashFrame.rotation.z = -0.58;
  group.add(dashFrame);

  const dashScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.215, 0.105),
    cockpitTex
      ? new THREE.MeshBasicMaterial({ map: cockpitTex })
      : new THREE.MeshBasicMaterial({ color: CYAN_PULSE })
  );
  dashScreen.rotation.order = 'YXZ';
  dashScreen.rotation.y = Math.PI / 2;
  dashScreen.rotation.x = -0.99;
  dashScreen.position.set(0.548, 1.442, 0);
  group.add(dashScreen);

  // Forged aluminum kickstand with rubber foot pad
  const kickstand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.010, 0.42, 12),
    titaniumTrim
  );
  kickstand.position.set(-0.08, 0.19, 0.22);
  kickstand.rotation.x = 0.36;
  kickstand.rotation.z = -0.20;
  group.add(kickstand);

  const footPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.014, 0.045),
    tireRubber
  );
  footPad.position.set(-0.04, 0.008, 0.295);
  group.add(footPad);

  return { group, headlightMat, accentMat: cyanAccent, bodyMat: obsidianPaint };
}

/**
 * Photorealistic Gen-4 industrial EV battery swapping station cabinet:
 * chamfered powder-coated enclosure, brushed stainless steel cladding,
 * 8 recessed docking bays (2x4) with machined battery packs, pull handles,
 * louvered cooling vents, OLED HMI touchscreen, RFID pad, E-stop, canopy,
 * and protective steel bollards.
 */
export function createSwapStationCabinet(renderer: THREE.WebGLRenderer): {
  group: THREE.Group;
  bayPacks: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const bayPacks: THREE.Mesh[] = [];

  const steelMaps = createBrushedMetalMaps(renderer, '#566579', 2, 1);
  const ventTex = createVentGrillTexture(renderer);
  const hmiTex = createStationAccentTexture(renderer);

  const brushedSteel = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: steelMaps.map,
    bumpMap: steelMaps.bumpMap,
    bumpScale: 0.005,
    roughnessMap: steelMaps.roughnessMap,
    metalness: 0.9,
    roughness: 0.32,
    clearcoat: 0.35,
  });

  const powderCoat = new THREE.MeshPhysicalMaterial({
    color: 0x101723,
    metalness: 0.42,
    roughness: 0.48,
    clearcoat: 0.2,
  });

  const machinedDark = new THREE.MeshStandardMaterial({
    color: 0x1d2636,
    metalness: 0.85,
    roughness: 0.3,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe6f3,
    metalness: 0.96,
    roughness: 0.14,
  });

  const cyanLed = new THREE.MeshStandardMaterial({
    color: CYAN_PULSE,
    emissive: CYAN_PULSE,
    emissiveIntensity: 1.9,
    roughness: 0.18,
  });

  const emeraldLed = new THREE.MeshStandardMaterial({
    color: EMERALD_OK,
    emissive: EMERALD_OK,
    emissiveIntensity: 1.8,
    roughness: 0.18,
  });

  const tealLed = new THREE.MeshStandardMaterial({
    color: HOLO_TEAL,
    emissive: HOLO_TEAL,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdcf4ff,
    metalness: 0.06,
    roughness: 0.05,
    transparent: true,
    opacity: 0.16,
    clearcoat: 1.0,
    depthWrite: false,
  });

  // Heavy chamfered concrete/steel mounting plinth + anchor bolts
  const plinthShape = new THREE.Shape();
  const pw = 2.26;
  const pd = 0.78;
  plinthShape.moveTo(-pw + 0.08, -pd);
  plinthShape.lineTo(pw - 0.08, -pd);
  plinthShape.quadraticCurveTo(pw, -pd, pw, -pd + 0.08);
  plinthShape.lineTo(pw, pd - 0.08);
  plinthShape.quadraticCurveTo(pw, pd, pw - 0.08, pd);
  plinthShape.lineTo(-pw + 0.08, pd);
  plinthShape.quadraticCurveTo(-pw, pd, -pw, pd - 0.08);
  plinthShape.lineTo(-pw, -pd + 0.08);
  plinthShape.quadraticCurveTo(-pw, -pd, -pw + 0.08, -pd);
  const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  plinthGeo.rotateX(-Math.PI / 2);
  const plinth = new THREE.Mesh(plinthGeo, powderCoat);
  plinth.position.y = 0.02;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // Main rounded-corner industrial cabinet chassis
  const cabShape = new THREE.Shape();
  const cw = 2.12;
  const cd = 0.58;
  const cr = 0.10;
  cabShape.moveTo(-cw + cr, -cd);
  cabShape.lineTo(cw - cr, -cd);
  cabShape.quadraticCurveTo(cw, -cd, cw, -cd + cr);
  cabShape.lineTo(cw, cd - cr);
  cabShape.quadraticCurveTo(cw, cd, cw - cr, cd);
  cabShape.lineTo(-cw + cr, cd);
  cabShape.quadraticCurveTo(-cw, cd, -cw, cd - cr);
  cabShape.lineTo(-cw, -cd + cr);
  cabShape.quadraticCurveTo(-cw, -cd, -cw + cr, -cd);
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 2.72,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.024,
    bevelSegments: 4,
  });
  cabGeo.rotateX(-Math.PI / 2);
  const cabinet = new THREE.Mesh(cabGeo, brushedSteel);
  cabinet.position.y = 0.16;
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);

  // Recessed powder-coated front technical fascia
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(3.92, 2.52, 0.08),
    powderCoat
  );
  fascia.position.set(0, 1.52, 0.58);
  group.add(fascia);

  // Cantilevered weather canopy with drip lip & recessed LED downlight strip
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-2.22, -0.68);
  canopyShape.lineTo(2.22, -0.68);
  canopyShape.lineTo(2.22, 0.86);
  canopyShape.quadraticCurveTo(2.22, 0.96, 2.12, 0.96);
  canopyShape.lineTo(-2.12, 0.96);
  canopyShape.quadraticCurveTo(-2.22, 0.96, -2.22, 0.86);
  canopyShape.closePath();
  const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  canopyGeo.rotateX(-Math.PI / 2);
  const canopy = new THREE.Mesh(canopyGeo, brushedSteel);
  canopy.position.set(0, 2.90, 0);
  canopy.castShadow = true;
  group.add(canopy);

  // Subtle recessed architectural LED light bar under canopy front lip
  const soffitLight = new THREE.Mesh(
    new THREE.BoxGeometry(3.75, 0.02, 0.038),
    cyanLed
  );
  soffitLight.position.set(0, 2.885, 0.80);
  group.add(soffitLight);

  // Upper louvered cooling exhaust vents (above bays)
  for (let i = 0; i < 2; i++) {
    const vent = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.34),
      new THREE.MeshStandardMaterial({
        map: ventTex,
        metalness: 0.72,
        roughness: 0.42,
      })
    );
    vent.position.set(-1.12 + i * 1.48, 2.52, 0.625);
    group.add(vent);
  }

  // Right-side flush anti-glare OLED HMI touchscreen + RFID pad + E-stop button
  const hmiBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 1.56, 0.035),
    machinedDark
  );
  hmiBezel.position.set(1.44, 1.66, 0.625);
  group.add(hmiBezel);

  const hmiScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 1.46),
    new THREE.MeshBasicMaterial({ map: hmiTex })
  );
  hmiScreen.position.set(1.44, 1.66, 0.646);
  group.add(hmiScreen);

  const hmiGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 1.48),
    glassMat
  );
  hmiGlass.position.set(1.44, 1.66, 0.649);
  group.add(hmiGlass);

  // RFID contactless card reader module
  const rfid = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.18, 0.03),
    machinedDark
  );
  rfid.position.set(1.44, 0.68, 0.635);
  group.add(rfid);
  const rfidRing = new THREE.Mesh(
    new THREE.RingGeometry(0.04, 0.055, 24),
    cyanLed
  );
  rfidRing.position.set(1.44, 0.68, 0.652);
  group.add(rfidRing);

  // Emergency E-Stop mushroom switch with yellow safety collar
  const eCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.06, 0.025, 20),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
  );
  eCollar.rotation.x = Math.PI / 2;
  eCollar.position.set(1.74, 0.68, 0.63);
  group.add(eCollar);
  const eBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.032, 0.045, 20),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25 })
  );
  eBtn.rotation.x = Math.PI / 2;
  eBtn.position.set(1.74, 0.68, 0.655);
  group.add(eBtn);

  // Side illuminated branding panel totem
  const sidePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 1.72),
    new THREE.MeshBasicMaterial({ map: hmiTex })
  );
  sidePanel.position.set(-2.155, 1.58, 0);
  sidePanel.rotation.y = -Math.PI / 2;
  group.add(sidePanel);

  // 8 Recessed Industrial Battery Swap Bays (2 rows × 4 columns)
  const bayW = 0.62;
  const bayH = 0.80;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const idx = row * 4 + col;
      const bx = -1.48 + col * 0.71;
      const by = 0.76 + row * 0.94;

      // Dark anodized recessed compartment liner
      const cavity = new THREE.Mesh(
        new THREE.BoxGeometry(bayW, bayH, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x050911, roughness: 0.65, metalness: 0.3 })
      );
      cavity.position.set(bx, by, 0.618);
      group.add(cavity);

      // Machined steel door bezel surround
      const bezelTop = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.03, 0.028, 0.04), machinedDark);
      bezelTop.position.set(bx, by + bayH / 2, 0.63);
      group.add(bezelTop);
      const bezelBot = bezelTop.clone();
      bezelBot.position.y = by - bayH / 2;
      group.add(bezelBot);

      // Hairline LED status bar at top of each compartment
      const statusMat = idx === 1 ? tealLed : idx === 5 ? cyanLed : emeraldLed;
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(bayW - 0.14, 0.016, 0.02), statusMat);
      ledStrip.position.set(bx, by + bayH / 2 - 0.04, 0.642);
      group.add(ledStrip);

      // Removable industrial battery pack module with handle + heatsink ribs
      const packGroup = new THREE.Group();
      const packBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.60, 0.24),
        machinedDark
      );
      packBody.castShadow = true;
      packGroup.add(packBody);

      // Brushed stainless pack front faceplate
      const face = new THREE.Mesh(
        new THREE.BoxGeometry(0.41, 0.54, 0.016),
        brushedSteel
      );
      face.position.z = 0.122;
      packGroup.add(face);

      // Extruded grab handle bar
      const handleBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.026, 0.038),
        chromeMat
      );
      handleBar.position.set(0, 0.18, 0.145);
      packGroup.add(handleBar);

      // Horizontal machined cooling ribs on pack face
      for (let f = 0; f < 4; f++) {
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.018, 0.018),
          powderCoat
        );
        rib.position.set(0, -0.02 - f * 0.055, 0.132);
        packGroup.add(rib);
      }

      // Vertical LED charge strip on battery pack
      const chargeBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.22, 0.016),
        statusMat
      );
      chargeBar.position.set(0.14, 0.02, 0.136);
      packGroup.add(chargeBar);

      // Wrap packGroup inside a proxy mesh for easy z-animation via bayPacks[]
      const anchor = new THREE.Mesh(
        new THREE.BoxGeometry(0.001, 0.001, 0.001),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      anchor.add(packGroup);
      anchor.position.set(bx, by - 0.03, idx === 1 ? 0.68 : 0.54);
      anchor.userData = { bayIdx: idx, baseZ: 0.54 };
      group.add(anchor);
      bayPacks.push(anchor);
    }
  }

  // Twin industrial steel protective bollards flanking cabinet
  for (const bx of [-2.48, 2.48]) {
    const bollard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.072, 0.88, 24),
      brushedSteel
    );
    bollard.position.set(bx, 0.44, 0.62);
    bollard.castShadow = true;
    group.add(bollard);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.06, 24),
      cyanLed
    );
    collar.position.set(bx, 0.78, 0.62);
    group.add(collar);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      chromeMat
    );
    cap.position.set(bx, 0.88, 0.62);
    group.add(cap);
  }

  return { group, bayPacks };
}
