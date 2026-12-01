import { useCallback, useRef, useState } from 'react';
import { GameStage } from './components/GameStage';
import { HudBar } from './components/HudBar';
import { PWAInstallAutoPrompts } from './components/PWAInstallUI';
import { arcadeAudio } from './game/audio';
import { DxBallEngine, POWERUP_META } from './game/engine';
import { HudSnapshot, PowerUpType } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'TITLE_MENU',
  playerMode: '1p',
  difficulty: 'classic',
  score: 0,
  p1Score: 0,
  p2Score: 0,
  highScore: 0,
  bestLevel: 1,
  level: 1,
  levelName: 'Başlangıç Dalgaları',
  lives: 3,
  remainingBricks: 42,
  totalBricks: 42,
  currentSpeed: 370,
  speedMultiplier: 1.0,
  combo: 0,
  maxCombo: 0,
  totalBroken: 0,
  levelScore: 0,
  activeEffects: [],
  nextLevelPreview: {
    level: 2,
    name: 'İkiz Kuleler',
    brickCount: 44,
    speedMultiplier: 1.1,
  },
  isNewHighScore: false,
};

const LEGEND_ITEMS: PowerUpType[] = [
  'EXPAND',
  'MULTIBALL',
  'FIREBALL',
  'LASER',
  'MAGNET',
  'SLOW',
  'LIFE',
  'SHRINK',
  'FAST',
];

export default function App() {
  const engineRef = useRef<DxBallEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState<boolean>(() => arcadeAudio.isMuted());

  const handleSyncHud = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = arcadeAudio.toggleMute();
    setMuted(next);
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#0B101B] text-slate-100 flex flex-col justify-between">
      <div className="flex-1 flex flex-col">
        <HudBar
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
        />

        <main className="mt-1 flex-1 flex flex-col justify-start sm:justify-center">
          <GameStage
            engineRef={engineRef}
            hud={hud}
            onSyncHud={handleSyncHud}
            onToggleMute={handleToggleMute}
          />
        </main>
      </div>

      {/* Desktop Reference Footer (hidden on phones so mobile fits 100% in viewport without scrolling) */}
      <footer className="hidden md:block w-full max-w-[1040px] mx-auto px-4 py-4 mt-2 border-t border-slate-800/80">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-slate-300 font-medium">Kontroller:</span>
            {hud.playerMode === '2p' ? (
              <>
                <span className="text-sky-400">O1: W, A, S, D + Boşluk</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400">
                  O2: Yön Tuşları + Enter
                </span>
                <span aria-hidden="true">·</span>
                <span>P: Duraklat</span>
              </>
            ) : (
              <>
                <span>Fare İmleci / Dokunmatik</span>
                <span aria-hidden="true">·</span>
                <span>Sol / Sağ Ok veya A / D</span>
                <span aria-hidden="true">·</span>
                <span>Boşluk / Tık: Fırlat & Lazer</span>
                <span aria-hidden="true">·</span>
                <span>P: Duraklat</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-slate-300 font-medium">Özel Tuğlalar:</span>
            <span>Gümüş (2 Vuruş)</span>
            <span aria-hidden="true">·</span>
            <span>Altın (3 Vuruş)</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-400">TNT (Alan Patlaması)</span>
            <span aria-hidden="true">·</span>
            <span>Çelik (Kırılmaz)</span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-800/50 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          <span className="text-slate-400 font-medium">Kapsüller:</span>
          {LEGEND_ITEMS.map((type) => {
            const meta = POWERUP_META[type];
            return (
              <span key={type} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-xs"
                  style={{ backgroundColor: meta.color }}
                  aria-hidden="true"
                />
                <span className="text-slate-300">{meta.title}</span>
              </span>
            );
          })}
        </div>
      </footer>

      <PWAInstallAutoPrompts />
    </div>
  );
}
