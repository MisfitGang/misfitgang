import { pgSchema, text, integer, timestamp, jsonb, index, uniqueIndex } from 'drizzle-orm/pg-core';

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

export type KvEntriesRow = typeof kvEntries.$inferSelect;
export type KvEntriesInsert = typeof kvEntries.$inferInsert;

/**
 * The archive's shared photographs. One row per picture someone uploaded from a phone or
 * the web editor, pointing at the object in R2 that holds the actual image.
 *
 * `number` is the frame's place in the roll — assigned once, at insert, from the row's own
 * sequence, so a photograph keeps the number it was given even after others are deleted,
 * and the roll's order is just `number` ascending.
 *
 * `owner_key` is a hash of the upload password the photo was added with, never the
 * password itself: it lets the person who uploaded a photo delete it again without the
 * database ever holding a secret that could be used to upload.
 */
export const archivePhotos = apiSchema.table(
  'archive_photos',
  {
    id: text('id').primaryKey(),
    number: integer('number').notNull().generatedByDefaultAsIdentity(),
    title: text('title').notNull(),
    caption: text('caption'),
    storage_key: text('storage_key').notNull(),
    content_type: text('content_type').notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    owner_key: text('owner_key').notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    numberIdx: uniqueIndex('archive_photos_number_idx').on(table.number),
  }),
);

export type ArchivePhotoRow = typeof archivePhotos.$inferSelect;
export type ArchivePhotoInsert = typeof archivePhotos.$inferInsert;
