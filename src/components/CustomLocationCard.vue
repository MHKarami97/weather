<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCustomLocationsStore } from '../stores/customLocations.js'
import { CONDITION_COLORS, windDirLabel } from '../lib/weather.js'
import { fa, faTemp, fmtTime } from '../utils/format.js'

const props = defineProps({
  location: { type: Object, required: true },
})
const customStore = useCustomLocationsStore()
const router = useRouter()

const s = computed(() => props.location.summary)
const accent = computed(() => {
  if (!s.value) return CONDITION_COLORS.cloudy
  if (s.value.temp >= 38) return CONDITION_COLORS.hot
  return CONDITION_COLORS[s.value.condition.code] || CONDITION_COLORS.cloudy
})

function openDetail() {
  router.push({ name: 'province', params: { id: props.location.id } })
}
</script>

<template>
  <article
    class="asset-card"
    role="link"
    tabindex="0"
    :style="{ '--accent': accent }"
    @click="openDetail"
    @keydown.enter="openDetail"
  >
    <div class="asset-card__head">
      <span class="asset-card__icon" aria-hidden="true">{{ s ? s.condition.icon : '⏳' }}</span>
      <div class="asset-card__title">
        <strong class="asset-card__label">{{ location.name }}</strong>
        <span class="asset-card__sub">{{ location.subtitle }}</span>
      </div>
      <button
        type="button"
        class="asset-card__fav"
        title="حذف مکان"
        aria-label="حذف مکان"
        @click.stop="customStore.removeLocation(location.id)"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>
    </div>

    <template v-if="s">
      <div class="asset-card__price-row">
        <bdi class="asset-card__temp">{{ faTemp(s.temp) }}</bdi>
        <span class="asset-card__cond">{{ s.condition.label }}</span>
      </div>

      <span class="asset-card__badge is-neutral">
        <span>دمای محسوس</span>
        <bdi>{{ faTemp(s.feels) }}</bdi>
      </span>

      <dl class="asset-card__range">
        <div>
          <dt>باد</dt>
          <dd><bdi>{{ fa(s.wind) }}</bdi> km/h</dd>
        </div>
        <div>
          <dt>رطوبت</dt>
          <dd><bdi>{{ fa(s.rh) }}٪</bdi></dd>
        </div>
        <div>
          <dt>فشار</dt>
          <dd><bdi>{{ fa(s.pressure) }}</bdi> hPa</dd>
        </div>
      </dl>

      <div class="asset-card__meta">
        <span>امروز: <bdi>{{ faTemp(s.min) }}</bdi> تا <bdi>{{ faTemp(s.max) }}</bdi></span>
        <span>باد از {{ windDirLabel(s.dir) }}</span>
      </div>
      <div class="asset-card__meta">
        <span>بارش ۲۴ ساعت: <bdi>{{ fa(s.precip24, 1) }}</bdi> mm</span>
        <span>ابر: <bdi>{{ fa(s.cloud) }}٪</bdi></span>
      </div>
      <div class="asset-card__meta">
        <span>آخرین به‌روزرسانی: <bdi>{{ location.fetchedAtMs ? fmtTime(location.fetchedAtMs) : '—' }}</bdi></span>
        <span>Open-Meteo</span>
      </div>
    </template>
    <div v-else-if="customStore.status[location.id] === 'error'" class="asset-card__meta">
      <span class="asset-card__stale">دریافت داده ممکن نشد.</span>
    </div>
    <div v-else class="asset-card__meta">
      <span>در حال دریافت داده…</span>
    </div>
  </article>
</template>

<style scoped>
.asset-card__title,
.asset-card__label,
.asset-card__sub {
  min-width: 0;
}

.asset-card__sub {
  overflow-wrap: anywhere;
}

.asset-card__meta {
  flex-wrap: wrap;
}
</style>
