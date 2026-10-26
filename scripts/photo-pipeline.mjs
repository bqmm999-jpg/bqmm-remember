import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import convertHeic from 'heic-convert'
import sharp from 'sharp'
import * as exifr from 'exifr'

const ROOT = process.cwd()
export const ORIGINALS_DIR = path.join(ROOT, 'photos', 'originals')
const CACHE_DIR = path.join(ROOT, 'photos', '.cache')
const CACHE_FILE = path.join(CACHE_DIR, 'photo-cache.json')
const GENERATED_DIR = path.join(ROOT, 'public', 'photos', 'generated')
const PHOTO_DATA_DIR = path.join(ROOT, 'public', 'photo-data')
const MANIFEST_FILE = path.join(ROOT, 'src', 'generated', 'photo-manifest.ts')
const OUTPUT_VERSION = 2

const IMAGE_EXTENSIONS = new Set(['.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp'])
const HEIC_EXTENSIONS = new Set(['.heic', '.heif'])
const GENERATED_IMAGE_EXTENSIONS = new Set(['.heic', '.heif', '.jpg', '.jpeg', '.png', '.webp'])

const toPosix = (value) => value.split(path.sep).join('/')

const exists = async (filePath) => {
  try {
    await fs.access(filePath)
    return true
  } catch {
    return false
  }
}

const ensureDirs = async () => {
  await Promise.all([
    fs.mkdir(ORIGINALS_DIR, { recursive: true }),
    fs.mkdir(CACHE_DIR, { recursive: true }),
    fs.mkdir(GENERATED_DIR, { recursive: true }),
    fs.mkdir(PHOTO_DATA_DIR, { recursive: true }),
    fs.mkdir(path.dirname(MANIFEST_FILE), { recursive: true }),
  ])
}

const listImages = async (dir) => {
  const result = []

  const walk = async (current) => {
    const entries = await fs.readdir(current, { withFileTypes: true })
    for (const entry of entries) {
      const abs = path.join(current, entry.name)
      if (entry.isDirectory()) {
        await walk(abs)
        continue
      }
      if (IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) result.push(abs)
    }
  }

  await walk(dir)
  return result
}

const readCache = async () => {
  if (!(await exists(CACHE_FILE))) return {}
  try {
    return JSON.parse(await fs.readFile(CACHE_FILE, 'utf8'))
  } catch {
    return {}
  }
}

const formatDate = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const validDateParts = (y, m, d) => {
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}

const dateFromFilename = (name) => {
  const base = path.parse(name).name
  const compact = base.match(/((?:19|20)\d{2})(\d{2})(\d{2})(?:[_-]?(\d{2})(\d{2})(\d{2}))?/)
  if (compact) {
    const y = Number(compact[1])
    const m = Number(compact[2])
    const d = Number(compact[3])
    if (validDateParts(y, m, d)) return `${compact[1]}-${compact[2]}-${compact[3]}`
  }

  const separated = base.match(/((?:19|20)\d{2})[-_.](\d{2})[-_.](\d{2})/)
  if (separated) {
    const y = Number(separated[1])
    const m = Number(separated[2])
    const d = Number(separated[3])
    if (validDateParts(y, m, d)) return `${separated[1]}-${separated[2]}-${separated[3]}`
  }

  return null
}

const getPhotoDate = async (sourcePath, stat) => {
  try {
    const meta = await exifr.parse(sourcePath, [
      'DateTimeOriginal',
      'CreateDate',
      'ModifyDate',
      'DateTimeDigitized',
    ])
    const fromExif =
      formatDate(meta?.DateTimeOriginal) ??
      formatDate(meta?.CreateDate) ??
      formatDate(meta?.DateTimeDigitized) ??
      formatDate(meta?.ModifyDate)
    if (fromExif) return fromExif
  } catch {
    // Some HEIC files do not expose EXIF reliably; fall back to filename and mtime.
  }

  return dateFromFilename(path.basename(sourcePath)) ?? formatDate(stat.mtime) ?? '1970-01-01'
}

const makeId = (sourceKey) => crypto.createHash('sha1').update(sourceKey.toLowerCase()).digest('hex').slice(0, 16)

const loadSharpInput = async (sourcePath) => {
  const ext = path.extname(sourcePath).toLowerCase()
  if (!HEIC_EXTENSIONS.has(ext)) return sourcePath

  const input = await fs.readFile(sourcePath)
  const jpeg = await convertHeic({
    buffer: input,
    format: 'JPEG',
    quality: 1,
  })
  return Buffer.from(jpeg)
}

const processOne = async (sourcePath, sourceKey, stat) => {
  const sourceName = path.basename(sourcePath)
  const id = makeId(sourceKey)
  const date = await getPhotoDate(sourcePath, stat)
  const stem = `${date.replaceAll('-', '')}-${id}`
  const thumbFile = `${stem}-thumb.webp`
  const fullFile = `${stem}-full.webp`
  const thumbPath = path.join(GENERATED_DIR, thumbFile)
  const fullPath = path.join(GENERATED_DIR, fullFile)

  const input = await loadSharpInput(sourcePath)
  const base = sharp(input, { failOn: 'none' }).rotate()
  await base.metadata()

  await Promise.all([
    base
      .clone()
      .resize({ width: 960, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80, effort: 4 })
      .toFile(thumbPath),
    base
      .clone()
      .resize({ width: 2800, height: 2800, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86, effort: 4 })
      .toFile(fullPath),
  ])

  const outputMetadata = await sharp(fullPath).metadata()
  const width = outputMetadata.width ?? 1
  const height = outputMetadata.height ?? 1

  return {
    id,
    sourceName,
    sourceKey,
    date,
    thumbFile,
    fullFile,
    width,
    height,
  }
}

const chunkKeyFor = (date) => date.slice(0, 7).replace('-', '')

const writeManifest = async (records) => {
  const sorted = [...records].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date)
    return byDate || a.sourceName.localeCompare(b.sourceName, 'zh-CN')
  })

  const payload = sorted.map((item) => {
    const chunkKey = chunkKeyFor(item.date)

    return {
      id: item.id,
      sourceName: item.sourceName,
      sourceKey: item.sourceKey,
      date: item.date,
      thumbSrc: `./photos/generated/${item.thumbFile}`,
      fullSrc: `./photos/generated/${item.fullFile}`,
      thumbDataChunk: `./photo-data/${chunkKey}-thumbs.js`,
      fullDataChunk: `./photo-data/${chunkKey}-full.js`,
      thumbDataKey: item.id,
      fullDataKey: item.id,
      thumbDataBucket: `${chunkKey}-thumbs`,
      fullDataBucket: `${chunkKey}-full`,
      width: item.width,
      height: item.height,
    }
  })

  const content = `/**\n * AUTO-GENERATED FILE.\n * This file is generated by scripts/photo-pipeline.mjs. Do not edit it manually.\n */\nexport interface GeneratedPhotoRecord {\n  id: string\n  sourceName: string\n  sourceKey: string\n  date: string\n  thumbSrc: string\n  fullSrc: string\n  thumbDataChunk: string\n  fullDataChunk: string\n  thumbDataKey: string\n  fullDataKey: string\n  thumbDataBucket: string\n  fullDataBucket: string\n  width: number\n  height: number\n}\n\nexport const photoManifest: GeneratedPhotoRecord[] = ${JSON.stringify(payload, null, 2)}\n`
  await fs.writeFile(MANIFEST_FILE, content, 'utf8')
}

const fileToDataUri = async (filePath, mimeType = 'image/webp') =>
  `data:${mimeType};base64,${(await fs.readFile(filePath)).toString('base64')}`

const writePhotoDataChunks = async (records) => {
  const buckets = new Map()

  for (const record of records) {
    const chunkKey = chunkKeyFor(record.date)

    for (const [variant, file] of [
      ['thumbs', record.thumbFile],
      ['full', record.fullFile],
    ]) {
      const bucketKey = `${chunkKey}-${variant}`
      const bucket = buckets.get(bucketKey) ?? {}
      bucket[record.id] = await fileToDataUri(path.join(GENERATED_DIR, file))
      buckets.set(bucketKey, bucket)
    }
  }

  await fs.mkdir(PHOTO_DATA_DIR, { recursive: true })

  const expectedFiles = new Set()
  for (const [bucketKey, payload] of buckets.entries()) {
    const fileName = `${bucketKey}.js`
    expectedFiles.add(fileName)
    const content = `;(globalThis.__COUPLE_PHOTO_DATA__ ||= Object.create(null))[${JSON.stringify(bucketKey)}] = ${JSON.stringify(payload)};\n`
    await fs.writeFile(path.join(PHOTO_DATA_DIR, fileName), content, 'utf8')
  }

  const entries = await fs.readdir(PHOTO_DATA_DIR, { withFileTypes: true })
  await Promise.all(
    entries
      .filter((entry) => entry.isFile() && entry.name.endsWith('.js') && !expectedFiles.has(entry.name))
      .map((entry) => fs.rm(path.join(PHOTO_DATA_DIR, entry.name), { force: true })),
  )
}

const pruneRemoved = async (cache, currentKeys) => {
  for (const [key, item] of Object.entries(cache)) {
    if (currentKeys.has(key)) continue
    for (const file of [item.thumbFile, item.fullFile]) {
      if (!file) continue
      await fs.rm(path.join(GENERATED_DIR, file), { force: true })
    }
    delete cache[key]
  }
}

const pruneUnreferencedGeneratedFiles = async (records) => {
  const keep = new Set(records.flatMap((item) => [item.thumbFile, item.fullFile]).filter(Boolean))
  const entries = await fs.readdir(GENERATED_DIR, { withFileTypes: true })

  await Promise.all(
    entries
      .filter((entry) => entry.isFile() && GENERATED_IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
      .filter((entry) => !keep.has(entry.name))
      .map((entry) => fs.rm(path.join(GENERATED_DIR, entry.name), { force: true })),
  )
}

export async function syncPhotos({ quiet = false } = {}) {
  await ensureDirs()
  const cache = await readCache()
  const files = await listImages(ORIGINALS_DIR)
  const currentKeys = new Set()
  const records = []
  let converted = 0
  let skipped = 0

  if (!quiet) console.log(`\nPhoto source: ${toPosix(path.relative(ROOT, ORIGINALS_DIR))}`)

  const pendingJobs = []

  for (const sourcePath of files) {
    const sourceKey = toPosix(path.relative(ORIGINALS_DIR, sourcePath))
    currentKeys.add(sourceKey)

    const stat = await fs.stat(sourcePath)
    const fingerprint = `${stat.size}:${Math.trunc(stat.mtimeMs)}`
    const cached = cache[sourceKey]

    if (
      cached?.fingerprint === fingerprint &&
      cached?.outputVersion === OUTPUT_VERSION &&
      (await exists(path.join(GENERATED_DIR, cached.thumbFile))) &&
      (await exists(path.join(GENERATED_DIR, cached.fullFile)))
    ) {
      records.push(cached)
      skipped += 1
      continue
    }

    pendingJobs.push({ sourcePath, sourceKey, stat, fingerprint })
  }

  const workerCount = Math.max(
    1,
    Math.min(Number(process.env.PHOTO_WORKERS ?? 4), pendingJobs.length || 1),
  )

  let cursor = 0

  const worker = async () => {
    while (cursor < pendingJobs.length) {
      const index = cursor++
      const job = pendingJobs[index]

      try {
        if (!quiet) {
          const remaining = pendingJobs.length - index
          console.log(`  -> processing ${job.sourceKey} (${remaining} left)`)
        }

        const record = await processOne(job.sourcePath, job.sourceKey, job.stat)
        const next = { ...record, fingerprint: job.fingerprint, outputVersion: OUTPUT_VERSION }
        cache[job.sourceKey] = next
        records.push(next)
        converted += 1
      } catch (error) {
        console.error(`  ! failed to process ${job.sourceKey}`)
        console.error(error instanceof Error ? `    ${error.message}` : error)
      }
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => worker()))

  await pruneRemoved(cache, currentKeys)
  await pruneUnreferencedGeneratedFiles(records)
  await writeManifest(records)
  await writePhotoDataChunks(records)
  await fs.writeFile(CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8')

  if (!quiet) {
    console.log(`Done. Total ${files.length}, processed ${converted}, cached ${skipped}.`)
    console.log(`Workers: ${workerCount}. Manifest and photo data chunks updated.\n`)
  }

  return { total: files.length, converted, skipped }
}
