import type { PriceConditions, SelectedPlace, ServiceExtras, ServiceId } from '../../api'

export interface ComparatorDraft {
  service: ServiceId
  pickup: SelectedPlace | null
  dropoff: SelectedPlace | null
  raining: boolean
  cashless: boolean
  extras: ServiceExtras
}

export function conditionsFromDraft(draft: ComparatorDraft, hour: number): PriceConditions {
  return {
    raining: draft.raining,
    payment: draft.cashless ? 'noncash' : 'cash',
    hour,
  }
}
