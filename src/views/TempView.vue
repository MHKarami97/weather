<script setup>
import { computed, onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import { useIrimoStore } from '../stores/irimo.js'
import { CONDITION_COLORS } from '../lib/weather.js'
import { fa, faTemp } from '../utils/format.js'

const irimo = useIrimoStore()
const query = ref('')
const order = ref('warm') // warm | cold
const scope = ref('all') // all | centers

onMounted(() => irimo.loadLatest())

const base = computed(() => {
  const list = scope.value === 'centers' ? irimo.centerStations : irimo.stations
  const q = query.value.trim()
  const filtered = q
    ? list.filter((station) => station.name.includes(q) || station.province.includes(q))
    : list
  return filtered
    .filter((station) => typeof station.t === 'number')
    .sort((a, b) => (order.value === 'warm' ? b.t - a.t : a.t - b.t))
})

const warmest = computed(() => base.value[0] ?? null)
const coldest = computed(() => base.value[base.value.length - 1] ?? null)
const maxTemp = computed(() => Math.max(...base.value.map((s) => s.t), 0))
const minTemp = computed(() => Math.min(...base.value.map((s) => s.t), 0))
const range = computed(() => Math.max(1, maxTemp.value - minTemp.value))

const barWidth = (temp) => Math.max(4, Math.min(100, ((temp - minTemp.value) / range.value) * 100))
const accentOf = (station) => {
  if (station.t >= 38) return CONDITION_COLORS.hot
  return CONDITION_COLORS[station.condition?.code] || CONDITION_COLORS.cloudy
}
const updated = (station) =>
  station.stamp ? new Date(station.stamp).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '-'
</script>

<template>
  <main class="container page">
    <PageHeader
      title="دمای ایستگاه‌ها"
      subtitle="دمای ثبت‌شده در آخرین گزارش ایستگاه‌های سازمان هواشناسی، مرتب‌شده از گرم‌ترین به سردترین."
    >
      <template #actions>
        <div class="seg" role="tablist" aria-label="دامنه ایستگاه‌ها">
          <button type="button" class="seg__btn" :class="{ 'is-active': scope === 'all' }" @click="scope = 'all'">
            همه ایستگاه‌ها
          </button>
          <button type="button" class="seg__btn" :class="{ 'is-active': scope === 'centers' }" @click="scope = 'centers'">
            مراکز استان‌ها
          </button>
        </div>
      </template>
    </PageHeader>

    <div class="toolbar card">
      <input v-model="query" type="search" class="toolbar__search" placeholder="جستجوی ایستگاه یا استان…" />
      <div class="seg" role="tablist" aria-label="ترتیب دما">
        <button type="button" class="seg__btn" :class="{ 'is-active': order === 'warm' }" @click="order = 'warm'">گرم‌ترین</button>
        <button type="button" class="seg__btn" :class="{ 'is-active': order === 'cold' }" @click="order = 'cold'">سردترین</button>
      </div>
    </div>

    <template v-if="irimo.latestStatus === 'error' && !irimo.latest">
      <div class="card empty-note">
        <p>دریافت داده‌های دما ممکن نشد.</p>
        <button type="button" @click="irimo.loadLatest(true)">تلاش دوباره</button>
      </div>
    </template>

    <template v-else-if="!irimo.latest">
      <div class="stat-grid">
        <div v-for="n in 3" :key="n" class="card skeleton-stat"></div>
      </div>
      <div class="temp-list">
        <div v-for="n in 10" :key="n" class="card skeleton-row"></div>
      </div>
    </template>

    <template v-else>
      <div class="stat-grid">
        <div class="card stat">
          <span class="stat__label">گرم‌ترین ایستگاه</span>
          <strong class="stat__value">{{ warmest ? faTemp(warmest.t) : '-' }}</strong>
          <span v-if="warmest" class="stat__sub">{{ warmest.name }} · {{ warmest.province }}</span>
        </div>
        <div class="card stat">
          <span class="stat__label">سردترین ایستگاه</span>
          <strong class="stat__value">{{ coldest ? faTemp(coldest.t) : '-' }}</strong>
          <span v-if="coldest" class="stat__sub">{{ coldest.name }} · {{ coldest.province }}</span>
        </div>
        <div class="card stat">
          <span class="stat__label">تعداد ایستگاه‌های گزارش‌دهنده</span>
          <strong class="stat__value">{{ fa(base.length) }}</strong>
          <span class="stat__sub">از {{ fa(irimo.stations.length) }} ایستگاه</span>
        </div>
      </div>

      <p v-if="base.length === 0" class="card empty-note">ایستگاهی با این مشخصات یافت نشد.</p>

      <ul v-else class="temp-list">
        <li v-for="station in base" :key="station.id" class="card temp-row">
          <span class="temp-row__icon" :style="{ '--accent': accentOf(station) }" aria-hidden="true">
            {{ station.condition?.icon || '🌡️' }}
          </span>
          <div class="temp-row__main">
            <strong class="temp-row__name">{{ station.name }}</strong>
            <span class="temp-row__sub">
              {{ station.province }}
              <template v-if="station.center"> · مرکز استان</template>
              <template v-if="station.condition?.label"> · {{ station.condition.label }}</template>
            </span>
          </div>
          <div class="temp-row__bar" aria-hidden="true">
            <span :style="{ width: `${barWidth(station.t)}%`, background: accentOf(station) }"></span>
          </div>
          <div class="temp-row__side">
            <bdi class="temp-row__temp">{{ faTemp(station.t) }}</bdi>
            <span class="temp-row__range">
              <bdi>{{ faTemp(station.tMin) }}</bdi> / <bdi>{{ faTemp(station.tMax) }}</bdi>
            </span>
            <span class="temp-row__time">{{ updated(station) }}</span>
          </div>
        </li>
      </ul>

      <p class="page-note">
        دمای ثبت‌شده در آخرین گزارش عمومی ایستگاه‌های سازمان هواشناسی.
      </p>
    </template>
  </main>
</template>
