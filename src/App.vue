<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import AppHeader from './components/AppHeader.vue'
import BackTop from './components/BackTop.vue'
import MemoryFilter from './components/MemoryFilter.vue'
import MonthSection from './components/MonthSection.vue'
import PhotoLightbox from './components/PhotoLightbox.vue'
import { memories } from './data/memories'
import type { GalleryPhoto, MemoryDay } from './types/memory'

const isDev = import.meta.env.DEV
const PhotoManager = isDev ? defineAsyncComponent(() => import('./components/PhotoManager.vue')) : null

const selectedYear = ref('')
const selectedMonth = ref('')
const selectedDay = ref('')
const sortOrder = ref<'desc' | 'asc'>('desc')
const activePhotoId = ref<string | null>(null)
const showManager = ref(false)

const sortedMemories = computed(() =>
  [...memories].sort((a, b) =>
    sortOrder.value === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
  ),
)

const years = computed(() =>
  [...new Set(memories.map((item) => Number(item.date.slice(0, 4))))].sort((a, b) => b - a),
)

const filteredMemories = computed(() => {
  return sortedMemories.value.filter((item) => {
    const [year, month, day] = item.date.split('-')
    if (selectedYear.value && year !== selectedYear.value) return false
    if (selectedMonth.value && month !== selectedMonth.value) return false
    if (selectedDay.value && day !== selectedDay.value) return false
    return true
  })
})

const groupedByMonth = computed(() => {
  const groups = new Map<string, MemoryDay[]>()

  filteredMemories.value.forEach((item) => {
    const monthKey = item.date.slice(0, 7)
    const existing = groups.get(monthKey) ?? []
    existing.push(item)
    groups.set(monthKey, existing)
  })

  return [...groups.entries()].map(([monthKey, days]) => ({ monthKey, days }))
})

const allPhotos = computed<GalleryPhoto[]>(() =>
  filteredMemories.value.flatMap((day) =>
    day.photos.map((photo) => ({
      ...photo,
      date: day.date,
      dayTitle: day.title,
      dayDescription: day.description,
    })),
  ),
)

const totalPhotoCount = computed(() =>
  memories.reduce((sum, day) => sum + day.photos.length, 0),
)

const totalMonthCount = computed(() => new Set(memories.map((item) => item.date.slice(0, 7))).size)

const filterLabel = computed(() => {
  if (!selectedYear.value) return '全部回忆'
  if (!selectedMonth.value) return `${selectedYear.value} 年`
  if (!selectedDay.value) return `${selectedYear.value} 年 ${Number(selectedMonth.value)} 月`
  return `${selectedYear.value} 年 ${Number(selectedMonth.value)} 月 ${Number(selectedDay.value)} 日`
})

const clearFilter = () => {
  selectedYear.value = ''
  selectedMonth.value = ''
  selectedDay.value = ''
}

const openPhoto = (photoId: string) => {
  activePhotoId.value = photoId
}
</script>

<template>
  <div class="app-shell">
    <AppHeader
      :day-count="memories.length"
      :photo-count="totalPhotoCount"
      :month-count="totalMonthCount"
    />

    <main id="memory-gallery" class="gallery-shell">
      <button v-if="isDev" class="manager-entry" type="button" @click="showManager = !showManager">
        {{ showManager ? '返回相册' : '照片管理' }}
      </button>

      <component :is="PhotoManager" v-if="isDev && showManager && PhotoManager" />

      <template v-else>
        <MemoryFilter
          v-model:selected-year="selectedYear"
          v-model:selected-month="selectedMonth"
          v-model:selected-day="selectedDay"
          v-model:sort-order="sortOrder"
          :years="years"
          @reset="clearFilter"
        />

        <div class="gallery-overview" v-reveal>
          <div>
            <span class="section-kicker">OUR MEMORIES</span>
            <h2>{{ filterLabel }}</h2>
          </div>
          <p>
            共找到 <strong>{{ filteredMemories.length }}</strong> 个日子，
            <strong>{{ allPhotos.length }}</strong> 张照片
          </p>
        </div>

        <TransitionGroup name="month-list" tag="div" class="month-list">
          <MonthSection
            v-for="group in groupedByMonth"
            :key="group.monthKey"
            :month-key="group.monthKey"
            :days="group.days"
            @open="openPhoto"
          />
        </TransitionGroup>

        <Transition name="empty-fade">
          <section v-if="!filteredMemories.length" class="empty-memory">
            <div class="empty-memory__icon">♥</div>
            <h3>这一天暂时还没有留下照片</h3>
            <p>换个日期看看，或者以后把新的故事补进来。</p>
            <button class="secondary-button" type="button" @click="clearFilter">查看全部回忆</button>
          </section>
        </Transition>
      </template>

      <footer class="page-footer">
        <span>♥</span>
        <p>未完待续 · 我们还有很多日子可以慢慢收藏</p>
        <span>♥</span>
      </footer>
    </main>

    <BackTop />

    <PhotoLightbox
      :photos="allPhotos"
      :active-id="activePhotoId"
      @close="activePhotoId = null"
      @change="activePhotoId = $event"
    />
  </div>
</template>
