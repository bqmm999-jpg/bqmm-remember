<script setup lang="ts">
defineProps<{
  dayCount: number
  photoCount: number
  monthCount: number
}>()

const scrollToGallery = () => {
  document.querySelector('#memory-gallery')?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <header class="hero-shell">
    <div class="hero-decoration hero-decoration--one" aria-hidden="true"></div>
    <div class="hero-decoration hero-decoration--two" aria-hidden="true"></div>

    <div class="hero-content">
      <div class="hero-eyebrow">
        <span class="hero-eyebrow__dot"></span>
        OUR LITTLE UNIVERSE
      </div>

      <h1 class="hero-title">
        把日子过成<br />
        <em>值得收藏的瞬间</em>
      </h1>

      <p class="hero-copy">
        照片会变旧，日期会越走越远，<br class="desktop-only" />
        但我们可以把喜欢的那些时刻留在这里。
      </p>

      <div class="hero-actions">
        <button class="primary-button" type="button" @click="scrollToGallery">
          <span>开始翻阅</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M6.5 13.5 12 19l5.5-5.5" />
          </svg>
        </button>
        <span class="hero-note">Made for two, kept for always.</span>
      </div>
    </div>

    <div class="hero-card-stack" aria-hidden="true">
      <div class="paper-card paper-card--back">
        <span>today</span>
      </div>
      <div class="paper-card paper-card--middle"></div>
      <div class="paper-card paper-card--front">
        <div class="paper-card__photo"></div>
        <div class="paper-card__caption">“有你在的普通一天。”</div>
        <div class="paper-card__heart">♡</div>
      </div>
    </div>

    <div class="hero-stats">
      <div class="hero-stat">
        <strong>{{ dayCount }}</strong>
        <span>个日子</span>
      </div>
      <i></i>
      <div class="hero-stat">
        <strong>{{ photoCount }}</strong>
        <span>张照片</span>
      </div>
      <i></i>
      <div class="hero-stat">
        <strong>{{ monthCount }}</strong>
        <span>个月份</span>
      </div>
    </div>
  </header>
</template>
