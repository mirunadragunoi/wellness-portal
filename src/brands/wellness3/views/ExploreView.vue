<template>
  <div class="explore-view">
    <div class="container">
      <div class="explore-view__header">
        <h1 class="explore-view__title">{{ t('explore.title') }}</h1>
        <ExploreSearch v-model="query" />
      </div>

      <div class="explore-view__filters">
        <ExploreFilterPanel v-model:filters="filters" />
      </div>

      <Transition name="fade" mode="out-in">
        <!-- App: conținutul nu s-a putut încărca (fără rețea / eroare) → mesaj + reîncercare (și automat la
             revenirea rețelei), înaintea stărilor de mai jos; pe web e null -->
        <component
          :is="AppLoadError"
          v-if="AppLoadError && !productsStore.loaded"
          key="app-load-error"
          :loading="productsStore.loading"
          :reload="() => productsStore.fetchProducts()"
        />
        <!-- No catalog yet: say it is loading (or failed) instead of
             "No sessions found", which read as an empty catalog. -->
        <div v-else-if="!productsStore.loaded && productsStore.loading" key="loading" class="explore-view__empty" role="status">
          <Icon icon="lucide:loader-circle" class="app-icon app-icon--2xl app-icon--muted explore-view__spin" />
          <p>{{ t('explore.loading') }}</p>
        </div>
        <div v-else-if="!productsStore.loaded && productsStore.error" key="error" class="explore-view__empty" role="alert">
          <Icon icon="lucide:cloud-off" class="app-icon app-icon--2xl app-icon--muted" />
          <p>{{ t('explore.load_error') }}</p>
          <button type="button" class="explore-view__retry" @click="productsStore.reload()">{{ t('common.retry') }}</button>
        </div>
        <div v-else-if="filtered.length" class="sessions-grid" :key="filtered.length">
          <ExploreSessionCard
            v-for="s in filtered" :key="s.id"
            :session="s"
            @play="playSession"
            @favorite="progressStore.toggleFavorite($event)"
          />
        </div>
        <div v-else key="empty" class="explore-view__empty">
          <Icon icon="lucide:search" class="app-icon app-icon--2xl app-icon--muted" />
          <p>{{ t('explore.no_results') }}</p>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, defineAsyncComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { usePlayerStore }   from '@/stores/player'
import { useProgressStore } from '@/stores/progress'
import { useProductsStore } from '@/stores/products'
import ExploreSearch        from '@/components/explore/ExploreSearch.vue'
import ExploreFilterPanel   from '@/components/explore/ExploreFilterPanel.vue'
import ExploreSessionCard   from '@/components/explore/ExploreSessionCard.vue'
import { inferExploreAudioType, routeForProduct } from '@/utils/productKinds'
import { IS_APP } from '@/config/platform'

// App: starea „fără conexiune”, într-un chunk separat care nu ajunge în build-ul web.
const AppLoadError = IS_APP ? defineAsyncComponent(() => import('@/platform/components/AppLoadError.vue')) : null

const { t }          = useI18n()
const router         = useRouter()
const playerStore    = usePlayerStore()
const progressStore  = useProgressStore()
const productsStore  = useProductsStore()

const query          = ref('')
const filters        = ref({ type: 'all', duration: 'all' })

onMounted(() => {
  // Also retries after an earlier failure (fetchProducts shares a request in flight).
  if (!productsStore.loaded) productsStore.fetchProducts()
})

const filtered = computed(() => {
  let pool = productsStore.sessions.filter(s => Number(s.rawType) === 6)

  if (query.value.trim()) {
    const q = query.value.toLowerCase()
    pool = pool.filter(s =>
      (s.title || '').toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      t(`explore.type_${inferExploreAudioType(s)}`).toLowerCase().includes(q) ||
      s.tags?.some(tag => tag.includes(q))
    )
  }
  if (filters.value.type !== 'all') {
    pool = pool.filter(s => inferExploreAudioType(s) === filters.value.type)
  }
  const durMap = { '1-5': [0, 300], '5-10': [300, 600], '10-20': [600, 1200], '20+': [1200, Infinity] }
  if (filters.value.duration !== 'all' && durMap[filters.value.duration]) {
    const [min, max] = durMap[filters.value.duration]
    pool = pool.filter(s => s.duration >= min && s.duration < max)
  }
  return pool.map(s => {
    const exploreType = inferExploreAudioType(s)
    return { ...s, category: exploreType, exploreType }
  })
})

function playSession(session) {
  const route = routeForProduct(session)
  if (route) router.push(route)
}
</script>

<style scoped>
.explore-view {
  padding: 0 0 var(--page-pad-bottom-auth);
  min-height: var(--app-min-height);
}
.explore-view__header {
  display: flex;
  align-items: center;
  gap: 20px;
  margin: 0 calc(var(--container-pad) * -1) 18px;
  padding: 24px var(--container-pad);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  background: linear-gradient(180deg, rgba(45, 212, 191, 0.05) 0%, transparent 100%);
  flex-wrap: wrap;
}
.explore-view__title {
  font-family: var(--font-d);
  font-size: clamp(24px, 3.5vw, 38px);
  font-weight: 400;
  color: var(--text-primary);
  letter-spacing: 0.02em;
  flex-shrink: 0;
}
.explore-view__title span {
  background: linear-gradient(135deg, var(--teal), var(--blue));
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.explore-view__header > :last-child { flex: 1; min-width: 240px; }

.explore-view__filters {
  margin-bottom: 16px;
  padding-top: 6px;
}
.sessions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 16px;
}
.explore-view__empty {
  text-align: center;
  padding: 80px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}
.explore-view__empty span { font-size: 40px; }
.explore-view__spin { animation: explore-spin 1s linear infinite; }
@keyframes explore-spin { to { transform: rotate(360deg); } }
.explore-view__retry {
  padding: 9px 20px; border-radius: var(--r-full, 999px);
  border: 1px solid var(--glass-border, rgba(255, 255, 255, 0.15));
  background: rgba(255, 255, 255, 0.06); color: var(--text-primary);
  font-family: var(--font-b); font-size: 14px; font-weight: 700; cursor: pointer;
}
.explore-view__retry:hover { color: var(--violet); }
.explore-view__empty p    { color: var(--text-secondary); font-size: 16px; }

@media (max-width: 900px) {
  .explore-view__header {
    margin-bottom: 14px;
    padding-top: 20px;
    padding-bottom: 18px;
  }
}

:deep(.explore-view__filters .filter-panel) {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(12px);
}
</style>
