<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import PhotoCard from './PhotoCard.vue'
import type { MemoryDay } from '../types/memory'

const props = defineProps<{
  day: MemoryDay
}>()

const emit = defineEmits<{
  open: [photoId: string]
}>()

const root = ref<HTMLElement | null>(null)
const isActive = ref(false)
const measuredHeight = ref(0)
const viewportWidth = ref(typeof window === 'undefined' ? 1440 : window.innerWidth)

let intersectionObserver: IntersectionObserver | null = null
let resizeObserver: ResizeObserver | null = null

const formatDay = (date: string) => {
  const value = new Date(`${date}T00:00:00`)
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return {
    day: String(value.getDate()).padStart(2, '0'),
    weekday: weekdays[value.getDay()],
  }
}

/**
 * 尚未真正渲染到视口附近时，需要一个估算高度占位，避免滚动条长度跳变。
 * 照片生成阶段已经记录宽高，因此这里可以比固定 500px 更准确。
 */
const estimatedHeight = computed(() => {
  const width = root.value?.clientWidth || Math.min(viewportWidth.value - 64, 1480)
  const mobile = viewportWidth.value <= 640
  const tablet = viewportWidth.value <= 1180
  const columns = mobile ? 1 : tablet ? 2 : 3
  const dateRail = mobile ? 0 : viewportWidth.value <= 860 ? 78 : 118
  const contentWidth = Math.max(280, width - dateRail)
  const gap = mobile ? 14 : 20
  const columnWidth = Math.max(220, (contentWidth - gap * (columns - 1)) / columns)

  const photoHeights = props.day.photos.reduce((sum, photo) => {
    const ratio = photo.width > 0 && photo.height > 0 ? photo.height / photo.width : 0.75
    const caption = photo.title ? 56 : 0
    return sum + columnWidth * ratio + caption + gap
  }, 0)

  const storyHeight = mobile ? 155 : 120
  const masonryHeight = photoHeights / columns
  return Math.max(340, Math.ceil(storyHeight + masonryHeight + 24))
})

const placeholderHeight = computed(() => measuredHeight.value || estimatedHeight.value)

const measure = async () => {
  await nextTick()
  if (!root.value || !isActive.value) return
  const height = Math.ceil(root.value.scrollHeight)
  if (height > 0) measuredHeight.value = height
}

const activate = async () => {
  if (isActive.value) return
  isActive.value = true
  await measure()
}

const deactivate = () => {
  if (!isActive.value) return
  if (root.value) measuredHeight.value = Math.max(measuredHeight.value, Math.ceil(root.value.scrollHeight))
  isActive.value = false
}

const onWindowResize = () => {
  viewportWidth.value = window.innerWidth
  // 布局列数变化后旧高度不再完全可信；在再次进入视口时会重新精确测量。
  if (!isActive.value) measuredHeight.value = 0
}

onMounted(() => {
  if (!root.value) return

  intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) activate()
      else deactivate()
    },
    {
      // 提前约 1.5 屏渲染，快速滚动时也不容易看到空白。
      rootMargin: '1500px 0px',
      threshold: 0,
    },
  )
  intersectionObserver.observe(root.value)

  resizeObserver = new ResizeObserver(() => {
    if (isActive.value) measure()
  })
  resizeObserver.observe(root.value)

  window.addEventListener('resize', onWindowResize, { passive: true })
})

onBeforeUnmount(() => {
  intersectionObserver?.disconnect()
  resizeObserver?.disconnect()
  window.removeEventListener('resize', onWindowResize)
})
</script>

<template>
  <div
    ref="root"
    class="virtual-memory-day"
    :class="{ 'is-placeholder': !isActive }"
    :style="!isActive ? { height: `${placeholderHeight}px` } : undefined"
  >
    <Transition name="virtual-day-fade">
      <article v-if="isActive" class="memory-day">
        <aside class="memory-day__date">
          <strong>{{ formatDay(day.date).day }}</strong>
          <span>{{ formatDay(day.date).weekday }}</span>
          <i></i>
        </aside>

        <div class="memory-day__content">
          <div class="memory-day__story">
            <div>
              <span class="memory-day__full-date">{{ day.date.replaceAll('-', ' · ') }}</span>
              <h3 v-if="day.title">{{ day.title }}</h3>
            </div>
            <p v-if="day.description">{{ day.description }}</p>
            <p v-else class="memory-day__story-empty">这一天的故事，等你以后慢慢补上。</p>
          </div>

          <div class="photo-masonry">
            <PhotoCard
              v-for="(photo, index) in day.photos"
              :key="photo.id"
              :photo="photo"
              :index="index"
              @open="emit('open', $event)"
            />
          </div>
        </div>
      </article>
    </Transition>
  </div>
</template>
