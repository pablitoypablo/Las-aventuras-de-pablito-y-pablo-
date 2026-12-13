import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { ShopModal } from './components/ShopModal';
import { TitleScreen } from './components/TitleScreen';
import { sound } from './game/audio';
import { GameRunner } from './game/engine';
import { LEVELS } from './game/levels';
import { VIEWPORT_H, VIEWPORT_W } from './game/renderer';
import { GamePhase, HudSnapshot, SaveProgress } from './game/types';

const STORAGE_KEY = 'pablito_pablo_save_v2';

const DEFAULT_SAVE: SaveProgress = {
  unlockedLevel: 5,
  bestScore: 0,
  rainbowCoins: 0,
  ownedSwords: ['bronze'],
  equippedSword: 'bronze',
  ownedPabloSkins: ['red_guard'],
  equippedPabloSkin: 'red_guard',
  ownedPablitoSkins: ['pink_guard'],
  equippedPablitoSkin: 'pink_guard',
};

function loadProgress(): SaveProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveProgress>;
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        ownedSwords: Array.isArray(parsed.ownedSwords) ? parsed.ownedSwords : ['bronze'],
        ownedPabloSkins: Array.isArray(parsed.ownedPabloSkins) ? parsed.ownedPabloSkins : ['red_guard'],
        ownedPablitoSkins: Array.isArray(parsed.ownedPablitoSkins) ? parsed.ownedPablitoSkins : ['pink_guard'],
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SAVE;
}

function saveProgress(progress: SaveProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE_MENU',
  levelIndex: 0,
  levelName: LEVELS[0].name,
  levelSubtitle: LEVELS[0].subtitle,
  musicLabel: LEVELS[0].musicLabel,
  activeHero: 'pablo',
  hp: 6,
  maxHp: 6,
  duoCharge: 40,
  coins: 0,
  rainbowCoins: 0,
  score: 0,
  defeatedCount: 0,
  brothersSaved: 0,
  totalBrothers: 2,
  progressPct: 0,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 0,
  lastDefeatedBy: null,
  muted: false,
  levelTimeSec: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runnerRef = useRef<GameRunner | null>(null);

  const [save, setSave] = useState<SaveProgress>(() => loadProgress());
  const [selectedLevel, setSelectedLevel] = useState<number>(0);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState<boolean>(false);
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [showGamepad, setShowGamepad] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 1024
      : true
  );

  const updateSave = useCallback((updater: (prev: SaveProgress) => SaveProgress) => {
    setSave((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const handleRainbowEarned = useCallback(
    (amount: number) => {
      updateSave((prev) => ({
        ...prev,
        rainbowCoins: prev.rainbowCoins + amount,
      }));
    },
    [updateSave]
  );

  const handlePhaseChange = useCallback(
    (nextPhase: GamePhase, snap: HudSnapshot) => {
      setPhase(nextPhase);
      setHud(snap);

      if (nextPhase === 'LEVEL_CLEAR' || nextPhase === 'VICTORY' || nextPhase === 'GAME_OVER') {
        updateSave((prev) => ({
          ...prev,
          bestScore: Math.max(prev.bestScore, snap.score),
        }));
      }
    },
    [updateSave]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const runner = new GameRunner(canvas, setHud, handlePhaseChange, handleRainbowEarned);
    runnerRef.current = runner;
    runner.startLoop();

    return () => {
      runner.destroy();
      runnerRef.current = null;
    };
  }, [handlePhaseChange, handleRainbowEarned]);

  useEffect(() => {
    runnerRef.current?.syncEquipment(
      save.equippedSword,
      save.equippedPabloSkin,
      save.equippedPablitoSkin
    );
  }, [save.equippedSword, save.equippedPabloSkin, save.equippedPablitoSkin]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const runner = runnerRef.current;
      if (!runner) return;
      if (shopOpen) {
        if (e.code === 'Escape') setShopOpen(false);
        return;
      }
      const currentPhase = runner.getPhase();

      if (currentPhase === 'TITLE_MENU') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          runner.startLevel(
            selectedLevel,
            0,
            0,
            save.equippedSword,
            save.equippedPabloSkin,
            save.equippedPablitoSkin
          );
        }
        return;
      }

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
  }, [selectedLevel, shopOpen, save.equippedSword, save.equippedPabloSkin, save.equippedPablitoSkin]);

  const handleToggleMute = useCallback(() => {
    const next = !sound.isMuted();
    sound.setMuted(next);
    setMuted(next);
    setHud((prev) => ({ ...prev, muted: next }));
  }, []);

  const handleStartGame = useCallback(
    (levelIdx: number) => {
      runnerRef.current?.startLevel(
        levelIdx,
        0,
        0,
        save.equippedSword,
        save.equippedPabloSkin,
        save.equippedPablitoSkin
      );
    },
    [save.equippedSword, save.equippedPabloSkin, save.equippedPablitoSkin]
  );

  const handleCanvasPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const runner = runnerRef.current;
    if (!runner || runner.getPhase() !== 'PLAYING') return;
    if (e.button === 0) {
      runner.triggerAction('attack');
    }
  }, []);

  const handleResume = useCallback(() => {
    runnerRef.current?.setPhase('PLAYING');
  }, []);

  const handleRetryLevel = useCallback(() => {
    const runner = runnerRef.current;
    if (!runner) return;
    const idx = phase === 'VICTORY' ? 0 : hud.levelIndex;
    runner.startLevel(
      idx,
      0,
      0,
      save.equippedSword,
      save.equippedPabloSkin,
      save.equippedPablitoSkin
    );
  }, [hud.levelIndex, phase, save.equippedSword, save.equippedPabloSkin, save.equippedPablitoSkin]);

  const handleNextLevel = useCallback(() => {
    const runner = runnerRef.current;
    if (!runner) return;
    const nextIdx = Math.min(LEVELS.length - 1, hud.levelIndex + 1);
    setSelectedLevel(nextIdx);
    runner.startLevel(
      nextIdx,
      hud.score,
      hud.coins,
      save.equippedSword,
      save.equippedPabloSkin,
      save.equippedPablitoSkin
    );
  }, [hud.coins, hud.levelIndex, hud.score, save.equippedSword, save.equippedPabloSkin, save.equippedPablitoSkin]);

  const handleQuitToTitle = useCallback(() => {
    runnerRef.current?.setPhase('TITLE_MENU');
  }, []);

  const handleBuyOrEquipSword = useCallback(
    (swordId: string, price: number) => {
      updateSave((prev) => {
        if (prev.ownedSwords.includes(swordId)) {
          return { ...prev, equippedSword: swordId };
        }
        if (prev.rainbowCoins < price) return prev;
        sound.coin(true);
        return {
          ...prev,
          rainbowCoins: prev.rainbowCoins - price,
          ownedSwords: [...prev.ownedSwords, swordId],
          equippedSword: swordId,
        };
      });
    },
    [updateSave]
  );

  const handleBuyOrEquipPabloSkin = useCallback(
    (skinId: string, price: number) => {
      updateSave((prev) => {
        if (prev.ownedPabloSkins.includes(skinId)) {
          return { ...prev, equippedPabloSkin: skinId };
        }
        if (prev.rainbowCoins < price) return prev;
        sound.coin(true);
        return {
          ...prev,
          rainbowCoins: prev.rainbowCoins - price,
          ownedPabloSkins: [...prev.ownedPabloSkins, skinId],
          equippedPabloSkin: skinId,
        };
      });
    },
    [updateSave]
  );

  const handleBuyOrEquipPablitoSkin = useCallback(
    (skinId: string, price: number) => {
      updateSave((prev) => {
        if (prev.ownedPablitoSkins.includes(skinId)) {
          return { ...prev, equippedPablitoSkin: skinId };
        }
        if (prev.rainbowCoins < price) return prev;
        sound.coin(true);
        return {
          ...prev,
          rainbowCoins: prev.rainbowCoins - price,
          ownedPablitoSkins: [...prev.ownedPablitoSkins, skinId],
          equippedPablitoSkin: skinId,
        };
      });
    },
    [updateSave]
  );

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#120e0b] flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={VIEWPORT_W}
        height={VIEWPORT_H}
        onPointerDown={handleCanvasPointerDown}
        className={`w-full h-full object-contain bg-[#120e0b] italic font-['Times_New_Roman'] ${
          phase === 'TITLE_MENU' ? 'hidden' : 'block'
        }`}
      />

      {phase === 'TITLE_MENU' && (
        <TitleScreen
          selectedLevel={selectedLevel}
          bestScore={save.bestScore}
          rainbowCoins={save.rainbowCoins}
          muted={muted}
          onSelectLevel={setSelectedLevel}
          onStartGame={handleStartGame}
          onOpenShop={() => setShopOpen(true)}
          onToggleMute={handleToggleMute}
        />
      )}

      {phase === 'PLAYING' && (
        <GameHud
          snap={hud}
          showGamepad={showGamepad}
          onToggleGamepad={() => setShowGamepad((v) => !v)}
          onPause={() => runnerRef.current?.setPhase('PAUSED')}
          onToggleMute={handleToggleMute}
          onSwitchHero={() => runnerRef.current?.triggerAction('switch')}
          onTriggerDuo={() => runnerRef.current?.triggerAction('duo')}
          onTouchHold={(key, active) => runnerRef.current?.setHeldInput(key, active)}
          onTouchAction={(action) => runnerRef.current?.triggerAction(action)}
        />
      )}

      <GameModals
        phase={phase}
        snap={hud}
        totalRainbowCoins={save.rainbowCoins}
        onResume={handleResume}
        onRetryLevel={handleRetryLevel}
        onNextLevel={handleNextLevel}
        onOpenShop={() => setShopOpen(true)}
        onQuitToTitle={handleQuitToTitle}
      />

      <ShopModal
        open={shopOpen}
        save={save}
        onClose={() => setShopOpen(false)}
        onBuyOrEquipSword={handleBuyOrEquipSword}
        onBuyOrEquipPabloSkin={handleBuyOrEquipPabloSkin}
        onBuyOrEquipPablitoSkin={handleBuyOrEquipPablitoSkin}
      />
    </main>
  );
}
