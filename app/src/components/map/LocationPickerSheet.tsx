import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CAMPUS_CENTER, ZONES, ZONES_BY_ID } from '../../api/zones'
import type { PlaceSource, SelectedPlace } from '../../api/types'
import { Button, Chip, Modal } from '../../components'
import { MAX_SNAP_METERS, nearestZone } from '../../lib/geo'
import {
  reverseGeocode,
  searchPlacesWithStatus,
  type GeocodeResult,
  type SearchStatus,
} from '../../lib/geocode'
import { useSavedPlaces } from '../../hooks/useSavedPlaces'
import { MapCanvas } from './MapCanvas'
import { readPreferences } from '../../lib/preferences'
import { LocateFixed, Search } from 'lucide-react'

const recentKey = 'pilihjek-recent-places'
function recentPlaces(): SelectedPlace[] {
  try {
    const data = JSON.parse(sessionStorage.getItem(recentKey) || '[]')
    return data.filter(
      (p: SelectedPlace) => ZONES_BY_ID[p.zoneId] && Number.isFinite(p.lat) && Number.isFinite(p.lng),
    )
  } catch {
    return []
  }
}

const aliases: Record<string, string> = {
  'fak-teknik': 'ft fatek',
  'fak-ekonomi': 'fe fekon',
  perpustakaan: 'perpus library',
  'kampus-utama': 'unsri indralaya',
  'asrama-putih': 'asrama putih dorm',
}

export interface LocationPickerSheetProps {
  open: boolean
  onClose: () => void
  value: SelectedPlace | null
  onChange: (place: SelectedPlace) => void
  title?: string
}

export function LocationPickerSheet({
  open,
  onClose,
  value,
  onChange,
  title = 'Pilih lokasi',
}: LocationPickerSheetProps) {
  const { places } = useSavedPlaces()
  const [recent, setRecent] = useState(recentPlaces)
  const [home] = useState(() => readPreferences().home)
  const preview = useRef<HTMLDivElement>(null)
  const gpsGeneration = useRef(0)
  const stopGps = useCallback(() => {
    gpsGeneration.current++
    setGpsState('idle')
    setGpsHint(null)
  }, [])

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GeocodeResult[]>([])
  const [searching, setSearching] = useState(false)
  const [searchOffline, setSearchOffline] = useState(false)
  const [marker, setMarker] = useState<{ lat: number; lng: number } | null>(
    value ? { lat: value.lat, lng: value.lng } : null,
  )
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(
    value ? { lat: value.lat, lng: value.lng } : CAMPUS_CENTER,
  )
  const [pending, setPending] = useState<GeocodeResult | null>(null)
  const [pendingSource, setPendingSource] = useState<PlaceSource>('pin')
  const [reverseDetail, setReverseDetail] = useState<string | undefined>(value?.detail)
  const [reverseLoading, setReverseLoading] = useState(false)
  const [gpsState, setGpsState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [gpsHint, setGpsHint] = useState<string | null>(null)

  const searchAbortRef = useRef<AbortController | null>(null)
  const reverseAbortRef = useRef<AbortController | null>(null)
  const reverseTimerRef = useRef<number | null>(null)
  // Generation counter: only the latest search fetch may write results.
  // Superseded (aborted) fetches return early so the spinner can't stick.
  const searchSeqRef = useRef(0)
  // Latest-position ref for search bias: the debounced search reads bias at
  // fire time so dragging the pin doesn't refetch the same query (which hid
  // results behind "Mencari…" and wasted Photon quota).
  const biasRef = useRef<{ lat: number; lng: number }>(CAMPUS_CENTER)
  useEffect(() => {
    biasRef.current = marker ?? mapCenter
  })

  // Cancels any pending debounced reverse (timer + in-flight fetch).
  // Declared before effects below that call it on open/value sync.
  const cancelReverse = useCallback(() => {
    if (reverseTimerRef.current) window.clearTimeout(reverseTimerRef.current)
    reverseTimerRef.current = null
    reverseAbortRef.current?.abort()
    reverseAbortRef.current = null
    setReverseLoading(false)
  }, [])

  // Latest-source ref: scheduleReverse fires 500ms after scheduling, so it
  // must read the source at fire time (not schedule time) to decide whether
  // a fresh reverse hit may overwrite an explicit search/zone/saved pick.
  // Mirrored from state every render; event handlers also set it
  // synchronously alongside setPendingSource for same-tick correctness.
  const pendingSourceRef = useRef<PlaceSource>('pin')
  useEffect(() => {
    pendingSourceRef.current = pendingSource
  })

  // Sync from value when sheet opens / value changes externally
  useEffect(() => {
    if (!open) return
    cancelReverse()
    if (value) {
      pendingSourceRef.current = value.source
      setMarker({ lat: value.lat, lng: value.lng })
      setMapCenter({ lat: value.lat, lng: value.lng })
      setPending({ label: value.label, detail: value.detail, lat: value.lat, lng: value.lng })
      setPendingSource(value.source)
      setReverseDetail(value.detail)
    } else {
      pendingSourceRef.current = 'pin'
      setMarker(null)
      setMapCenter(CAMPUS_CENTER)
      setPending(null)
      setReverseDetail(undefined)
      setPendingSource('pin')
    }
    setQuery('')
    setResults([])
    setSearching(false)
    setSearchOffline(false)
    // Invalidate any in-flight search from before open — it must not write.
    searchSeqRef.current++
    setGpsState('idle')
    setGpsHint(null)
  }, [open, value, cancelReverse])

  // Debounced search ~300ms + AbortController. Deps [query] only — bias is
  // read from biasRef at fire time so pin drags don't refetch the same query.
  // Only the latest fetch (by generation counter) may write state, so an
  // aborted/superseded fetch can never leave the spinner stuck on "Mencari…".
  useEffect(() => {
    const q = query.trim()
    if (!q) {
      setResults([])
      setSearching(false)
      setSearchOffline(false)
      searchAbortRef.current?.abort()
      return
    }

    const local = ZONES.filter((z) =>
      `${z.name} ${aliases[z.id] ?? ''}`.toLowerCase().includes(q.toLowerCase()),
    ).map((z) => ({ lat: z.lat, lng: z.lng, label: z.name, detail: 'Zona PilihJek · Indralaya' }))
    setResults(local)
    setSearching(true)
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      const seq = ++searchSeqRef.current
      searchAbortRef.current?.abort()
      searchAbortRef.current = controller
      const { lat, lng } = biasRef.current
      // searchPlacesWithStatus never rejects — aborts resolve to [] — so a
      // plain generation check suffices; no try/finally needed.
      const status: SearchStatus = await searchPlacesWithStatus(q, {
        signal: controller.signal,
        limit: 6,
        lat,
        lng,
      })
      // Superseded by a newer keystroke's fetch — it owns the state.
      if (controller.signal.aborted || searchSeqRef.current !== seq) return
      setResults([...local, ...status.results.filter((hit) => !local.some((z) => z.label === hit.label))])
      setSearchOffline(status.offline)
      setSearching(false)
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
    // bias via biasRef on purpose — pin moves must not refetch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  // Debounced reverse geocode ~500ms when marker moves.
  // Stable identity: reads pendingSourceRef at fire time, so pin moves never
  // resurrect a stale closure over a previous source.
  const scheduleReverse = useCallback(
    (pos: { lat: number; lng: number }) => {
      cancelReverse()
      setReverseLoading(true)
      reverseTimerRef.current = window.setTimeout(async () => {
        const controller = new AbortController()
        reverseAbortRef.current = controller
        const hit = await reverseGeocode(pos.lat, pos.lng, { signal: controller.signal })
        if (controller.signal.aborted) return
        if (hit) {
          setReverseDetail(hit.detail ?? hit.label)
          // keep pending label if source was pin/gps but update detail
          setPending((prev) => {
            if (!prev) return hit
            // if pending source is search/zone/saved, keep it until explicit change
            const src = pendingSourceRef.current
            if (src === 'search' || src === 'zone' || src === 'saved') {
              return prev
            }
            return hit
          })
        } else {
          setReverseDetail(undefined)
        }
        setReverseLoading(false)
      }, 500)
    },
    [cancelReverse],
  )

  useEffect(() => {
    return () => {
      stopGps()
      if (reverseTimerRef.current) window.clearTimeout(reverseTimerRef.current)
      searchAbortRef.current?.abort()
      reverseAbortRef.current?.abort()
    }
  }, [stopGps])

  // A pin move invalidates both the previous address and any pending GPS fix.
  const handleMarkerChange = useCallback(
    (pos: { lat: number; lng: number }) => {
      stopGps()
      pendingSourceRef.current = 'pin'
      setMarker(pos)
      setMapCenter(pos)
      setPendingSource('pin')
      setPending(null)
      setReverseDetail(undefined)
      scheduleReverse(pos)
    },
    [scheduleReverse, stopGps],
  )

  const handleSelectSearch = useCallback(
    (hit: GeocodeResult) => {
      stopGps()
      // Explicit pick wins — drop any in-flight reverse from a prior pin move
      // so it can't overwrite this selection's label/detail.
      cancelReverse()
      pendingSourceRef.current = 'search'
      setMarker({ lat: hit.lat, lng: hit.lng })
      setMapCenter({ lat: hit.lat, lng: hit.lng })
      setPending(hit)
      setPendingSource('search')
      setReverseDetail(hit.detail)
      setQuery('')
      setResults([])
    },
    [cancelReverse, stopGps],
  )

  const handleQuickPick = useCallback(
    (zoneId: string) => {
      stopGps()
      const zone = ZONES_BY_ID[zoneId]
      if (!zone) return
      cancelReverse()
      pendingSourceRef.current = 'zone'
      const pos = { lat: zone.lat, lng: zone.lng }
      setMarker(pos)
      setMapCenter(pos)
      setPending({
        label: zone.name,
        detail: zone.area === 'kampus' ? 'Dalam Kampus' : 'Luar Kampus',
        lat: zone.lat,
        lng: zone.lng,
      })
      setPendingSource('zone')
      setReverseDetail(zone.area === 'kampus' ? 'Dalam Kampus, Indralaya' : 'Luar Kampus, Indralaya')
    },
    [cancelReverse, stopGps],
  )

  const handleSavedPick = useCallback(
    (savedId: string) => {
      stopGps()
      const saved = places.find((p) => p.id === savedId)
      if (!saved) return
      cancelReverse()
      pendingSourceRef.current = 'saved'
      const zone = ZONES_BY_ID[saved.zoneId]
      const pos =
        typeof saved.lat === 'number' && typeof saved.lng === 'number'
          ? { lat: saved.lat, lng: saved.lng }
          : zone
            ? { lat: zone.lat, lng: zone.lng }
            : CAMPUS_CENTER
      setMarker(pos)
      setMapCenter(pos)
      setPending({ label: saved.label, detail: saved.detail ?? zone?.name, lat: pos.lat, lng: pos.lng })
      setPendingSource('saved')
      setReverseDetail(saved.detail ?? zone?.name)
    },
    [places, cancelReverse, stopGps],
  )

  const handleGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsState('error')
      setGpsHint('Geolocation tidak didukung di browser ini.')
      return
    }
    setGpsState('loading')
    const generation = ++gpsGeneration.current
    setGpsHint(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (generation !== gpsGeneration.current) return
        setGpsHint(
          `Akurasi GPS ±${Math.round(pos.coords.accuracy)} m${pos.coords.accuracy > 50 ? ' · Sesuaikan pin jika perlu.' : ''}`,
        )
        setReverseDetail(undefined)
        setQuery('')
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        pendingSourceRef.current = 'gps'
        setMarker(next)
        setMapCenter(next)
        setPendingSource('gps')
        setPending(null)
        setGpsState('idle')
        scheduleReverse(next)
      },
      (err) => {
        if (generation !== gpsGeneration.current) return
        setGpsState('error')
        if (err.code === 1) setGpsHint('Izin lokasi ditolak — geser pin manual atau cari alamat.')
        else if (err.code === 2) setGpsHint('Lokasi tidak tersedia — coba lagi atau geser pin.')
        else if (err.code === 3) setGpsHint('Timeout — coba lagi atau geser pin.')
        else setGpsHint('Gagal mendapatkan lokasi — coba lagi.')
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }, [scheduleReverse])

  // ZONES is a non-empty const — nearestZone can't throw here.
  const nearest = useMemo(() => {
    if (!marker) return null
    return nearestZone(ZONES, marker)
  }, [marker])

  const isFar = Boolean(nearest && nearest.meters > MAX_SNAP_METERS)

  // While a pin/gps reverse is still loading with no explicit pick yet,
  // confirming would fall back to a stale reverseDetail or bare zone name.
  const reversePending = reverseLoading && (pendingSource === 'pin' || pendingSource === 'gps') && !pending

  const canConfirm = Boolean(
    marker && nearest && !isFar && !reversePending && gpsState !== 'loading' && !query.trim(),
  )
  useEffect(() => {
    if (marker && pendingSource !== 'pin') preview.current?.scrollIntoView({ block: 'nearest' })
  }, [marker, pendingSource])

  const handleConfirm = useCallback(() => {
    if (!marker || !nearest || !canConfirm) return
    const label = pending?.label ?? reverseDetail ?? `Pin dekat ${nearest.zone.name}`
    const detail = pending?.detail ?? reverseDetail
    const place: SelectedPlace = {
      label,
      detail,
      lat: marker.lat,
      lng: marker.lng,
      zoneId: nearest.zone.id,
      source: pendingSource,
    }
    try {
      sessionStorage.setItem(
        recentKey,
        JSON.stringify(
          [place, ...recentPlaces().filter((p) => p.lat !== place.lat || p.lng !== place.lng)].slice(0, 5),
        ),
      )
    } catch {
      /* optional session history */
    }
    onChange(place)
    onClose()
  }, [marker, nearest, canConfirm, pending, reverseDetail, pendingSource, onChange, onClose])

  const addressCaption = reverseLoading
    ? 'Memuat alamat…'
    : (pending?.detail ??
      reverseDetail ??
      (marker ? 'Geser pin untuk memilih lokasi' : 'Cari alamat atau geser pin'))

  // Screen-reader announcements for the combobox result list.
  const showResults = Boolean(query.trim())
  const resultCount = showResults ? results.length : 0

  return (
    <Modal
      mobileFull
      open={open}
      onClose={onClose}
      title={title}
      size="lg"
      footer={
        <div className="space-y-2">
          {nearest && !isFar && (
            <p className="text-center text-xs" role="status">
              Zona terdekat: <b>{nearest.zone.name}</b> · {Math.round(nearest.meters)} m
              {nearest.meters > 150 && ' · Di luar titik tarif, konfirmasi harga.'}
            </p>
          )}
          <Button block disabled={!canConfirm} onClick={handleConfirm}>
            Gunakan lokasi ini
          </Button>
          {reversePending && (
            <p
              className="text-center text-xs font-semibold text-neutral-400 dark:text-neutral-500"
              role="status"
            >
              Tunggu alamat termuat…
            </p>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {/* Search */}
        <div className="contents">
          <div className="relative">
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-neutral-400"
            >
              <Search size={18} />
            </span>
            <label htmlFor="location-search" className="sr-only">
              Cari alamat, gedung, atau tempat
            </label>
            <input
              id="location-search"
              type="text"
              role="combobox"
              aria-expanded={showResults}
              aria-controls="location-search-results"
              aria-autocomplete="list"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari alamat, gedung, atau tempat…"
              className="h-11 w-full rounded-xl border-2 border-neutral-200 bg-white py-2 pr-9 pl-10 text-sm font-medium text-neutral-900 placeholder:text-neutral-400 focus:border-brand-500 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && results.length > 0) {
                  e.preventDefault()
                  handleSelectSearch(results[0])
                }
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian"
                className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-neutral-100 text-neutral-500 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300"
              >
                ✕
              </button>
            )}
          </div>
          <p className="sr-only" role="status">
            {searching ? 'Mencari alamat…' : showResults ? `${resultCount} hasil pencarian` : ''}
          </p>

          {/* Search states */}
          {showResults && (
            <div
              id="location-search-results"
              className="rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
            >
              {searching && !results.length ? (
                <p className="px-3 py-3 text-xs text-neutral-400">Mencari…</p>
              ) : results.length > 0 ? (
                <ul
                  role="listbox"
                  aria-label="Hasil pencarian alamat"
                  className="divide-y divide-neutral-100 dark:divide-neutral-800"
                >
                  {results.map((hit, idx) => (
                    <li key={`${hit.label}-${idx}`} role="option" aria-selected="false">
                      <button
                        type="button"
                        onClick={() => handleSelectSearch(hit)}
                        className="flex w-full items-start gap-2 px-3 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800"
                      >
                        <span aria-hidden className="mt-0.5 text-neutral-400">
                          📍
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                            {hit.label}
                          </span>
                          {hit.detail && (
                            <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">
                              {hit.detail}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : searchOffline ? (
                <p className="px-3 py-3 text-xs text-neutral-400" role="status">
                  Tidak dapat mencari — periksa koneksi internetmu, atau geser pin manual 📍
                </p>
              ) : (
                <p className="px-3 py-3 text-xs text-neutral-400">
                  Tidak ada hasil — coba kata kunci lain atau geser pin.
                </p>
              )}
            </div>
          )}

          {/* Empty-query: saved + quick picks */}
          {!showResults && (
            <div className="order-last space-y-3">
              {recent.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    Terakhir dipilih
                    <button
                      className="min-h-10 underline"
                      onClick={() => {
                        setRecent([])
                        try {
                          sessionStorage.removeItem(recentKey)
                        } catch {
                          /* session only */
                        }
                      }}
                    >
                      Bersihkan
                    </button>
                  </div>
                  <div className="flex gap-2 overflow-x-auto">
                    {recent.map((p) => (
                      <Chip
                        key={`${p.lat},${p.lng}`}
                        size="sm"
                        className="max-w-56 shrink-0"
                        onClick={() => handleSelectSearch(p)}
                      >
                        {p.label}
                      </Chip>
                    ))}
                  </div>
                </div>
              )}
              {home && <Chip onClick={() => handleSelectSearch(home)}>Rumah · {home.label}</Chip>}
              {places.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                    ⭐ Tempat tersimpan
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {places.map((place) => {
                      const zone = ZONES_BY_ID[place.zoneId]
                      return (
                        <Chip
                          key={place.id}
                          onClick={() => handleSavedPick(place.id)}
                          icon={<span aria-hidden>{zone?.emoji ?? '📍'}</span>}
                          size="sm"
                        >
                          {place.label}
                        </Chip>
                      )
                    })}
                  </div>
                </div>
              )}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">Zona populer</p>
                <div className="flex flex-wrap gap-2">
                  {ZONES.map((zone) => (
                    <Chip
                      key={zone.id}
                      onClick={() => handleQuickPick(zone.id)}
                      icon={<span aria-hidden>{zone.emoji}</span>}
                      size="sm"
                    >
                      {zone.name}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleGps}
          disabled={gpsState === 'loading'}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:border-brand-400 hover:text-brand-600 disabled:opacity-60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-500/50"
        >
          <LocateFixed size={17} />
          {gpsState === 'loading' ? 'Mencari lokasi…' : 'Gunakan lokasi saya'}
        </button>
        {gpsHint && (
          <p
            className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
            role="status"
          >
            {gpsHint}
          </p>
        )}

        <div className="space-y-2" ref={preview}>
          <MapCanvas
            center={mapCenter}
            zoom={15}
            marker={marker}
            onMarkerChange={handleMarkerChange}
            className="h-[34dvh] min-h-44 sm:h-64"
          />
          <p className="flex items-start gap-1.5 rounded-xl bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            <span aria-hidden>📍</span>
            <span className="min-w-0 flex-1 truncate">{addressCaption}</span>
            {reverseLoading && (
              <span
                className="size-3 animate-spin rounded-full border-2 border-neutral-300 border-t-brand-500"
                aria-hidden
              />
            )}
          </p>
        </div>

        {nearest && !isFar && (
          <p
            className="rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
            aria-live="polite"
          >
            Titik dipilih: {marker?.lat.toFixed(5)}, {marker?.lng.toFixed(5)}
          </p>
        )}

        {nearest && isFar && (
          <p
            className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300"
            role="alert"
          >
            Lokasi di luar jangkauan (±{' '}
            {nearest.meters >= 10_000
              ? `${Math.round(nearest.meters / 1000)} km`
              : `${Math.round(nearest.meters)} m`}{' '}
            dari {nearest.zone.name}) — geser pin ke sekitar Indralaya ya.
          </p>
        )}
      </div>
    </Modal>
  )
}
