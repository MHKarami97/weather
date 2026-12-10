<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { BOTTOM_ITEMS, NAV_ITEMS } from '../lib/nav.js'

const props = defineProps({ variant: { type: String, default: 'desktop' } })
const route = useRoute()
const moreOpen = ref(false)

const moreItems = computed(() => NAV_ITEMS.filter((item) => !item.bottom))
const isActive = (item) => route.name === item.name

watch(
  () => route.fullPath,
  () => {
    moreOpen.value = false
  },
)

watch(moreOpen, (open) => {
  if (typeof document === 'undefined') return
  document.body.classList.toggle('nav-sheet-open', open)
})

function close() {
  moreOpen.value = false
}
</script>

<template>
  <nav v-if="variant === 'desktop'" class="app-nav" aria-label="منوی اصلی">
    <router-link
      v-for="item in NAV_ITEMS"
      :key="item.id"
      :to="{ name: item.name }"
      class="app-nav__link"
      :class="{ 'is-active': isActive(item) }"
    >
      <span>{{ item.label }}</span>
    </router-link>
  </nav>

  <template v-else>
    <nav class="bottom-nav" aria-label="ناوبری پایین">
      <router-link
        v-for="item in BOTTOM_ITEMS"
        :key="item.id"
        :to="{ name: item.name }"
        class="bottom-nav__item"
        :class="{ 'is-active': isActive(item) }"
        :aria-current="isActive(item) ? 'page' : undefined"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path :d="item.icon" />
        </svg>
        <span>{{ item.label }}</span>
      </router-link>
      <button type="button" class="bottom-nav__item" :class="{ 'is-active': moreOpen }" @click="moreOpen = true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" />
        </svg>
        <span>بیشتر</span>
      </button>
    </nav>

    <Teleport to="body">
      <transition name="sheet">
        <div v-if="moreOpen" class="nav-sheet" role="dialog" aria-modal="true" aria-label="همه صفحه‌ها" @click.self="close">
          <div class="nav-sheet__panel">
            <header class="nav-sheet__header">
              <strong>همه صفحه‌ها</strong>
              <button type="button" class="icon-btn" aria-label="بستن" @click="close">✕</button>
            </header>
            <div class="nav-sheet__grid">
              <router-link
                v-for="item in moreItems"
                :key="item.id"
                :to="{ name: item.name }"
                class="nav-sheet__link"
                :class="{ 'is-active': isActive(item) }"
                @click="close"
              >
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path :d="item.icon" />
                </svg>
                <span>{{ item.title }}</span>
              </router-link>
            </div>
          </div>
        </div>
      </transition>
    </Teleport>
  </template>
</template>

<style scoped>
.app-nav {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  margin-top: 10px;
  padding-bottom: 2px;
}
.app-nav__link {
  padding: 7px 12px;
  border-radius: 999px;
  color: var(--text-muted);
  text-decoration: none;
  font-size: 0.82rem;
  font-weight: 600;
  border: 1px solid transparent;
  transition: color 0.15s ease, background 0.15s ease, border-color 0.15s ease;
}
.app-nav__link:hover { color: var(--text); background: var(--bg-elevated); }
.app-nav__link.is-active {
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 12%, var(--bg-elevated));
  border-color: color-mix(in srgb, var(--accent) 40%, transparent);
}

.bottom-nav {
  position: fixed;
  z-index: 1400;
  inset-inline: 0;
  bottom: 0;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  background: color-mix(in srgb, var(--bg-elevated) 92%, transparent);
  backdrop-filter: blur(14px);
  border-top: 1px solid var(--border);
  padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
  box-shadow: 0 -6px 24px rgba(0, 0, 0, 0.16);
}
.bottom-nav__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 52px;
  padding: 4px 2px;
  border: 0;
  background: none;
  color: var(--text-muted);
  font: inherit;
  font-size: 0.66rem;
  font-weight: 600;
  text-decoration: none;
  border-radius: 12px;
  cursor: pointer;
}
.bottom-nav__item.is-active { color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, transparent); }

.nav-sheet {
  position: fixed;
  inset: 0;
  z-index: 1500;
  background: rgba(2, 6, 23, 0.55);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.nav-sheet__panel {
  width: min(560px, 100%);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-bottom: 0;
  border-radius: 20px 20px 0 0;
  padding: 14px 14px calc(18px + env(safe-area-inset-bottom));
  box-shadow: 0 -16px 40px rgba(0, 0, 0, 0.4);
}
.nav-sheet__header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.nav-sheet__header strong { font-size: 0.95rem; }
.nav-sheet__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.nav-sheet__link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 12px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--card);
  color: var(--text);
  text-decoration: none;
  font-size: 0.86rem;
  font-weight: 600;
}
.nav-sheet__link.is-active { border-color: var(--accent); color: var(--accent); }
.nav-sheet__link span { line-height: 1.4; }

.sheet-enter-active, .sheet-leave-active { transition: opacity 0.2s ease; }
.sheet-enter-active .nav-sheet__panel, .sheet-leave-active .nav-sheet__panel { transition: transform 0.22s ease; }
.sheet-enter-from, .sheet-leave-to { opacity: 0; }
.sheet-enter-from .nav-sheet__panel, .sheet-leave-to .nav-sheet__panel { transform: translateY(100%); }

@media (min-width: 900px) {
  .bottom-nav { display: none; }
}
@media (max-width: 899px) {
  .app-nav { display: none; }
}
</style>
