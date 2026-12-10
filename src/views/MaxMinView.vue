<script setup>
import { computed, onMounted, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import { useIrimoStore } from '../stores/irimo.js'
import { faTemp } from '../utils/format.js'

const irimo = useIrimoStore()
const query = ref('')
const mode = ref('max') // max | min

onMounted(() => irimo.loadLatest())

const rows = computed(() => {
  const q = query.value.trim()
  const list = irimo.maxMinByProvince.filter((row) => !q || row.name.includes(q))
  return [...list].sort((a, b) => {
    const av = mode.value === 'max' ? a.warm?.tMax : a.cold?.tMin
    const bv = mode.value === 'max' ? b.warm?.tMax : b.cold?.tMin
    if (av == null) return 1
    if (bv == null) return -1
    return mode.value === 'max' ? bv - av : av - bv
  })
})

const nationalWarm = computed(() => {
  const list = irimo.maxMinByProvince.filter((row) => row.warm).sort((a, b) => b.warm.tMax - a.warm.tMax)
  return list[0] ?? null
})
const nationalCold = computed(() => {
  const list = irimo.maxMinByProvince.filter((row) => row.cold).sort((a, b) => a.cold.tMin - b.cold.tMin)
  return list[0] ?? null
})
</script>

<template>
  <main class="container page">
    <PageHeader
      title="بیشینه و کمینه دما"
      subtitle="بالاترین و پایین‌ترین دمای ثبت‌شده در ایستگاه‌های هر استان؛ بر اساس گزارش سازمان هواشناسی."
    >
      <template #actions>
        <div class="seg" role="tablist" aria-label="نوع دما">
          <button type="button" class="seg__btn" :class="{ 'is-active': mode === 'max' }" @click="mode = 'max'">بیشینه</button>
          <button type="button" class="seg__btn" :class="{ 'is-active': mode === 'min' }" @click="mode = 'min'">کمینه</button>
        </div>
      </template>
    </PageHeader>

    <template v-if="irimo.latestStatus === 'error' && !irimo.latest">
      <div class="card empty-note">
        <p>دریافت داده‌های دما ممکن نشد.</p>
        <button type="button" @click="irimo.loadLatest(true)">تلاش دوباره</button>
      </div>
    </template>

    <template v-else-if="!irimo.latest">
      <div class="mm-grid">
        <div v-for="n in 8" :key="n" class="card skeleton-stat"></div>
      </div>
    </template>

    <template v-else>
      <div class="stat-grid">
        <div class="card stat">
          <span class="stat__label">گرم‌ترین بیشینه کشور</span>
          <strong class="stat__value stat__value--hot">{{ nationalWarm ? faTemp(nationalWarm.warm.tMax) : '-' }}</strong>
          <span v-if="nationalWarm" class="stat__sub">{{ nationalWarm.warm.station }} · {{ nationalWarm.name }}</span>
        </div>
        <div class="card stat">
          <span class="stat__label">سردترین کمینه کشور</span>
          <strong class="stat__value stat__value--cold">{{ nationalCold ? faTemp(nationalCold.cold.tMin) : '-' }}</strong>
          <span v-if="nationalCold" class="stat__sub">{{ nationalCold.cold.station }} · {{ nationalCold.name }}</span>
        </div>
        <div class="card stat">
          <span class="stat__label">تعداد استان‌های گزارش‌دهنده</span>
          <strong class="stat__value">{{ irimo.maxMinByProvince.length.toLocaleString('fa-IR') }}</strong>
        </div>
      </div>

      <div class="toolbar card">
        <input v-model="query" type="search" class="toolbar__search" placeholder="جستجوی استان…" />
      </div>

      <p v-if="rows.length === 0" class="card empty-note">استانی با این مشخصات یافت نشد.</p>

      <div v-else class="mm-grid">
        <article v-for="row in rows" :key="row.id" class="card mm-card">
          <header class="mm-card__head">
            <strong>{{ row.name }}</strong>
            <span v-if="mode === 'max' ? row.warm : row.cold" class="mm-card__badge" :class="mode === 'max' ? 'is-hot' : 'is-cold'">
              {{ mode === 'max' ? 'بیشینه' : 'کمینه' }}
            </span>
          </header>
          <div class="mm-card__body">
            <div class="mm-card__cell" :class="mode === 'max' ? 'mm-card__cell--hot' : 'mm-card__cell--cold'">
              <span class="mm-card__label">بیشینه</span>
              <strong class="mm-card__value">{{ row.warm ? faTemp(row.warm.tMax) : '-' }}</strong>
              <span v-if="row.warm" class="mm-card__station">{{ row.warm.station }}</span>
            </div>
            <div class="mm-card__cell" :class="mode === 'min' ? 'mm-card__cell--cold' : ''">
              <span class="mm-card__label">کمینه</span>
              <strong class="mm-card__value">{{ row.cold ? faTemp(row.cold.tMin) : '-' }}</strong>
              <span v-if="row.cold" class="mm-card__station">{{ row.cold.station }}</span>
            </div>
          </div>
        </article>
      </div>

      <p class="page-note">
        بیشینه و کمینه دمای ثبت‌شده در ایستگاه‌های هر استان.
      </p>
    </template>
  </main>
</template>
