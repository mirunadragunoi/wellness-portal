<template>
  <!-- Two languages (SA: Arabic + English): one button showing the language
       you switch TO, like Goal Plaza IQ. Three or more: a dropdown. -->
  <button
    v-if="availableLocales.length === 2"
    type="button"
    class="lang-toggle"
    :lang="other.code"
    :aria-label="t('nav.language') + ': ' + other.label"
    :title="other.label"
    @click="select(other.code)"
  >
    <Icon icon="lucide:globe" class="app-icon app-icon--sm" aria-hidden="true" />
    <span class="lang-toggle__label">{{ other.short }}</span>
  </button>

  <div v-else-if="availableLocales.length > 2" class="lang-selector" :class="{ 'lang-selector--open': open }">
    <button
      type="button"
      class="lang-selector__trigger"
      :aria-expanded="open"
      :aria-label="t('nav.language')"
      @click="toggle"
    >
      <Icon icon="lucide:globe" class="app-icon app-icon--sm" aria-hidden="true" />
      <span class="lang-selector__current">{{ currentLabel }}</span>
      <Icon icon="lucide:chevron-down" class="app-icon app-icon--xs lang-selector__chev" aria-hidden="true" />
    </button>

    <ul v-if="open" class="lang-selector__menu" role="listbox">
      <li v-for="loc in availableLocales" :key="loc.code">
        <button
          type="button"
          class="lang-selector__option"
          :class="{ 'lang-selector__option--active': loc.code === current }"
          role="option"
          :aria-selected="loc.code === current"
          :lang="loc.code"
          @click="select(loc.code)"
        >
          <span>{{ loc.label }}</span>
          <Icon v-if="loc.code === current" icon="lucide:check" class="app-icon app-icon--xs" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { availableLocales, setLocale, LOCALE_LABELS, LOCALE_SHORT_LABELS } from '@/i18n'
import { useProductsStore } from '@/stores/products'

const { t, locale } = useI18n()
const productsStore = useProductsStore()

const open = ref(false)
const current = computed(() => locale.value)
const currentLabel = computed(() => LOCALE_LABELS[current.value] || current.value.toUpperCase())

const other = computed(() => {
  const loc = availableLocales.find(l => l.code !== current.value) || availableLocales[0]
  return { ...loc, short: LOCALE_SHORT_LABELS[loc.code] || loc.code.toUpperCase() }
})

function toggle() { open.value = !open.value }
function close() { open.value = false }

function select(code) {
  if (code !== current.value) {
    setLocale(code)
    // Catalog texts come translated from the backend: reload them in the new
    // language. The audio player, the session in progress and the progress
    // stores are left alone; the current list stays until the new one arrives.
    if (productsStore.loaded || productsStore.loading) productsStore.reload()
  }
  close()
}

function onDocClick(e) {
  if (!e.target.closest?.('.lang-selector')) close()
}

onMounted(() => document.addEventListener('click', onDocClick))
onUnmounted(() => document.removeEventListener('click', onDocClick))
</script>

<style scoped>
.lang-toggle {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: var(--r-full, 999px);
  background: rgba(255, 255, 255, 0.06); border: 1px solid var(--border-subtle);
  color: var(--text-primary); cursor: pointer;
  font-family: var(--font-b); font-size: 13px; font-weight: 700; line-height: 1;
  white-space: nowrap;
  transition: background var(--duration-fast), border-color var(--duration-fast), color var(--duration-fast);
}
.lang-toggle:hover { background: var(--bg-muted); color: var(--violet); }
/* The label is in the target language: give Arabic its own font even on an
   English page (the Arabic font is loaded once Arabic has been shown). */
.lang-toggle[lang="ar"] .lang-toggle__label { font-family: 'IBM Plex Sans Arabic', 'Noto Naskh Arabic', var(--font-b); font-size: 14px; }

.lang-selector { position: relative; display: inline-block; }

.lang-selector__trigger {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 10px; border-radius: var(--radius);
  background: transparent; border: 1px solid var(--border-subtle);
  color: var(--text-primary); cursor: pointer;
  font-size: 13px; font-weight: 500;
  transition: background var(--duration-fast), border-color var(--duration-fast);
}
.lang-selector__trigger:hover { background: var(--bg-muted); }
.lang-selector__current { line-height: 1; }
.lang-selector__chev { transition: transform var(--duration-fast); }
.lang-selector--open .lang-selector__chev { transform: rotate(180deg); }

.lang-selector__menu {
  position: absolute; top: calc(100% + 6px); inset-inline-end: 0;
  min-width: 160px; padding: 6px;
  background: var(--bg-surface); border: 1px solid var(--border-subtle);
  border-radius: var(--radius); box-shadow: var(--shadow-md);
  list-style: none; margin: 0; z-index: 90;
}

.lang-selector__option {
  width: 100%;
  display: flex; align-items: center; justify-content: space-between;
  gap: 10px; padding: 8px 10px;
  background: transparent; border: none; border-radius: var(--radius-sm);
  color: var(--text-primary); cursor: pointer;
  font-size: 13px; text-align: start;
  transition: background var(--duration-fast);
}
.lang-selector__option:hover { background: var(--bg-muted); }
.lang-selector__option--active { font-weight: 600; color: var(--sky-700); }
</style>
