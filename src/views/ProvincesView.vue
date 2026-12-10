<script setup>
import { computed, onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import ProvinceGrid from '../components/ProvinceGrid.vue'
import { useWeatherStore } from '../stores/weather.js'
import { useIrimoStore } from '../stores/irimo.js'
import { faTemp } from '../utils/format.js'

const weather = useWeatherStore()
const irimo = useIrimoStore()
const query = ref('')

onMounted(() => {
  if (!weather.provinces.length) weather.refresh()
  irimo.loadLatest()
})

const provinces = computed(() => {
  const q = query.value.trim()
  if (!q) return weather.provinces
  return weather.provinces.filter((p) => p.name.includes(q) || p.capital.includes(q))
})
</script>

<template>
  <main class="container page">
    <PageHeader
      title="همه استان‌ها"
      subtitle="کارت‌های همه استان‌ها به همراه دمای ایستگاه مرکز و میان‌بر به صفحه جزئیات هر استان."
    >
      <template #actions>
        <input v-model="query" type="search" class="page-search" placeholder="جستجوی استان…" />
      </template>
    </PageHeader>

    <div v-if="weather.provinces.length" class="grid">
      <ProvinceGrid :provinces="provinces" />
    </div>
    <div v-else-if="weather.status === 'loading' || weather.status === 'idle'" class="grid">
      <div v-for="n in 8" :key="n" class="asset-card asset-card--skeleton"></div>
    </div>
    <div v-else class="card empty-note">
      <p>دریافت اطلاعات استان‌ها ممکن نشد.</p>
      <button type="button" @click="weather.refresh()">تلاش دوباره</button>
    </div>
    <p v-if="weather.provinces.length && !provinces.length" class="empty-note">موردی یافت نشد.</p>

    <template v-if="irimo.provinces.length">
      <h2 class="section-title">دمای ایستگاه مرکز استان‌ها</h2>
      <div class="center-strip scroll-row">
        <article v-for="province in irimo.provinces" :key="province.id" class="card center-chip">
          <span class="center-chip__name">{{ province.name }}</span>
          <bdi class="center-chip__temp">{{ faTemp(province.t) }}</bdi>
          <span class="center-chip__cond">{{ province.condition?.label || '-' }}</span>
        </article>
      </div>
    </template>
  </main>
</template>
