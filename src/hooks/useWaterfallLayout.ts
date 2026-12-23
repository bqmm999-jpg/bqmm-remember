import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import type { GalleryPhoto } from '../types/memory'

export const WATERFALL_GAP = 16

/** 以容器宽度为准，而不是设备类型；即使 320px 小屏也始终保持两列。 */
export function getWaterfallColumnCount(width: number): number {
  if (width <= 700) return 2
  if (width <= 1060) return 3
  if (width <= 1500) return 4
  return 5
}

/** 根据图片原始宽高估算卡片高度；标题有独立的固定占位。 */
export function estimateWaterfallPhotoHeight(photo: GalleryPhoto, columnWidth: number): number {
  const ratio = photo.width > 0 && photo.height > 0 ? photo.height / photo.width : 1
  return columnWidth * ratio + (photo.title ? 50 : 0)
}

/**
 * 最短列优先：每个新照片放入当前累计高度最低的列。
 * 返回值既用于真实渲染，也用于虚拟月份的占位高度估算。
 */
export function distributeWaterfallPhotos(photos: readonly GalleryPhoto[], width: number) {
  const count = getWaterfallColumnCount(width)
  const columns: GalleryPhoto[][] = Array.from({ length: count }, () => [])
  const heights = Array(count).fill(0) as number[]
  const columnWidth = Math.max(1, (Math.max(width, count) - WATERFALL_GAP * (count - 1)) / count)

  for (const photo of photos) {
    const target = heights.indexOf(Math.min(...heights))
    columns[target].push(photo)
    heights[target] += estimateWaterfallPhotoHeight(photo, columnWidth) + WATERFALL_GAP
  }

  return {
    columns,
    height: Math.max(0, ...heights) - (photos.length ? WATERFALL_GAP : 0),
  }
}

/** 组件自己观察容器宽度，屏幕旋转 / 侧栏变化时重新布局。 */
export function useWaterfallLayout(photos: Ref<GalleryPhoto[]>) {
  const containerRef = ref<HTMLElement | null>(null)
  const containerWidth = ref(0)
  const layout = computed(() => distributeWaterfallPhotos(photos.value, containerWidth.value))
  let observer: ResizeObserver | null = null

  onMounted(() => {
    if (!containerRef.value) return
    containerWidth.value = containerRef.value.clientWidth

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(([entry]) => {
        if (entry) containerWidth.value = entry.contentRect.width
      })
      observer.observe(containerRef.value)
    }
  })

  onBeforeUnmount(() => observer?.disconnect())

  return { containerRef, layout }
}
