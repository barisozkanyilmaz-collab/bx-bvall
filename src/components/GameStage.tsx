import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Crosshair,
  Home,
  MoveHorizontal,
  Play,
  RotateCcw,
  User,
  Users,
} from 'lucide-react';
import { DxBallEngine, POWERUP_META } from '../game/engine';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../game/levels';
import { Difficulty, HudSnapshot, PlayerMode } from '../game/types';

interface GameStageProps {
  engineRef: React.MutableRefObject<DxBallEngine | null>;
  hud: HudSnapshot;
  onSyncHud: (snapshot: HudSnapshot) => void;
  onToggleMute: () => void;
}

const DIFFICULTIES: Array<{
  id: Difficulty;
  label: string;
  desc: string;
}> = [
  { id: 'relax', label: 'Rahat', desc: 'Geniş raket, dengeli hız' },
  { id: 'classic', label: 'Klasik DX', desc: 'Orijinal arcade temposu' },
  { id: 'pro', label: 'Pro', desc: 'Yüksek başlangıç hızı' },
];

const PLAYER_MODES: Array<{
  id: PlayerMode;
  label: string;
}> = [
  { id: '1p', label: '1 Oyuncu' },
  { id: '2p', label: '2 Oyuncu (Ortak)' },
];

export function GameStage({
  engineRef,
  hud,
  onSyncHud,
  onToggleMute,
}: GameStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const touchPadRef = useRef<HTMLDivElement | null>(null);
  const p1KeysRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
  });
  const p2KeysRef = useRef({
    left: false,
    right: false,
    up: false,
    down: false,
  });

  useEffect(() => {
    const engine = new DxBallEngine(onSyncHud);
    engineRef.current = engine;
    onSyncHud(engine.getHudSnapshot());

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      engine.update(dt);

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          engine.render(ctx);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      engineRef.current = null;
    };
  }, [engineRef, onSyncHud]);

  useEffect(() => {
    const syncKeys = () => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.setPlayer1Input(
        p1KeysRef.current.left,
        p1KeysRef.current.right,
        p1KeysRef.current.up,
        p1KeysRef.current.down
      );
      engine.setPlayer2Input(
        p2KeysRef.current.left,
        p2KeysRef.current.right,
        p2KeysRef.current.up,
        p2KeysRef.current.down
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      const key = e.key;

      if (key === 'a' || key === 'A') {
        if (engine.gameState === 'PLAYING') e.preventDefault();
        p1KeysRef.current.left = true;
        syncKeys();
      } else if (key === 'd' || key === 'D') {
        if (engine.gameState === 'PLAYING') e.preventDefault();
        p1KeysRef.current.right = true;
        syncKeys();
      } else if (key === 'w' || key === 'W') {
        if (engine.gameState === 'PLAYING') e.preventDefault();
        p1KeysRef.current.up = true;
        syncKeys();
      } else if (key === 's' || key === 'S') {
        if (engine.gameState === 'PLAYING') e.preventDefault();
        p1KeysRef.current.down = true;
        syncKeys();
      } else if (key === 'ArrowLeft') {
        if (engine.gameState === 'PLAYING') e.preventDefault();
        p2KeysRef.current.left = true;
        syncKeys();
      } else if (key === 'ArrowRight') {
        if (engine.gameState === 'PLAYING') e.preventDefault();
        p2KeysRef.current.right = true;
        syncKeys();
      } else if (key === 'ArrowUp') {
        if (engine.gameState === 'PLAYING') e.preventDefault();
        p2KeysRef.current.up = true;
        syncKeys();
      } else if (key === 'ArrowDown') {
        if (engine.gameState === 'PLAYING') e.preventDefault();
        p2KeysRef.current.down = true;
        syncKeys();
      } else if (key === ' ') {
        if (engine.gameState === 'PLAYING') {
          e.preventDefault();
          engine.setPlayerFireHeld(1, true);
        } else if (engine.gameState === 'ROUND_SUMMARY') {
          e.preventDefault();
          engine.startNextLevel();
        }
      } else if (key === 'Enter') {
        if (engine.gameState === 'PLAYING') {
          e.preventDefault();
          engine.setPlayerFireHeld(engine.playerMode === '2p' ? 2 : 1, true);
        } else if (engine.gameState === 'ROUND_SUMMARY') {
          e.preventDefault();
          engine.startNextLevel();
        }
      } else if (key === 'p' || key === 'P' || key === 'Escape') {
        if (engine.gameState === 'PLAYING' || engine.gameState === 'PAUSED') {
          e.preventDefault();
          engine.togglePause();
        }
      } else if (key === 'm' || key === 'M') {
        e.preventDefault();
        onToggleMute();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      const key = e.key;
      if (key === 'a' || key === 'A') {
        p1KeysRef.current.left = false;
        syncKeys();
      } else if (key === 'd' || key === 'D') {
        p1KeysRef.current.right = false;
        syncKeys();
      } else if (key === 'w' || key === 'W') {
        p1KeysRef.current.up = false;
        syncKeys();
      } else if (key === 's' || key === 'S') {
        p1KeysRef.current.down = false;
        syncKeys();
      } else if (key === 'ArrowLeft') {
        p2KeysRef.current.left = false;
        syncKeys();
      } else if (key === 'ArrowRight') {
        p2KeysRef.current.right = false;
        syncKeys();
      } else if (key === 'ArrowUp') {
        p2KeysRef.current.up = false;
        syncKeys();
      } else if (key === 'ArrowDown') {
        p2KeysRef.current.down = false;
        syncKeys();
      } else if (key === ' ') {
        engine.setPlayerFireHeld(1, false);
      } else if (key === 'Enter') {
        engine.setPlayerFireHeld(engine.playerMode === '2p' ? 2 : 1, false);
      }
    };

    const handleBlur = () => {
      p1KeysRef.current = { left: false, right: false, up: false, down: false };
      p2KeysRef.current = { left: false, right: false, up: false, down: false };
      syncKeys();
      engineRef.current?.setPlayerFireHeld(1, false);
      engineRef.current?.setPlayerFireHeld(2, false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [engineRef, onToggleMute]);

  const mapElementXToCanvas = (
    el: HTMLElement | null,
    clientX: number
  ): number => {
    if (!el) return CANVAS_WIDTH / 2;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return CANVAS_WIDTH / 2;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * CANVAS_WIDTH;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setPointerX(mapElementXToCanvas(canvasRef.current, e.clientX));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const engine = engineRef.current;
    if (!engine || engine.playerMode !== '1p') return;
    engine.setPointerX(mapElementXToCanvas(canvasRef.current, e.clientX));
    engine.setPlayerFireHeld(1, true);
  };

  const handlePointerUp = () => {
    const engine = engineRef.current;
    if (!engine || engine.playerMode !== '1p') return;
    engine.setPlayerFireHeld(1, false);
  };

  // Dedicated mobile thumb trackpad handlers (never covers the paddle)
  const handleTouchPadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    if (!engine || engine.playerMode !== '1p') return;
    engine.setPointerX(mapElementXToCanvas(touchPadRef.current, e.clientX));
  };

  const handleTouchPadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    handleTouchPadMove(e);
  };

  return (
    <div className="w-full max-w-[1040px] mx-auto px-2 sm:px-4 flex flex-col items-center">
      {/* Main Arena Frame — maintains exact 3:2 ratio and fits both portrait & landscape mobile screens */}
      <div className="relative w-full max-w-[min(100%,calc((100dvh-165px)*1.5))] md:max-w-[min(100%,calc((100dvh-195px)*1.5))] lg:max-w-[980px] aspect-[3/2] bg-[#0D1322] border border-slate-700/80 rounded-lg sm:rounded-xl overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`w-full h-full block touch-none select-none ${
            hud.playerMode === '1p' ? 'cursor-crosshair' : 'cursor-default'
          }`}
        />

        {/* TITLE MENU OVERLAY — fixed full-screen on phones so nothing clips, absolute inside arena on sm+ */}
        {hud.gameState === 'TITLE_MENU' && (
          <div className="fixed inset-0 z-30 sm:absolute sm:inset-0 bg-slate-950/88 backdrop-blur-[3px] flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-md sm:max-w-lg bg-slate-900/95 border border-slate-700 rounded-xl p-5 sm:p-7 text-center shadow-xl my-auto">
              <p className="text-xs font-medium tracking-wide text-amber-400 mb-1">
                DX-Ball Tarzı Arcade Platform
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-4xl font-extrabold text-slate-50 tracking-tight mb-2 text-balance">
                Kinetik DX
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4 sm:mb-5">
                Dokunmatik, fare veya klavye ile tuğlaları kır, güçlendiricileri yakala ve her seviyede hızlanan tempoya ayak uydur.
              </p>

              {/* Player Mode Selector */}
              <div className="mb-3.5 sm:mb-4 text-left">
                <div className="text-xs font-medium text-slate-400 mb-1.5">
                  Oyun Modu
                </div>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950/80 border border-slate-800 rounded-lg">
                  {PLAYER_MODES.map((m) => {
                    const active = hud.playerMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => engineRef.current?.setPlayerMode(m.id)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-md text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          active
                            ? 'bg-sky-500 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                        }`}
                      >
                        {m.id === '1p' ? (
                          <User className="w-3.5 h-3.5" />
                        ) : (
                          <Users className="w-3.5 h-3.5" />
                        )}
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-1.5">
                  {hud.playerMode === '2p'
                    ? '1. Oyuncu: W, A, S, D + Boşluk · 2. Oyuncu: Yön Tuşları + Enter'
                    : 'Telefonda parmakla kaydır · Bilgisayarda fare veya klavye'}
                </p>
              </div>

              {/* Difficulty Segmented Selector */}
              <div className="mb-4 sm:mb-5 text-left">
                <div className="text-xs font-medium text-slate-400 mb-1.5">
                  Zorluk Seçimi
                </div>
                <div className="grid grid-cols-3 gap-2 p-1 bg-slate-950/80 border border-slate-800 rounded-lg">
                  {DIFFICULTIES.map((d) => {
                    const active = hud.difficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => engineRef.current?.setDifficulty(d.id)}
                        className={`px-2 sm:px-3 min-h-[40px] rounded-md text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                          active
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-1.5">
                  {DIFFICULTIES.find((d) => d.id === hud.difficulty)?.desc}
                </p>
              </div>

              <button
                type="button"
                onClick={() => engineRef.current?.startNewGame()}
                className="w-full inline-flex items-center justify-center gap-2 px-6 min-h-[48px] text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Oyuna Başla</span>
              </button>

              {hud.highScore > 0 && (
                <div className="mt-3 text-xs text-slate-400 font-mono tabular-nums">
                  En Yüksek Skor: {hud.highScore.toLocaleString('tr-TR')} · En İyi Seviye: {hud.bestLevel}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PAUSED OVERLAY */}
        {hud.gameState === 'PAUSED' && (
          <div className="fixed inset-0 z-30 sm:absolute sm:inset-0 bg-slate-950/80 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-xl p-6 text-center shadow-xl">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-50 mb-1">
                Oyun Duraklatıldı
              </h2>
              <p className="text-xs text-slate-400 mb-6">
                Seviye {hud.level} · {hud.levelName}
              </p>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Devam Et</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNewGame()}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Baştan Başla</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Home className="w-4 h-4" />
                  <span>Ana Menü</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LEVEL CLEAR / ROUND SUMMARY OVERLAY */}
        {hud.gameState === 'ROUND_SUMMARY' && (
          <div className="fixed inset-0 z-30 sm:absolute sm:inset-0 bg-slate-950/85 backdrop-blur-[3px] flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-xl p-5 sm:p-7 text-center shadow-xl">
              <p className="text-xs font-medium text-emerald-400 mb-1">
                Seviye {hud.level} Tamamlandı
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-slate-50 mb-4 sm:mb-5">
                {hud.levelName} Temizlendi
              </h2>

              <div className="grid grid-cols-3 gap-3 mb-4 py-3 border-y border-slate-800 text-xs">
                <div>
                  <div className="text-slate-400 mb-0.5">Bölüm Puanı</div>
                  <div className="font-mono tabular-nums text-base font-bold text-amber-400">
                    +{hud.levelScore.toLocaleString('tr-TR')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 mb-0.5">Maks Kombo</div>
                  <div className="font-mono tabular-nums text-base font-bold text-slate-100">
                    {hud.maxCombo}x
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 mb-0.5">Can Bonusu</div>
                  <div className="font-mono tabular-nums text-base font-bold text-emerald-400">
                    +{(hud.lives * 250).toLocaleString('tr-TR')}
                  </div>
                </div>
              </div>

              {hud.playerMode === '2p' && (
                <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
                  <div className="bg-slate-950/60 border border-slate-800 rounded-lg py-2 px-3">
                    <span className="text-sky-400">1. Oyuncu: </span>
                    <span className="font-mono tabular-nums font-bold text-slate-100">
                      {hud.p1Score.toLocaleString('tr-TR')}
                    </span>
                  </div>
                  <div className="bg-slate-950/60 border border-slate-800 rounded-lg py-2 px-3">
                    <span className="text-emerald-400">2. Oyuncu: </span>
                    <span className="font-mono tabular-nums font-bold text-slate-100">
                      {hud.p2Score.toLocaleString('tr-TR')}
                    </span>
                  </div>
                </div>
              )}

              <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-3.5 mb-5 text-left">
                <div className="text-xs font-medium text-slate-400 mb-1">
                  Sıradaki Seviye: {hud.nextLevelPreview.level} · {hud.nextLevelPreview.name}
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-200 font-mono tabular-nums">
                  <span>Tuğla: {hud.nextLevelPreview.brickCount} adet</span>
                  <span className="text-slate-600">/</span>
                  <span className="text-sky-400">
                    Yeni Hız: {hud.nextLevelPreview.speedMultiplier.toFixed(2)}x
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => engineRef.current?.startNextLevel()}
                className="w-full inline-flex items-center justify-center gap-2 px-6 min-h-[48px] text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Sonraki Seviyeye Geç</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* GAME OVER OVERLAY */}
        {hud.gameState === 'GAME_OVER' && (
          <div className="fixed inset-0 z-30 sm:absolute sm:inset-0 bg-slate-950/88 backdrop-blur-[3px] flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-xl p-5 sm:p-7 text-center shadow-xl">
              <p className="text-xs font-medium text-rose-400 mb-1">
                {hud.isNewHighScore ? 'Yeni Rekor Kırıldı' : 'Tüm Canlar Tükendi'}
              </p>
              <h2 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-extrabold text-slate-50 mb-4 sm:mb-5">
                Oyun Bitti
              </h2>

              <div className="grid grid-cols-2 gap-4 mb-5 py-4 border-y border-slate-800 text-xs">
                <div>
                  <div className="text-slate-400 mb-1">Toplam Skor</div>
                  <div className="font-mono tabular-nums text-2xl font-bold text-amber-400">
                    {hud.score.toLocaleString('tr-TR')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 mb-1">Ulaşılan Seviye</div>
                  <div className="font-mono tabular-nums text-2xl font-bold text-slate-100">
                    {hud.level}
                  </div>
                </div>
                {hud.playerMode === '2p' ? (
                  <>
                    <div>
                      <div className="text-sky-400 mb-1">1. Oyuncu Skoru</div>
                      <div className="font-mono tabular-nums text-base font-semibold text-slate-200">
                        {hud.p1Score.toLocaleString('tr-TR')}
                      </div>
                    </div>
                    <div>
                      <div className="text-emerald-400 mb-1">2. Oyuncu Skoru</div>
                      <div className="font-mono tabular-nums text-base font-semibold text-slate-200">
                        {hud.p2Score.toLocaleString('tr-TR')}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <div className="text-slate-400 mb-1">Kırılan Tuğla</div>
                      <div className="font-mono tabular-nums text-base font-semibold text-slate-200">
                        {hud.totalBroken}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 mb-1">En Yüksek Kombo</div>
                      <div className="font-mono tabular-nums text-base font-semibold text-slate-200">
                        {hud.maxCombo}x
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNewGame()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 min-h-[48px] text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Tekrar Oyna</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[48px] text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Home className="w-4 h-4" />
                  <span>Ana Menü</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Active Power-Up Timers Strip */}
      <div className="w-full max-w-[980px] min-h-[28px] mt-1.5 sm:mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {hud.activeEffects.length > 0 ? (
            hud.activeEffects.map((eff) => {
              const meta = POWERUP_META[eff.type];
              const pct = Math.max(
                0,
                Math.min(100, (eff.remaining / eff.duration) * 100)
              );
              return (
                <div
                  key={eff.key}
                  className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 rounded-md px-2 py-1"
                >
                  <span
                    className="font-semibold"
                    style={{ color: meta.borderColor }}
                  >
                    {eff.label}
                  </span>
                  <div className="w-10 sm:w-12 h-1.5 bg-slate-800 rounded-sm overflow-hidden">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                  <span className="font-mono tabular-nums text-slate-300">
                    {eff.remaining.toFixed(0)}s
                  </span>
                </div>
              );
            })
          ) : (
            <span className="hidden md:inline text-slate-500">
              {hud.playerMode === '2p'
                ? '1. Oyuncu: W, A, S, D + Boşluk · 2. Oyuncu: Yön Tuşları + Enter · P: Duraklat'
                : 'Fare ile sürükle veya A/D · Sol/Sağ ok tuşlarıyla hareket et · Boşluk/Tıkla: Topu Fırlat & Lazer'}
            </span>
          )}
        </div>

        {hud.combo >= 2 && (
          <div className="font-mono tabular-nums font-bold text-amber-400">
            Seri Kombo: {hud.combo}x
          </div>
        )}
      </div>

      {/* Dedicated Ergonomic Mobile Thumb Control Zone (portrait phones only, never obscures the paddle) */}
      {hud.gameState === 'PLAYING' && hud.playerMode === '1p' && (
        <div className="md:hidden [@media(max-height:520px)]:hidden w-full mt-2 flex items-stretch gap-2.5 pb-[env(safe-area-inset-bottom)]">
          <div
            ref={touchPadRef}
            onPointerDown={handleTouchPadDown}
            onPointerMove={handleTouchPadMove}
            className="flex-1 min-h-[76px] bg-slate-900/90 border border-slate-700/80 rounded-xl flex flex-col items-center justify-center gap-1 touch-none select-none active:border-amber-400/70 transition-colors px-3"
            aria-label="Raketi yatay hareket ettirmek için parmağınızı kaydırın"
          >
            <MoveHorizontal className="w-5 h-5 text-slate-400" />
            <span className="text-[11px] font-medium text-slate-400 text-center">
              Raketi kaydır
            </span>
          </div>

          <button
            type="button"
            onPointerDown={() => engineRef.current?.setPlayerFireHeld(1, true)}
            onPointerUp={() => engineRef.current?.setPlayerFireHeld(1, false)}
            onPointerCancel={() =>
              engineRef.current?.setPlayerFireHeld(1, false)
            }
            className="min-w-[92px] min-h-[76px] px-3 bg-amber-400 active:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl flex flex-col items-center justify-center gap-1 touch-none select-none shadow-lg"
          >
            <Crosshair className="w-5 h-5" />
            <span>Fırlat</span>
          </button>
        </div>
      )}
    </div>
  );
}
