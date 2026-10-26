<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const visible = ref(false)
const onScroll = () => {
  visible.value = window.scrollY > 400
}
const goTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <Transition name="back-top">
    <button v-if="visible" class="back-top" type="button" aria-label="返回顶部" @click="goTop">↑</button>
  </Transition>
</template>
