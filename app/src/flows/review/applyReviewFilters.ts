import type { ServiceId } from '../../api'
import type { ReviewFilterState } from './ReviewFilters'

export function applyReviewFilters<T extends { serviceType: ServiceId; weather: string; orderTime: number; photos: string[]; createdAt: number; priceMatch: boolean }>(
  reviews: T[],
  filters: ReviewFilterState,
): T[] {
  let result = [...reviews]

  // Filter by service type
  if (filters.serviceType !== 'all') {
    result = result.filter((r) => r.serviceType === filters.serviceType)
  }

  // Filter by context
  if (filters.context.includes('lateNight')) {
    result = result.filter((r) => {
      const h = r.orderTime % 24
      return h >= 21 || h < 5
    })
  }
  if (filters.context.includes('rainyDay')) {
    result = result.filter((r) => r.weather.toLowerCase().includes('hujan'))
  }

  // Filter by photos
  if (filters.hasPhotos) {
    result = result.filter((r) => r.photos.filter(Boolean).length > 0)
  }

  // Sort
  switch (filters.sort) {
    case 'newest':
      result.sort((a, b) => b.createdAt - a.createdAt)
      break
    case 'highest':
      result.sort((a, b) => {
        if (a.priceMatch !== b.priceMatch) return a.priceMatch ? -1 : 1
        return b.createdAt - a.createdAt
      })
      break
    case 'lowest':
      result.sort((a, b) => {
        if (a.priceMatch !== b.priceMatch) return a.priceMatch ? 1 : -1
        return a.createdAt - b.createdAt
      })
      break
  }

  return result
}
