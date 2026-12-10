<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import IranWeatherMap from './IranWeatherMap.vue'
import IrimoStationMap from './IrimoStationMap.vue'

const props = defineProps({
  storageKey: { type: String, default: 'maps-tab' },
  tabs: {
    type: Array,
    default: () => [
      { id: 'provinces', label: 'نقشه استان‌ها' },
      { id: 'temp', label: 'دمای ایستگاه‌ها' },
      { id: 'phenomena', label: 'پدیده‌های جوی' },
    ],
  },
})

const KEY = `weather-maptab:${props.storageKey}`
const active = ref(props.tabs[0]?.id ?? 'provinces')

onMounted(() => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && props.tabs.some((tab) => tab.id === saved)) active.value = saved
  } catch {
    // private mode
  }
})

watch(active, (value) => {
  try {
    localStorage.setItem(KEY, value)
  } catch {
    // private mode
  }
})

const activeLabel = computed(() => props.tabs.find((tab) => tab.id === active.value)?.label ?? '')
</script>

<template>
  <div class="map-tabs">
    <div class="map-tabs__bar scroll-row" role="tablist" :aria-label="`انتخاب نقشه — ${activeLabel}`">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        class="map-tabs__btn"
        :class="{ 'is-active': active === tab.id }"
        :aria-selected="active === tab.id"
        @click="active = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="map-tabs__panel" role="tabpanel">
      <IranWeatherMap v-if="active === 'provinces'" />
      <IrimoStationMap v-else :mode="active" :key="active" />
    </div>
  </div>
</template>

<style scoped>
.map-tabs__bar {
  display: flex;
  gap: 8px;
  padding: 4px 4px 8px;
  margin-bottom: 12px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--bg-elevated);
  overflow-x: auto;
  overscroll-behavior-inline: contain;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--text-muted) 45%, transparent) transparent;
}
.map-tabs__btn {
  flex: 1 0 auto;
  padding: 9px 16px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text-muted);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.15s ease, background 0.15s ease;
}
.map-tabs__btn:hover { color: var(--text); background: color-mix(in srgb, var(--accent) 8%, transparent); }
.map-tabs__btn.is-active {
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 14%, var(--card));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 40%, transparent);
}
.map-tabs__btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
</style>
