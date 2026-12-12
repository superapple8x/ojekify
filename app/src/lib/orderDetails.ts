import type { ServiceExtras, ServiceId } from '../api/types'
import { formatIDR } from './format'

export interface MenuItem {
  name: string
  quantity: number
  price: string
}
export interface OrderDetails {
  landmark?: string
  passenger?: string
  scheduled?: string
  restaurant?: string
  menu?: MenuItem[]
  instructions?: string
  recipient?: string
  phone?: string
  contents?: string
  size?: string
  fragile?: boolean
  stores?: string[]
  shopping?: string
  budget?: string
  wallet?: string
  account?: string
  units?: number
  container?: boolean
}

export function summarizeOrder(
  service: ServiceId,
  extras: ServiceExtras,
  info: OrderDetails = {},
  now = Date.now(),
) {
  const lines: string[] = []
  let error = ''
  let purchase = 0
  let hour: number | undefined
  const add = (label: string, value?: string) => {
    if (value?.trim()) lines.push(`${label}: ${value.trim()}`)
  }
  if (service === 'ride') {
    add('Patokan jemput', info.landmark)
    add('Penumpang', info.passenger)
    if (info.scheduled) {
      const time = Date.parse(`${info.scheduled}+07:00`)
      if (!Number.isFinite(time) || time <= now) error = 'Pilih waktu jemput mendatang (WIB).'
      else {
        hour = Number(info.scheduled.slice(11, 13))
        add('Permintaan jemput', `${info.scheduled.replace('T', ' ')} WIB (mohon konfirmasi)`)
      }
    }
  } else if (service === 'food') {
    add('Restoran', info.restaurant)
    const menu = info.menu ?? []
    if (!info.restaurant?.trim() || !menu.length || menu.some((item) => !item.name.trim()))
      error = 'Lengkapi restoran dan nama setiap menu.'
    const priced = menu.length > 0 && menu.every((item) => item.price !== '' && Number(item.price) > 0)
    for (const item of menu) {
      lines.push(
        `• ${item.quantity} × ${item.name.trim()}${item.price ? ` @ ${formatIDR(Number(item.price))}` : ''}`,
      )
      if (priced) purchase += item.quantity * Number(item.price)
    }
    if (purchase) add('Subtotal makanan', formatIDR(purchase))
    add('Instruksi dapur', info.instructions)
  } else if (service === 'send') {
    if (!info.recipient?.trim() || !info.contents?.trim() || !validPhone(info.phone))
      error = 'Isi penerima, nomor telepon dan isi paket.'
    add('Penerima', info.recipient)
    add('Telepon', info.phone)
    add('Isi paket', info.contents)
    add('Ukuran', info.size ?? 'Kecil')
    if (info.fragile) lines.push('Mudah pecah · tangani dengan hati-hati')
  } else if (service === 'jasa') {
    if (extras.errandKind === 'topup') {
      if (!info.wallet?.trim() || !validPhone(info.account))
        error = 'Isi dompet digital dan nomor tujuan yang benar.'
      add('Dompet digital', info.wallet)
      add('Nomor tujuan', info.account)
      purchase = extras.topupAmount ?? 50_000
      add('Nominal top-up', formatIDR(purchase))
    } else if (extras.errandKind === 'gas' || extras.errandKind === 'galon') {
      add('Jumlah', `${info.units ?? 1} ${extras.errandKind === 'gas' ? 'tabung' : 'galon'}`)
      add('Jenis', extras.purchaseNew ? 'Beli baru' : 'Isi ulang')
      add('Wadah kosong', info.container ? 'Ada' : 'Tidak ada')
      lines.push('Mohon konfirmasi harga barang dan biaya per unit.')
    } else {
      if (!info.shopping?.trim()) error = 'Isi daftar belanja atau tugas.'
      add('Daftar belanja / tugas', info.shopping)
      if (info.budget) add('Batas belanja', formatIDR(Number(info.budget)))
    }
    for (let i = 0; i < (extras.extraStores ?? 0); i++) {
      if (!info.stores?.[i]?.trim()) error = 'Isi nama setiap toko tambahan.'
      add(`Toko tambahan ${i + 1}`, info.stores?.[i])
    }
  }
  return { text: lines.join('\n'), error, purchase, hour }
}

function validPhone(phone = '') {
  return /^\+?\d{8,15}$/.test(phone.replace(/[\s()-]/g, ''))
}
