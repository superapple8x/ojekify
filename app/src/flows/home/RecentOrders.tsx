import { Link } from 'react-router-dom'
import { RepeatOrder } from '../orders/RepeatOrder'
import { useOrders } from '../../hooks/useOrders'
import { Card, ProviderAvatar, SkeletonProviderRow, Tag } from '../../components'
import { formatIDR, formatTimeAgo } from '../../lib/format'
import { ORDER_STATUSES } from '../../lib/orderStatus'

export function RecentOrders() {
  const { orders } = useOrders()

  const recent = orders ? [...orders].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3) : null
  if (recent?.length === 0)
    return (
      <Card>
        <h2 className="font-extrabold">Bagaimana cara memesan?</h2>
        <ol className="mt-3 list-inside list-decimal space-y-2 text-sm">
          <li>Pilih layanan dan dua lokasi.</li>
          <li>Periksa biaya lalu siapkan pesan.</li>
          <li>Kirim di WhatsApp dan simpan pesanan di sini.</li>
        </ol>
      </Card>
    )

  return (
    <Card padding="none" className="overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4 dark:border-neutral-800">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-extrabold">
            <span aria-hidden>🧾</span> Pesanan terakhir
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
            Riwayat order via WhatsApp — tersimpan lokal di perangkatmu.
          </p>
        </div>
        <Link
          to="/pesanan"
          className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
        >
          Lihat semua →
        </Link>
      </header>

      {orders === null && (
        <div role="status" aria-label="Memuat pesanan terakhir">
          <SkeletonProviderRow count={2} />
        </div>
      )}

      {recent && recent.length > 0 && (
        <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
          {recent.map((order) => {
            const meta = ORDER_STATUSES[order.status]
            return (
              <li
                key={order.id}
                className="transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
              >
                <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <ProviderAvatar
                    name={order.providerName}
                    emoji={order.providerEmoji}
                    seed={order.providerId}
                    size="sm"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold">
                      {order.serviceLabel} <span className="text-neutral-400">•</span>{' '}
                      <span aria-label={`dari ${order.pickupName}`}>{order.pickupName}</span>{' '}
                      <span aria-hidden>→</span>{' '}
                      <span aria-label={`ke ${order.dropoffName}`}>{order.dropoffName}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {order.providerName} • {formatTimeAgo(order.createdAt)}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-extrabold tabular-nums">
                      {formatIDR(order.total)}
                    </span>
                    <Tag variant={meta.variant} icon={<span aria-hidden>{meta.emoji}</span>} className="mt-1">
                      {meta.label}
                    </Tag>
                  </span>
                </div>
                <div className="px-5">
                  <RepeatOrder order={order} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
