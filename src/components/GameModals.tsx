import { RotateCcw, Play, Home, ArrowRight, Trophy, ShoppingBag, Skull, Zap, SlidersHorizontal } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { GamePhase, HudSnapshot } from '../game/types';

interface GameModalsProps {
  phase: GamePhase;
  snap: HudSnapshot;
  totalRainbowCoins: number;
  onResume: () => void;
  onRetryLevel: () => void;
  onNextLevel: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onQuitToTitle: () => void;
}

export function GameModals({
  phase,
  snap,
  totalRainbowCoins,
  onResume,
  onRetryLevel,
  onNextLevel,
  onOpenShop,
  onOpenSettings,
  onQuitToTitle,
}: GameModalsProps) {
  if (phase === 'TITLE_MENU' || phase === 'PLAYING') return null;

  const isPaused = phase === 'PAUSED';
  const isClear = phase === 'LEVEL_CLEAR';
  const isOver = phase === 'GAME_OVER';
  const isVictory = phase === 'VICTORY';

  const nextLevel = snap.levelIndex < LEVELS.length - 1 ? LEVELS[snap.levelIndex + 1] : undefined;
  const hasRayitos = typeof snap.rayitos === 'number';

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/78 p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#1b1511] border border-[#f5e7c6]/22 p-6 sm:p-7 shadow-2xl text-[#f7f2e7]">
        {isVictory && (
          <div className="flex items-center gap-2 text-[#fbbf24] text-sm font-bold mb-2">
            <Trophy className="w-5 h-5" />
            <span>{hasRayitos ? '¡Nivel Especial 3D Completado!' : '¡Aventura Completada!'}</span>
          </div>
        )}

        {isOver && (
          <div className="flex items-center gap-2 text-[#fb7185] text-sm font-bold mb-2">
            <Skull className="w-5 h-5" />
            <span>
              {snap.lastDefeatedBy
                ? `Derrotado por: ${snap.lastDefeatedBy}`
                : '¡Has caído en combate!'}
            </span>
          </div>
        )}

        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fef3c7] tracking-tight">
          {isPaused && 'Juego en Pausa'}
          {isClear && `¡${snap.levelName} Superado!`}
          {isOver && '¡Fin del Intento!'}
          {isVictory && '¡Victoria de Pablito y Pablo!'}
        </h2>

        {isVictory && hasRayitos && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-[#14100d] border border-[#fde047]/35 px-4 py-2.5">
            <span className="text-xs font-bold text-[#fef08a]">Rayitos Conseguidos</span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((slot) => {
                const earned = (snap.rayitos ?? 0) >= slot;
                return (
                  <Zap
                    key={slot}
                    className={`w-6 h-6 ${
                      earned
                        ? 'text-[#fde047] fill-[#fbbf24] drop-shadow-[0_0_8px_rgba(250,204,21,0.85)]'
                        : 'text-[#f5e7c6]/20'
                    }`}
                  />
                );
              })}
              <span className="ml-1 text-sm font-black text-[#fde047] tabular-nums">
                {snap.rayitos}/3
              </span>
            </div>
          </div>
        )}

        <p className="mt-2 text-sm text-[#e7d7b9]/85 leading-relaxed">
          {isPaused && 'Ajusta el volumen, el doblaje o los FPS, o visita la tienda para equipar espadas y skins.'}
          {isClear &&
            `Habéis derrotado al jefe gigante del nivel. Próximo destino: ${nextLevel?.name ?? ''}.`}
          {isOver &&
            `Conservas tus ${totalRainbowCoins.toLocaleString('es-ES')} Arcoíris Coins para comprar mejores espadas y skins en la tienda.`}
          {isVictory &&
            (hasRayitos
              ? '¡Tiburón Megalodón y Rana Abisal derrotados bajo el mar! ¡Gran ritmo musical!'
              : 'Malakor y todos los jefes gigantes han caído. ¡Habéis salvado a vuestros hermanos!')}
        </p>

        {/* Stats summary */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-[#f5e7c6]/12 py-4">
          <div>
            <div className="text-[11px] text-[#e7d7b9]/65">Puntuación</div>
            <div className="mt-0.5 text-base font-extrabold text-[#fbbf24] tabular-nums">
              {snap.score.toLocaleString('es-ES')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#e7d7b9]/65">Arcoíris</div>
            <div className="mt-0.5 text-base font-extrabold text-[#f472b6] tabular-nums">
              +{snap.rainbowCoins.toLocaleString('es-ES')}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#e7d7b9]/65">Hermanos</div>
            <div className="mt-0.5 text-base font-extrabold text-[#86efac] tabular-nums">
              {snap.brothersSaved}/{snap.totalBrothers}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#e7d7b9]/65">{hasRayitos ? 'Lums' : 'Monstruos'}</div>
            <div className="mt-0.5 text-base font-extrabold text-[#f7f2e7] tabular-nums">
              {hasRayitos ? snap.coins : snap.defeatedCount}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          {isPaused && (
            <button
              type="button"
              onClick={onResume}
              className="min-h-[46px] flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#140f0a] font-extrabold text-sm cursor-pointer hover:brightness-110 transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Continuar</span>
            </button>
          )}

          {isClear && (
            <button
              type="button"
              onClick={onNextLevel}
              className="min-h-[46px] flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#140f0a] font-extrabold text-sm cursor-pointer hover:brightness-110 transition-all"
            >
              <span>Siguiente Nivel</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          {(isOver || isPaused || isVictory) && (
            <button
              type="button"
              onClick={onRetryLevel}
              className={`min-h-[46px] flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl font-bold text-sm cursor-pointer transition-all ${
                isOver || isVictory
                  ? 'bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#140f0a] font-extrabold hover:brightness-110'
                  : 'bg-[#2a211b] border border-[#f5e7c6]/18 text-[#f7f2e7] hover:bg-[#362a22]'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isVictory ? 'Jugar de Nuevo' : 'Reintentar Nivel'}</span>
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-[#241c17] border border-[#fbbf24]/40 text-[#fef3c7] font-bold text-xs sm:text-sm hover:bg-[#322620] transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#fbbf24]" />
              <span>Ajustes y Volumen</span>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-[#241c17] border border-[#f472b6]/40 text-[#fef3c7] font-bold text-xs sm:text-sm hover:bg-[#322620] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#f472b6]" />
              <span>Tienda</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onQuitToTitle}
            className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-transparent border border-[#f5e7c6]/15 text-[#e7d7b9] font-semibold text-sm hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Salir al Menú</span>
          </button>
        </div>
      </div>
    </div>
  );
}
