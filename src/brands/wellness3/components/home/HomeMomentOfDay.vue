<template>
  <div class="moment-card" @click="goToSession">
    <div class="moment-card__img" :style="momentImgStyle">
      <span class="moment-card__time-label">{{ label }}</span>
      <button type="button" class="moment-card__play">
        <Icon icon="lucide:play" class="app-icon app-icon--sm" aria-hidden="true" />
        {{ t('home.play') }}
      </button>
    </div>
    <div class="moment-card__body">
      <p class="moment-card__sub">{{ t('home.moment_title') }}</p>
      <h3 class="moment-card__title">{{ session?.title }}</h3>
      <p class="moment-card__meta">{{ session?.type }} · {{ session ? Math.round(session.duration / 60) : 0 }} {{ t('explore.min') }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useMomentOfDay } from '@/composables/useGreeting'
import { usePlayerStore } from '@/stores/player'
import { routeForProduct } from '@/utils/productKinds'

const { t }   = useI18n()
const router  = useRouter()
const player  = usePlayerStore()
const { session, label } = useMomentOfDay()

const momentImgStyle = computed(() => {
  const s = session.value
  if (!s) return {}
  const src = s.thumbnail || s.banner
  return src
    ? { backgroundImage: `url("${src}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: s.thumbnailGradient }
})

function goToSession() {
  if (!session.value) return
  const route = routeForProduct(session.value)
  if (route) router.push(route)
}
</script>

<style scoped>
.moment-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg); overflow: hidden;
  cursor: pointer; transition: all var(--duration-normal) var(--ease-smooth);
  display: flex; flex-direction: column;
  min-width: 0;
}
.moment-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }

.moment-card__img {
  height: 160px; position: relative;
  display: flex; align-items: flex-end; padding: 16px;
}
.moment-card__time-label {
  position: absolute; top: 14px; inset-inline-start: 14px;
  background: rgba(255,255,255,0.9); border-radius: 100px;
  padding: 4px 12px; font-size: 12px; font-weight: 600; color: var(--text-primary);
}
.moment-card__play {
  margin-inline-start: auto; padding: 10px 20px;
  background: rgba(255,255,255,0.9); border: none; border-radius: 100px;
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 13px; font-weight: 600; color: var(--text-primary); cursor: pointer;
  transition: all var(--duration-fast);
}
.moment-card:hover .moment-card__play { background: white; transform: scale(1.05); }

.moment-card__body { padding: 20px; }
.moment-card__sub   { font-size: 12px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
.moment-card__title { font-family: var(--font-display); font-size: 24px; font-weight: 500; color: var(--text-primary); margin-bottom: 8px; }
.moment-card__meta  { font-size: 14px; color: var(--text-secondary); }

@media (max-width: 640px) {
  .moment-card__img {
    height: 132px;
    padding: 12px;
  }
  .moment-card__play {
    padding: 8px 12px;
    font-size: 12px;
  }
  .moment-card__body {
    padding: 14px;
  }
  .moment-card__title {
    font-size: 20px;
    line-height: 1.2;
  }
  .moment-card__meta {
    font-size: 13px;
  }
}
</style>
