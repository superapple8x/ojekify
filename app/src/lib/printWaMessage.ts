import type { SelectedPlace } from '../api'
import { formatIDR } from './format'
import { formatPlaceWithMapsLink } from './waMessage'

export interface PrintWaMessageInput {
  customerName: string
  deliverToName: string
  deliverToPlace?: SelectedPlace | null
  fileName: string
  pageCount: number
  paperLabel: string
  weightLabel: string
  colorLabel: string
  finishingLabel: string
  fileLink: string
  printCost: number
  deliveryFee: number
  total: number
}

export function buildPrintWaMessage(input: PrintWaMessageInput): string {
  const deliverTo = input.deliverToPlace
    ? formatPlaceWithMapsLink(input.deliverToPlace)
    : input.deliverToName
  const lines = [
    'Halo, saya mau cetak dan antar. Mohon konfirmasi tarifnya.',
    `Nama: ${input.customerName}`,
    `Antar ke: ${deliverTo}`,
    '',
    '-- PENGATURAN CETAK --',
    `File: ${input.fileName} (${input.pageCount} halaman)`,
    `Kertas: ${input.paperLabel}, ${input.weightLabel}`,
    `Warna: ${input.colorLabel}`,
    `Jilid: ${input.finishingLabel}`,
    '',
    '-- UNDUH PDF (24 jam sejak diunggah) --',
    `👉 ${input.fileLink}`,
    '(Admin: buka link ini langsung dari komputer fotokopian untuk download & cetak — tanpa download di HP.)',
    '',
    `Cetak: ~${formatIDR(input.printCost)}`,
    `Ongkir: ${formatIDR(input.deliveryFee)}`,
    `Estimasi total: ~${formatIDR(input.total)} (Tunai)`,
  ]
  return lines.join('\n')
}
