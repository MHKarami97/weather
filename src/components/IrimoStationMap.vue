<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useIrimoStore } from '../stores/irimo.js'
import { CONDITION_COLORS } from '../lib/weather.js'
import { fa } from '../utils/format.js'

const props = defineProps({
  mode: { type: String, default: 'temp' }, // temp | phenomena | rain
})

const IRAN_BOUNDS = [[25.0, 44.0], [39.8, 63.4]]
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const MAX_ZOOM = 9
const BORDER_URLS = [
  `${import.meta.env.BASE_URL}geo/iran.geo.json`,
  'https://cdn.jsdelivr.net/gh/johan/world.geo.json@master/countries/IRN.geo.json',
]
const WORLD_RING = [[-85, -180], [-85, 180], [85, 180], [85, -180]]
const MASK_PANE = 'irimoIranMask'

/** Dims everything outside Iran's border so the neighbouring countries fade like the province map. */
class IranMask {
  #L
  #map
  #overlay = null

  constructor(L, map) {
    this.#L = L
    this.#map = map
  }

  async apply() {
    const geojson = await this.#loadBorder()
    if (!geojson) return
    const holes = this.#outerRings(geojson).map((ring) => this.#L.GeoJSON.coordsToLatLngs(ring, 0))
    if (holes.length === 0) return

    const pane = this.#map.createPane(MASK_PANE)
    pane.style.zIndex = 350
    pane.style.pointerEvents = 'none'

    this.#overlay = this.#L
      .polygon([WORLD_RING, ...holes], {
        pane: MASK_PANE,
        stroke: false,
        fillColor: this.#backgroundColor(),
        fillOpacity: 0.8,
        fillRule: 'evenodd',
        interactive: false,
      })
      .addTo(this.#map)

    this.#L
      .geoJSON(geojson, { pane: MASK_PANE, interactive: false, style: { color: '#2563eb', weight: 1.5, fill: false } })
      .addTo(this.#map)
  }

  refreshColor() {
    this.#overlay?.setStyle({ fillColor: this.#backgroundColor() })
  }

  async #loadBorder() {
    for (const url of BORDER_URLS) {
      try {
        const response = await fetch(url)
        if (response.ok) return await response.json()
      } catch {
        // try next url
      }
    }
    return null
  }

  #outerRings(geojson) {
    const geometries = geojson.type === 'FeatureCollection'
      ? geojson.features.map((feature) => feature.geometry)
      : [geojson.geometry ?? geojson]
    const rings = []
    for (const geometry of geometries) {
      if (geometry?.type === 'Polygon') rings.push(geometry.coordinates[0])
      if (geometry?.type === 'MultiPolygon') geometry.coordinates.forEach((polygon) => rings.push(polygon[0]))
    }
    return rings
  }

  #backgroundColor() {
    const color = getComputedStyle(document.body).backgroundColor
    return color && color !== 'rgba(0, 0, 0, 0)' ? color : '#ffffff'
  }
}

const store = useIrimoStore()
const container = ref(null)
const failed = ref(false)
const mapReady = ref(false)

let L = null
let map = null
let layer = null
let mask = null
let observer = null
let themeObserver = null
let initializing = false

const tempColor = (value) => {
  if (typeof value !== 'number') return '#94a3b8'
  if (value <= 0) return '#3b82f6'
  if (value < 5) return '#0ea5e9'
  if (value < 10) return '#14b8a6'
  if (value < 15) return '#22c55e'
  if (value < 20) return '#84cc16'
  if (value < 25) return '#eab308'
  if (value < 30) return '#f97316'
  if (value < 35) return '#ef4444'
  return '#b91c1c'
}

const TEMP_LEGEND = [
  { label: '≤ ۰°', color: '#3b82f6' },
  { label: '۰ تا ۵°', color: '#0ea5e9' },
  { label: '۵ تا ۱۰°', color: '#14b8a6' },
  { label: '۱۰ تا ۱۵°', color: '#22c55e' },
  { label: '۱۵ تا ۲۰°', color: '#84cc16' },
  { label: '۲۰ تا ۲۵°', color: '#eab308' },
  { label: '۲۵ تا ۳۰°', color: '#f97316' },
  { label: '۳۰ تا ۳۵°', color: '#ef4444' },
  { label: '≥ ۳۵°', color: '#b91c1c' },
]

const phenomenaLegend = computed(() => {
  const seen = new Map()
  for (const station of store.phenomenonStations) {
    const code = station.condition?.code
    if (!code || seen.has(code)) continue
    seen.set(code, {
      label: station.condition.label,
      color: CONDITION_COLORS[code] || '#94a3b8',
    })
  }
  return [...seen.values()].slice(0, 8)
})

const legend = computed(() => (props.mode === 'temp' ? TEMP_LEGEND : props.mode === 'rain' ? [] : phenomenaLegend.value))

const escaped = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])

function popupHtml(station) {
  const cond = station.condition
  const temp = typeof station.t === 'number' ? `${fa(station.t, 1)}°C` : '—'
  const minMax = [station.tMin, station.tMax].every((v) => typeof v === 'number')
    ? `${fa(station.tMin, 1)}° / ${fa(station.tMax, 1)}°`
    : '—'
  const rain = typeof station.rain24 === 'number' ? `${fa(station.rain24, 1)} mm` : '—'
  return `
    <div class="irimo-popup" dir="rtl">
      <strong>${escaped(station.name)}</strong>
      <span class="irimo-popup__province">${escaped(station.province)}${station.center ? ' · مرکز استان' : ''}</span>
      <div class="irimo-popup__row"><b>${temp}</b><span>${cond ? `${cond.icon} ${escaped(cond.label)}` : ''}</span></div>
      <div class="irimo-popup__row"><span>کمینه/بیشینه</span><span>${minMax}</span></div>
      <div class="irimo-popup__row"><span>بارش ۲۴ ساعته</span><span>${rain}</span></div>
    </div>
  `
}

function markerStyle(station) {
  if (props.mode === 'rain') {
    const amount = station.rain24 ?? 0
    return { radius: 5 + Math.min(14, Math.sqrt(amount) * 3), color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 0.75, weight: 1 }
  }
  if (props.mode === 'phenomena') {
    const color = CONDITION_COLORS[station.condition?.code] || '#94a3b8'
    return { radius: 7, color: '#0f172a', fillColor: color, fillOpacity: 0.9, weight: 1 }
  }
  return { radius: 6.5, color: '#0f172a', fillColor: tempColor(station.t), fillOpacity: 0.9, weight: 1 }
}

function render() {
  if (!map || !L) return
  layer.clearLayers()
  const stations = store.stations.filter(
    (station) =>
      Number.isFinite(station.lat) &&
      Number.isFinite(station.lon) &&
      (props.mode !== 'rain' || (station.rain24 ?? 0) > 0),
  )
  for (const station of stations) {
    const marker = L.circleMarker([station.lat, station.lon], markerStyle(station))
    marker.bindPopup(popupHtml(station), { closeButton: true, autoPanPadding: [24, 24] })
    marker.bindTooltip(
      `${station.name}${typeof station.t === 'number' ? ` · ${fa(station.t, 1)}°` : ''}`,
      { direction: 'top', offset: [0, -4] },
    )
    layer.addLayer(marker)
  }
  mapReady.value = stations.length > 0
}

async function initMap() {
  if (map || initializing || !container.value) return
  initializing = true
  try {
    const [leafletModule] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
    L = leafletModule.default ?? leafletModule
    map = L.map(container.value, { zoomSnap: 0.25, zoomDelta: 0.5, maxZoom: MAX_ZOOM, maxBoundsViscosity: 1 })
    L.tileLayer(TILE_URL, { attribution: '', maxZoom: MAX_ZOOM, className: 'wx-tiles' }).addTo(map)
    map.fitBounds(IRAN_BOUNDS, { animate: false })
    map.setMinZoom(map.getZoom())
    map.setMaxBounds(L.latLngBounds(IRAN_BOUNDS).pad(0.15))
    layer = L.layerGroup().addTo(map)
    mask = new IranMask(L, map)
    mask.apply()
    themeObserver = new MutationObserver(() => mask?.refreshColor())
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    render()
  } catch {
    failed.value = true
  } finally {
    initializing = false
  }
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect()
        initMap()
      }
    },
    { rootMargin: '200px' },
  )
  observer.observe(container.value)
  store.loadLatest()
})

watch(() => [props.mode, store.stations], render)
watch(
  () => props.mode,
  () => {
    render()
  },
)

onBeforeUnmount(() => {
  observer?.disconnect()
  themeObserver?.disconnect()
  if (map) {
    map.remove()
    map = null
    layer = null
    mask = null
  }
})
</script>

<template>
  <div class="irimo-map">
    <p v-if="failed" class="card empty-note">بارگذاری نقشه ممکن نشد. اتصال اینترنت را بررسی کنید.</p>
    <template v-else>
      <div v-show="!failed" ref="container" class="irimo-map__canvas card" role="application" :aria-label="mode === 'phenomena' ? 'نقشه پدیده‌های جوی ایران' : 'نقشه ایستگاه‌های هواشناسی ایران'"></div>
      <div v-if="!store.latest && store.latestStatus !== 'error'" class="irimo-map__loading card">در حال دریافت داده‌های ایستگاه‌ها…</div>
      <div v-else-if="!mapReady && store.latest" class="irimo-map__loading card">برای این نمایش داده‌ای موجود نیست.</div>
      <div v-if="legend.length" class="irimo-map__meta">
        <ul class="irimo-map__legend" aria-label="راهنمای نقشه">
          <li v-for="item in legend" :key="item.label">
            <span class="irimo-map__dot" :style="{ background: item.color }"></span>
            <span>{{ item.label }}</span>
          </li>
        </ul>
      </div>
    </template>
  </div>
</template>

<style scoped>
.irimo-map__canvas {
  width: 100%;
  aspect-ratio: 4 / 3;
  min-height: 340px;
  max-height: 78vh;
  padding: 0;
  overflow: hidden;
  direction: ltr;
}
@media (min-width: 900px) {
  .irimo-map__canvas { aspect-ratio: 16 / 10; }
}
.irimo-map__loading { margin-top: 10px; padding: 14px; text-align: center; color: var(--text-muted); font-size: 0.85rem; }
.irimo-map__meta {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 10px;
}
.irimo-map__legend {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin: 0;
  padding: 0;
  font-size: 0.72rem;
  color: var(--text-muted);
}
.irimo-map__legend li { display: inline-flex; align-items: center; gap: 5px; }
.irimo-map__dot { width: 10px; height: 10px; border-radius: 999px; display: inline-block; }
</style>

<style>
.irimo-popup { display: flex; flex-direction: column; gap: 4px; min-width: 150px; font-family: 'Vazirmatn', system-ui, sans-serif; }
.irimo-popup strong { font-size: 0.92rem; }
.irimo-popup__province { font-size: 0.72rem; color: #64748b; }
.irimo-popup__row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 0.78rem; }
.irimo-popup__row b { font-size: 1rem; }
[data-theme='dark'] .wx-tiles { filter: invert(1) hue-rotate(180deg) brightness(0.9) contrast(0.9) saturate(0.7); }
[data-theme='dark'] .irimo-map__canvas.leaflet-container { background: #0b1220; }
[data-theme='dark'] .leaflet-control-attribution { background: rgba(15, 23, 42, 0.7); color: #94a3b8; }
.leaflet-tooltip,
.leaflet-popup-content,
.leaflet-control-attribution {
  font-family: 'Vazirmatn', system-ui, sans-serif !important;
}
.leaflet-tooltip { direction: rtl; }
</style>
