import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { ORIGINALS_DIR, syncPhotos } from './photo-pipeline.mjs'

await syncPhotos()

const viteBin = path.resolve(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js')
const vite = spawn(process.execPath, [viteBin], {
  stdio: 'inherit',
  env: process.env,
})

let timer = null
let syncing = false
let again = false

const scheduleSync = () => {
  if (timer) clearTimeout(timer)
  timer = setTimeout(async () => {
    if (syncing) {
      again = true
      return
    }
    syncing = true
    try {
      await syncPhotos()
    } finally {
      syncing = false
      if (again) {
        again = false
        scheduleSync()
      }
    }
  }, 500)
}

// 你在 dev 运行期间把照片直接复制进 originals，也会自动触发扫描。
const watcher = fs.watch(ORIGINALS_DIR, { recursive: true }, scheduleSync)

const shutdown = () => {
  watcher.close()
  vite.kill('SIGTERM')
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
vite.on('exit', (code) => process.exit(code ?? 0))
