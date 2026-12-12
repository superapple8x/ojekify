import type {
  ComparisonResult,
  ComparisonRow,
  FareBand,
  Provider,
  Quote,
  QuoteRequest,
  ReceiptLine,
  ServiceExtras,
  ServiceId,
  Zone,
} from './types'
import { getZone } from './zones'
import { kuyTariffs } from './kuyTariffs'
import { distanceKm, distanceMeters } from '../lib/geo'

// Re-export for call sites that imported from priceEngine (RouteStep etc.)
export { distanceKm }

export function normalizeExtras(service: ServiceId, extras: ServiceExtras = {}): ServiceExtras {
  if (service === 'food' || service === 'send') {
    return { itemCount: extras.itemCount ?? 1 }
  }
  if (service !== 'jasa') return {}
  const errandKind = extras.errandKind ?? 'other'
  if (errandKind === 'gas' || errandKind === 'galon')
    return { errandKind, purchaseNew: !!extras.purchaseNew, extraStores: extras.extraStores ?? 0 }
  return errandKind === 'topup'
    ? { errandKind, topupAmount: extras.topupAmount ?? 50_000 }
    : { errandKind, extraStores: extras.extraStores ?? 0 }
}

// locations_and_price.jpg: only map unambiguous named routes. Don't apply
// a landmark tariff to a distant GPS pin just because it snaps to this zone.
function kuyRoute(a: Zone, b: Zone, request: QuoteRequest) {
  if (
    request.service === 'jasa' ||
    (request.pickup && distanceMeters(a, request.pickup) > 150) ||
    (request.dropoff && distanceMeters(b, request.dropoff) > 150)
  )
    return
  if (a.area !== 'kampus' && b.area !== 'kampus') return
  if (a.area === 'kampus' && b.area === 'kampus') {
    if (a.id !== b.id && [a, b].every((z) => z.id.startsWith('fak-') || z.id === 'asrama-putih'))
      return kuyTariffs[0].price
    return
  }
  const [campus, outside] = a.area === 'kampus' ? [a, b] : [b, a]
  const rate = kuyTariffs.find((t) => t.zone === outside.id)
  if (rate) return rate.price + (campus.id === 'asrama-putih' ? 1000 : 0)
}

function baseFare(bands: FareBand[], km: number): number {
  for (const band of bands) {
    if (km <= band.maxKm) return band.price
  }
  return bands[bands.length - 1]?.price ?? 0
}

function itemCasSteps(bands: { startAt: number; step: number }, count: number): number {
  if (count < bands.startAt) return 0
  return Math.floor((count - bands.startAt) / bands.step) + 1
}

function topupFee(tiers: { upto: number | null; fee: number }[], amount: number): number {
  let fee = 0
  for (const tier of tiers) {
    if (tier.upto === null || amount <= tier.upto) {
      fee = tier.fee
      break
    }
  }
  return fee
}

export function computeQuote(provider: Provider, request: QuoteRequest): Quote {
  const { service, conditions } = request
  const extras = normalizeExtras(service, request.extras)
  const kuy = provider.id === 'kuy-jek'
  const pickup = getZone(request.pickupZoneId)
  const dropoff = getZone(request.dropoffZoneId)
  const bands = provider.fares[service]
  if (!bands) {
    throw new Error(`${provider.name} tidak melayani ${service}`)
  }

  const road = Number.isFinite(request.roadKm) && (request.roadKm ?? 0) > 0
  const km = road ? request.roadKm! : distanceKm(request.pickup ?? pickup, request.dropoff ?? dropoff)
  const fixed = kuy ? kuyRoute(pickup, dropoff, request) : undefined
  const lines: ReceiptLine[] = [
    {
      kind: 'base',
      label: fixed ? 'Tarif poster Kuy Jek' : road ? 'Simulasi jarak jalan' : 'Simulasi jarak lurus',
      amount: fixed ?? baseFare(bands, km),
    },
  ]

  const addCas = (label: string, amount: number, detail?: string) => {
    if (amount > 0) lines.push({ kind: 'cas', label, amount, detail })
  }

  if (conditions.raining && !(kuy && service === 'ride')) {
    addCas(
      'Cas Hujan',
      provider.cas.rain,
      kuy ? 'Minimum dari Rp1.000–2.000, konfirmasi ke admin' : undefined,
    )
  }
  if (conditions.payment === 'noncash') {
    addCas('Cas Non-Tunai', provider.cas.cashless)
  }
  const { from, until = 6, fee } = provider.cas.night
  if (conditions.hour >= from || conditions.hour < until) {
    addCas('Cas Malam', fee, `${from}.00–0${until}.00 WIB`)
  }
  if (kuy && !extras.purchaseNew && (extras.errandKind === 'galon' || extras.errandKind === 'gas'))
    addCas('Isi ulang', 3000)

  const itemCount = extras?.itemCount ?? 0
  if (provider.cas.itemFee) {
    const steps = itemCasSteps(provider.cas.itemFee, itemCount)
    if (steps > 0) {
      addCas(
        'Cas Kelipatan Item',
        steps * provider.cas.itemFee.fee,
        kuy && itemCount === 8 ? '8 item: Rp1.000–2.000, konfirmasi ke admin' : `${itemCount} item`,
      )
    }
  }

  const extraStores = extras?.extraStores ?? 0
  if (extraStores > 0) {
    addCas('Cas Mampir', provider.cas.perStore * extraStores, `${extraStores} toko tambahan`)
  }

  const topupAmount = extras?.topupAmount
  if (topupAmount !== undefined && topupAmount > 0) {
    addCas(
      'Cas Top-up',
      topupFee(provider.cas.topup, topupAmount),
      kuy && topupAmount === 100000
        ? 'Rp100.000: Rp1.000–2.000, konfirmasi ke admin'
        : `nominal Rp ${topupAmount}`,
    )
  }

  return {
    providerId: provider.id,
    basis: fixed ? 'poster' : 'simulation',
    service,
    pickupZoneId: request.pickupZoneId,
    dropoffZoneId: request.dropoffZoneId,
    distanceKm: km,
    total: lines.reduce((sum, line) => sum + line.amount, 0),
    lines,
  }
}

export function compareQuotes(providers: Provider[], request: QuoteRequest): ComparisonResult {
  const rows: ComparisonRow[] = providers
    .filter((p) => p.fares[request.service]?.length)
    .map((provider) => ({
      provider,
      quote: computeQuote(provider, request),
      tag: null,
      rank: 0,
    }))

  rows.sort(
    (a, b) =>
      a.quote.total - b.quote.total ||
      a.provider.responseTimeMinutes - b.provider.responseTimeMinutes ||
      a.provider.name.localeCompare(b.provider.name),
  )

  const cheapestTotal = rows[0]?.quote.total
  const fastestResponse = Math.min(...rows.map((row) => row.provider.responseTimeMinutes))

  rows.forEach((row, index) => {
    row.rank = index + 1
    if (cheapestTotal !== undefined && row.quote.total === cheapestTotal) {
      row.tag = 'cheapest'
    } else if (row.provider.responseTimeMinutes === fastestResponse) {
      row.tag = 'fastest'
    } else if (row.provider.noHiddenFees) {
      row.tag = 'noHiddenFees'
    }
  })

  return { rows }
}

export function getQuote(providers: Provider[], providerId: string, request: QuoteRequest) {
  const provider = providers.find((candidate) => candidate.id === providerId)
  if (!provider) return undefined
  return computeQuote(provider, request)
}
