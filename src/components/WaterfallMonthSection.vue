<script setup lang="ts">
import { toRef } from 'vue'
import { useWaterfallLayout } from '../hooks/useWaterfallLayout'
import type { GalleryPhoto } from '../types/memory'
import MonthHeading from './MonthHeading.vue'
import WaterfallPhotoCard from './WaterfallPhotoCard.vue'

const props = defineProps<{
  monthKey: string
  photos: GalleryPhoto[]
}>()

const emit = defineEmits<{
  open: [photoId: string]
}>()

const { containerRef, layout } = useWaterfallLayout(toRef(props, 'photos'))
</script>

<template>
  <div class="waterfall-month-content">
    <MonthHeading :month-key="monthKey" :photo-count="photos.length" />

    <div ref="containerRef" class="waterfall-grid">
      <div
        v-for="(column, index) in layout.columns"
        :key="index"
        class="waterfall-column"
      >
        <WaterfallPhotoCard
          v-for="photo in column"
          :key="photo.id"
          :photo="photo"
          @open="emit('open', $event)"
        />
      </div>
    </div>
  </div>
</template>
