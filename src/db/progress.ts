import { eq } from 'drizzle-orm';
import type { SaveProgress } from '../game/types.ts';
import { db } from './index.ts';
import { playerProgress, users } from './schema.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getProgressForUid(uid: string): Promise<SaveProgress | null> {
  try {
    const rows = await db
      .select({
        unlockedLevel: playerProgress.unlockedLevel,
        bestScore: playerProgress.bestScore,
        rainbowCoins: playerProgress.rainbowCoins,
        ownedSwords: playerProgress.ownedSwords,
        equippedSword: playerProgress.equippedSword,
        ownedPabloSkins: playerProgress.ownedPabloSkins,
        equippedPabloSkin: playerProgress.equippedPabloSkin,
        ownedPablitoSkins: playerProgress.ownedPablitoSkins,
        equippedPablitoSkin: playerProgress.equippedPablitoSkin,
      })
      .from(playerProgress)
      .innerJoin(users, eq(playerProgress.userId, users.id))
      .where(eq(users.uid, uid))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('Database progress lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function saveProgressForUid(
  uid: string,
  email: string,
  displayName: string | null | undefined,
  progress: SaveProgress,
): Promise<SaveProgress> {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const now = new Date();
    const result = await db
      .insert(playerProgress)
      .values({
        userId: user.id,
        unlockedLevel: progress.unlockedLevel,
        bestScore: progress.bestScore,
        rainbowCoins: progress.rainbowCoins,
        ownedSwords: progress.ownedSwords,
        equippedSword: progress.equippedSword,
        ownedPabloSkins: progress.ownedPabloSkins,
        equippedPabloSkin: progress.equippedPabloSkin,
        ownedPablitoSkins: progress.ownedPablitoSkins,
        equippedPablitoSkin: progress.equippedPablitoSkin,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: playerProgress.userId,
        set: {
          unlockedLevel: progress.unlockedLevel,
          bestScore: progress.bestScore,
          rainbowCoins: progress.rainbowCoins,
          ownedSwords: progress.ownedSwords,
          equippedSword: progress.equippedSword,
          ownedPabloSkins: progress.ownedPabloSkins,
          equippedPabloSkin: progress.equippedPabloSkin,
          ownedPablitoSkins: progress.ownedPablitoSkins,
          equippedPablitoSkin: progress.equippedPablitoSkin,
          updatedAt: now,
        },
      })
      .returning({
        unlockedLevel: playerProgress.unlockedLevel,
        bestScore: playerProgress.bestScore,
        rainbowCoins: playerProgress.rainbowCoins,
        ownedSwords: playerProgress.ownedSwords,
        equippedSword: playerProgress.equippedSword,
        ownedPabloSkins: playerProgress.ownedPabloSkins,
        equippedPabloSkin: playerProgress.equippedPabloSkin,
        ownedPablitoSkins: playerProgress.ownedPablitoSkins,
        equippedPablitoSkin: playerProgress.equippedPablitoSkin,
      });

    return result[0];
  } catch (error) {
    console.error('Database progress save failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
