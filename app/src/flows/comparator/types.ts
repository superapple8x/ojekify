import type { PriceConditions, SelectedPlace, ServiceExtras, ServiceId } from '../../api'
import type { OrderDetails } from '../../lib/orderDetails'
import { createContext } from 'react'

export interface ComparatorDraft {
  info?: OrderDetails
  service: ServiceId
  pickup: SelectedPlace | null
  dropoff: SelectedPlace | null
  raining: boolean
  cashless: boolean
  extras: ServiceExtras
}

export const OrderEditor = createContext<((info: OrderDetails, extras: ServiceExtras) => void) | null>(null)

export function conditionsFromDraft(draft: ComparatorDraft, hour: number): PriceConditions {
  return {
    raining: draft.raining,
    payment: draft.cashless ? 'noncash' : 'cash',
    hour,
  }
}
