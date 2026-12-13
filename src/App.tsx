import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { IntroScreen } from './components/IntroScreen';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { Special3DView } from './components/Special3DView';
import { TitleScreen } from './components/TitleScreen';
import { sound } from './game/audio';
import { GameRunner } from './game/engine';
import { LEVELS } from './game/levels';
import { VIEWPORT_H, VIEWPORT_W } from './game/renderer';
import { GamePhase, GameSettings, HudSnapshot, SaveProgress } from './game/types';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase';

const STORAGE_KEY = 'pablito_pablo_save_v2';
const SETTINGS_KEY = 'pablito_pablo_settings_v1';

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

function getDefaultSettings(): GameSettings {
  const showPad =
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 1024
      : true;
  return {
    volume: 0.8,
    voiceEnabled: true,
    targetFps: 80,
    showGamepad: showPad,
  };
}

function loadSettings(): GameSettings {
  const fallback = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      const fps = parsed.targetFps === 60 || parsed.targetFps === 80 || parsed.targetFps === 120 ? parsed.targetFps : 80;
      return {
        volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : fallback.volume,
        voiceEnabled: typeof parsed.voiceEnabled === 'boolean' ? parsed.voiceEnabled : fallback.voiceEnabled,
        targetFps: fps,
        showGamepad: typeof parsed.showGamepad === 'boolean' ? parsed.showGamepad : fallback.showGamepad,
      };
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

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
  const specialRestartRef = useRef<(() => void) | null>(null);
  const campaignPausedByOverlayRef = useRef(false);

  const [save, setSave] = useState<SaveProgress>(() => loadProgress());
  const saveRef = useRef<SaveProgress>(save);
  saveRef.current = save;

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const syncTimerRef = useRef<number | null>(null);

  const [gameMode, setGameMode] = useState<'CAMPAIGN' | 'SPECIAL_3D' | null>(null);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState<boolean>(false);
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    sound.setVolume(settings.volume);
    sound.setVoiceEnabled(settings.voiceEnabled);
    runnerRef.current?.setTargetFps(settings.targetFps);
  }, [settings.volume, settings.voiceEnabled, settings.targetFps]);

  const persistToCloud = useCallback(async (next: SaveProgress) => {
    if (!auth.currentUser) return;
    try {
      const response = await authFetch('/api/progress', {
        method: 'PUT',
        body: JSON.stringify(next),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || 'No se pudo guardar tu progreso en la nube.');
      }
      setAuthError(null);
    } catch (error) {
      console.error('Error syncing progress to server:', error);
      setAuthError('No se pudo guardar tu progreso en la nube.');
    }
  }, []);

  const scheduleCloudSync = useCallback(
    (next: SaveProgress) => {
      if (!auth.currentUser) return;
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
      syncTimerRef.current = window.setTimeout(() => {
        syncTimerRef.current = null;
        void persistToCloud(next);
      }, 300);
    },
    [persistToCloud]
  );

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        return;
      }

      try {
        const res = await authFetch('/api/progress');
        if (!res.ok) {
          throw new Error('No se pudo cargar tu progreso guardado.');
        }
        const data = (await res.json()) as { progress: SaveProgress | null };
        if (!active) return;

        if (data.progress) {
          saveProgress(data.progress);
          setSave(data.progress);
        } else {
          await persistToCloud(saveRef.current);
        }
        setAuthError(null);
      } catch (error) {
        console.error('Error loading cloud progress:', error);
        if (active) {
          setAuthError('No se pudo sincronizar tu progreso. Tus cambios siguen guardados localmente.');
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [persistToCloud]);

  const updateSave = useCallback(
    (updater: (prev: SaveProgress) => SaveProgress) => {
      setSave((prev) => {
        const next = updater(prev);
        saveProgress(next);
        scheduleCloudSync(next);
        return next;
      });
    },
    [scheduleCloudSync]
  );

  const handleSignIn = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error('Google Sign-In failed:', error);
      setAuthError('No se pudo iniciar sesión con Google.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await logOut();
    } catch (error) {
      console.error('Sign-Out failed:', error);
      setAuthError('No se pudo cerrar la sesión.');
    } finally {
      setAuthBusy(false);
    }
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

  const handleBestScore = useCallback(
    (score: number) => {
      updateSave((prev) => ({
        ...prev,
        bestScore: Math.max(prev.bestScore, score),
      }));
    },
    [updateSave]
  );

  const handlePhaseChange = useCallback(
    (nextPhase: GamePhase, snap: HudSnapshot) => {
      setPhase(nextPhase);
      setHud(snap);

      if (nextPhase === 'LEVEL_CLEAR' || nextPhase === 'VICTORY' || nextPhase === 'GAME_OVER') {
        handleBestScore(snap.score);
      }
    },
    [handleBestScore]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const runner = new GameRunner(canvas, setHud, handlePhaseChange, handleRainbowEarned);
    runner.setTargetFps(settings.targetFps);
    runnerRef.current = runner;
    runner.startLoop();

    return () => {
      runner.destroy();
      runnerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handlePhaseChange, handleRainbowEarned]);

  useEffect(() => {
    runnerRef.current?.syncEquipment(
      save.equippedSword,
      save.equippedPabloSkin,
      save.equippedPablitoSkin
    );
  }, [save.equippedSword, save.equippedPabloSkin, save.equippedPablitoSkin]);

  useEffect(() => {
    if (gameMode !== 'CAMPAIGN') return;
    const runner = runnerRef.current;
    if (!runner) return;
    const anyOverlay = shopOpen || settingsOpen;
    if (anyOverlay) {
      if (runner.getPhase() === 'PLAYING') {
        campaignPausedByOverlayRef.current = true;
        runner.setPhase('PAUSED');
      }
    } else if (campaignPausedByOverlayRef.current) {
      campaignPausedByOverlayRef.current = false;
      if (runner.getPhase() === 'PAUSED') {
        runner.setPhase('PLAYING');
      }
    }
  }, [gameMode, shopOpen, settingsOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showIntro || gameMode === 'SPECIAL_3D') return;
      if (settingsOpen) {
        if (e.code === 'Escape') setSettingsOpen(false);
        return;
      }
      if (shopOpen) {
        if (e.code === 'Escape') setShopOpen(false);
        return;
      }
      const runner = runnerRef.current;
      if (!runner) return;
      const currentPhase = runner.getPhase();

      if (currentPhase === 'TITLE_MENU') {
        if (e.code === 'Enter') {
          e.preventDefault();
          setGameMode('SPECIAL_3D');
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
      if (gameMode === 'SPECIAL_3D') return;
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
  }, [gameMode, shopOpen, settingsOpen, showIntro]);

  const handleToggleMute = useCallback(() => {
    const next = !sound.isMuted();
    sound.setMuted(next);
    setMuted(next);
    setHud((prev) => ({ ...prev, muted: next }));
  }, []);

  const handleStartCampaign = useCallback(() => {
    setGameMode('CAMPAIGN');
    runnerRef.current?.startLevel(
      0,
      0,
      0,
      save.equippedSword,
      save.equippedPabloSkin,
      save.equippedPablitoSkin
    );
  }, [save.equippedSword, save.equippedPabloSkin, save.equippedPablitoSkin]);

  const handleStartSpecial3D = useCallback(() => {
    runnerRef.current?.setPhase('TITLE_MENU');
    setGameMode('SPECIAL_3D');
  }, []);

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
    setSettingsOpen(false);
    setShopOpen(false);
    setGameMode(null);
    runnerRef.current?.setPhase('TITLE_MENU');
  }, []);

  const handleRegisterSpecialRestart = useCallback((fn: (() => void) | null) => {
    specialRestartRef.current = fn;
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
          gameMode === 'CAMPAIGN' ? 'block' : 'hidden'
        }`}
      />

      {gameMode === null && showIntro && (
        <IntroScreen
          muted={muted}
          onToggleMute={handleToggleMute}
          onFinish={() => setShowIntro(false)}
        />
      )}

      {gameMode === null && !showIntro && (
        <TitleScreen
          bestScore={save.bestScore}
          rainbowCoins={save.rainbowCoins}
          muted={muted}
          user={user}
          authReady={authReady}
          authBusy={authBusy}
          authError={authError}
          onStartCampaign={handleStartCampaign}
          onStartSpecial3D={handleStartSpecial3D}
          onOpenShop={() => setShopOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onWatchIntro={() => setShowIntro(true)}
          onToggleMute={handleToggleMute}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onDismissAuthError={() => setAuthError(null)}
        />
      )}

      {gameMode === 'CAMPAIGN' && phase === 'PLAYING' && (
        <GameHud
          snap={hud}
          showGamepad={settings.showGamepad}
          onToggleGamepad={() => updateSettings({ showGamepad: !settings.showGamepad })}
          onPause={() => runnerRef.current?.setPhase('PAUSED')}
          onOpenMenu={() => setSettingsOpen(true)}
          onToggleMute={handleToggleMute}
          onSwitchHero={() => runnerRef.current?.triggerAction('switch')}
          onTriggerDuo={() => runnerRef.current?.triggerAction('duo')}
          onTouchHold={(key, active) => {
            if (key !== 'down') runnerRef.current?.setHeldInput(key, active);
          }}
          onTouchAction={(action) => runnerRef.current?.triggerAction(action)}
        />
      )}

      {gameMode === 'CAMPAIGN' && !settingsOpen && !shopOpen && (
        <GameModals
          phase={phase}
          snap={hud}
          totalRainbowCoins={save.rainbowCoins}
          onResume={handleResume}
          onRetryLevel={handleRetryLevel}
          onNextLevel={handleNextLevel}
          onOpenShop={() => setShopOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {gameMode === 'SPECIAL_3D' && (
        <Special3DView
          equippedSword={save.equippedSword}
          equippedPabloSkin={save.equippedPabloSkin}
          equippedPablitoSkin={save.equippedPablitoSkin}
          totalRainbowCoins={save.rainbowCoins}
          settings={settings}
          shopOpen={shopOpen}
          settingsOpen={settingsOpen}
          onToggleGamepad={() => updateSettings({ showGamepad: !settings.showGamepad })}
          onToggleMute={handleToggleMute}
          onOpenShop={() => setShopOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onRainbowEarned={handleRainbowEarned}
          onBestScore={handleBestScore}
          onQuitToTitle={handleQuitToTitle}
          onRegisterRestart={handleRegisterSpecialRestart}
        />
      )}

      <SettingsModal
        open={settingsOpen}
        inGame={gameMode !== null}
        settings={settings}
        muted={muted}
        onChangeSettings={updateSettings}
        onToggleMute={handleToggleMute}
        onOpenShop={() => setShopOpen(true)}
        onRestart={
          gameMode === 'SPECIAL_3D'
            ? () => specialRestartRef.current?.()
            : gameMode === 'CAMPAIGN'
              ? handleRetryLevel
              : undefined
        }
        onQuitToTitle={gameMode !== null ? handleQuitToTitle : undefined}
        onClose={() => setSettingsOpen(false)}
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
