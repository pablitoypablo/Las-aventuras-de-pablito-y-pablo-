export type GamePhase =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_CLEAR'
  | 'GAME_OVER'
  | 'VICTORY';

export type HeroId = 'pablo' | 'pablito';

export type MusicTheme = 'forest' | 'mexico' | 'island' | 'crystal' | 'future' | 'volcano';

export type MonsterKind =
  | 'hongo'
  | 'duende'
  | 'golem'
  | 'cactus'
  | 'calavera_bandido'
  | 'charro_gigante'
  | 'cangrejo'
  | 'tiki_volador'
  | 'rey_cangrejo'
  | 'murcielago'
  | 'escarabajo'
  | 'aracnida'
  | 'dron'
  | 'ciber_bot'
  | 'titan_kronos'
  | 'igneo'
  | 'caballero'
  | 'malakor';

export type BoxKind = 'wood' | 'gold' | 'mystery' | 'rainbow' | 'brother_cage';

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'ledge' | 'bridge' | 'pillar';
}

export interface CollectibleDef {
  id: string;
  x: number;
  y: number;
  kind: 'coin' | 'gem' | 'heart' | 'rainbow_100' | 'rainbow_10000';
}

export interface BoxDef {
  id: string;
  x: number;
  y: number;
  kind: BoxKind;
}

export interface MonsterSpawnDef {
  id: string;
  kind: MonsterKind;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  isBoss?: boolean;
}

export interface HazardDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'thorns' | 'crystals' | 'lava' | 'laser';
}

export interface LevelDef {
  index: number;
  id: string;
  name: string;
  subtitle: string;
  musicTheme: MusicTheme;
  musicLabel: string;
  backgroundUrl: string;
  worldWidth: number;
  groundY: number;
  palette: {
    skyTint: string;
    fogTint: string;
    groundTop: string;
    groundEdge: string;
    groundBody: string;
    ledgeTop: string;
    ledgeBody: string;
    accent: string;
    particle: string;
  };
  portalX: number;
  bossTriggerX: number;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  boxes: BoxDef[];
  collectibles: CollectibleDef[];
  monsters: MonsterSpawnDef[];
}

export interface SwordDef {
  id: string;
  name: string;
  price: number;
  damageBonus: number;
  bladeColor: string;
  edgeColor: string;
  length: number;
  rainbow?: boolean;
}

export interface SkinDef {
  id: string;
  name: string;
  price: number;
  suitColor: string;
  shadeColor: string;
  trimColor: string;
  maskColor: string;
  emblemColor: string;
  rainbow?: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  levelIndex: number;
  levelName: string;
  levelSubtitle: string;
  musicLabel: string;
  activeHero: HeroId;
  hp: number;
  maxHp: number;
  duoCharge: number;
  coins: number;
  rainbowCoins: number;
  score: number;
  defeatedCount: number;
  brothersSaved: number;
  totalBrothers: number;
  progressPct: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  boss2Name?: string | null;
  boss2Hp?: number;
  boss2MaxHp?: number;
  rayitos?: number;
  lastDefeatedBy: string | null;
  muted: boolean;
  levelTimeSec: number;
}

export interface GameSettings {
  volume: number;
  voiceEnabled: boolean;
  targetFps: 60 | 80 | 120;
  showGamepad: boolean;
}

export interface SaveProgress {
  unlockedLevel: number;
  bestScore: number;
  rainbowCoins: number;
  ownedSwords: string[];
  equippedSword: string;
  ownedPabloSkins: string[];
  equippedPabloSkin: string;
  ownedPablitoSkins: string[];
  equippedPablitoSkin: string;
}
