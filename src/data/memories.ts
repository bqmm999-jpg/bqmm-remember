import { photoManifest } from '../generated/photo-manifest'
import type { MemoryDay, MemoryPhoto } from '../types/memory'
import { dayNotes, photoNotes } from './memory-notes'

const deterministicRotate = (id: string) => {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) | 0
  return ((Math.abs(hash) % 17) - 8) / 10
}

/**
 * 这里不再手写 import 图片。
 * photos/originals 中的照片经过预处理后会自动进入 photoManifest，
 * 此处只负责按日期组装成页面需要的 MemoryDay[]。
 */
const grouped = new Map<string, MemoryPhoto[]>()

for (const photo of photoManifest) {
  // 优先支持“相对路径”配置；没有时再按单纯文件名匹配。
  const meta = photoNotes[photo.sourceKey] ?? photoNotes[photo.sourceName]
  if (meta?.hidden) continue

  const date = meta?.date ?? photo.date
  const list = grouped.get(date) ?? []
  list.push({
    id: photo.id,
    src: photo.thumbSrc,
    fullSrc: photo.fullSrc,
    thumbDataChunk: photo.thumbDataChunk,
    fullDataChunk: photo.fullDataChunk,
    thumbDataKey: photo.thumbDataKey,
    fullDataKey: photo.fullDataKey,
    thumbDataBucket: photo.thumbDataBucket,
    fullDataBucket: photo.fullDataBucket,
    sourceName: photo.sourceName,
    sourceKey: photo.sourceKey,
    title: meta?.title ?? '',
    note: meta?.note,
    rotate: meta?.rotate ?? deterministicRotate(photo.id),
    width: photo.width,
    height: photo.height,
  })
  grouped.set(date, list)
}

export const memories: MemoryDay[] = [...grouped.entries()]
  .map(([date, photos]) => ({
    id: `day-${date}`,
    date,
    title: dayNotes[date]?.title,
    description: dayNotes[date]?.description,
    photos,
  }))
  .sort((a, b) => b.date.localeCompare(a.date))
