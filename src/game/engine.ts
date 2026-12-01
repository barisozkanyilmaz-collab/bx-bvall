import { arcadeAudio } from './audio';
import {
  buildLevel,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  getLevelSpeed,
} from './levels';
import {
  ActiveEffectTimer,
  Ball,
  Brick,
  Difficulty,
  FloatingText,
  GameState,
  HudSnapshot,
  LaserBolt,
  Paddle,
  Particle,
  PlayerMode,
  PowerUp,
  PowerUpType,
} from './types';

const STORAGE_HIGH_SCORE = 'kinetik_dx_highscore';
const STORAGE_BEST_LEVEL = 'kinetik_dx_bestlevel';

const PADDLE_DEFAULT_Y = CANVAS_HEIGHT - 44;
const PADDLE_MIN_Y = CANVAS_HEIGHT - 116;
const PADDLE_MAX_Y = CANVAS_HEIGHT - 30;

interface PowerUpMeta {
  shortLabel: string;
  title: string;
  color: string;
  borderColor: string;
  isHazard: boolean;
  duration: number;
  paddleScoped: boolean;
}

export const POWERUP_META: Record<PowerUpType, PowerUpMeta> = {
  EXPAND: {
    shortLabel: 'GENİŞ',
    title: 'Geniş Raket',
    color: '#0EA5E9',
    borderColor: '#7DD3FC',
    isHazard: false,
    duration: 14,
    paddleScoped: true,
  },
  SHRINK: {
    shortLabel: 'DAR',
    title: 'Dar Raket',
    color: '#DC2626',
    borderColor: '#FCA5A5',
    isHazard: true,
    duration: 10,
    paddleScoped: true,
  },
  MULTIBALL: {
    shortLabel: 'ÇOKLU',
    title: 'Çoklu Top (x3)',
    color: '#10B981',
    borderColor: '#6EE7B7',
    isHazard: false,
    duration: 0,
    paddleScoped: false,
  },
  FIREBALL: {
    shortLabel: 'ATEŞ',
    title: 'Ateş Topu',
    color: '#F97316',
    borderColor: '#FDBA74',
    isHazard: false,
    duration: 10,
    paddleScoped: false,
  },
  LASER: {
    shortLabel: 'LAZER',
    title: 'Lazer Topu',
    color: '#E11D48',
    borderColor: '#FDA4AF',
    isHazard: false,
    duration: 12,
    paddleScoped: true,
  },
  SLOW: {
    shortLabel: 'YAVAŞ',
    title: 'Yavaş Top',
    color: '#14B8A6',
    borderColor: '#5EEAD4',
    isHazard: false,
    duration: 11,
    paddleScoped: false,
  },
  FAST: {
    shortLabel: 'HIZLI',
    title: 'Hızlı Top',
    color: '#B91C1C',
    borderColor: '#F87171',
    isHazard: true,
    duration: 9,
    paddleScoped: false,
  },
  MAGNET: {
    shortLabel: 'TUT',
    title: 'Mıknatıslı Raket',
    color: '#6366F1',
    borderColor: '#A5B4FC',
    isHazard: false,
    duration: 15,
    paddleScoped: true,
  },
  LIFE: {
    shortLabel: '+CAN',
    title: 'Ekstra Can',
    color: '#059669',
    borderColor: '#A7F3D0',
    isHazard: false,
    duration: 0,
    paddleScoped: false,
  },
};

interface ActiveEffectRecord {
  type: PowerUpType;
  owner?: 1 | 2;
  remaining: number;
}

interface PlayerInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fireHeld: boolean;
}

export class DxBallEngine {
  public gameState: GameState = 'TITLE_MENU';
  public playerMode: PlayerMode = '1p';
  public difficulty: Difficulty = 'classic';

  public score = 0;
  public p1Score = 0;
  public p2Score = 0;
  public highScore = 0;
  public bestLevel = 1;
  public isNewHighScore = false;
  public level = 1;
  public levelName = '';
  public lives = 3;
  public combo = 0;
  public maxCombo = 0;
  public totalBroken = 0;
  public levelScore = 0;

  private bricks: Brick[] = [];
  private totalBreakableInLevel = 0;
  private balls: Ball[] = [];
  private paddles: Paddle[] = [];
  private powerUps: PowerUp[] = [];
  private lasers: LaserBolt[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];

  private effectTimers: Map<string, ActiveEffectRecord> = new Map();
  private nextEntityId = 1;

  private p1Input: PlayerInputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    fireHeld: false,
  };
  private p2Input: PlayerInputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    fireHeld: false,
  };

  private shakeTimer = 0;
  private shakeIntensity = 0;
  private levelBaseSpeed = 370;

  private onHudChange: (snapshot: HudSnapshot) => void;
  private hudSyncAccumulator = 0;

  constructor(onHudChange: (snapshot: HudSnapshot) => void) {
    this.onHudChange = onHudChange;
    this.loadPersistence();
    this.initPaddles();
    this.loadLevel(1, false);
    this.emitHud();
  }

  private getBasePaddleWidth(): number {
    if (this.playerMode === '2p') {
      return this.difficulty === 'relax' ? 116 : 104;
    }
    return this.difficulty === 'relax' ? 142 : 128;
  }

  private initPaddles(): void {
    const baseWidth = this.getBasePaddleWidth();
    if (this.playerMode === '2p') {
      this.paddles = [
        {
          owner: 1,
          x: CANVAS_WIDTH * 0.28 - baseWidth / 2,
          y: PADDLE_DEFAULT_Y,
          width: baseWidth,
          baseWidth,
          height: 16,
          vx: 0,
          vy: 0,
          hasLaser: false,
          hasMagnet: false,
          laserCooldown: 0,
        },
        {
          owner: 2,
          x: CANVAS_WIDTH * 0.72 - baseWidth / 2,
          y: PADDLE_DEFAULT_Y,
          width: baseWidth,
          baseWidth,
          height: 16,
          vx: 0,
          vy: 0,
          hasLaser: false,
          hasMagnet: false,
          laserCooldown: 0,
        },
      ];
    } else {
      this.paddles = [
        {
          owner: 1,
          x: CANVAS_WIDTH / 2 - baseWidth / 2,
          y: PADDLE_DEFAULT_Y,
          width: baseWidth,
          baseWidth,
          height: 16,
          vx: 0,
          vy: 0,
          hasLaser: false,
          hasMagnet: false,
          laserCooldown: 0,
        },
      ];
    }
  }

  private loadPersistence(): void {
    if (typeof window === 'undefined') return;
    try {
      const hs = Number(localStorage.getItem(STORAGE_HIGH_SCORE) || '0');
      const bl = Number(localStorage.getItem(STORAGE_BEST_LEVEL) || '1');
      if (!Number.isNaN(hs) && hs > 0) this.highScore = hs;
      if (!Number.isNaN(bl) && bl > 1) this.bestLevel = bl;
    } catch {
      // Ignore storage errors
    }
  }

  private savePersistence(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_HIGH_SCORE, String(this.highScore));
      localStorage.setItem(STORAGE_BEST_LEVEL, String(this.bestLevel));
    } catch {
      // Ignore storage errors
    }
  }

  public setDifficulty(diff: Difficulty): void {
    this.difficulty = diff;
    if (this.gameState === 'TITLE_MENU') {
      this.initPaddles();
      this.loadLevel(1, false);
    }
    this.emitHud();
  }

  public setPlayerMode(mode: PlayerMode): void {
    this.playerMode = mode;
    if (this.gameState === 'TITLE_MENU') {
      this.initPaddles();
      this.loadLevel(1, false);
    }
    this.emitHud();
  }

  public startNewGame(diff?: Difficulty, mode?: PlayerMode): void {
    if (diff) this.difficulty = diff;
    if (mode) this.playerMode = mode;

    this.score = 0;
    this.p1Score = 0;
    this.p2Score = 0;
    this.isNewHighScore = false;
    this.lives = 3;
    this.combo = 0;
    this.maxCombo = 0;
    this.totalBroken = 0;
    this.level = 1;
    this.initPaddles();
    this.loadLevel(1, true);
    this.gameState = 'PLAYING';
    this.emitHud();
  }

  public startNextLevel(): void {
    this.level += 1;
    if (this.level > this.bestLevel) {
      this.bestLevel = this.level;
      this.savePersistence();
    }
    this.loadLevel(this.level, true);
    this.gameState = 'PLAYING';
    this.emitHud();
  }

  public togglePause(): void {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      this.emitHud();
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.gameState = 'TITLE_MENU';
    this.initPaddles();
    this.loadLevel(1, false);
    this.emitHud();
  }

  private loadLevel(levelNum: number, resetEffects: boolean): void {
    const bp = buildLevel(levelNum, this.difficulty);
    this.level = bp.levelNumber;
    this.levelName = bp.name;
    this.levelBaseSpeed = bp.baseSpeed;
    this.bricks = bp.bricks;
    this.totalBreakableInLevel = bp.brickCount;
    this.levelScore = 0;
    this.combo = 0;

    if (resetEffects) {
      this.clearAllEffects();
    }

    this.powerUps = [];
    this.lasers = [];
    this.particles = [];
    this.floatingTexts = [];
    this.resetPaddlesAndBalls();
  }

  private clearAllEffects(): void {
    this.effectTimers.clear();
    const baseWidth = this.getBasePaddleWidth();
    for (const p of this.paddles) {
      p.baseWidth = baseWidth;
      p.width = baseWidth;
      p.hasLaser = false;
      p.hasMagnet = false;
      p.laserCooldown = 0;
    }
  }

  private resetPaddlesAndBalls(): void {
    this.initPaddles();
    const speed = this.getEffectiveBallSpeed();
    const isFire = this.effectTimers.has('FIREBALL');

    this.balls = this.paddles.map((paddle, idx) => ({
      id: this.nextEntityId++,
      x: paddle.x + paddle.width / 2,
      y: paddle.y - 9,
      vx: speed * (idx === 0 ? 0.24 : -0.24),
      vy: -speed * 0.97,
      radius: 8,
      speed,
      stuckToPaddle: true,
      stuckOwner: paddle.owner,
      lastHitBy: paddle.owner,
      paddleOffsetX: 0,
      fireball: isFire,
      trail: [],
    }));
  }

  private getEffectiveBallSpeed(): number {
    let mult = 1;
    if (this.effectTimers.has('SLOW')) mult *= 0.76;
    if (this.effectTimers.has('FAST')) mult *= 1.24;
    return Math.round(this.levelBaseSpeed * mult);
  }

  public setPlayer1Input(
    left: boolean,
    right: boolean,
    up: boolean,
    down: boolean
  ): void {
    this.p1Input.left = left;
    this.p1Input.right = right;
    this.p1Input.up = up;
    this.p1Input.down = down;
  }

  public setPlayer2Input(
    left: boolean,
    right: boolean,
    up: boolean,
    down: boolean
  ): void {
    this.p2Input.left = left;
    this.p2Input.right = right;
    this.p2Input.up = up;
    this.p2Input.down = down;
  }

  public setPlayerFireHeld(player: 1 | 2, held: boolean): void {
    const input = player === 1 ? this.p1Input : this.p2Input;
    input.fireHeld = held;
    if (held && this.gameState === 'PLAYING') {
      this.launchOrFire(player);
    }
  }

  public setPointerX(canvasX: number): void {
    if (this.gameState !== 'PLAYING' || this.playerMode !== '1p') return;
    const paddle = this.paddles[0];
    if (!paddle) return;

    const prevX = paddle.x;
    const targetX = canvasX - paddle.width / 2;
    paddle.x = Math.max(
      10,
      Math.min(CANVAS_WIDTH - paddle.width - 10, targetX)
    );
    paddle.vx = (paddle.x - prevX) * 60;
    this.syncStuckBalls(paddle);
  }

  public launchOrFire(player: 1 | 2): void {
    if (this.gameState !== 'PLAYING') return;

    const targetOwner = this.playerMode === '1p' ? 1 : player;
    const paddle = this.paddles.find((p) => p.owner === targetOwner);
    if (!paddle) return;

    let launchedAny = false;
    for (const ball of this.balls) {
      if (ball.stuckToPaddle && ball.stuckOwner === targetOwner) {
        ball.stuckToPaddle = false;
        const rel = Math.max(
          -0.85,
          Math.min(0.85, ball.paddleOffsetX / (paddle.width / 2))
        );
        const angle = rel * ((58 * Math.PI) / 180);
        const finalAngle =
          Math.abs(angle) < 0.08 ? (targetOwner === 1 ? 0.16 : -0.16) : angle;
        ball.vx = Math.sin(finalAngle) * ball.speed;
        ball.vy = -Math.cos(finalAngle) * ball.speed;
        ball.lastHitBy = targetOwner;
        launchedAny = true;
      }
    }

    if (launchedAny) {
      arcadeAudio.playPaddleHit();
      return;
    }

    if (paddle.hasLaser && paddle.laserCooldown <= 0) {
      this.fireLasers(paddle);
    }
  }

  private fireLasers(paddle: Paddle): void {
    paddle.laserCooldown = 0.26;
    this.lasers.push(
      {
        id: this.nextEntityId++,
        owner: paddle.owner,
        x: paddle.x + 10,
        y: paddle.y - 10,
        vy: -780,
        width: 4,
        height: 16,
      },
      {
        id: this.nextEntityId++,
        owner: paddle.owner,
        x: paddle.x + paddle.width - 14,
        y: paddle.y - 10,
        vy: -780,
        width: 4,
        height: 16,
      }
    );
    arcadeAudio.playLaser();
  }

  private syncStuckBalls(paddle: Paddle): void {
    const center = paddle.x + paddle.width / 2;
    for (const ball of this.balls) {
      if (ball.stuckToPaddle && ball.stuckOwner === paddle.owner) {
        ball.x = center + ball.paddleOffsetX;
        ball.y = paddle.y - ball.radius - 1;
      }
    }
  }

  public update(rawDt: number): void {
    const dt = Math.min(rawDt, 0.04);

    if (this.gameState !== 'PLAYING') {
      return;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Update paddles
    const kbSpeedX = 740;
    const kbSpeedY = 380;

    if (this.playerMode === '1p') {
      const paddle = this.paddles[0];
      if (paddle) {
        const moveLeft = this.p1Input.left || this.p2Input.left;
        const moveRight = this.p1Input.right || this.p2Input.right;
        if (moveLeft || moveRight) {
          const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
          const prevX = paddle.x;
          paddle.x = Math.max(
            10,
            Math.min(
              CANVAS_WIDTH - paddle.width - 10,
              paddle.x + dir * kbSpeedX * dt
            )
          );
          paddle.vx = (paddle.x - prevX) / Math.max(dt, 0.001);
          this.syncStuckBalls(paddle);
        } else {
          paddle.vx *= 0.8;
        }
        paddle.vy = 0;

        if (paddle.laserCooldown > 0) {
          paddle.laserCooldown = Math.max(0, paddle.laserCooldown - dt);
        }
        if (
          (this.p1Input.fireHeld || this.p2Input.fireHeld) &&
          paddle.hasLaser &&
          paddle.laserCooldown <= 0
        ) {
          this.fireLasers(paddle);
        }
      }
    } else {
      for (const paddle of this.paddles) {
        const input = paddle.owner === 1 ? this.p1Input : this.p2Input;
        const dirX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const dirY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

        if (dirX !== 0 || dirY !== 0) {
          const prevX = paddle.x;
          const prevY = paddle.y;
          paddle.x = Math.max(
            10,
            Math.min(
              CANVAS_WIDTH - paddle.width - 10,
              paddle.x + dirX * kbSpeedX * dt
            )
          );
          paddle.y = Math.max(
            PADDLE_MIN_Y,
            Math.min(PADDLE_MAX_Y, paddle.y + dirY * kbSpeedY * dt)
          );
          paddle.vx = (paddle.x - prevX) / Math.max(dt, 0.001);
          paddle.vy = (paddle.y - prevY) / Math.max(dt, 0.001);
          this.syncStuckBalls(paddle);
        } else {
          paddle.vx *= 0.8;
          paddle.vy *= 0.8;
        }

        if (paddle.laserCooldown > 0) {
          paddle.laserCooldown = Math.max(0, paddle.laserCooldown - dt);
        }
        if (
          input.fireHeld &&
          paddle.hasLaser &&
          paddle.laserCooldown <= 0
        ) {
          this.fireLasers(paddle);
        }
      }
    }

    this.updateEffectTimers(dt);

    // Sub-stepped ball movement for tunneling-free physics
    const maxBallSpeed = this.balls.reduce(
      (max, b) => Math.max(max, b.speed),
      this.levelBaseSpeed
    );
    const maxTravel = maxBallSpeed * dt;
    const subSteps = Math.max(1, Math.ceil(maxTravel / 4.5));
    const subDt = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      this.stepBalls(subDt);
      if (this.gameState !== 'PLAYING') break;
    }

    for (const ball of this.balls) {
      if (!ball.stuckToPaddle) {
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 9) {
          ball.trail.shift();
        }
      } else {
        ball.trail = [];
      }
    }

    this.updatePowerUps(dt);
    this.updateLasers(dt);

    for (const brick of this.bricks) {
      if (brick.hitFlash > 0) {
        brick.hitFlash = Math.max(0, brick.hitFlash - dt * 5);
      }
    }

    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (
      this.getRemainingBreakableCount() === 0 &&
      this.gameState === 'PLAYING'
    ) {
      this.handleLevelClear();
      return;
    }

    this.hudSyncAccumulator += dt;
    if (this.hudSyncAccumulator >= 0.1) {
      this.hudSyncAccumulator = 0;
      this.emitHud();
    }
  }

  private updateEffectTimers(dt: number): void {
    let changed = false;
    for (const [key, rec] of this.effectTimers.entries()) {
      rec.remaining -= dt;
      if (rec.remaining <= 0) {
        this.effectTimers.delete(key);
        this.onEffectExpired(rec);
        changed = true;
      }
    }
    if (changed) {
      this.recomputePaddleAndBallModifiers();
      this.emitHud();
    }
  }

  private onEffectExpired(rec: ActiveEffectRecord): void {
    if (rec.type === 'LASER' && rec.owner) {
      const paddle = this.paddles.find((p) => p.owner === rec.owner);
      if (paddle) paddle.hasLaser = false;
    } else if (rec.type === 'MAGNET' && rec.owner) {
      const paddle = this.paddles.find((p) => p.owner === rec.owner);
      if (paddle) paddle.hasMagnet = false;
      for (const ball of this.balls) {
        if (ball.stuckToPaddle && ball.stuckOwner === rec.owner) {
          ball.stuckToPaddle = false;
          ball.vy = -Math.abs(ball.speed * 0.94);
        }
      }
    }
  }

  private recomputePaddleAndBallModifiers(): void {
    for (const paddle of this.paddles) {
      const center = paddle.x + paddle.width / 2;
      let widthMult = 1;
      if (this.effectTimers.has(`EXPAND_${paddle.owner}`)) widthMult *= 1.45;
      if (this.effectTimers.has(`SHRINK_${paddle.owner}`)) widthMult *= 0.68;

      paddle.width = Math.round(paddle.baseWidth * widthMult);
      paddle.x = Math.max(
        10,
        Math.min(
          CANVAS_WIDTH - paddle.width - 10,
          center - paddle.width / 2
        )
      );
    }

    const effectiveSpeed = this.getEffectiveBallSpeed();
    const isFire = this.effectTimers.has('FIREBALL');
    for (const ball of this.balls) {
      ball.fireball = isFire;
      ball.speed = effectiveSpeed;
      const mag = Math.hypot(ball.vx, ball.vy);
      if (mag > 0.001) {
        ball.vx = (ball.vx / mag) * effectiveSpeed;
        ball.vy = (ball.vy / mag) * effectiveSpeed;
      }
    }
  }

  private stepBalls(dt: number): void {
    const survivingBalls: Ball[] = [];

    for (const ball of this.balls) {
      if (ball.stuckToPaddle) {
        survivingBalls.push(ball);
        continue;
      }

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      // Left / Right wall bounce
      if (ball.x - ball.radius <= 8) {
        ball.x = 8 + ball.radius;
        ball.vx = Math.abs(ball.vx);
        this.enforceMinVertical(ball);
        arcadeAudio.playWallHit();
      } else if (ball.x + ball.radius >= CANVAS_WIDTH - 8) {
        ball.x = CANVAS_WIDTH - 8 - ball.radius;
        ball.vx = -Math.abs(ball.vx);
        this.enforceMinVertical(ball);
        arcadeAudio.playWallHit();
      }

      // Top wall bounce
      if (ball.y - ball.radius <= 8) {
        ball.y = 8 + ball.radius;
        ball.vy = Math.abs(ball.vy);
        this.enforceMinVertical(ball);
        arcadeAudio.playWallHit();
      }

      // Paddle collisions
      for (const paddle of this.paddles) {
        if (
          ball.vy > 0 &&
          ball.y + ball.radius >= paddle.y &&
          ball.y - ball.radius <= paddle.y + paddle.height &&
          ball.x + ball.radius >= paddle.x &&
          ball.x - ball.radius <= paddle.x + paddle.width
        ) {
          const paddleCenter = paddle.x + paddle.width / 2;
          const rel = Math.max(
            -1,
            Math.min(1, (ball.x - paddleCenter) / (paddle.width / 2))
          );

          this.combo = 0;
          ball.lastHitBy = paddle.owner;

          if (paddle.hasMagnet) {
            ball.stuckToPaddle = true;
            ball.stuckOwner = paddle.owner;
            ball.paddleOffsetX = ball.x - paddleCenter;
            ball.y = paddle.y - ball.radius - 1;
            arcadeAudio.playPaddleHit();
          } else {
            const maxAngle = (66 * Math.PI) / 180;
            const angle = rel * maxAngle;
            let nvx = Math.sin(angle) * ball.speed + paddle.vx * 0.1;
            let nvy = -Math.cos(angle) * ball.speed;
            const mag = Math.hypot(nvx, nvy);
            nvx = (nvx / mag) * ball.speed;
            nvy = (nvy / mag) * ball.speed;

            ball.vx = nvx;
            ball.vy = nvy;
            ball.y = paddle.y - ball.radius - 0.5;
            this.enforceMinVertical(ball);
            this.spawnSparks(
              ball.x,
              paddle.y,
              paddle.owner === 1 ? '#7DD3FC' : '#6EE7B7',
              6
            );
            arcadeAudio.playPaddleHit();
          }
          break;
        }
      }

      this.handleBallBrickCollisions(ball);

      if (ball.y - ball.radius <= CANVAS_HEIGHT + 12) {
        survivingBalls.push(ball);
      }
    }

    this.balls = survivingBalls;

    if (this.balls.length === 0) {
      this.handleLifeLost();
    }
  }

  private enforceMinVertical(ball: Ball): void {
    const minVy = ball.speed * 0.2;
    if (Math.abs(ball.vy) < minVy) {
      const signY = ball.vy >= 0 ? 1 : -1;
      const signX = ball.vx >= 0 ? 1 : -1;
      ball.vy = signY * minVy;
      ball.vx =
        signX * Math.sqrt(Math.max(1, ball.speed * ball.speed - minVy * minVy));
    }
  }

  private handleBallBrickCollisions(ball: Ball): void {
    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const brick = this.bricks[i];
      const closestX = Math.max(
        brick.x,
        Math.min(ball.x, brick.x + brick.width)
      );
      const closestY = Math.max(
        brick.y,
        Math.min(ball.y, brick.y + brick.height)
      );
      const dx = ball.x - closestX;
      const dy = ball.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq <= ball.radius * ball.radius) {
        const shouldBounce = !ball.fireball || brick.kind === 'steel';

        if (shouldBounce) {
          const overlapLeft = ball.x + ball.radius - brick.x;
          const overlapRight = brick.x + brick.width - (ball.x - ball.radius);
          const overlapTop = ball.y + ball.radius - brick.y;
          const overlapBottom =
            brick.y + brick.height - (ball.y - ball.radius);
          const minOverlapX = Math.min(overlapLeft, overlapRight);
          const minOverlapY = Math.min(overlapTop, overlapBottom);

          if (minOverlapX < minOverlapY) {
            ball.vx =
              overlapLeft < overlapRight
                ? -Math.abs(ball.vx)
                : Math.abs(ball.vx);
          } else {
            ball.vy =
              overlapTop < overlapBottom
                ? -Math.abs(ball.vy)
                : Math.abs(ball.vy);
          }
          this.enforceMinVertical(ball);
        }

        this.damageBrick(brick, i, ball.fireball, ball.lastHitBy);

        if (shouldBounce) {
          break;
        }
      }
    }
  }

  private damageBrick(
    brick: Brick,
    index: number,
    isFireball: boolean,
    owner: 1 | 2
  ): void {
    if (brick.kind === 'steel') {
      brick.hitFlash = 1;
      this.spawnSparks(
        brick.x + brick.width / 2,
        brick.y + brick.height / 2,
        '#CBD5E1',
        5
      );
      arcadeAudio.playSteelClink();
      return;
    }

    const damage = isFireball ? 2 : 1;
    brick.hp -= damage;
    brick.hitFlash = 1;

    if (brick.hp > 0) {
      this.spawnSparks(
        brick.x + brick.width / 2,
        brick.y + brick.height / 2,
        brick.highlightColor,
        6
      );
      arcadeAudio.playBrickArmorHit();
      return;
    }

    this.destroyBrickAt(index, owner);
  }

  private destroyBrickAt(index: number, owner: 1 | 2): void {
    const brick = this.bricks[index];
    if (!brick) return;

    this.bricks.splice(index, 1);
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.totalBroken += 1;

    const multiplier = Math.min(5, 1 + Math.floor((this.combo - 1) / 3));
    const gained = brick.points * multiplier;
    this.addScore(gained, owner);

    const cx = brick.x + brick.width / 2;
    const cy = brick.y + brick.height / 2;

    this.spawnSparks(cx, cy, brick.color, 12);
    const popupColor =
      this.playerMode === '2p'
        ? owner === 1
          ? '#7DD3FC'
          : '#6EE7B7'
        : multiplier > 1
        ? '#FCD34D'
        : '#F8FAFC';

    this.spawnFloatingText(
      cx,
      cy,
      multiplier > 1 ? `+${gained} (${multiplier}x)` : `+${gained}`,
      popupColor
    );

    if (brick.kind === 'explosive') {
      arcadeAudio.playExplosion();
      this.triggerShake(0.24, 7);
      this.detonateAround(cx, cy, brick.width * 1.65, owner);
    } else {
      arcadeAudio.playBrickBreak(this.combo);
      this.maybeDropPowerUp(cx, cy);
    }

    this.emitHud();
  }

  private detonateAround(
    cx: number,
    cy: number,
    radius: number,
    owner: 1 | 2
  ): void {
    this.spawnSparks(cx, cy, '#F97316', 22);

    const affected: Brick[] = [];
    for (const b of this.bricks) {
      const bx = b.x + b.width / 2;
      const by = b.y + b.height / 2;
      if (Math.hypot(bx - cx, by - cy) <= radius) {
        affected.push(b);
      }
    }

    for (const target of affected) {
      const idx = this.bricks.indexOf(target);
      if (idx === -1) continue;
      if (target.kind === 'steel') {
        this.bricks.splice(idx, 1);
        this.spawnSparks(
          target.x + target.width / 2,
          target.y + target.height / 2,
          '#94A3B8',
          10
        );
      } else {
        target.hp -= 2;
        if (target.hp <= 0) {
          this.destroyBrickAt(idx, owner);
        } else {
          target.hitFlash = 1;
        }
      }
    }
  }

  private maybeDropPowerUp(x: number, y: number): void {
    if (Math.random() > 0.24) return;

    const pool: Array<{ type: PowerUpType; weight: number }> = [
      { type: 'EXPAND', weight: 18 },
      { type: 'MULTIBALL', weight: 16 },
      { type: 'LASER', weight: 13 },
      { type: 'FIREBALL', weight: 12 },
      { type: 'MAGNET', weight: 11 },
      { type: 'SLOW', weight: 11 },
      { type: 'SHRINK', weight: 8 },
      { type: 'FAST', weight: 7 },
      { type: 'LIFE', weight: 4 },
    ];

    const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalWeight;
    let chosen: PowerUpType = 'EXPAND';
    for (const item of pool) {
      roll -= item.weight;
      if (roll <= 0) {
        chosen = item.type;
        break;
      }
    }

    this.powerUps.push({
      id: this.nextEntityId++,
      x: x - 26,
      y: y - 10,
      width: 52,
      height: 20,
      vy: 155,
      type: chosen,
    });
  }

  private updatePowerUps(dt: number): void {
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      p.y += p.vy * dt;

      let caughtBy: Paddle | null = null;
      for (const paddle of this.paddles) {
        if (
          p.x + p.width >= paddle.x &&
          p.x <= paddle.x + paddle.width &&
          p.y + p.height >= paddle.y &&
          p.y <= paddle.y + paddle.height
        ) {
          caughtBy = paddle;
          break;
        }
      }

      if (caughtBy) {
        this.applyPowerUp(p.type, caughtBy);
        this.powerUps.splice(i, 1);
        continue;
      }

      if (p.y > CANVAS_HEIGHT + 24) {
        this.powerUps.splice(i, 1);
      }
    }
  }

  private applyPowerUp(type: PowerUpType, paddle: Paddle): void {
    const meta = POWERUP_META[type];
    arcadeAudio.playPowerUp(meta.isHazard);
    this.addScore(meta.isHazard ? 50 : 100, paddle.owner);

    const prefix = this.playerMode === '2p' && meta.paddleScoped ? `O${paddle.owner} ` : '';
    this.spawnFloatingText(
      paddle.x + paddle.width / 2,
      paddle.y - 16,
      `${prefix}${meta.title}`,
      meta.borderColor
    );

    if (type === 'LIFE') {
      this.lives = Math.min(6, this.lives + 1);
      this.emitHud();
      return;
    }

    if (type === 'MULTIBALL') {
      const source = this.balls[0];
      if (source) {
        source.stuckToPaddle = false;
        const angles = [-0.48, 0.48];
        for (const a of angles) {
          if (this.balls.length >= 6) break;
          const speed = source.speed;
          this.balls.push({
            id: this.nextEntityId++,
            x: source.x,
            y: source.y,
            vx: Math.sin(a) * speed,
            vy: -Math.cos(a) * speed,
            radius: source.radius,
            speed,
            stuckToPaddle: false,
            stuckOwner: paddle.owner,
            lastHitBy: paddle.owner,
            paddleOffsetX: 0,
            fireball: source.fireball,
            trail: [],
          });
        }
      }
      this.emitHud();
      return;
    }

    if (meta.paddleScoped) {
      if (type === 'EXPAND') {
        this.effectTimers.delete(`SHRINK_${paddle.owner}`);
      } else if (type === 'SHRINK') {
        this.effectTimers.delete(`EXPAND_${paddle.owner}`);
      }

      this.effectTimers.set(`${type}_${paddle.owner}`, {
        type,
        owner: paddle.owner,
        remaining: meta.duration,
      });

      if (type === 'LASER') paddle.hasLaser = true;
      if (type === 'MAGNET') paddle.hasMagnet = true;
    } else {
      if (type === 'SLOW') this.effectTimers.delete('FAST');
      if (type === 'FAST') this.effectTimers.delete('SLOW');

      this.effectTimers.set(type, {
        type,
        remaining: meta.duration,
      });
    }

    this.recomputePaddleAndBallModifiers();
    this.emitHud();
  }

  private updateLasers(dt: number): void {
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const bolt = this.lasers[i];
      bolt.y += bolt.vy * dt;

      if (bolt.y + bolt.height < 8) {
        this.lasers.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let bIdx = this.bricks.length - 1; bIdx >= 0; bIdx--) {
        const brick = this.bricks[bIdx];
        if (
          bolt.x + bolt.width >= brick.x &&
          bolt.x <= brick.x + brick.width &&
          bolt.y <= brick.y + brick.height &&
          bolt.y + bolt.height >= brick.y
        ) {
          this.damageBrick(brick, bIdx, false, bolt.owner);
          hit = true;
          break;
        }
      }

      if (hit) {
        this.lasers.splice(i, 1);
      }
    }
  }

  private handleLifeLost(): void {
    this.lives -= 1;
    this.combo = 0;
    this.clearAllEffects();
    this.powerUps = [];
    this.lasers = [];
    this.triggerShake(0.22, 6);
    arcadeAudio.playLifeLost();

    if (this.lives <= 0) {
      this.gameState = 'GAME_OVER';
      this.emitHud();
      return;
    }

    this.resetPaddlesAndBalls();
    this.emitHud();
  }

  private handleLevelClear(): void {
    arcadeAudio.playLevelClear();
    const livesBonus = this.lives * 250;
    this.addScore(livesBonus, 1, true);
    this.gameState = 'ROUND_SUMMARY';
    this.emitHud();
  }

  private addScore(points: number, owner: 1 | 2, teamBonus = false): void {
    this.score += points;
    this.levelScore += points;
    if (!teamBonus) {
      if (owner === 1) {
        this.p1Score += points;
      } else {
        this.p2Score += points;
      }
    }
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewHighScore = true;
      this.savePersistence();
    }
  }

  private triggerShake(duration: number, intensity: number): void {
    this.shakeTimer = duration;
    this.shakeIntensity = intensity;
  }

  private spawnSparks(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 210;
      const maxLife = 0.28 + Math.random() * 0.25;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3,
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
      });
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string
  ): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private getRemainingBreakableCount(): number {
    let count = 0;
    for (const b of this.bricks) {
      if (b.kind !== 'steel') count++;
    }
    return count;
  }

  public getHudSnapshot(): HudSnapshot {
    const activeEffects: ActiveEffectTimer[] = [];
    for (const [key, rec] of this.effectTimers.entries()) {
      const meta = POWERUP_META[rec.type];
      const prefix =
        this.playerMode === '2p' && rec.owner ? `O${rec.owner} · ` : '';
      activeEffects.push({
        key,
        type: rec.type,
        label: `${prefix}${meta.title}`,
        owner: rec.owner,
        remaining: rec.remaining,
        duration: meta.duration,
      });
    }

    const nextBp = buildLevel(this.level + 1, this.difficulty);
    const currentSpeed = this.getEffectiveBallSpeed();
    const speedMultiplier = Number((currentSpeed / 370).toFixed(2));
    const nextSpeedMultiplier = Number(
      (getLevelSpeed(this.level + 1, this.difficulty) / 370).toFixed(2)
    );

    return {
      gameState: this.gameState,
      playerMode: this.playerMode,
      difficulty: this.difficulty,
      score: this.score,
      p1Score: this.p1Score,
      p2Score: this.p2Score,
      highScore: this.highScore,
      bestLevel: this.bestLevel,
      level: this.level,
      levelName: this.levelName,
      lives: this.lives,
      remainingBricks: this.getRemainingBreakableCount(),
      totalBricks: this.totalBreakableInLevel,
      currentSpeed,
      speedMultiplier,
      combo: this.combo,
      maxCombo: this.maxCombo,
      totalBroken: this.totalBroken,
      levelScore: this.levelScore,
      activeEffects,
      nextLevelPreview: {
        level: nextBp.levelNumber,
        name: nextBp.name,
        brickCount: nextBp.brickCount,
        speedMultiplier: nextSpeedMultiplier,
      },
      isNewHighScore: this.isNewHighScore,
    };
  }

  private emitHud(): void {
    this.onHudChange(this.getHudSnapshot());
  }

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    if (this.shakeTimer > 0) {
      const dx = (Math.random() * 2 - 1) * this.shakeIntensity;
      const dy = (Math.random() * 2 - 1) * this.shakeIntensity;
      ctx.translate(dx, dy);
    }

    // 1. Arena background
    ctx.fillStyle = '#0D1322';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle geometric grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 48; x < CANVAS_WIDTH; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 8);
      ctx.lineTo(x, CANVAS_HEIGHT - 8);
      ctx.stroke();
    }
    for (let y = 48; y < CANVAS_HEIGHT; y += 48) {
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(CANVAS_WIDTH - 8, y);
      ctx.stroke();
    }

    // Subtle vertical maneuver lane boundary for 2P mode
    if (this.playerMode === '2p') {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.beginPath();
      ctx.moveTo(10, PADDLE_MIN_Y - 6);
      ctx.lineTo(CANVAS_WIDTH - 10, PADDLE_MIN_Y - 6);
      ctx.stroke();
      ctx.restore();
    }

    // Metallic arena border
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 8);
    ctx.fillRect(0, 0, 8, CANVAS_HEIGHT);
    ctx.fillRect(CANVAS_WIDTH - 8, 0, 8, CANVAS_HEIGHT);
    ctx.fillStyle = '#475569';
    ctx.fillRect(8, 7, CANVAS_WIDTH - 16, 1);
    ctx.fillRect(7, 8, 1, CANVAS_HEIGHT - 8);
    ctx.fillRect(CANVAS_WIDTH - 8, 8, 1, CANVAS_HEIGHT - 8);

    // 2. Bricks
    for (const brick of this.bricks) {
      this.drawBrick(ctx, brick);
    }

    // 3. Power-ups
    for (const p of this.powerUps) {
      this.drawPowerUp(ctx, p);
    }

    // 4. Lasers
    for (const bolt of this.lasers) {
      ctx.fillStyle = bolt.owner === 1 ? '#FB7185' : '#34D399';
      ctx.fillRect(bolt.x, bolt.y, bolt.width, bolt.height);
      ctx.fillStyle = '#FFF1F2';
      ctx.fillRect(bolt.x + 1, bolt.y + 2, bolt.width - 2, bolt.height - 4);
    }

    // 5. Paddles
    for (const paddle of this.paddles) {
      this.drawPaddle(ctx, paddle);
    }

    // 6. Balls
    for (const ball of this.balls) {
      this.drawBall(ctx, ball);
    }

    // 7. Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = pt.alpha;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 8. Floating texts
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // Launch prompt when balls are stuck on paddle
    if (
      this.gameState === 'PLAYING' &&
      this.balls.some((b) => b.stuckToPaddle)
    ) {
      ctx.font = '500 13px "DM Sans", sans-serif';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.textAlign = 'center';
      const prompt =
        this.playerMode === '2p'
          ? 'O1 (W,A,S,D): Boşluk ile fırlat · O2 (Yön Tuşları): Enter ile fırlat'
          : 'Topu fırlatmak için Tıklayın veya Boşluk (Space) tuşuna basın';
      ctx.fillText(prompt, CANVAS_WIDTH / 2, PADDLE_MIN_Y - 18);
    }

    ctx.restore();
  }

  private drawBrick(ctx: CanvasRenderingContext2D, brick: Brick): void {
    const { x, y, width: w, height: h } = brick;

    ctx.fillStyle = brick.hitFlash > 0.2 ? '#FFFFFF' : brick.color;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = brick.highlightColor;
    ctx.fillRect(x, y, w, 3);
    ctx.fillRect(x, y, 3, h);

    ctx.fillStyle = brick.shadowColor;
    ctx.fillRect(x, y + h - 3, w, 3);
    ctx.fillRect(x + w - 3, y, 3, h);

    if (brick.kind === 'steel') {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(x + 5, y + 5, 3, 3);
      ctx.fillRect(x + w - 8, y + 5, 3, 3);
      ctx.fillRect(x + 5, y + h - 8, 3, 3);
      ctx.fillRect(x + w - 8, y + h - 8, 3, 3);
    } else if (brick.kind === 'explosive') {
      ctx.fillStyle = '#FEF08A';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', x + w / 2, y + h / 2 + 1);
      ctx.textBaseline = 'alphabetic';
    } else if (
      (brick.kind === 'silver' || brick.kind === 'gold') &&
      brick.hp < brick.maxHp
    ) {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.28, y + 3);
      ctx.lineTo(x + w * 0.45, y + h * 0.55);
      ctx.lineTo(x + w * 0.68, y + h - 3);
      if (brick.maxHp === 3 && brick.hp === 1) {
        ctx.moveTo(x + w * 0.65, y + 3);
        ctx.lineTo(x + w * 0.45, y + h * 0.55);
      }
      ctx.stroke();
    }
  }

  private drawPaddle(ctx: CanvasRenderingContext2D, paddle: Paddle): void {
    const { x, y, width: w, height: h, owner } = paddle;
    const r = 7;

    if (paddle.hasLaser) {
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(x + 10, y - 6, 5, 7);
      ctx.fillRect(x + w - 15, y - 6, 5, 7);
      ctx.fillStyle = '#FFE4E6';
      ctx.fillRect(x + 11, y - 7, 3, 3);
      ctx.fillRect(x + w - 14, y - 7, 3, 3);
    }

    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (owner === 1) {
      grad.addColorStop(0, '#E2E8F0');
      grad.addColorStop(0.45, '#94A3B8');
      grad.addColorStop(1, '#334155');
    } else {
      grad.addColorStop(0, '#D1FAE5');
      grad.addColorStop(0.45, '#6EE7B7');
      grad.addColorStop(1, '#065F46');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // End caps
    const capColor = paddle.hasLaser
      ? '#E11D48'
      : paddle.hasMagnet
      ? '#6366F1'
      : owner === 1
      ? '#F59E0B'
      : '#10B981';

    ctx.fillStyle = capColor;
    ctx.beginPath();
    ctx.roundRect(x, y, 16, h, [r, 2, 2, r]);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x + w - 16, y, 16, h, [2, r, r, 2]);
    ctx.fill();

    // Center bar or player indicator in 2P mode
    if (this.playerMode === '2p') {
      ctx.fillStyle = owner === 1 ? '#0F172A' : '#022C22';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`O${owner}`, x + w / 2, y + h / 2 + 0.5);
      ctx.textBaseline = 'alphabetic';
    } else {
      ctx.fillStyle = paddle.hasMagnet ? '#A5B4FC' : '#38BDF8';
      ctx.fillRect(x + w / 2 - 18, y + h / 2 - 1.5, 36, 3);
    }
  }

  private drawBall(ctx: CanvasRenderingContext2D, ball: Ball): void {
    const trailColor = ball.fireball
      ? '#F97316'
      : this.playerMode === '2p' && ball.lastHitBy === 2
      ? '#10B981'
      : '#38BDF8';

    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const frac = (i + 1) / (ball.trail.length + 1);
      ctx.globalAlpha = frac * 0.35;
      ctx.fillStyle = trailColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, ball.radius * frac * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    if (ball.fireball) {
      const g = ctx.createRadialGradient(
        ball.x - 2,
        ball.y - 2,
        1,
        ball.x,
        ball.y,
        ball.radius
      );
      g.addColorStop(0, '#FEF08A');
      g.addColorStop(0.5, '#F97316');
      g.addColorStop(1, '#DC2626');
      ctx.fillStyle = g;
    } else {
      const g = ctx.createRadialGradient(
        ball.x - 2.5,
        ball.y - 2.5,
        1,
        ball.x,
        ball.y,
        ball.radius
      );
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.55,
        this.playerMode === '2p' && ball.lastHitBy === 2 ? '#A7F3D0' : '#E2E8F0'
      );
      g.addColorStop(
        1,
        this.playerMode === '2p' && ball.lastHitBy === 2 ? '#059669' : '#64748B'
      );
      ctx.fillStyle = g;
    }
    ctx.fill();
  }

  private drawPowerUp(ctx: CanvasRenderingContext2D, p: PowerUp): void {
    const meta = POWERUP_META[p.type];
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.width, p.height, 4);
    ctx.fillStyle = meta.color;
    ctx.fill();

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = meta.borderColor;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meta.shortLabel, p.x + p.width / 2, p.y + p.height / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';
  }
}
