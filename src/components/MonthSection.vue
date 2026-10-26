<script setup lang="ts">
import { computed } from 'vue'
import VirtualMemoryDay from './VirtualMemoryDay.vue'
import type { MemoryDay } from '../types/memory'

const props = defineProps<{
  monthKey: string
  days: MemoryDay[]
}>()

const emit = defineEmits<{
  open: [photoId: string]
}>()

const monthMeta = computed(() => {
  const [year, month] = props.monthKey.split('-').map(Number)
  const monthNames = [
    'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
    'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
  ]
  return {
    year,
    month,
    english: monthNames[month - 1],
    photoCount: props.days.reduce((sum, day) => sum + day.photos.length, 0),
  }
})
</script>

<template>
  <section v-reveal class="month-section">
    <header class="month-heading">
      <div class="month-heading__number">{{ String(monthMeta.month).padStart(2, '0') }}</div>
      <div class="month-heading__title">
        <span>{{ monthMeta.english }}</span>
        <h2>{{ monthMeta.year }} 年 {{ monthMeta.month }} 月</h2>
      </div>
      <div class="month-heading__line"></div>
      <div class="month-heading__count">{{ monthMeta.photoCount }} photos</div>
    </header>

    <VirtualMemoryDay
      v-for="day in days"
      :key="day.id"
      :day="day"
      @open="emit('open', $event)"
    />
  </section>
</template>
