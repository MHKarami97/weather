export const NAV_ITEMS = [
  {
    id: 'home',
    name: 'home',
    label: 'خانه',
    title: 'خانه',
    icon: 'M3 10.7 12 3l9 7.7V20a1 1 0 0 1-1 1h-5.2v-6.5H9.2V21H4a1 1 0 0 1-1-1Z',
    bottom: true,
  },
  {
    id: 'maps',
    name: 'maps',
    label: 'نقشه‌ها',
    title: 'نقشه‌های آب‌وهوا',
    icon: 'M3 6.2 9 3l6 3 6-3v14.8L15 21l-6-3-6 3Zm6-3.2v15M15 6v15',
    bottom: true,
  },
  {
    id: 'rain',
    name: 'rain',
    label: 'بارش',
    title: 'گزارش بارش',
    icon: 'M7 15.5a4 4 0 1 1 .7-7.94A5.2 5.2 0 0 1 17.5 8a3.5 3.5 0 0 1 .5 7H7Zm2 3-.8 2M12 18.5l-.8 2M17 18.5l-.8 2',
    bottom: true,
  },
  {
    id: 'warnings',
    name: 'warnings',
    label: 'هشدارها',
    title: 'هشدارهای هواشناسی',
    icon: 'M12 3 2.8 20h18.4L12 3Zm0 5.5v6M12 17.2v.3',
    bottom: true,
  },
  {
    id: 'temp',
    name: 'temp',
    label: 'دما',
    title: 'دمای ایستگاه‌ها',
    icon: 'M10 13.6V5a2 2 0 1 1 4 0v8.6a4 4 0 1 1-4 0ZM12 8v6.5',
  },
  {
    id: 'maxmin',
    name: 'maxmin',
    label: 'بیشینه/کمینه',
    title: 'بیشینه و کمینه دما',
    icon: 'M8 4v14.5M8 4 5 7.2M8 4l3 3.2M16 20V5.5M16 20l-3-3.2M16 20l3-3.2',
  },
  {
    id: 'ostan',
    name: 'ostan',
    label: 'خلاصه استان‌ها',
    title: 'خلاصه استان‌ها',
    icon: 'M4 20V8l8-4 8 4v12M8 20v-6h8v6M8 10h.01M12 10h.01M16 10h.01',
  },
  {
    id: 'provinces',
    name: 'provinces',
    label: 'همه استان‌ها',
    title: 'همه استان‌ها',
    icon: 'M4 4h7v7H4Zm9 0h7v7h-7ZM4 13h7v7H4Zm9 0h7v7h-7Z',
  },
]

export const BOTTOM_ITEMS = NAV_ITEMS.filter((item) => item.bottom)

export const FALLBACK_ROUTES = {
  rain: '/rain',
  temp: '/temp',
  maxmin: '/maxmin',
  ostan: '/ostan',
  provinces: '/provinces',
  settings: '/settings',
  warnings: '/warnings',
  maps: '/maps',
  home: '/',
}
