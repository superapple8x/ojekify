import { useState } from 'react'
import { Link } from 'react-router-dom'
import { computeQuote, SERVICES, ZONES, ZONES_BY_ID, type Provider, type Zone } from '../../api'
import { Card, Chip } from '../../components'
import { formatIDR } from '../../lib/format'

const field = 'mt-1 block min-h-11 w-full rounded-xl border border-neutral-300 p-2 dark:bg-neutral-900'
function point(z: Zone) {
  return { label: z.name, lat: z.lat, lng: z.lng, zoneId: z.id, source: 'zone' }
}

export function ProviderCalculator({ provider }: { provider: Provider }) {
  const services = SERVICES.filter((s) => s.id !== 'print' && provider.fares[s.id]?.length)
  const [service, setService] = useState(services[0]?.id)
  const [from, setFrom] = useState('fak-teknik')
  const [to, setTo] = useState('pasar-pagi')
  const [rain, setRain] = useState(false)
  const [cashless, setCashless] = useState(false)
  const [night, setNight] = useState(false)
  if (!service) return null
  const quote =
    from !== to
      ? computeQuote(provider, {
          service,
          pickupZoneId: from,
          dropoffZoneId: to,
          conditions: { hour: night ? 23 : 12, payment: cashless ? 'noncash' : 'cash', raining: rain },
        })
      : null
  const options = ZONES.map((z) => (
    <option key={z.id} value={z.id}>
      {z.name}
    </option>
  ))
  return (
    <Card className="space-y-4 text-sm">
      <h2 className="text-lg font-extrabold">Simulasi tarif dasar</h2>
      <div className="flex flex-wrap gap-2">
        {services.map((s) => (
          <Chip key={s.id} selected={service === s.id} onClick={() => setService(s.id)}>
            {s.label}
          </Chip>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          Jemput
          <select className={field} value={from} onChange={(e) => setFrom(e.target.value)}>
            {options}
          </select>
        </label>
        <label>
          Antar
          <select className={field} value={to} onChange={(e) => setTo(e.target.value)}>
            {options}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip selected={rain} onClick={() => setRain(!rain)}>
          Hujan
        </Chip>
        <Chip selected={cashless} onClick={() => setCashless(!cashless)}>
          Non-tunai
        </Chip>
        <Chip selected={night} onClick={() => setNight(!night)}>
          Malam · 23.00
        </Chip>
      </div>
      {quote ? (
        <div className="space-y-2" aria-live="polite">
          {quote.lines.map((line) => (
            <div key={line.label} className="flex justify-between gap-2">
              <span>{line.label}</span>
              <span>{formatIDR(line.amount)}</span>
            </div>
          ))}
          <p className="font-bold">Estimasi {formatIDR(quote.total)}</p>
          <Link
            className="block py-2 font-semibold underline"
            to="/bandingkan"
            state={{
              calculator: {
                service,
                pickup: point(ZONES_BY_ID[from]),
                dropoff: point(ZONES_BY_ID[to]),
                cashless,
                raining: rain,
              },
            }}
          >
            Bandingkan rute pada jam sekarang →
          </Link>
        </div>
      ) : (
        <p>Pilih dua zona berbeda.</p>
      )}
    </Card>
  )
}
