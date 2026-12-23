<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { distributeWaterfallPhotos } from '../hooks/useWaterfallLayout'
import { useVirtualSection } from '../hooks/useVirtualSection'
import type { GalleryPhoto } from '../types/memory'
import WaterfallMonthSection from './WaterfallMonthSection.vue'

const props = defineProps<{
  monthKey: string
  photos: GalleryPhoto[]
}>()

const emit = defineEmits<{
  open: [photoId: string]
}>()

const viewportWidth = ref(typeof window === 'undefined' ? 1200 : window.innerWidth)
const estimatedHeight = computed(() => {
  const viewport = viewportWidth.value
  const width = viewport <= 640
    ? viewport - 24
    : viewport <= 860
      ? Math.min(viewport - 36, 760)
      : Math.min(viewport - 64, 1480)
  // 约 95px 的月份标题区，加上每月瀑布流的估算高度。
  return Math.max(160, Math.ceil(95 + distributeWaterfallPhotos(props.photos, width).height))
})
const { sectionRef, isActive, placeholderHeight, measuredHeight } = useVirtualSection(estimatedHeight)

function onResize() {
  viewportWidth.value = window.innerWidth
  // 屏幕转向或浏览器宽度发生变化后，不能继续用旧列宽测出的占位高度。
  measuredHeight.value = 0
}

// 切换年月日筛选后，同一月份的图片数量可能变化，必须使旧占位高度失效。
watch(() => props.photos, () => { measuredHeight.value = 0 })

onMounted(() => window.addEventListener('resize', onResize, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))
</script>

<template>
  <section
    ref="sectionRef"
    class="month-section waterfall-month"
    :class="{ 'is-placeholder': !isActive }"
    :style="!isActive ? { height: `${placeholderHeight}px` } : undefined"
    :aria-label="`${monthKey}，共 ${photos.length} 张照片`"
  >
    <WaterfallMonthSection
      v-if="isActive"
      :month-key="monthKey"
      :photos="photos"
      @open="emit('open', $event)"
    />
  </section>
</template>
