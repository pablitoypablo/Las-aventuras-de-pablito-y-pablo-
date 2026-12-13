import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Play, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { sound } from '../game/audio';
import { INTRO_SCENE_METAS, IntroAnimator } from '../game/introScene';
import { renderWorld, VIEWPORT_H, VIEWPORT_W } from '../game/renderer';

interface IntroScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onFinish: () => void;
}

const PABLO_IMAGE_URL = '/assets/aistudio/20261213_161107_ef622846.jpg';
const PABLITO_IMAGE_URL =
  '/assets/aistudio/Peluche-Guardia-Rojo-Serie-Juego-del-Calamar-El-Juego-Del-Calamar-1-27373_640d362f.jpg';

export function IntroScreen({ muted, onToggleMute, onFinish }: IntroScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animatorRef = useRef<IntroAnimator | null>(null);
  const audioUnlockedRef = useRef(false);

  const [sceneIndex, setSceneIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const scene = INTRO_SCENE_METAS[sceneIndex];
  const isLast = sceneIndex === INTRO_SCENE_METAS.length - 1;

  const unlockIntroAudio = useCallback(() => {
    if (audioUnlockedRef.current || muted) return;
    audioUnlockedRef.current = true;
    sound.startMusic('forest');
  }, [muted]);

  const exitIntro = useCallback(
    (playFanfare: boolean) => {
      sound.stopMusic();
      if (playFanfare) {
        sound.levelClear();
      } else {
        sound.switchHero();
      }
      onFinish();
    },
    [onFinish]
  );

  const handleNext = useCallback(() => {
    unlockIntroAudio();
    if (isLast) {
      exitIntro(true);
      return;
    }
    setSceneIndex((prev) => Math.min(INTRO_SCENE_METAS.length - 1, prev + 1));
  }, [exitIntro, isLast, unlockIntroAudio]);

  const handlePrev = useCallback(() => {
    unlockIntroAudio();
    setSceneIndex((prev) => Math.max(0, prev - 1));
  }, [unlockIntroAudio]);

  const handleSkip = useCallback(() => {
    exitIntro(false);
  }, [exitIntro]);

  // Initialize 60fps IntroAnimator & canvas render loop
  useEffect(() => {
    const animator = new IntroAnimator({
      onSlash: () => {
        if (audioUnlockedRef.current) sound.swordSlash();
      },
      onCookieShot: () => {
        if (audioUnlockedRef.current) sound.slingshot();
      },
      onKick: () => {
        if (audioUnlockedRef.current) sound.kick();
      },
      onBoxBreak: () => {
        if (audioUnlockedRef.current) sound.boxBreak();
      },
      onBrotherSaved: () => {
        if (audioUnlockedRef.current) sound.brotherSaved();
      },
      onRainbowBurst: () => {
        if (audioUnlockedRef.current) sound.rainbowCoin(true);
      },
      onBossStomp: () => {
        if (audioUnlockedRef.current) sound.hitEnemy(true);
      },
      onDuoPower: () => {
        if (audioUnlockedRef.current) sound.duoAttack();
      },
    });
    animatorRef.current = animator;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (!prefersReducedMotion) {
        animator.step(dt);
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        renderWorld(ctx, animator.getState(), ts / 1000);
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      sound.stopMusic();
      animatorRef.current = null;
    };
  }, [prefersReducedMotion]);

  // Sync animator scene whenever sceneIndex changes
  useEffect(() => {
    const animator = animatorRef.current;
    if (!animator) return;
    animator.setScene(sceneIndex);
    if (prefersReducedMotion) {
      // Advance cleanly to showcase pose when reduced motion is enabled
      for (let i = 0; i < 48; i++) {
        animator.step(0.05);
      }
    }
  }, [prefersReducedMotion, sceneIndex]);

  // Auto-advance scenes smoothly
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => {
      if (isLast) {
        sound.stopMusic();
        onFinish();
      } else {
        setSceneIndex((prev) => Math.min(INTRO_SCENE_METAS.length - 1, prev + 1));
      }
    }, scene.durationSec * 1000);
    return () => window.clearTimeout(timer);
  }, [isLast, onFinish, paused, scene.durationSec, sceneIndex]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        handleSkip();
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, handleSkip]);

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#0e0a08] select-none"
      onPointerDown={unlockIntroAudio}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Live 60fps Animated Game Cutscene Canvas */}
      <canvas
        ref={canvasRef}
        width={VIEWPORT_W}
        height={VIEWPORT_H}
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Contrast Scrims keeping top/left readable while leaving action stage bright */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#0d0907]/85 via-[#0d0907]/25 to-[#0d0907]/75 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0d0907]/82 via-[#0d0907]/30 to-transparent pointer-events-none"
      />

      {/* Top Controls: Scene Progress + Mute + Skip */}
      <header className="relative z-20 flex items-center justify-between gap-4 px-5 pt-4 sm:px-10 sm:pt-6">
        <div
          className="flex items-center gap-2 flex-1 max-w-md"
          role="tablist"
          aria-label="Escenas de animación"
        >
          {INTRO_SCENE_METAS.map((item, idx) => {
            const active = idx === sceneIndex;
            const passed = idx < sceneIndex;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Ir a ${item.chapter}`}
                onClick={() => {
                  unlockIntroAudio();
                  setSceneIndex(idx);
                }}
                className="group flex-1 py-2 cursor-pointer"
              >
                <span className="block h-1.5 w-full rounded-full bg-[#f5e7c6]/25 overflow-hidden">
                  <span
                    className={`block h-full rounded-full transition-all duration-300 ${
                      passed
                        ? 'w-full bg-[#fbbf24]'
                        : active
                          ? 'w-full bg-gradient-to-r from-[#fbbf24] to-[#f472b6]'
                          : 'w-0 bg-transparent group-hover:w-1/2 group-hover:bg-[#f5e7c6]/45'
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onToggleMute();
              if (muted) {
                audioUnlockedRef.current = true;
                sound.startMusic('forest');
              }
            }}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#1c1612]/85 border border-[#f5e7c6]/20 text-[#f7f2e7] hover:bg-[#2a211b] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={handleSkip}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1c1612]/85 border border-[#f5e7c6]/25 text-xs sm:text-sm font-semibold text-[#f5e7c6] hover:bg-[#2b221c] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Saltar intro</span>
            <SkipForward className="w-4 h-4 text-[#fbbf24]" />
          </button>
        </div>
      </header>

      {/* Upper Narrative Overlay + Character Badges (leaves ground action unobstructed) */}
      <div className="relative z-10 flex flex-col justify-between h-[calc(100%-76px)] px-5 pb-5 pt-3 sm:px-10 sm:pb-8 pointer-events-none">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 max-w-6xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={scene.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl space-y-2.5 pointer-events-auto"
            >
              <p className="text-xs sm:text-sm font-semibold text-[#fbbf24] tracking-wide">
                {scene.chapter}
              </p>

              <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold text-[#fef3c7] leading-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]">
                {scene.title}
              </h1>

              <p className="text-xs sm:text-base text-[#f7ebd4] leading-relaxed max-w-lg drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                {scene.narration}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Animated Plush Duo Showcase in Top Right */}
          <AnimatePresence mode="wait">
            {sceneIndex === 0 && (
              <motion.div
                key="plush-duo"
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92, x: 16 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="hidden sm:flex items-center gap-3 self-start"
              >
                <div className="w-24 rounded-xl bg-[#1b1511]/90 border border-[#f5e7c6]/25 overflow-hidden shadow-xl">
                  <div className="aspect-square bg-[#14100d]">
                    <img
                      src={PABLO_IMAGE_URL}
                      alt="Pablo"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="py-1 text-center text-xs font-bold text-[#fef3c7]">Pablo</p>
                </div>

                <div className="w-24 rounded-xl bg-[#1b1511]/90 border border-[#f5e7c6]/25 overflow-hidden shadow-xl">
                  <div className="aspect-square bg-white">
                    <img
                      src={PABLITO_IMAGE_URL}
                      alt="Pablito"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <p className="py-1 text-center text-xs font-bold text-[#fef3c7]">Pablito</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 max-w-6xl w-full mx-auto pointer-events-auto">
          <p className="text-xs text-[#e7d7b9]/85 tabular-nums">
            Escena {sceneIndex + 1} de {INTRO_SCENE_METAS.length} · Toca la pantalla para activar música y efectos
          </p>

          <div className="flex items-center gap-2.5">
            {sceneIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Escena anterior"
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1c1612]/90 border border-[#f5e7c6]/25 text-xs sm:text-sm font-semibold text-[#f5e7c6] hover:bg-[#2a211b] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#171009] font-extrabold text-xs sm:text-sm shadow-[0_8px_24px_rgba(217,119,6,0.45)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              {isLast ? (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Entrar al Juego</span>
                </>
              ) : (
                <>
                  <span>Siguiente escena</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
