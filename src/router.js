import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import ProvinceDetailView from './views/ProvinceDetailView.vue'
import { PROVINCE_BY_ID } from './lib/provinces.js'

const DEFAULT_TITLE = 'هواشناسی | آب‌وهوای استان‌های ایران'

// Hash-based history: GitHub Pages is static hosting, so deep links must not need server rewrites.
export const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/province/:id', name: 'province', component: ProvinceDetailView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, savedPosition) {
    return savedPosition || { top: 0 }
  },
})

router.afterEach((to) => {
  if (typeof document === 'undefined') return
  if (to.name === 'province' && to.params.id) {
    const province = PROVINCE_BY_ID[String(to.params.id)]
    document.title = province
      ? `آب‌وهوای ${province.name} (${province.capital}) | هواشناسی ایران`
      : DEFAULT_TITLE
    return
  }
  document.title = DEFAULT_TITLE
})
