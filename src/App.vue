<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { useWeatherStore } from './stores/weather.js'
import { useReminderStore } from './stores/reminder.js'
import { useCustomLocationsStore } from './stores/customLocations.js'
import { REFRESH_INTERVAL_MS } from './config.js'
import AppHeader from './components/AppHeader.vue'
import AppNav from './components/AppNav.vue'
import UpdateToast from './components/UpdateToast.vue'
import TelegramSyncModal from './components/TelegramSyncModal.vue'

const store = useWeatherStore()
const reminderStore = useReminderStore()
const customStore = useCustomLocationsStore()
let timerId = null

function refreshAll() {
  store.refresh()
  // The store only fetches locations whose cached data is older than one hour.
  customStore.refreshAll()
}

function onVisible() {
  if (document.visibilityState === 'visible') refreshAll()
}

onMounted(() => {
  store.loadFromCache()
  store.refresh()
  customStore.refreshAll()
  reminderStore.init()
  timerId = setInterval(refreshAll, REFRESH_INTERVAL_MS)
  document.addEventListener('visibilitychange', onVisible)
})

onBeforeUnmount(() => {
  clearInterval(timerId)
  document.removeEventListener('visibilitychange', onVisible)
})
</script>

<template>
  <AppHeader />
  <router-view v-slot="{ Component }">
    <transition name="page-fade" mode="out-in">
      <component :is="Component" />
    </transition>
  </router-view>
  <AppNav variant="bottom" />
  <UpdateToast />
  <TelegramSyncModal />
</template>
