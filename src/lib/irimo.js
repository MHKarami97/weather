/**
 * Helpers مشترک داده‌های سازمان هواشناسی (IRIMO).
 * هم اسکریپت‌های Node و هم فرانت‌اند از این فایل استفاده می‌کنند.
 */

export const IRIMO_API_BASE = 'https://webapp.irimo.ir/metapi/'
export const IRIMO_SITE = 'https://webapp.irimo.ir'
export const IRIMO_WARNINGS_URL =
  'https://www.irimo.ir/far/wd/592-هشدارهای-هواشناسی.html'

/** کد ایستگاه مرکز هر استان در IRIMO (wmo_code). */
export const IRIMO_PROVINCE_STATIONS = Object.freeze({
  'east-azerbaijan': { code: '40706', station: 'تبریز', lat: 38.08, lon: 46.28 },
  'west-azerbaijan': { code: '40712', station: 'ارومیه', lat: 37.55, lon: 45.08 },
  ardabil: { code: '40708', station: 'اردبیل', lat: 38.25, lon: 48.3 },
  isfahan: { code: '40800', station: 'اصفهان', lat: 32.62, lon: 51.67 },
  alborz: { code: '40752', station: 'کرج', lat: 35.83, lon: 50.99 },
  ilam: { code: '40780', station: 'ایلام', lat: 33.58, lon: 46.4 },
  bushehr: { code: '40857', station: 'بوشهر', lat: 28.9, lon: 50.82 },
  tehran: { code: '40754', station: 'تهران مهرآباد', lat: 35.69, lon: 51.31 },
  chaharmahal: { code: '40798', station: 'شهرکرد', lat: 32.33, lon: 50.86 },
  khuzestan: { code: '40811', station: 'اهواز', lat: 31.33, lon: 48.67 },
  'south-khorasan': { code: '40809', station: 'بیرجند', lat: 32.9, lon: 59.25 },
  'razavi-khorasan': { code: '40745', station: 'مشهد', lat: 36.27, lon: 59.62 },
  'north-khorasan': { code: '40723', station: 'بجنورد', lat: 37.47, lon: 57.33 },
  zanjan: { code: '40729', station: 'زنجان', lat: 36.66, lon: 48.52 },
  semnan: { code: '40757', station: 'سمنان', lat: 35.58, lon: 53.42 },
  'sistan-baluchestan': { code: '40856', station: 'زاهدان', lat: 29.48, lon: 60.9 },
  fars: { code: '40848', station: 'شیراز', lat: 29.54, lon: 52.59 },
  qazvin: { code: '40731', station: 'قزوین', lat: 36.25, lon: 50.05 },
  qom: { code: '40770', station: 'قم', lat: 34.71, lon: 50.85 },
  kurdistan: { code: '40747', station: 'سنندج', lat: 35.33, lon: 47.0 },
  kerman: { code: '40841', station: 'کرمان', lat: 30.27, lon: 57.05 },
  kermanshah: { code: '40766', station: 'کرمانشاه', lat: 34.35, lon: 47.15 },
  kohgiluyeh: { code: '40836', station: 'یاسوج', lat: 30.7, lon: 51.55 },
  golestan: { code: '40738', station: 'گرگان', lat: 36.85, lon: 54.43 },
  gilan: { code: '40719', station: 'رشت', lat: 37.25, lon: 49.6 },
  lorestan: { code: '40782', station: 'خرم‌آباد', lat: 33.43, lon: 48.28 },
  mazandaran: { code: '40759', station: 'ساری', lat: 36.55, lon: 53.1 },
  markazi: { code: '40769', station: 'اراک', lat: 34.08, lon: 49.75 },
  hormozgan: { code: '40875', station: 'بندرعباس', lat: 27.21, lon: 56.37 },
  hamadan: { code: '40768', station: 'همدان', lat: 34.87, lon: 48.53 },
  yazd: { code: '40821', station: 'یزد', lat: 31.9, lon: 54.28 },
})

const normalizeName = (value) =>
  String(value ?? '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200f\u200e]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** نگاشت نام استان در IRIMO به شناسه‌ی استان در این اپ. */
export const IRIMO_PROVINCE_NAMES = Object.freeze({
  [normalizeName('آذربایجان شرقی')]: 'east-azerbaijan',
  [normalizeName('آذربایجان غربی')]: 'west-azerbaijan',
  [normalizeName('اردبیل')]: 'ardabil',
  [normalizeName('اصفهان')]: 'isfahan',
  [normalizeName('البرز')]: 'alborz',
  [normalizeName('ایلام')]: 'ilam',
  [normalizeName('بوشهر')]: 'bushehr',
  [normalizeName('تهران')]: 'tehran',
  [normalizeName('چهارمحال و بختیاری')]: 'chaharmahal',
  [normalizeName('چهارمحال بختیاری')]: 'chaharmahal',
  [normalizeName('خوزستان')]: 'khuzestan',
  [normalizeName('خراسان جنوبی')]: 'south-khorasan',
  [normalizeName('خراسان رضوی')]: 'razavi-khorasan',
  [normalizeName('خراسان شمالی')]: 'north-khorasan',
  [normalizeName('زنجان')]: 'zanjan',
  [normalizeName('سمنان')]: 'semnan',
  [normalizeName('سیستان و بلوچستان')]: 'sistan-baluchestan',
  [normalizeName('فارس')]: 'fars',
  [normalizeName('قزوین')]: 'qazvin',
  [normalizeName('قم')]: 'qom',
  [normalizeName('کردستان')]: 'kurdistan',
  [normalizeName('کرمان')]: 'kerman',
  [normalizeName('کرمانشاه')]: 'kermanshah',
  [normalizeName('کهگیلویه و بویراحمد')]: 'kohgiluyeh',
  [normalizeName('گلستان')]: 'golestan',
  [normalizeName('گیلان')]: 'gilan',
  [normalizeName('لرستان')]: 'lorestan',
  [normalizeName('مازندران')]: 'mazandaran',
  [normalizeName('مرکزی')]: 'markazi',
  [normalizeName('هرمزگان')]: 'hormozgan',
  [normalizeName('همدان')]: 'hamadan',
  [normalizeName('یزد')]: 'yazd',
})

export const provinceIdFromIrimoName = (name) => IRIMO_PROVINCE_NAMES[normalizeName(name)] ?? null

export { normalizeName as normalizeIrimoName }

const WEATHER_TEXT = Object.freeze({
  1: 'صاف',
  2: 'کمی ابری',
  3: 'قسمتی ابری',
  4: 'نیمه ابری',
  5: 'ابری',
  6: 'بتدریج ابری',
  7: 'رشد ابر در ارتفاعات',
  8: 'کاهش ابر',
  9: 'افزایش ابر',
  10: 'کاهش دما',
  11: 'افزایش دما',
  12: 'کاهش باد',
  13: 'افزایش باد',
  14: 'رعد و برق',
  15: 'رگبار با رعد و برق',
  16: 'رعد و برق با بارش',
  17: 'وزش باد',
  18: 'باد و گرد و خاک',
  19: 'وزش باد شدید',
  20: 'غبارآلود',
  21: 'غبار محلی',
  22: 'غبار صبحگاهی',
  23: 'مه‌آلود',
  24: 'مه رقیق',
  25: 'مه غلیظ',
  26: 'بارش پراکنده',
  27: 'بارش پراکنده',
  28: 'ابری با احتمال بارش',
  29: 'بارش خفیف باران',
  30: 'رگبار باران',
  31: 'بارش باران',
  32: 'بارش باران و برف',
  33: 'رگبار برف',
  34: 'بارش برف',
  35: 'تگرگ',
  36: 'کولاک برف',
  37: 'توفان و گرد و خاک',
  38: 'دریا آرام',
  39: 'دریا مواج',
  40: 'هوا آلوده',
  41: 'افزایش رطوبت و شرجی',
  42: 'گرد و خاک',
  43: 'باران ریزه',
  44: 'باران یخ‌زن',
  45: 'بارش پراکنده باران',
  46: 'بارش پراکنده برف',
  47: 'بتدریج کاهش ابر',
  48: 'بدون بارش',
  49: 'دود آلود',
  50: 'غبارآلود همراه با وزش باد',
  51: 'کاهش زیاد دما',
  52: 'افزایش زیاد دما',
  53: 'هوا ناسالم',
})

export const irimoWeatherText = (code) => WEATHER_TEXT[Number(code)] ?? ''

const condition = (code, label, icon) => ({ code, label, icon })

/** کد وضعیت IRIMO را به وضعیت مشترک اپ تبدیل می‌کند. */
export function irimoCondition(code, isDay = true) {
  const c = Number(code)
  const text = irimoWeatherText(c)
  const day = isDay !== false
  if (!Number.isFinite(c)) return condition(day ? 'clear-day' : 'clear-night', '—', day ? '☀️' : '🌙')
  if (c === 1) return condition(day ? 'clear-day' : 'clear-night', text || 'صاف', day ? '☀️' : '🌙')
  if (c === 2 || c === 3) return condition(day ? 'partly-day' : 'partly-night', text, '🌤️')
  if (c === 4 || c === 5 || c === 6 || c === 7 || c === 8 || c === 9 || c === 47)
    return condition(c >= 5 ? 'cloudy' : 'partly-day', text || 'ابری', c >= 5 ? '☁️' : '⛅')
  if (c === 14 || c === 15 || c === 16) return condition('storm', text || 'رعد و برق', '⛈️')
  if (c === 17 || c === 18 || c === 19) return condition('wind', text || 'وزش باد', '💨')
  if (c === 20 || c === 21 || c === 22 || c === 42 || c === 50)
    return condition('dust', text || 'گرد و خاک', '🌫️')
  if (c === 23 || c === 24 || c === 25) return condition('fog', text || 'مه‌آلود', '🌫️')
  if (c === 26 || c === 27 || c === 28 || c === 29 || c === 30 || c === 31 || c === 43 || c === 45)
    return condition(c === 30 || c === 31 ? 'rain' : 'drizzle', text || 'باران', '🌧️')
  if (c === 32 || c === 33 || c === 34 || c === 36 || c === 46)
    return condition('snow', text || 'برف', '🌨️')
  if (c === 35) return condition('sleet', text || 'تگرگ', '🌨️')
  if (c === 37) return condition('storm', text || 'توفان', '🌪️')
  if (c === 39) return condition('storm', text || 'دریا مواج', '🌊')
  if (c === 40 || c === 49 || c === 53) return condition('dust', text || 'هوا آلوده', '😷')
  if (c === 41) return condition('cloudy', text || 'شرجی', '💧')
  if (c === 48) return condition(day ? 'clear-day' : 'clear-night', text || 'بدون بارش', day ? '☀️' : '🌙')
  return condition(day ? 'partly-day' : 'partly-night', text || '—', '🌤️')
}

/** دسته‌بندی متن پیش‌بینی (forecast.php) به وضعیت مشترک. */
export function conditionFromIrimoText(text, isDay = true) {
  const value = String(text ?? '')
  const day = isDay !== false
  if (!value.trim()) return condition(day ? 'clear-day' : 'clear-night', '—', day ? '☀️' : '🌙')
  if (value.includes('برف') || value.includes('کولاک')) return condition('snow', 'بارش برف', '🌨️')
  if (value.includes('تگرگ')) return condition('sleet', 'تگرگ', '🌨️')
  if (value.includes('رعد') || value.includes('توفان')) return condition('storm', 'رعد و برق', '⛈️')
  if (value.includes('باران یخ')) return condition('sleet', 'باران یخ‌زده', '🌧️')
  if (value.includes('باران') || value.includes('رگبار') || value.includes('بارش'))
    return condition(value.includes('شدید') ? 'heavy-rain' : 'rain', value.trim(), '🌧️')
  if (value.includes('مه')) return condition('fog', 'مه‌آلود', '🌫️')
  if (value.includes('غبار') || value.includes('گرد') || value.includes('دود'))
    return condition('dust', 'گرد و خاک', '🌫️')
  if (value.includes('صاف') || value.includes('آفتاب'))
    return condition(day ? 'clear-day' : 'clear-night', value.trim() || 'صاف', day ? '☀️' : '🌙')
  if (value.includes('ابری') || value.includes('ابر'))
    return condition(value.includes('نیمه') || value.includes('قسمتی') ? 'partly-day' : 'cloudy', value.trim(), '☁️')
  if (value.includes('باد')) return condition('wind', 'وزش باد', '💨')
  return condition(day ? 'partly-day' : 'partly-night', value.trim() || '—', '🌤️')
}

export const WARNING_LEVELS = Object.freeze({
  yellow: { id: 'yellow', label: 'زرد', color: '#eab308', description: 'آگاهی و احتیاط' },
  orange: { id: 'orange', label: 'نارنجی', color: '#f97316', description: 'آماده‌باش' },
  red: { id: 'red', label: 'قرمز', color: '#ef4444', description: 'اقدام فوری' },
  unknown: { id: 'unknown', label: 'نامشخص', color: '#94a3b8', description: '' },
})

export const WARNING_CATEGORIES = Object.freeze({
  weather: { id: 'weather', label: 'هواشناسی', icon: '🌦️' },
  sea: { id: 'sea', label: 'دریایی', icon: '🌊' },
  agriculture: { id: 'agriculture', label: 'کشاورزی', icon: '🌱' },
  pollution: { id: 'pollution', label: 'آلودگی', icon: '😷' },
  other: { id: 'other', label: 'سایر', icon: '⚠️' },
})

export function warningLevel(title) {
  const value = String(title ?? '')
  if (value.includes('قرمز')) return WARNING_LEVELS.red
  if (value.includes('نارنجی')) return WARNING_LEVELS.orange
  if (value.includes('زرد')) return WARNING_LEVELS.yellow
  return WARNING_LEVELS.unknown
}

export function warningCategory(title) {
  const value = String(title ?? '')
  if (value.includes('دریایی')) return WARNING_CATEGORIES.sea
  if (value.includes('کشاورزی')) return WARNING_CATEGORIES.agriculture
  if (value.includes('آلودگی')) return WARNING_CATEGORIES.pollution
  if (value.includes('هواشناسی')) return WARNING_CATEGORIES.weather
  return WARNING_CATEGORIES.other
}

const toLatinDigits = (value) =>
  String(value ?? '')
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))

export { toLatinDigits }

/** کلید عددی تاریخ شمسی به شکل YYYYMMDD. */
export function parseJalaliKey(value) {
  const text = toLatinDigits(value)
  const match = text.match(/(1[34]\d{2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})/)
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null
  return y * 10000 + m * 100 + d
}

const jalaliFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian', {
  timeZone: 'Asia/Tehran',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
})

let jalaliKeyCache = { hour: -1, key: null }

export function currentJalaliKey(now = Date.now()) {
  const hour = Math.floor(now / 3_600_000)
  if (jalaliKeyCache.hour === hour) return jalaliKeyCache.key
  let key = null
  try {
    const parts = Object.fromEntries(
      jalaliFormatter.formatToParts(new Date(now)).map((part) => [part.type, part.value]),
    )
    const y = Number(toLatinDigits(parts.year))
    const m = Number(toLatinDigits(parts.month))
    const d = Number(toLatinDigits(parts.day))
    if (y && m && d) key = y * 10000 + m * 100 + d
  } catch {
    // ignore: fall through
  }
  jalaliKeyCache = { hour, key }
  return key
}

const field = (text, label) => {
  const match = text.match(new RegExp(`${label}(?:\\s+[^:\\n]{1,14})?\\s*[:：]\\s*([^\\n]+)`))
  return match ? match[1].trim() : ''
}

/** استخراج فیلدهای ساختاریافته از متن هشدار. */
export function parseWarningBody(body) {
  const text = String(body ?? '')
  return {
    description: field(text, 'توصیف سامانه'),
    start: field(text, 'زمان شروع'),
    end: field(text, 'زمان پایان'),
    hazard: field(text, 'نوع مخاطره'),
    area: field(text, 'منطقه اثر'),
    impact: field(text, 'اثر مخاطره'),
    advice: field(text, 'توصیه'),
  }
}

export function isWarningActive(item, now = Date.now()) {
  const today = currentJalaliKey(now)
  if (!today) return false
  const fields = item.fields ?? {}
  const start = parseJalaliKey(item.start ?? fields.start)
  const end = parseJalaliKey(item.end ?? fields.end)
  if (start && end) return today >= start && today <= end
  if (end) return today <= end
  if (start) return today >= start && today <= start + 3
  const published = parseJalaliKey(item.publishedAt)
  return published ? today <= published + 2 : false
}

export const warningSearchText = (item) =>
  [item.title, item.body, item.categoryLabel, item.province, item.fields?.area, item.fields?.hazard]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
