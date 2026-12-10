<script setup>
import { computed, onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import { useIrimoStore } from '../stores/irimo.js'
import { CONDITION_COLORS } from '../lib/weather.js'
import { fa, faTemp } from '../utils/format.js'

const irimo = useIrimoStore()
const query = ref('')

onMounted(() => irimo.loadLatest())

const provinces = computed(() => {
  const q = query.value.trim()
  const list = irimo.provinces.filter((province) => !q || province.name.includes(q) || province.capital.includes(q))
  return [...list].sort((a, b) => a.name.localeCompare(b.name, 'fa'))
})

const accentOf = (province) => {
  if (typeof province.t === 'number' && province.t >= 38) return CONDITION_COLORS.hot
  return CONDITION_COLORS[province.condition?.code] || CONDITION_COLORS.cloudy
}
</script>

<template>
  <main class="container page">
    <PageHeader
      title="خلاصه استان‌ها"
      subtitle="وضعیت ایستگاه مرکز هر استان: دما، کمینه و بیشینه، پدیده جوی و بارش ۲۴ ساعته."
    >
      <template #actions>
        <input v-model="query" type="search" class="page-search" placeholder="جستجوی استان…" />
      </template>
    </PageHeader>

    <template v-if="irimo.latestStatus === 'error' && !irimo.latest">
      <div class="card empty-note">
        <p>دریافت خلاصه استان‌ها ممکن نشد.</p>
        <button type="button" @click="irimo.loadLatest(true)">تلاش دوباره</button>
      </div>
    </template>

    <template v-else-if="!irimo.latest">
      <div class="ostan-grid">
        <div v-for="n in 9" :key="n" class="card skeleton-stat"></div>
      </div>
    </template>

    <template v-else>
      <p v-if="provinces.length === 0" class="card empty-note">استانی با این مشخصات یافت نشد.</p>

      <div v-else class="ostan-grid">
        <article
          v-for="province in provinces"
          :key="province.id"
          class="card ostan-card"
          :style="{ '--accent': accentOf(province) }"
        >
          <header class="ostan-card__head">
            <span class="ostan-card__icon" aria-hidden="true">{{ province.condition?.icon || '🏙️' }}</span>
            <div class="ostan-card__title">
              <strong>{{ province.name }}</strong>
              <span>{{ province.station || province.capital }}</span>
            </div>
          </header>

          <div class="ostan-card__main">
            <bdi class="ostan-card__temp">{{ faTemp(province.t) }}</bdi>
            <span class="ostan-card__cond">{{ province.condition?.label || 'بدون گزارش' }}</span>
          </div>

          <dl class="ostan-card__stats">
            <div>
              <dt>کمینه</dt>
              <dd><bdi>{{ faTemp(province.tMin) }}</bdi></dd>
            </div>
            <div>
              <dt>بیشینه</dt>
              <dd><bdi>{{ faTemp(province.tMax) }}</bdi></dd>
            </div>
            <div>
              <dt>بارش ۲۴ ساعته</dt>
              <dd><bdi>{{ typeof province.rain24 === 'number' ? `${fa(province.rain24, 1)} mm` : '—' }}</bdi></dd>
            </div>
            <div>
              <dt>ایستگاه‌ها</dt>
              <dd><bdi>{{ fa(province.stationCount) }}</bdi></dd>
            </div>
          </dl>
        </article>
      </div>

      <p class="page-note">
        خلاصه بر اساس آخرین گزارش ایستگاه‌های سازمان هواشناسی.
      </p>
    </template>
  </main>
</template>
