import { Hono } from 'hono'
import { and, asc, eq } from 'drizzle-orm'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'
import { createDb } from '../db/client'
import { photos } from '../db/schema'
import { Storage } from '../platform/storage'

/**
 * The person's own archive: the photographs they added, and only theirs.
 *
 * Every route is scoped by the authenticated user id, so one account's photographs are
 * never reachable from another's, and the bytes are served behind the same check rather
 * than from a public URL.
 */
export const photoRoutes = new Hono<HonoEnv>()

photoRoutes.use('/photos', authMiddleware)
photoRoutes.use('/photos/*', authMiddleware)

const MAX_BYTES = 20 * 1024 * 1024
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])

type PhotoJson = {
  id: string
  title: string
  width: number
  height: number
  added_at: string
}

function toJson(row: typeof photos.$inferSelect): PhotoJson {
  return {
    id: row.id,
    title: row.title,
    width: row.width,
    height: row.height,
    added_at: row.added_at.toISOString(),
  }
}

function storageKey(userId: string, id: string): string {
  return `photos/${userId}/${id}`
}

photoRoutes.get('/photos', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const rows = await db
    .select()
    .from(photos)
    .where(eq(photos.user_id, c.get('userId')))
    .orderBy(asc(photos.added_at))
  return c.json({ photos: rows.map(toJson) })
})

photoRoutes.post('/photos', async (c) => {
  const contentType = c.req.header('Content-Type') ?? ''
  if (!contentType.includes('multipart/form-data')) {
    return c.json({ error: 'expected_multipart' }, 400)
  }

  const body = await c.req.parseBody()
  const file = body['file']
  if (!(file instanceof File)) {
    return c.json({ error: 'missing_file' }, 400)
  }
  if (file.size > MAX_BYTES) {
    return c.json({ error: 'file_too_large' }, 413)
  }
  if (file.type && !ALLOWED_TYPES.has(file.type)) {
    return c.json({ error: 'unsupported_type' }, 415)
  }

  const title = typeof body['title'] === 'string' ? body['title'].slice(0, 120) : 'Sin título'
  const width = Number(body['width'])
  const height = Number(body['height'])
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return c.json({ error: 'invalid_dimensions' }, 400)
  }

  const userId = c.get('userId')
  const id = crypto.randomUUID()
  const key = storageKey(userId, id)

  const storage = new Storage(c.env)
  await storage.put('storage', key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type || 'image/jpeg' },
  })

  const db = createDb(c.env.DATABASE_URL)
  const [row] = await db
    .insert(photos)
    .values({
      id,
      user_id: userId,
      title: title.trim() || 'Sin título',
      storage_key: key,
      width: Math.round(width),
      height: Math.round(height),
      added_at: new Date(),
    })
    .returning()

  if (!row) return c.json({ error: 'insert_failed' }, 500)
  return c.json({ photo: toJson(row) }, 201)
})

photoRoutes.get('/photos/:id/file', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const [row] = await db
    .select()
    .from(photos)
    .where(and(eq(photos.id, c.req.param('id')), eq(photos.user_id, c.get('userId'))))
  if (!row) return c.json({ error: 'not_found' }, 404)

  const storage = new Storage(c.env)
  const object = await storage.get('storage', row.storage_key)
  if (!object) return c.json({ error: 'not_found' }, 404)

  return new Response(object.body as unknown as ReadableStream, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType ?? 'image/jpeg',
      'Cache-Control': 'private, max-age=86400',
    },
  })
})

photoRoutes.delete('/photos/:id', async (c) => {
  const userId = c.get('userId')
  const id = c.req.param('id')

  const db = createDb(c.env.DATABASE_URL)
  const [row] = await db
    .select()
    .from(photos)
    .where(and(eq(photos.id, id), eq(photos.user_id, userId)))
  if (!row) return c.json({ error: 'not_found' }, 404)

  // The row is what makes the photo exist; dropping it first means a failed delete of the
  // bytes leaves an orphan in storage rather than a card pointing at nothing.
  await db.delete(photos).where(and(eq(photos.id, id), eq(photos.user_id, userId)))

  try {
    await new Storage(c.env).delete('storage', row.storage_key)
  } catch {
    // Orphaned bytes are harmless; the archive no longer lists them.
  }

  return c.json({ ok: true })
})
