import type { SelectedPlace } from '../api'
import { formatIDR } from './format'
import { formatPlaceWithMapsLink } from './waMessage'

export interface PrintWaMessageInput {
  customerName: string
  deliverToName: string
  deliverToPlace?: SelectedPlace | null
  files: { name: string; range: string; link: string }[]
  copies: number
  duplex: boolean
  pageCount: number
  paperLabel: string
  weightLabel: string
  colorLabel: string
  finishingLabel: string
  printCost: number
  deliveryFee: number
  total: number
}

export function buildPrintWaMessage(input: PrintWaMessageInput): string {
  const deliverTo = input.deliverToPlace ? formatPlaceWithMapsLink(input.deliverToPlace) : input.deliverToName
  const lines = [
    'Halo, saya mau cetak dan antar. Mohon konfirmasi tarifnya.',
    `Nama: ${input.customerName}`,
    `Antar ke: ${deliverTo}`,
    '',
    '-- PENGATURAN CETAK --',
    `${input.files.length} PDF · ${input.pageCount} halaman per set · ${input.copies} salinan setiap PDF`,
    `${input.duplex ? 'Bolak-balik' : 'Satu sisi'} · Mulai setiap dokumen di lembar baru`,
    `Kertas: ${input.paperLabel}, ${input.weightLabel}`,
    `Warna: ${input.colorLabel}`,
    `Jilid per dokumen per salinan: ${input.finishingLabel}`,
    '',
    '-- UNDUH PDF (24 jam sejak diunggah) --',
    ...input.files.map((f, i) => `${i + 1}. ${f.name} · Halaman: ${f.range.trim() || 'semua'}\n${f.link}`),
    '(Admin: buka link ini langsung dari komputer fotokopian untuk download & cetak — tanpa download di HP.)',
    '',
    `Cetak dan jilid: ~${formatIDR(input.printCost)}`,
    `Ongkir: ${formatIDR(input.deliveryFee)}`,
    `Estimasi total: ~${formatIDR(input.total)} (Tunai)`,
  ]
  return lines.join('\n')
}
