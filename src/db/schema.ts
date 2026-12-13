import { relations } from 'drizzle-orm';
import { integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const playerProgress = pgTable('player_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  unlockedLevel: integer('unlocked_level').notNull().default(5),
  bestScore: integer('best_score').notNull().default(0),
  rainbowCoins: integer('rainbow_coins').notNull().default(0),
  ownedSwords: jsonb('owned_swords').$type<string[]>().notNull().default(['bronze']),
  equippedSword: text('equipped_sword').notNull().default('bronze'),
  ownedPabloSkins: jsonb('owned_pablo_skins').$type<string[]>().notNull().default(['red_guard']),
  equippedPabloSkin: text('equipped_pablo_skin').notNull().default('red_guard'),
  ownedPablitoSkins: jsonb('owned_pablito_skins').$type<string[]>().notNull().default(['pink_guard']),
  equippedPablitoSkin: text('equipped_pablito_skin').notNull().default('pink_guard'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one }) => ({
  progress: one(playerProgress, {
    fields: [users.id],
    references: [playerProgress.userId],
  }),
}));

export const playerProgressRelations = relations(playerProgress, ({ one }) => ({
  user: one(users, {
    fields: [playerProgress.userId],
    references: [users.id],
  }),
}));
