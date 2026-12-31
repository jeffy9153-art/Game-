import * as THREE from 'three';
import { ProceduralTexturePack } from './textures';
import { HouseDef, ObstacleKind } from './types';

export interface SharedMaterials {
  shroud: THREE.MeshStandardMaterial;
  rope: THREE.MeshStandardMaterial;
  face: THREE.MeshStandardMaterial;
  eyeGlow: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  roofTile: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  rustMetal: THREE.MeshStandardMaterial;
  carPaintRed: THREE.MeshStandardMaterial;
  carPaintBlue: THREE.MeshStandardMaterial;
  carGlass: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  bamboo: THREE.MeshStandardMaterial;
  palmTrunk: THREE.MeshStandardMaterial;
  leafBanana: THREE.MeshStandardMaterial;
  leafCoconut: THREE.MeshStandardMaterial;
  windowDark: THREE.MeshStandardMaterial;
  windowWarm: THREE.MeshStandardMaterial;
  puddle: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  safeGlow: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createSharedMaterials(tex: ProceduralTexturePack): SharedMaterials {
  const list: THREE.Material[] = [];
  const add = <T extends THREE.Material>(m: T): T => {
    list.push(m);
    return m;
  };

  return {
    shroud: add(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.shroudMap,
        bumpMap: tex.shroudBump,
        bumpScale: 0.04,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    rope: add(
      new THREE.MeshStandardMaterial({
        color: 0x5c4a32,
        roughness: 0.95,
        metalness: 0.0,
      }),
    ),
    face: add(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.pocongFaceMap,
        roughness: 0.72,
        metalness: 0.05,
      }),
    ),
    eyeGlow: add(
      new THREE.MeshStandardMaterial({
        color: 0xff3b26,
        emissive: 0xff2211,
        emissiveIntensity: 3.4,
        roughness: 0.2,
        metalness: 0.1,
      }),
    ),
    wood: add(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.woodMap,
        bumpMap: tex.woodBump,
        bumpScale: 0.03,
        roughness: 0.88,
        metalness: 0.02,
      }),
    ),
    plaster: add(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.plasterMap,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    roofTile: add(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.roofTileMap,
        bumpMap: tex.roofTileBump,
        bumpScale: 0.05,
        roughness: 0.85,
        metalness: 0.02,
      }),
    ),
    darkMetal: add(
      new THREE.MeshStandardMaterial({
        color: 0x262c34,
        roughness: 0.42,
        metalness: 0.78,
      }),
    ),
    rustMetal: add(
      new THREE.MeshStandardMaterial({
        color: 0x4b3328,
        roughness: 0.82,
        metalness: 0.35,
      }),
    ),
    carPaintRed: add(
      new THREE.MeshStandardMaterial({
        color: 0x562322,
        roughness: 0.48,
        metalness: 0.45,
      }),
    ),
    carPaintBlue: add(
      new THREE.MeshStandardMaterial({
        color: 0x25445c,
        roughness: 0.46,
        metalness: 0.42,
      }),
    ),
    carGlass: add(
      new THREE.MeshStandardMaterial({
        color: 0x16222c,
        roughness: 0.14,
        metalness: 0.75,
      }),
    ),
    rubber: add(
      new THREE.MeshStandardMaterial({
        color: 0x181a1c,
        roughness: 0.94,
        metalness: 0.0,
      }),
    ),
    bamboo: add(
      new THREE.MeshStandardMaterial({
        color: 0x625a34,
        roughness: 0.76,
        metalness: 0.0,
      }),
    ),
    palmTrunk: add(
      new THREE.MeshStandardMaterial({
        color: 0x3b3126,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    leafBanana: add(
      new THREE.MeshStandardMaterial({
        color: 0x243b24,
        roughness: 0.62,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    ),
    leafCoconut: add(
      new THREE.MeshStandardMaterial({
        color: 0x1d3321,
        roughness: 0.68,
        metalness: 0.02,
        side: THREE.DoubleSide,
      }),
    ),
    windowDark: add(
      new THREE.MeshStandardMaterial({
        color: 0x0b0f14,
        roughness: 0.25,
        metalness: 0.6,
      }),
    ),
    windowWarm: add(
      new THREE.MeshStandardMaterial({
        color: 0xf4c47a,
        emissive: 0xe6953a,
        emissiveIntensity: 1.85,
        roughness: 0.4,
        metalness: 0.0,
      }),
    ),
    puddle: add(
      new THREE.MeshStandardMaterial({
        color: 0x0a1118,
        roughness: 0.36,
        metalness: 0.14,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
    contactShadow: add(
      new THREE.MeshBasicMaterial({
        map: tex.contactShadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      }),
    ),
    safeGlow: add(
      new THREE.MeshStandardMaterial({
        color: 0xffe4b3,
        emissive: 0xffa838,
        emissiveIntensity: 2.8,
        roughness: 0.3,
      }),
    ),
    dispose: () => {
      list.forEach((m) => m.dispose());
    },
  };
}

function addContactShadow(group: THREE.Group, mat: SharedMaterials, rx: number, rz: number) {
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2);
  const disc = new THREE.Mesh(geo, mat.contactShadow);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.02;
  group.add(disc);
}

/**
 * Hero enemy: Terrifying 3D Indonesian Pocong in dirty white tied burial shroud (kain kafan).
 * Bottom-center pivot at y = 0. Includes tied crown tuft, neck/waist/ankle cords, gaunt pale face, glowing red eyes.
 */
export function buildPocongMesh(mat: SharedMaterials): {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  eyeLeft: THREE.Mesh;
  eyeRight: THREE.Mesh;
} {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  addContactShadow(group, mat, 0.55, 0.55);

  // Sculpted tied shroud silhouette via LatheGeometry (bottom feet tied -> cinched knees -> torso -> cinched neck -> hood)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.11, 0.06),
    new THREE.Vector2(0.08, 0.16), // ankle tie
    new THREE.Vector2(0.19, 0.38),
    new THREE.Vector2(0.22, 0.68),
    new THREE.Vector2(0.18, 0.85), // waist tie
    new THREE.Vector2(0.27, 1.15),
    new THREE.Vector2(0.30, 1.38), // shoulders wrapped tight
    new THREE.Vector2(0.14, 1.56), // neck tie
    new THREE.Vector2(0.23, 1.73), // head bulge
    new THREE.Vector2(0.21, 1.90),
    new THREE.Vector2(0.07, 2.02), // crown tie
    new THREE.Vector2(0.15, 2.22), // flared pocong top-knot tuft
    new THREE.Vector2(0.02, 2.28),
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 18);
  bodyGeo.computeVertexNormals();
  const bodyMesh = new THREE.Mesh(bodyGeo, mat.shroud);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyPivot.add(bodyMesh);

  // Tied binding cords around ankles, waist, neck, and crown
  const bindings: Array<[number, number]> = [
    [0.16, 0.092],
    [0.85, 0.195],
    [1.56, 0.15],
    [2.02, 0.08],
  ];
  for (const [by, br] of bindings) {
    const cord = new THREE.Mesh(new THREE.TorusGeometry(br, 0.022, 6, 14), mat.rope);
    cord.rotation.x = Math.PI / 2;
    cord.position.y = by;
    bodyPivot.add(cord);
  }

  // Pale exposed face peeking inside hood opening facing +Z (we rotate group to face player)
  const faceGeo = new THREE.SphereGeometry(0.165, 14, 12, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.25, Math.PI * 0.5);
  const faceMesh = new THREE.Mesh(faceGeo, mat.face);
  faceMesh.position.set(0, 1.74, 0.085);
  faceMesh.rotation.y = Math.PI / 2;
  bodyPivot.add(faceMesh);

  // Glowing piercing red eyes
  const eyeGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const eyeLeft = new THREE.Mesh(eyeGeo, mat.eyeGlow);
  eyeLeft.position.set(-0.062, 1.77, 0.228);
  const eyeRight = new THREE.Mesh(eyeGeo, mat.eyeGlow);
  eyeRight.position.set(0.062, 1.77, 0.228);
  bodyPivot.add(eyeLeft, eyeRight);

  // Subtle folded cloth lip framing the face opening
  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.032, 6, 14), mat.shroud);
  hoodRim.position.set(0, 1.75, 0.145);
  hoodRim.scale.set(0.92, 1.08, 0.8);
  bodyPivot.add(hoodRim);

  return { group, bodyPivot, eyeLeft, eyeRight };
}

/**
 * Broken-down Indonesian commuter motorcycle (motor bebek) at player spawn & roadside.
 */
export function buildMotorcycleMesh(mat: SharedMaterials, hasHazard = false): {
  group: THREE.Group;
  hazardBulb?: THREE.Mesh;
} {
  const group = new THREE.Group();
  addContactShadow(group, mat, 0.65, 1.25);

  const body = new THREE.Group();
  if (!hasHazard) {
    // Tipped slightly as if abandoned
    body.rotation.z = 0.22;
    body.position.y = 0.06;
  } else {
    body.rotation.z = 0.08;
  }
  group.add(body);

  // Wheels
  const wheelGeo = new THREE.TorusGeometry(0.29, 0.075, 8, 16);
  const wheelFront = new THREE.Mesh(wheelGeo, mat.rubber);
  wheelFront.rotation.y = Math.PI / 2;
  wheelFront.position.set(0, 0.36, -0.68);
  const wheelRear = new THREE.Mesh(wheelGeo, mat.rubber);
  wheelRear.rotation.y = Math.PI / 2;
  wheelRear.position.set(0, 0.36, 0.66);
  body.add(wheelFront, wheelRear);

  // Metal hubs
  const hubGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 10);
  const hubF = new THREE.Mesh(hubGeo, mat.darkMetal);
  hubF.rotation.z = Math.PI / 2;
  hubF.position.copy(wheelFront.position);
  const hubR = new THREE.Mesh(hubGeo, mat.darkMetal);
  hubR.rotation.z = Math.PI / 2;
  hubR.position.copy(wheelRear.position);
  body.add(hubF, hubR);

  // Frame / chassis + fairing
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 1.22), mat.carPaintRed);
  chassis.position.set(0, 0.62, 0.05);
  chassis.castShadow = true;
  body.add(chassis);

  // Front fork + headlight cowl
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 0.18), mat.darkMetal);
  fork.position.set(0, 0.72, -0.58);
  fork.rotation.x = 0.25;
  body.add(fork);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 6), mat.darkMetal);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.05, -0.46);
  body.add(handlebar);

  // Seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.74), mat.rubber);
  seat.position.set(0, 0.84, 0.34);
  body.add(seat);

  // Exhaust pipe
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 6), mat.rustMetal);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.21, 0.42, 0.48);
  body.add(exhaust);

  let hazardBulb: THREE.Mesh | undefined;
  if (hasHazard) {
    const hazardMat = new THREE.MeshStandardMaterial({
      color: 0xff8c24,
      emissive: 0xff6a00,
      emissiveIntensity: 3.0,
      roughness: 0.2,
    });
    hazardBulb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.06), hazardMat);
    hazardBulb.position.set(0, 0.78, 0.78);
    body.add(hazardBulb);

    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffe4b8,
      emissive: 0xf4c278,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const headBulb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.06), headMat);
    headBulb.position.set(0, 0.98, -0.62);
    body.add(headBulb);
  }

  return { group, hazardBulb };
}

/**
 * Abandoned Indonesian village vehicles & obstacles.
 */
export function buildObstacleMesh(kind: ObstacleKind, mat: SharedMaterials): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'motorcycle') {
    const { group: m } = buildMotorcycleMesh(mat, false);
    return m;
  }

  if (kind === 'pothole') {
    // Dark muddy crater rim + subtle dark rain water puddle
    const mudMat = new THREE.MeshStandardMaterial({
      color: 0x161411,
      roughness: 0.96,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const rim = new THREE.Mesh(new THREE.CircleGeometry(0.95, 11), mudMat);
    rim.rotation.x = -Math.PI / 2;
    rim.scale.set(0.95, 1.18, 1);
    rim.position.y = 0.012;
    group.add(rim);

    const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.68, 11), mat.puddle);
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.set(0.92, 1.1, 1);
    puddle.position.y = 0.022;
    group.add(puddle);
    return group;
  }

  if (kind === 'car') {
    addContactShadow(group, mat, 1.15, 2.25);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.72, 3.85), mat.carPaintRed);
    body.position.y = 0.68;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.62, 2.05), mat.carPaintRed);
    cabin.position.set(0, 1.32, 0.15);
    cabin.castShadow = true;
    group.add(cabin);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.44, 1.72), mat.carGlass);
    glass.position.set(0, 1.32, 0.15);
    group.add(glass);

    // Rust bumper accents
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 0.22), mat.rustMetal);
    bumperF.position.set(0, 0.42, -1.96);
    const bumperR = bumperF.clone();
    bumperR.position.z = 1.96;
    group.add(bumperF, bumperR);

    // 4 wheels
    const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
    wGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.86, -1.2],
      [0.86, -1.2],
      [-0.86, 1.2],
      [0.86, 1.2],
    ]) {
      const w = new THREE.Mesh(wGeo, mat.rubber);
      w.position.set(wx, 0.32, wz);
      group.add(w);
    }
    return group;
  }

  if (kind === 'angkot') {
    // Classic blue Indonesian village minibus (angkot)
    addContactShadow(group, mat, 1.2, 2.4);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.0, 4.15), mat.carPaintBlue);
    lower.position.y = 0.82;
    lower.castShadow = true;
    group.add(lower);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.85, 3.95), mat.carPaintBlue);
    upper.position.y = 1.72;
    upper.castShadow = true;
    group.add(upper);

    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.56, 3.35), mat.carGlass);
    glassBand.position.set(0, 1.72, -0.05);
    group.add(glassBand);

    // Yellow trim stripe (signature angkot look)
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xa88a32, roughness: 0.65 });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.14, 4.18), stripeMat);
    stripe.position.y = 1.28;
    group.add(stripe);

    const wGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 12);
    wGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.92, -1.3],
      [0.92, -1.3],
      [-0.92, 1.3],
      [0.92, 1.3],
    ]) {
      const w = new THREE.Mesh(wGeo, mat.rubber);
      w.position.set(wx, 0.34, wz);
      group.add(w);
    }
    return group;
  }

  if (kind === 'gerobak') {
    // Abandoned wooden Indonesian street food cart (gerobak)
    addContactShadow(group, mat, 0.9, 1.3);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.85), mat.wood);
    box.position.y = 1.02;
    box.castShadow = true;
    group.add(box);

    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 1.98), mat.rustMetal);
    frameTop.position.y = 2.08;
    group.add(frameTop);

    // 4 corner posts
    const postGeo = new THREE.BoxGeometry(0.08, 0.65, 0.08);
    for (const [px, pz] of [
      [-0.54, -0.88],
      [0.54, -0.88],
      [-0.54, 0.88],
      [0.54, 0.88],
    ]) {
      const p = new THREE.Mesh(postGeo, mat.wood);
      p.position.set(px, 1.72, pz);
      group.add(p);
    }

    // Large spoked wheels
    const wGeo = new THREE.TorusGeometry(0.42, 0.05, 6, 14);
    wGeo.rotateY(Math.PI / 2);
    const wL = new THREE.Mesh(wGeo, mat.darkMetal);
    wL.position.set(-0.64, 0.46, 0.05);
    const wR = wL.clone();
    wR.position.x = 0.64;
    group.add(wL, wR);

    // Handle bars
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.65), mat.bamboo);
    handle.position.set(-0.35, 1.05, 1.15);
    const handle2 = handle.clone();
    handle2.position.x = 0.35;
    group.add(handle, handle2);
    return group;
  }

  if (kind === 'barrier') {
    // Bamboo & weathered wood roadblock barrier with faded hazard stripes
    addContactShadow(group, mat, 1.3, 0.45);
    const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 1.25, 6);
    const pL = new THREE.Mesh(postGeo, mat.bamboo);
    pL.position.set(-1.05, 0.62, 0);
    pL.rotation.z = -0.06;
    const pR = new THREE.Mesh(postGeo, mat.bamboo);
    pR.position.set(1.05, 0.62, 0);
    pR.rotation.z = 0.05;
    group.add(pL, pR);

    const rail1 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 0.12), mat.wood);
    rail1.position.y = 0.92;
    rail1.castShadow = true;
    const rail2 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 0.12), mat.rustMetal);
    rail2.position.y = 0.48;
    group.add(rail1, rail2);

    // Faded reflective strips
    const reflMat = new THREE.MeshStandardMaterial({ color: 0xb09644, roughness: 0.45 });
    for (const rx of [-0.75, 0, 0.75]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.23, 0.14), reflMat);
      r.position.set(rx, 0.92, 0);
      group.add(r);
    }
    return group;
  }

  // crates & rusty oil drum cluster
  addContactShadow(group, mat, 0.85, 0.85);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), mat.wood);
  crate.position.set(-0.26, 0.36, -0.18);
  crate.rotation.y = 0.22;
  crate.castShadow = true;
  group.add(crate);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 10), mat.rustMetal);
  drum.position.set(0.36, 0.46, 0.22);
  drum.castShadow = true;
  group.add(drum);

  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.26), mat.wood);
  plank.position.set(0.02, 0.76, 0.02);
  plank.rotation.z = -0.14;
  group.add(plank);
  return group;
}

/**
 * Traditional Indonesian village house (Rumah Kampung) with pitched clay-tile roof & porch.
 */
export function buildVillageHouse(def: HouseDef, mat: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const faceDir = def.side === -1 ? 1 : -1; // Front faces toward the road

  // Raised concrete/stone plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(def.width + 0.6, 0.45, def.depth + 0.8), mat.darkMetal);
  plinth.position.y = 0.225;
  group.add(plinth);

  // Main wall block (alternating plaster & weathered wood)
  const wallMat = def.style === 1 ? mat.wood : mat.plaster;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(def.width, def.height, def.depth), wallMat);
  walls.position.y = 0.45 + def.height * 0.5;
  walls.receiveShadow = true;
  group.add(walls);

  // Pitched clay-tile roof (ExtrudeGeometry triangle prism)
  const roofShape = new THREE.Shape();
  const rw = def.width * 0.5 + 0.75;
  const rh = 1.95;
  roofShape.moveTo(-rw, 0);
  roofShape.lineTo(0, rh);
  roofShape.lineTo(rw, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: def.depth + 1.1,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -(def.depth + 1.1) * 0.5);
  const roof = new THREE.Mesh(roofGeo, mat.roofTile);
  roof.position.y = 0.45 + def.height - 0.1;
  group.add(roof);

  // Porch pillars facing the road
  const porchX = faceDir * (def.width * 0.5 + 0.25);
  for (const pz of [-def.depth * 0.4, 0, def.depth * 0.4]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, def.height * 0.92, 0.14), mat.wood);
    col.position.set(porchX, 0.45 + def.height * 0.46, pz);
    group.add(col);
  }

  // Front wooden door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.95, 0.92), mat.wood);
  door.position.set(faceDir * (def.width * 0.5 + 0.02), 1.42, 0);
  group.add(door);

  // Two front windows (one dimly lit amber if hasDimLight)
  const winMat = def.hasDimLight ? mat.windowWarm : mat.windowDark;
  for (const wz of [-def.depth * 0.28, def.depth * 0.28]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.82), winMat);
    win.position.set(faceDir * (def.width * 0.5 + 0.03), 1.85, wz);
    group.add(win);
  }

  return group;
}

/**
 * Welcoming Safe House (Rumah Aman) at the end of the road — clear golden landmark beacon in the dark blue fog.
 */
export function buildSafeHouse(mat: SharedMaterials): {
  group: THREE.Group;
  porchLightPos: THREE.Vector3;
} {
  const group = new THREE.Group();

  // Wide elevated terrace foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.55, 6.8), mat.darkMetal);
  base.position.y = 0.275;
  group.add(base);

  // Main sturdy house body facing +Z (toward approaching player!)
  const body = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.6, 5.4), mat.plaster);
  body.position.set(0, 2.35, -0.5);
  group.add(body);

  // Warm timber porch overhang roof
  const awning = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.24, 2.6), mat.roofTile);
  awning.position.set(0, 3.15, 2.5);
  awning.rotation.x = 0.16;
  group.add(awning);

  // Pitched main roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-5.2, 0);
  roofShape.lineTo(0, 2.4);
  roofShape.lineTo(5.2, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 6.4, bevelEnabled: false });
  roofGeo.translate(0, 0, -3.2);
  const roof = new THREE.Mesh(roofGeo, mat.roofTile);
  roof.position.set(0, 4.05, -0.5);
  group.add(roof);

  // Porch pillars
  for (const px of [-3.9, -1.6, 1.6, 3.9]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.75, 0.22), mat.wood);
    col.position.set(px, 1.9, 3.1);
    group.add(col);
  }

  // Open brightly lit doorway beacon
  const doorGlow = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.45, 0.18), mat.safeGlow);
  doorGlow.position.set(0, 1.78, 2.22);
  group.add(doorGlow);

  // Warm glowing windows flanking door
  for (const wx of [-2.8, 2.8]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 0.16), mat.safeGlow);
    win.position.set(wx, 2.2, 2.22);
    group.add(win);
  }

  // Hanging lantern bulb on porch
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), mat.safeGlow);
  lantern.position.set(0, 2.78, 3.0);
  group.add(lantern);

  // Wooden welcoming yard gate posts framing road entrance
  for (const gx of [-3.8, 3.8]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.4, 0.32), mat.wood);
    post.position.set(gx, 1.2, 5.0);
    group.add(post);
    const capLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mat.safeGlow);
    capLamp.position.set(gx, 2.52, 5.0);
    group.add(capLamp);
  }

  // Subtle cross-beam overhead sign arch ("AMAN")
  const beam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.26, 0.22), mat.wood);
  beam.position.set(0, 2.95, 5.0);
  group.add(beam);

  return { group, porchLightPos: new THREE.Vector3(0, 2.7, 3.4) };
}

/**
 * Indonesian roadside streetlight pole with curved neck and emissive bulb.
 */
export function buildStreetlightMesh(
  side: -1 | 1,
  mat: SharedMaterials,
): { group: THREE.Group; bulb: THREE.Mesh; bulbMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const inward = side === -1 ? 1 : -1;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 5.4, 8), mat.darkMetal);
  pole.position.y = 2.7;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), mat.darkMetal);
  arm.position.set(inward * 0.65, 5.25, 0);
  arm.rotation.z = inward * -0.14;
  group.add(arm);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 8), mat.darkMetal);
  hood.position.set(inward * 1.28, 5.16, 0);
  group.add(hood);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffd18a,
    emissive: 0xf09b38,
    emissiveIntensity: 2.6,
    roughness: 0.25,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bulbMat);
  bulb.position.set(inward * 1.28, 5.0, 0);
  group.add(bulb);

  return { group, bulb, bulbMat };
}

/**
 * Helper: build a horizontally arching drooping tropical leaf geometry rooted at (0,0,0) extending along +Z.
 */
function buildArchingLeafGeometry(width: number, length: number, archHeight: number, droop: number, taper: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 2, 6);
  // Move from XY plane to XZ plane with base at z = 0 extending to +length
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, length * 0.5);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    const t = Math.max(0, Math.min(1, pz / length));
    // Slight midrib V-fold plus natural upward arch then downward tropical droop
    const midFold = Math.abs(px) / (width * 0.5 + 1e-4) * -0.06;
    const archY = Math.sin(t * Math.PI * 0.78) * archHeight - t * t * droop + midFold;
    const widthScale = Math.sin(t * Math.PI * 0.9 + 0.12) * (1 - taper * t * 0.45);
    pos.setX(i, px * Math.max(0.15, widthScale));
    pos.setY(i, archY);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Tropical Indonesian banana tree (pohon pisang) cluster with broad arching leaves.
 */
export function buildBananaTree(mat: SharedMaterials, scale = 1): THREE.Group {
  const group = new THREE.Group();

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 2.35, 7), mat.palmTrunk);
  stem.position.y = 1.17;
  group.add(stem);

  const leafGeo = buildArchingLeafGeometry(0.76, 2.45, 0.78, 1.35, 0.55);

  const count = 7;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.25;
    const pivot = new THREE.Group();
    pivot.position.y = 2.18 + (i % 2) * 0.16;
    pivot.rotation.y = angle;
    const leaf = new THREE.Mesh(leafGeo, mat.leafBanana);
    leaf.rotation.x = -0.18 + (i % 3) * 0.14;
    pivot.add(leaf);
    group.add(pivot);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * Tall swaying Indonesian coconut palm tree (pohon kelapa) with gracefully radiating drooping fronds.
 */
export function buildCoconutPalm(mat: SharedMaterials, height = 9.5, lean = 0.9): THREE.Group {
  const group = new THREE.Group();

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(lean * 0.35, height * 0.35, lean * 0.15),
    new THREE.Vector3(lean * 0.85, height * 0.72, -lean * 0.1),
    new THREE.Vector3(lean, height, 0),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 10, 0.17, 7, false);
  const trunk = new THREE.Mesh(trunkGeo, mat.palmTrunk);
  group.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(lean, height, 0);
  group.add(crown);

  const frondGeo = buildArchingLeafGeometry(0.95, 3.9, 1.15, 2.25, 0.85);

  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    const frond = new THREE.Mesh(frondGeo, mat.leafCoconut);
    frond.rotation.x = -0.22 + (i % 2) * 0.24;
    pivot.add(frond);
    crown.add(pivot);
  }

  // Subtle coconut cluster under crown
  const nutGeo = new THREE.SphereGeometry(0.14, 7, 6);
  for (let i = 0; i < 4; i++) {
    const nut = new THREE.Mesh(nutGeo, mat.palmTrunk);
    const na = (i / 4) * Math.PI * 2;
    nut.position.set(Math.cos(na) * 0.22, -0.18, Math.sin(na) * 0.22);
    crown.add(nut);
  }

  return group;
}
