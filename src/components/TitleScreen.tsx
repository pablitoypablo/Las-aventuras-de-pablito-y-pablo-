import { Volume2, VolumeX, Play, ShoppingBag, Sparkles } from 'lucide-react';
import { LEVELS } from '../game/levels';

interface TitleScreenProps {
  selectedLevel: number;
  bestScore: number;
  rainbowCoins: number;
  muted: boolean;
  onSelectLevel: (idx: number) => void;
  onStartGame: (levelIdx: number) => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
}

const PABLO_IMAGE_URL = '/assets/aistudio/20261213_161107_ef622846.jpg';
const PABLITO_IMAGE_URL =
  '/assets/aistudio/Peluche-Guardia-Rojo-Serie-Juego-del-Calamar-El-Juego-Del-Calamar-1-27373_640d362f.jpg';

export function TitleScreen({
  selectedLevel,
  bestScore,
  rainbowCoins,
  muted,
  onSelectLevel,
  onStartGame,
  onOpenShop,
  onToggleMute,
}: TitleScreenProps) {
  const activeLevel = LEVELS[selectedLevel] ?? LEVELS[0];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#14100d]">
      {/* Illustrated World Backdrop */}
      <img
        src={activeLevel.backgroundUrl}
        alt={activeLevel.name}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover animate-keyart-pan"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#120e0b]/94 via-[#120e0b]/74 to-[#120e0b]/45"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#120e0b]/90 via-transparent to-[#120e0b]/40"
      />

      {/* Top-right Rainbow Coins, Best Score & Mute */}
      <div className="absolute top-4 right-4 sm:top-5 sm:right-6 z-20 flex items-center gap-3">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1c1612]/85 border border-[#f472b6]/35 text-xs sm:text-sm font-bold text-[#fef08a] tabular-nums">
          <Sparkles className="w-4 h-4 text-[#f472b6]" />
          <span>{rainbowCoins.toLocaleString('es-ES')} Arcoíris</span>
        </div>

        {bestScore > 0 && (
          <span className="hidden sm:inline text-sm font-semibold text-[#f3e5c8]/85 tabular-nums">
            Récord: {bestScore.toLocaleString('es-ES')}
          </span>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          className="flex items-center justify-center w-11 h-11 rounded-lg bg-[#1c1612]/80 border border-[#f5e7c6]/20 text-[#f7f2e7] hover:bg-[#2a211b] transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Main Content Split */}
      <div className="relative z-10 flex flex-col justify-between h-full overflow-y-auto px-5 py-6 sm:px-12 sm:py-10">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 lg:gap-8 my-auto pt-10 sm:pt-4">
          {/* Left Column */}
          <div className="max-w-xl">
            <svg
              viewBox="0 0 540 195"
              className="w-full max-w-[480px] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
              role="img"
              aria-label="Las Aventuras de Pablito y Pablo"
            >
              <defs>
                <linearGradient id="goldTitleGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fef3c7" />
                  <stop offset="55%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#d97706" />
                </linearGradient>
                <linearGradient id="creamSubGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fffbeb" />
                  <stop offset="100%" stopColor="#e7d7b9" />
                </linearGradient>
              </defs>

              <g transform="translate(26, 18)" opacity="0.95">
                <circle cx="10" cy="10" r="8" fill="none" stroke="#f87171" strokeWidth="2.8" />
                <polygon
                  points="34,2 36.6,7.5 42.5,8.2 38,12.2 39.2,18 34,15 28.8,18 30,12.2 25.5,8.2 31.4,7.5"
                  fill="#fbbf24"
                />
                <line x1="54" y1="10" x2="185" y2="10" stroke="#f59e0b" strokeWidth="1.5" opacity="0.55" />
              </g>

              <text
                x="24"
                y="72"
                fill="url(#creamSubGrad)"
                fontFamily="Fraunces, Georgia, serif"
                fontWeight="700"
                fontSize="28"
                letterSpacing="0.5"
              >
                Las Aventuras de
              </text>

              <text
                x="22"
                y="134"
                fill="url(#goldTitleGrad)"
                fontFamily="Fraunces, Georgia, serif"
                fontWeight="800"
                fontSize="60"
                letterSpacing="-0.5"
              >
                Pablito y Pablo
              </text>

              <text
                x="26"
                y="170"
                fill="#e7d7b9"
                opacity="0.88"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="600"
                fontSize="14.5"
                letterSpacing="0.3"
              >
                Salva a tus hermanos · Cajas Arcoíris · 6 Mundos y Jefes Gigantes
              </text>
            </svg>

            {/* Mobile Duo Showcase */}
            <div className="mt-3 grid grid-cols-2 gap-3 max-w-xs lg:hidden">
              <div className="rounded-xl bg-[#1b1511]/88 border border-[#f5e7c6]/20 overflow-hidden shadow-lg">
                <div className="aspect-square w-full bg-[#14100d] overflow-hidden">
                  <img src={PABLO_IMAGE_URL} alt="Pablo" className="w-full h-full object-cover" />
                </div>
                <div className="px-2.5 py-1.5 flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-[#fef3c7]">Pablo</span>
                  <span className="text-[11px] font-semibold text-[#fca5a5]">Espada</span>
                </div>
              </div>
              <div className="rounded-xl bg-[#1b1511]/88 border border-[#f5e7c6]/20 overflow-hidden shadow-lg">
                <div className="aspect-square w-full bg-white overflow-hidden">
                  <img src={PABLITO_IMAGE_URL} alt="Pablito" className="w-full h-full object-contain p-1.5" />
                </div>
                <div className="px-2.5 py-1.5 flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-[#fef3c7]">Pablito</span>
                  <span className="text-[11px] font-semibold text-[#fbcfe8]">Galleta</span>
                </div>
              </div>
            </div>

            {/* 6-World Selector */}
            <div className="mt-4 flex flex-col gap-2 max-w-lg">
              <span className="text-xs font-semibold text-[#e7d7b9]/75 tracking-wide">
                Elige tu mundo
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {LEVELS.map((lvl) => {
                  const isSelected = lvl.index === selectedLevel;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => onSelectLevel(lvl.index)}
                      className={`min-h-[44px] flex items-center justify-center px-2.5 py-2 rounded-lg text-center text-xs sm:text-sm font-semibold border transition-all whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? 'bg-[#d97706] border-[#fde047] text-[#140f0a] shadow-lg'
                          : 'bg-[#1c1612]/80 border-[#f5e7c6]/20 text-[#f7f2e7] hover:bg-[#2a211b]'
                      }`}
                    >
                      <span className="truncate">
                        {lvl.index + 1}. {lvl.name}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#e7d7b9]/85">
                {activeLevel.subtitle} · Música: {activeLevel.musicLabel}
              </p>
            </div>

            {/* Primary Start & Shop CTAs */}
            <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onStartGame(selectedLevel)}
                className="min-h-[48px] inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-xl bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#18110a] font-extrabold text-base shadow-[0_8px_24px_rgba(217,119,6,0.4)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Jugar Aventura</span>
              </button>

              <button
                type="button"
                onClick={onOpenShop}
                className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-[#241c17]/90 border border-[#f472b6]/45 text-[#fef3c7] font-bold text-sm hover:bg-[#322620] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4 text-[#f472b6]" />
                <span>Tienda de Espadas y Skins</span>
              </button>
            </div>
          </div>

          {/* Desktop Right Column */}
          <div className="hidden lg:flex items-end gap-5 pr-4">
            <div className="w-56 rounded-2xl bg-[#1b1511]/88 border border-[#f5e7c6]/20 overflow-hidden shadow-2xl">
              <div className="aspect-[4/5] w-full bg-[#14100d] overflow-hidden">
                <img
                  src={PABLO_IMAGE_URL}
                  alt="Pablo"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-display text-lg font-bold text-[#fef3c7]">Pablo</span>
                <span className="text-xs font-semibold text-[#fca5a5]">Espada y Patada</span>
              </div>
            </div>

            <div className="w-52 rounded-2xl bg-[#1b1511]/88 border border-[#f5e7c6]/20 overflow-hidden shadow-2xl">
              <div className="aspect-[4/5] w-full bg-white overflow-hidden">
                <img
                  src={PABLITO_IMAGE_URL}
                  alt="Pablito"
                  className="w-full h-full object-contain p-2"
                />
              </div>
              <div className="px-4 py-3 flex items-center justify-between">
                <span className="font-display text-lg font-bold text-[#fef3c7]">Pablito</span>
                <span className="text-xs font-semibold text-[#fbcfe8]">Galleta Estrella</span>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs sm:text-sm font-medium text-[#e7d7b9]/80 tracking-wide">
          Xbox / Móvil: Cruceta Mover · A Saltar · X Atacar · RB Patada · B Cambiar · Y Dúo · Teclado: WASD / Espacio / J / L Patada / Q / K
        </p>
      </div>
    </div>
  );
}
