<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCustomLocationsStore } from '../stores/customLocations.js'
import { reverseGeocode, searchLocations } from '../services/customLocationService.js'
import { CONDITION_COLORS } from '../lib/weather.js'
import { fa, faTemp } from '../utils/format.js'

const customStore = useCustomLocationsStore()
const router = useRouter()

const query = ref('')
const results = ref([])
const searching = ref(false)
const searchError = ref('')
const geoLoading = ref(false)
const geoError = ref('')

let searchTimer = null
let searchSeq = 0

onMounted(() => {
  customStore.refreshAll()
})

watch(query, (val) => {
  clearTimeout(searchTimer)
  searchError.value = ''
  const trimmed = val.trim()
  if (trimmed.length < 2) {
    results.value = []
    searching.value = false
    return
  }
  searching.value = true
  const seq = ++searchSeq
  searchTimer = setTimeout(async () => {
    try {
      const list = await searchLocations(trimmed)
      if (seq === searchSeq) results.value = list
    } catch {
      if (seq === searchSeq) {
        results.value = []
        searchError.value = 'جستجوی مکان ممکن نشد.'
      }
    } finally {
      if (seq === searchSeq) searching.value = false
    }
  }, 350)
})

async function selectResult(item) {
  query.value = ''
  results.value = []
  await customStore.addLocation(item)
}

function detectCurrentLocation() {
  geoError.value = ''
  if (!navigator.geolocation) {
    geoError.value = 'مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند.'
    return
  }
  geoLoading.value = true
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const { latitude: lat, longitude: lon } = pos.coords
        const place = await reverseGeocode(lat, lon)
        await customStore.addLocation({ ...place, lat, lon })
      } catch {
        geoError.value = 'دریافت اطلاعات موقعیت فعلی ناموفق بود.'
      } finally {
        geoLoading.value = false
      }
    },
    (err) => {
      geoLoading.value = false
      geoError.value =
        err.code === 1
          ? 'دسترسی به موقعیت مکانی داده نشد.'
          : 'تشخیص موقعیت فعلی ممکن نشد.'
    },
    { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
  )
}

function cardAccent(loc) {
  const s = loc.summary
  if (!s) return CONDITION_COLORS.cloudy
  if (s.temp >= 38) return CONDITION_COLORS.hot
  return CONDITION_COLORS[s.condition.code] || CONDITION_COLORS.cloudy
}

function openDetail(id) {
  router.push({ name: 'province', params: { id } })
}

const hasCards = computed(() => customStore.cards.length > 0)
</script>

<template>
  <section class="custom-locations" aria-labelledby="custom-locations-title">
    <header class="custom-locations__header">
      <div class="custom-locations__title-wrap">
        <svg class="custom-locations__icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z" />
          <circle cx="12" cy="11" r="2.2" />
        </svg>
        <h2 id="custom-locations-title" class="favorites-section__title">مکان‌های دلخواه</h2>
        <span v-if="hasCards" class="favorites-section__count">{{ customStore.cards.length.toLocaleString('fa-IR') }}</span>
      </div>

      <div class="custom-locations__actions">
        <button
          type="button"
          class="custom-locations__btn"
          :disabled="geoLoading"
          @click="detectCurrentLocation"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
          </svg>
          <span>{{ geoLoading ? 'در حال تشخیص…' : 'موقعیت فعلی من' }}</span>
        </button>

        <button
          v-if="hasCards"
          type="button"
          class="custom-locations__btn"
          title="به‌روزرسانی مکان‌های دلخواه"
          @click="customStore.refreshAll({ force: true })"
        >
          <span>به‌روزرسانی</span>
        </button>
      </div>
    </header>

    <div class="custom-locations__search-wrap">
      <input
        v-model="query"
        type="search"
        class="custom-locations__input"
        placeholder="افزودن شهر یا منطقه (مثلاً کیش، شمیرانات، استانبول)…"
        aria-label="جستجو و افزودن مکان دلخواه"
      />
      <ul v-if="searching || results.length || searchError || (query.trim().length >= 2 && !searching)" class="custom-locations__results card">
        <li v-if="searching" class="custom-locations__result-note">در حال جستجو…</li>
        <li v-else-if="searchError" class="custom-locations__result-note">{{ searchError }}</li>
        <li v-else-if="!results.length" class="custom-locations__result-note">مکانی یافت نشد.</li>
        <li v-for="item in results" v-else :key="item.key">
          <button type="button" class="custom-locations__result-btn" @click="selectResult(item)">
            <strong>{{ item.name }}</strong>
            <small>{{ item.subtitle }}</small>
          </button>
        </li>
      </ul>
    </div>

    <p v-if="geoError" class="custom-locations__error">{{ geoError }}</p>

    <div v-if="hasCards" class="grid">
      <article
        v-for="loc in customStore.cards"
        :key="loc.id"
        class="asset-card"
        role="link"
        tabindex="0"
        :style="{ '--accent': cardAccent(loc) }"
        @click="openDetail(loc.id)"
        @keydown.enter="openDetail(loc.id)"
      >
        <div class="asset-card__head">
          <span class="asset-card__icon" aria-hidden="true">{{ loc.summary ? loc.summary.condition.icon : '⏳' }}</span>
          <div class="asset-card__title">
            <strong class="asset-card__label">{{ loc.name }}</strong>
            <span class="asset-card__sub">{{ loc.subtitle }}</span>
          </div>
          <button
            type="button"
            class="asset-card__fav"
            title="حذف مکان"
            aria-label="حذف مکان"
            @click.stop="customStore.removeLocation(loc.id)"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <template v-if="loc.summary">
          <div class="asset-card__price-row">
            <bdi class="asset-card__temp">{{ faTemp(loc.summary.temp) }}</bdi>
            <span class="asset-card__cond">{{ loc.summary.condition.label }}</span>
          </div>

          <span class="asset-card__badge is-neutral">
            <span>دمای محسوس</span>
            <bdi>{{ faTemp(loc.summary.feels) }}</bdi>
          </span>

          <dl class="asset-card__range">
            <div>
              <dt>باد</dt>
              <dd><bdi>{{ fa(loc.summary.wind) }}</bdi> km/h</dd>
            </div>
            <div>
              <dt>رطوبت</dt>
              <dd><bdi>{{ fa(loc.summary.rh) }}٪</bdi></dd>
            </div>
            <div>
              <dt>فشار</dt>
              <dd><bdi>{{ fa(loc.summary.pressure) }}</bdi> hPa</dd>
            </div>
          </dl>

          <div class="asset-card__meta">
            <span>امروز: <bdi>{{ faTemp(loc.summary.min) }}</bdi> تا <bdi>{{ faTemp(loc.summary.max) }}</bdi></span>
            <span>Open-Meteo</span>
          </div>
        </template>

        <p v-else-if="customStore.status[loc.id] === 'error'" class="asset-card__empty">
          دریافت داده ممکن نشد.
        </p>
        <p v-else class="asset-card__empty">در حال دریافت داده…</p>
      </article>
    </div>
  </section>
</template>

<style scoped>
.custom-locations {
  margin-top: 20px;
}

.custom-locations__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

.custom-locations__title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.custom-locations__icon {
  color: var(--accent, #38bdf8);
  flex-shrink: 0;
}

.custom-locations__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.custom-locations__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--bg-elevated);
  color: var(--text);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
}

.custom-locations__btn:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: color-mix(in srgb, var(--accent, #38bdf8) 50%, var(--border));
}

.custom-locations__btn:disabled {
  opacity: 0.65;
  cursor: wait;
}

.custom-locations__btn:focus-visible {
  outline: 2px solid var(--accent, #38bdf8);
  outline-offset: 2px;
}

@media (max-width: 560px) {
  .custom-locations__header {
    flex-direction: column;
    align-items: stretch;
  }

  .custom-locations__actions {
    width: 100%;
  }

  .custom-locations__btn {
    flex: 1 1 auto;
  }
}

.custom-locations__search-wrap {
  position: relative;
  margin-bottom: 14px;
}

.custom-locations__input {
  width: 100%;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  color: var(--text);
  font: inherit;
  font-size: 0.9rem;
}

.custom-locations__input:focus {
  outline: 2px solid var(--accent, #38bdf8);
  outline-offset: 1px;
}

.custom-locations__results {
  position: absolute;
  top: calc(100% + 6px);
  inset-inline: 0;
  z-index: 30;
  list-style: none;
  margin: 0;
  padding: 6px;
  max-height: 260px;
  overflow-y: auto;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.28);
}

.custom-locations__result-btn {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: right;
  cursor: pointer;
}

.custom-locations__result-btn:hover {
  background: color-mix(in srgb, var(--accent, #38bdf8) 14%, transparent);
}

.custom-locations__result-btn small {
  color: var(--text-muted);
  font-size: 0.78rem;
}

.custom-locations__result-note {
  padding: 10px;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.custom-locations__error {
  margin: 0 0 12px;
  color: #f87171;
  font-size: 0.84rem;
}
</style>
