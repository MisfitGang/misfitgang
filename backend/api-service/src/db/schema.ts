import { pgSchema, text, integer, timestamp, jsonb, index } from 'drizzle-orm/pg-core';

// api-service tables live in their own Postgres schema so the auth-service
// (which shares the tenant Neon DB) can migrate without touching api
// tables / sequences, and vice versa. The Worker connects
// with the default search_path; queries against these tables use the
// schema-qualified names emitted by drizzle.
export const apiSchema = pgSchema('api');

export const newlyMeta = apiSchema.table(
  '_newly_meta',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    project_id: text('project_id').notNull(),
    env: text('env').notNull(),
    template_version: text('template_version').notNull(),
  },
  (table) => ({
    projectIdIdx: index('_newly_meta_project_id_idx').on(table.project_id),
  }),
);

export type NewlyMetaRow = typeof newlyMeta.$inferSelect;
export type NewlyMetaInsert = typeof newlyMeta.$inferInsert;

export const kvEntries = apiSchema.table(
  'kv_entries',
  {
    key: text('key').primaryKey(),
    value: jsonb('value'),
    expires_at: timestamp('expires_at', { withTimezone: true }),
  },
  (table) => ({
    expiresAtIdx: index('kv_entries_expires_at_idx').on(table.expires_at),
  }),
);

// One photograph a person added to their own archive. The bytes live in R2 under
// `storage_key`; this row is the index of what belongs to whom. `user_id` is the
// auth-service's user id, so an archive is private to the account that made it.
export const photos = apiSchema.table(
  'photos',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    title: text('title').notNull(),
    storage_key: text('storage_key').notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    added_at: timestamp('added_at', { withTimezone: true }).notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index('photos_user_id_idx').on(table.user_id),
  }),
);

export type PhotoRow = typeof photos.$inferSelect;

export type KvEntriesRow = typeof kvEntries.$inferSelect;
export type KvEntriesInsert = typeof kvEntries.$inferInsert;
