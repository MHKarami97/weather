<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import AlertsPanel from '../components/AlertsPanel.vue'
import { useIrimoStore } from '../stores/irimo.js'
import { WARNING_CATEGORIES, WARNING_LEVELS, warningSearchText } from '../lib/irimo.js'
import { fa } from '../utils/format.js'

const PAGE_SIZE = 20
const LEVEL_OPTIONS = [
  { id: 'all', label: 'همه سطوح', color: '#94a3b8' },
  { id: 'red', label: 'قرمز', color: WARNING_LEVELS.red.color },
  { id: 'orange', label: 'نارنجی', color: WARNING_LEVELS.orange.color },
  { id: 'yellow', label: 'زرد', color: WARNING_LEVELS.yellow.color },
]
const CATEGORY_OPTIONS = [{ id: 'all', label: 'همه دسته‌ها' }, ...Object.values(WARNING_CATEGORIES)]

const irimo = useIrimoStore()
const tab = ref('all') // all | active
const query = ref('')
const level = ref('all')
const category = ref('all')
const visibleCount = ref(PAGE_SIZE)
const sentinel = ref(null)
let observer = null

onMounted(() => {
  irimo.loadWarnings()
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) visibleCount.value += PAGE_SIZE
      },
      { rootMargin: '240px' },
    )
    if (sentinel.value) observer.observe(sentinel.value)
  }
})

onBeforeUnmount(() => observer?.disconnect())

watch(sentinel, (el) => {
  if (!observer) return
  observer.disconnect()
  if (el) observer.observe(el)
})

const baseItems = computed(() =>
  tab.value === 'active' ? irimo.activeWarnings : tab.value === 'home' ? [] : irimo.warningItems,
)

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return baseItems.value.filter((item) => {
    if (level.value !== 'all' && item.level !== level.value) return false
    if (category.value !== 'all' && item.category !== category.value) return false
    if (q && !warningSearchText(item).includes(q)) return false
    return true
  })
})

const visibleItems = computed(() => filtered.value.slice(0, visibleCount.value))
const hasMore = computed(() => filtered.value.length > visibleCount.value)

watch([tab, query, level, category], () => {
  visibleCount.value = PAGE_SIZE
  nextTick(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
})

watch(
  () => filtered.value.length,
  () => {
    if (visibleCount.value < PAGE_SIZE) visibleCount.value = PAGE_SIZE
  },
)

const levelStyle = (item) => WARNING_LEVELS[item.level] ?? WARNING_LEVELS.unknown
const categoryItem = (item) => WARNING_CATEGORIES[item.category] ?? WARNING_CATEGORIES.other
const filtersActive = computed(
  () => query.value.trim() !== '' || level.value !== 'all' || category.value !== 'all',
)

function resetFilters() {
  query.value = ''
  level.value = 'all'
  category.value = 'all'
  tab.value = 'all'
}

const fieldEntries = (item) =>
  [
    ['نوع مخاطره', item.fields?.hazard],
    ['منطقه اثر', item.fields?.area],
    ['زمان شروع', item.fields?.start],
    ['زمان پایان', item.fields?.end],
    ['اثر مخاطره', item.fields?.impact],
    ['توصیه', item.fields?.advice],
    ['توصیف سامانه', item.fields?.description],
  ].filter(([, value]) => value)
</script>

<template>
  <main class="container page">
    <PageHeader
      title="هشدارهای هواشناسی"
      subtitle="آرشیو کامل هشدارهای سازمان هواشناسی با متن کامل، جستجو و فیلتر بر اساس سطح و دسته‌بندی."
    >
      <template #actions>
        <button type="button" class="ghost-btn" :disabled="irimo.warningsStatus === 'loading'" @click="irimo.loadWarnings(true)">
          {{ irimo.warningsStatus === 'loading' ? 'در حال بروزرسانی…' : 'بروزرسانی' }}
        </button>
      </template>
    </PageHeader>

    <div v-if="irimo.warnings" class="warn-tabs" role="tablist" aria-label="بخش هشدارها">
      <button type="button" role="tab" class="warn-tabs__btn" :class="{ 'is-active': tab === 'all' }" :aria-selected="tab === 'all'" @click="tab = 'all'">
        همه هشدارها
        <span class="warn-tabs__count">{{ fa(irimo.warningItems.length) }}</span>
      </button>
      <button type="button" role="tab" class="warn-tabs__btn" :class="{ 'is-active': tab === 'active' }" :aria-selected="tab === 'active'" @click="tab = 'active'">
        فعال
        <span class="warn-tabs__count warn-tabs__count--active">{{ fa(irimo.activeWarnings.length) }}</span>
      </button>
      <button type="button" role="tab" class="warn-tabs__btn" :class="{ 'is-active': tab === 'home' }" :aria-selected="tab === 'home'" @click="tab = 'home'">
        هشدارهای صفحه اصلی
      </button>
    </div>

    <AlertsPanel v-if="tab === 'home'" />

    <div v-if="tab !== 'home'" class="warn-filters card">
      <input v-model="query" type="search" class="warn-filters__search" placeholder="جستجو در عنوان، متن، منطقه اثر…" />
      <div class="warn-filters__row">
        <div class="warn-chips" role="radiogroup" aria-label="سطح هشدار">
          <button
            v-for="option in LEVEL_OPTIONS"
            :key="option.id"
            type="button"
            role="radio"
            class="warn-chip"
            :class="{ 'is-active': level === option.id }"
            :aria-checked="level === option.id"
            @click="level = option.id"
          >
            <span class="warn-chip__dot" :style="{ background: option.color }"></span>
            {{ option.label }}
          </button>
        </div>
        <div class="warn-chips" role="radiogroup" aria-label="دسته هشدار">
          <button
            v-for="option in CATEGORY_OPTIONS"
            :key="option.id"
            type="button"
            role="radio"
            class="warn-chip"
            :class="{ 'is-active': category === option.id }"
            :aria-checked="category === option.id"
            @click="category = option.id"
          >
            <template v-if="option.icon">{{ option.icon }}</template>
            {{ option.label }}
          </button>
        </div>
        <button v-if="filtersActive" type="button" class="warn-chip warn-chip--reset" @click="resetFilters">پاک کردن فیلترها ✕</button>
      </div>
    </div>

    <template v-if="tab !== 'home' && irimo.warningsStatus === 'error' && !irimo.warnings">
      <div class="card empty-note">
        <p>دریافت هشدارها ممکن نشد.</p>
        <button type="button" @click="irimo.loadWarnings(true)">تلاش دوباره</button>
      </div>
    </template>

    <template v-else-if="tab !== 'home' && !irimo.warnings">
      <div class="warn-list">
        <div v-for="n in 6" :key="n" class="card skeleton-row skeleton-row--tall"></div>
      </div>
    </template>

    <template v-else-if="tab !== 'home'">
      <p class="warn-result">
        {{ fa(filtered.length) }} هشدار
        <template v-if="tab === 'active'">فعال</template>
        <template v-if="filtersActive">با فیلترهای انتخابی</template>
      </p>

      <p v-if="filtered.length === 0" class="card empty-note">
        {{ tab === 'active' ? 'در حال حاضر هشدار فعالی ثبت نشده است.' : 'هشداری با این مشخصات یافت نشد.' }}
        <button v-if="filtersActive" type="button" @click="resetFilters">نمایش همه هشدارها</button>
      </p>

      <div v-else class="warn-list">
        <details v-for="item in visibleItems" :key="item.id" class="card warn-item" :class="`is-${item.level}`">
          <summary class="warn-item__summary">
            <span class="warn-item__level" :style="{ background: levelStyle(item).color }" :title="levelStyle(item).label">
              {{ levelStyle(item).label }}
            </span>
            <span class="warn-item__title">
              <strong>{{ item.title }}</strong>
              <span class="warn-item__meta">
                <span>{{ categoryItem(item).icon }} {{ categoryItem(item).label }}</span>
                <span v-if="item.publishedAt">· {{ item.publishedAt }}</span>
                <span v-if="item.active" class="warn-item__active">· فعال</span>
              </span>
            </span>
            <svg class="warn-item__chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </summary>

          <div class="warn-item__body">
            <dl v-if="fieldEntries(item).length" class="warn-item__fields">
              <div v-for="[label, value] in fieldEntries(item)" :key="label">
                <dt>{{ label }}</dt>
                <dd>{{ value }}</dd>
              </div>
            </dl>
            <p v-if="item.body" class="warn-item__text">{{ item.body }}</p>
          </div>
        </details>
      </div>

      <div ref="sentinel" class="warn-sentinel" aria-hidden="true"></div>
      <div v-if="hasMore" class="load-more">
        <button type="button" class="load-more__btn" @click="visibleCount += PAGE_SIZE">
          نمایش {{ fa(Math.min(PAGE_SIZE, filtered.length - visibleCount)) }} هشدار بیشتر
        </button>
      </div>
      <p v-else-if="visibleItems.length > PAGE_SIZE" class="warn-end">پایان فهرست هشدارها</p>

      <p class="page-note">
        منبع: آرشیو هشدارهای سازمان هواشناسی کشور.
      </p>
    </template>
  </main>
</template>
