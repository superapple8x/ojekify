import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { api, type PlaceOrderInput } from '../../api'
import { Button } from '../../components'
import { pushOrdersChanged } from '../../hooks/useOrders'
import { buildWaLink, copyToClipboard } from '../../lib/wa'

interface Props {
  message: string
  phone: string
  order: Omit<PlaceOrderInput, 'waUrl'>
}

// Mount with key={message} so edits and confirmation never carry into a new quote.
export function WhatsAppActions({ message, phone, order }: Props) {
  const [text, setText] = useState(message)
  const [opened, setOpened] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [feedback, setFeedback] = useState('')
  const link = buildWaLink(phone, text.trim())

  async function confirmSent() {
    if (!opened || saving || saved) return
    setSaving(true)
    try {
      // Save the repeatable route but never the message or document token.
      await api.placeOrder({ ...order, waUrl: buildWaLink(phone, '') })
      pushOrdersChanged()
      setSaved(true)
      setFeedback('Pesanan tersimpan. Perbarui status setelah admin membalas.')
    } catch {
      setFeedback('Gagal menyimpan riwayat. Periksa penyimpanan dan coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  if (saved)
    return (
      <p role="status" className="rounded-xl bg-brand-100 p-4 text-sm font-semibold text-brand-900">
        {feedback}
      </p>
    )

  return (
    <div className="space-y-3">
      <p className="text-xs">
        Riwayat menyimpan rute, menu dan pengaturan di perangkat ini. Perubahan teks tidak mengubah estimasi.
      </p>
      <label className="block text-sm font-bold">
        Periksa dan edit pesan
        <textarea
          rows={7}
          value={text}
          readOnly={saving}
          onChange={(e) => {
            setText(e.target.value)
            setOpened(false)
            setFeedback('')
          }}
          className="mt-2 w-full rounded-xl border border-neutral-300 p-3 text-sm font-normal dark:border-neutral-700"
        />
      </label>
      {text !== message && (
        <button
          className="min-h-10 text-sm font-bold underline"
          disabled={saving}
          onClick={() => {
            setText(message)
            setOpened(false)
            setFeedback('')
          }}
        >
          Pulihkan pesan otomatis
        </button>
      )}
      {!phone && (
        <p className="text-xs">Nomor belum terverifikasi. Pilih sendiri kontak yang benar di WhatsApp.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!text.trim()}
          variant="outline"
          onClick={async () => {
            const copied = await copyToClipboard(text)
            setFeedback(copied ? 'Pesan disalin.' : 'Salin manual dari kolom pesan.')
            if (copied) setOpened(true)
          }}
        >
          Salin
        </Button>
        <Button
          className="grow"
          disabled={!text.trim()}
          onClick={() => {
            window.open(link, '_blank', 'noopener,noreferrer')
            setOpened(true)
          }}
        >
          <MessageCircle size={17} />
          Buka WhatsApp
        </Button>
      </div>
      {opened && (
        <Button block variant="secondary" loading={saving} onClick={confirmSent}>
          Saya sudah kirim · Simpan pesanan
        </Button>
      )}
      {feedback && (
        <p role="status" className="text-sm">
          {feedback}
        </p>
      )}
    </div>
  )
}
