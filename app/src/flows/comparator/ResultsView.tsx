import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, MessageCircle, Star } from 'lucide-react'
import { compareQuotes, ERRAND_KINDS, PROVIDERS, SERVICES, ZONES_BY_ID } from '../../api'
import { Button, Card, Chip } from '../../components'
import { formatIDR } from '../../lib/format'
import { conditionsFromDraft, type ComparatorDraft } from './types'
import { ReceiptModal } from './ReceiptModal'
import { ProviderSheet } from './ProviderSheet'
import { FavoriteButton } from '../../components/FavoriteButton'
import { useFavorites } from '../../hooks/useFavorites'
import { summarizeOrder } from '../../lib/orderDetails'

const sorts = ['Termurah', 'Tercepat', 'Rating'] as const
type Sort = (typeof sorts)[number]

export function ResultsView({
  draft,
  hour,
  roadKm,
  loading = false,
  embedded = false,
}: {
  draft: ComparatorDraft
  hour: number
  roadKm?: number
  loading?: boolean
  embedded?: boolean
}) {
  const [sort, setSort] = useState<Sort>(() => {
    try {
      return sorts.find((s) => s === sessionStorage.getItem('pj-sort')) ?? 'Termurah'
    } catch {
      return 'Termurah'
    }
  })
  const [filtered, setFiltered] = useState(() => readFilter('pj-fees'))
  const [posterOnly, setPosterOnly] = useState(() => readFilter('pj-poster'))
  const favorites = useFavorites()
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  function filters(fees: boolean, poster: boolean) {
    setFiltered(fees)
    setPosterOnly(poster)
    try {
      sessionStorage.setItem('pj-fees', String(fees))
      sessionStorage.setItem('pj-poster', String(poster))
    } catch {
      /* in memory */
    }
  }
  const [providerId, setProviderId] = useState('')
  const [receipt, setReceipt] = useState(false)
  const { pickup, dropoff, extras } = draft
  if (!pickup || !dropoff) return null
  const { rows } = compareQuotes(PROVIDERS, {
    roadKm,
    pickup,
    dropoff,
    pickupZoneId: pickup.zoneId,
    dropoffZoneId: dropoff.zoneId,
    service: draft.service,
    conditions: conditionsFromDraft(draft, hour),
    extras,
  })
  const visible = rows.filter(
    (r) =>
      (!filtered || r.provider.noHiddenFees) &&
      (!posterOnly || r.quote.basis === 'poster') &&
      (!favoritesOnly || favorites.includes(r.provider.id)),
  )
  const minimum = favoritesOnly ? rows[0]?.quote.total : visible[0]?.quote.total
  if (sort === 'Tercepat')
    visible.sort((a, b) => a.provider.responseTimeMinutes - b.provider.responseTimeMinutes)
  if (sort === 'Rating') visible.sort((a, b) => b.provider.rating - a.provider.rating)
  const selected = rows.find((row) => row.provider.id === providerId)
  const context = {
    service: SERVICES.find((s) => s.id === draft.service),
    pickup: ZONES_BY_ID[pickup.zoneId],
    dropoff: ZONES_BY_ID[dropoff.zoneId],
    pickupPlace: pickup,
    dropoffPlace: dropoff,
  }
  const { purchase } = summarizeOrder(draft.service, extras, draft.info)
  return (
    <section id={embedded ? undefined : 'hasil'} className="min-w-0 space-y-4" aria-label="Perbandingan">
      <h2 className="text-xl font-extrabold" aria-live="polite">
        {loading ? 'Menghitung rute…' : `${visible.length} estimasi ongkir`}
      </h2>
      <div className="flex flex-wrap gap-2">
        {sorts.map((value) => (
          <Chip
            key={value}
            selected={sort === value}
            onClick={() => {
              setSort(value)
              try {
                sessionStorage.setItem('pj-sort', value)
              } catch {
                /* in memory */
              }
            }}
          >
            {value}
          </Chip>
        ))}
        <Chip selected={filtered} onClick={() => filters(!filtered, posterOnly)}>
          Tanpa biaya tersembunyi
        </Chip>
        <Chip selected={posterOnly} onClick={() => filters(filtered, !posterOnly)}>
          Tarif poster
        </Chip>
        {(favorites.length > 0 || favoritesOnly) && (
          <Chip selected={favoritesOnly} onClick={() => setFavoritesOnly(!favoritesOnly)}>
            Favorit
          </Chip>
        )}
      </div>
      <p className="text-xs leading-relaxed">
        Di luar belanja dan nominal top-up. Tarif poster @kuyjek_unsri_indralaya belum dikonfirmasi ulang.
        Harga simulasi hanya untuk perbandingan contoh.
      </p>
      {visible.length === 0 && (
        <div className="space-y-3">
          <p>Tidak ada tarif yang cocok untuk rute dan filter ini.</p>
          <Button
            onClick={() => {
              filters(false, false)
              setFavoritesOnly(false)
            }}
          >
            Hapus filter
          </Button>
        </div>
      )}
      <ol className="space-y-3">
        {visible.map(({ provider: p, quote: q }) => (
          <li key={p.id}>
            <Card padding="sm" selected={q.total === minimum}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link className="text-base font-extrabold hover:underline" to={`/provider/${p.id}`}>
                    {p.name} ↗
                  </Link>
                  <p className="mt-1 flex items-center gap-1.5 text-xs">
                    <Star size={14} className="fill-amber-400 text-amber-500" />
                    {p.rating.toFixed(1)} <Clock size={14} /> ±{p.responseTimeMinutes} menit
                  </p>
                </div>
                <div className="ml-auto text-right">
                  <strong className="text-xl tracking-tight tabular-nums">{formatIDR(q.total)}</strong>
                  <p className="text-xs font-bold text-brand-700 dark:text-brand-300">
                    {visible.length === 1 && !favoritesOnly
                      ? 'Estimasi'
                      : q.total === minimum
                        ? 'Termurah'
                        : `+${formatIDR(q.total - minimum)}${favoritesOnly ? ' dari termurah' : ''}`}
                  </p>
                </div>
                <FavoriteButton provider={p} />
              </div>
              {purchase > 0 && (
                <p className="mt-3 rounded-lg bg-brand-50 p-2 text-sm font-bold text-brand-900">
                  Termasuk {draft.service === 'food' ? 'makanan' : 'top-up'}: {formatIDR(purchase + q.total)}
                </p>
              )}
              <p className="mt-3 text-xs font-medium">
                {q.lines[0].label} · {q.lines.length - 1} biaya tambahan
              </p>
              {q.lines
                .filter((l) => l.detail?.includes('konfirmasi'))
                .map((l) => (
                  <p key={l.label} className="text-xs text-amber-800 dark:text-amber-300">
                    {l.detail}
                  </p>
                ))}
              <div className="mt-3 flex flex-wrap items-start justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
                <details className="group grow open:basis-full">
                  <summary className="py-3 text-sm font-bold">Rincian biaya</summary>
                  <dl className="space-y-2 pb-2 text-sm">
                    {q.lines.map((l) => (
                      <div key={l.label} className="flex justify-between gap-3">
                        <dt>
                          {l.label}
                          <small className="block">{l.detail}</small>
                        </dt>
                        <dd>{formatIDR(l.amount)}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
                <Button
                  size="sm"
                  disabled={loading}
                  aria-label={`Siapkan pesan untuk ${p.name}`}
                  onClick={() => setProviderId(p.id)}
                >
                  <MessageCircle size={16} />
                  Siapkan pesan
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ol>
      {selected && (
        <ProviderSheet
          {...context}
          row={selected}
          paymentLabel={draft.cashless ? 'Non-tunai' : 'Tunai'}
          errandLabel={ERRAND_KINDS.find((k) => k.id === extras.errandKind)?.label}
          itemCount={extras.itemCount}
          info={draft.info}
          raining={draft.raining}
          extras={extras}
          onClose={() => setProviderId('')}
          onShowReceipt={() => setReceipt(true)}
        />
      )}
      {receipt && selected && <ReceiptModal {...context} row={selected} onClose={() => setReceipt(false)} />}
    </section>
  )
}

function readFilter(key: string) {
  try {
    return sessionStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}
