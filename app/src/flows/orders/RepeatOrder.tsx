import { Link } from 'react-router-dom'
import { RotateCcw } from 'lucide-react'
import { ZONES, SERVICES, type OrderItem, type Zone } from '../../api'
import type { RepeatRequest } from '../../api/types'

function legacyRoute(order: OrderItem): RepeatRequest | null {
  // Older orders saved only text. Resolve exact landmark names, never guess a pin.
  const service = SERVICES.find((s) => s.label === order.serviceLabel)?.id
  const pickup = ZONES.find((z) => z.name === order.pickupName)
  const dropoff = ZONES.find((z) => z.name === order.dropoffName)
  if (!service || service === 'print' || !pickup || !dropoff) return null
  const point = (z: Zone) => ({
    label: z.name,
    lat: z.lat,
    lng: z.lng,
    zoneId: z.id,
    source: 'zone' as const,
  })
  return { service, pickup: point(pickup), dropoff: point(dropoff), extras: {} }
}
export function RepeatOrder({ order }: { order: OrderItem }) {
  const repeat = order.repeat ?? legacyRoute(order)
  if (!repeat) return null
  return (
    <Link
      className="inline-flex min-h-11 items-center gap-2 text-xs font-bold text-brand-700 dark:text-brand-300"
      state={{ repeat }}
      to={repeat.service === 'print' ? '/cetak' : '/bandingkan'}
    >
      <RotateCcw size={14} />
      {repeat.service === 'print' ? 'Cetak lagi dengan PDF baru' : 'Bandingkan lagi'}
    </Link>
  )
}
