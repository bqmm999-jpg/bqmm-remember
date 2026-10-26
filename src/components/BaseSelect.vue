<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

interface SelectOption {
  value: string
  label: string
}

const props = defineProps<{
  label: string
  modelValue: string
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const root = ref<HTMLElement | null>(null)
const isOpen = ref(false)

const selectedOption = computed(() =>
  props.options.find((option) => option.value === props.modelValue),
)

const displayLabel = computed(() =>
  selectedOption.value?.label ?? props.placeholder ?? '请选择',
)

const close = () => {
  isOpen.value = false
}

const toggle = () => {
  if (props.disabled) return
  isOpen.value = !isOpen.value
}

const choose = (value: string) => {
  if (props.disabled) return
  emit('update:modelValue', value)
  close()
}

const onPointerDown = (event: PointerEvent) => {
  if (!root.value || !(event.target instanceof Node)) return
  if (!root.value.contains(event.target)) close()
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') close()
  if ((event.key === 'Enter' || event.key === ' ') && !isOpen.value) {
    event.preventDefault()
    toggle()
  }
}

watch(isOpen, (value) => {
  if (value) {
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeydown)
    return
  }

  window.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <label
    ref="root"
    class="select-field custom-select"
    :class="{ 'is-disabled': disabled, 'is-open': isOpen }"
  >
    <span>{{ label }}</span>
    <button
      class="custom-select__button"
      type="button"
      :disabled="disabled"
      :aria-expanded="isOpen"
      @click="toggle"
    >
      <span>{{ displayLabel }}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m7 10 5 5 5-5" />
      </svg>
    </button>

    <Transition name="select-pop">
      <div v-if="isOpen" class="custom-select__menu" role="listbox">
        <button
          v-for="option in options"
          :key="option.value"
          class="custom-select__option"
          :class="{ 'is-selected': option.value === modelValue }"
          type="button"
          role="option"
          :aria-selected="option.value === modelValue"
          @click="choose(option.value)"
        >
          {{ option.label }}
        </button>
      </div>
    </Transition>
  </label>
</template>
