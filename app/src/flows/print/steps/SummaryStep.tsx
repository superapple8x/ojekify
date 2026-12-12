import { useEffect, useMemo, useState } from 'react'
import type { SelectedPlace } from '../../../api'
import {
  BINDINGS_BY_ID,
  PAPER_SIZES,
  PAPER_WEIGHTS,
  PRINT_PARTNER,
  ZONES_BY_ID,
  estimatePrintJob,
} from '../../../api'
import type { PrintUpload } from '../types'
import { buildPrintWaMessage } from '../../../lib/printWaMessage'
import { formatIDR } from '../../../lib/format'
import { LocationPicker } from '../../../components'
import { WhatsAppActions } from '../../orders/WhatsAppActions'
import { readPreferences } from '../../../lib/preferences'
import { selectedPages } from '../../../api/print'

export interface SummaryStepProps {
  files: PrintUpload[]
  copies: number
  duplex: boolean
  pageCount: number
  colorMode: 'bw' | 'color' | 'mixed'
  mixedBwEnd: number
  paper: 'a4' | 'f4' | 'a3'
  weight: '70' | '80'
  binding: 'none' | 'staples' | 'tape' | 'spiral'
  customerName: string
  deliverTo: SelectedPlace | null
  onChange: (patch: Partial<{ customerName: string; deliverTo: SelectedPlace | null }>) => void
}

export function SummaryStep({
  files,
  copies,
  duplex,
  pageCount,
  colorMode,
  mixedBwEnd,
  paper,
  weight,
  binding,
  customerName,
  deliverTo,
  onChange,
}: SummaryStepProps) {
  const expires = Math.min(...files.map((f) => f.expires))
  const [expired, setExpired] = useState(expires <= Date.now())
  const sheets =
    files.reduce((n, f) => n + Math.ceil((selectedPages(f.range, f.pageCount) ?? 0) / (duplex ? 2 : 1)), 0) *
    copies
  const [notes] = useState(() => readPreferences().instructions)
  useEffect(() => {
    const timer = setTimeout(() => setExpired(true), Math.max(0, expires - Date.now()))
    return () => clearTimeout(timer)
  }, [expires])
  const deliverToZone = deliverTo ? ZONES_BY_ID[deliverTo.zoneId] : undefined
  const deliverToZoneUnknown = Boolean(deliverTo && !deliverToZone)
  const deliverToLabel = deliverTo?.label ?? deliverToZone?.name ?? ''
  const deliverToRichName = deliverTo
    ? `${deliverTo.label}${deliverTo.detail ? ` (${deliverTo.detail})` : ''}`
    : (deliverToZone?.name ?? '')
  const estimate = useMemo(
    () =>
      estimatePrintJob(
        { colorMode, mixedBwEnd, binding, pageCount, copies, documents: files.length },
        deliverToZone,
      ),
    [colorMode, mixedBwEnd, binding, pageCount, deliverToZone, copies, files.length],
  )

  const paperLabel = PAPER_SIZES.find((size) => size.id === paper)?.label ?? paper
  const weightLabel = PAPER_WEIGHTS.find((option) => option.id === weight)?.label ?? weight
  const finishingLabel = BINDINGS_BY_ID[binding].label
  const finishingEmoji = BINDINGS_BY_ID[binding].emoji

  const colorLabel =
    colorMode === 'bw'
      ? 'Semua halaman hitam putih'
      : colorMode === 'color'
        ? `Semua halaman terpilih berwarna (${pageCount} per set)`
        : `Per set sesuai urutan halaman terpilih: 1–${mixedBwEnd} hitam putih, ${mixedBwEnd + 1}–${pageCount} warna`

  const message = useMemo(() => {
    if (!customerName.trim() || !deliverTo || deliverToZoneUnknown || expired) return ''
    return buildPrintWaMessage({
      customerName: customerName.trim(),
      deliverToName: deliverToRichName || deliverToLabel || deliverToZone?.name || '',
      deliverToPlace: deliverTo,
      files,
      copies,
      duplex,
      pageCount,
      paperLabel,
      weightLabel,
      colorLabel,
      finishingLabel,
      printCost: estimate.printCost + estimate.finishingCost,
      deliveryFee: estimate.deliveryFee.total,
      total: estimate.total,
    })
  }, [
    customerName,
    deliverTo,
    deliverToZoneUnknown,
    deliverToRichName,
    deliverToLabel,
    deliverToZone,
    expired,
    files,
    copies,
    duplex,
    pageCount,
    paperLabel,
    weightLabel,
    colorLabel,
    finishingLabel,
    estimate,
  ])

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border-2 border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <p className="text-xs font-bold text-neutral-600 uppercase tracking-wide dark:text-neutral-300">
          🧾 Estimasi biaya
        </p>
        <div className="my-3 space-y-1 text-sm">
          {files.map((f, i) => (
            <p key={f.link} className="break-all">
              {i + 1}. {f.name} · {f.range.trim() || 'Semua halaman'}
            </p>
          ))}
          <p>
            {copies} salinan tiap PDF · {duplex ? 'Bolak-balik' : 'Satu sisi'} · {sheets} lembar
          </p>
          <p>
            {paperLabel} · {weightLabel} · {colorLabel}
          </p>
        </div>
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-neutral-600 dark:text-neutral-300">
              Cetak {estimate.bwPages} hal B&W × {formatIDR(500)} + {estimate.colorPages} hal warna ×{' '}
              {formatIDR(2000)}
            </span>
            <span className="font-bold tabular-nums">{formatIDR(estimate.printCost)}</span>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-neutral-600 dark:text-neutral-300">
              {finishingEmoji} {finishingLabel} × {files.length * copies}
            </span>
            <span className="font-bold tabular-nums">{formatIDR(estimate.finishingCost)}</span>
          </div>
          <div className="border-t border-dashed border-neutral-200 dark:border-neutral-700" />
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-neutral-600 dark:text-neutral-300">
              Ongkir ke {deliverTo?.label ?? deliverToZone?.name ?? 'zona tujuan'}
            </span>
            <span className="font-bold tabular-nums">{formatIDR(estimate.deliveryFee.total)}</span>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs text-neutral-400 dark:text-neutral-500">
              (base {formatIDR(estimate.deliveryFee.base)} + cas print{' '}
              {formatIDR(estimate.deliveryFee.casPrint)})
            </span>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t-2 border-neutral-200 pt-3 dark:border-neutral-700">
          <span className="text-sm font-extrabold">Estimasi total (Tunai)</span>
          <span className="text-lg font-extrabold text-brand-600 tabular-nums dark:text-brand-400">
            {formatIDR(estimate.total)}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-sm font-semibold">Antar ke mana? 📍</span>
        <LocationPicker
          id="deliver-to"
          value={deliverTo}
          onChange={(next) => onChange({ deliverTo: next })}
          placeholder="Pilih lokasi antar…"
          title="Pilih lokasi antar"
        />
        <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
          Cari alamat, geser pin di peta, pakai GPS, atau pilih zona populer — tarif tetap dihitung dari zona
          terdekat.
        </p>
        {deliverToZoneUnknown && (
          <p
            className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300"
            role="alert"
          >
            Zona tujuan tak dikenal — estimasi ongkir belum valid. Pilih ulang lokasi antar ya.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label className="block space-y-1.5">
          <span className="flex items-center gap-1.5 text-sm font-semibold">
            Nama kamu <span aria-hidden>✍️</span>
          </span>
          <input
            type="text"
            value={customerName}
            onChange={(event) => onChange({ customerName: event.target.value })}
            placeholder="Contoh: Budi (Fakultas Ilmu Komputer)"
            className="h-12 w-full rounded-xl border-2 border-neutral-200 bg-white px-4 text-sm font-semibold text-neutral-900 transition-colors focus:border-brand-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
          />
        </label>
        {!customerName.trim() && (
          <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
            Dipakai di pesan WhatsApp biar admin fotokopian tahu ini pesanan siapa.
          </p>
        )}
      </div>

      {expired ? (
        <p role="alert">Tautan kedaluwarsa. Kembali ke File dan unggah ulang.</p>
      ) : (
        <p className="text-sm">
          Tautan pertama kedaluwarsa pada {new Date(expires).toLocaleString('id-ID')}. Hanya bagikan ke
          fotokopian yang dituju.
        </p>
      )}
      {message && (
        <WhatsAppActions
          key={message}
          message={notes.trim() ? `${message}\nCatatan: ${notes.trim()}` : message}
          phone={PRINT_PARTNER.phone}
          order={{
            providerId: PRINT_PARTNER.id,
            providerName: PRINT_PARTNER.name,
            providerEmoji: PRINT_PARTNER.emoji,
            serviceLabel: 'Cetak & Antar',
            pickupName: 'Fotokopian Campus',
            dropoffName: deliverToLabel,
            total: estimate.total,
            repeat: deliverTo
              ? {
                  service: 'print',
                  dropoff: deliverTo,
                  paper,
                  weight,
                  binding,
                  colorMode,
                  mixedBwEnd,
                  copies,
                  duplex,
                }
              : undefined,
          }}
        />
      )}
    </div>
  )
}
