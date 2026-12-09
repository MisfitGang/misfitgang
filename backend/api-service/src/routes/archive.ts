import { Hono } from 'hono'
import { and, asc, eq } from 'drizzle-orm'
import type { HonoEnv } from '../env'
import { createDb } from '../db/client'
import { archivePhotos } from '../db/schema'
import { Storage } from '../platform/storage'

/**
 * The shared archive: the photographs anyone adds from the app or the web editor.
 *
 * Reading is open — the archive is meant to be seen by whoever holds the link. Writing is
 * not: every upload and delete carries the archive password, which the owner chose and
 * saved as a backend secret. The server keeps only a hash of it, both to check a request
 * and to mark which photos were added under it, so a photo can be removed again without
 * the database ever holding something that could be replayed to upload.
 */
export const archiveRoutes = new Hono<HonoEnv>()

const MAX_BYTES = 12 * 1024 * 1024
const ACCEPTED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** Constant-time compare, so a wrong password cannot be guessed from response timing. */
function sameHash(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/**
 * The password the request carries, checked against the configured secret. Returns the
 * key that identifies this writer, or null when the password is missing or wrong — the
 * route then answers 401 and says nothing about which of the two it was.
 */
async function ownerKeyOf(c: { env: HonoEnv['Bindings']; req: { header: (n: string) => string | undefined } }): Promise<string | null> {
  // MISFITGANG is the name the owner used in Settings > Backend secrets; UPLOAD_PASSWORD is
  // the one this code documents. Either unlocks the archive, so saving it either way works.
  const configured = c.env.UPLOAD_PASSWORD ?? c.env.MISFITGANG
  if (!configured) return null
  const supplied = c.req.header('X-Archive-Key')
  if (!supplied) return null
  const [expected, actual] = await Promise.all([sha256Hex(configured), sha256Hex(supplied)])
  return sameHash(expected, actual) ? actual : null
}

function photoJson(row: typeof archivePhotos.$inferSelect, origin: string) {
  return {
    id: row.id,
    number: row.number,
    title: row.title,
    caption: row.caption,
    width: row.width,
    height: row.height,
    createdAt: row.created_at.toISOString(),
    url: `${origin}/archive/photos/${row.id}/image`,
  }
}

archiveRoutes.get('/archive/photos', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const rows = await db.select().from(archivePhotos).orderBy(asc(archivePhotos.number))
  const origin = new URL(c.req.url).origin
  return c.json({ photos: rows.map((row) => photoJson(row, origin)) })
})

/**
 * The editor on the computer asks this before it unlocks, so a mistyped password is
 * caught there instead of on the first upload. It answers nothing about the password.
 */
archiveRoutes.get('/archive/key', async (c) => {
  const ownerKey = await ownerKeyOf(c)
  if (!ownerKey) return c.json({ ok: false }, 401)
  return c.json({ ok: true })
})

archiveRoutes.get('/archive/photos/:id/image', async (c) => {
  const db = createDb(c.env.DATABASE_URL)
  const [row] = await db
    .select()
    .from(archivePhotos)
    .where(eq(archivePhotos.id, c.req.param('id')))
    .limit(1)
  if (!row) return c.json({ error: 'not_found' }, 404)

  const object = await new Storage(c.env).get('storage', row.storage_key)
  if (!object) return c.json({ error: 'not_found' }, 404)

  // The Workers runtime hands back an R2 stream; `Response` takes it as-is even though
  // the DOM lib types don't line up with Cloudflare's.
  return new Response(object.body as unknown as ReadableStream, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType ?? row.content_type,
      // The bytes behind an id never change, so a phone can keep the picture and only
      // ask again once.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
})

archiveRoutes.post('/archive/photos', async (c) => {
  const ownerKey = await ownerKeyOf(c)
  if (!ownerKey) return c.json({ error: 'unauthorized' }, 401)

  let form: FormData
  try {
    form = await c.req.formData()
  } catch {
    return c.json({ error: 'invalid_body' }, 400)
  }

  const file = form.get('file')
  if (!(file instanceof File)) return c.json({ error: 'missing_file' }, 400)
  if (file.size === 0) return c.json({ error: 'empty_file' }, 400)
  if (file.size > MAX_BYTES) return c.json({ error: 'too_large' }, 413)

  const contentType = (file.type || 'image/jpeg').toLowerCase()
  const extension = ACCEPTED[contentType]
  if (!extension) return c.json({ error: 'unsupported_type' }, 415)

  const width = Number(form.get('width'))
  const height = Number(form.get('height'))
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return c.json({ error: 'invalid_dimensions' }, 400)
  }

  const rawTitle = String(form.get('title') ?? '').trim().slice(0, 80)
  const id = crypto.randomUUID()
  const storageKey = `archive/${id}.${extension}`
  const bytes = await file.arrayBuffer()

  await new Storage(c.env).put('storage', storageKey, bytes, {
    httpMetadata: { contentType },
  })

  const db = createDb(c.env.DATABASE_URL)
  try {
    const [row] = await db
      .insert(archivePhotos)
      .values({
        id,
        title: rawTitle.length > 0 ? rawTitle : 'Sin título',
        storage_key: storageKey,
        content_type: contentType,
        width: Math.round(width),
        height: Math.round(height),
        owner_key: ownerKey,
      })
      .returning()
    if (!row) throw new Error('archive_photo_insert_returned_nothing')
    const origin = new URL(c.req.url).origin
    return c.json({ photo: photoJson(row, origin) }, 201)
  } catch (err) {
    // The bytes are only worth keeping while the row that points at them exists.
    await new Storage(c.env).delete('storage', storageKey).catch(() => {})
    throw err
  }
})

archiveRoutes.delete('/archive/photos/:id', async (c) => {
  const ownerKey = await ownerKeyOf(c)
  if (!ownerKey) return c.json({ error: 'unauthorized' }, 401)

  const db = createDb(c.env.DATABASE_URL)
  const [row] = await db
    .select()
    .from(archivePhotos)
    .where(and(eq(archivePhotos.id, c.req.param('id')), eq(archivePhotos.owner_key, ownerKey)))
    .limit(1)
  if (!row) return c.json({ error: 'not_found' }, 404)

  await db.delete(archivePhotos).where(eq(archivePhotos.id, row.id))
  await new Storage(c.env).delete('storage', row.storage_key).catch(() => {})
  return c.json({ deleted: row.id })
})
