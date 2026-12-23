<script setup lang="ts">
import type { GalleryMode } from '../hooks/useGalleryMode'

defineProps<{
  modelValue: GalleryMode
}>()

const emit = defineEmits<{
  'update:modelValue': [value: GalleryMode]
}>()
</script>

<template>
  <div class="gallery-mode-toggle" role="group" aria-label="相册展示模式">
    <button
      class="gallery-mode-toggle__button"
      :class="{ 'is-active': modelValue === 'timeline' }"
      type="button"
      :aria-pressed="modelValue === 'timeline'"
      @click="emit('update:modelValue', 'timeline')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <path d="M14 5h7M14 9h5M3 15h18M3 20h12" />
      </svg>
      <span>回忆日记</span>
    </button>
    <button
      class="gallery-mode-toggle__button"
      :class="{ 'is-active': modelValue === 'waterfall' }"
      type="button"
      :aria-pressed="modelValue === 'waterfall'"
      @click="emit('update:modelValue', 'waterfall')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="8" height="11" rx="1.5" />
        <rect x="13" y="3" width="8" height="7" rx="1.5" />
        <rect x="3" y="16" width="8" height="5" rx="1.5" />
        <rect x="13" y="12" width="8" height="9" rx="1.5" />
      </svg>
      <span>照片瀑布流</span>
    </button>
  </div>
</template>
