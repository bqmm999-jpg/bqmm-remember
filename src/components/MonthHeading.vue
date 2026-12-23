<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  monthKey: string
  photoCount: number
}>()

const monthMeta = computed(() => {
  const [year, month] = props.monthKey.split('-').map(Number)
  const monthNames = [
    'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
    'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
  ]
  return { year, month, english: monthNames[month - 1] }
})
</script>

<template>
  <header class="month-heading">
    <div class="month-heading__number">{{ String(monthMeta.month).padStart(2, '0') }}</div>
    <div class="month-heading__title">
      <span>{{ monthMeta.english }}</span>
      <h2>{{ monthMeta.year }} 年 {{ monthMeta.month }} 月</h2>
    </div>
    <div class="month-heading__line"></div>
    <div class="month-heading__count">{{ photoCount }} photos</div>
  </header>
</template>
