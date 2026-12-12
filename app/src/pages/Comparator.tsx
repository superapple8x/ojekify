import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import type { RepeatRequest } from '../api/types'
import { draftKey as key, readPreferences } from '../lib/preferences'
import { Bike, CloudRain, CreditCard, MapPin, Package, Printer, ShoppingBag, Utensils } from 'lucide-react'
import { api, SERVICES, ZONES_BY_ID, type ServiceId } from '../api'
import { normalizeExtras } from '../api/priceEngine'
import { Card, Chip } from '../components'
import { distanceMeters } from '../lib/geo'
import { routeKey } from '../lib/routing'
import { useRoadRoute } from '../hooks/useRoadRoute'
import { RoutePreview } from '../flows/comparator/RoutePreview'
import { RouteStep } from '../flows/comparator/steps/RouteStep'
import { ExtrasStep } from '../flows/comparator/steps/ExtrasStep'
import { ResultsView } from '../flows/comparator/ResultsView'
import { OrderEditor, type ComparatorDraft } from '../flows/comparator/types'
import { ServiceFields } from '../flows/comparator/ServiceFields'
import { CampusWeather } from '../flows/comparator/CampusWeather'
import { summarizeOrder } from '../lib/orderDetails'

const icons = { ride: Bike, food: Utensils, send: Package, print: Printer, jasa: ShoppingBag }
const empty: ComparatorDraft = {
  service: 'ride',
  pickup: null,
  dropoff: null,
  raining: false,
  cashless: false,
  extras: {},
}

function restore(param: string | null, repeat?: RepeatRequest) {
  const prefs = readPreferences()
  if (repeat && repeat.service !== 'print')
    return {
      ...empty,
      ...repeat,
      cashless: prefs.cashless,
      extras: normalizeExtras(repeat.service, repeat.extras),
    }
  let draft: ComparatorDraft = {
    ...empty,
    service: prefs.service,
    pickup: prefs.home,
    cashless: prefs.cashless,
  }
  try {
    const saved: ComparatorDraft = JSON.parse(sessionStorage.getItem(key) || 'null')
    if (
      saved &&
      SERVICES.some((s) => s.id === saved.service) &&
      [saved.pickup, saved.dropoff].every(
        (p) => !p || (ZONES_BY_ID[p.zoneId] && Number.isFinite(p.lat) && Number.isFinite(p.lng)),
      )
    )
      draft = saved
  } catch {
    /* Storage may be disabled. */
  }
  const service = SERVICES.find((s) => s.id === param)?.id ?? draft.service
  return {
    ...draft,
    service,
    info: service === draft.service ? draft.info : undefined,
    extras: normalizeExtras(service, service === draft.service ? draft.extras : {}),
  }
}

function campusTime() {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date())
}

export default function Comparator({ home = false }: { home?: boolean }) {
  const [params, setParams] = useSearchParams()
  const requested = params.get('service')
  const location = useLocation()
  const navigate = useNavigate()
  const [services, setServices] = useState(SERVICES)
  useEffect(() => {
    let active = true
    void api.getServices().then(rows => { if (active) setServices(rows) })
    return () => { active = false }
  }, [])
  const [prefs] = useState(readPreferences)
  const [draft, setDraft] = useState<ComparatorDraft>(() =>
    location.state?.calculator
      ? { ...empty, ...location.state.calculator, extras: normalizeExtras(location.state.calculator.service) }
      : restore(requested, location.state?.repeat),
  )
  const [repeated, setRepeated] = useState(Boolean(location.state?.repeat))
  useEffect(() => {
    if (location.state?.repeat || location.state?.calculator)
      navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])
  const [time, setTime] = useState(campusTime)
  const requestedHour = summarizeOrder(draft.service, draft.extras, draft.info).hour
  const hour = requestedHour ?? Number(time.slice(0, 2))
  useEffect(() => {
    const timer = window.setInterval(() => setTime(campusTime()), 15_000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (requested === 'print') return
    try {
      sessionStorage.setItem(key, JSON.stringify(draft))
    } catch {
      /* in-memory only */
    }
  }, [draft, requested])
  function select(service: ServiceId) {
    setRepeated(false)
    if (requested) setParams({}, { replace: true })
    if (service !== draft.service)
      setDraft({ ...draft, service, info: undefined, extras: normalizeExtras(service) })
  }
  const { service, pickup, dropoff } = draft
  const ready = pickup && dropoff && distanceMeters(pickup, dropoff) >= 10
  const routing = useRoadRoute(ready ? routeKey(pickup, dropoff) : '')
  if (requested === 'print') return <Navigate to="/cetak" replace />
  return (
    <OrderEditor.Provider
      value={(info, extras) =>
        setDraft((current) => ({ ...current, info, extras: normalizeExtras(current.service, extras) }))
      }
    >
      <div className="space-y-5">
        <header className="relative isolate overflow-hidden rounded-card bg-brand-900 px-5 py-6 text-white sm:px-8 sm:py-8">
          <svg
            viewBox="0 0 280 140"
            aria-hidden
            className="absolute right-0 top-0 -z-10 h-full opacity-20 sm:opacity-100"
          >
            <path
              d="M60 155 145 -5M120 155 205 -5M180 155 265 -5M60 25 280 135M90 0 300 105M40 60 250 165"
              stroke="#ffffff18"
              strokeWidth="12"
            />
            <path
              d="M50 116 Q65 86 114 105 T182 75 Q180 24 235 34"
              fill="none"
              stroke="#fcd34d"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="6 10"
            />
            <circle cx="50" cy="116" r="8" fill="white" />
            <circle cx="235" cy="34" r="12" fill="#fcd34d" />
          </svg>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-200">
            <MapPin size={15} /> UNSRI · Indralaya
          </p>
          <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight sm:text-4xl">
            {home
              ? prefs.name
                ? `Mau ke mana, ${prefs.name.split(' ')[0]}?`
                : 'Mau ke mana hari ini?'
              : 'Bandingkan ongkir'}
          </h1>
        </header>
        {repeated && (
          <p className="text-sm" role="status">
            Rute dimuat ulang. Harga dihitung ulang untuk jam sekarang. Periksa cuaca, pembayaran dan detail
            pesanan.
          </p>
        )}
        <div className={ready ? 'grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : ''}>
          <Card className="min-w-0 space-y-5" padding="sm">
            <div className="grid grid-cols-5 gap-1" aria-label="Layanan" role="group">
              {[...services]
                .sort(
                  (a, b) =>
                    Number(prefs.favoriteServices.includes(b.id)) -
                    Number(prefs.favoriteServices.includes(a.id)),
                )
                .map((s) => {
                  const Icon = icons[s.id]
                  const content = (
                    <>
                      <Icon size={23} aria-hidden />
                      {s.label}
                    </>
                  )
                  const style =
                    'flex flex-col items-center justify-center gap-2 rounded-xl py-3 text-[11px] font-bold hover:bg-brand-50 aria-pressed:bg-brand-100 aria-pressed:text-brand-900 sm:text-xs dark:hover:bg-neutral-800 dark:aria-pressed:bg-brand-900 dark:aria-pressed:text-brand-100'
                  return s.id === 'print' ? (
                    <Link key={s.id} className={style} to="/cetak">
                      {content}
                    </Link>
                  ) : (
                    <button
                      key={s.id}
                      className={style}
                      aria-pressed={service === s.id}
                      onClick={() => select(s.id)}
                    >
                      {content}
                    </button>
                  )
                })}
            </div>
            <RouteStep
              pickup={pickup}
              dropoff={dropoff}
              onChange={(pickup, dropoff) => {
                setRepeated(false)
                setDraft({ ...draft, pickup, dropoff })
              }}
            />
            {ready && (
              <RoutePreview
                {...routing}
                draft={draft}
                hour={hour}
                onChange={(pickup, dropoff) => setDraft({ ...draft, pickup, dropoff })}
              />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Chip
                selected={draft.raining}
                icon={<CloudRain size={16} />}
                onClick={() => setDraft({ ...draft, raining: !draft.raining })}
              >
                {draft.raining ? 'Hujan' : 'Tidak hujan'}
              </Chip>
              <Chip
                selected={draft.cashless}
                icon={<CreditCard size={16} />}
                onClick={() => setDraft({ ...draft, cashless: !draft.cashless })}
              >
                {draft.cashless ? 'Non-tunai' : 'Tunai'}
              </Chip>
            </div>
            {draft.info?.scheduled ? (
              <p className="text-xs">Atur hujan secara manual untuk jadwal mendatang.</p>
            ) : (
              <CampusWeather rain={draft.raining} onApply={(raining) => setDraft({ ...draft, raining })} />
            )}
            {(service === 'send' || service === 'jasa') && (
              <ExtrasStep
                service={service}
                extras={draft.extras}
                onChange={(extras) =>
                  setDraft({
                    ...draft,
                    info: extras.errandKind !== draft.extras.errandKind ? undefined : draft.info,
                    extras: normalizeExtras(service, extras),
                  })
                }
              />
            )}
            <details
              key={`${service}-${draft.extras.errandKind}`}
              open={service !== 'ride'}
              className="rounded-xl border border-neutral-200 px-3 pb-2 dark:border-neutral-700"
            >
              <summary className="py-3 text-sm font-bold">
                {service === 'ride' ? 'Catatan & jadwal jemput' : 'Detail pesanan'}
              </summary>
              <ServiceFields service={service} extras={draft.extras} info={draft.info} />
            </details>
            <div className="flex items-center justify-between gap-3 border-t border-neutral-200 pt-3 text-xs dark:border-neutral-700">
              <span>
                {requestedHour === undefined ? time : draft.info?.scheduled?.replace('T', ' ')} WIB · Cas
                malam sesuai jasa
              </span>
              <button
                className="min-h-11 shrink-0 font-bold"
                onClick={() => {
                  setDraft(empty)
                  setRepeated(false)
                  setParams({}, { replace: true })
                }}
              >
                Atur ulang
              </button>
            </div>
          </Card>
          {ready && (
            <ResultsView draft={draft} hour={hour} roadKm={routing.route?.km} loading={routing.loading} />
          )}
        </div>
      </div>
    </OrderEditor.Provider>
  )
}
