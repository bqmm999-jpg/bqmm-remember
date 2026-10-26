<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { MemoryPhoto } from '../types/memory'
import { initialPhotoSrc, resolvePhotoSrc } from '../utils/photo-assets'

const props = defineProps<{
  photo: MemoryPhoto
  index: number
}>()

const emit = defineEmits<{
  open: [photoId: string]
}>()

const rotation = `${props.photo.rotate ?? 0}deg`
const aspectRatio = computed(() => `${Math.max(props.photo.width, 1)} / ${Math.max(props.photo.height, 1)}`)
const imageSrc = ref(initialPhotoSrc(props.photo, 'thumb'))

watch(
  () => props.photo,
  async (photo) => {
    const currentId = photo.id
    const resolved = await resolvePhotoSrc(photo, 'thumb')
    if (props.photo.id === currentId) imageSrc.value = resolved
  },
  { immediate: true },
)
</script>

<template>
  <button
    v-reveal
    class="photo-card"
    type="button"
    :style="{ '--photo-rotate': rotation, '--delay': `${Math.min(index * 45, 220)}ms` }"
    @click="emit('open', photo.id)"
  >
    <span class="photo-card__image-wrap" :style="{ aspectRatio }">
      <img
        :src="imageSrc"
        :alt="photo.title || '回忆照片'"
        :width="photo.width"
        :height="photo.height"
        loading="lazy"
        decoding="async"
      />
      <span class="photo-card__shine"></span>
      <span class="photo-card__open">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
        </svg>
      </span>
    </span>
    <span v-if="photo.title" class="photo-card__caption">
      <span>{{ photo.title }}</span>
      <i aria-hidden="true">♡</i>
    </span>
  </button>
</template>
