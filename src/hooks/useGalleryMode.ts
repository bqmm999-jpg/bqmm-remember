import { ref, watch } from 'vue'

export type GalleryMode = 'timeline' | 'waterfall'

const STORAGE_KEY = 'couple-album-gallery-mode'

/** 保留原有「回忆日记」作为首次访问默认模式，用户切换后记住偏好。 */
export function useGalleryMode() {
  let initialMode: GalleryMode = 'timeline'

  try {
    if (typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY) === 'waterfall') {
      initialMode = 'waterfall'
    }
  } catch {
    // 无痕浏览或禁止本地存储时仍可正常切换模式。
  }

  const galleryMode = ref<GalleryMode>(initialMode)

  watch(galleryMode, (value) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // 持久化失败不影响交互。
    }
  })

  return { galleryMode }
}
