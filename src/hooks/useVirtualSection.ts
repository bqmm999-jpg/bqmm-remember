import { computed, nextTick, onBeforeUnmount, onMounted, ref, type ComputedRef } from 'vue'

/**
 * 月份级虚拟渲染：月标题和照片一起挂载/卸载，远离屏幕的月份只留下等高占位。
 * 这样可以直接滚动所有月份，而不会一次创建数百张图片 DOM 节点。
 */
export function useVirtualSection(estimatedHeight: ComputedRef<number>) {
  const sectionRef = ref<HTMLElement | null>(null)
  const isActive = ref(false)
  const measuredHeight = ref(0)
  const placeholderHeight = computed(() => measuredHeight.value || estimatedHeight.value)
  let intersectionObserver: IntersectionObserver | null = null
  let resizeObserver: ResizeObserver | null = null

  async function measure() {
    await nextTick()
    const element = sectionRef.value
    if (!element || !isActive.value) return
    const height = Math.ceil(element.scrollHeight)
    if (height > 0) measuredHeight.value = height
  }

  async function activate() {
    if (isActive.value) return
    isActive.value = true
    await measure()
  }

  function deactivate() {
    if (!isActive.value) return
    const height = Math.ceil(sectionRef.value?.scrollHeight ?? 0)
    if (height > 0) measuredHeight.value = height
    isActive.value = false
  }

  onMounted(() => {
    const root = sectionRef.value
    if (!root) return

    if (typeof IntersectionObserver === 'undefined') {
      void activate()
    } else {
      intersectionObserver = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) void activate()
          else deactivate()
        },
        { rootMargin: '1300px 0px', threshold: 0 },
      )
      intersectionObserver.observe(root)
    }

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        if (isActive.value) void measure()
      })
      resizeObserver.observe(root)
    }
  })

  onBeforeUnmount(() => {
    intersectionObserver?.disconnect()
    resizeObserver?.disconnect()
  })

  return { sectionRef, isActive, placeholderHeight, measuredHeight }
}
