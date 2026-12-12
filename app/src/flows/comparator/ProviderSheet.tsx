import { useState } from 'react'
import type { ComparisonRow, SelectedPlace, ServiceMeta, ServiceExtras } from '../../api'
import { readPreferences } from '../../lib/preferences'
import { Modal } from '../../components'
import { formatIDR } from '../../lib/format'
import { buildWaMessage } from '../../lib/waMessage'
import { WhatsAppActions } from '../orders/WhatsAppActions'
import { ServiceFields } from './ServiceFields'
import { summarizeOrder, type OrderDetails } from '../../lib/orderDetails'

interface Props {
  row: ComparisonRow
  service?: ServiceMeta
  pickupPlace: SelectedPlace
  dropoffPlace: SelectedPlace
  paymentLabel: string
  errandLabel?: string
  itemCount?: number
  info?: OrderDetails
  raining: boolean
  extras: ServiceExtras
  onClose: () => void
  onShowReceipt: () => void
}

export function ProviderSheet({
  row,
  service,
  pickupPlace,
  dropoffPlace,
  paymentLabel,
  errandLabel,
  itemCount,
  info,
  raining,
  extras,
  onClose,
  onShowReceipt,
}: Props) {
  const [prefs] = useState(readPreferences)
  const [name, setName] = useState(prefs.name)
  const [notes, setNotes] = useState(prefs.instructions)
  const [expanded, setExpanded] = useState(
    () => !!service && !!summarizeOrder(service.id, extras, info).error,
  )
  if (!service) return null
  const { provider, quote } = row
  const details = summarizeOrder(service.id, extras, info)
  const total = quote.total + details.purchase
  const serviceLabel = errandLabel ? `${service.label} (${errandLabel})` : service.label
  const message = buildWaMessage({
    provider,
    quote,
    serviceLabel,
    pickupPlace,
    dropoffPlace,
    paymentLabel,
    itemCount,
    customerName: name,
    notes: [raining && 'Sedang hujan', notes.trim()].filter(Boolean).join('\n'),
    orderDetails: details.text,
    purchase: details.purchase,
  })
  return (
    <Modal open title={`Pesan · ${provider.name}`} onClose={onClose}>
      <div className="space-y-4">
        <button
          onClick={onShowReceipt}
          className="w-full rounded-xl bg-brand-100 p-3 text-sm font-bold text-brand-900"
        >
          Ongkir {formatIDR(quote.total)} · Lihat rincian
        </button>
        {details.purchase > 0 && (
          <p className="text-sm font-bold">
            Estimasi total: {formatIDR(total)} (termasuk {formatIDR(details.purchase)}{' '}
            {service.id === 'food' ? 'makanan' : 'top-up'})
          </p>
        )}
        <details
          open={expanded}
          onToggle={(e) => setExpanded(e.currentTarget.open)}
          className="rounded-xl border border-neutral-200 px-3 pb-2 dark:border-neutral-700"
        >
          <summary className="py-3 text-sm font-bold">Detail pesanan</summary>
          <ServiceFields service={service.id} extras={extras} info={info} />
        </details>
        {!expanded && details.error && (
          <p role="alert" className="text-sm">
            {details.error}
          </p>
        )}
        {provider.waTemplate.needsName && (
          <label className="block text-sm font-bold">
            Nama kamu (wajib)
            <input
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 p-3"
            />
          </label>
        )}
        <label className="block text-sm font-bold">
          Catatan pengantaran
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full rounded-xl border border-neutral-300 p-3 font-normal"
          />
        </label>
        {!details.error && (!provider.waTemplate.needsName || name.trim()) && (
          <WhatsAppActions
            key={message}
            phone={provider.phone}
            message={message}
            order={{
              providerId: provider.id,
              providerEmoji: provider.emoji,
              providerName: provider.name,
              serviceLabel,
              pickupName: pickupPlace.label,
              dropoffName: dropoffPlace.label,
              total,
              repeat:
                service.id === 'print'
                  ? undefined
                  : {
                      service: service.id,
                      pickup: pickupPlace,
                      dropoff: dropoffPlace,
                      extras,
                      info:
                        service.id === 'food'
                          ? {
                              restaurant: info?.restaurant,
                              menu: info?.menu?.map((item) => ({ ...item, price: '' })),
                            }
                          : service.id === 'send'
                            ? { size: info?.size, fragile: info?.fragile }
                            : service.id === 'jasa'
                              ? { units: info?.units, container: info?.container }
                              : undefined,
                    },
            }}
          />
        )}
      </div>
    </Modal>
  )
}
