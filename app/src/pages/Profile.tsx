import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MapPin, Trash2 } from 'lucide-react'
import { PROVIDERS, SERVICES, type SelectedPlace, type ServiceId } from '../api'
import { Button, Card, Chip, LocationPicker } from '../components'
import { FavoriteButton } from '../components/FavoriteButton'
import { useFavorites } from '../hooks/useFavorites'
import { useSavedPlaces } from '../hooks/useSavedPlaces'
import { readPreferences, savePreferences, type Preferences } from '../lib/preferences'

const field =
  'mt-2 block min-h-11 w-full rounded-xl border border-neutral-300 bg-transparent p-3 text-sm font-normal dark:border-neutral-700 dark:bg-neutral-900'

export default function Profile() {
  const [prefs, setPrefs] = useState(readPreferences)
  const [feedback, setFeedback] = useState('')
  const favorites = useFavorites()
  const { places, savePlace, removePlace } = useSavedPlaces()
  const [place, setPlace] = useState<SelectedPlace | null>(null)
  const [label, setLabel] = useState('')
  function change(patch: Partial<Preferences>) {
    setPrefs({ ...prefs, ...patch })
    setFeedback('')
  }
  function favoriteService(id: ServiceId) {
    const ids = prefs.favoriteServices
    change({ favoriteServices: ids.includes(id) ? ids.filter((s) => s !== id) : [...ids, id] })
  }
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold">Profil kamu</h1>
        <p className="mt-1 text-sm">Tanpa akun · Disimpan di perangkat ini.</p>
      </header>
      <Card className="space-y-4 text-sm font-semibold">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            Nama
            <input
              className={field}
              maxLength={80}
              autoComplete="name"
              value={prefs.name}
              onChange={(e) => change({ name: e.target.value })}
            />
          </label>
          <label>
            Fakultas
            <input
              className={field}
              maxLength={80}
              value={prefs.faculty}
              onChange={(e) => change({ faculty: e.target.value })}
            />
          </label>
        </div>
        <div>
          <p className="mb-2">Rumah atau kos · Jemputan awal</p>
          <LocationPicker value={prefs.home} title="Rumah atau kos" onChange={(home) => change({ home })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            Layanan awal
            <select
              className={field}
              value={prefs.service}
              onChange={(e) => change({ service: e.target.value as Preferences['service'] })}
            >
              {SERVICES.filter((s) => s.id !== 'print').map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Pembayaran
            <select
              className={field}
              value={prefs.cashless ? 'noncash' : 'cash'}
              onChange={(e) => change({ cashless: e.target.value === 'noncash' })}
            >
              <option value="cash">Tunai</option>
              <option value="noncash">Non-tunai</option>
            </select>
          </label>
        </div>
        <fieldset>
          <legend className="mb-2">Layanan favorit · Tampilkan dulu di Beranda</legend>
          <div className="flex flex-wrap gap-2">
            {SERVICES.map((s) => (
              <Chip
                key={s.id}
                selected={prefs.favoriteServices.includes(s.id)}
                onClick={() => favoriteService(s.id)}
              >
                {s.label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <label className="block">
          Catatan pengantaran untuk WhatsApp
          <textarea
            className={field}
            maxLength={400}
            value={prefs.instructions}
            onChange={(e) => change({ instructions: e.target.value })}
          />
        </label>
        <Button
          block
          onClick={() => {
            try {
              savePreferences(prefs)
              setFeedback('Preferensi tersimpan.')
            } catch {
              setFeedback('Periksa penyimpanan perangkat.')
            }
          }}
        >
          Simpan preferensi
        </Button>
        <p role="status">{feedback}</p>
      </Card>
      <Card className="space-y-3">
        <h2 className="flex items-center gap-2 font-bold">
          <Heart size={18} />
          Jasa favorit
        </h2>
        {PROVIDERS.filter((p) => favorites.includes(p.id)).map((p) => (
          <div key={p.id} className="flex items-center justify-between">
            <Link className="font-semibold" to={`/provider/${p.id}`}>
              {p.name} ↗
            </Link>
            <FavoriteButton provider={p} />
          </div>
        ))}
        <Link className="inline-block py-2 text-sm font-bold underline" to="/provider">
          Jelajahi jasa
        </Link>
      </Card>
      <Card className="space-y-3">
        <h2 className="flex items-center gap-2 font-bold">
          <MapPin size={18} />
          Tempat tersimpan
        </h2>
        {places.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate">
              {p.label} · {p.detail}
            </span>
            <button className="p-3" aria-label={`Hapus ${p.label}`} onClick={() => removePlace(p.id)}>
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        <LocationPicker
          title="Tambah tempat"
          placeholder="Tambah tempat…"
          value={place}
          onChange={setPlace}
        />
        {place && (
          <>
            <input
              aria-label="Nama tempat"
              placeholder={place.label}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={40}
              className={field}
            />
            <Button
              onClick={() => {
                savePlace(label.trim() || place.label, place)
                setPlace(null)
                setLabel('')
              }}
            >
              Simpan tempat
            </Button>
          </>
        )}
      </Card>
    </div>
  )
}
