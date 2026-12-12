import { useState } from 'react'
import { Expand, RefreshCw } from 'lucide-react'
import { ZONES, type SelectedPlace } from '../../api'
import { MapCanvas } from '../../components/map/MapCanvas'
import { Modal } from '../../components'
import { distanceKm, distanceMeters, MAX_SNAP_METERS, nearestZone } from '../../lib/geo'
import { formatKm } from '../../lib/format'
import type { RoadRoute } from '../../lib/routing'
import type { ComparatorDraft } from './types'
import { ResultsView } from './ResultsView'

interface Props {
  draft: ComparatorDraft
  hour: number
  route?: RoadRoute
  loading: boolean
  retry: () => void
  onChange: (pickup: SelectedPlace, dropoff: SelectedPlace) => void
}

export function RoutePreview({ draft, hour, route, loading, retry, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const { pickup, dropoff } = draft
  if (!pickup || !dropoff) return null
  function move(start: boolean, pos: { lat: number; lng: number }) {
    if (!pickup || !dropoff) return
    const { zone, meters } = nearestZone(ZONES, pos)
    if (meters > MAX_SNAP_METERS || distanceMeters(pos, start ? dropoff : pickup) < 10) {
      setError('Pilih titik di area layanan, minimal 10 meter dari titik lain.')
      return
    }
    setError('')
    const place: SelectedPlace = {
      ...pos,
      zoneId: zone.id,
      source: 'pin',
      label: `Pin dekat ${zone.name}`,
      detail: `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`,
    }
    onChange(start ? place : pickup, start ? dropoff : place)
  }
  const map = (
    <MapCanvas
      center={pickup}
      marker={pickup}
      destination={dropoff}
      path={route?.path}
      onMarkerChange={(pos) => move(true, pos)}
      onDestinationChange={(pos) => move(false, pos)}
      className={open ? 'h-[45dvh]' : 'h-52'}
    />
  )
  const stats = (
    <div className="space-y-1 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 font-bold" role="status">
        {loading ? (
          'Mencari rute jalan…'
        ) : route ? (
          `${formatKm(route.km)} jalan · ±${route.minutes} menit`
        ) : (
          <>
            {formatKm(distanceKm(pickup, dropoff))} garis lurus · Rute tak tersedia
            <button className="flex min-h-11 items-center gap-1" onClick={retry}>
              <RefreshCw size={14} />
              Coba lagi
            </button>
          </>
        )}
      </div>
      <p>Geser A (jemput) atau B (antar). Rute mobil OSRM, tanpa lalu lintas langsung.</p>
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
    </div>
  )
  return (
    <div className="space-y-2">
      {!open && map}
      {stats}
      <button
        className="flex min-h-11 items-center gap-2 text-sm font-bold text-brand-700 dark:text-brand-300"
        onClick={() => setOpen(true)}
      >
        <Expand size={16} />
        Perbesar peta & bandingkan
      </button>
      <Modal mobileFull open={open} title="Peta perjalanan" size="lg" onClose={() => setOpen(false)}>
        <div className="space-y-3">
          {open && map}
          <p className="text-sm font-semibold">
            A · {pickup.label} → B · {dropoff.label}
          </p>
          {stats}
          <details
            onToggle={(e) => {
              if (e.currentTarget.open) e.currentTarget.scrollIntoView({ block: 'start' })
            }}
            className="rounded-t-2xl border-t border-neutral-200 p-2 dark:border-neutral-700"
          >
            <summary className="sticky top-0 z-10 bg-white py-3 font-bold dark:bg-neutral-900">
              Bandingkan ongkir
            </summary>
            <ResultsView embedded draft={draft} hour={hour} roadKm={route?.km} loading={loading} />
          </details>
        </div>
      </Modal>
    </div>
  )
}
