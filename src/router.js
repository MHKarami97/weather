import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import ProvinceDetailView from './views/ProvinceDetailView.vue'
import MapsView from './views/MapsView.vue'
import RainView from './views/RainView.vue'
import TempView from './views/TempView.vue'
import MaxMinView from './views/MaxMinView.vue'
import OstanView from './views/OstanView.vue'
import ProvincesView from './views/ProvincesView.vue'
import WarningsView from './views/WarningsView.vue'
import SettingsView from './views/SettingsView.vue'
import { PROVINCE_BY_ID } from './lib/provinces.js'
import { NAV_ITEMS } from './lib/nav.js'

const DEFAULT_TITLE = 'هواشناسی | آب‌وهوای استان‌های ایران'
const TITLES = Object.fromEntries(NAV_ITEMS.map((item) => [item.name, item.title]))
TITLES.home = 'هواشناسی | آب‌وهوای ایران'
TITLES.settings = 'تنظیمات'

// Hash-based history: GitHub Pages is static hosting, so deep links must not need server rewrites.
export const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/province/:id', name: 'province', component: ProvinceDetailView },
    { path: '/maps', name: 'maps', component: MapsView },
    { path: '/rain', name: 'rain', component: RainView },
    { path: '/temp', name: 'temp', component: TempView },
    { path: '/maxmin', name: 'maxmin', component: MaxMinView },
    { path: '/ostan', name: 'ostan', component: OstanView },
    { path: '/provinces', name: 'provinces', component: ProvincesView },
    { path: '/warnings', name: 'warnings', component: WarningsView },
    { path: '/settings', name: 'settings', component: SettingsView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

router.afterEach((to) => {
  if (typeof document === 'undefined') return
  if (to.name === 'province' && to.params.id) {
    const id = String(to.params.id)
    const province = PROVINCE_BY_ID[id]
    if (province) {
      document.title = `آب‌وهوای ${province.name} (${province.capital}) | هواشناسی ایران`
      return
    }
    if (id.startsWith('custom-')) {
      document.title = `آب‌وهوای مکان دلخواه | هواشناسی ایران`
      return
    }
    document.title = DEFAULT_TITLE
    return
  }
  document.title = TITLES[to.name] ? `${TITLES[to.name]} | هواشناسی ایران` : DEFAULT_TITLE
})
