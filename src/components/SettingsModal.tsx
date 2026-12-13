import {
  Volume2,
  VolumeX,
  SlidersHorizontal,
  ShoppingBag,
  RotateCcw,
  Home,
  X,
  Play,
  Gamepad2,
  Mic,
  Gauge,
} from 'lucide-react';
import { GameSettings } from '../game/types';

interface SettingsModalProps {
  open: boolean;
  inGame: boolean;
  settings: GameSettings;
  muted: boolean;
  onChangeSettings: (patch: Partial<GameSettings>) => void;
  onToggleMute: () => void;
  onOpenShop: () => void;
  onRestart?: () => void;
  onQuitToTitle?: () => void;
  onClose: () => void;
}

const FPS_OPTIONS: (60 | 80 | 120)[] = [60, 80, 120];

export function SettingsModal({
  open,
  inGame,
  settings,
  muted,
  onChangeSettings,
  onToggleMute,
  onOpenShop,
  onRestart,
  onQuitToTitle,
  onClose,
}: SettingsModalProps) {
  if (!open) return null;

  const volPct = Math.round(settings.volume * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-[#1b1511] border border-[#f5e7c6]/22 p-5 sm:p-6 shadow-2xl text-[#f7f2e7]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#f5e7c6]/12 pb-3.5">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-[#fbbf24]" />
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fef3c7]">
              Menú y Configuración
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#2a211b] border border-[#f5e7c6]/15 text-[#f7f2e7] hover:bg-[#3a2d24] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Audio & Volume */}
        <div className="mt-4 space-y-4">
          <div className="rounded-xl bg-[#14100d] border border-[#f5e7c6]/12 p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#fef3c7]">
                {muted || volPct === 0 ? (
                  <VolumeX className="w-4 h-4 text-[#fb7185]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#38bdf8]" />
                )}
                <span>Volumen General</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-[#fbbf24] tabular-nums">
                  {muted ? 'Silenciado' : `${volPct}%`}
                </span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    muted
                      ? 'bg-[#881337] border-[#fb7185]/50 text-[#ffe4e6]'
                      : 'bg-[#2a211b] border-[#f5e7c6]/20 text-[#f7f2e7] hover:bg-[#382b23]'
                  }`}
                >
                  {muted ? 'Activar' : 'Silenciar'}
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={muted ? 0 : volPct}
              onChange={(e) => {
                const nextVol = Number(e.target.value) / 100;
                if (muted && nextVol > 0) {
                  onToggleMute();
                }
                onChangeSettings({ volume: nextVol });
              }}
              aria-label="Volumen general"
              className="w-full accent-[#fbbf24] cursor-pointer"
            />
          </div>

          {/* Spanish Dubbing Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#14100d] border border-[#f5e7c6]/12 p-3.5">
            <div className="flex items-center gap-2.5">
              <Mic className="w-4 h-4 text-[#f472b6] shrink-0" />
              <div>
                <div className="text-sm font-bold text-[#fef3c7]">Doblaje de Pablo y Pablito</div>
                <div className="text-xs text-[#e7d7b9]/70">Voces en español durante la aventura</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChangeSettings({ voiceEnabled: !settings.voiceEnabled })}
              className={`min-w-[82px] px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer ${
                settings.voiceEnabled
                  ? 'bg-[#15803d] border-[#4ade80]/60 text-white'
                  : 'bg-[#2a211b] border-[#f5e7c6]/20 text-[#e7d7b9]/75'
              }`}
            >
              {settings.voiceEnabled ? 'Activado' : 'Apagado'}
            </button>
          </div>

          {/* Target FPS Selector */}
          <div className="rounded-xl bg-[#14100d] border border-[#f5e7c6]/12 p-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#fef3c7] mb-2.5">
              <Gauge className="w-4 h-4 text-[#4ade80]" />
              <span>Fluidez del Juego (FPS)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {FPS_OPTIONS.map((fps) => {
                const active = settings.targetFps === fps;
                return (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => onChangeSettings({ targetFps: fps })}
                    className={`py-2 px-2 rounded-lg text-xs font-extrabold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#d97706] border-[#fde047] text-[#140f0a]'
                        : 'bg-[#241c17] border-[#f5e7c6]/15 text-[#e7d7b9] hover:bg-[#322620]'
                    }`}
                  >
                    {fps === 120 ? 'Máximo (120)' : `${fps} FPS`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* On-Screen Xbox Controls Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#14100d] border border-[#f5e7c6]/12 p-3.5">
            <div className="flex items-center gap-2.5">
              <Gamepad2 className="w-4 h-4 text-[#fbbf24] shrink-0" />
              <div>
                <div className="text-sm font-bold text-[#fef3c7]">Controles Xbox en Pantalla</div>
                <div className="text-xs text-[#e7d7b9]/70">Cruceta táctil y botones A/B/X/Y/RB</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChangeSettings({ showGamepad: !settings.showGamepad })}
              className={`min-w-[82px] px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer ${
                settings.showGamepad
                  ? 'bg-[#15803d] border-[#4ade80]/60 text-white'
                  : 'bg-[#2a211b] border-[#f5e7c6]/20 text-[#e7d7b9]/75'
              }`}
            >
              {settings.showGamepad ? 'Visible' : 'Oculto'}
            </button>
          </div>
        </div>

        {/* Navigation & Shop Actions */}
        <div className="mt-5 flex flex-col gap-2.5 border-t border-[#f5e7c6]/12 pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShop();
            }}
            className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-[#241c17] border border-[#f472b6]/45 text-[#fef3c7] font-bold text-sm hover:bg-[#322620] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#f472b6]" />
            <span>Tienda de Espadas y Skins</span>
          </button>

          {inGame && onRestart && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRestart();
              }}
              className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-[#2a211b] border border-[#f5e7c6]/18 text-[#f7f2e7] font-bold text-sm hover:bg-[#362a22] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reiniciar Nivel</span>
            </button>
          )}

          {inGame && onQuitToTitle && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onQuitToTitle();
              }}
              className="min-h-[44px] flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-[#3b1515]/85 border border-[#f87171]/35 text-[#fee2e2] font-bold text-sm hover:bg-[#4c1d1d] transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Salir al Menú Principal</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#140f0a] font-extrabold text-sm hover:brightness-110 transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{inGame ? 'Continuar Jugando' : 'Guardar y Cerrar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
