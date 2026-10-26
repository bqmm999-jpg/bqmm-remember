<script setup lang="ts">
import { computed } from 'vue'
import BaseSelect from './BaseSelect.vue'

type SelectOption = {
  value: string
  label: string
}

const props = defineProps<{
  years: number[]
  selectedYear: string
  selectedMonth: string
  selectedDay: string
  sortOrder: 'desc' | 'asc'
}>()

const emit = defineEmits<{
  'update:selectedYear': [value: string]
  'update:selectedMonth': [value: string]
  'update:selectedDay': [value: string]
  'update:sortOrder': [value: 'desc' | 'asc']
  reset: []
}>()

const yearOptions = computed<SelectOption[]>(() => [
  { value: '', label: '全部年份' },
  ...props.years.map((year) => ({
    value: String(year),
    label: `${year} 年`,
  })),
])

const monthOptions: SelectOption[] = [
  { value: '', label: '全年' },
  ...Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1).padStart(2, '0'),
    label: `${index + 1} 月`,
  })),
]

const dayOptions = computed<SelectOption[]>(() => {
  if (!props.selectedYear || !props.selectedMonth) return [{ value: '', label: '整月' }]

  const days = new Date(Number(props.selectedYear), Number(props.selectedMonth), 0).getDate()
  return [
    { value: '', label: '整月' },
    ...Array.from({ length: days }, (_, index) => ({
      value: String(index + 1).padStart(2, '0'),
      label: `${index + 1} 日`,
    })),
  ]
})

const sortOptions: SelectOption[] = [
  { value: 'desc', label: '最新在前' },
  { value: 'asc', label: '最早在前' },
]

const hasFilter = computed(
  () => Boolean(props.selectedYear || props.selectedMonth || props.selectedDay),
)

const onYearChange = (value: string) => {
  emit('update:selectedYear', value)
  emit('update:selectedMonth', '')
  emit('update:selectedDay', '')
}

const onMonthChange = (value: string) => {
  emit('update:selectedMonth', value)
  emit('update:selectedDay', '')
}

const onSortChange = (value: string) => {
  if (value === 'desc' || value === 'asc') emit('update:sortOrder', value)
}
</script>

<template>
  <section class="filter-card" aria-label="按日期查找照片">
    <div class="filter-card__copy">
      <span class="section-kicker">FIND A MEMORY</span>
      <h2>去某一天看看</h2>
      <p>可以按年份、月份或具体日期翻找，也可以切换时间顺序重新浏览。</p>
    </div>

    <div class="date-filter">
      <BaseSelect
        label="年份"
        :model-value="selectedYear"
        :options="yearOptions"
        @update:model-value="onYearChange"
      />

      <span class="date-filter__slash">/</span>

      <BaseSelect
        label="月份"
        :model-value="selectedMonth"
        :options="monthOptions"
        :disabled="!selectedYear"
        @update:model-value="onMonthChange"
      />

      <span class="date-filter__slash">/</span>

      <BaseSelect
        label="日期"
        :model-value="selectedDay"
        :options="dayOptions"
        :disabled="!selectedMonth"
        @update:model-value="emit('update:selectedDay', $event)"
      />

      <BaseSelect
        label="排序"
        :model-value="sortOrder"
        :options="sortOptions"
        @update:model-value="onSortChange"
      />

      <button
        v-if="hasFilter"
        class="reset-button"
        type="button"
        title="清空筛选"
        @click="emit('reset')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
        <span>清空</span>
      </button>
    </div>
  </section>
</template>
