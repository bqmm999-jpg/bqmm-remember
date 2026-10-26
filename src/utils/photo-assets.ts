import type { MemoryPhoto } from '../types/memory'

type PhotoVariant = 'thumb' | 'full'

type PhotoDataRegistry = Record<string, Record<string, string>>

declare global {
  interface Window {
    __COUPLE_PHOTO_DATA__?: PhotoDataRegistry
  }
}

const EMPTY_IMAGE =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="16" height="10" viewBox="0 0 16 10"%3E%3C/svg%3E'

const chunkPromises = new Map<string, Promise<void>>()

export function initialPhotoSrc(photo: MemoryPhoto, variant: PhotoVariant) {
  if (import.meta.env.DEV) return variant === 'full' ? photo.fullSrc : photo.src
  return EMPTY_IMAGE
}

export async function resolvePhotoSrc(photo: MemoryPhoto, variant: PhotoVariant) {
  if (import.meta.env.DEV) return variant === 'full' ? photo.fullSrc : photo.src

  const bucket = variant === 'full' ? photo.fullDataBucket : photo.thumbDataBucket
  const key = variant === 'full' ? photo.fullDataKey : photo.thumbDataKey
  const chunk = variant === 'full' ? photo.fullDataChunk : photo.thumbDataChunk

  await loadPhotoChunk(chunk, bucket)

  return window.__COUPLE_PHOTO_DATA__?.[bucket]?.[key] ?? EMPTY_IMAGE
}

function loadPhotoChunk(chunk: string, bucket: string) {
  if (window.__COUPLE_PHOTO_DATA__?.[bucket]) return Promise.resolve()

  const cached = chunkPromises.get(chunk)
  if (cached) return cached

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = new URL(chunk, document.baseURI).href
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`Failed to load photo data chunk: ${chunk}`))
    document.head.append(script)
  })

  chunkPromises.set(chunk, promise)
  return promise
}
