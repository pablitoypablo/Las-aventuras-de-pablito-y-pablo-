import { getSwordDef } from './catalog';
import type { HeroEntity, MonsterEntity, WorldState } from './entities';
import { LEVELS } from './levels';
import { preloadLevelBackgrounds, VIEWPORT_W } from './renderer';
import type { HeroId, LevelDef } from './types';

export interface IntroSceneMeta {
  id: string;
  chapter: string;
  title: string;
  narration: string;
  durationSec: number;
}

export const INTRO_SCENE_METAS: IntroSceneMeta[] = [
  {
    id: 'duo',
    chapter: 'Escena 1 · El Dúo Heroico',
    title: 'Pablo y Pablito en acción',
    narration:
      'Pablo con su espada y Pablito con su galleta estrella protegen los senderos del reino contra hordas de monstruos.',
    durationSec: 5.2,
  },
  {
    id: 'ambush',
    chapter: 'Escena 2 · La Emboscada Gigante',
    title: '¡Raptaron a sus hermanos!',
    narration:
      'El colosal Mega-Titán Kronos y Malakor descendieron sobre las ciudades y encerraron a sus hermanos en cajas selladas.',
    durationSec: 5.4,
  },
  {
    id: 'kick',
    chapter: 'Escena 3 · Patadas y Arcoíris Coins',
    title: '¡Rompe cajas y libera a todos!',
    narration:
      'Usa patadas relámpago para abrir jaulas, rescatar hermanos y conseguir Arcoíris Coins de 100 y 10,000 para la tienda.',
    durationSec: 5.4,
  },
  {
    id: 'finale',
    chapter: 'Escena 4 · Rumbo a los 6 Mundos',
    title: 'Las Aventuras de Pablito y Pablo',
    narration:
      'Desde México Mágico hasta la Ciudad Futurista: domina el poder en dúo y derrota a todos los jefes gigantes.',
    durationSec: 5.6,
  },
];

function makeHero(id: HeroId, x: number, y: number): HeroEntity {
  return {
    id,
    x,
    y,
    vx: 0,
    vy: 0,
    w: id === 'pablo' ? 32 : 28,
    h: id === 'pablo' ? 48 : 42,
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
}

function makeMonster(
  id: string,
  kind: MonsterEntity['kind'],
  name: string,
  x: number,
  y: number,
  isBoss = false
): MonsterEntity {
  const isTitan = kind === 'titan_kronos';
  const isMalakor = kind === 'malakor';
  return {
    id,
    kind,
    name,
    x,
    y,
    vx: 0,
    vy: 0,
    w: isTitan ? 104 : isMalakor ? 78 : 34,
    h: isTitan ? 156 : isMalakor ? 120 : 38,
    facing: -1,
    hp: isBoss ? 12 : 2,
    maxHp: isBoss ? 12 : 2,
    patrolMinX: x - 80,
    patrolMaxX: x + 80,
    isBoss,
    onGround: true,
    state: 'patrol',
    stateTimer: 0,
    cooldown: 0,
    hitFlash: 0,
    squashX: 1,
    squashY: 1,
    baseY: y,
    animTime: 0,
    alive: true,
  };
}

function createBaseWorld(level: LevelDef): WorldState {
  const ambientMotes = Array.from({ length: 24 }, (_, idx) => ({
    x: (idx * 97) % VIEWPORT_W,
    y: 45 + ((idx * 61) % 360),
    vx: 8 + (idx % 4) * 4,
    vy: -6 + (idx % 3) * 3,
    size: 2 + (idx % 3),
    alpha: 0.35 + (idx % 4) * 0.12,
    phase: idx * 0.7,
  }));

  return {
    level,
    activeHeroId: 'pablo',
    pablo: makeHero('pablo', 160, level.groundY),
    pablito: makeHero('pablito', 100, level.groundY),
    equippedSwordId: 'golden',
    equippedPabloSkinId: 'red_guard',
    equippedPablitoSkinId: 'pink_guard',
    hp: 6,
    maxHp: 6,
    invulnTimer: 0,
    duoCharge: 100,
    duoFlashTimer: 0,
    coins: 0,
    rainbowCoins: 0,
    score: 0,
    defeatedCount: 0,
    brothersSaved: 0,
    totalBrothers: 2,
    lastDefeatedBy: null,
    levelTimeSec: 0,
    cameraX: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    hitstopTimer: 0,
    bossActivated: true,
    bossDefeated: false,
    portalOpen: false,
    boxes: [],
    rescuedBrothers: [],
    monsters: [],
    projectiles: [],
    collectibles: [],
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
      duration: 0.2,
      color: '#fbbf24',
    },
    kickVisual: {
      active: false,
      x: 0,
      y: 0,
      facing: 1,
      timer: 0,
      duration: 0.22,
    },
  };
}

export interface IntroTriggerCallbacks {
  onSlash?: () => void;
  onCookieShot?: () => void;
  onKick?: () => void;
  onBoxBreak?: () => void;
  onBrotherSaved?: () => void;
  onRainbowBurst?: () => void;
  onBossStomp?: () => void;
  onDuoPower?: () => void;
}

export class IntroAnimator {
  private sceneIndex = 0;
  private sceneTime = 0;
  private state: WorldState;
  private firedCues = new Set<string>();
  private callbacks: IntroTriggerCallbacks;

  constructor(callbacks: IntroTriggerCallbacks = {}) {
    this.callbacks = callbacks;
    preloadLevelBackgrounds(LEVELS.map((l) => l.backgroundUrl));
    this.state = this.buildScene(0);
  }

  public setScene(index: number) {
    const safeIdx = Math.max(0, Math.min(INTRO_SCENE_METAS.length - 1, index));
    this.sceneIndex = safeIdx;
    this.sceneTime = 0;
    this.firedCues.clear();
    this.state = this.buildScene(safeIdx);
  }

  public getState(): WorldState {
    return this.state;
  }

  private fireOnce(cue: string, fn: () => void) {
    if (this.firedCues.has(cue)) return;
    this.firedCues.add(cue);
    fn();
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed = 170) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 90,
        size: 3 + Math.random() * 4,
        color,
        alpha: 1,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        gravity: 420,
      });
    }
  }

  private buildScene(idx: number): WorldState {
    if (idx === 0) {
      const lvl = LEVELS[0]; // Bosque Susurrante
      const w = createBaseWorld(lvl);
      w.pablo.x = 120;
      w.pablito.x = 64;
      w.monsters = [
        makeMonster('intro_hongo', 'hongo', 'Hongo Saltarín', 470, lvl.groundY),
        makeMonster('intro_duende', 'duende', 'Duende Travieso', 690, lvl.groundY),
      ];
      w.collectibles = [
        { id: 'ic1', x: 320, y: lvl.groundY - 70, vx: 0, vy: 0, kind: 'coin', collected: false, bobOffset: 0, grounded: true },
        { id: 'ic2', x: 370, y: lvl.groundY - 95, vx: 0, vy: 0, kind: 'gem', collected: false, bobOffset: 1.2, grounded: true },
      ];
      return w;
    }

    if (idx === 1) {
      const lvl = LEVELS[4]; // Ciudad Futurista
      const w = createBaseWorld(lvl);
      w.cameraX = 160;
      w.pablo.x = 320;
      w.pablito.x = 250;
      w.boxes = [
        { id: 'ib1', x: 520, y: lvl.groundY, w: 46, h: 46, kind: 'brother_cage', hp: 2, hitFlash: 0, broken: false },
        { id: 'ib2', x: 585, y: lvl.groundY, w: 46, h: 46, kind: 'brother_cage', hp: 2, hitFlash: 0, broken: false },
      ];
      w.monsters = [
        makeMonster('intro_kronos', 'titan_kronos', 'MEGA-TITÁN KRONOS', 780, -140, true),
        makeMonster('intro_malakor', 'malakor', 'MALAKOR', 930, -180, true),
      ];
      w.monsters[0].onGround = false;
      w.monsters[1].onGround = false;
      return w;
    }

    if (idx === 2) {
      const lvl = LEVELS[1]; // México Mágico
      const w = createBaseWorld(lvl);
      w.cameraX = 80;
      w.pablo.x = 220;
      w.pablito.x = 155;
      w.boxes = [
        { id: 'ik1', x: 465, y: lvl.groundY, w: 46, h: 46, kind: 'brother_cage', hp: 1, hitFlash: 0, broken: false },
        { id: 'ik2', x: 645, y: lvl.groundY, w: 44, h: 44, kind: 'rainbow', hp: 1, hitFlash: 0, broken: false },
      ];
      return w;
    }

    // Scene 3: Finale at Isla Tropical portal
    const lvl = LEVELS[2];
    const w = createBaseWorld(lvl);
    w.cameraX = Math.max(0, lvl.portalX - 730);
    w.portalOpen = true;
    w.pablo.x = w.cameraX + 140;
    w.pablito.x = w.cameraX + 85;
    w.rescuedBrothers = [
      { id: 'rb_fin1', x: lvl.portalX - 130, y: lvl.groundY, vy: 0, color: '#38bdf8', facing: -1, animOffset: 0.4 },
      { id: 'rb_fin2', x: lvl.portalX - 85, y: lvl.groundY, vy: 0, color: '#a855f7', facing: -1, animOffset: 1.7 },
    ];
    return w;
  }

  public step(dt: number) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.sceneTime += safeDt;
    const t = this.sceneTime;
    const w = this.state;
    const gY = w.level.groundY;

    w.levelTimeSec += safeDt;
    if (w.shakeTimer > 0) w.shakeTimer = Math.max(0, w.shakeTimer - safeDt);
    if (w.duoFlashTimer > 0) w.duoFlashTimer = Math.max(0, w.duoFlashTimer - safeDt);
    if (w.slashVisual.active) {
      w.slashVisual.timer -= safeDt;
      if (w.slashVisual.timer <= 0) w.slashVisual.active = false;
    }
    if (w.kickVisual.active) {
      w.kickVisual.timer -= safeDt;
      if (w.kickVisual.timer <= 0) w.kickVisual.active = false;
    }

    // Update particles, projectiles, floating texts, collectibles
    for (const pt of w.particles) {
      pt.vy += pt.gravity * safeDt;
      pt.x += pt.vx * safeDt;
      pt.y += pt.vy * safeDt;
      pt.life -= safeDt;
    }
    w.particles = w.particles.filter((p) => p.life > 0);

    for (const ft of w.floatingTexts) {
      ft.y += ft.vy * safeDt;
      ft.life -= safeDt;
    }
    w.floatingTexts = w.floatingTexts.filter((f) => f.life > 0);

    for (const pr of w.projectiles) {
      pr.vy += pr.gravity * safeDt;
      pr.x += pr.vx * safeDt;
      pr.y += pr.vy * safeDt;
      pr.life -= safeDt;
    }
    w.projectiles = w.projectiles.filter((p) => p.life > 0);

    for (const col of w.collectibles) {
      if (!col.grounded) {
        col.vy += 650 * safeDt;
        col.x += col.vx * safeDt;
        col.y += col.vy * safeDt;
        if (col.y >= gY - 20) {
          col.y = gY - 20;
          col.vy = 0;
          col.vx *= 0.4;
          col.grounded = true;
        }
      }
    }

    for (const m of w.monsters) {
      m.animTime += safeDt;
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - safeDt);
    }

    // Scripted choreography per scene
    if (this.sceneIndex === 0) {
      this.stepSceneDuo(t, safeDt, gY);
    } else if (this.sceneIndex === 1) {
      this.stepSceneAmbush(t, safeDt, gY);
    } else if (this.sceneIndex === 2) {
      this.stepSceneKick(t, safeDt, gY);
    } else {
      this.stepSceneFinale(t, safeDt, gY);
    }
  }

  private stepSceneDuo(t: number, dt: number, gY: number) {
    const w = this.state;
    w.cameraX = Math.min(220, t * 42);

    // Pablo runs and leaps over obstacle, then slashes monsters
    w.pablo.vx = t < 4.5 ? 148 : 0;
    w.pablo.x += w.pablo.vx * dt;
    w.pablo.walkCycle += dt;

    if (t > 0.75 && t < 1.35) {
      const arc = Math.sin(((t - 0.75) / 0.6) * Math.PI);
      w.pablo.y = gY - arc * 105;
      w.pablo.onGround = false;
    } else {
      w.pablo.y = gY;
      w.pablo.onGround = true;
    }

    if (t > 1.1 && !w.collectibles[0].collected) {
      w.collectibles[0].collected = true;
      w.collectibles[1].collected = true;
      this.spawnParticles(w.collectibles[1].x, w.collectibles[1].y, '#22d3ee', 10);
      w.floatingTexts.push({ x: w.collectibles[1].x, y: w.collectibles[1].y - 12, vy: -38, text: '+50', color: '#67e8f9', life: 0.9, maxLife: 0.9 });
    }

    // Pablito trails and hops
    w.pablito.vx = t < 4.4 ? 145 : 0;
    w.pablito.x += w.pablito.vx * dt;
    w.pablito.walkCycle += dt;
    if (t > 1.0 && t < 1.55) {
      const arc = Math.sin(((t - 1.0) / 0.55) * Math.PI);
      w.pablito.y = gY - arc * 95;
      w.pablito.onGround = false;
    } else {
      w.pablito.y = gY;
      w.pablito.onGround = true;
    }

    // Pablo slashes first hongo
    if (t >= 2.05) {
      this.fireOnce('s0_slash1', () => {
        const sword = getSwordDef(w.equippedSwordId);
        w.pablo.attackTimer = 0.24;
        w.slashVisual = {
          active: true,
          x: w.pablo.x + 28,
          y: w.pablo.y - 26,
          facing: 1,
          timer: 0.2,
          duration: 0.2,
          color: sword.bladeColor,
        };
        const m = w.monsters[0];
        if (m && m.alive) {
          m.alive = false;
          this.spawnParticles(m.x, m.y - 18, '#fbbf24', 16, 200);
          w.floatingTexts.push({ x: m.x, y: m.y - 40, vy: -42, text: '¡ZAS!', color: '#fde047', life: 1, maxLife: 1 });
        }
        this.callbacks.onSlash?.();
      });
    }

    // Pablito fires star cookie at duende
    if (t >= 2.75) {
      this.fireOnce('s0_cookie', () => {
        w.pablito.attackTimer = 0.2;
        w.projectiles.push({
          id: w.nextProjectileId++,
          fromPlayer: true,
          kind: 'acorn',
          sourceName: 'Pablito',
          x: w.pablito.x + 18,
          y: w.pablito.y - 24,
          vx: 440,
          vy: -40,
          radius: 7,
          damage: 2,
          life: 0.65,
          gravity: 110,
          color: '#fde68a',
        });
        this.callbacks.onCookieShot?.();
      });
    }

    if (t >= 3.35) {
      this.fireOnce('s0_duende_down', () => {
        const m = w.monsters[1];
        if (m && m.alive) {
          m.alive = false;
          this.spawnParticles(m.x, m.y - 20, '#f472b6', 16, 210);
          w.floatingTexts.push({ x: m.x, y: m.y - 40, vy: -42, text: '¡+100!', color: '#f9a8d4', life: 1, maxLife: 1 });
        }
      });
    }

    if (w.pablo.attackTimer > 0) w.pablo.attackTimer -= dt;
    if (w.pablito.attackTimer > 0) w.pablito.attackTimer -= dt;
  }

  private stepSceneAmbush(t: number, _dt: number, gY: number) {
    const w = this.state;
    const kronos = w.monsters[0];
    const malakor = w.monsters[1];

    // Kronos slams down
    if (t < 1.1) {
      const p = t / 1.1;
      kronos.y = -140 + p * p * (gY + 140);
      kronos.onGround = false;
    } else {
      kronos.y = gY;
      kronos.onGround = true;
      this.fireOnce('s1_stomp', () => {
        w.shakeTimer = 0.25;
        w.shakeIntensity = 9;
        this.spawnParticles(kronos.x, gY, '#38bdf8', 22, 260);
        w.floatingTexts.push({ x: kronos.x, y: gY - 190, vy: -22, text: '¡JEFES GIGANTES!', color: '#fca5a5', life: 1.5, maxLife: 1.5 });
        this.callbacks.onBossStomp?.();
      });
    }

    // Malakor descends beside Kronos
    if (t > 0.7 && t < 1.9) {
      const p = (t - 0.7) / 1.2;
      malakor.y = -180 + (1 - Math.pow(1 - p, 2)) * (gY - 10 + 180);
    } else if (t >= 1.9) {
      malakor.y = gY - 12 + Math.sin(t * 3.5) * 8;
    }

    // Kronos fires dramatic laser bolts above heroes
    if (t >= 2.6) {
      this.fireOnce('s1_laser', () => {
        w.projectiles.push({
          id: w.nextProjectileId++,
          fromPlayer: false,
          kind: 'laser_bolt',
          sourceName: 'Mega-Titán Kronos',
          x: kronos.x - 40,
          y: gY - 92,
          vx: -380,
          vy: -20,
          radius: 7,
          damage: 1,
          life: 1.1,
          gravity: 0,
          color: '#f43f5e',
        });
      });
    }
  }

  private stepSceneKick(t: number, dt: number, gY: number) {
    const w = this.state;
    const cage = w.boxes[0];
    const rainbowBox = w.boxes[1];

    w.pablito.x = 165 + Math.min(240, t * 70);
    w.pablito.walkCycle += dt;
    w.pablito.vx = t < 3.4 ? 70 : 0;

    if (t < 1.15) {
      w.pablo.vx = 175;
      w.pablo.x += w.pablo.vx * dt;
      w.pablo.walkCycle += dt;
    } else if (t < 1.55) {
      // Flying kick!
      w.pablo.vx = 185;
      w.pablo.x += w.pablo.vx * dt;
      w.pablo.y = gY - Math.sin(((t - 1.15) / 0.4) * Math.PI) * 34;
      w.pablo.kickTimer = 0.25;
      this.fireOnce('s2_kick1', () => {
        w.kickVisual = { active: true, x: w.pablo.x + 28, y: w.pablo.y - 16, facing: 1, timer: 0.22, duration: 0.22 };
        this.callbacks.onKick?.();
      });
    } else if (t < 2.35) {
      w.pablo.y = gY;
      w.pablo.vx = 155;
      w.pablo.x += w.pablo.vx * dt;
      w.pablo.walkCycle += dt;
      w.pablo.kickTimer = 0;
    } else if (t < 2.75) {
      // Second kick on Rainbow Box!
      w.pablo.vx = 170;
      w.pablo.x += w.pablo.vx * dt;
      w.pablo.y = gY - Math.sin(((t - 2.35) / 0.4) * Math.PI) * 38;
      w.pablo.kickTimer = 0.25;
      this.fireOnce('s2_kick2', () => {
        w.kickVisual = { active: true, x: w.pablo.x + 28, y: w.pablo.y - 16, facing: 1, timer: 0.22, duration: 0.22 };
        this.callbacks.onKick?.();
      });
    } else {
      w.pablo.y = gY;
      w.pablo.vx = 0;
      w.pablo.kickTimer = 0;
    }

    if (t >= 1.38 && !cage.broken) {
      cage.broken = true;
      w.shakeTimer = 0.16;
      w.shakeIntensity = 6;
      this.spawnParticles(cage.x, gY - 22, '#38bdf8', 18, 220);
      w.rescuedBrothers.push({
        id: 'rb_intro',
        x: cage.x,
        y: gY,
        vy: 0,
        color: '#38bdf8',
        facing: -1,
        animOffset: 0,
      });
      w.floatingTexts.push({ x: cage.x, y: gY - 58, vy: -36, text: '¡HERMANO SALVADO!', color: '#7dd3fc', life: 1.4, maxLife: 1.4 });
      this.callbacks.onBrotherSaved?.();
    }

    if (t >= 2.58 && !rainbowBox.broken) {
      rainbowBox.broken = true;
      w.shakeTimer = 0.22;
      w.shakeIntensity = 8;
      this.spawnParticles(rainbowBox.x, gY - 22, '#f472b6', 24, 260);
      this.spawnParticles(rainbowBox.x, gY - 22, '#fbbf24', 18, 220);
      w.collectibles.push(
        { id: 'rc1', x: rainbowBox.x - 16, y: gY - 28, vx: -75, vy: -270, kind: 'rainbow_100', collected: false, bobOffset: 0.2, grounded: false },
        { id: 'rc2', x: rainbowBox.x + 12, y: gY - 30, vx: 65, vy: -320, kind: 'rainbow_10000', collected: false, bobOffset: 1.5, grounded: false },
        { id: 'rc3', x: rainbowBox.x + 42, y: gY - 28, vx: 110, vy: -250, kind: 'rainbow_100', collected: false, bobOffset: 2.3, grounded: false }
      );
      w.floatingTexts.push({ x: rainbowBox.x + 10, y: gY - 72, vy: -34, text: '+10,000 ARCOÍRIS!', color: '#fef08a', life: 1.6, maxLife: 1.6 });
      this.callbacks.onBoxBreak?.();
      this.callbacks.onRainbowBurst?.();
    }
  }

  private stepSceneFinale(t: number, dt: number, gY: number) {
    const w = this.state;
    const stopX = w.level.portalX - 245;

    if (w.pablo.x < stopX) {
      w.pablo.vx = 180;
      w.pablo.x += w.pablo.vx * dt;
      w.pablo.walkCycle += dt;
      w.pablito.vx = 175;
      w.pablito.x += w.pablito.vx * dt;
      w.pablito.walkCycle += dt;
    } else {
      w.pablo.vx = 0;
      w.pablito.vx = 0;
      this.fireOnce('s3_duo', () => {
        w.duoFlashTimer = 0.45;
        w.shakeTimer = 0.18;
        w.shakeIntensity = 6;
        this.spawnParticles(w.pablo.x, gY - 26, '#fde047', 24, 240);
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI * 2 * i) / 6;
          w.projectiles.push({
            id: w.nextProjectileId++,
            fromPlayer: true,
            kind: 'duo_star',
            sourceName: 'Dúo',
            x: w.pablo.x,
            y: gY - 28,
            vx: Math.cos(ang) * 210,
            vy: Math.sin(ang) * 160 - 40,
            radius: 8,
            damage: 4,
            life: 1.1,
            gravity: 0,
            color: '#fde047',
          });
        }
        w.floatingTexts.push({ x: w.pablo.x, y: gY - 76, vy: -28, text: '¡PODER DÚO!', color: '#fde047', life: 1.6, maxLife: 1.6 });
        this.callbacks.onDuoPower?.();
      });
    }
  }
}
