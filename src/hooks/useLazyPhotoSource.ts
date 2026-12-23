import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import type { MemoryPhoto } from '../types/memory'
import { initialPhotoSrc, resolvePhotoSrc } from '../utils/photo-assets'

/**
 * 附近才加载缩略图数据。适配原项目的本地 webp / 生产环境 JS 图片分片机制。
 * 错误捕获与竞态校验保证切换图片时不会错图，也不会产生未处理的 Promise。
 */
export function useLazyPhotoSource(photo: Ref<MemoryPhoto>) {
  const imageRef = ref<HTMLElement | null>(null)
  const imageSrc = ref(initialPhotoSrc(photo.value, 'thumb'))
  const shouldLoad = ref(false)
  let observer: IntersectionObserver | null = null
  let requestId = 0

  watch([photo, shouldLoad], async ([currentPhoto, canLoad]) => {
    imageSrc.value = initialPhotoSrc(currentPhoto, 'thumb')
    if (!canLoad) return

    const request = ++requestId
    try {
      const resolved = await resolvePhotoSrc(currentPhoto, 'thumb')
      if (request === requestId && photo.value.id === currentPhoto.id) imageSrc.value = resolved
    } catch {
      // 原路径作为降级占位；不阻断其他图片加载。
    }
  }, { immediate: true })

  onMounted(() => {
    if (!imageRef.value || typeof IntersectionObserver === 'undefined') {
      shouldLoad.value = true
      return
    }

    observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        shouldLoad.value = true
        observer?.disconnect()
        observer = null
      }
    }, { rootMargin: '700px 0px', threshold: 0 })
    observer.observe(imageRef.value)
  })

  onBeforeUnmount(() => {
    requestId += 1
    observer?.disconnect()
  })

  return { imageRef, imageSrc }
}
