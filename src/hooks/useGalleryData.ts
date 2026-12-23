import { computed, ref } from 'vue'
import type { GalleryPhoto, MemoryDay } from '../types/memory'

export type SortOrder = 'desc' | 'asc'

export interface GalleryMonth {
  monthKey: string
  days: MemoryDay[]
  photos: GalleryPhoto[]
}

/**
 * 相册数据的唯一入口：日期筛选、排序、按月分组与灯箱照片顺序统一从这里派生。
 * 两种展示模式使用同一份数据，避免筛选或排序状态不同步。
 */
export function useGalleryData(memories: readonly MemoryDay[]) {
  const selectedYear = ref('')
  const selectedMonth = ref('')
  const selectedDay = ref('')
  const sortOrder = ref<SortOrder>('desc')

  const sortedMemories = computed(() =>
    [...memories].sort((a, b) =>
      sortOrder.value === 'desc'
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date),
    ),
  )

  const years = computed(() =>
    [...new Set(memories.map((item) => Number(item.date.slice(0, 4))))].sort((a, b) => b - a),
  )

  const filteredMemories = computed(() =>
    sortedMemories.value.filter((item) => {
      const [year, month, day] = item.date.split('-')
      if (selectedYear.value && year !== selectedYear.value) return false
      if (selectedMonth.value && month !== selectedMonth.value) return false
      if (selectedDay.value && day !== selectedDay.value) return false
      return true
    }),
  )

  const allPhotos = computed<GalleryPhoto[]>(() =>
    filteredMemories.value.flatMap((day) =>
      day.photos.map((photo) => ({
        ...photo,
        date: day.date,
        dayTitle: day.title,
        dayDescription: day.description,
      })),
    ),
  )

  const groupedByMonth = computed<GalleryMonth[]>(() => {
    const groups = new Map<string, GalleryMonth>()

    for (const day of filteredMemories.value) {
      const monthKey = day.date.slice(0, 7)
      let group = groups.get(monthKey)
      if (!group) {
        group = { monthKey, days: [], photos: [] }
        groups.set(monthKey, group)
      }
      group.days.push(day)
    }

    // 从 allPhotos 派生每月图片，保持时间顺序与灯箱左右切换完全一致。
    for (const photo of allPhotos.value) {
      groups.get(photo.date.slice(0, 7))?.photos.push(photo)
    }

    return [...groups.values()]
  })

  const totalPhotoCount = computed(() =>
    memories.reduce((sum, day) => sum + day.photos.length, 0),
  )
  const totalMonthCount = computed(() =>
    new Set(memories.map((item) => item.date.slice(0, 7))).size,
  )

  const filterLabel = computed(() => {
    if (!selectedYear.value) return '全部回忆'
    if (!selectedMonth.value) return `${selectedYear.value} 年`
    if (!selectedDay.value) return `${selectedYear.value} 年 ${Number(selectedMonth.value)} 月`
    return `${selectedYear.value} 年 ${Number(selectedMonth.value)} 月 ${Number(selectedDay.value)} 日`
  })

  function clearFilter() {
    selectedYear.value = ''
    selectedMonth.value = ''
    selectedDay.value = ''
  }

  return {
    selectedYear,
    selectedMonth,
    selectedDay,
    sortOrder,
    years,
    filteredMemories,
    groupedByMonth,
    allPhotos,
    totalPhotoCount,
    totalMonthCount,
    filterLabel,
    clearFilter,
  }
}
