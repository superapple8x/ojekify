import { useContext } from 'react'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { Button, Chip } from '../../components'
import type { ServiceId, ServiceExtras } from '../../api'
import { summarizeOrder, type OrderDetails, type MenuItem } from '../../lib/orderDetails'
import { formatIDR } from '../../lib/format'
import { OrderEditor } from './types'

const style =
  'mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-neutral-300 bg-transparent px-3 py-2 text-base font-normal dark:border-neutral-700 dark:bg-neutral-900'
function Quantity({
  value,
  label,
  max = 20,
  onChange,
}: {
  value: number
  label: string
  max?: number
  onChange: (v: number) => void
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={`Kurangi ${label}`}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        className="grid size-11 place-items-center rounded-full border border-neutral-300 disabled:opacity-40"
      >
        <Minus size={15} />
      </button>
      <span className="min-w-6 text-center tabular-nums">{value}</span>
      <button
        type="button"
        aria-label={`Tambah ${label}`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className="grid size-11 place-items-center rounded-full border border-neutral-300 disabled:opacity-40"
      >
        <Plus size={15} />
      </button>
    </div>
  )
}

export function ServiceFields({
  service,
  extras,
  info = {},
}: {
  service: ServiceId
  extras: ServiceExtras
  info?: OrderDetails
}) {
  const edit = useContext(OrderEditor)!
  const change = (patch: Partial<OrderDetails>) => edit({ ...info, ...patch }, extras)
  const { purchase, error } = summarizeOrder(service, extras, info)
  function field(key: keyof OrderDetails, label: string, type = 'text', placeholder = '') {
    return (
      <label className="block">
        {label}
        <input
          className={style}
          type={type === 'money' ? 'text' : type}
          placeholder={placeholder}
          maxLength={type === 'money' ? 8 : 100}
          inputMode={type === 'money' ? 'numeric' : undefined}
          value={String(info[key] ?? '')}
          onChange={(e) =>
            change({ [key]: type === 'money' ? e.target.value.replace(/\D/g, '') : e.target.value })
          }
        />
      </label>
    )
  }
  const menu = info.menu ?? [{ name: '', price: '', quantity: extras.itemCount ?? 1 }]
  const count = menu.reduce((sum, item) => sum + item.quantity, 0)
  const update = (items: MenuItem[]) =>
    edit({ ...info, menu: items }, { itemCount: items.reduce((sum, item) => sum + item.quantity, 0) })
  const row = (index: number, patch: Partial<MenuItem>) =>
    update(menu.map((item, i) => (index === i ? { ...item, ...patch } : item)))
  const kind = extras.errandKind ?? 'other'
  return (
    <div className="space-y-3 text-sm font-semibold">
      {service === 'ride' && (
        <>
          {field('landmark', 'Patokan jemput')}
          {field('passenger', 'Catatan penumpang')}
          {field('scheduled', 'Jadwalkan jemput (WIB, opsional)', 'datetime-local')}
          {info.scheduled && (
            <button className="underline" onClick={() => change({ scheduled: '' })}>
              Jemput sekarang
            </button>
          )}
        </>
      )}
      {service === 'food' && (
        <>
          {field('restaurant', 'Restoran')}
          {menu.map((item, i) => (
            <div className="space-y-2 rounded-xl bg-neutral-100 p-3 dark:bg-neutral-800" key={i}>
              <label>
                Menu {i + 1}
                <input
                  className={style}
                  maxLength={80}
                  value={item.name}
                  onChange={(e) => row(i, { name: e.target.value })}
                />
              </label>
              <label>
                Harga satuan (Rp, opsional)
                <input
                  className={style}
                  inputMode="numeric"
                  maxLength={8}
                  value={item.price}
                  onChange={(e) => row(i, { price: e.target.value.replace(/\D/g, '') })}
                />
              </label>
              <div className="flex items-center justify-between">
                <Quantity
                  label={`porsi menu ${i + 1}`}
                  value={item.quantity}
                  max={20 - count + item.quantity}
                  onChange={(quantity) => row(i, { quantity })}
                />
                {menu.length > 1 && (
                  <button
                    className="p-3"
                    aria-label={`Hapus menu ${i + 1}`}
                    onClick={() => update(menu.filter((_, j) => i !== j))}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            disabled={count >= 20}
            onClick={() => update([...menu, { name: '', price: '', quantity: 1 }])}
          >
            Tambah menu
          </Button>
          <p>
            {count} porsi ·{' '}
            {purchase ? `Subtotal ${formatIDR(purchase)}` : 'Lengkapi harga untuk menghitung subtotal'}
          </p>
          {field('instructions', 'Instruksi dapur')}
        </>
      )}
      {service === 'send' && (
        <>
          {field('recipient', 'Nama penerima')}
          {field('phone', 'Telepon penerima', 'tel')}
          {field('contents', 'Isi paket')}
          <div className="flex flex-wrap gap-1">
            {['Kecil', 'Sedang', 'Besar'].map((size) => (
              <Chip key={size} selected={(info.size ?? 'Kecil') === size} onClick={() => change({ size })}>
                {size}
              </Chip>
            ))}
          </div>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={!!info.fragile}
              onChange={(e) => change({ fragile: e.target.checked })}
            />
            Mudah pecah
          </label>
        </>
      )}
      {service === 'jasa' && (
        <>
          {kind === 'topup' ? (
            <>
              {field('wallet', 'Dompet digital', 'text', 'Contoh: GoPay')}
              {field('account', 'Nomor tujuan', 'tel')}
            </>
          ) : kind === 'other' ? (
            <>
              <label>
                Daftar belanja / tugas
                <textarea
                  className={style}
                  maxLength={600}
                  rows={3}
                  value={info.shopping ?? ''}
                  onChange={(e) => change({ shopping: e.target.value })}
                />
              </label>
              {field('budget', 'Batas belanja (Rp, opsional)', 'money')}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                Jumlah {kind === 'gas' ? 'tabung' : 'galon'}
                <Quantity label="unit" value={info.units ?? 1} onChange={(units) => change({ units })} />
              </div>
              <div className="flex gap-2">
                {['Isi ulang', 'Beli baru'].map((label, i) => (
                  <Chip
                    key={label}
                    selected={!!extras.purchaseNew === !!i}
                    onClick={() => edit(info, { ...extras, purchaseNew: !!i })}
                  >
                    {label}
                  </Chip>
                ))}
              </div>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={!!info.container}
                  onChange={(e) => change({ container: e.target.checked })}
                />
                Ada wadah kosong
              </label>
            </>
          )}
          {Array.from({ length: extras.extraStores ?? 0 }, (_, i) => (
            <label key={i} className="block">
              Toko tambahan {i + 1}
              <input
                className={style}
                maxLength={100}
                value={info.stores?.[i] ?? ''}
                onChange={(e) => {
                  const stores = [...(info.stores ?? [])]
                  stores[i] = e.target.value
                  change({ stores })
                }}
              />
            </label>
          ))}
        </>
      )}
      {error && <p className="text-xs font-medium text-amber-800 dark:text-amber-300">{error}</p>}
    </div>
  )
}
