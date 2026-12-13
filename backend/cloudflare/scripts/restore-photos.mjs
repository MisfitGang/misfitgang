#!/usr/bin/env node
/**
 * Re-upload the archive's photographs to a freshly deployed API.
 *
 * The archive's photos live in R2, which does not travel with the code: a new
 * Cloudflare account starts empty. This copies them through the API's own upload
 * endpoint, so the new service writes the R2 object and the database row exactly
 * as it does for a photo added in the app.
 *
 *   SOURCE=https://old-api.example.com \
 *   TARGET=https://misfitgang-api.workers.dev \
 *   ARCHIVE_PASSWORD=… \
 *   node restore-photos.mjs
 *
 * SOURCE is only read (its /archive/photos list, then each photo's original).
 * ARCHIVE_PASSWORD is the archive's write password; it is the same value the app
 * asks for, and it is never printed.
 */

const SOURCE = (process.env.SOURCE ?? '').replace(/\/+$/, '')
const TARGET = (process.env.TARGET ?? '').replace(/\/+$/, '')
const PASSWORD = process.env.ARCHIVE_PASSWORD ?? ''

if (!SOURCE || !TARGET || !PASSWORD) {
  console.error('Set SOURCE, TARGET and ARCHIVE_PASSWORD.')
  process.exit(1)
}

// A browser-ish UA: some hosts refuse the default undici one.
const HEADERS = { 'user-agent': 'Mozilla/5.0 (compatible; misfitgang-restore)' }

async function listPhotos() {
  const res = await fetch(`${SOURCE}/archive/photos`, { headers: HEADERS })
  if (!res.ok) throw new Error(`listing failed: ${res.status}`)
  const body = await res.json()
  return body.photos ?? []
}

async function checkKey() {
  const res = await fetch(`${TARGET}/archive/key`, {
    headers: { ...HEADERS, 'x-archive-key': PASSWORD },
  })
  if (res.status !== 200) throw new Error('the target refused the archive password')
}

async function existingTitles() {
  const res = await fetch(`${TARGET}/archive/photos`, { headers: HEADERS })
  if (!res.ok) throw new Error(`target listing failed: ${res.status}`)
  const body = await res.json()
  return new Set((body.photos ?? []).map((p) => p.title))
}

function extensionOf(contentType) {
  if (contentType === 'image/png') return 'png'
  if (contentType === 'image/webp') return 'webp'
  return 'jpg'
}

async function uploadOne(photo, alreadyThere) {
  if (alreadyThere.has(photo.title)) {
    console.log(`skip  ${photo.title} (already in the new archive)`)
    return
  }

  const image = await fetch(photo.url, { headers: HEADERS })
  if (!image.ok) throw new Error(`download ${photo.title} failed: ${image.status}`)
  const bytes = await image.arrayBuffer()
  const contentType = image.headers.get('content-type') ?? 'image/jpeg'

  const form = new FormData()
  form.append(
    'file',
    new Blob([bytes], { type: contentType }),
    `${photo.title}.${extensionOf(contentType)}`
  )
  form.append('width', String(photo.width))
  form.append('height', String(photo.height))
  form.append('title', photo.title)

  const res = await fetch(`${TARGET}/archive/photos`, {
    method: 'POST',
    headers: { ...HEADERS, 'x-archive-key': PASSWORD },
    body: form,
  })
  if (!res.ok) throw new Error(`upload ${photo.title} failed: ${res.status} ${await res.text()}`)

  const megabytes = (bytes.byteLength / 1024 / 1024).toFixed(1)
  console.log(`sent  ${photo.title} (${megabytes} MB, ${photo.width}×${photo.height})`)
}

async function main() {
  await checkKey()
  const photos = await listPhotos()
  const alreadyThere = await existingTitles()
  console.log(`${photos.length} photos in the old archive, ${alreadyThere.size} already in the new one`)
  for (const photo of photos) await uploadOne(photo, alreadyThere)

  const res = await fetch(`${TARGET}/archive/photos`, { headers: HEADERS })
  const body = await res.json()
  console.log(`done: ${body.photos.length} photos in the new archive`)
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
