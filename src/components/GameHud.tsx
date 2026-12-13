import { Gamepad2, Pause, Volume2, VolumeX, Sparkles, Music, Zap, SlidersHorizontal } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  snap: HudSnapshot;
  showGamepad: boolean;
  onToggleGamepad: () => void;
  onPause: () => void;
  onOpenMenu: () => void;
  onToggleMute: () => void;
  onSwitchHero: () => void;
  onTriggerDuo: () => void;
  onTouchHold: (key: 'left' | 'right' | 'jumpHeld' | 'down', active: boolean) => void;
  onTouchAction: (action: 'attack' | 'kick' | 'switch' | 'duo' | 'jump') => void;
}

export function GameHud({
  snap,
  showGamepad,
  onToggleGamepad,
  onPause,
  onOpenMenu,
  onToggleMute,
  onSwitchHero,
  onTriggerDuo,
  onTouchHold,
  onTouchAction,
}: GameHudProps) {
  const heartSlots = Math.ceil(snap.maxHp / 2);
  const duoReady = snap.duoCharge >= 100;
  const hasRayitos = typeof snap.rayitos === 'number';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-5 select-none touch-none">
      {/* Top Perimeter Status Clusters */}
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Hearts + Active Hero + Duo + Saved Brothers + 3 Rayitos */}
        <div className="flex flex-col gap-1.5 sm:gap-2">
          <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-[#16120f]/90 border border-[#f5e7c6]/18">
            <div className="flex items-center gap-0.5 sm:gap-1" aria-label={`Vida ${snap.hp} de ${snap.maxHp}`}>
              {Array.from({ length: heartSlots }).map((_, idx) => {
                const heartVal = Math.max(0, Math.min(2, snap.hp - idx * 2));
                return (
                  <svg key={idx} viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5">
                    <path
                      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                      fill={heartVal === 0 ? '#3f352e' : heartVal === 1 ? '#fb7185' : '#e11d48'}
                      stroke="#fde68a"
                      strokeOpacity="0.35"
                      strokeWidth="1.2"
                    />
                  </svg>
                );
              })}
              <span className="ml-1 text-[11px] sm:text-xs font-bold text-[#f7f2e7] tabular-nums">
                {snap.hp}/{snap.maxHp}
              </span>
            </div>

            <span className="text-[#f5e7c6]/30" aria-hidden="true">|</span>

            <button
              type="button"
              onClick={onSwitchHero}
              className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#f7f2e7] hover:text-[#fbbf24] transition-colors cursor-pointer whitespace-nowrap min-h-[28px]"
              title="Cambiar héroe (Q / B)"
            >
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full border border-white/70 ${
                  snap.activeHero === 'pablo' ? 'bg-[#dc2626]' : 'bg-[#fb568c]'
                }`}
              />
              <span>{snap.activeHero === 'pablo' ? 'Pablo' : 'Pablito'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTriggerDuo}
              disabled={!duoReady}
              className={`pointer-events-auto flex items-center gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-all w-fit ${
                duoReady
                  ? 'bg-[#d97706] border-[#fde047] text-[#140f0a] cursor-pointer hover:brightness-110'
                  : 'bg-[#16120f]/88 border-[#f5e7c6]/15 text-[#e7d7b9]/85 cursor-default'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">{duoReady ? '¡Dúo! [Y]' : 'Dúo'}</span>
              <div className="w-12 sm:w-16 h-2 rounded-full bg-black/45 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    duoReady ? 'bg-[#fef08a]' : 'bg-[#f59e0b]'
                  }`}
                  style={{ width: `${snap.duoCharge}%` }}
                />
              </div>
            </button>

            <div className="px-2.5 py-1 rounded-lg bg-[#16120f]/88 border border-[#f5e7c6]/15 text-[11px] font-bold text-[#86efac] tabular-nums">
              Hermanos: {snap.brothersSaved}/{snap.totalBrothers}
            </div>

            {hasRayitos && (
              <div
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#16120f]/92 border border-[#fde047]/35"
                aria-label={`${snap.rayitos} de 3 Rayitos`}
              >
                {[1, 2, 3].map((slot) => {
                  const earned = (snap.rayitos ?? 0) >= slot;
                  return (
                    <Zap
                      key={slot}
                      className={`w-4 h-4 transition-transform ${
                        earned
                          ? 'text-[#fde047] fill-[#fbbf24] scale-110 drop-shadow-[0_0_6px_rgba(250,204,21,0.75)]'
                          : 'text-[#f5e7c6]/25'
                      }`}
                    />
                  );
                })}
                <span className="ml-1 text-[11px] font-extrabold text-[#fef08a] tabular-nums">
                  {snap.rayitos}/3
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Top-Center: Level, Music & Boss Health Bars */}
        <div className="hidden lg:flex flex-col items-center gap-2">
          <div className="px-4 py-1.5 rounded-xl bg-[#16120f]/90 border border-[#f5e7c6]/15 flex items-center gap-2.5 text-xs font-semibold text-[#f7f2e7]">
            <span>{snap.levelName}</span>
            <span className="text-[#f5e7c6]/40" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-[#a5f3fc]">
              <Music className="w-3.5 h-3.5" />
              <span>{snap.musicLabel}</span>
            </span>
            <span className="text-[#f5e7c6]/40" aria-hidden="true">·</span>
            <span className="tabular-nums text-[#fbbf24]">{snap.progressPct}%</span>
          </div>

          {(snap.bossName || snap.boss2Name) && (
            <div className="flex items-center gap-2.5">
              {snap.bossName && (
                <div className="w-72 px-3.5 py-2 rounded-xl bg-[#1a0f12]/94 border border-[#f43f5e]/55">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#fecdd3] mb-1">
                    <span>{snap.bossName}</span>
                    <span className="tabular-nums">
                      {snap.bossHp}/{snap.bossMaxHp}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-black/60 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#e11d48] to-[#f97316] transition-all duration-150"
                      style={{
                        width: `${snap.bossMaxHp > 0 ? Math.max(0, (snap.bossHp / snap.bossMaxHp) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {snap.boss2Name && (
                <div className="w-72 px-3.5 py-2 rounded-xl bg-[#121a16]/94 border border-[#4ade80]/55">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#bbf7d0] mb-1">
                    <span>{snap.boss2Name}</span>
                    <span className="tabular-nums">
                      {snap.boss2Hp ?? 0}/{snap.boss2MaxHp ?? 0}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-black/60 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#22c55e] to-[#a855f7] transition-all duration-150"
                      style={{
                        width: `${
                          (snap.boss2MaxHp ?? 0) > 0
                            ? Math.max(0, ((snap.boss2Hp ?? 0) / (snap.boss2MaxHp ?? 1)) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Rainbow Coins, Score & Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2 sm:gap-3 px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#16120f]/90 border border-[#f5e7c6]/18 text-[11px] sm:text-xs font-bold text-[#f7f2e7] tabular-nums">
            <span className="text-[#f472b6]">Arcoíris: {snap.rainbowCoins.toLocaleString('es-ES')}</span>
            <span className="text-[#f5e7c6]/30" aria-hidden="true">·</span>
            <span className="text-[#fbbf24]">
              {hasRayitos ? `${snap.coins} Lums` : `${snap.score.toLocaleString('es-ES')} pts`}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Abrir menú, configuración, volumen y tienda"
            title="Menú, Ajustes, Volumen y Tienda"
            className="flex items-center justify-center gap-1.5 px-3 h-11 rounded-xl bg-[#241c17]/95 border border-[#fbbf24]/45 text-[#fef3c7] text-xs font-extrabold hover:bg-[#322620] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#fbbf24]" />
            <span className="hidden sm:inline">Menú</span>
          </button>

          <button
            type="button"
            onClick={onToggleGamepad}
            aria-label={showGamepad ? 'Ocultar controles Xbox' : 'Mostrar controles Xbox'}
            title="Controles Xbox en pantalla"
            className={`flex items-center justify-center w-11 h-11 rounded-xl border transition-colors cursor-pointer ${
              showGamepad
                ? 'bg-[#15803d]/90 border-[#4ade80]/60 text-white'
                : 'bg-[#16120f]/90 border-[#f5e7c6]/18 text-[#f7f2e7] hover:bg-[#2a211b]'
            }`}
          >
            <Gamepad2 className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={snap.muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#16120f]/90 border border-[#f5e7c6]/18 text-[#f7f2e7] hover:bg-[#2a211b] transition-colors cursor-pointer"
          >
            {snap.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pausar juego"
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#16120f]/90 border border-[#f5e7c6]/18 text-[#f7f2e7] hover:bg-[#2a211b] transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Boss Bars */}
      {(snap.bossName || snap.boss2Name) && (
        <div className="lg:hidden flex flex-col items-center gap-1.5">
          {snap.bossName && (
            <div className="w-72 px-3 py-1.5 rounded-xl bg-[#1a0f12]/94 border border-[#f43f5e]/55">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-[#fecdd3] mb-1">
                <span>{snap.bossName}</span>
                <span className="tabular-nums">
                  {snap.bossHp}/{snap.bossMaxHp}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-black/60 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#e11d48] to-[#f97316]"
                  style={{
                    width: `${snap.bossMaxHp > 0 ? Math.max(0, (snap.bossHp / snap.bossMaxHp) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
          )}

          {snap.boss2Name && (
            <div className="w-72 px-3 py-1.5 rounded-xl bg-[#121a16]/94 border border-[#4ade80]/55">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-[#bbf7d0] mb-1">
                <span>{snap.boss2Name}</span>
                <span className="tabular-nums">
                  {snap.boss2Hp ?? 0}/{snap.boss2MaxHp ?? 0}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-black/60 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#22c55e] to-[#a855f7]"
                  style={{
                    width: `${
                      (snap.boss2MaxHp ?? 0) > 0
                        ? Math.max(0, ((snap.boss2Hp ?? 0) / (snap.boss2MaxHp ?? 1)) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Xbox Virtual Controller (D-Pad Left + RB Kick & A/B/X/Y Diamond Right) */}
      {showGamepad && (
        <div className="flex items-end justify-between w-full px-1 sm:px-3 pb-1 sm:pb-2">
          {/* Left Thumb Zone: Xbox Cruceta (D-Pad) */}
          <div className="pointer-events-auto relative w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-[#141215]/88 border-2 border-white/15 shadow-[0_8px_24px_rgba(0,0,0,0.55)] flex items-center justify-center touch-none">
            <div className="absolute w-12 h-32 sm:w-14 sm:h-34 rounded-xl bg-[#27242a] border border-white/10" />
            <div className="absolute w-32 h-12 sm:w-34 sm:h-14 rounded-xl bg-[#27242a] border border-white/10" />
            <div className="w-7 h-7 rounded-full bg-[#161418] border border-white/15 z-10 pointer-events-none" />

            <button
              type="button"
              aria-label="Saltar arriba"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onTouchHold('jumpHeld', true);
              }}
              onPointerUp={() => onTouchHold('jumpHeld', false)}
              onPointerCancel={() => onTouchHold('jumpHeld', false)}
              onLostPointerCapture={() => onTouchHold('jumpHeld', false)}
              className="absolute top-1 left-1/2 -translate-x-1/2 w-12 h-12 flex items-center justify-center text-white/75 active:text-[#4ade80] active:scale-95 z-20 cursor-pointer"
            >
              <span className="text-base font-black">▲</span>
            </button>

            <button
              type="button"
              aria-label="Mover izquierda"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onTouchHold('left', true);
              }}
              onPointerUp={() => onTouchHold('left', false)}
              onPointerCancel={() => onTouchHold('left', false)}
              onLostPointerCapture={() => onTouchHold('left', false)}
              className="absolute left-1 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center text-white active:text-[#fbbf24] active:scale-95 z-20 cursor-pointer"
            >
              <span className="text-lg font-black">◀</span>
            </button>

            <button
              type="button"
              aria-label="Mover derecha"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onTouchHold('right', true);
              }}
              onPointerUp={() => onTouchHold('right', false)}
              onPointerCancel={() => onTouchHold('right', false)}
              onLostPointerCapture={() => onTouchHold('right', false)}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center text-white active:text-[#fbbf24] active:scale-95 z-20 cursor-pointer"
            >
              <span className="text-lg font-black">▶</span>
            </button>

            <button
              type="button"
              aria-label={hasRayitos ? 'Bucear abajo' : 'Patada'}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (hasRayitos) {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onTouchHold('down', true);
                } else {
                  onTouchAction('kick');
                }
              }}
              onPointerUp={() => {
                if (hasRayitos) onTouchHold('down', false);
              }}
              onPointerCancel={() => {
                if (hasRayitos) onTouchHold('down', false);
              }}
              onLostPointerCapture={() => {
                if (hasRayitos) onTouchHold('down', false);
              }}
              className="absolute bottom-1 left-1/2 -translate-x-1/2 w-12 h-12 flex items-center justify-center text-white/65 active:text-[#fb923c] active:scale-95 z-20 cursor-pointer"
            >
              <span className="text-base font-black">▼</span>
            </button>
          </div>

          {/* Right Thumb Zone: RB Patada + Xbox A/B/X/Y Diamond */}
          <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none">
            {/* RB Patada Bumper */}
            <button
              type="button"
              aria-label="Patada (RB)"
              onPointerDown={(e) => {
                e.stopPropagation();
                onTouchAction('kick');
              }}
              className="min-h-[40px] px-4 py-1.5 rounded-full bg-gradient-to-b from-[#f97316] to-[#c2410c] border-2 border-[#fdba74] text-white text-xs font-black shadow-lg active:scale-95 cursor-pointer"
            >
              RB · Patada
            </button>

            <div className="relative w-44 h-44 sm:w-48 sm:h-48">
              {/* Y (Yellow): Ataque Dúo */}
              <button
                type="button"
                aria-label="Ataque Dúo (Y)"
                disabled={!duoReady}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (duoReady) onTouchAction('duo');
                }}
                className={`absolute top-0 left-1/2 -translate-x-1/2 w-13 h-13 rounded-full border-2 flex flex-col items-center justify-center shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),0_6px_14px_rgba(0,0,0,0.65)] active:scale-90 transition-transform cursor-pointer ${
                  duoReady
                    ? 'bg-gradient-to-b from-[#facc15] to-[#ca8a04] border-[#fef08a] text-[#1c1406]'
                    : 'bg-[#2a2414]/80 border-[#facc15]/35 text-[#fef08a]/45'
                }`}
              >
                <span className="text-base font-black leading-none">Y</span>
                <span className="text-[9px] font-bold leading-none mt-0.5">Dúo</span>
              </button>

              {/* X (Blue): Atacar */}
              <button
                type="button"
                aria-label="Atacar (X)"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onTouchAction('attack');
                }}
                className="absolute left-0 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-gradient-to-b from-[#3b82f6] to-[#1d4ed8] border-2 border-[#93c5fd] text-white flex flex-col items-center justify-center shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),0_6px_14px_rgba(0,0,0,0.65)] active:scale-90 transition-transform cursor-pointer"
              >
                <span className="text-lg font-black leading-none">X</span>
                <span className="text-[9px] font-bold leading-none mt-0.5">Atacar</span>
              </button>

              {/* B (Red): Cambiar Héroe */}
              <button
                type="button"
                aria-label="Cambiar héroe (B)"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onTouchAction('switch');
                }}
                className="absolute right-0 top-1/2 -translate-y-1/2 w-13 h-13 rounded-full bg-gradient-to-b from-[#ef4444] to-[#b91c1c] border-2 border-[#fca5a5] text-white flex flex-col items-center justify-center shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),0_6px_14px_rgba(0,0,0,0.65)] active:scale-90 transition-transform cursor-pointer"
              >
                <span className="text-base font-black leading-none">B</span>
                <span className="text-[9px] font-bold leading-none mt-0.5">Héroe</span>
              </button>

              {/* A (Green): Saltar */}
              <button
                type="button"
                aria-label="Saltar (A)"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onTouchHold('jumpHeld', true);
                }}
                onPointerUp={() => onTouchHold('jumpHeld', false)}
                onPointerCancel={() => onTouchHold('jumpHeld', false)}
                onLostPointerCapture={() => onTouchHold('jumpHeld', false)}
                className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full bg-gradient-to-b from-[#22c55e] to-[#15803d] border-2 border-[#86efac] text-white flex flex-col items-center justify-center shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),0_6px_14px_rgba(0,0,0,0.65)] active:scale-90 transition-transform cursor-pointer"
              >
                <span className="text-lg font-black leading-none">A</span>
                <span className="text-[9px] font-bold leading-none mt-0.5">Saltar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
