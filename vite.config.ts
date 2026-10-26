import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

const ROOT = process.cwd()
const ORIGINALS_DIR = path.join(ROOT, 'photos', 'originals')
const SOURCE_ASSET_DIR = path.join(ROOT, 'src', 'assets')
const FORBIDDEN_RAW_EXTENSIONS = new Set(['.heic', '.heif', '.zip', '.rar', '.7z'])
const IMAGE_EXTENSIONS = new Set([
  '.apng',
  '.avif',
  '.bmp',
  '.gif',
  '.heic',
  '.heif',
  '.ico',
  '.jfif',
  '.jpeg',
  '.jpg',
  '.png',
  '.svg',
  '.tif',
  '.tiff',
  '.webp',
])

function assertNoOriginalAssets(): Plugin {
  let outDir = path.join(ROOT, 'dist')

  return {
    name: 'assert-no-original-assets',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      inlineEntryAssets(outDir)
      removeImageFiles(outDir)
      removeEmptyDirectories(outDir)

      const distFiles = listFiles(outDir)
      const originalNames = new Set(listFiles(ORIGINALS_DIR).map((filePath) => path.basename(filePath).toLowerCase()))
      const sourceAssetNames = new Set(listFiles(SOURCE_ASSET_DIR).map((filePath) => path.basename(filePath).toLowerCase()))

      const leakedFiles = distFiles.filter((filePath) => {
        const extension = path.extname(filePath).toLowerCase()
        const basename = path.basename(filePath).toLowerCase()

        if (FORBIDDEN_RAW_EXTENSIONS.has(extension)) return true
        if (originalNames.has(basename)) return true
        if (sourceAssetNames.has(basename) && (IMAGE_EXTENSIONS.has(extension) || FORBIDDEN_RAW_EXTENSIONS.has(extension))) {
          return true
        }

        return false
      })

      if (leakedFiles.length) {
        const formatted = leakedFiles.map((filePath) => toPosix(path.relative(outDir, filePath))).join('\n')
        throw new Error(`Build output contains image/raw photo assets:\n${formatted}`)
      }
    },
  }
}

function inlineEntryAssets(outDir: string) {
  const htmlPath = path.join(outDir, 'index.html')
  if (!fs.existsSync(htmlPath)) return

  const removableFiles = new Set<string>()
  let html = fs.readFileSync(htmlPath, 'utf-8')

  html = html.replace(
    /<script\b([^>]*?)src=(["'])([^"']+)\2([^>]*)><\/script>/g,
    (fullTag: string, beforeSrc: string, _quote: string, src: string, afterSrc: string) => {
      if (!src.endsWith('.js')) return fullTag

      const assetPath = resolveOutDirReference(outDir, src)
      if (!assetPath || !fs.existsSync(assetPath)) return fullTag

      const attrs = `${beforeSrc} ${afterSrc}`
      const type = attrs.includes('type="module"') || attrs.includes("type='module'") ? ' type="module"' : ''
      const code = fs.readFileSync(assetPath, 'utf-8').replaceAll('</script>', '<\\/script>')
      removableFiles.add(assetPath)
      return `<script${type}>${code}</script>`
    },
  )

  html = html.replace(
    /<link\b([^>]*?)href=(["'])([^"']+)\2([^>]*)>/g,
    (fullTag: string, beforeHref: string, _quote: string, href: string, afterHref: string) => {
      const attrs = `${beforeHref} ${afterHref}`
      if (!href.endsWith('.css') || !/\brel=(["'])stylesheet\1/.test(attrs)) return fullTag

      const assetPath = resolveOutDirReference(outDir, href)
      if (!assetPath || !fs.existsSync(assetPath)) return fullTag

      const css = fs.readFileSync(assetPath, 'utf-8').replaceAll('</style>', '<\\/style>')
      removableFiles.add(assetPath)
      return `<style>${css}</style>`
    },
  )

  fs.writeFileSync(htmlPath, html, 'utf-8')

  for (const filePath of removableFiles) {
    if (fs.existsSync(filePath)) fs.rmSync(filePath, { force: true })
  }
}

function resolveOutDirReference(outDir: string, reference: string) {
  const cleanReference = reference.split('#')[0].split('?')[0].replace(/^\.?\//, '')
  const resolved = path.resolve(outDir, cleanReference)
  const relativePath = path.relative(outDir, resolved)
  return relativePath && !relativePath.startsWith('..') && !path.isAbsolute(relativePath) ? resolved : null
}

function removeImageFiles(outDir: string) {
  for (const filePath of listFiles(outDir)) {
    if (IMAGE_EXTENSIONS.has(path.extname(filePath).toLowerCase())) {
      fs.rmSync(filePath, { force: true })
    }
  }
}

function removeEmptyDirectories(outDir: string) {
  const directories = listDirectories(outDir).sort((a, b) => b.length - a.length)

  for (const directory of directories) {
    if (directory === outDir) continue
    if (fs.existsSync(directory) && fs.readdirSync(directory).length === 0) {
      fs.rmdirSync(directory)
    }
  }
}

function listFiles(dir: string) {
  if (!fs.existsSync(dir)) return []

  const result: string[] = []
  const walk = (current: string) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const absolutePath = path.join(current, entry.name)
      if (entry.isDirectory()) {
        walk(absolutePath)
      } else {
        result.push(absolutePath)
      }
    }
  }

  walk(dir)
  return result
}

function listDirectories(dir: string) {
  if (!fs.existsSync(dir)) return []

  const result: string[] = []
  const walk = (current: string) => {
    result.push(current)
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(current, entry.name))
    }
  }

  walk(dir)
  return result
}

function toPosix(value: string) {
  return value.split(path.sep).join('/')
}

export default defineConfig({
  base: './',
  plugins: [vue(), assertNoOriginalAssets()],
  build: {
    assetsInlineLimit: 0,
  },
})
