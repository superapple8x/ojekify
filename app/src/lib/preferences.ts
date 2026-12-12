import type { SelectedPlace, ServiceId } from '../api/types'
import { SERVICES } from '../api/providers'
import { ZONES_BY_ID } from '../api/zones'

export interface Preferences {
  name: string
  faculty: string
  home: SelectedPlace | null
  instructions: string
  cashless: boolean
  service: Exclude<ServiceId, 'print'>
  favoriteServices: ServiceId[]
}

const key = 'pilihjek-preferences'
export const defaultPreferences: Preferences = {
  name: '',
  faculty: '',
  home: null,
  instructions: '',
  cashless: false,
  service: 'ride',
  favoriteServices: [],
}

export function readPreferences(): Preferences {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      !data ||
      !SERVICES.some((s) => s.id === data.service && s.id !== 'print') ||
      !Array.isArray(data.favoriteServices) ||
      ![data.name, data.faculty, data.instructions].every((v) => typeof v === 'string') ||
      (data.home &&
        (!ZONES_BY_ID[data.home.zoneId] ||
          !Number.isFinite(data.home.lat) ||
          !Number.isFinite(data.home.lng)))
    )
      return defaultPreferences
    return { ...defaultPreferences, ...data }
  } catch {
    return defaultPreferences
  }
}

export const draftKey = 'pilihjek-comparison-v2'
export function savePreferences(prefs: Preferences) {
  const previous = readPreferences()
  localStorage.setItem(key, JSON.stringify(prefs))
  // Keep the active route when editing profile details. Only reset a draft
  // when its defaults changed.
  if (
    previous.service !== prefs.service ||
    previous.cashless !== prefs.cashless ||
    JSON.stringify(previous.home) !== JSON.stringify(prefs.home)
  )
    sessionStorage.removeItem(draftKey)
}
