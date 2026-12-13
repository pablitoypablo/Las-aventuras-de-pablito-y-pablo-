import { sound } from './audio';
import { getSwordDef } from './catalog';
import { BoxEntity, HeroEntity, MonsterEntity, WorldState } from './entities';
import { LEVELS } from './levels';
import { VIEWPORT_H, VIEWPORT_W, preloadLevelBackgrounds, renderWorld } from './renderer';
import { GamePhase, HeroId, HudSnapshot, LevelDef, MonsterKind } from './types';

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  attackJustPressed: boolean;
  kickJustPressed: boolean;
  switchJustPressed: boolean;
  duoJustPressed: boolean;
}

const GRAVITY = 1400;
const MOVE_SPEED = 295;

const MONSTER_META: Record<
  MonsterKind,
  { name: string; w: number; h: number; hp: number; isBoss: boolean }
> = {
  hongo: { name: 'Hongo Saltarín', w: 34, h: 36, hp: 2, isBoss: false },
  duende: { name: 'Duende Espina', w: 32, h: 42, hp: 3, isBoss: false },
  golem: { name: 'Guardián Roble Gigante', w: 92, h: 128, hp: 18, isBoss: true },

  cactus: { name: 'Cactus Pinchón', w: 34, h: 46, hp: 3, isBoss: false },
  calavera_bandido: { name: 'Mariachi Calavera', w: 36, h: 52, hp: 4, isBoss: false },
  charro_gigante: { name: 'El Charro Calavera Gigante', w: 94, h: 134, hp: 22, isBoss: true },

  cangrejo: { name: 'Cangrejo Pinza', w: 44, h: 34, hp: 3, isBoss: false },
  tiki_volador: { name: 'Tiki Volador', w: 38, h: 44, hp: 3, isBoss: false },
  rey_cangrejo: { name: 'Rey Cangrejo Colosal', w: 112, h: 110, hp: 24, isBoss: true },

  murcielago: { name: 'Murciélago Sónico', w: 40, h: 32, hp: 2, isBoss: false },
  escarabajo: { name: 'Escarabajo de Cuarzo', w: 42, h: 32, hp: 4, isBoss: false },
  aracnida: { name: 'Arácnida de Amatista Gigante', w: 108, h: 98, hp: 26, isBoss: true },

  dron: { name: 'Dron Láser', w: 40, h: 34, hp: 3, isBoss: false },
  ciber_bot: { name: 'Centinela Neón', w: 38, h: 58, hp: 5, isBoss: false },
  titan_kronos: { name: 'MEGA-TITÁN KRONOS', w: 108, h: 152, hp: 30, isBoss: true },

  igneo: { name: 'Ígneo Errante', w: 34, h: 42, hp: 3, isBoss: false },
  caballero: { name: 'Caballero de Obsidiana', w: 38, h: 62, hp: 5, isBoss: false },
  malakor: { name: 'Rey Sombrío Malakor', w: 106, h: 150, hp: 34, isBoss: true },
};

const BROTHER_COLORS = ['#3b82f6', '#10b981', '#a855f7', '#f59e0b'];

export function createWorldState(
  levelIndex: number,
  carryScore = 0,
  carryCoins = 0,
  equippedSwordId = 'bronze',
  equippedPabloSkinId = 'red_guard',
  equippedPablitoSkinId = 'pink_guard'
): WorldState {
  const level: LevelDef = LEVELS[Math.max(0, Math.min(levelIndex, LEVELS.length - 1))];
  const startY = level.groundY;

  const pablo: HeroEntity = {
    id: 'pablo',
    x: 130,
    y: startY,
    vx: 0,
    vy: 0,
    w: 28,
    h: 52,
    facing: 1,
    onGround: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpsLeft: 1,
    attackTimer: 0,
    attackCooldown: 0,
    kickTimer: 0,
    kickCooldown: 0,
    hurtFlash: 0,
    squashX: 1,
    squashY: 1,
    walkCycle: 0,
  };

  const pablito: HeroEntity = {
    id: 'pablito',
    x: 82,
    y: startY,
    vx: 0,
    vy: 0,
    w: 24,
    h: 46,
    facing: 1,
    onGround: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpsLeft: 2,
    attackTimer: 0,
    attackCooldown: 0,
    kickTimer: 0,
    kickCooldown: 0,
    hurtFlash: 0,
    squashX: 1,
    squashY: 1,
    walkCycle: 0,
  };

  const monsters: MonsterEntity[] = level.monsters.map((def) => {
    const meta = MONSTER_META[def.kind];
    const isFlying = def.kind === 'murcielago' || def.kind === 'igneo' || def.kind === 'tiki_volador' || def.kind === 'dron';
    return {
      id: def.id,
      kind: def.kind,
      name: meta.name,
      x: def.x,
      y: def.y,
      vx: isFlying ? 58 : 50,
      vy: 0,
      w: meta.w,
      h: meta.h,
      facing: -1,
      hp: meta.hp,
      maxHp: meta.hp,
      patrolMinX: def.patrolMinX,
      patrolMaxX: def.patrolMaxX,
      isBoss: Boolean(def.isBoss || meta.isBoss),
      onGround: !isFlying,
      state: 'patrol',
      stateTimer: 0,
      cooldown: 1.2 + Math.random() * 0.8,
      hitFlash: 0,
      squashX: 1,
      squashY: 1,
      baseY: def.y,
      animTime: Math.random() * 6,
      alive: true,
    };
  });

  const boxes: BoxEntity[] = level.boxes.map((b) => ({
    id: b.id,
    x: b.x,
    y: b.y,
    w: b.kind === 'brother_cage' ? 42 : 34,
    h: b.kind === 'brother_cage' ? 46 : 34,
    kind: b.kind,
    hp: b.kind === 'rainbow' || b.kind === 'brother_cage' ? 2 : 1,
    hitFlash: 0,
    broken: false,
  }));

  const totalBrothers = boxes.filter((b) => b.kind === 'brother_cage').length;

  const ambientMotes = Array.from({ length: 34 }, () => ({
    x: Math.random() * VIEWPORT_W,
    y: 40 + Math.random() * (VIEWPORT_H - 110),
    vx: -12 + Math.random() * 24,
    vy: -14 + Math.random() * 10,
    size: 1.5 + Math.random() * 2.5,
    alpha: 0.35 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
  }));

  return {
    level,
    activeHeroId: 'pablo',
    pablo,
    pablito,
    equippedSwordId,
    equippedPabloSkinId,
    equippedPablitoSkinId,
    hp: 6,
    maxHp: 6,
    invulnTimer: 0,
    duoCharge: 40,
    duoFlashTimer: 0,
    coins: carryCoins,
    rainbowCoins: 0,
    score: carryScore,
    defeatedCount: 0,
    brothersSaved: 0,
    totalBrothers,
    lastDefeatedBy: null,
    levelTimeSec: 0,
    cameraX: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    hitstopTimer: 0,
    bossActivated: false,
    bossDefeated: false,
    portalOpen: false,
    boxes,
    rescuedBrothers: [],
    monsters,
    projectiles: [],
    collectibles: level.collectibles.map((c, idx) => ({
      ...c,
      vx: 0,
      vy: 0,
      collected: false,
      bobOffset: idx * 0.65,
      grounded: true,
    })),
    particles: [],
    floatingTexts: [],
    ambientMotes,
    nextProjectileId: 1,
    nextCollectibleId: 1,
    slashVisual: {
      active: false,
      x: 0,
      y: 0,
      facing: 1,
      timer: 0,
      duration: 0.16,
      color: getSwordDef(equippedSwordId).bladeColor,
    },
    kickVisual: {
      active: false,
      x: 0,
      y: 0,
      facing: 1,
      timer: 0,
      duration: 0.18,
    },
  };
}

export class GameRunner {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private state: WorldState;
  private phase: GamePhase = 'TITLE_MENU';
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onPhaseChange: (phase: GamePhase, snap: HudSnapshot) => void;
  private onRainbowEarned: (amount: number) => void;
  private rafId: number | null = null;
  private lastTime = 0;
  private hudSyncTimer = 0;
  private input: InputState = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpJustPressed: false,
    attackJustPressed: false,
    kickJustPressed: false,
    switchJustPressed: false,
    duoJustPressed: false,
  };
  private prevGpButtons: boolean[] = [];
  private gpAxisLeft = false;
  private gpAxisRight = false;
  private gpJumpHeld = false;
  private targetFps: 60 | 80 | 120 = 80;
  private accumulator = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onPhaseChange: (phase: GamePhase, snap: HudSnapshot) => void,
    onRainbowEarned: (amount: number) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D canvas unavailable');
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;
    this.onPhaseChange = onPhaseChange;
    this.onRainbowEarned = onRainbowEarned;
    this.state = createWorldState(0);
    preloadLevelBackgrounds(LEVELS.map((l) => l.backgroundUrl));
  }

  public setTargetFps(fps: 60 | 80 | 120) {
    this.targetFps = fps;
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (this.phase === 'PLAYING') {
        const stepDt = 1 / this.targetFps;
        this.accumulator = Math.min(0.1, this.accumulator + dt);
        while (this.accumulator >= stepDt) {
          this.stepSimulation(stepDt);
          this.accumulator -= stepDt;
        }
        this.hudSyncTimer += dt;
        if (this.hudSyncTimer >= 0.05) {
          this.hudSyncTimer = 0;
          this.onHudUpdate(this.getSnapshot());
        }
      }

      if (this.phase !== 'TITLE_MENU') {
        renderWorld(this.ctx, this.state, now / 1000);
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    sound.stopMusic();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public startLevel(
    levelIndex: number,
    carryScore = 0,
    carryCoins = 0,
    equippedSwordId = 'bronze',
    equippedPabloSkinId = 'red_guard',
    equippedPablitoSkinId = 'pink_guard'
  ) {
    this.state = createWorldState(
      levelIndex,
      carryScore,
      carryCoins,
      equippedSwordId,
      equippedPabloSkinId,
      equippedPablitoSkinId
    );
    this.clearInputs();
    this.setPhase('PLAYING');
    sound.startMusic(this.state.level.musicTheme);
    sound.speakCharacterLine(this.state.activeHeroId, 'start', true);
  }

  public syncEquipment(swordId: string, pabloSkinId: string, pablitoSkinId: string) {
    this.state.equippedSwordId = swordId;
    this.state.equippedPabloSkinId = pabloSkinId;
    this.state.equippedPablitoSkinId = pablitoSkinId;
    this.state.slashVisual.color = getSwordDef(swordId).bladeColor;
  }

  public setPhase(next: GamePhase) {
    this.phase = next;
    if (next !== 'PLAYING') {
      this.clearInputs();
      if (next === 'TITLE_MENU' || next === 'GAME_OVER' || next === 'VICTORY') {
        sound.stopMusic();
      }
    } else {
      sound.startMusic(this.state.level.musicTheme);
    }
    const snap = this.getSnapshot();
    this.onHudUpdate(snap);
    this.onPhaseChange(next, snap);
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public getState(): WorldState {
    return this.state;
  }

  public clearInputs() {
    this.input.left = false;
    this.input.right = false;
    this.input.jumpHeld = false;
    this.input.jumpJustPressed = false;
    this.input.attackJustPressed = false;
    this.input.kickJustPressed = false;
    this.input.switchJustPressed = false;
    this.input.duoJustPressed = false;
  }

  public setHeldInput(key: 'left' | 'right' | 'jumpHeld', value: boolean) {
    if (key === 'jumpHeld' && value && !this.input.jumpHeld) {
      this.input.jumpJustPressed = true;
    }
    this.input[key] = value;
  }

  public triggerAction(action: 'attack' | 'kick' | 'switch' | 'duo' | 'jump') {
    if (action === 'attack') this.input.attackJustPressed = true;
    if (action === 'kick') this.input.kickJustPressed = true;
    if (action === 'switch') this.input.switchJustPressed = true;
    if (action === 'duo') this.input.duoJustPressed = true;
    if (action === 'jump') {
      this.input.jumpJustPressed = true;
      this.input.jumpHeld = true;
    }
  }

  public getSnapshot(): HudSnapshot {
    const s = this.state;
    const boss = s.monsters.find((m) => m.isBoss && m.alive);
    const active = s.activeHeroId === 'pablo' ? s.pablo : s.pablito;
    const progressPct = Math.max(0, Math.min(100, Math.round((active.x / s.level.portalX) * 100)));

    return {
      phase: this.phase,
      levelIndex: s.level.index,
      levelName: s.level.name,
      levelSubtitle: s.level.subtitle,
      musicLabel: s.level.musicLabel,
      activeHero: s.activeHeroId,
      hp: s.hp,
      maxHp: s.maxHp,
      duoCharge: Math.round(s.duoCharge),
      coins: s.coins,
      rainbowCoins: s.rainbowCoins,
      score: s.score,
      defeatedCount: s.defeatedCount,
      brothersSaved: s.brothersSaved,
      totalBrothers: s.totalBrothers,
      progressPct,
      bossName: s.bossActivated && boss ? boss.name : null,
      bossHp: boss ? boss.hp : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      lastDefeatedBy: s.lastDefeatedBy,
      muted: sound.isMuted(),
      levelTimeSec: Math.floor(s.levelTimeSec),
    };
  }

  private pollGamepad() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads ? Array.from(pads).find((p) => p && p.connected) : null;
    if (!gp) {
      if (this.gpAxisLeft) {
        this.input.left = false;
        this.gpAxisLeft = false;
      }
      if (this.gpAxisRight) {
        this.input.right = false;
        this.gpAxisRight = false;
      }
      if (this.gpJumpHeld) {
        this.input.jumpHeld = false;
        this.gpJumpHeld = false;
      }
      return;
    }

    const b = gp.buttons.map((btn) => btn.pressed);
    const prev = this.prevGpButtons;
    const just = (idx: number) => Boolean(b[idx] && !prev[idx]);

    const axisX = gp.axes[0] ?? 0;
    const wantLeft = axisX < -0.35 || Boolean(b[14]);
    const wantRight = axisX > 0.35 || Boolean(b[15]);
    if (wantLeft !== this.gpAxisLeft) {
      this.gpAxisLeft = wantLeft;
      this.input.left = wantLeft;
    }
    if (wantRight !== this.gpAxisRight) {
      this.gpAxisRight = wantRight;
      this.input.right = wantRight;
    }

    const wantJump = Boolean(b[0] || b[12]);
    if (wantJump && !this.gpJumpHeld) {
      this.input.jumpJustPressed = true;
    }
    if (wantJump !== this.gpJumpHeld) {
      this.gpJumpHeld = wantJump;
      this.input.jumpHeld = wantJump;
    }

    if (just(2)) this.input.attackJustPressed = true; // X -> Attack
    if (just(5) || just(7)) this.input.kickJustPressed = true; // RB / RT -> Kick
    if (just(1) || just(4)) this.input.switchJustPressed = true; // B / LB -> Switch
    if (just(3)) this.input.duoJustPressed = true; // Y -> Duo
    if (just(9) && this.phase === 'PLAYING') {
      this.setPhase('PAUSED');
    }

    this.prevGpButtons = b;
  }

  private stepSimulation(dt: number) {
    this.pollGamepad();
    const s = this.state;

    if (s.hitstopTimer > 0) {
      s.hitstopTimer = Math.max(0, s.hitstopTimer - dt);
      this.consumeEdgeInputs();
      return;
    }

    s.levelTimeSec += dt;
    s.invulnTimer = Math.max(0, s.invulnTimer - dt);
    s.shakeTimer = Math.max(0, s.shakeTimer - dt);
    s.duoFlashTimer = Math.max(0, s.duoFlashTimer - dt);

    if (s.slashVisual.active) {
      s.slashVisual.timer -= dt;
      if (s.slashVisual.timer <= 0) s.slashVisual.active = false;
    }
    if (s.kickVisual.active) {
      s.kickVisual.timer -= dt;
      if (s.kickVisual.timer <= 0) s.kickVisual.active = false;
    }

    if (this.input.switchJustPressed) {
      s.activeHeroId = s.activeHeroId === 'pablo' ? 'pablito' : 'pablo';
      const newActive = this.getActiveHero();
      newActive.squashX = 1.25;
      newActive.squashY = 0.8;
      this.spawnBurst(newActive.x, newActive.y - 24, '#fde047', 10);
      sound.switchHero();
    }

    const active = this.getActiveHero();
    const companion = this.getCompanionHero();

    this.updateActiveHero(active, dt);
    this.updateCompanion(companion, active, dt);
    this.updateRescuedBrothers(active, dt);

    if (this.input.duoJustPressed && s.duoCharge >= 100) {
      this.triggerDuoAttack(active, companion);
    }

    if (!s.bossActivated && active.x >= s.level.bossTriggerX) {
      s.bossActivated = true;
      const boss = s.monsters.find((m) => m.isBoss && m.alive);
      if (boss) {
        this.addFloatingText(boss.x, boss.y - boss.h - 24, `¡${boss.name}!`, '#fbbf24');
        sound.speakCharacterLine(s.activeHeroId, 'boss');
      }
    }

    this.updateBoxes(dt);
    this.updateMonsters(active, dt);
    this.updateProjectiles(active, dt);
    this.updateCollectibles(active, companion, dt);
    this.checkHazards(active);
    this.updateEffects(dt);

    const targetCamX = Math.max(0, Math.min(s.level.worldWidth - VIEWPORT_W, active.x - VIEWPORT_W * 0.36));
    s.cameraX += (targetCamX - s.cameraX) * Math.min(1, dt * 8.5);

    const bossStillAlive = s.monsters.some((m) => m.isBoss && m.alive);
    if (!bossStillAlive && !s.bossDefeated) {
      s.bossDefeated = true;
      s.portalOpen = true;
      sound.portalWarp();
      this.addFloatingText(active.x, active.y - 70, '¡Portal Abierto!', '#38bdf8');
      sound.speakCharacterLine(s.activeHeroId, 'portal');
    }

    if (s.portalOpen && Math.abs(active.x - s.level.portalX) < 38 && Math.abs(active.y - s.level.groundY) < 60) {
      s.score += 400 + s.hp * 40 + s.brothersSaved * 150;
      sound.portalWarp();
      sound.levelClear();
      sound.speakCharacterLine(s.activeHeroId, 'victory', true);
      if (s.level.index >= LEVELS.length - 1) {
        this.setPhase('VICTORY');
      } else {
        this.setPhase('LEVEL_CLEAR');
      }
    }

    this.consumeEdgeInputs();
  }

  private consumeEdgeInputs() {
    this.input.jumpJustPressed = false;
    this.input.attackJustPressed = false;
    this.input.kickJustPressed = false;
    this.input.switchJustPressed = false;
    this.input.duoJustPressed = false;
  }

  private getActiveHero(): HeroEntity {
    return this.state.activeHeroId === 'pablo' ? this.state.pablo : this.state.pablito;
  }

  private getCompanionHero(): HeroEntity {
    return this.state.activeHeroId === 'pablo' ? this.state.pablito : this.state.pablo;
  }

  private updateActiveHero(hero: HeroEntity, dt: number) {
    const s = this.state;
    const isPablito = hero.id === 'pablito';

    hero.squashX += (1 - hero.squashX) * Math.min(1, dt * 14);
    hero.squashY += (1 - hero.squashY) * Math.min(1, dt * 14);
    hero.hurtFlash = Math.max(0, hero.hurtFlash - dt);
    hero.attackTimer = Math.max(0, hero.attackTimer - dt);
    hero.attackCooldown = Math.max(0, hero.attackCooldown - dt);
    hero.kickTimer = Math.max(0, hero.kickTimer - dt);
    hero.kickCooldown = Math.max(0, hero.kickCooldown - dt);

    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const maxSpd = isPablito ? MOVE_SPEED * 1.12 : MOVE_SPEED;
    const targetVx = dir * maxSpd;
    const accel = hero.onGround ? 18 : 11;
    hero.vx += (targetVx - hero.vx) * Math.min(1, dt * accel);
    if (dir !== 0) {
      hero.facing = dir as 1 | -1;
      hero.walkCycle += dt;
      if (hero.onGround) {
        sound.footstep(Math.abs(hero.vx) > 210);
      }
    }

    if (hero.onGround) {
      hero.coyoteTimer = 0.11;
      hero.jumpsLeft = isPablito ? 2 : 1;
    } else {
      hero.coyoteTimer = Math.max(0, hero.coyoteTimer - dt);
    }

    if (this.input.jumpJustPressed) {
      hero.jumpBufferTimer = 0.12;
    } else {
      hero.jumpBufferTimer = Math.max(0, hero.jumpBufferTimer - dt);
    }

    if (hero.jumpBufferTimer > 0) {
      if (hero.coyoteTimer > 0 || hero.jumpsLeft > 0) {
        hero.vy = isPablito ? -590 : -560;
        hero.onGround = false;
        hero.coyoteTimer = 0;
        hero.jumpBufferTimer = 0;
        hero.jumpsLeft = Math.max(0, hero.jumpsLeft - 1);
        hero.squashX = 0.78;
        hero.squashY = 1.26;
        sound.jump(isPablito);
        this.spawnBurst(hero.x, hero.y, '#e7e5e4', 6);
      }
    }

    if (!this.input.jumpHeld && hero.vy < -220) {
      hero.vy += GRAVITY * 1.4 * dt;
    }

    hero.vy = Math.min(820, hero.vy + GRAVITY * dt);

    if (this.input.attackJustPressed && hero.attackCooldown <= 0) {
      if (hero.id === 'pablo') {
        this.performSwordAttack(hero);
      } else {
        this.performSlingshotAttack(hero);
      }
    }

    if (this.input.kickJustPressed && hero.kickCooldown <= 0) {
      this.performKickAttack(hero);
    }

    this.moveHeroWithCollisions(hero, dt);

    if (hero.y > VIEWPORT_H + 70) {
      this.damagePlayer(1, hero.x, 'Abismo sin fondo');
      hero.x = Math.max(80, hero.x - 140);
      hero.y = 220;
      hero.vx = 0;
      hero.vy = 0;
    }

    hero.x = Math.max(24, Math.min(s.level.worldWidth - 24, hero.x));
  }

  private updateCompanion(comp: HeroEntity, leader: HeroEntity, dt: number) {
    comp.squashX += (1 - comp.squashX) * Math.min(1, dt * 14);
    comp.squashY += (1 - comp.squashY) * Math.min(1, dt * 14);
    comp.attackTimer = Math.max(0, comp.attackTimer - dt);
    comp.attackCooldown = Math.max(0, comp.attackCooldown - dt);
    comp.kickTimer = Math.max(0, comp.kickTimer - dt);
    comp.kickCooldown = Math.max(0, comp.kickCooldown - dt);

    const followOffset = leader.facing * -52;
    const targetX = leader.x + followOffset;
    const dx = targetX - comp.x;
    const distToLeader = Math.hypot(leader.x - comp.x, leader.y - comp.y);

    if (distToLeader > 380) {
      comp.x = leader.x - leader.facing * 44;
      comp.y = leader.y - 10;
      comp.vx = 0;
      comp.vy = 0;
      this.spawnBurst(comp.x, comp.y - 20, '#fef08a', 8);
      return;
    }

    if (Math.abs(dx) > 16) {
      const spd = Math.min(MOVE_SPEED * 1.05, Math.abs(dx) * 4.5);
      comp.vx = Math.sign(dx) * spd;
      comp.facing = Math.sign(dx) as 1 | -1;
      comp.walkCycle += dt;
    } else {
      comp.vx *= 0.75;
      comp.facing = leader.facing;
    }

    if (comp.onGround && (leader.y < comp.y - 45 || Math.abs(dx) > 130)) {
      comp.vy = -560;
      comp.onGround = false;
    }

    comp.vy = Math.min(820, comp.vy + GRAVITY * dt);
    this.moveHeroWithCollisions(comp, dt);

    if (comp.attackCooldown <= 0) {
      const nearby = this.state.monsters.find(
        (m) => m.alive && Math.abs(m.x - comp.x) < (comp.id === 'pablito' ? 240 : 75) && Math.abs(m.y - comp.y) < 70
      );
      if (nearby) {
        comp.facing = nearby.x >= comp.x ? 1 : -1;
        if (comp.id === 'pablito') {
          this.performSlingshotAttack(comp, true);
          comp.attackCooldown = 2.1;
        } else {
          this.performSwordAttack(comp, true);
          comp.attackCooldown = 2.3;
        }
      }
    }
  }

  private updateRescuedBrothers(leader: HeroEntity, dt: number) {
    for (let i = 0; i < this.state.rescuedBrothers.length; i++) {
      const rb = this.state.rescuedBrothers[i];
      const targetX = leader.x - leader.facing * (84 + i * 28);
      const dx = targetX - rb.x;
      if (Math.abs(dx) > 12) {
        rb.x += Math.sign(dx) * Math.min(220, Math.abs(dx) * 4) * dt;
        rb.facing = Math.sign(dx) as 1 | -1;
      }
      rb.vy = Math.min(720, rb.vy + GRAVITY * dt);
      const prevY = rb.y;
      rb.y += rb.vy * dt;
      for (const plat of this.state.level.platforms) {
        if (rb.x > plat.x && rb.x < plat.x + plat.w && prevY <= plat.y + 8 && rb.y >= plat.y) {
          rb.y = plat.y;
          rb.vy = 0;
          break;
        }
      }
    }
  }

  private moveHeroWithCollisions(hero: HeroEntity, dt: number) {
    const prevY = hero.y;
    hero.x += hero.vx * dt;
    hero.y += hero.vy * dt;

    let landed = false;
    if (hero.vy >= 0) {
      for (const plat of this.state.level.platforms) {
        const withinX = hero.x + hero.w * 0.38 > plat.x && hero.x - hero.w * 0.38 < plat.x + plat.w;
        if (withinX && prevY <= plat.y + 8 && hero.y >= plat.y) {
          hero.y = plat.y;
          if (!hero.onGround && hero.vy > 240) {
            hero.squashX = 1.22;
            hero.squashY = 0.8;
          }
          hero.vy = 0;
          landed = true;
          break;
        }
      }
    }
    hero.onGround = landed;
  }

  private performSwordAttack(hero: HeroEntity, isCompanion = false) {
    const sword = getSwordDef(this.state.equippedSwordId);
    hero.attackTimer = 0.2;
    hero.attackCooldown = isCompanion ? 1.8 : 0.32;
    hero.squashX = 1.18;
    hero.squashY = 0.9;

    const hitCenterX = hero.x + hero.facing * (34 + sword.length * 0.28);
    const hitCenterY = hero.y - hero.h * 0.52;

    if (!isCompanion) {
      sound.swordSlash();
      this.state.slashVisual = {
        active: true,
        x: hero.x + hero.facing * 12,
        y: hitCenterY,
        facing: hero.facing,
        timer: 0.16,
        duration: 0.16,
        color: sword.bladeColor,
      };
    }

    const damage = (isCompanion ? 1 : 2) + sword.damageBonus;
    for (const m of this.state.monsters) {
      if (!m.alive) continue;
      if (Math.abs(m.x - hitCenterX) < m.w * 0.5 + 38 && Math.abs(m.y - m.h * 0.5 - hitCenterY) < m.h * 0.5 + 36) {
        this.damageMonster(m, damage, hero.facing * 185, !isCompanion);
      }
    }

    if (!isCompanion) {
      this.hitBoxesInZone(hitCenterX, hitCenterY, 44);
    }
  }

  private performKickAttack(hero: HeroEntity) {
    hero.kickTimer = 0.24;
    hero.kickCooldown = 0.42;
    hero.vx = hero.facing * 260;
    hero.squashX = 1.3;
    hero.squashY = 0.82;
    sound.kick();
    sound.speakCharacterLine(hero.id, 'kick');

    const hitCenterX = hero.x + hero.facing * 36;
    const hitCenterY = hero.y - hero.h * 0.45;
    this.state.kickVisual = {
      active: true,
      x: hero.x + hero.facing * 20,
      y: hitCenterY,
      facing: hero.facing,
      timer: 0.18,
      duration: 0.18,
    };
    this.spawnBurst(hitCenterX, hitCenterY, '#fde047', 10);

    for (const m of this.state.monsters) {
      if (!m.alive) continue;
      if (Math.abs(m.x - hitCenterX) < m.w * 0.5 + 42 && Math.abs(m.y - m.h * 0.5 - hitCenterY) < m.h * 0.5 + 34) {
        // Kick sends enemies flying back!
        this.damageMonster(m, 2, hero.facing * 420, true);
      }
    }

    this.hitBoxesInZone(hitCenterX, hitCenterY, 48);
  }

  private performSlingshotAttack(hero: HeroEntity, isCompanion = false) {
    hero.attackTimer = 0.15;
    hero.attackCooldown = isCompanion ? 1.8 : 0.28;
    hero.squashX = 0.9;
    hero.squashY = 1.12;
    if (!isCompanion) sound.slingshot();

    this.state.projectiles.push({
      id: this.state.nextProjectileId++,
      fromPlayer: true,
      kind: 'acorn',
      sourceName: 'Galleta Estrella',
      x: hero.x + hero.facing * 16,
      y: hero.y - hero.h * 0.62,
      vx: hero.facing * 540,
      vy: -35,
      radius: 7,
      damage: 1,
      life: 0.95,
      gravity: 160,
      color: '#fbbf24',
    });
  }

  private triggerDuoAttack(active: HeroEntity, companion: HeroEntity) {
    const s = this.state;
    s.duoCharge = 0;
    s.duoFlashTimer = 0.45;
    s.shakeTimer = 0.26;
    s.shakeIntensity = 8;
    s.hitstopTimer = 0.055;
    sound.duoAttack();

    companion.x = active.x - active.facing * 30;
    companion.y = active.y;
    this.spawnBurst(active.x, active.y - 26, '#fde047', 24);
    this.addFloatingText(active.x, active.y - 68, '¡ATAQUE DÚO!', '#fde047');

    for (const m of s.monsters) {
      if (!m.alive) continue;
      if (Math.hypot(m.x - active.x, m.y - active.y) < 240) {
        this.damageMonster(m, 5, Math.sign(m.x - active.x || 1) * 260, true);
      }
    }
    this.hitBoxesInZone(active.x, active.y - 24, 180);

    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 * i) / 6;
      s.projectiles.push({
        id: s.nextProjectileId++,
        fromPlayer: true,
        kind: 'duo_star',
        sourceName: 'Ataque Dúo',
        x: active.x,
        y: active.y - 28,
        vx: Math.cos(angle) * 420,
        vy: Math.sin(angle) * 420,
        radius: 9,
        damage: 2,
        life: 0.7,
        gravity: 0,
        color: '#fde047',
      });
    }
  }

  private hitBoxesInZone(cx: number, cy: number, radius: number) {
    for (const box of this.state.boxes) {
      if (box.broken) continue;
      if (Math.abs(box.x - cx) < box.w * 0.5 + radius && Math.abs(box.y - box.h * 0.5 - cy) < box.h * 0.5 + radius) {
        this.damageBox(box);
      }
    }
  }

  private damageBox(box: BoxEntity) {
    const s = this.state;
    box.hp -= 1;
    box.hitFlash = 0.14;
    sound.boxBreak();
    this.spawnBurst(box.x, box.y - box.h * 0.5, box.kind === 'rainbow' ? '#ec4899' : '#fbbf24', 10);

    if (box.hp > 0) return;

    box.broken = true;
    const spawnDrop = (kind: CollectibleEntityKind, vx: number, vy: number) => {
      s.collectibles.push({
        id: `drop_${s.nextCollectibleId++}`,
        x: box.x,
        y: box.y - box.h * 0.6,
        vx,
        vy,
        kind,
        collected: false,
        bobOffset: Math.random() * 4,
        grounded: false,
      });
    };

    if (box.kind === 'wood') {
      spawnDrop('coin', -40, -240);
      spawnDrop(Math.random() < 0.35 ? 'heart' : 'coin', 45, -260);
    } else if (box.kind === 'gold') {
      spawnDrop('rainbow_100', -45, -280);
      spawnDrop('gem', 45, -250);
    } else if (box.kind === 'mystery') {
      const roll = Math.random();
      if (roll < 0.15) {
        spawnDrop('rainbow_10000', 0, -330);
        this.addFloatingText(box.x, box.y - 54, '¡PREMIO 10,000!', '#fde047');
      } else if (roll < 0.75) {
        spawnDrop('rainbow_100', -35, -280);
        spawnDrop('rainbow_100', 35, -290);
      } else {
        spawnDrop('heart', 0, -270);
      }
    } else if (box.kind === 'rainbow') {
      spawnDrop('rainbow_100', -70, -290);
      spawnDrop('rainbow_100', 70, -290);
      if (Math.random() < 0.35) {
        spawnDrop('rainbow_10000', 0, -340);
        this.addFloatingText(box.x, box.y - 60, '¡ARCOÍRIS 10,000!', '#f472b6');
      } else {
        spawnDrop('rainbow_100', 0, -320);
      }
    } else if (box.kind === 'brother_cage') {
      s.brothersSaved += 1;
      s.hp = Math.min(s.maxHp, s.hp + 2);
      s.score += 300;
      this.grantRainbowCoins(250);
      sound.brotherSaved();
      sound.speakCharacterLine(s.activeHeroId, 'brother');
      this.spawnBurst(box.x, box.y - 24, '#86efac', 22);
      this.addFloatingText(box.x, box.y - 58, '¡HERMANO SALVADO! +250', '#86efac');
      s.rescuedBrothers.push({
        id: `bro_${s.brothersSaved}`,
        x: box.x,
        y: box.y,
        vy: -260,
        color: BROTHER_COLORS[(s.brothersSaved - 1) % BROTHER_COLORS.length],
        facing: 1,
        animOffset: Math.random() * 5,
      });
    }
  }

  private grantRainbowCoins(amount: number) {
    this.state.rainbowCoins += amount;
    this.onRainbowEarned(amount);
  }

  private updateBoxes(dt: number) {
    for (const box of this.state.boxes) {
      if (!box.broken && box.hitFlash > 0) {
        box.hitFlash = Math.max(0, box.hitFlash - dt);
      }
    }
  }

  private updateMonsters(player: HeroEntity, dt: number) {
    const s = this.state;

    for (const m of s.monsters) {
      if (!m.alive) continue;
      m.animTime += dt;
      m.hitFlash = Math.max(0, m.hitFlash - dt);
      m.cooldown = Math.max(0, m.cooldown - dt);
      m.squashX += (1 - m.squashX) * Math.min(1, dt * 10);
      m.squashY += (1 - m.squashY) * Math.min(1, dt * 10);

      const distToPlayer = Math.hypot(player.x - m.x, player.y - m.y);
      if (m.isBoss && !s.bossActivated) continue;

      const isFlying = m.kind === 'murcielago' || m.kind === 'igneo' || m.kind === 'tiki_volador' || m.kind === 'dron';

      if (m.state === 'patrol') {
        m.x += m.vx * dt;
        if (m.x <= m.patrolMinX) {
          m.x = m.patrolMinX;
          m.vx = Math.abs(m.vx);
        } else if (m.x >= m.patrolMaxX) {
          m.x = m.patrolMaxX;
          m.vx = -Math.abs(m.vx);
        }
        m.facing = m.vx >= 0 ? 1 : -1;

        if (isFlying) {
          m.y = m.baseY + Math.sin(m.animTime * 3.2) * 24;
        }

        const aggroDist = m.isBoss ? 410 : isFlying ? 310 : 220;
        if (distToPlayer < aggroDist && m.cooldown <= 0) {
          m.state = 'windup';
          m.stateTimer = m.isBoss ? 0.55 : 0.42;
          m.facing = player.x >= m.x ? 1 : -1;
          m.squashX = 1.2;
          m.squashY = 0.8;
        }
      } else if (m.state === 'windup') {
        m.stateTimer -= dt;
        m.facing = player.x >= m.x ? 1 : -1;
        if (m.stateTimer <= 0) {
          m.state = 'attack';
          m.stateTimer = m.isBoss ? 0.65 : 0.5;
          this.executeMonsterAttack(m, player);
        }
      } else if (m.state === 'attack') {
        m.stateTimer -= dt;
        if (
          m.kind === 'duende' ||
          m.kind === 'escarabajo' ||
          m.kind === 'caballero' ||
          m.kind === 'calavera_bandido' ||
          m.kind === 'ciber_bot' ||
          m.kind === 'cangrejo'
        ) {
          m.x += m.facing * 230 * dt;
        } else if (m.isBoss || m.kind === 'hongo' || m.kind === 'cactus') {
          m.x += m.facing * 155 * dt;
        } else if (m.kind === 'murcielago' || m.kind === 'tiki_volador') {
          m.x += m.facing * 210 * dt;
          m.y += 120 * dt;
        }
        m.x = Math.max(m.patrolMinX - 40, Math.min(m.patrolMaxX + 40, m.x));

        if (m.stateTimer <= 0) {
          m.state = 'recover';
          m.stateTimer = 0.45;
        }
      } else if (m.state === 'recover') {
        m.stateTimer -= dt;
        if (isFlying) {
          m.y += (m.baseY - m.y) * Math.min(1, dt * 4);
        }
        if (m.stateTimer <= 0) {
          m.state = 'patrol';
          m.cooldown = m.isBoss ? 1.1 : 1.5;
          m.vx = m.facing * (m.isBoss ? 78 : 56);
        }
      }

      if (!isFlying) {
        m.vy = Math.min(780, m.vy + GRAVITY * dt);
        const prevY = m.y;
        m.y += m.vy * dt;
        m.onGround = false;
        for (const plat of s.level.platforms) {
          if (m.x > plat.x && m.x < plat.x + plat.w && prevY <= plat.y + 10 && m.y >= plat.y) {
            m.y = plat.y;
            m.vy = 0;
            m.onGround = true;
            break;
          }
        }
      }

      if (
        Math.abs(player.x - m.x) < (player.w + m.w) * 0.42 &&
        Math.abs(player.y - player.h * 0.5 - (m.y - m.h * 0.5)) < (player.h + m.h) * 0.42
      ) {
        this.damagePlayer(1, m.x, m.name);
      }
    }
  }

  private executeMonsterAttack(m: MonsterEntity, player: HeroEntity) {
    const s = this.state;
    m.squashX = 0.85;
    m.squashY = 1.2;

    if (m.kind === 'hongo' || m.kind === 'cactus') {
      m.vy = -370;
      m.onGround = false;
    } else if (m.kind === 'golem' || m.kind === 'rey_cangrejo') {
      m.vy = -390;
      s.shakeTimer = 0.22;
      s.shakeIntensity = 6;
      for (const dir of [-1, 1]) {
        s.projectiles.push({
          id: s.nextProjectileId++,
          fromPlayer: false,
          kind: m.kind === 'rey_cangrejo' ? 'coconut' : 'shockwave',
          sourceName: m.name,
          x: m.x + dir * 28,
          y: m.y - 14,
          vx: dir * 265,
          vy: m.kind === 'rey_cangrejo' ? -180 : 0,
          radius: 13,
          damage: 1,
          life: 1.5,
          gravity: m.kind === 'rey_cangrejo' ? 320 : 0,
          color: m.kind === 'rey_cangrejo' ? '#22d3ee' : '#a3e635',
        });
      }
    } else if (m.kind === 'charro_gigante') {
      m.vy = -410;
      for (let i = -1; i <= 1; i++) {
        s.projectiles.push({
          id: s.nextProjectileId++,
          fromPlayer: false,
          kind: 'fireball',
          sourceName: m.name,
          x: m.x + m.facing * 20,
          y: m.y - 68,
          vx: m.facing * 270 + i * 70,
          vy: -130,
          radius: 9,
          damage: 1,
          life: 1.9,
          gravity: 220,
          color: '#f59e0b',
        });
      }
    } else if (m.kind === 'aracnida') {
      m.vy = -440;
      for (let i = -1; i <= 1; i++) {
        s.projectiles.push({
          id: s.nextProjectileId++,
          fromPlayer: false,
          kind: 'crystal',
          sourceName: m.name,
          x: m.x,
          y: m.y - 44,
          vx: m.facing * 270 + i * 75,
          vy: -140,
          radius: 8,
          damage: 1,
          life: 1.8,
          gravity: 280,
          color: '#e879f9',
        });
      }
    } else if (m.kind === 'dron') {
      const dx = player.x - m.x;
      const dy = player.y - 24 - (m.y - 16);
      const len = Math.max(1, Math.hypot(dx, dy));
      s.projectiles.push({
        id: s.nextProjectileId++,
        fromPlayer: false,
        kind: 'laser_bolt',
        sourceName: m.name,
        x: m.x,
        y: m.y - 16,
        vx: (dx / len) * 290,
        vy: (dy / len) * 290,
        radius: 6.5,
        damage: 1,
        life: 1.8,
        gravity: 0,
        color: '#22d3ee',
      });
    } else if (m.kind === 'titan_kronos') {
      m.vy = -380;
      s.shakeTimer = 0.25;
      s.shakeIntensity = 7;
      for (let i = -1; i <= 1; i++) {
        s.projectiles.push({
          id: s.nextProjectileId++,
          fromPlayer: false,
          kind: 'laser_bolt',
          sourceName: m.name,
          x: m.x + m.facing * 26,
          y: m.y - 84 + i * 24,
          vx: m.facing * 320,
          vy: i * 45,
          radius: 9,
          damage: 1,
          life: 1.9,
          gravity: 0,
          color: '#22d3ee',
        });
      }
    } else if (m.kind === 'igneo') {
      const dx = player.x - m.x;
      const dy = player.y - 25 - (m.y - 22);
      const len = Math.max(1, Math.hypot(dx, dy));
      s.projectiles.push({
        id: s.nextProjectileId++,
        fromPlayer: false,
        kind: 'fireball',
        sourceName: m.name,
        x: m.x,
        y: m.y - 24,
        vx: (dx / len) * 260,
        vy: (dy / len) * 260,
        radius: 7.5,
        damage: 1,
        life: 2.0,
        gravity: 40,
        color: '#fb923c',
      });
    } else if (m.kind === 'malakor') {
      m.vy = -420;
      s.shakeTimer = 0.24;
      s.shakeIntensity = 7;
      for (let i = -1; i <= 1; i++) {
        s.projectiles.push({
          id: s.nextProjectileId++,
          fromPlayer: false,
          kind: 'fireball',
          sourceName: m.name,
          x: m.x + m.facing * 20,
          y: m.y - 74,
          vx: m.facing * 290 + i * 65,
          vy: -110 + i * 35,
          radius: 9.5,
          damage: 1,
          life: 2.1,
          gravity: 120,
          color: '#fb7185',
        });
      }
    }
  }

  private damageMonster(m: MonsterEntity, damage: number, knockVx: number, heavy: boolean) {
    const s = this.state;
    m.hp -= damage;
    m.hitFlash = 0.14;
    m.squashX = 1.26;
    m.squashY = 0.78;
    m.x += knockVx * (m.isBoss ? 0.04 : 0.12);
    m.x = Math.max(m.patrolMinX - 30, Math.min(m.patrolMaxX + 30, m.x));

    s.duoCharge = Math.min(100, s.duoCharge + (heavy ? 16 : 9));
    sound.hitEnemy(heavy);
    this.spawnBurst(m.x, m.y - m.h * 0.5, '#fef08a', heavy ? 12 : 7);
    this.addFloatingText(m.x, m.y - m.h - 10, `-${damage}`, '#fde047');

    if (heavy) {
      s.hitstopTimer = 0.042;
      s.shakeTimer = 0.14;
      s.shakeIntensity = 4;
    }

    if (m.hp <= 0) {
      m.alive = false;
      s.defeatedCount += 1;
      const pts = m.isBoss ? 600 : 100;
      s.score += pts;
      s.duoCharge = Math.min(100, s.duoCharge + 18);
      sound.enemyDefeat();
      this.spawnBurst(m.x, m.y - m.h * 0.5, m.isBoss ? '#fbbf24' : '#f87171', m.isBoss ? 32 : 16);
      this.addFloatingText(m.x, m.y - m.h - 18, `+${pts}`, '#86efac');

      if (m.isBoss) {
        this.grantRainbowCoins(1000);
        this.addFloatingText(m.x, m.y - m.h - 42, '+1,000 Arcoíris!', '#f472b6');
      }
    }
  }

  private updateProjectiles(player: HeroEntity, dt: number) {
    const s = this.state;
    for (let i = s.projectiles.length - 1; i >= 0; i--) {
      const p = s.projectiles[i];
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.life <= 0) {
        s.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromPlayer) {
        let hit = false;
        for (const m of s.monsters) {
          if (!m.alive) continue;
          if (
            Math.abs(p.x - m.x) < m.w * 0.5 + p.radius &&
            Math.abs(p.y - (m.y - m.h * 0.5)) < m.h * 0.5 + p.radius
          ) {
            this.damageMonster(m, p.damage, Math.sign(p.vx) * 110, false);
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (const box of s.boxes) {
            if (box.broken) continue;
            if (
              Math.abs(p.x - box.x) < box.w * 0.5 + p.radius &&
              Math.abs(p.y - (box.y - box.h * 0.5)) < box.h * 0.5 + p.radius
            ) {
              this.damageBox(box);
              hit = true;
              break;
            }
          }
        }
        if (hit) {
          s.projectiles.splice(i, 1);
        }
      } else {
        if (
          Math.abs(p.x - player.x) < player.w * 0.45 + p.radius &&
          Math.abs(p.y - (player.y - player.h * 0.5)) < player.h * 0.48 + p.radius
        ) {
          this.damagePlayer(p.damage, p.x, p.sourceName);
          s.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateCollectibles(active: HeroEntity, companion: HeroEntity, dt: number) {
    const s = this.state;
    for (const c of s.collectibles) {
      if (c.collected) continue;

      if (!c.grounded) {
        c.vy = Math.min(620, c.vy + 900 * dt);
        c.x += c.vx * dt;
        const prevY = c.y;
        c.y += c.vy * dt;
        c.vx *= 0.96;
        for (const plat of s.level.platforms) {
          if (c.x > plat.x && c.x < plat.x + plat.w && prevY <= plat.y - 10 && c.y >= plat.y - 14) {
            c.y = plat.y - 16;
            c.vy = 0;
            c.vx = 0;
            c.grounded = true;
            break;
          }
        }
      }

      const dActive = Math.hypot(active.x - c.x, active.y - 24 - c.y);
      const dComp = Math.hypot(companion.x - c.x, companion.y - 22 - c.y);
      if (dActive < 34 || dComp < 28) {
        c.collected = true;
        if (c.kind === 'coin') {
          s.coins += 1;
          s.score += 50;
          s.duoCharge = Math.min(100, s.duoCharge + 8);
          sound.coin(false);
          this.spawnBurst(c.x, c.y, '#fde047', 8);
          this.addFloatingText(c.x, c.y - 12, '+50', '#fde047');
        } else if (c.kind === 'gem') {
          s.coins += 3;
          s.score += 150;
          s.duoCharge = Math.min(100, s.duoCharge + 20);
          sound.coin(true);
          this.spawnBurst(c.x, c.y, '#22d3ee', 14);
          this.addFloatingText(c.x, c.y - 14, '+150', '#67e8f9');
        } else if (c.kind === 'rainbow_100') {
          this.grantRainbowCoins(100);
          s.score += 100;
          s.duoCharge = Math.min(100, s.duoCharge + 18);
          sound.rainbowCoin(false);
          this.spawnBurst(c.x, c.y, '#f472b6', 16);
          this.addFloatingText(c.x, c.y - 16, '+100 Arcoíris', '#f472b6');
        } else if (c.kind === 'rainbow_10000') {
          this.grantRainbowCoins(10000);
          s.score += 2000;
          s.duoCharge = 100;
          sound.rainbowCoin(true);
          this.spawnBurst(c.x, c.y, '#fde047', 28);
          this.addFloatingText(c.x, c.y - 20, '+10,000 ARCOÍRIS!', '#fde047');
        } else {
          s.hp = Math.min(s.maxHp, s.hp + 2);
          sound.heal();
          this.spawnBurst(c.x, c.y, '#fb7185', 12);
          this.addFloatingText(c.x, c.y - 14, '+2 VIDA', '#fda4af');
        }
      }
    }
  }

  private checkHazards(player: HeroEntity) {
    for (const h of this.state.level.hazards) {
      if (
        player.x + player.w * 0.3 > h.x &&
        player.x - player.w * 0.3 < h.x + h.w &&
        player.y > h.y &&
        player.y - player.h < h.y + h.h
      ) {
        const label =
          h.kind === 'lava'
            ? 'Lava volcánica'
            : h.kind === 'laser'
            ? 'Barrera Láser'
            : h.kind === 'crystals'
            ? 'Cristales afilados'
            : 'Espinas del camino';
        this.damagePlayer(1, h.x + h.w * 0.5, label);
        player.vy = -380;
        player.onGround = false;
      }
    }
  }

  private damagePlayer(amount: number, sourceX: number, sourceName: string) {
    const s = this.state;
    if (s.invulnTimer > 0) return;

    const active = this.getActiveHero();
    s.hp = Math.max(0, s.hp - amount);
    s.invulnTimer = 1.15;
    s.lastDefeatedBy = sourceName;
    active.hurtFlash = 0.25;
    active.vy = -290;
    active.vx = (active.x >= sourceX ? 1 : -1) * 230;
    s.shakeTimer = 0.22;
    s.shakeIntensity = 7;
    sound.hurt();
    sound.speakCharacterLine(active.id, 'hurt');
    this.spawnBurst(active.x, active.y - 26, '#f43f5e', 14);
    this.addFloatingText(active.x, active.y - 54, `-${amount}`, '#fda4af');

    if (s.hp <= 0) {
      sound.gameOver();
      this.setPhase('GAME_OVER');
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 190;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 2.2 + Math.random() * 3.2,
        color,
        alpha: 0.95,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        gravity: 340,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.state.floatingTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  private updateEffects(dt: number) {
    const s = this.state;
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }

    for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
      const ft = s.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) s.floatingTexts.splice(i, 1);
    }

    for (const m of s.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < 10) m.y = VIEWPORT_H - 60;
      if (m.x < 0) m.x += VIEWPORT_W;
      if (m.x > VIEWPORT_W) m.x -= VIEWPORT_W;
    }
  }
}

type CollectibleEntityKind = WorldState['collectibles'][number]['kind'];
