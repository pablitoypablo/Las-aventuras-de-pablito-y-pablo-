import * as THREE from 'three';

export interface HeroRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  weaponGroup: THREE.Group;
  trailMesh: THREE.Mesh;
}

export interface JellyfishRig3D {
  root: THREE.Group;
  bell: THREE.Mesh;
  core: THREE.Mesh;
  tentacles: THREE.Mesh[];
  phase: number;
  baseY: number;
}

export interface LumRig3D {
  root: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  phase: number;
}

export interface PortalRig3D {
  root: THREE.Group;
  ringOuter: THREE.Mesh;
  ringInner: THREE.Mesh;
  core: THREE.Mesh;
}

export interface SharkBossRig3D {
  root: THREE.Group;
  tailGroup: THREE.Group;
  jaw: THREE.Mesh;
  bodyMesh: THREE.Mesh;
}

export interface FrogBossRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  throat: THREE.Mesh;
  legL: THREE.Group;
  legR: THREE.Group;
}

export function createHeroRig3D(options: {
  isPablito: boolean;
  suitColor: string;
  shadeColor: string;
  trimColor: string;
  emblemColor: string;
  swordColor: string;
}): HeroRig3D {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const suitMat = new THREE.MeshStandardMaterial({
    color: options.suitColor,
    roughness: 0.55,
    metalness: 0.1,
  });
  const shadeMat = new THREE.MeshStandardMaterial({
    color: options.shadeColor,
    roughness: 0.65,
    metalness: 0.08,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.35,
    metalness: 0.2,
  });
  const maskMat = new THREE.MeshStandardMaterial({
    color: 0x111115,
    roughness: 0.4,
    metalness: 0.15,
  });
  const emblemMat = new THREE.MeshStandardMaterial({
    color: options.emblemColor,
    emissive: options.emblemColor,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.3,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: options.trimColor,
    roughness: 0.4,
    metalness: 0.35,
  });

  const scale = options.isPablito ? 0.88 : 1.0;
  bodyGroup.scale.setScalar(scale);

  // Legs (bottom-center pivot at y = 0)
  const makeLeg = (zOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(0, 0.55, zOffset);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.26, 6, 10), shadeMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    leg.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.24), bootMat);
    boot.position.set(0.05, -0.44, 0);
    boot.castShadow = true;
    leg.add(boot);
    return leg;
  };

  const legL = makeLeg(0.18);
  const legR = makeLeg(-0.18);
  bodyGroup.add(legL, legR);

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.44, 8, 14), suitMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Belt
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 16), trimMat);
  belt.position.y = 0.78;
  bodyGroup.add(belt);

  // Hood & Head
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), suitMat);
  hood.position.y = 1.56;
  hood.castShadow = true;
  bodyGroup.add(hood);

  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), maskMat);
  mask.position.set(0.11, 1.56, 0);
  bodyGroup.add(mask);

  // Iconic Circle Emblem on Mask facing +X
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 24), emblemMat);
  ring.position.set(0.41, 1.57, 0);
  ring.rotation.y = Math.PI / 2;
  bodyGroup.add(ring);

  // Arms
  const makeArm = (zOffset: number) => {
    const arm = new THREE.Group();
    arm.position.set(0, 1.14, zOffset);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.26, 6, 8), suitMat);
    sleeve.position.y = -0.16;
    arm.add(sleeve);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bootMat);
    glove.position.y = -0.34;
    arm.add(glove);
    return arm;
  };

  const armL = makeArm(0.34);
  const armR = makeArm(-0.34);
  bodyGroup.add(armL, armR);

  // Weapon Group attached to front arm (armL)
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0.12, -0.34, 0);
  armL.add(weaponGroup);

  if (!options.isPablito) {
    // Glowing 3D Sword for Pablo
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.24), trimMat);
    weaponGroup.add(hilt);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.14, 0.04),
      new THREE.MeshStandardMaterial({
        color: options.swordColor,
        emissive: options.swordColor,
        emissiveIntensity: 0.45,
        metalness: 0.85,
        roughness: 0.18,
      })
    );
    blade.position.set(0.46, 0.04, 0);
    weaponGroup.add(blade);
  } else {
    // Golden Dalgona Star Cookie for Pablito
    const cookie = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.07, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.25,
        roughness: 0.45,
      })
    );
    cookie.rotation.x = Math.PI / 2;
    cookie.position.set(0.16, 0, 0);
    weaponGroup.add(cookie);
  }

  // Subtle glowing speed aura trail behind character
  const trailMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 1.3, 12),
    new THREE.MeshBasicMaterial({
      color: options.isPablito ? 0xf472b6 : 0xef4444,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    })
  );
  trailMesh.rotation.z = Math.PI / 2;
  trailMesh.position.set(-0.85, 0.95, 0);
  bodyGroup.add(trailMesh);

  return { root, bodyGroup, legL, legR, armL, armR, weaponGroup, trailMesh };
}

export function createJellyfishRig3D(colorHex: number, scale = 1): JellyfishRig3D {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const bellGeo = new THREE.SphereGeometry(0.85, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const bellMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const bell = new THREE.Mesh(bellGeo, bellMat);
  bell.position.y = 0.2;
  root.add(bell);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 14, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
    })
  );
  core.position.y = 0.15;
  root.add(core);

  const tentacles: THREE.Mesh[] = [];
  const tentGeo = new THREE.CylinderGeometry(0.035, 0.012, 1.45, 6);
  const tentMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.75,
  });
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * 2 * i) / 6;
    const tent = new THREE.Mesh(tentGeo, tentMat);
    tent.position.set(Math.cos(angle) * 0.42, -0.58, Math.sin(angle) * 0.42);
    root.add(tent);
    tentacles.push(tent);
  }

  return {
    root,
    bell,
    core,
    tentacles,
    phase: Math.random() * Math.PI * 2,
    baseY: 0,
  };
}

export function createLumRig3D(isPink: boolean): LumRig3D {
  const root = new THREE.Group();
  const color = isPink ? 0xf472b6 : 0xfacc15;
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    })
  );
  root.add(body);

  const wingMat = new THREE.MeshBasicMaterial({
    color: isPink ? 0xfbcfe8 : 0xfef9c3,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const wingGeo = new THREE.PlaneGeometry(0.32, 0.18);

  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-0.22, 0.18, 0.16);
  wingL.rotation.z = 0.4;
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(-0.22, 0.18, -0.16);
  wingR.rotation.z = 0.4;
  root.add(wingL, wingR);

  return { root, wingL, wingR, phase: Math.random() * Math.PI * 2 };
}

export function createPortalRig3D(colorHex = 0x38bdf8): PortalRig3D {
  const root = new THREE.Group();
  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.22, 12, 32),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.7,
    })
  );
  root.add(ringOuter);

  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.14, 10, 28),
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0xa855f7,
      emissiveIntensity: 1.1,
      roughness: 0.15,
    })
  );
  root.add(ringInner);

  const core = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 28),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  root.add(core);

  return { root, ringOuter, ringInner, core };
}

export function createBoxGroup3D(kind: 'wood' | 'rainbow' | 'brother_cage'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'brother_cage') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.15, 1.15),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.65,
        roughness: 0.35,
        wireframe: true,
      })
    );
    base.position.y = 0.58;
    g.add(base);

    // Little brother inside waving
    const brother = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
      })
    );
    brother.position.y = 0.58;
    g.add(brother);
  } else if (kind === 'rainbow') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.1, 1.1),
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0xec4899,
        emissiveIntensity: 0.65,
        metalness: 0.45,
        roughness: 0.2,
      })
    );
    box.position.y = 0.55;
    box.castShadow = true;
    g.add(box);
  } else {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 1.05, 1.05),
      new THREE.MeshStandardMaterial({
        color: 0x92400e,
        roughness: 0.8,
        metalness: 0.08,
      })
    );
    box.position.y = 0.525;
    box.castShadow = true;
    g.add(box);
  }
  return g;
}

export function createSharkBossRig3D(): SharkBossRig3D {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    roughness: 0.32,
    metalness: 0.2,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.45,
  });

  // Streamlined Shark Body facing -X (towards player)
  const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 2.8, 10, 16), skinMat);
  bodyMesh.rotation.z = Math.PI / 2;
  bodyMesh.castShadow = true;
  root.add(bodyMesh);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 1.2), bellyMat);
  belly.position.set(0, -0.58, 0);
  root.add(belly);

  // Dorsal Fin
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.45, 4), skinMat);
  dorsal.position.set(0.2, 1.25, 0);
  dorsal.rotation.z = -0.35;
  root.add(dorsal);

  // Glowing Cyan Gills & Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), eyeMat);
  eyeL.position.set(-1.35, 0.32, 0.65);
  const eyeR = eyeL.clone();
  eyeR.position.z = -0.65;
  root.add(eyeL, eyeR);

  // Snapping Jaw
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 1.05), bellyMat);
  jaw.position.set(-1.35, -0.36, 0);
  root.add(jaw);

  // Sweeping Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(1.9, 0, 0);
  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.5, 4), skinMat);
  tailFin.rotation.z = -Math.PI / 2;
  tailFin.scale.set(0.5, 1, 1.3);
  tailGroup.add(tailFin);
  root.add(tailGroup);

  return { root, tailGroup, jaw, bodyMesh };
}

export function createFrogBossRig3D(): FrogBossRig3D {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const frogSkin = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    emissive: 0x10b981,
    emissiveIntensity: 0.25,
    roughness: 0.38,
    metalness: 0.12,
  });
  const spotMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0xc084fc,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });

  // Main Frog Body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.35, 18, 14), frogSkin);
  torso.scale.set(1.15, 0.9, 1.1);
  torso.position.y = 1.25;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Bioluminescent Throat Sac
  const throat = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
  );
  throat.position.set(-0.85, 0.95, 0);
  bodyGroup.add(throat);

  // Giant Bulging Golden Eyes
  const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), frogSkin);
  eyeSocket.position.set(-0.65, 2.25, 0.55);
  const eyePupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  eyePupil.position.set(-0.88, 2.28, 0.62);

  const eyeSocketR = eyeSocket.clone();
  eyeSocketR.position.z = -0.55;
  const eyePupilR = eyePupil.clone();
  eyePupilR.position.z = -0.62;
  bodyGroup.add(eyeSocket, eyePupil, eyeSocketR, eyePupilR);

  // Glowing dorsal spots
  for (let i = 0; i < 4; i++) {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), spotMat);
    spot.position.set(0.2 + (i % 2) * 0.5, 2.15 - i * 0.12, (i < 2 ? 1 : -1) * 0.55);
    bodyGroup.add(spot);
  }

  // Muscular Hind Legs
  const makeLeg = (z: number) => {
    const leg = new THREE.Group();
    leg.position.set(0.55, 0.65, z);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.85, 8, 10), frogSkin);
    thigh.rotation.z = 0.6;
    leg.add(thigh);
    return leg;
  };
  const legL = makeLeg(1.05);
  const legR = makeLeg(-1.05);
  bodyGroup.add(legL, legR);

  return { root, bodyGroup, throat, legL, legR };
}
