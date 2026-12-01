export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export type PlayerMode = '1p' | '2p';

export type Difficulty = 'relax' | 'classic' | 'pro';

export type BrickKind = 'normal' | 'silver' | 'gold' | 'explosive' | 'steel';

export type PowerUpType =
  | 'EXPAND'
  | 'SHRINK'
  | 'MULTIBALL'
  | 'FIREBALL'
  | 'LASER'
  | 'SLOW'
  | 'FAST'
  | 'MAGNET'
  | 'LIFE';

export interface Brick {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: BrickKind;
  hp: number;
  maxHp: number;
  color: string;
  highlightColor: string;
  shadowColor: string;
  points: number;
  hitFlash: number;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  stuckToPaddle: boolean;
  stuckOwner: 1 | 2;
  lastHitBy: 1 | 2;
  paddleOffsetX: number;
  fireball: boolean;
  trail: Array<{ x: number; y: number }>;
}

export interface Paddle {
  owner: 1 | 2;
  x: number;
  y: number;
  width: number;
  baseWidth: number;
  height: number;
  vx: number;
  vy: number;
  hasLaser: boolean;
  hasMagnet: boolean;
  laserCooldown: number;
}

export interface PowerUp {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  vy: number;
  type: PowerUpType;
}

export interface LaserBolt {
  id: number;
  owner: 1 | 2;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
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

export interface ActiveEffectTimer {
  key: string;
  type: PowerUpType;
  label: string;
  owner?: 1 | 2;
  remaining: number;
  duration: number;
}

export interface LevelBlueprint {
  levelNumber: number;
  name: string;
  baseSpeed: number;
  speedMultiplierLabel: string;
  brickCount: number;
  bricks: Brick[];
}

export interface HudSnapshot {
  gameState: GameState;
  playerMode: PlayerMode;
  difficulty: Difficulty;
  score: number;
  p1Score: number;
  p2Score: number;
  highScore: number;
  bestLevel: number;
  level: number;
  levelName: string;
  lives: number;
  remainingBricks: number;
  totalBricks: number;
  currentSpeed: number;
  speedMultiplier: number;
  combo: number;
  maxCombo: number;
  totalBroken: number;
  levelScore: number;
  activeEffects: ActiveEffectTimer[];
  nextLevelPreview: {
    level: number;
    name: string;
    brickCount: number;
    speedMultiplier: number;
  };
  isNewHighScore: boolean;
}
