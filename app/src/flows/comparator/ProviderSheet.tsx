import { useState } from 'react'
import type { ComparisonRow, SelectedPlace, ServiceMeta } from '../../api'
import { Modal } from '../../components'
import { formatIDR } from '../../lib/format'
import { buildWaMessage } from '../../lib/waMessage'
import { WhatsAppActions } from '../orders/WhatsAppActions'

interface Props {
  row: ComparisonRow
  service?: ServiceMeta
  pickupPlace: SelectedPlace
  dropoffPlace: SelectedPlace
  paymentLabel: string
  errandLabel?: string
  itemCount?: number
  details: string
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
  details,
  onClose,
  onShowReceipt,
}: Props) {
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  if (!service) return null
  const { provider, quote } = row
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
    notes: [details, notes.trim()].filter(Boolean).join('\n'),
  })
  const prompt =
    service.id === 'food'
      ? 'Restoran, menu, jumlah per menu, anggaran dan instruksi'
      : service.id === 'send'
        ? 'Isi paket, penerima dan petunjuk pengantaran'
        : service.id === 'jasa'
          ? 'Rincian belanja atau tujuan top-up'
          : 'Patokan jemput dan catatan pengantaran'
  return (
    <Modal open title={`Pesan · ${provider.name}`} onClose={onClose}>
      <div className="space-y-4">
        <button
          onClick={onShowReceipt}
          className="w-full rounded-xl bg-brand-100 p-3 text-sm font-bold text-brand-900"
        >
          Estimasi {formatIDR(quote.total)} · Lihat rincian
        </button>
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
          {prompt}
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full rounded-xl border border-neutral-300 p-3 font-normal"
          />
        </label>
        {(!provider.waTemplate.needsName || name.trim()) && (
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
              total: quote.total,
            }}
          />
        )}
      </div>
    </Modal>
  )
}
