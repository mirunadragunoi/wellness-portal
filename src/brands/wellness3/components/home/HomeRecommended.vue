<template>
  <div class="recommended">
    <div class="recommended__header">
      <h2 class="recommended__title">{{ t('home.recommended_title') }}</h2>
      <RouterLink to="/explore" class="recommended__see-all">
        {{ t('home.see_all') }}
        <Icon icon="lucide:chevron-right" class="rtl-flip app-icon app-icon--xs" aria-hidden="true" />
      </RouterLink>
    </div>
    <div class="recommended__scroll">
      <div class="recommended__track">
        <div
          v-for="session in recommended"
          :key="session.id"
          class="session-card"
          @click="goToSession(session)"
        >
          <div class="session-card__img" :style="sessionImgStyle(session)">
            <span class="session-card__badge" :style="getBadgeStyle(session.category)">
              {{ translateTaxonomyLabel(t, session.category) }}
            </span>
            <button type="button" class="session-card__play" :aria-label="$t('player.play')">
              <Icon icon="lucide:play" class="app-icon app-icon--sm" />
            </button>
            <span class="session-card__type-icon">
              <Icon :icon="sessionTypeIcon(session.type)" class="app-icon app-icon--sm" />
            </span>
          </div>
          <div class="session-card__body">
            <h4 class="session-card__title">{{ session.title }}</h4>
            <div class="session-card__meta">
              <span>{{ Math.round(session.duration / 60) }} {{ t('explore.min') }}</span>
              <span>·</span>
              <span>{{ translateTaxonomyLabel(t, session.level) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useRecommendations } from '@/composables/useGreeting'
import { usePlayerStore } from '@/stores/player'
import { sessionTypeIcon } from '@/constants/appIcons'
import { routeForProduct } from '@/utils/productKinds'
import { translateTaxonomyLabel } from '@/utils/i18nLabels'

const { t }    = useI18n()
const router   = useRouter()
const player   = usePlayerStore()
const { recommended } = useRecommendations(8)

const categoryColors = {
  stress:      '#1e40af',
  anxiety:     '#5b21b6',
  sleep:       '#3730a3',
  focus:       '#854d0e',
  mindfulness: '#166534',
  energy:      '#92400e',
  meditation:  '#0369a1',
  breathing:   '#0f766e',
  relax:       '#0e7490',
  calm:        '#155e75'
}

function getBadgeStyle(cat) {
  return { color: categoryColors[cat] || '#334155' }
}

function sessionImgStyle(session) {
  const src = session.thumbnail || session.banner
  return src
    ? { backgroundImage: `url("${src}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: session.thumbnailGradient }
}

function goToSession(session) {
  const route = routeForProduct(session)
  if (route) router.push(route)
}
</script>

<style scoped>
.recommended__header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
.recommended__title { font-family: var(--font-display); font-size: 24px; font-weight: 500; color: var(--text-primary); }
.recommended__see-all {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 14px; color: var(--sky-600); text-decoration: none; font-weight: 500;
}
.recommended__see-all:hover { text-decoration: underline; }

.recommended__scroll { overflow-x: auto; padding-bottom: 8px; }
.recommended__scroll::-webkit-scrollbar { display: none; }
.recommended__track { display: flex; gap: 16px; padding: 4px 0; }

.session-card {
  flex-shrink: 0; width: 200px;
  background: var(--bg-surface); border: 1px solid var(--border-subtle);
  border-radius: var(--radius); overflow: hidden; cursor: pointer;
  transition: all var(--duration-normal) var(--ease-smooth);
}
.session-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); }

.session-card__img {
  height: 130px; position: relative;
  display: flex; align-items: center; justify-content: center;
}
.session-card__badge {
  position: absolute; top: 10px; inset-inline-start: 10px;
  padding: 3px 8px; border-radius: 100px;
  font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}
.session-card__play {
  width: 40px; height: 40px; border-radius: 50%;
  background: rgba(255,255,255,0.9); border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  color: var(--sky-700);
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);
  transition: transform var(--duration-fast) var(--ease-bounce);
}
.session-card:hover .session-card__play { transform: scale(1.15); }
.session-card__type-icon {
  position: absolute; bottom: 10px; inset-inline-end: 10px;
  width: 28px; height: 28px; border-radius: 8px;
  background: rgba(255,255,255,0.92);
  display: flex; align-items: center; justify-content: center;
  color: var(--sky-700);
  box-shadow: 0 1px 4px rgba(0,0,0,0.12);
}

.session-card__body { padding: 14px; }
.session-card__title { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 6px; line-height: 1.3; }
.session-card__meta  { display: flex; gap: 6px; font-size: 12px; color: var(--text-muted); }

@media (max-width: 640px) {
  .recommended__header {
    margin-bottom: 12px;
    gap: 8px;
  }
  .recommended__title {
    font-size: 20px;
  }
  .session-card {
    width: 172px;
  }
  .session-card__img {
    height: 116px;
  }
}
</style>
