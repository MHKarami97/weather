<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import { useIrimoStore } from '../stores/irimo.js'
import { CONDITION_COLORS } from '../lib/weather.js'
import { fa } from '../utils/format.js'

const irimo = useIrimoStore()
const mode = ref('cities') // cities | stations
const limit = ref(40)
const query = ref('')

onMounted(() => irimo.loadLatest())

const cities = computed(() => irimo.rain)
const stations = computed(() => irimo.rainyStations)

const nameOf = (item) => item.city ?? item.name
const amountOf = (item) => item.amount ?? item.rain24 ?? 0
const subOf = (item) =>
  item.city
    ? [item.province, item.provinceId ? '' : 'خارج از استان‌ها'].filter(Boolean).join(' · ')
    : [item.province, item.center ? 'مرکز استان' : ''].filter(Boolean).join(' · ')

const searchableText = (item) =>
  [item.city, item.name, item.province, item.provinceId, item.condition?.label]
    .filter(Boolean)
    .join(' ')

const rows = computed(() => {
  const source = mode.value === 'cities' ? cities.value : stations.value
  const q = query.value.trim()
  if (!q) return source
  return source.filter((item) => searchableText(item).includes(q))
})
const visibleRows = computed(() => rows.value.slice(0, limit.value))
const hasMore = computed(() => rows.value.length > limit.value)
const totalCities = computed(() => cities.value.length)
const totalStations = computed(() => stations.value.length)
const heaviest = computed(() => rows.value[0] ?? null)
const rainTotal = computed(() => rows.value.reduce((sum, item) => sum + (item.amount ?? item.rain24 ?? 0), 0))

watch([query, mode], () => {
  limit.value = 40
})

const openStations = () => {
  mode.value = 'stations'
  limit.value = 40
}
</script>

<template>
  <main class="container page">
    <PageHeader
      title="گزارش بارش"
      subtitle="بارش ثبت‌شده در گزارش‌های سازمان هواشناسی؛ ابتدا گزارش شهرها و سپس بارش ایستگاه‌ها."
    >
      <template #actions>
        <div class="seg" role="tablist" aria-label="نوع گزارش بارش">
          <button
            type="button"
            role="tab"
            class="seg__btn"
            :class="{ 'is-active': mode === 'cities' }"
            :aria-selected="mode === 'cities'"
            @click="mode = 'cities'; limit = 40"
          >
            گزارش شهرها ({{ fa(totalCities) }})
          </button>
          <button
            type="button"
            role="tab"
            class="seg__btn"
            :class="{ 'is-active': mode === 'stations' }"
            :aria-selected="mode === 'stations'"
            @click="openStations"
          >
            بارش ایستگاه‌ها ({{ fa(totalStations) }})
          </button>
        </div>
      </template>
    </PageHeader>

    <template v-if="irimo.latestStatus === 'error' && !irimo.latest">
      <div class="card empty-note">
        <p>دریافت داده‌های بارش ممکن نشد.</p>
        <button type="button" @click="irimo.loadLatest(true)">تلاش دوباره</button>
      </div>
    </template>

    <template v-else-if="!irimo.latest">
      <div class="stat-grid">
        <div v-for="n in 3" :key="n" class="card skeleton-stat"></div>
      </div>
      <div class="rain-list">
        <div v-for="n in 8" :key="n" class="card skeleton-row"></div>
      </div>
    </template>

    <template v-else>
      <div class="rain-search card">
        <input
          v-model="query"
          type="search"
          class="rain-search__input"
          :placeholder="mode === 'cities' ? 'جستجوی شهر، استان…' : 'جستجوی ایستگاه، استان…'"
          aria-label="جستجو در گزارش بارش"
        />
        <button v-if="query" type="button" class="rain-search__clear" aria-label="پاک کردن جستجو" @click="query = ''">✕</button>
      </div>

      <div class="stat-grid">
        <div class="card stat">
          <span class="stat__label">{{ query.trim() ? 'تعداد نتایج' : 'تعداد گزارش‌ها' }}</span>
          <strong class="stat__value">{{ fa(rows.length) }}</strong>
        </div>
        <div class="card stat">
          <span class="stat__label">بیشترین بارش</span>
          <strong class="stat__value">
            <template v-if="heaviest">{{ fa(amountOf(heaviest), 1) }} <small>mm</small></template>
            <template v-else>-</template>
          </strong>
          <span v-if="heaviest" class="stat__sub">{{ nameOf(heaviest) }}</span>
        </div>
        <div class="card stat">
          <span class="stat__label">مجموع بارش گزارش‌شده</span>
          <strong class="stat__value">{{ fa(rainTotal, 1) }} <small>mm</small></strong>
        </div>
      </div>

      <p v-if="rows.length === 0" class="card empty-note">
        {{ query.trim() ? 'موردی با این جستجو پیدا نشد.' : 'در حال حاضر بارشی برای این بخش گزارش نشده است.' }}
      </p>

      <ol v-else class="rain-list">
        <li v-for="(item, index) in visibleRows" :key="`${nameOf(item)}-${index}`" class="card rain-row">
          <span class="rain-row__rank" :class="{ 'is-top': index < 3 }">{{ fa(index + 1) }}</span>
          <div class="rain-row__main">
            <strong class="rain-row__name">{{ nameOf(item) }}</strong>
            <span v-if="subOf(item)" class="rain-row__sub">{{ subOf(item) }}</span>
          </div>
          <div class="rain-row__meter" aria-hidden="true">
            <span
              :style="{
                width: `${Math.max(6, Math.min(100, (amountOf(item) / (amountOf(heaviest) || 1)) * 100))}%`,
                background: item.condition ? CONDITION_COLORS[item.condition.code] : 'var(--accent)',
              }"
            ></span>
          </div>
          <bdi class="rain-row__amount">{{ fa(amountOf(item), 1) }} <small>mm</small></bdi>
        </li>
      </ol>

      <div v-if="hasMore" class="load-more">
        <button type="button" class="load-more__btn" @click="limit += 40">
          نمایش ۴۰ مورد بیشتر ({{ fa(rows.length - limit) }} باقی‌مانده)
        </button>
      </div>

      <p class="page-note">
        داده‌ها از گزارش عمومی سازمان هواشناسی کشور خوانده می‌شوند و ممکن است با ایستگاه‌های محلی تفاوت داشته باشند.
      </p>
    </template>
  </main>
</template>
