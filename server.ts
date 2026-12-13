import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getOrCreateUser, getProgressForUid, saveProgressForUid } from './src/db/progress.ts';
import type { SaveProgress } from './src/game/types.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function sanitizeSaveProgress(raw: unknown): SaveProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const toSafeInt = (val: unknown, fallback: number, min = 0, max = 1_000_000_000) => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(val)));
  };

  const toStringList = (val: unknown, fallback: string[]) => {
    if (!Array.isArray(val)) return fallback;
    const filtered = val.filter((item): item is string => typeof item === 'string' && item.length > 0 && item.length <= 64);
    return filtered.length > 0 ? Array.from(new Set(filtered)) : fallback;
  };

  const toSafeId = (val: unknown, fallback: string) =>
    typeof val === 'string' && val.length > 0 && val.length <= 64 ? val : fallback;

  const ownedSwords = toStringList(obj['ownedSwords'], ['bronze']);
  const equippedSword = toSafeId(obj['equippedSword'], ownedSwords[0]);
  const ownedPabloSkins = toStringList(obj['ownedPabloSkins'], ['red_guard']);
  const equippedPabloSkin = toSafeId(obj['equippedPabloSkin'], ownedPabloSkins[0]);
  const ownedPablitoSkins = toStringList(obj['ownedPablitoSkins'], ['pink_guard']);
  const equippedPablitoSkin = toSafeId(obj['equippedPablitoSkin'], ownedPablitoSkins[0]);

  return {
    unlockedLevel: toSafeInt(obj['unlockedLevel'], 5, 0, 5),
    bestScore: toSafeInt(obj['bestScore'], 0),
    rainbowCoins: toSafeInt(obj['rainbowCoins'], 0),
    ownedSwords: ownedSwords.includes(equippedSword) ? ownedSwords : [...ownedSwords, equippedSword],
    equippedSword,
    ownedPabloSkins: ownedPabloSkins.includes(equippedPabloSkin) ? ownedPabloSkins : [...ownedPabloSkins, equippedPabloSkin],
    equippedPabloSkin,
    ownedPablitoSkins: ownedPablitoSkins.includes(equippedPablitoSkin) ? ownedPablitoSkins : [...ownedPablitoSkins, equippedPablitoSkin],
    equippedPablitoSkin,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/progress', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const displayName = typeof req.user!.name === 'string' ? req.user!.name : null;
      await getOrCreateUser(uid, email, displayName);
      const progress = await getProgressForUid(uid);
      res.json({ progress });
    } catch (error: unknown) {
      console.error('Failed to fetch player progress:', error);
      const message = error instanceof Error ? error.message : 'No se pudo cargar tu progreso.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/progress', requireAuth, async (req: AuthRequest, res) => {
    const sanitized = sanitizeSaveProgress(req.body);
    if (!sanitized) {
      res.status(400).json({ error: 'Datos de progreso inválidos.' });
      return;
    }

    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const displayName = typeof req.user!.name === 'string' ? req.user!.name : null;
      const saved = await saveProgressForUid(uid, email, displayName, sanitized);
      res.json({ progress: saved });
    } catch (error: unknown) {
      console.error('Failed to save player progress:', error);
      const message = error instanceof Error ? error.message : 'No se pudo guardar tu progreso.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
