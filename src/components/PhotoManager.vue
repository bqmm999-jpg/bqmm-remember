<script setup lang="ts">
import { computed, reactive } from 'vue'
import { photoNotes } from '../data/memory-notes'
import { photoManifest } from '../generated/photo-manifest'

type EditablePhotoNote = {
  title: string
  note: string
  date: string
  rotate: string | number
  hidden: boolean
}

type ExportedPhotoNote = {
  title?: string
  note?: string
  date?: string
  rotate?: number
  hidden?: boolean
}

const photoByKey = new Map(photoManifest.map((photo) => [photo.sourceKey, photo]))

const toText = (value: string | number | null | undefined) =>
  value === null || value === undefined ? '' : String(value)

const parseRotate = (value: string | number | null | undefined) => {
  const text = toText(value).trim()
  if (!text) return null

  const rotate = Number(text)
  return Number.isFinite(rotate) ? rotate : null
}

const notes = reactive<Record<string, EditablePhotoNote>>(
  Object.fromEntries(
    photoManifest.map((photo) => {
      const meta = photoNotes[photo.sourceKey] ?? photoNotes[photo.sourceName]
      return [
        photo.sourceKey,
        {
          title: meta?.title ?? '',
          note: meta?.note ?? '',
          date: meta?.date ?? photo.date,
          rotate: meta?.rotate === undefined ? '' : String(meta.rotate),
          hidden: Boolean(meta?.hidden),
        },
      ]
    }),
  ),
)

const managerPhotos = computed(() =>
  [...photoManifest].sort(
    (a, b) => b.date.localeCompare(a.date) || a.sourceName.localeCompare(b.sourceName),
  ),
)

const hiddenCount = computed(() =>
  Object.values(notes).filter((note) => note.hidden).length,
)

const editedCount = computed(() =>
  Object.entries(notes).filter(([key, note]) => {
    const original = photoByKey.get(key)
    return Boolean(
      note.title.trim() ||
        note.note.trim() ||
        note.hidden ||
        toText(note.rotate).trim() ||
        (original && note.date !== original.date),
    )
  }).length,
)

const buildExportPayload = () => {
  const payload: Record<string, ExportedPhotoNote> = {}

  for (const [key, note] of Object.entries(notes)) {
    const original = photoByKey.get(key)
    if (!original) continue

    const item: ExportedPhotoNote = {}
    const title = note.title.trim()
    const text = note.note.trim()
    const rotate = parseRotate(note.rotate)

    if (title) item.title = title
    if (text) item.note = text
    if (note.date && note.date !== original.date) item.date = note.date
    if (rotate !== null) item.rotate = rotate
    if (note.hidden) item.hidden = true

    if (Object.keys(item).length) payload[key] = item
  }

  return payload
}

const exportNotes = () => {
  const blob = new Blob([JSON.stringify(buildExportPayload(), null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'photo-notes.json'
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <section class="photo-manager">
    <header class="photo-manager__header">
      <div>
        <span class="section-kicker">PHOTO WORKBENCH</span>
        <h2>照片管理</h2>
        <p>这里会展示所有已处理照片，可以逐张修改标题、日期、备注和显示状态。</p>
      </div>

      <div class="photo-manager__summary" aria-label="照片管理统计">
        <span><strong>{{ photoManifest.length }}</strong> 张照片</span>
        <span><strong>{{ editedCount }}</strong> 张已填写</span>
        <span><strong>{{ hiddenCount }}</strong> 张隐藏</span>
      </div>

      <button class="photo-manager__export" type="button" @click="exportNotes">导出当前配置</button>
    </header>

    <div class="photo-manager__grid">
      <article v-for="photo in managerPhotos" :key="photo.id" class="photo-manager__card">
        <img :src="photo.thumbSrc" :alt="photo.sourceName" />
        <div class="photo-manager__meta">
          <div class="photo-manager__file">
            <strong>{{ photo.sourceName }}</strong>
            <small>{{ photo.width }} x {{ photo.height }}</small>
          </div>

          <label class="manager-field">
            <span>照片标题</span>
            <input v-model="notes[photo.sourceKey].title" placeholder="给这张照片起个名字" />
          </label>

          <div class="photo-manager__row">
            <label class="manager-field">
              <span>日期</span>
              <input v-model="notes[photo.sourceKey].date" type="date" />
            </label>
            <label class="manager-field">
              <span>倾斜角度</span>
              <input
                v-model="notes[photo.sourceKey].rotate"
                type="number"
                min="-2"
                max="2"
                step="0.1"
                placeholder="自动"
              />
            </label>
          </div>

          <label class="manager-field">
            <span>照片备注</span>
            <textarea v-model="notes[photo.sourceKey].note" placeholder="写下这张照片背后的细节" />
          </label>

          <label class="manager-switch">
            <input v-model="notes[photo.sourceKey].hidden" type="checkbox" />
            <span></span>
            <strong>在相册中隐藏这张照片</strong>
          </label>
        </div>
      </article>
    </div>
  </section>
</template>
