<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { GalleryPhoto } from '../types/memory'
import { initialPhotoSrc, resolvePhotoSrc } from '../utils/photo-assets'

const props = defineProps<{
  photos: GalleryPhoto[]
  activeId: string | null
}>()

const emit = defineEmits<{
  close: []
  change: [photoId: string]
}>()

const touchStartX = ref<number | null>(null)
const touchStartY = ref<number | null>(null)
const activePhotoSrc = ref('')

const currentIndex = computed(() =>
  props.activeId ? props.photos.findIndex((photo) => photo.id === props.activeId) : -1,
)

const currentPhoto = computed(() =>
  currentIndex.value >= 0 ? props.photos[currentIndex.value] : null,
)

const isOpen = computed(() => Boolean(currentPhoto.value))

const go = (direction: -1 | 1) => {
  if (props.photos.length <= 1 || currentIndex.value < 0) return
  const nextIndex = (currentIndex.value + direction + props.photos.length) % props.photos.length
  emit('change', props.photos[nextIndex].id)
}

const onKeydown = (event: KeyboardEvent) => {
  if (!isOpen.value) return
  if (event.key === 'Escape') emit('close')
  if (event.key === 'ArrowLeft') go(-1)
  if (event.key === 'ArrowRight') go(1)
}

const onTouchStart = (event: TouchEvent) => {
  touchStartX.value = event.touches[0]?.clientX ?? null
  touchStartY.value = event.touches[0]?.clientY ?? null
}

const onTouchEnd = (event: TouchEvent) => {
  if (touchStartX.value === null || touchStartY.value === null) return
  const end = event.changedTouches[0]
  if (!end) return

  const diffX = end.clientX - touchStartX.value
  const diffY = end.clientY - touchStartY.value

  if (Math.abs(diffX) > 55 && Math.abs(diffX) > Math.abs(diffY)) {
    go(diffX > 0 ? -1 : 1)
  }

  touchStartX.value = null
  touchStartY.value = null
}

const preloadAround = () => {
  if (currentIndex.value < 0 || props.photos.length < 2) return
  for (const offset of [-1, 1]) {
    const index = (currentIndex.value + offset + props.photos.length) % props.photos.length
    const photo = props.photos[index]
    if (photo) {
      const image = new Image()
      resolvePhotoSrc(photo, 'full').then((src) => {
        image.src = src
      }).catch(() => {
        // Ignore preload failures; the active image has its own fallback.
      })
    }
  }
}

watch([currentIndex, () => props.photos.length], preloadAround, { immediate: true })

watch(currentPhoto, async (photo) => {
  if (!photo) {
    activePhotoSrc.value = ''
    return
  }

  const currentId = photo.id
  activePhotoSrc.value = initialPhotoSrc(photo, 'full')

  const resolved = await resolvePhotoSrc(photo, 'full')
  if (currentPhoto.value?.id === currentId) activePhotoSrc.value = resolved
}, { immediate: true })

const useThumbFallback = async () => {
  const photo = currentPhoto.value
  if (!photo || activePhotoSrc.value === photo.src) return

  const currentId = photo.id
  const resolved = await resolvePhotoSrc(photo, 'thumb')
  if (currentPhoto.value?.id === currentId) activePhotoSrc.value = resolved
}

watch(isOpen, (value) => {
  document.documentElement.classList.toggle('lightbox-open', value)
})

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.documentElement.classList.remove('lightbox-open')
})
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox-fade">
      <div
        v-if="currentPhoto"
        class="lightbox"
        role="dialog"
        aria-modal="true"
        :aria-label="`查看照片：${currentPhoto.title || currentPhoto.sourceName}`"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
      >
        <button class="lightbox__backdrop" type="button" aria-label="关闭详情" @click="emit('close')"></button>

        <button class="lightbox__close" type="button" aria-label="关闭" @click="emit('close')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>

        <button
          v-if="photos.length > 1"
          class="lightbox__nav lightbox__nav--prev"
          type="button"
          aria-label="上一张"
          @click="go(-1)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
        </button>

        <div class="lightbox__stage">
          <Transition name="photo-swap" mode="out-in">
            <div :key="currentPhoto.id" class="lightbox__photo-panel">
              <div class="lightbox__image-shell">
                <img
                  :src="activePhotoSrc"
                  :alt="currentPhoto.title || '回忆照片'"
                  @error="useThumbFallback"
                />
                <span class="lightbox__counter">
                  {{ currentIndex + 1 }} / {{ photos.length }}
                </span>
              </div>

              <div class="lightbox__info">
                <div class="lightbox__date">{{ currentPhoto.date.replaceAll('-', ' / ') }}</div>
                <h2 v-if="currentPhoto.title">{{ currentPhoto.title }}</h2>
                <p v-if="currentPhoto.dayDescription" class="lightbox__story">{{ currentPhoto.dayDescription }}</p>
                <p v-if="currentPhoto.note" class="lightbox__note">
                  <span>♡</span>{{ currentPhoto.note }}
                </p>
                <div class="lightbox__swipe-tip">移动端可左右滑动切换照片</div>
              </div>
            </div>
          </Transition>
        </div>

        <button
          v-if="photos.length > 1"
          class="lightbox__nav lightbox__nav--next"
          type="button"
          aria-label="下一张"
          @click="go(1)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
        </button>
      </div>
    </Transition>
  </Teleport>
</template>
