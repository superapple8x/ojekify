import { useMemo, useSyncExternalStore } from 'react'
import { pushAppToast } from './useAppToasts'

const key = 'pilihjek-favorites'
function subscribe(refresh: () => void) {
  window.addEventListener(key, refresh)
  window.addEventListener('storage', refresh)
  return () => {
    window.removeEventListener(key, refresh)
    window.removeEventListener('storage', refresh)
  }
}
function snapshot() {
  try {
    return localStorage.getItem(key) || '[]'
  } catch {
    return '[]'
  }
}
function parse(raw: string): string[] {
  try {
    const data = JSON.parse(raw)
    return Array.isArray(data) ? data.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}
export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, snapshot)
  return useMemo(() => parse(raw), [raw])
}

export function toggleFavorite(id: string) {
  const ids = parse(snapshot())
  try {
    localStorage.setItem(
      key,
      JSON.stringify(ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]),
    )
    window.dispatchEvent(new Event(key))
  } catch {
    pushAppToast({ icon: '⚠️', title: 'Favorit gagal disimpan', body: 'Periksa penyimpanan perangkat.' })
  }
}
