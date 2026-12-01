import { Brick, BrickKind, Difficulty, LevelBlueprint } from './types';

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 640;

const COLS = 12;
const BRICK_GAP = 6;
const MARGIN_X = 48;
const TOP_OFFSET = 64;
const BRICK_HEIGHT = 24;
const BRICK_WIDTH = Math.floor(
  (CANVAS_WIDTH - MARGIN_X * 2 - BRICK_GAP * (COLS - 1)) / COLS
);

interface PaletteEntry {
  color: string;
  highlight: string;
  shadow: string;
  points: number;
}

const COLOR_MAP: Record<string, PaletteEntry> = {
  R: {
    color: '#EF4444',
    highlight: '#FCA5A5',
    shadow: '#991B1B',
    points: 80,
  },
  O: {
    color: '#F97316',
    highlight: '#FDBA74',
    shadow: '#9A3412',
    points: 70,
  },
  Y: {
    color: '#F59E0B',
    highlight: '#FDE68A',
    shadow: '#92400E',
    points: 60,
  },
  G: {
    color: '#10B981',
    highlight: '#6EE7B7',
    shadow: '#065F46',
    points: 50,
  },
  C: {
    color: '#0EA5E9',
    highlight: '#7DD3FC',
    shadow: '#075985',
    points: 60,
  },
  B: {
    color: '#3B82F6',
    highlight: '#93C5FD',
    shadow: '#1E40AF',
    points: 70,
  },
  V: {
    color: '#8B5CF6',
    highlight: '#C4B5FD',
    shadow: '#5B21B6',
    points: 90,
  },
};

const LEVEL_TEMPLATES: Array<{ name: string; grid: string[] }> = [
  {
    name: 'Başlangıç Dalgaları',
    grid: [
      '..CCCCCCCC..',
      '.GGGGGGGGGG.',
      'YYYYYYYYYYYY',
      'OOOOOOOOOOOO',
    ],
  },
  {
    name: 'İkiz Kuleler',
    grid: [
      'RRRR....RRRR',
      'OOOO.SS.OOOO',
      'YYYY.CC.YYYY',
      'GGGG.CC.GGGG',
      'BBBB....BBBB',
      '.SS......SS.',
    ],
  },
  {
    name: 'Patlayıcı Çekirdek',
    grid: [
      'VVVVVVVVVVVV',
      'C..CCCCCC..C',
      'C.OOXOOXOO.C',
      'C.YYYYYYYY.C',
      'S..GGGGGG..S',
      '..BBBBBBBB..',
    ],
  },
  {
    name: 'Gümüş Dama',
    grid: [
      'S.C.S.C.S.C.',
      '.O.Y.O.Y.O.Y',
      'G.S.G.S.G.S.',
      '.B.X.B.X.B.V',
      'R.S.R.S.R.S.',
      '.C.O.C.O.C.O',
    ],
  },
  {
    name: 'Altın Kale',
    grid: [
      'U.GGGGGGGG.U',
      'U.SCCCCCCCS.',
      'U.Y.X..X.Y.U',
      'U.OOOOOOOO.U',
      'U.SSSSSSSS.U',
      '..RRRRRRRR..',
      '..VVVVVVVV..',
    ],
  },
  {
    name: 'Elmas Matrisi',
    grid: [
      '.....UU.....',
      '....GGGG....',
      '...SSCCSS...',
      '..OOXOOXOO..',
      '.YYYYYYYYYY.',
      'RRRRBBBBBRRR',
      '.VVVVVVVVVV.',
      '...SSSSSS...',
    ],
  },
  {
    name: 'Reaktör Çemberi',
    grid: [
      'UUUU.GG.UUUU',
      'R.SSSSSSSS.R',
      'O.C.XXXX.C.O',
      'Y.C.GGGG.C.Y',
      'B.C.GGGG.C.B',
      'V.SSSSSSSS.V',
      'CC..OOOO..CC',
    ],
  },
  {
    name: 'Kinetik Hisar',
    grid: [
      'GGGGGGGGGGGG',
      'S.OOXOOXOO.S',
      'S.CCCCCCCC.S',
      'U.VVVVVVVV.U',
      'S.RRRRRRRR.S',
      'S.YYYYYYYY.S',
      'BBBB.XX.BBBB',
      'SS..GGGG..SS',
    ],
  },
];

export function getDifficultySpeedFactor(difficulty: Difficulty): number {
  switch (difficulty) {
    case 'relax':
      return 0.85;
    case 'pro':
      return 1.18;
    case 'classic':
    default:
      return 1.0;
  }
}

export function getLevelSpeed(levelNumber: number, difficulty: Difficulty): number {
  // Base speed scales steadily every level from 370 px/s up to ~740 px/s
  const rawBase = 370 + (levelNumber - 1) * 38;
  const cappedBase = Math.min(760, rawBase);
  return Math.round(cappedBase * getDifficultySpeedFactor(difficulty));
}

function generateProceduralGrid(levelNumber: number): {
  name: string;
  grid: string[];
} {
  const rows = Math.min(9, 6 + Math.floor((levelNumber - 8) / 2));
  const chars = ['R', 'O', 'Y', 'G', 'C', 'B', 'V'];
  const grid: string[] = [];

  for (let r = 0; r < rows; r++) {
    let rowStr = '';
    for (let c = 0; c < COLS; c++) {
      // Symmetrical procedural arcade patterns
      const mirrorC = c < COLS / 2 ? c : COLS - 1 - c;
      const seed = (levelNumber * 31 + r * 17 + mirrorC * 13) % 23;
      if (seed < 3 && r > 0 && r < rows - 1) {
        rowStr += '.';
      } else if (seed === 4 && r > 1) {
        rowStr += 'X';
      } else if (seed === 5 || seed === 6) {
        rowStr += 'S';
      } else if (seed === 7 && levelNumber >= 10) {
        rowStr += 'G';
      } else if (seed === 8 && r === Math.floor(rows / 2) && (c === 0 || c === COLS - 1)) {
        rowStr += 'U';
      } else {
        rowStr += chars[(r + levelNumber + mirrorC) % chars.length];
      }
    }
    grid.push(rowStr);
  }

  return {
    name: `Sonsuz Sektör ${levelNumber - 8}`,
    grid,
  };
}

export function buildLevel(
  levelNumber: number,
  difficulty: Difficulty
): LevelBlueprint {
  const template =
    levelNumber <= LEVEL_TEMPLATES.length
      ? LEVEL_TEMPLATES[levelNumber - 1]
      : generateProceduralGrid(levelNumber);

  const bricks: Brick[] = [];
  let nextId = 1;
  let breakableCount = 0;

  template.grid.forEach((rowStr, rIdx) => {
    for (let cIdx = 0; cIdx < Math.min(rowStr.length, COLS); cIdx++) {
      const ch = rowStr[cIdx];
      if (ch === '.' || ch === ' ') continue;

      const x = MARGIN_X + cIdx * (BRICK_WIDTH + BRICK_GAP);
      const y = TOP_OFFSET + rIdx * (BRICK_HEIGHT + BRICK_GAP);

      let kind: BrickKind = 'normal';
      let hp = 1;
      let color = '#0EA5E9';
      let highlightColor = '#7DD3FC';
      let shadowColor = '#075985';
      let points = 60;

      if (ch === 'S') {
        kind = 'silver';
        hp = 2;
        color = '#94A3B8';
        highlightColor = '#E2E8F0';
        shadowColor = '#475569';
        points = 120;
      } else if (ch === 'U') {
        kind = 'steel';
        hp = 999;
        color = '#475569';
        highlightColor = '#94A3B8';
        shadowColor = '#1E293B';
        points = 0;
      } else if (ch === 'X') {
        kind = 'explosive';
        hp = 1;
        color = '#DC2626';
        highlightColor = '#FCD34D';
        shadowColor = '#7F1D1D';
        points = 150;
      } else if (ch === 'G' && levelNumber >= 5 && rIdx === 0) {
        // Level 5+ top row 'G' becomes 3-hit Gold Armor bricks on golden rows
        kind = 'gold';
        hp = 3;
        color = '#D97706';
        highlightColor = '#FDE68A';
        shadowColor = '#78350F';
        points = 180;
      } else if (COLOR_MAP[ch]) {
        const entry = COLOR_MAP[ch];
        color = entry.color;
        highlightColor = entry.highlight;
        shadowColor = entry.shadow;
        points = entry.points + (levelNumber - 1) * 10;
      }

      if (kind !== 'steel') {
        breakableCount++;
      }

      bricks.push({
        id: nextId++,
        row: rIdx,
        col: cIdx,
        x,
        y,
        width: BRICK_WIDTH,
        height: BRICK_HEIGHT,
        kind,
        hp,
        maxHp: hp,
        color,
        highlightColor,
        shadowColor,
        points,
        hitFlash: 0,
      });
    }
  });

  const baseSpeed = getLevelSpeed(levelNumber, difficulty);
  const speedRatio = Number((baseSpeed / 370).toFixed(2));

  return {
    levelNumber,
    name: template.name,
    baseSpeed,
    speedMultiplierLabel: `${speedRatio.toFixed(2)}x`,
    brickCount: breakableCount,
    bricks,
  };
}
