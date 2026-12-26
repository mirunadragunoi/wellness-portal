<template>
  <div class="learn-view">
    <header class="learn-header">
      <div class="container">
        <h1 class="learn-header__title">{{ t('learn.title') }}</h1>
        <p class="learn-header__subtitle">{{ t('learn.subtitle') }}</p>
        <div class="learn-header__search">
          <ExploreSearch v-model="query" :placeholder="t('learn.search_placeholder')" />
        </div>
      </div>
    </header>

    <div class="container learn-content">
      <div class="learn-view__tabs no-scrollbar">
        <button
          v-for="cat in tabs"
          :key="cat.id"
          class="tab-btn"
          :class="{ 'tab-btn--active': activeCategory === cat.id }"
          @click="activeCategory = cat.id"
        >
          {{ cat.label }}
        </button>
      </div>

      <Transition name="fade" mode="out-in">
        <div v-if="!productsStore.loaded && (productsStore.loading || productsStore.error)" key="loading" class="learn-view__empty" role="status">
          <Icon :icon="productsStore.error ? 'lucide:cloud-off' : 'lucide:book-open'" class="app-icon app-icon--2xl app-icon--muted" />
          <p>{{ productsStore.error ? t('common.error') : t('learn.loading') }}</p>
          <button v-if="productsStore.error" type="button" class="tab-btn" @click="productsStore.reload()">{{ t('common.retry') }}</button>
        </div>
        <div v-else-if="filtered.length" class="learn-grid" :key="activeCategory + query">
          <article
            v-for="article in filtered"
            :key="article.id"
            class="learn-card learn-card--clickable"
            role="link"
            tabindex="0"
            @click="goArticle(article.slug)"
            @keydown.enter.prevent="goArticle(article.slug)"
          >
            <div class="learn-card__thumb" :style="thumbStyle(article)">
              <span>{{ t('learn.read_time', { n: article.readTime }, article.readTime) }}</span>
            </div>
            <div class="learn-card__body">
              <p class="learn-card__cat">{{ translateTaxonomyLabel(t, article.category) }}</p>
              <h3>{{ article.title }}</h3>
              <p>{{ article.excerpt }}</p>
              <a
                v-if="article.downloadUrl"
                class="learn-card__download"
                :href="article.downloadUrl"
                target="_blank"
                rel="noopener noreferrer"
                download
                @click.stop
              >
                {{ t('learn.download_pdf') }}
              </a>
            </div>
          </article>
        </div>
        <div v-else class="learn-view__empty">
          <Icon icon="lucide:book-open" class="app-icon app-icon--2xl app-icon--muted" />
          <p>{{ t('learn.no_results') }}</p>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { articles as mockArticles } from '@/data/articles'
import { useProductsStore } from '@/stores/products'
import ExploreSearch from '@/components/explore/ExploreSearch.vue'
import { cssBackgroundFromImageUrl } from '@/utils/productImageUrl'
import { translateTaxonomyLabel } from '@/utils/i18nLabels'

const { t }          = useI18n()
const router         = useRouter()
const productsStore  = useProductsStore()

const query          = ref('')
const activeCategory = ref('all')

const tabs = computed(() => [
  { id: 'all',         label: t('learn.all_categories') },
  { id: 'stress',      label: t('explore.cat_stress')      },
  { id: 'sleep',       label: t('explore.cat_sleep')       },
  { id: 'focus',       label: t('explore.cat_focus')       },
  { id: 'habits',      label: t('learn.cat_habits')      },
  { id: 'mindfulness', label: t('explore.cat_mindfulness') }
])

onMounted(() => {
  if (!productsStore.loaded) productsStore.fetchProducts()
})

const allArticles = computed(() => {
  const api = productsStore.articles
  // The English mock articles are only a demo for a portal without a catalog:
  // never shown while the real catalog loads, or once it has loaded.
  if (api.length || productsStore.loaded || productsStore.loading) return api.map(p => ({
    id: p.id, slug: String(p.id), category: p.category,
    title: p.title, excerpt: p.descriptionShort || '',
    readTime: p.readTimeMinutes || 5, thumbnail: p.thumbnail, banner: p.banner, thumbnailGradient: p.thumbnailGradient,
    content: p.descriptionLong || p.description,
    downloadUrl: p.downloadUrl || null
  }))
  return mockArticles
})

const filtered = computed(() => {
  // English and Arabic (SA catalog) title stems.
  const tabKeywords = {
    stress: ['stress', 'توتر', 'ضغط'],
    sleep: ['sleep', 'نوم'],
    focus: ['focus', 'تركيز'],
    habits: ['habit', 'routine', 'عادات', 'روتين'],
    mindfulness: ['mindfulness', 'mindful', 'يقظة', 'الوعي', 'تأمل']
  }
  let pool = allArticles.value
  if (activeCategory.value !== 'all') {
    const keys = tabKeywords[activeCategory.value] || [activeCategory.value]
    pool = pool.filter(a => keys.some(k => (a.title || '').toLowerCase().includes(k)))
  }
  if (query.value.trim()) {
    const q = query.value.toLowerCase()
    pool = pool.filter(a =>
      a.title.toLowerCase().includes(q) ||
      (a.excerpt || '').toLowerCase().includes(q)
    )
  }
  return pool
})

function thumbStyle(article) {
  const img = cssBackgroundFromImageUrl(article.thumbnail || article.banner, {
    size: 'contain',
    backgroundColor: 'var(--bg-muted)'
  })
  return Object.keys(img).length ? img : { background: article.thumbnailGradient }
}

function goArticle(slug) {
  router.push({ name: 'article', params: { slug } })
}

</script>

<style scoped>
.learn-view {
  min-height: var(--app-min-height);
  padding-bottom: var(--page-pad-bottom-auth);
}
.learn-header {
  padding: 24px 0 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  background: linear-gradient(180deg, rgba(124, 159, 255, 0.08), transparent);
}
.learn-header__title {
  font-family: var(--font-d);
  font-size: clamp(26px, 3.5vw, 38px);
  font-weight: 400;
  letter-spacing: 0.03em;
}
.learn-header__subtitle {
  margin-top: 5px;
  font-size: 14px;
  color: var(--text-secondary);
}
.learn-header__search {
  margin-top: 12px;
  max-width: 340px;
}

.learn-content {
  padding-top: 16px;
  min-height: var(--app-min-height);
}

.learn-view__tabs {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  margin-bottom: 16px;
}
.tab-btn {
  padding: 8px 20px;
  border-radius: 100px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-family: var(--font-b);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  white-space: nowrap;
  transition: all var(--duration-fast) var(--ease-smooth);
  backdrop-filter: blur(8px);
}
.tab-btn:hover { border-color: rgba(167, 139, 250, 0.45); color: var(--violet); background: rgba(167, 139, 250, 0.12); }
.tab-btn--active { border-color: rgba(167, 139, 250, 0.6); background: rgba(167, 139, 250, 0.18); color: #d9ccff; }

.learn-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 16px;
}
.learn-card {
  background: rgba(255, 255, 255, 0.055);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: var(--r-lg);
  overflow: hidden;
  backdrop-filter: blur(16px);
}
.learn-card--clickable {
  cursor: pointer;
  transition: border-color var(--duration-fast), transform var(--duration-fast);
}
.learn-card--clickable:hover {
  border-color: rgba(167, 139, 250, 0.45);
  transform: translateY(-2px);
}
.learn-card--clickable:focus-visible {
  outline: 2px solid rgba(167, 139, 250, 0.8);
  outline-offset: 2px;
}
.learn-card__thumb {
  height: 220px;
  position: relative;
  background-color: rgba(255, 255, 255, 0.04);
}
.learn-card__thumb span {
  position: absolute;
  inset-inline-end: 10px;
  top: 10px;
  font-size: 10px;
  padding: 4px 8px;
  border-radius: var(--r-full);
  background: rgba(7, 13, 26, 0.5);
  color: #fff;
}
.learn-card__body { padding: 14px; }
.learn-card__cat {
  font-size: 10px;
  letter-spacing: .18em;
  text-transform: uppercase;
  color: var(--violet);
  font-weight: 700;
}
.learn-card h3 {
  margin-top: 6px;
  font-family: var(--font-d);
  font-size: 20px;
  font-weight: 400;
  line-height: 1.25;
}
.learn-card p {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.65;
  margin-top: 8px;
}
.learn-card__download {
  margin-top: 10px;
  display: inline-block;
  font-size: 12px;
  font-weight: 700;
  color: #d9ccff;
  text-decoration: none;
}
.learn-card__download:hover { text-decoration: underline; }
.learn-view__empty {
  text-align: center;
  padding: 80px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}
.learn-view__empty span { font-size: 40px; }
.learn-view__empty p    { color: var(--text-secondary); font-size: 16px; }
</style>
