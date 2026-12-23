<script setup lang="ts">
import { computed } from 'vue'
import MonthHeading from './MonthHeading.vue'
import VirtualMemoryDay from './VirtualMemoryDay.vue'
import type { MemoryDay } from '../types/memory'

const props = defineProps<{
  monthKey: string
  days: MemoryDay[]
}>()

const emit = defineEmits<{
  open: [photoId: string]
}>()

const photoCount = computed(() =>
  props.days.reduce((sum, day) => sum + day.photos.length, 0),
)
</script>

<template>
  <section v-reveal class="month-section">
    <MonthHeading :month-key="monthKey" :photo-count="photoCount" />

    <VirtualMemoryDay
      v-for="day in days"
      :key="day.id"
      :day="day"
      @open="emit('open', $event)"
    />
  </section>
</template>
