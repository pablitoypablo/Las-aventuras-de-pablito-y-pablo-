import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sound } from '../audio';
import { getPabloSkinDef, getPablitoSkinDef, getSwordDef } from '../catalog';
import { GamePhase, HeroId, HudSnapshot } from '../types';
import {
  createBoxGroup3D,
  createFrogBossRig3D,
  createHeroRig3D,
  createJellyfishRig3D,
  createLumRig3D,
  createPortalRig3D,
  createSharkBossRig3D,
  FrogBossRig3D,
  HeroRig3D,
  JellyfishRig3D,
  LumRig3D,
  PortalRig3D,
  SharkBossRig3D,
} from './models';

interface Platform3D {
  x: number;
  y: number;
  w: number;
  h: number;
  tiltZ?: number;
  isLava?: boolean;
}

interface Box3D {
  id: string;
  x: number;
  y: number;
  kind: 'wood' | 'rainbow' | 'brother_cage';
  hp: number;
  broken: boolean;
  mesh: THREE.Group;
}

interface Lum3D {
  x: number;
  y: number;
  isPink: boolean;
  collected: boolean;
  phase: number;
  rig: LumRig3D;
}

interface Hazard3D {
  x: number;
  y: number;
  radius: number;
  kind: 'saw' | 'laser' | 'mine';
  mesh: THREE.Object3D;
  baseY: number;
  phase: number;
}

interface Projectile3D {
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  mesh: THREE.Mesh;
}

const _vec3 = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class Special3DRunner {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private activeHero: HeroId = 'pablo';
  private pabloRig!: HeroRig3D;
  private pablitoRig!: HeroRig3D;
  private heroPos = new THREE.Vector2(4, 1.5);
  private heroVel = new THREE.Vector2(10.8, 0);
  private onGround = false;
  private jumpsLeft = 2;
  private attackTimer = 0;
  private kickTimer = 0;
  private invulnTimer = 0;
  private walkCycle = 0;

  private hp = 8;
  private maxHp = 8;
  private duoCharge = 60;
  private lumsCollected = 0;
  private rainbowEarned = 0;
  private brothersSaved = 0;
  private rayitos = 0;
  private score = 0;
  private levelTimeSec = 0;
  private phase: GamePhase = 'PLAYING';
  private lastDefeatedBy: string | null = null;
  private underwater = false;
  private bossActive = false;

  private platforms: Platform3D[] = [];
  private boxes: Box3D[] = [];
  private lums: Lum3D[] = [];
  private hazards: Hazard3D[] = [];
  private portals: { x: number; y: number; rig: PortalRig3D; warped: boolean; toOcean: boolean }[] = [];
  private jellyfishes: JellyfishRig3D[] = [];
  private projectiles: Projectile3D[] = [];
  private lavaMeshes: THREE.Mesh[] = [];
  private worldMeshes: THREE.Object3D[] = [];

  private sharkRig!: SharkBossRig3D;
  private sharkState = { x: 1185, y: 5.5, vx: -5, vy: 0, hp: 26, maxHp: 26, alive: true, dashTimer: 1.5 };
  private frogRig!: FrogBossRig3D;
  private frogState = { x: 1188, y: 0, vy: 0, hp: 28, maxHp: 28, alive: true, hopTimer: 1.2 };

  private equippedSwordId = 'bronze';
  private equippedPabloSkinId = 'red_guard';
  private equippedPablitoSkinId = 'pink_guard';

  private input = {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpJustPressed: false,
    attackJustPressed: false,
    kickJustPressed: false,
    switchJustPressed: false,
    duoJustPressed: false,
  };
  private prevGpButtons: boolean[] = [];

  private targetFps: 60 | 80 | 120 = 80;
  private accumulator = 0;
  private hudSyncTimer = 0;
  private frameId = 0;
  private lastTs = 0;
  private disposed = false;

  private hemiLight!: THREE.HemisphereLight;
  private dirLight!: THREE.DirectionalLight;
  private followLight!: THREE.PointLight;

  private onHudUpdate: (snap: HudSnapshot) => void;
  private onPhaseChange: (phase: GamePhase, snap: HudSnapshot) => void;
  private onRainbowEarned: (amount: number) => void;

  private readonly arenaMinX = 1138;
  private readonly arenaMaxX = 1196;

  constructor(
    container: HTMLElement,
    equippedSwordId: string,
    equippedPabloSkinId: string,
    equippedPablitoSkinId: string,
    onHudUpdate: (snap: HudSnapshot) => void,
    onPhaseChange: (phase: GamePhase, snap: HudSnapshot) => void,
    onRainbowEarned: (amount: number) => void
  ) {
    this.container = container;
    this.equippedSwordId = equippedSwordId;
    this.equippedPabloSkinId = equippedPabloSkinId;
    this.equippedPablitoSkinId = equippedPablitoSkinId;
    this.onHudUpdate = onHudUpdate;
    this.onPhaseChange = onPhaseChange;
    this.onRainbowEarned = onRainbowEarned;

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || 960, container.clientHeight || 540);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a1020);
    this.scene.fog = new THREE.FogExp2(0x0a1020, 0.018);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || 960) / (container.clientHeight || 540);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.2, 160);
    this.camera.position.set(8, 5, 19);

    this.setupLights();
    this.buildLevel();
    this.buildHeroes();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.resetRun();
    this.startLoop();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x3b1812, 0.85);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff1d6, 1.45);
    this.dirLight.position.set(12, 24, 18);
    if (!this.isSoftwareGl) {
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.set(1024, 1024);
      this.dirLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.dirLight);

    this.followLight = new THREE.PointLight(0x38bdf8, 2.2, 26, 1.4);
    this.followLight.position.set(4, 5, 6);
    this.scene.add(this.followLight);
  }

  private buildHeroes() {
    const sword = getSwordDef(this.equippedSwordId);
    const pabloSkin = getPabloSkinDef(this.equippedPabloSkinId);
    const pablitoSkin = getPablitoSkinDef(this.equippedPablitoSkinId);

    if (this.pabloRig) this.scene.remove(this.pabloRig.root);
    if (this.pablitoRig) this.scene.remove(this.pablitoRig.root);

    this.pabloRig = createHeroRig3D({
      isPablito: false,
      suitColor: pabloSkin.rainbow ? '#ef4444' : pabloSkin.suitColor,
      shadeColor: pabloSkin.rainbow ? '#991b1b' : pabloSkin.shadeColor,
      trimColor: pabloSkin.trimColor,
      emblemColor: pabloSkin.emblemColor,
      swordColor: sword.bladeColor,
    });
    this.pablitoRig = createHeroRig3D({
      isPablito: true,
      suitColor: pablitoSkin.rainbow ? '#ec4899' : pablitoSkin.suitColor,
      shadeColor: pablitoSkin.rainbow ? '#9d174d' : pablitoSkin.shadeColor,
      trimColor: pablitoSkin.trimColor,
      emblemColor: pablitoSkin.emblemColor,
      swordColor: sword.bladeColor,
    });

    this.scene.add(this.pabloRig.root, this.pablitoRig.root);
  }

  private buildLevel() {
    // 1. Entry Portal (x = 0) & Ocean Warp Portal (x = 760)
    const entryPortal = createPortalRig3D(0x38bdf8);
    entryPortal.root.position.set(-1.5, 2.5, 0);
    entryPortal.root.rotation.y = Math.PI / 2;
    this.scene.add(entryPortal.root);
    this.portals.push({ x: 0, y: 2.5, rig: entryPortal, warped: true, toOcean: false });

    const oceanPortal = createPortalRig3D(0x06b6d4);
    oceanPortal.root.position.set(760, 4.2, 0);
    oceanPortal.root.rotation.y = Math.PI / 2;
    this.scene.add(oceanPortal.root);
    this.portals.push({ x: 760, y: 4.2, rig: oceanPortal, warped: false, toOcean: true });

    // 2. Industrial & Glass Tube Platforms (x = -4 .. 765) + Molten Lava Pits
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.55 });
    const neonTrimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
    });
    const lavaMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xef4444,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });

    const segments: Platform3D[] = [
      { x: -4, y: 0, w: 72, h: 2 },
      { x: 74, y: 1.2, w: 48, h: 2 },
      { x: 128, y: 0.4, w: 54, h: 2 },
      { x: 188, y: 2.2, w: 46, h: 2 },
      { x: 242, y: 1.0, w: 62, h: 2 },
      { x: 312, y: 2.5, w: 44, h: 2 },
      { x: 364, y: 0.5, w: 48, h: 2 },
      // Act 2: Neon Music Bridge & Glass Tube Section
      { x: 420, y: 1.2, w: 78, h: 2 },
      { x: 506, y: 2.8, w: 56, h: 2 },
      { x: 570, y: 1.5, w: 68, h: 2 },
      { x: 646, y: 3.0, w: 52, h: 2 },
      { x: 706, y: 2.0, w: 58, h: 2 },
      // Act 3 & 4: Seabed Floor for Deep Ocean & Final Boss Arena
      { x: 760, y: -1.5, w: 460, h: 2.4 },
    ];

    segments.forEach((seg) => {
      this.platforms.push(seg);
      const isOcean = seg.x >= 760;
      const geo = new THREE.BoxGeometry(seg.w, seg.h, isOcean ? 12 : 4.2);
      const mat = isOcean
        ? new THREE.MeshStandardMaterial({ color: 0x0f293a, roughness: 0.85, metalness: 0.08 })
        : deckMat;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(seg.x + seg.w / 2, seg.y - seg.h / 2, 0);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.worldMeshes.push(mesh);

      if (!isOcean) {
        const trim = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.16, 4.3), neonTrimMat);
        trim.position.set(seg.x + seg.w / 2, seg.y - 0.08, 0);
        this.scene.add(trim);
        this.worldMeshes.push(trim);
      }
    });

    // Molten Lava Pools underneath gaps from x = 50 to x = 755
    for (let lx = 55; lx < 745; lx += 55) {
      const lava = new THREE.Mesh(new THREE.BoxGeometry(44, 1.2, 11), lavaMat);
      lava.position.set(lx + 22, -2.1, 0);
      this.scene.add(lava);
      this.lavaMeshes.push(lava);
      this.platforms.push({ x: lx, y: -1.5, w: 44, h: 1.2, isLava: true });
    }

    // Background Neon Columns & Underwater Glass Pillars for rich depth
    const colGeo = new THREE.CylinderGeometry(0.45, 0.45, 16, 10);
    const colMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.7, roughness: 0.3 });
    for (let bx = 20; bx < 750; bx += 38) {
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(bx, 6, -5.5);
      this.scene.add(col);
      this.worldMeshes.push(col);
    }

    // 3. Musical Lum Trails (Winged Yellow & Magenta Orbs)
    for (let lx = 18; lx < 1110; lx += 8) {
      const waveY = lx >= 760 ? 3.4 + Math.sin(lx * 0.09) * 2.4 : 2.2 + Math.abs(Math.sin(lx * 0.11)) * 2.6;
      const isPink = Math.floor(lx / 8) % 5 === 0;
      const rig = createLumRig3D(isPink);
      rig.root.position.set(lx, waveY, 0);
      this.scene.add(rig.root);
      this.lums.push({ x: lx, y: waveY, isPink, collected: false, phase: lx * 0.25, rig });
    }

    // 4. Breakable Boxes & Brother Cages
    const boxSpots: { x: number; y: number; kind: 'wood' | 'rainbow' | 'brother_cage' }[] = [
      { x: 46, y: 0, kind: 'wood' },
      { x: 96, y: 1.2, kind: 'rainbow' },
      { x: 158, y: 0.4, kind: 'brother_cage' },
      { x: 266, y: 1.0, kind: 'rainbow' },
      { x: 388, y: 0.5, kind: 'brother_cage' },
      { x: 462, y: 1.2, kind: 'wood' },
      { x: 598, y: 1.5, kind: 'rainbow' },
      { x: 726, y: 2.0, kind: 'brother_cage' },
      { x: 860, y: 1.2, kind: 'brother_cage' },
      { x: 1020, y: 1.4, kind: 'rainbow' },
    ];
    boxSpots.forEach((b, idx) => {
      const mesh = createBoxGroup3D(b.kind);
      mesh.position.set(b.x, b.y, 0);
      this.scene.add(mesh);
      this.boxes.push({
        id: `box3d_${idx}`,
        x: b.x,
        y: b.y,
        kind: b.kind,
        hp: b.kind === 'wood' ? 1 : 2,
        broken: false,
        mesh,
      });
    });

    // 5. Sawblades, Red Laser Gates & Underwater Spiked Mines
    const sawGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.25, 16);
    const sawMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.5,
      metalness: 0.85,
      roughness: 0.2,
    });
    const laserMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const mineMat = new THREE.MeshStandardMaterial({
      color: 0x31102f,
      emissive: 0xe11d48,
      emissiveIntensity: 0.7,
      roughness: 0.4,
    });

    for (let hx = 105; hx < 720; hx += 68) {
      const isLaser = (Math.floor(hx / 68) % 2) === 1;
      if (isLaser) {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.2, 8), laserMat);
        beam.position.set(hx, 3.6, 0);
        this.scene.add(beam);
        this.hazards.push({ x: hx, y: 3.6, radius: 0.9, kind: 'laser', mesh: beam, baseY: 3.6, phase: hx * 0.1 });
      } else {
        const saw = new THREE.Mesh(sawGeo, sawMat);
        saw.rotation.x = Math.PI / 2;
        saw.position.set(hx, 2.1, 0);
        this.scene.add(saw);
        this.hazards.push({ x: hx, y: 2.1, radius: 1.05, kind: 'saw', mesh: saw, baseY: 2.1, phase: hx * 0.1 });
      }
    }

    for (let mx = 805; mx < 1105; mx += 48) {
      const my = 2.0 + ((mx % 96 === 0) ? 3.5 : 0.8);
      const mine = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), mineMat);
      mine.position.set(mx, my, 0);
      this.scene.add(mine);
      this.hazards.push({ x: mx, y: my, radius: 0.85, kind: 'mine', mesh: mine, baseY: my, phase: mx * 0.08 });
    }

    // 6. Glowing 3D Jellyfish ("Medusas que brillan") throughout the underwater ocean!
    const jellyPalette = [0x22d3ee, 0xf472b6, 0xa855f7, 0x38bdf8, 0xfacc15];
    for (let i = 0; i < 24; i++) {
      const jx = 770 + i * 18 + (i % 3) * 4;
      const jy = 1.6 + (i % 5) * 1.5;
      const jz = i % 3 === 0 ? -3.8 : i % 3 === 1 ? -6.5 : 3.2;
      const rig = createJellyfishRig3D(jellyPalette[i % jellyPalette.length], 0.85 + (i % 3) * 0.35);
      rig.phase = i * 0.85;
      rig.baseY = jy;
      rig.root.position.set(jx, jy, jz);
      this.scene.add(rig.root);
      this.jellyfishes.push(rig);
    }

    // 7. Underwater Final Boss Duo: Tiburón Megalodón & Rana Abisal
    this.sharkRig = createSharkBossRig3D();
    this.sharkRig.root.position.set(this.sharkState.x, this.sharkState.y, 0);
    this.scene.add(this.sharkRig.root);

    this.frogRig = createFrogBossRig3D();
    this.frogRig.root.position.set(this.frogState.x, this.frogState.y, 0);
    this.scene.add(this.frogRig.root);
  }

  public resetRun() {
    this.heroPos.set(4, 1.5);
    this.heroVel.set(10.8, 0);
    this.onGround = false;
    this.jumpsLeft = 2;
    this.hp = this.maxHp;
    this.duoCharge = 65;
    this.lumsCollected = 0;
    this.rainbowEarned = 0;
    this.brothersSaved = 0;
    this.rayitos = 0;
    this.score = 0;
    this.levelTimeSec = 0;
    this.underwater = false;
    this.bossActive = false;
    this.invulnTimer = 0;
    this.lastDefeatedBy = null;
    this.phase = 'PLAYING';

    this.scene.background = new THREE.Color(0x0a1020);
    this.scene.fog = new THREE.FogExp2(0x0a1020, 0.018);

    this.portals.forEach((p) => {
      if (p.toOcean) p.warped = false;
    });
    this.lums.forEach((l) => {
      l.collected = false;
      l.rig.root.visible = true;
    });
    this.boxes.forEach((b) => {
      b.broken = false;
      b.hp = b.kind === 'wood' ? 1 : 2;
      b.mesh.visible = true;
    });

    this.sharkState = { x: 1185, y: 5.2, vx: -5, vy: 0, hp: 26, maxHp: 26, alive: true, dashTimer: 1.5 };
    this.frogState = { x: 1188, y: -1.5, vy: 0, hp: 28, maxHp: 28, alive: true, hopTimer: 1.2 };
    this.sharkRig.root.visible = true;
    this.frogRig.root.visible = true;

    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.projectiles = [];

    sound.startSpecialMusic(true);
    sound.portalWarp();
    sound.speakCharacterLine(this.activeHero, 'start', true);
    this.emitHud();
  }

  public setTargetFps(fps: 60 | 80 | 120) {
    this.targetFps = fps;
  }

  public setPhase(next: GamePhase) {
    this.phase = next;
    if (next === 'PAUSED') {
      sound.pauseSpecialMusic();
    } else if (next === 'GAME_OVER' || next === 'VICTORY') {
      sound.stopMusic();
    } else if (next === 'PLAYING') {
      sound.startSpecialMusic(false);
    }
    const snap = this.getSnapshot();
    this.onHudUpdate(snap);
    this.onPhaseChange(next, snap);
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public syncEquipment(swordId: string, pabloSkinId: string, pablitoSkinId: string) {
    if (
      this.equippedSwordId === swordId &&
      this.equippedPabloSkinId === pabloSkinId &&
      this.equippedPablitoSkinId === pablitoSkinId
    ) {
      return;
    }
    this.equippedSwordId = swordId;
    this.equippedPabloSkinId = pabloSkinId;
    this.equippedPablitoSkinId = pablitoSkinId;
    this.buildHeroes();
  }

  public setHeldInput(key: 'left' | 'right' | 'jumpHeld' | 'down', value: boolean) {
    if (key === 'jumpHeld') {
      if (value && !this.input.up) this.input.jumpJustPressed = true;
      this.input.up = value;
    } else {
      this.input[key] = value;
    }
  }

  public triggerAction(action: 'attack' | 'kick' | 'switch' | 'duo' | 'jump') {
    if (action === 'attack') this.input.attackJustPressed = true;
    if (action === 'kick') this.input.kickJustPressed = true;
    if (action === 'switch') this.input.switchJustPressed = true;
    if (action === 'duo') this.input.duoJustPressed = true;
    if (action === 'jump') {
      this.input.jumpJustPressed = true;
      this.input.up = true;
    }
  }

  public clearInputs() {
    this.input.left = false;
    this.input.right = false;
    this.input.up = false;
    this.input.down = false;
    this.consumeInputs();
  }

  private pollGamepad() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads ? Array.from(pads).find((p) => p && p.connected) : null;
    if (!gp) return;

    const b = gp.buttons.map((btn) => btn.pressed);
    const prev = this.prevGpButtons;
    const just = (idx: number) => Boolean(b[idx] && !prev[idx]);

    const axisX = gp.axes[0] ?? 0;
    const axisY = gp.axes[1] ?? 0;
    this.input.left = axisX < -0.35 || Boolean(b[14]);
    this.input.right = axisX > 0.35 || Boolean(b[15]);
    this.input.down = axisY > 0.45 || Boolean(b[13]);

    const wantJump = Boolean(b[0] || b[12]);
    if (wantJump && !this.input.up) this.input.jumpJustPressed = true;
    this.input.up = wantJump;

    if (just(2)) this.input.attackJustPressed = true;
    if (just(5) || just(7)) this.input.kickJustPressed = true;
    if (just(1) || just(4)) this.input.switchJustPressed = true;
    if (just(3)) this.input.duoJustPressed = true;
    if (just(9) && this.phase === 'PLAYING') this.setPhase('PAUSED');

    this.prevGpButtons = b;
  }

  private startLoop() {
    this.lastTs = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;

      if (this.phase === 'PLAYING') {
        const stepDt = 1 / this.targetFps;
        this.accumulator = Math.min(0.1, this.accumulator + rawDt);
        while (this.accumulator >= stepDt) {
          this.stepSimulation(stepDt);
          this.accumulator -= stepDt;
        }

        this.hudSyncTimer += rawDt;
        if (this.hudSyncTimer >= 0.05) {
          this.hudSyncTimer = 0;
          this.emitHud();
        }
      }

      this.updateVisualAnimations(now / 1000);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = window.requestAnimationFrame(tick);
      }
    };

    this.frameId = window.requestAnimationFrame(tick);
  }

  private stepSimulation(dt: number) {
    this.pollGamepad();
    this.levelTimeSec += dt;
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.kickTimer = Math.max(0, this.kickTimer - dt);

    if (this.input.switchJustPressed) {
      this.activeHero = this.activeHero === 'pablo' ? 'pablito' : 'pablo';
      sound.switchHero();
    }

    // Movement: Auto-rhythm glide in runner sections, free arena control in Boss fight
    if (!this.bossActive) {
      const baseSpeed = this.underwater ? 9.6 : 10.6;
      const steer = (this.input.right ? 3.5 : 0) - (this.input.left ? 4.2 : 0);
      this.heroVel.x = baseSpeed + steer;
    } else {
      const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      this.heroVel.x += (dir * 11.5 - this.heroVel.x) * Math.min(1, dt * 14);
    }

    if (this.underwater) {
      // Smooth underwater swim physics
      const targetVy = this.input.up ? 7.8 : this.input.down ? -7.5 : -1.4;
      this.heroVel.y += (targetVy - this.heroVel.y) * Math.min(1, dt * 8);
      if (this.input.jumpJustPressed) {
        this.heroVel.y = 8.4;
        sound.jump(this.activeHero === 'pablito');
      }
    } else {
      // Crisp 80 FPS platformer jump
      if (this.input.jumpJustPressed && this.jumpsLeft > 0) {
        this.heroVel.y = this.activeHero === 'pablito' ? 14.8 : 13.8;
        this.onGround = false;
        this.jumpsLeft -= 1;
        sound.jump(this.activeHero === 'pablito');
      }
      this.heroVel.y = Math.max(-22, this.heroVel.y - 31 * dt);
    }

    const prevY = this.heroPos.y;
    this.heroPos.x += this.heroVel.x * dt;
    this.heroPos.y += this.heroVel.y * dt;

    if (this.bossActive) {
      this.heroPos.x = THREE.MathUtils.clamp(this.heroPos.x, this.arenaMinX, this.arenaMaxX);
    }

    // Platform & Lava collisions
    let landed = false;
    for (const p of this.platforms) {
      if (this.heroPos.x >= p.x && this.heroPos.x <= p.x + p.w) {
        if (p.isLava) {
          if (this.heroPos.y <= p.y + 0.45) {
            this.hurtHero(1, 'Lava ardiente');
            this.heroVel.y = 14.2;
          }
        } else if (this.heroVel.y <= 0 && prevY >= p.y - 0.35 && this.heroPos.y <= p.y + 0.08) {
          this.heroPos.y = p.y;
          this.heroVel.y = 0;
          this.jumpsLeft = this.activeHero === 'pablito' ? 2 : 1;
          landed = true;
          break;
        }
      }
    }
    this.onGround = landed;

    if (this.underwater) {
      this.heroPos.y = THREE.MathUtils.clamp(this.heroPos.y, -1.45, 9.2);
    } else if (this.heroPos.y < -4.2) {
      this.hurtHero(1, 'Pozo de Lava');
      this.heroPos.y = 4.5;
      this.heroVel.y = 6;
    }

    if (this.onGround && Math.abs(this.heroVel.x) > 3 && !this.underwater) {
      this.walkCycle += dt * 13;
      sound.footstep(Math.abs(this.heroVel.x) > 9);
    } else {
      this.walkCycle += dt * 5;
    }

    // Check Ocean Warp Portal transition
    for (const portal of this.portals) {
      if (portal.toOcean && !portal.warped && this.heroPos.x >= portal.x - 1.2) {
        portal.warped = true;
        this.underwater = true;
        sound.portalWarp();
        sound.waterSplash();
        sound.speakCharacterLine(this.activeHero, 'underwater', true);
        this.scene.background = new THREE.Color(0x031a34);
        this.scene.fog = new THREE.FogExp2(0x032242, 0.022);
        this.hemiLight.color.setHex(0x38bdf8);
        this.hemiLight.groundColor.setHex(0x041326);
      }
    }

    // Enter Underwater Frog & Shark Boss Arena
    if (!this.bossActive && this.heroPos.x >= 1142) {
      this.bossActive = true;
      sound.speakCharacterLine(this.activeHero, 'boss', true);
    }

    // Combat actions
    if (this.input.attackJustPressed && this.attackTimer <= 0) {
      this.attackTimer = 0.28;
      if (this.activeHero === 'pablo') {
        sound.swordSlash();
        this.hitInRange(this.heroPos.x + 1.8, this.heroPos.y + 0.9, 2.6, 2 + getSwordDef(this.equippedSwordId).damageBonus);
      } else {
        sound.slingshot();
        this.spawnPlayerProjectile(this.heroPos.x + 1, this.heroPos.y + 0.9, 22, 0, 1.5);
      }
    }

    if (this.input.kickJustPressed && this.kickTimer <= 0) {
      this.kickTimer = 0.34;
      sound.kick();
      sound.speakCharacterLine(this.activeHero, 'kick');
      this.hitInRange(this.heroPos.x + 1.9, this.heroPos.y + 0.9, 3.0, 3);
    }

    if (this.input.duoJustPressed && this.duoCharge >= 100) {
      this.duoCharge = 0;
      sound.duoAttack();
      this.hitInRange(this.heroPos.x, this.heroPos.y + 1, 14, 7);
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        this.spawnPlayerProjectile(this.heroPos.x, this.heroPos.y + 1, Math.cos(ang) * 18, Math.sin(ang) * 14, 2);
      }
    }

    // Collect Lums & award Rayitos #1 and #2
    for (const lum of this.lums) {
      if (lum.collected) continue;
      if (Math.hypot(lum.x - this.heroPos.x, lum.y - (this.heroPos.y + 0.8)) < 1.9) {
        lum.collected = true;
        lum.rig.root.visible = false;
        this.lumsCollected += lum.isPink ? 3 : 1;
        this.score += lum.isPink ? 45 : 15;
        this.duoCharge = Math.min(100, this.duoCharge + 3);
        sound.lumCollect(this.lumsCollected);

        if (this.rayitos < 1 && this.lumsCollected >= 55) {
          this.rayitos = 1;
          sound.rayitoEarned(0);
          sound.speakCharacterLine(this.activeHero, 'rayito', true);
        } else if (this.rayitos < 2 && this.lumsCollected >= 135) {
          this.rayitos = 2;
          sound.rayitoEarned(1);
          sound.speakCharacterLine(this.activeHero, 'rayito', true);
        }
      }
    }

    // Check Hazards
    for (const h of this.hazards) {
      if (Math.hypot(h.x - this.heroPos.x, h.y - (this.heroPos.y + 0.8)) < h.radius + 0.45) {
        this.hurtHero(1, h.kind === 'laser' ? 'Láser de Neón' : h.kind === 'mine' ? 'Mina Abisal' : 'Sierra Giratoria');
      }
    }

    this.updateProjectiles(dt);
    if (this.bossActive) {
      this.updateBosses(dt);
    }

    this.consumeInputs();
  }

  private hitInRange(cx: number, cy: number, radius: number, damage: number) {
    for (const box of this.boxes) {
      if (box.broken) continue;
      if (Math.hypot(box.x - cx, box.y + 0.5 - cy) < radius) {
        box.hp -= 1;
        sound.boxBreak();
        if (box.hp <= 0) {
          box.broken = true;
          box.mesh.visible = false;
          if (box.kind === 'brother_cage') {
            this.brothersSaved += 1;
            this.score += 300;
            this.grantRainbow(250);
            sound.brotherSaved();
            sound.speakCharacterLine(this.activeHero, 'brother');
          } else if (box.kind === 'rainbow') {
            const jackpot = Math.random() < 0.25 ? 10000 : 100;
            this.grantRainbow(jackpot);
            sound.rainbowCoin(jackpot === 10000);
            sound.speakCharacterLine(this.activeHero, 'rainbow');
          } else {
            this.lumsCollected += 5;
            this.score += 80;
            sound.coin(false);
          }
        }
      }
    }

    if (this.bossActive) {
      if (this.sharkState.alive && Math.hypot(this.sharkState.x - cx, this.sharkState.y - cy) < radius + 2.2) {
        this.damageBoss('shark', damage);
      }
      if (this.frogState.alive && Math.hypot(this.frogState.x - cx, this.frogState.y + 1.1 - cy) < radius + 2.0) {
        this.damageBoss('frog', damage);
      }
    }
  }

  private damageBoss(which: 'shark' | 'frog', dmg: number) {
    sound.hitEnemy(true);
    this.score += 50;
    this.duoCharge = Math.min(100, this.duoCharge + 10);

    if (which === 'shark') {
      this.sharkState.hp = Math.max(0, this.sharkState.hp - dmg);
      if (this.sharkState.hp <= 0) {
        this.sharkState.alive = false;
        this.sharkRig.root.visible = false;
        sound.enemyDefeat();
        this.grantRainbow(500);
      }
    } else {
      this.frogState.hp = Math.max(0, this.frogState.hp - dmg);
      if (this.frogState.hp <= 0) {
        this.frogState.alive = false;
        this.frogRig.root.visible = false;
        sound.enemyDefeat();
        this.grantRainbow(500);
      }
    }

    if (!this.sharkState.alive && !this.frogState.alive && this.phase === 'PLAYING') {
      this.rayitos = 3;
      this.score += 1500 + this.hp * 100;
      this.grantRainbow(1000);
      sound.rayitoEarned(2);
      sound.levelClear();
      sound.speakCharacterLine(this.activeHero, 'victory', true);
      this.setPhase('VICTORY');
    }
  }

  private updateBosses(dt: number) {
    // 1. Tiburón Megalodón sweeps & lunges across underwater arena
    if (this.sharkState.alive) {
      this.sharkState.dashTimer -= dt;
      if (this.sharkState.dashTimer <= 0) {
        this.sharkState.dashTimer = 2.6;
        const dir = this.heroPos.x < this.sharkState.x ? -1 : 1;
        this.sharkState.vx = dir * 14.5;
        this.sharkState.vy = THREE.MathUtils.clamp((this.heroPos.y + 1 - this.sharkState.y) * 1.8, -5, 5);
        this.sharkRig.root.scale.x = dir < 0 ? 1 : -1;
      }
      this.sharkState.x += this.sharkState.vx * dt;
      this.sharkState.y += this.sharkState.vy * dt;
      if (this.sharkState.x < this.arenaMinX + 2) {
        this.sharkState.x = this.arenaMinX + 2;
        this.sharkState.vx = Math.abs(this.sharkState.vx);
        this.sharkRig.root.scale.x = -1;
      } else if (this.sharkState.x > this.arenaMaxX - 2) {
        this.sharkState.x = this.arenaMaxX - 2;
        this.sharkState.vx = -Math.abs(this.sharkState.vx);
        this.sharkRig.root.scale.x = 1;
      }
      this.sharkState.y = THREE.MathUtils.clamp(this.sharkState.y, 0.8, 7.8);

      if (Math.hypot(this.sharkState.x - this.heroPos.x, this.sharkState.y - (this.heroPos.y + 0.8)) < 2.2) {
        this.hurtHero(1, 'Tiburón Megalodón');
      }
    }

    // 2. Rana Abisal hops & fires sonic bubbles
    if (this.frogState.alive) {
      this.frogState.hopTimer -= dt;
      if (this.frogState.hopTimer <= 0 && this.frogState.y <= -1.45) {
        this.frogState.hopTimer = 2.2;
        this.frogState.vy = 11.5;
        // Fire 2 glowing sonic bubbles toward player
        for (let i = 0; i < 2; i++) {
          const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 10, 8),
            new THREE.MeshBasicMaterial({ color: 0xc084fc })
          );
          mesh.position.set(this.frogState.x - 1.2, this.frogState.y + 1.6, 0);
          this.scene.add(mesh);
          this.projectiles.push({
            fromPlayer: false,
            x: this.frogState.x - 1.2,
            y: this.frogState.y + 1.6,
            vx: -11 - i * 3,
            vy: 1.5 - i * 2.2,
            radius: 0.45,
            damage: 1,
            life: 3.5,
            mesh,
          });
        }
      }
      this.frogState.vy -= 14 * dt;
      this.frogState.y += this.frogState.vy * dt;
      if (this.frogState.y < -1.5) {
        this.frogState.y = -1.5;
        this.frogState.vy = 0;
      }

      if (Math.hypot(this.frogState.x - this.heroPos.x, this.frogState.y + 1 - (this.heroPos.y + 0.8)) < 2.1) {
        this.hurtHero(1, 'Rana Abisal');
      }
    }
  }

  private spawnPlayerProjectile(x: number, y: number, vx: number, vy: number, damage: number) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    mesh.position.set(x, y, 0);
    this.scene.add(mesh);
    this.projectiles.push({ fromPlayer: true, x, y, vx, vy, radius: 0.4, damage, life: 1.4, mesh });
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.mesh.position.set(p.x, p.y, 0);

      let remove = p.life <= 0;
      if (p.fromPlayer) {
        if (this.bossActive && this.sharkState.alive && Math.hypot(p.x - this.sharkState.x, p.y - this.sharkState.y) < 2.2) {
          this.damageBoss('shark', p.damage);
          remove = true;
        } else if (this.bossActive && this.frogState.alive && Math.hypot(p.x - this.frogState.x, p.y - (this.frogState.y + 1)) < 2.0) {
          this.damageBoss('frog', p.damage);
          remove = true;
        }
      } else if (Math.hypot(p.x - this.heroPos.x, p.y - (this.heroPos.y + 0.8)) < p.radius + 0.45) {
        this.hurtHero(p.damage, 'Rana Abisal');
        remove = true;
      }

      if (remove) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        if (Array.isArray(p.mesh.material)) p.mesh.material.forEach((m) => m.dispose());
        else p.mesh.material.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private grantRainbow(amount: number) {
    this.rainbowEarned += amount;
    this.onRainbowEarned(amount);
  }

  private hurtHero(amount: number, source: string) {
    if (this.invulnTimer > 0 || this.phase !== 'PLAYING') return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 1.25;
    this.lastDefeatedBy = source;
    sound.hurt();
    sound.speakCharacterLine(this.activeHero, 'hurt');

    if (this.hp <= 0) {
      sound.gameOver();
      this.setPhase('GAME_OVER');
    }
  }

  private consumeInputs() {
    this.input.jumpJustPressed = false;
    this.input.attackJustPressed = false;
    this.input.kickJustPressed = false;
    this.input.switchJustPressed = false;
    this.input.duoJustPressed = false;
  }

  private updateVisualAnimations(nowSec: number) {
    const activeRig = this.activeHero === 'pablo' ? this.pabloRig : this.pablitoRig;
    const compRig = this.activeHero === 'pablo' ? this.pablitoRig : this.pabloRig;

    // Position 3D Active Hero + Companion
    activeRig.root.position.set(this.heroPos.x, this.heroPos.y, 0);
    const compX = this.heroPos.x - 1.65;
    const compY = this.heroPos.y + Math.sin(nowSec * 6) * 0.14;
    compRig.root.position.set(compX, compY, -0.55);

    const animateHero = (rig: HeroRig3D, isActive: boolean) => {
      const swing = Math.sin(this.walkCycle) * 0.7;
      rig.legL.rotation.z = swing;
      rig.legR.rotation.z = -swing;
      rig.armL.rotation.z = isActive && this.attackTimer > 0 ? -1.4 : -swing * 0.65;
      rig.armR.rotation.z = swing * 0.65;

      // Flying Kick spin!
      if (isActive && this.kickTimer > 0) {
        rig.bodyGroup.rotation.z = -0.55;
        rig.legL.rotation.z = 1.35;
      } else if (this.underwater) {
        rig.bodyGroup.rotation.z = -0.25 + Math.sin(nowSec * 5) * 0.08;
      } else {
        rig.bodyGroup.rotation.z = -0.1;
      }

      if (isActive && this.invulnTimer > 0) {
        rig.root.visible = Math.floor(nowSec * 16) % 2 === 0;
      } else {
        rig.root.visible = true;
      }
    };
    animateHero(activeRig, true);
    animateHero(compRig, false);

    // Smooth camera follow (or frame Boss Arena cleanly)
    const targetCamX = this.bossActive ? 1164 : this.heroPos.x + 6.5;
    const targetCamY = this.bossActive ? 4.2 : THREE.MathUtils.clamp(this.heroPos.y + 3.8, 2.8, 9.5);
    const targetCamZ = this.bossActive ? 25 : 18.5;
    _vec3.set(targetCamX, targetCamY, targetCamZ);
    this.camera.position.lerp(_vec3, 0.12);
    this.camera.lookAt(this.camera.position.x - (this.bossActive ? 0 : 1.2), this.camera.position.y - 1.2, 0);

    this.followLight.position.set(this.heroPos.x + 2, this.heroPos.y + 4, 6);
    this.followLight.color.setHex(this.underwater ? 0x22d3ee : 0xfbbf24);

    // Spin 3D Portals
    for (const p of this.portals) {
      p.rig.ringOuter.rotation.z = nowSec * 1.4;
      p.rig.ringInner.rotation.z = -nowSec * 2.4;
    }

    // Flap Lums
    for (const lum of this.lums) {
      if (lum.collected) continue;
      const flap = Math.sin(nowSec * 14 + lum.phase) * 0.55;
      lum.rig.wingL.rotation.y = flap;
      lum.rig.wingR.rotation.y = -flap;
      lum.rig.root.position.y = lum.y + Math.sin(nowSec * 4 + lum.phase) * 0.18;
    }

    // Pulse Lava
    for (const lava of this.lavaMeshes) {
      lava.position.y = -2.1 + Math.sin(nowSec * 4) * 0.08;
    }

    // Spin & Bob Hazards
    for (const h of this.hazards) {
      if (h.kind === 'saw') {
        h.mesh.rotation.y = nowSec * 7;
        h.y = h.baseY + Math.sin(nowSec * 3.2 + h.phase) * 1.25;
        h.mesh.position.y = h.y;
      } else if (h.kind === 'mine') {
        h.mesh.rotation.x = nowSec * 1.2;
        h.mesh.rotation.y = nowSec * 1.6;
        h.y = h.baseY + Math.sin(nowSec * 2.5 + h.phase) * 0.85;
        h.mesh.position.y = h.y;
      } else {
        const pulse = 0.75 + 0.35 * Math.sin(nowSec * 8 + h.phase);
        h.mesh.scale.set(pulse, 1, pulse);
      }
    }

    // Pulse & Wave 3D Glowing Jellyfish
    for (const j of this.jellyfishes) {
      const pulse = Math.sin(nowSec * 3.2 + j.phase);
      j.root.position.y = j.baseY + pulse * 0.65;
      j.bell.scale.set(1 + pulse * 0.08, 1 - pulse * 0.1, 1 + pulse * 0.08);
      j.tentacles.forEach((t, idx) => {
        t.rotation.z = Math.sin(nowSec * 4 + j.phase + idx * 0.7) * 0.25;
      });
    }

    // Animate 3D Shark & Frog Bosses
    if (this.sharkState.alive) {
      this.sharkRig.root.position.set(this.sharkState.x, this.sharkState.y, 0);
      this.sharkRig.tailGroup.rotation.y = Math.sin(nowSec * 9) * 0.45;
      this.sharkRig.jaw.rotation.z = Math.abs(Math.sin(nowSec * 5)) * 0.22;
    }
    if (this.frogState.alive) {
      this.frogRig.root.position.set(this.frogState.x, this.frogState.y, 0);
      const throatPulse = 1 + Math.sin(nowSec * 6) * 0.22;
      this.frogRig.throat.scale.setScalar(throatPulse);
    }
  }

  public getSnapshot(): HudSnapshot {
    const progressPct = Math.max(0, Math.min(100, Math.round((this.heroPos.x / 1190) * 100)));
    return {
      phase: this.phase,
      levelIndex: 99,
      levelName: 'Nivel Especial 3D: One More Time',
      levelSubtitle: this.underwater
        ? 'Océano Profundo · Medusas Brillantes'
        : 'Fábrica Musical 3D · Lava y Portales',
      musicLabel: 'One More Time (Original)',
      activeHero: this.activeHero,
      hp: this.hp,
      maxHp: this.maxHp,
      duoCharge: Math.round(this.duoCharge),
      coins: this.lumsCollected,
      rainbowCoins: this.rainbowEarned,
      score: this.score,
      defeatedCount: (!this.sharkState.alive ? 1 : 0) + (!this.frogState.alive ? 1 : 0),
      brothersSaved: this.brothersSaved,
      totalBrothers: 4,
      progressPct,
      bossName: this.bossActive && this.sharkState.alive ? 'Tiburón Megalodón 3D' : null,
      bossHp: this.sharkState.hp,
      bossMaxHp: this.sharkState.maxHp,
      boss2Name: this.bossActive && this.frogState.alive ? 'Rana Abisal 3D' : null,
      boss2Hp: this.frogState.hp,
      boss2MaxHp: this.frogState.maxHp,
      rayitos: this.rayitos,
      lastDefeatedBy: this.lastDefeatedBy,
      muted: sound.isMuted(),
      levelTimeSec: Math.floor(this.levelTimeSec),
    };
  }

  private emitHud() {
    this.onHudUpdate(this.getSnapshot());
  }

  public destroy() {
    this.disposed = true;
    sound.stopMusic();
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
