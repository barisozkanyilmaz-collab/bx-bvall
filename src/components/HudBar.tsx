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
    <header className="w-full max-w-[1040px] mx-auto px-3 sm:px-4 pt-2 sm:pt-3 pb-1.5 sm:pb-2">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4 border-b border-slate-800 pb-2 sm:pb-3">
        {/* Top Row on Mobile: Brand + Actions */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5 shrink-0 min-w-0">
            <h1 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap">
              Kinetik DX
            </h1>
            <span className="text-[11px] sm:text-xs text-slate-400 truncate">
              Sv.{hud.level} · {hud.levelName}
            </span>
          </div>

          {/* Mobile Action Buttons (Compact, >= 40px touch target) */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            <PWAInstallHeaderButton />

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] px-2.5 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-slate-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-400" />
              )}
            </button>

            {canPause && (
              <button
                type="button"
                onClick={onTogglePause}
                aria-label={
                  hud.gameState === 'PAUSED' ? 'Devam Et' : 'Duraklat'
                }
                className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] px-2.5 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
              >
                {hud.gameState === 'PAUSED' ? (
                  <Play className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Pause className="w-4 h-4 text-slate-300" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Metrics Strip (Single compact horizontal row on phones, inline on desktop) */}
        <div className="flex items-center justify-between md:justify-start gap-3 sm:gap-6 text-[11px] sm:text-xs">
          {hud.playerMode === '2p' ? (
            <>
              <div className="flex flex-col">
                <span className="text-sky-400">O1</span>
                <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-slate-100">
                  {hud.p1Score.toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-emerald-400">O2</span>
                <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-slate-100">
                  {hud.p2Score.toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-slate-400">Toplam</span>
                <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-amber-400">
                  {hud.score.toLocaleString('tr-TR')}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col">
                <span className="text-slate-400">Skor</span>
                <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-amber-400">
                  {hud.score.toLocaleString('tr-TR')}
                </span>
              </div>
              <div className="hidden xs:flex sm:flex flex-col">
                <span className="text-slate-400">Rekor</span>
                <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-slate-200">
                  {hud.highScore.toLocaleString('tr-TR')}
                </span>
              </div>
            </>
          )}

          <div className="flex flex-col">
            <span className="text-slate-400">Tuğla</span>
            <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-slate-200">
              {hud.remainingBricks}/{hud.totalBricks}
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-slate-400">Hız</span>
            <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-sky-400">
              {hud.speedMultiplier.toFixed(2)}x
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-slate-400">Can</span>
            <div
              className="flex items-center gap-1"
              aria-label={`Kalan can: ${hud.lives}`}
            >
              <div className="flex items-center gap-0.5">
                {Array.from({ length: Math.max(0, hud.lives) }).map((_, i) => (
                  <Heart
                    key={i}
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-500 fill-rose-500"
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-slate-200">
                {hud.lives}
              </span>
            </div>
          </div>
        </div>

        {/* Desktop Action Buttons */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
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
