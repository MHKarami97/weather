<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import ThemeToggle from '../components/ThemeToggle.vue'
import { useSettingsStore, HOME_SECTIONS } from '../stores/settings.js'
import { useWeatherStore } from '../stores/weather.js'
import { relativeFa } from '../utils/format.js'

const settings = useSettingsStore()
const weather = useWeatherStore()
const router = useRouter()
const enabledCount = computed(() => HOME_SECTIONS.filter((section) => settings.isEnabled(section.id)).length)
</script>

<template>
  <main class="container page">
    <PageHeader
      title="تنظیمات"
      subtitle="انتخاب بخش‌هایی که در صفحه اصلی نمایش داده می‌شوند و مدیریت نمایش برنامه."
    >
      <template #actions>
        <ThemeToggle />
      </template>
    </PageHeader>

    <section class="settings-block card">
      <header class="settings-block__head">
        <div>
          <h2>بخش‌های صفحه اصلی</h2>
          <p>هر بخشی را که نمی‌خواهید ببینید خاموش کنید. {{ enabledCount }} از {{ HOME_SECTIONS.length }} بخش فعال است.</p>
        </div>
        <button type="button" class="ghost-btn" @click="settings.reset()">بازنشانی</button>
      </header>

      <ul class="settings-list">
        <li v-for="section in settings.orderedSections" :key="section.id" class="settings-row">
          <div class="settings-row__text">
            <strong>{{ section.title }}</strong>
            <span>{{ section.description }}</span>
          </div>
          <button
            type="button"
            class="switch"
            :class="{ 'is-on': settings.isEnabled(section.id) }"
            role="switch"
            :aria-checked="settings.isEnabled(section.id)"
            :aria-label="`نمایش ${section.title}`"
            @click="settings.toggle(section.id)"
          >
            <span class="switch__thumb"></span>
          </button>
        </li>
      </ul>
    </section>

    <section class="settings-block card">
      <header class="settings-block__head">
        <div>
          <h2>منبع داده</h2>
          <p>منبع فعال فعلی و وضعیت آخرین دریافت داده.</p>
        </div>
        <button type="button" class="ghost-btn" @click="router.push({ name: 'home' })">تغییر منبع</button>
      </header>
      <dl class="settings-meta">
        <div>
          <dt>منبع فعال</dt>
          <dd>{{ weather.currentSource?.label || weather.sourceId }}</dd>
        </div>
        <div>
          <dt>آخرین دریافت</dt>
          <dd>{{ weather.fetchedAtMs ? `${relativeFa(weather.fetchedAtMs)} (${weather.fetchedAtMs ? new Date(weather.fetchedAtMs).toLocaleTimeString('fa-IR') : '-'})` : '-' }}</dd>
        </div>
        <div>
          <dt>وضعیت</dt>
          <dd>{{ weather.status === 'ok' ? 'بروز' : weather.status === 'loading' ? 'در حال دریافت' : weather.status === 'stale' ? 'نمایش داده ذخیره‌شده' : 'خطا' }}</dd>
        </div>
      </dl>
    </section>

    <section class="settings-block card">
      <header class="settings-block__head">
        <div>
          <h2>درباره</h2>
          <p>هواشناسی ایران؛ نمایش وضعیت لحظه‌ای و پیش‌بینی آب‌وهوای ۳۱ استان، هشدارهای سازمان هواشناسی و گزارش بارش.</p>
        </div>
      </header>
      <div class="settings-about">
        <p>
          ساخته‌شده توسط
          <a href="https://mhkarami97.ir" target="_blank" rel="noopener noreferrer">mhkarami97.ir ↗</a>
        </p>
        <p class="settings-about__note">
          داده‌های هواشناسی از منابع عمومی (OpenWeather، Windy، MET Norway، Open-Meteo و سازمان هواشناسی کشور) دریافت می‌شوند
          و ممکن است با شرایط محلی تفاوت داشته باشند.
        </p>
      </div>
    </section>
  </main>
</template>
