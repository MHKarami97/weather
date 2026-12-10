<script setup>
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWeatherStore } from '../stores/weather.js'
import { fmtDateTime, relativeFa } from '../utils/format.js'
import SourceSelector from './SourceSelector.vue'
import ThemeToggle from './ThemeToggle.vue'
import AppNav from './AppNav.vue'

const BASE = import.meta.env.BASE_URL
const store = useWeatherStore()
const router = useRouter()
const route = useRoute()
const now = ref(Date.now())
let tickId = null

onMounted(() => {
  tickId = setInterval(() => { now.value = Date.now() }, 15_000)
})
onBeforeUnmount(() => clearInterval(tickId))

const isHome = computed(() => route.name === 'home')
const fetchedLabel = computed(() => (store.fetchedAtMs ? fmtDateTime(store.fetchedAtMs) : '—'))
const agoLabel = computed(() => (store.fetchedAtMs ? relativeFa(store.fetchedAtMs, now.value) : ''))
const isOutdated = computed(() => store.fetchedAtMs && now.value - store.fetchedAtMs > 3 * 3600 * 1000)
const statusLabel = computed(() => {
  if (store.status === 'loading') return 'در حال بررسی داده‌ی جدید…'
  if (store.status === 'error') return 'خطا در دریافت داده'
  if (store.status === 'stale') return 'خطا در بررسی داده‌ی جدید (نمایش آخرین داده‌ی معتبر)'
  return isOutdated.value ? 'داده قدیمی است' : 'بروز'
})

function goHome() {
  store.setSearch('')
  router.push({ name: 'home' })
}
</script>

<template>
  <header class="container app-header">
    <div class="app-header__row">
      <button type="button" class="app-header__brand" @click="goHome" title="بازگشت به صفحه اصلی">
        <img
          :src="BASE + 'icons/icon-96.png'"
          alt="هواشناسی"
          class="app-header__logo"
          @error="$event.target.style.display = 'none'"
        />
        <h1 class="app-header__title">هواشناسی</h1>
      </button>

      <div v-if="isHome" class="app-header__search-wrap">
        <input
          type="search"
          :value="store.search"
          @input="store.setSearch($event.target.value)"
          placeholder="جستجوی استان یا شهر..."
          class="card app-header__search"
        />
      </div>

      <router-link
        :to="{ name: 'settings' }"
        class="icon-btn app-header__settings"
        title="تنظیمات"
        aria-label="تنظیمات"
        :class="{ 'is-active': route.name === 'settings' }"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3.2" />
          <path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l2-1.5-2-3.5-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2h-4l-.4 2.5A7.6 7.6 0 0 0 7 6L4.6 5l-2 3.5 2 1.5a7.7 7.7 0 0 0 0 3l-2 1.5 2 3.5L7 17a7.6 7.6 0 0 0 2.6 1.5L10 21h4l.4-2.5A7.6 7.6 0 0 0 17 17l2.4 1 2-3.5-2-1.5Z" />
        </svg>
      </router-link>
      <ThemeToggle />
    </div>

    <div class="app-header__status">
      <span>{{ statusLabel }}</span>
      <span>· آخرین دریافت داده: <bdi>{{ fetchedLabel }}</bdi><template v-if="agoLabel"> ({{ agoLabel }})</template></span>
    </div>

    <SourceSelector :now="now" />
    <AppNav variant="desktop" />
  </header>
</template>

<style scoped>
.app-header__settings { text-decoration: none; flex: none; }
.app-header__settings.is-active { border-color: var(--accent); color: var(--accent); }
.app-header__settings:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
</style>