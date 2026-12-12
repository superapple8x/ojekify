import { Heart } from 'lucide-react'
import type { Provider } from '../api'
import { toggleFavorite, useFavorites } from '../hooks/useFavorites'

export function FavoriteButton({ provider }: { provider: Provider }) {
  const active = useFavorites().includes(provider.id)
  return (
    <button
      type="button"
      aria-label={`Favorit ${provider.name}`}
      aria-pressed={active}
      onClick={() => toggleFavorite(provider.id)}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-600 hover:text-rose-600 aria-pressed:bg-rose-100 aria-pressed:text-rose-700 dark:bg-neutral-800 dark:text-neutral-300 dark:aria-pressed:bg-rose-950 dark:aria-pressed:text-rose-300"
    >
      <Heart aria-hidden size={20} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
