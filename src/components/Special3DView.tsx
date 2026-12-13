import { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../game/audio';
import { Special3DRunner } from '../game/special3d/Special3DLevel';
import { GamePhase, GameSettings, HudSnapshot } from '../game/types';
import { GameHud } from './GameHud';
import { GameModals } from './GameModals';

interface Special3DViewProps {
  equippedSword: string;
  equippedPabloSkin: string;
  equippedPablitoSkin: string;
  totalRainbowCoins: number;
  settings: GameSettings;
  shopOpen: boolean;
  settingsOpen: boolean;
  onToggleGamepad: () => void;
  onToggleMute: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onRainbowEarned: (amount: number) => void;
  onBestScore: (score: number) => void;
  onQuitToTitle: () => void;
  onRegisterRestart: (restartFn: (() => void) | null) => void;
}

const INITIAL_SPECIAL_HUD: HudSnapshot = {
  phase: 'PLAYING',
  levelIndex: 99,
  levelName: 'Nivel Especial 3D: One More Time',
  levelSubtitle: 'Fábrica Musical 3D · Lava y Portales',
  musicLabel: 'One More Time (Original)',
  activeHero: 'pablo',
  hp: 8,
  maxHp: 8,
  duoCharge: 65,
  coins: 0,
  rainbowCoins: 0,
  score: 0,
  defeatedCount: 0,
  brothersSaved: 0,
  totalBrothers: 4,
  progressPct: 0,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 0,
  boss2Name: null,
  boss2Hp: 0,
  boss2MaxHp: 0,
  rayitos: 0,
  lastDefeatedBy: null,
  muted: false,
  levelTimeSec: 0,
};

export function Special3DView({
  equippedSword,
  equippedPabloSkin,
  equippedPablitoSkin,
  totalRainbowCoins,
  settings,
  shopOpen,
  settingsOpen,
  onToggleGamepad,
  onToggleMute,
  onOpenShop,
  onOpenSettings,
  onRainbowEarned,
  onBestScore,
  onQuitToTitle,
  onRegisterRestart,
}: Special3DViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const runnerRef = useRef<Special3DRunner | null>(null);
  const pausedByOverlayRef = useRef(false);

  const [snap, setSnap] = useState<HudSnapshot>(() => ({
    ...INITIAL_SPECIAL_HUD,
    muted: sound.isMuted(),
  }));
  const [phase, setPhase] = useState<GamePhase>('PLAYING');

  const onRainbowRef = useRef(onRainbowEarned);
  onRainbowRef.current = onRainbowEarned;
  const onBestScoreRef = useRef(onBestScore);
  onBestScoreRef.current = onBestScore;

  const handlePhaseChange = useCallback((nextPhase: GamePhase, nextSnap: HudSnapshot) => {
    setPhase(nextPhase);
    setSnap(nextSnap);
    if (nextPhase === 'VICTORY' || nextPhase === 'GAME_OVER') {
      onBestScoreRef.current(nextSnap.score);
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const runner = new Special3DRunner(
      container,
      equippedSword,
      equippedPabloSkin,
      equippedPablitoSkin,
      setSnap,
      handlePhaseChange,
      (amount) => onRainbowRef.current(amount)
    );
    runner.setTargetFps(settings.targetFps);
    runnerRef.current = runner;
    onRegisterRestart(() => runner.resetRun());

    return () => {
      onRegisterRestart(null);
      runner.destroy();
      runnerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handlePhaseChange, onRegisterRestart]);

  useEffect(() => {
    runnerRef.current?.syncEquipment(equippedSword, equippedPabloSkin, equippedPablitoSkin);
  }, [equippedSword, equippedPabloSkin, equippedPablitoSkin]);

  useEffect(() => {
    runnerRef.current?.setTargetFps(settings.targetFps);
  }, [settings.targetFps]);

  useEffect(() => {
    setSnap((prev) => ({ ...prev, muted: sound.isMuted() }));
  }, [settings.volume]);

  useEffect(() => {
    const runner = runnerRef.current;
    if (!runner) return;
    const anyOverlay = shopOpen || settingsOpen;
    if (anyOverlay) {
      if (runner.getPhase() === 'PLAYING') {
        pausedByOverlayRef.current = true;
        runner.setPhase('PAUSED');
      }
    } else if (pausedByOverlayRef.current) {
      pausedByOverlayRef.current = false;
      if (runner.getPhase() === 'PAUSED') {
        runner.setPhase('PLAYING');
      }
    }
  }, [shopOpen, settingsOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const runner = runnerRef.current;
      if (!runner || shopOpen || settingsOpen) return;
      const currentPhase = runner.getPhase();

      if (e.code === 'Escape') {
        e.preventDefault();
        if (currentPhase === 'PLAYING') {
          runner.setPhase('PAUSED');
        } else if (currentPhase === 'PAUSED') {
          runner.setPhase('PLAYING');
        }
        return;
      }

      if (currentPhase !== 'PLAYING') return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        runner.setHeldInput('left', true);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        runner.setHeldInput('right', true);
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) runner.setHeldInput('jumpHeld', true);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        runner.setHeldInput('down', true);
      } else if (e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'KeyF') {
        e.preventDefault();
        if (!e.repeat) runner.triggerAction('attack');
      } else if (e.code === 'KeyL' || e.code === 'KeyC') {
        e.preventDefault();
        if (!e.repeat) runner.triggerAction('kick');
      } else if (e.code === 'KeyQ' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        e.preventDefault();
        if (!e.repeat) runner.triggerAction('switch');
      } else if (e.code === 'KeyK' || e.code === 'KeyX' || e.code === 'KeyE') {
        e.preventDefault();
        if (!e.repeat) runner.triggerAction('duo');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const runner = runnerRef.current;
      if (!runner) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        runner.setHeldInput('left', false);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        runner.setHeldInput('right', false);
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        runner.setHeldInput('jumpHeld', false);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        runner.setHeldInput('down', false);
      }
    };

    const onBlur = () => {
      runnerRef.current?.clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [shopOpen, settingsOpen]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#060d18]">
      <div
        ref={mountRef}
        onPointerDown={(e) => {
          if (e.button === 0 && runnerRef.current?.getPhase() === 'PLAYING') {
            runnerRef.current.triggerAction('attack');
          }
        }}
        className="w-full h-full"
      />

      {phase === 'PLAYING' && (
        <GameHud
          snap={snap}
          showGamepad={settings.showGamepad}
          onToggleGamepad={onToggleGamepad}
          onPause={() => runnerRef.current?.setPhase('PAUSED')}
          onOpenMenu={onOpenSettings}
          onToggleMute={onToggleMute}
          onSwitchHero={() => runnerRef.current?.triggerAction('switch')}
          onTriggerDuo={() => runnerRef.current?.triggerAction('duo')}
          onTouchHold={(key, active) => runnerRef.current?.setHeldInput(key, active)}
          onTouchAction={(action) => runnerRef.current?.triggerAction(action)}
        />
      )}

      {!settingsOpen && !shopOpen && (
        <GameModals
          phase={phase}
          snap={snap}
          totalRainbowCoins={totalRainbowCoins}
          onResume={() => runnerRef.current?.setPhase('PLAYING')}
          onRetryLevel={() => runnerRef.current?.resetRun()}
          onNextLevel={onQuitToTitle}
          onOpenShop={onOpenShop}
          onOpenSettings={onOpenSettings}
          onQuitToTitle={onQuitToTitle}
        />
      )}
    </div>
  );
}
