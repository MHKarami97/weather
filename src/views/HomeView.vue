<script setup>
import { computed } from 'vue'
import { useWeatherStore } from '../stores/weather.js'
import { useSettingsStore } from '../stores/settings.js'
import FavoritesBar from '../components/FavoritesBar.vue'
import CustomLocationsBar from '../components/CustomLocationsBar.vue'
import ProvinceGrid from '../components/ProvinceGrid.vue'
import CollapsibleSection from '../components/CollapsibleSection.vue'
import AlertsPanel from '../components/AlertsPanel.vue'
import MapTabs from '../components/MapTabs.vue'

const store = useWeatherStore()
const settings = useSettingsStore()
const isSearching = computed(() => store.search.trim().length > 0)
const showFavorites = computed(() => !isSearching.value && store.favoriteProvinces.length > 0)
const showOverview = computed(() => !isSearching.value && store.provinces.length > 0)
const showProvinces = computed(() => isSearching.value || settings.isEnabled('provinces'))
</script>

<template>
  <main class="container" style="flex: 1; padding-bottom: 48px">
    <FavoritesBar v-if="showFavorites && settings.isEnabled('favorites')" />

    <CollapsibleSection v-if="showOverview && settings.isEnabled('alerts')" storage-key="alerts" title="هشدار باران و برف">
      <AlertsPanel />
    </CollapsibleSection>

    <CollapsibleSection v-if="showOverview && settings.isEnabled('map')" storage-key="map" title="نقشه آب‌وهوای ایران">
      <MapTabs storage-key="home-map" />
    </CollapsibleSection>

    <CustomLocationsBar v-if="!isSearching && settings.isEnabled('customLocations')" />

    <template v-if="showProvinces">
      <template v-if="isSearching">
        <h2 class="section-title" style="margin-top: 24px">
          نتایج جستجو
          <small style="color: var(--text-muted); font-weight: 500">
            ({{ store.filteredProvinces.length.toLocaleString('fa-IR') }})
          </small>
        </h2>
        <div v-if="store.provinces.length" class="grid">
          <ProvinceGrid :provinces="store.filteredProvinces" />
        </div>
      </template>

      <template v-else>
        <CollapsibleSection storage-key="provinces" title="همه استان‌ها">
          <div v-if="store.provinces.length" class="grid">
            <ProvinceGrid :provinces="store.filteredProvinces" />
          </div>
          <div v-else-if="store.status === 'loading' || store.status === 'idle'" class="grid">
            <div v-for="n in 8" :key="n" class="asset-card asset-card--skeleton"></div>
          </div>
          <div v-else class="card empty-note">
            <p>دریافت اطلاعات ممکن نشد.</p>
            <button type="button" @click="store.refresh()">تلاش دوباره</button>
          </div>
        </CollapsibleSection>
      </template>
    </template>

    <p v-if="showProvinces && isSearching && store.provinces.length && !store.filteredProvinces.length" class="empty-note">
      موردی یافت نشد.
    </p>

    <p v-if="!settings.enabledSections.length" class="card empty-note" style="margin-top: 24px">
      همه بخش‌های صفحه اصلی خاموش شده‌اند.
      <router-link :to="{ name: 'settings' }" style="color: var(--accent); font-weight: 700">تنظیمات را باز کنید</router-link>
    </p>
  </main>
</template>
