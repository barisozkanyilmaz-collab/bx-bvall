import { Heart, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { PWAInstallHeaderButton } from './PWAInstallUI';

interface HudBarProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

export function HudBar({
  hud,
  muted,
  onToggleMute,
  onTogglePause,
}: HudBarProps) {
  const canPause =
    hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED';

  return (
    <header className="w-full max-w-[1040px] mx-auto px-4 pt-3 pb-2">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-3">
        {/* Zone 1: Brand Title */}
        <div className="flex items-baseline gap-3 shrink-0">
          <h1 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap">
            Kinetik DX
          </h1>
          <span className="hidden sm:inline text-xs text-slate-400 whitespace-nowrap">
            Seviye {hud.level} · {hud.levelName}
          </span>
        </div>

        {/* Zone 2: Core Telemetry Metrics (Unboxed, Tabular Numerals) */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs">
          {hud.playerMode === '2p' ? (
            <>
              <div className="flex flex-col">
                <span className="text-sky-400">O1 Skor</span>
                <span className="font-mono tabular-nums text-sm font-bold text-slate-100">
                  {hud.p1Score.toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-emerald-400">O2 Skor</span>
                <span className="font-mono tabular-nums text-sm font-bold text-slate-100">
                  {hud.p2Score.toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-slate-400">Toplam</span>
                <span className="font-mono tabular-nums text-sm font-bold text-amber-400">
                  {hud.score.toLocaleString('tr-TR')}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col">
                <span className="text-slate-400">Skor</span>
                <span className="font-mono tabular-nums text-sm font-bold text-amber-400">
                  {hud.score.toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-slate-400">Rekor</span>
                <span className="font-mono tabular-nums text-sm font-bold text-slate-200">
                  {hud.highScore.toLocaleString('tr-TR')}
                </span>
              </div>
            </>
          )}

          <div className="flex flex-col">
            <span className="text-slate-400">Tuğla</span>
            <span className="font-mono tabular-nums text-sm font-bold text-slate-200">
              {hud.remainingBricks}/{hud.totalBricks}
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-slate-400">Hız</span>
            <span className="font-mono tabular-nums text-sm font-bold text-sky-400">
              {hud.speedMultiplier.toFixed(2)}x
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-slate-400">Can</span>
            <div
              className="flex items-center gap-1.5"
              aria-label={`Kalan can: ${hud.lives}`}
            >
              <div className="flex items-center gap-0.5">
                {Array.from({ length: Math.max(0, hud.lives) }).map((_, i) => (
                  <Heart
                    key={i}
                    className="w-3.5 h-3.5 text-rose-500 fill-rose-500"
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span className="font-mono tabular-nums text-sm font-bold text-slate-200">
                {hud.lives}
              </span>
            </div>
          </div>
        </div>

        {/* Zone 3: Primary Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallHeaderButton />

          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            title="Sesi Aç / Kapat (M)"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-slate-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-400" />
            )}
            <span>{muted ? 'Sessiz' : 'Ses'}</span>
          </button>

          {canPause && (
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              title="Duraklat / Devam Et (P)"
            >
              {hud.gameState === 'PAUSED' ? (
                <>
                  <Play className="w-4 h-4 text-emerald-400" />
                  <span>Devam</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 text-slate-300" />
                  <span>Duraklat</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
