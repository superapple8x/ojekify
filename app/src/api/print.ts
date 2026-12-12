import type { BindingId, PaperSizeId, PaperWeightId, PrintColorMode, Zone } from './types'

/**
 * Mock "fotokopian mitra" untuk order Cetak & Antar.
 * Real backend: daftar mitra fotokopian dari API + tarif ongkirnya.
 */
export const PRINT_PARTNER = {
  id: 'print-partner',
  name: 'Fotokopi Mitra',
  emoji: '🖨️',
  phone: import.meta.env.VITE_PRINT_PHONE || '',
} as const

/** Tarif per halaman (lokal kampus, mirip `print_request.txt`). */
export const PRINT_RATES = {
  bw: 500,
  color: 2_000,
} as const

export interface PrintDeliveryEstimate {
  base: number
  casPrint: number
  total: number
}

/**
 * Mock estimasi ongkir: base sesuai area tujuan + "cas print"
 * (provider menunggu di fotokopian). Real backend: hitung via aggregator.
 */
export function estimatePrintDeliveryFee(zone: Zone | undefined): PrintDeliveryEstimate {
  const base = zone && zone.area === 'luar' ? 8_000 : 6_000
  const casPrint = 2_000
  return { base, casPrint, total: base + casPrint }
}

export interface PrintJobEstimate {
  bwPages: number
  colorPages: number
  printCost: number
  finishingCost: number
  subtotal: number
  deliveryFee: PrintDeliveryEstimate
  total: number
}

/** Empty means all pages. Require ascending non-overlapping ranges in PDF order. */
export function selectedPages(range: string, pages: number): number | null {
  if (!range.trim()) return pages
  let last = 0
  let count = 0
  for (const segment of range.split(',')) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(segment.trim())
    if (!match) return null
    const from = Number(match[1]),
      to = Number(match[2] ?? match[1])
    if (from <= last || to < from || to > pages) return null
    count += to - from + 1
    last = to
  }
  return count
}

/**
 * Split-cost estimator: biaya cetak (halaman × tarif) + jilid
 * dipisah dari ongkir + cas print, lalu dijumlah jadi total.
 */
export function estimatePrintJob(
  draft: {
    colorMode: PrintColorMode
    mixedBwEnd: number
    binding: BindingId
    pageCount: number
    copies?: number
    documents?: number
  },
  zone: Zone | undefined,
): PrintJobEstimate {
  const copies = draft.copies ?? 1
  const monoPerSet =
    draft.colorMode === 'bw'
      ? draft.pageCount
      : draft.colorMode === 'mixed'
        ? Math.min(Math.max(draft.mixedBwEnd, 0), draft.pageCount)
        : 0
  const bwPages = monoPerSet * copies
  const colorPages = (draft.pageCount - monoPerSet) * copies
  const printCost = bwPages * PRINT_RATES.bw + colorPages * PRINT_RATES.color
  const finishingCost = BINDINGS_BY_ID[draft.binding].price * copies * (draft.documents ?? 1)
  const deliveryFee = estimatePrintDeliveryFee(zone)
  return {
    bwPages,
    colorPages,
    printCost,
    finishingCost,
    subtotal: printCost + finishingCost,
    deliveryFee,
    total: printCost + finishingCost + deliveryFee.total,
  }
}

export const COLOR_MODES: { id: PrintColorMode; emoji: string; label: string; description: string }[] = [
  {
    id: 'bw',
    emoji: '⚫',
    label: 'Hitam Putih',
    description: 'Seluruh halaman hitam putih — paling hemat.',
  },
  {
    id: 'color',
    emoji: '🎨',
    label: 'Full Warna',
    description: 'Seluruh halaman dicetak warna.',
  },
  {
    id: 'mixed',
    emoji: '🌗',
    label: 'Campuran',
    description: 'Sebagian hitam putih, sisanya warna (custom).',
  },
]

export const PAPER_SIZES: { id: PaperSizeId; label: string; dims: string }[] = [
  { id: 'a4', label: 'A4', dims: '21,0 × 29,7 cm' },
  { id: 'f4', label: 'F4', dims: '21,5 × 33,0 cm' },
  { id: 'a3', label: 'A3', dims: '29,7 × 42,0 cm' },
]

export const PAPER_WEIGHTS: { id: PaperWeightId; label: string }[] = [
  { id: '70', label: 'HVS 70 gr' },
  { id: '80', label: 'HVS 80 gr' },
]

export const BINDINGS: { id: BindingId; emoji: string; label: string; description: string; price: number }[] =
  [
    {
      id: 'none',
      emoji: '📎',
      label: 'Tidak ada (klip kertas)',
      description: 'Langsung diantar, disatukan paperclip.',
      price: 0,
    },
    {
      id: 'staples',
      emoji: '🖇️',
      label: 'Staples',
      description: 'Dijepret rapi di pojok kiri.',
      price: 1_000,
    },
    { id: 'tape', emoji: '📦', label: 'Jilid Lakban', description: 'Standar skripsi/laporan.', price: 5_000 },
    {
      id: 'spiral',
      emoji: '🌀',
      label: 'Jilid Spiral',
      description: 'Bisa dibuka rata, cocok dokumen sering dibaca.',
      price: 15_000,
    },
  ]

export const BINDINGS_BY_ID = Object.fromEntries(BINDINGS.map((binding) => [binding.id, binding])) as Record<
  BindingId,
  (typeof BINDINGS)[number]
>

export const DEFAULT_PRINT_DRAFT = {
  colorMode: 'bw' as PrintColorMode,
  paper: 'a4' as PaperSizeId,
  weight: '70' as PaperWeightId,
  binding: 'none' as BindingId,
}
