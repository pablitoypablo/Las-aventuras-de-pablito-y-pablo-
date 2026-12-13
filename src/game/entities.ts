import { BoxKind, CollectibleDef, HeroId, LevelDef, MonsterKind } from './types';

export interface HeroEntity {
  id: HeroId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsLeft: number;
  attackTimer: number;
  attackCooldown: number;
  kickTimer: number;
  kickCooldown: number;
  hurtFlash: number;
  squashX: number;
  squashY: number;
  walkCycle: number;
}

export interface RescuedBrother {
  id: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  facing: 1 | -1;
  animOffset: number;
}

export interface BoxEntity {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BoxKind;
  hp: number;
  hitFlash: number;
  broken: boolean;
}

export interface MonsterEntity {
  id: string;
  kind: MonsterKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  patrolMinX: number;
  patrolMaxX: number;
  isBoss: boolean;
  onGround: boolean;
  state: 'patrol' | 'windup' | 'attack' | 'recover';
  stateTimer: number;
  cooldown: number;
  hitFlash: number;
  squashX: number;
  squashY: number;
  baseY: number;
  animTime: number;
  alive: boolean;
}

export interface ProjectileEntity {
  id: number;
  fromPlayer: boolean;
  kind: 'acorn' | 'crystal' | 'fireball' | 'shockwave' | 'duo_star' | 'laser_bolt' | 'coconut';
  sourceName: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  gravity: number;
  color: string;
}

export interface CollectibleEntity {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: CollectibleDef['kind'];
  collected: boolean;
  bobOffset: number;
  grounded: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface AmbientMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

export interface WorldState {
  level: LevelDef;
  activeHeroId: HeroId;
  pablo: HeroEntity;
  pablito: HeroEntity;
  equippedSwordId: string;
  equippedPabloSkinId: string;
  equippedPablitoSkinId: string;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  duoCharge: number;
  duoFlashTimer: number;
  coins: number;
  rainbowCoins: number;
  score: number;
  defeatedCount: number;
  brothersSaved: number;
  totalBrothers: number;
  lastDefeatedBy: string | null;
  levelTimeSec: number;
  cameraX: number;
  shakeTimer: number;
  shakeIntensity: number;
  hitstopTimer: number;
  bossActivated: boolean;
  bossDefeated: boolean;
  portalOpen: boolean;
  boxes: BoxEntity[];
  rescuedBrothers: RescuedBrother[];
  monsters: MonsterEntity[];
  projectiles: ProjectileEntity[];
  collectibles: CollectibleEntity[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  ambientMotes: AmbientMote[];
  nextProjectileId: number;
  nextCollectibleId: number;
  slashVisual: {
    active: boolean;
    x: number;
    y: number;
    facing: 1 | -1;
    timer: number;
    duration: number;
    color: string;
  };
  kickVisual: {
    active: boolean;
    x: number;
    y: number;
    facing: 1 | -1;
    timer: number;
    duration: number;
  };
}
