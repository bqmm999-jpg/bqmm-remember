<script setup lang="ts">
import { toRef } from 'vue'
import type { GalleryPhoto } from '../types/memory'
import { useLazyPhotoSource } from '../hooks/useLazyPhotoSource'

const props = defineProps<{
  photo: GalleryPhoto
}>()

const emit = defineEmits<{
  open: [photoId: string]
}>()

const { imageRef, imageSrc } = useLazyPhotoSource(toRef(props, 'photo'))
</script>

<template>
  <button
    ref="imageRef"
    class="waterfall-photo-card"
    type="button"
    :aria-label="`查看 ${photo.date} 的照片${photo.title ? `：${photo.title}` : ''}`"
    @click="emit('open', photo.id)"
  >
    <span
      class="waterfall-photo-card__image"
      :style="{ aspectRatio: `${Math.max(1, photo.width)} / ${Math.max(1, photo.height)}` }"
    >
      <img
        :src="imageSrc"
        :alt="photo.title || `${photo.date} 的照片`"
        :width="photo.width"
        :height="photo.height"
        loading="lazy"
        decoding="async"
      />
      <span class="waterfall-photo-card__date">{{ Number(photo.date.slice(8, 10)) }} 日</span>
      <span class="waterfall-photo-card__expand" aria-hidden="true">↗</span>
    </span>
    <span v-if="photo.title" class="waterfall-photo-card__caption">{{ photo.title }}</span>
  </button>
</template>
