import { defineStore } from 'pinia'

const KEY = 'weather-home-sections'
const ORDER_KEY = 'weather-home-order'

export const HOME_SECTIONS = [
  { id: 'favorites', title: 'علاقه‌مندی‌ها', description: 'کارت استان‌های ستاره‌دار در بالای صفحه اصلی' },
  { id: 'alerts', title: 'هشدار باران و برف', description: 'کارت‌های هشدار بارش بر اساس چند منبع' },
  { id: 'map', title: 'نقشه آب‌وهوای ایران', description: 'نقشه تعاملی استان‌ها و نقشه‌های سازمان هواشناسی' },
  { id: 'customLocations', title: 'مکان‌های دلخواه', description: 'افزودن و نمایش آب‌وهوای مکان‌های انتخابی' },
  { id: 'provinces', title: 'همه استان‌ها', description: 'شبکه‌ی کارت همه‌ی استان‌های کشور' },
]

const DEFAULT_ENABLED = Object.fromEntries(HOME_SECTIONS.map((section) => [section.id, true]))

function readSections() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY))
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_ENABLED }
    return { ...DEFAULT_ENABLED, ...parsed }
  } catch {
    return { ...DEFAULT_ENABLED }
  }
}

function readOrder() {
  try {
    const parsed = JSON.parse(localStorage.getItem(ORDER_KEY))
    const valid = Array.isArray(parsed) ? parsed.filter((id) => HOME_SECTIONS.some((s) => s.id === id)) : []
    return [...valid, ...HOME_SECTIONS.map((s) => s.id).filter((id) => !valid.includes(id))]
  } catch {
    return HOME_SECTIONS.map((s) => s.id)
  }
}

function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // private mode / quota
  }
}

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    sections: readSections(),
    order: readOrder(),
  }),

  getters: {
    enabledSections: (state) => HOME_SECTIONS.filter((section) => state.sections[section.id] !== false),
    orderedSections: (state) =>
      state.order.map((id) => HOME_SECTIONS.find((section) => section.id === id)).filter(Boolean),
  },

  actions: {
    isEnabled(id) {
      return this.sections[id] !== false
    },

    toggle(id) {
      this.sections = { ...this.sections, [id]: !this.isEnabled(id) }
      persist(KEY, this.sections)
    },

    reset() {
      this.sections = { ...DEFAULT_ENABLED }
      this.order = HOME_SECTIONS.map((section) => section.id)
      persist(KEY, this.sections)
      persist(ORDER_KEY, this.order)
    },
  },
})
