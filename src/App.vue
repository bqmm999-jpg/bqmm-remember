<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import AppHeader from './components/AppHeader.vue'
import BackTop from './components/BackTop.vue'
import GalleryModeToggle from './components/GalleryModeToggle.vue'
import MemoryFilter from './components/MemoryFilter.vue'
import MonthSection from './components/MonthSection.vue'
import PhotoLightbox from './components/PhotoLightbox.vue'
import VirtualWaterfallMonth from './components/VirtualWaterfallMonth.vue'
import { useGalleryData } from './hooks/useGalleryData'
import { useGalleryMode } from './hooks/useGalleryMode'
import { memories } from './data/memories'

const isDev = import.meta.env.DEV
const PhotoManager = isDev ? defineAsyncComponent(() => import('./components/PhotoManager.vue')) : null

const {
  selectedYear,
  selectedMonth,
  selectedDay,
  sortOrder,
  years,
  filteredMemories,
  groupedByMonth,
  allPhotos,
  totalPhotoCount,
  totalMonthCount,
  filterLabel,
  clearFilter,
} = useGalleryData(memories)

const { galleryMode } = useGalleryMode()
const activePhotoId = ref<string | null>(null)
const showManager = ref(false)

function openPhoto(photoId: string) {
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
          <div class="gallery-overview__actions">
            <p>
              共找到 <strong>{{ filteredMemories.length }}</strong> 个日子，
              <strong>{{ allPhotos.length }}</strong> 张照片
            </p>
            <GalleryModeToggle v-model="galleryMode" />
          </div>
        </div>

        <TransitionGroup
          v-if="galleryMode === 'timeline'"
          name="month-list"
          tag="div"
          class="month-list"
        >
          <MonthSection
            v-for="group in groupedByMonth"
            :key="group.monthKey"
            :month-key="group.monthKey"
            :days="group.days"
            @open="openPhoto"
          />
        </TransitionGroup>

        <div v-else class="month-list waterfall-month-list">
          <VirtualWaterfallMonth
            v-for="group in groupedByMonth"
            :key="group.monthKey"
            :month-key="group.monthKey"
            :photos="group.photos"
            @open="openPhoto"
          />
        </div>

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
