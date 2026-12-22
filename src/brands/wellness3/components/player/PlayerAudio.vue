<template>
  <div class="audio-player">
    <!-- Background blurred cover -->
    <div class="audio-player__bg" :style="bgStyle" />
    <div class="audio-player__overlay" />

    <div class="audio-player__inner">
      <!-- Cover art -->
      <div class="audio-player__cover" :style="coverStyle">
        <Icon v-if="!hasCoverImage" :icon="coverIcon" class="audio-player__cover-icon app-icon app-icon--3xl" />
      </div>

      <!-- Track info -->
      <div class="audio-player__info">
        <h2 class="audio-player__title">{{ session?.title }}</h2>
        <p class="audio-player__meta">{{ translateTaxonomyLabel($t, session?.category) }} · {{ translateTaxonomyLabel($t, session?.type) }}</p>
      </div>

      <!-- Progress bar -->
      <div class="audio-player__progress" @click="onProgressClick" ref="progressRef">
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: playerStore.progress + '%' }" />
          <div class="progress-thumb" :style="{ left: playerStore.progress + '%' }" />
        </div>
        <div class="progress-times">
          <span>{{ playerStore.formattedCurrent }}</span>
          <span>{{ playerStore.formattedDuration }}</span>
        </div>
      </div>

      <!-- Controls -->
      <div class="audio-player__controls">
        <button class="ctrl-btn ctrl-btn--sm" @click="skipBack()" :title="$t('player.skip_back')">
          ⟨15
        </button>
        <button type="button" class="ctrl-btn ctrl-btn--play" @click="toggle" :aria-label="playerStore.isPlaying ? $t('player.pause') : $t('player.play')">
          <Icon :icon="playerStore.isPlaying ? 'lucide:pause' : 'lucide:play'" class="app-icon app-icon--xl" />
        </button>
        <button class="ctrl-btn ctrl-btn--sm" @click="skipForward()" :title="$t('player.skip_forward')">
          15⟩
        </button>
      </div>

      <!-- Volume -->
      <div class="audio-player__volume">
        <Icon :icon="volumeIcon" class="volume-icon app-icon app-icon--md app-icon--muted" aria-hidden="true" />
        <input
          class="volume-slider"
          type="range" min="0" max="1" step="0.01"
          :value="playerStore.volume"
          @input="setVolume(+$event.target.value)"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { usePlayerStore } from '@/stores/player'
import { translateTaxonomyLabel } from '@/utils/i18nLabels'
import { useAudioPlayer } from '@/composables/useAudioPlayer'
import { sessionTypeIcon } from '@/constants/appIcons'
import { cssBackgroundFromImageUrl, sessionHasCoverImage } from '@/utils/productImageUrl'

const props = defineProps({ session: Object })
const playerStore  = usePlayerStore()
const { toggle, seek, skipBack, skipForward, setVolume } = useAudioPlayer()
const progressRef  = ref(null)

const coverIcon = computed(() => sessionTypeIcon(props.session?.type))
const hasCoverImage = computed(() => sessionHasCoverImage(props.session))
const coverStyle = computed(() => {
  const s = props.session
  if (!s) return {}
  const img = cssBackgroundFromImageUrl(s.thumbnail || s.banner, { size: 'cover' })
  return Object.keys(img).length ? img : { background: s.thumbnailGradient }
})
const bgStyle = computed(() => {
  const s = props.session
  if (!s) return {}
  const img = cssBackgroundFromImageUrl(s.banner || s.thumbnail, { size: 'cover' })
  return Object.keys(img).length ? img : { background: s.thumbnailGradient }
})

const volumeIcon = computed(() => {
  const v = playerStore.volume
  if (v > 0.5) return 'lucide:volume-2'
  if (v > 0) return 'lucide:volume-1'
  return 'lucide:volume-x'
})

function onProgressClick(e) {
  const rect = progressRef.value?.getBoundingClientRect()
  if (!rect) return
  const pct = (e.clientX - rect.left) / rect.width
  seek(pct * playerStore.duration)
}
</script>

<style scoped>
.audio-player {
  position: relative; min-height: var(--app-min-height);
  display: flex; align-items: center; justify-content: center;
  overflow-x: hidden;
  overflow-y: auto;
}
.audio-player__bg {
  position: absolute;
  top: var(--navbar-height); inset-inline-end: 0; bottom: 0; inset-inline-start: 0;
  background-size: cover;
  background-position: center;
  background-color: var(--bg-surface);
}
.audio-player__overlay {
  position: absolute;
  top: var(--navbar-height); inset-inline-end: 0; bottom: 0; inset-inline-start: 0;
  background: linear-gradient(180deg, rgba(7,13,26,0.2) 0%, rgba(7,13,26,0.65) 50%, rgba(7,13,26,0.92) 100%);
}

.audio-player__inner {
  position: relative; z-index: 1;
  display: flex; flex-direction: column; align-items: center;
  gap: 32px; width: 100%; max-width: 420px; padding: 40px 24px;
}

.audio-player__cover {
  width: 240px; height: 240px; border-radius: var(--radius-xl);
  display: flex; align-items: center; justify-content: center;
  box-shadow: var(--shadow-xl);
  animation: breathe-idle 8s ease-in-out infinite;
}
.audio-player__cover-icon { color: rgba(255,255,255,0.95); opacity: 0.95; }

.audio-player__info { text-align: center; }
.audio-player__title {
  font-family: var(--font-display); font-size: 28px; font-weight: 400;
  color: #ffffff; margin-bottom: 6px;
  text-shadow: 0 1px 8px rgba(0,0,0,0.4);
}
.audio-player__meta { font-size: 14px; color: rgba(255,255,255,0.85); text-transform: capitalize; text-shadow: 0 1px 6px rgba(0,0,0,0.4); }

.audio-player__progress { width: 100%; cursor: pointer; direction: ltr; }
/* Media controls stay left-to-right in RTL (Material guideline): time runs left→right everywhere. */
.audio-player__controls { direction: ltr; }
.progress-track {
  height: 5px; background: var(--bg-muted);
  border-radius: 100px; position: relative; margin-bottom: 10px;
}
.progress-fill {
  height: 100%; background: linear-gradient(90deg, var(--sky-400), var(--sky-600));
  border-radius: 100px; transition: width 1s linear;
}
.progress-thumb {
  position: absolute; top: 50%; transform: translate(-50%, -50%);
  width: 14px; height: 14px; border-radius: 50%;
  background: var(--sky-600); box-shadow: 0 2px 6px rgba(14,165,233,0.4);
  transition: left 1s linear;
}
.progress-times { display: flex; justify-content: space-between; font-size: 12px; color: rgba(255,255,255,0.85); }

.audio-player__controls { display: flex; align-items: center; gap: 20px; }
.ctrl-btn {
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; border: none; transition: all var(--duration-fast) var(--ease-smooth);
}
.ctrl-btn--sm {
  width: 44px; height: 44px; border-radius: 50%;
  background: var(--bg-muted); color: var(--text-secondary);
  font-size: 12px; font-weight: 600; font-family: var(--font-body);
}
.ctrl-btn--sm:hover { background: var(--sky-100); color: var(--sky-600); }
.ctrl-btn--play {
  width: 72px; height: 72px; border-radius: 50%;
  background: linear-gradient(135deg, var(--sky-500), var(--sky-600));
  color: white; font-size: 24px;
  box-shadow: 0 6px 20px rgba(14,165,233,0.4);
  padding-left: 3px;
}
.ctrl-btn--play:hover { transform: scale(1.08); box-shadow: 0 10px 28px rgba(14,165,233,0.5); }

.audio-player__volume { display: flex; align-items: center; gap: 12px; width: 100%; max-width: 260px; }
.volume-icon { font-size: 18px; flex-shrink: 0; }
.volume-slider {
  flex: 1; -webkit-appearance: none; height: 4px;
  background: var(--bg-muted); border-radius: 100px; outline: none; cursor: pointer;
}
.volume-slider::-webkit-slider-thumb {
  -webkit-appearance: none; width: 14px; height: 14px;
  border-radius: 50%; background: var(--sky-500); cursor: pointer;
  box-shadow: 0 2px 6px rgba(14,165,233,0.3);
}

@keyframes breathe-idle { 0%,100% { transform: scale(1); } 50% { transform: scale(1.03); } }
</style>
