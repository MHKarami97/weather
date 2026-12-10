<script setup>
import { onMounted } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import MapTabs from '../components/MapTabs.vue'
import { useIrimoStore } from '../stores/irimo.js'

const irimo = useIrimoStore()
onMounted(() => irimo.loadLatest())
</script>

<template>
  <main class="container page">
    <PageHeader
      title="نقشه‌های آب‌وهوا"
      subtitle="نقشه تعاملی استان‌ها، دمای ایستگاه‌های سازمان هواشناسی و پدیده‌های جوی فعال در کشور."
    />
    <MapTabs storage-key="maps-page" />
  </main>
</template>
