import type {
  ApiClient,
  AppNotification,
  ComparisonResult,
  DisputeReport,
  DisputeSubmissionInput,
  DueReviewHook,
  IndividualReview,
  LeaderboardEntry,
  OrderItem,
  OrderStatus,
  PlaceOrderInput,
  Provider,
  ProviderReview,
  Quote,
  QuoteRequest,
  ReviewSubmission,
  ReviewSubmissionInput,
  ServiceMeta,
  Zone,
} from './types'
import { PROVIDERS, SERVICES } from './providers'
import { ZONES } from './zones'
import { compareQuotes, computeQuote } from './priceEngine'
import { LEADERBOARD, LEADERBOARD_WEEK, REVIEWS, INDIVIDUAL_REVIEWS } from './reviews'

export type {
  ApiClient,
  AppNotification,
  BindingId,
  CasRules,
  ComparisonResult,
  ComparisonRow,
  DisputeKind,
  DisputeReport,
  DisputeSubmissionInput,
  DueReviewHook,
  ErrandKind,
  FareBand,
  IndividualReview,
  ItemCas,
  LeaderboardEntry,
  NightCas,
  NotificationKind,
  OrderItem,
  OrderStatus,
  PaperSizeId,
  PaperWeightId,
  PaymentMethod,
  PlaceOrderInput,
  PlaceSource,
  PriceConditions,
  PrintColorMode,
  Provider,
  ProviderReview,
  ProviderTier,
  Quote,
  QuoteRequest,
  ReceiptLine,
  ResultTag,
  ReviewPillars,
  ReviewSubmission,
  ReviewSubmissionInput,
  PriceHonestyRating,
  ItemSafetyRating,
  SelectedPlace,
  SpeedRating,
  ServiceExtras,
  ServiceId,
  ServiceMeta,
  TopupTier,
  VibeTag,
  VibeTagCount,
  VibeTagKind,
  WaFieldId,
  WaTemplate,
  Zone,
  ZoneArea,
} from './types'
export { CAMPUS_CENTER, ZONES, ZONES_BY_ID, getZone } from './zones'
export { PROVIDERS, PROVIDERS_BY_ID, SERVICES, ERRAND_KINDS, VIBE_TAGS } from './providers'
export { computeQuote, compareQuotes, distanceKm, getQuote } from './priceEngine'
export { REVIEWS, REVIEWS_BY_PROVIDER, INDIVIDUAL_REVIEWS, LEADERBOARD, LEADERBOARD_WEEK } from './reviews'
export { BINDINGS, BINDINGS_BY_ID, COLOR_MODES, DEFAULT_PRINT_DRAFT, PAPER_SIZES, PAPER_WEIGHTS, PRINT_PARTNER, PRINT_RATES, estimatePrintDeliveryFee, estimatePrintJob } from './print'
export type { PrintDeliveryEstimate, PrintJobEstimate } from './print'

const latencyMs = () => 80 + Math.round(Math.random() * 220)

function simulateNetwork<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(value)), latencyMs())
  })
}

/**
 * Swap point: ganti instance `api` di bawah dengan client backend nyata
 * yang mengimplementasikan interface `ApiClient`. Tidak ada komponen lain
 * yang boleh import data mock secara langsung.
 */

const ORDERS_KEY = 'pilihjek-orders'
const NOTIFICATIONS_KEY = 'pilihjek-notifications'
const REVIEWS_KEY = 'pilihjek-reviews'
const INDIVIDUAL_REVIEWS_KEY = 'pilihjek-individual-reviews'
const DISPUTES_KEY = 'pilihjek-disputes'

// Review hook: 45 menit setelah selesai, mock "push" menawarkan review.
const REVIEW_HOOK_MS = 45 * 60 * 1000

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    if (key === ORDERS_KEY) throw new Error('Riwayat tidak dapat disimpan')
  }
}

export class MockApiClient implements ApiClient {
  async getServices(): Promise<ServiceMeta[]> {
    try {
      const response = await fetch('/api/services', { signal: AbortSignal.timeout(8000) })
      if (response.ok) {
        const rows = await response.json()
        // Pricing and navigation require exactly one entry per supported service.
        if (Array.isArray(rows) && rows.length === SERVICES.length &&
          SERVICES.every(service => rows.some(row => row?.id === service.id)) &&
          rows.every(row => [row.label, row.emoji, row.description].every(
            value => typeof value === 'string' && value.trim().length > 0,
          ))) return rows
      }
    } catch {
      // Local Vite and offline sessions use the bundled catalog.
    }
    return structuredClone(SERVICES)
  }

  getZones(): Promise<Zone[]> {
    return simulateNetwork(ZONES)
  }

  getProviders(): Promise<Provider[]> {
    return simulateNetwork(PROVIDERS)
  }

  getProvider(id: string): Promise<Provider | undefined> {
    return simulateNetwork(PROVIDERS.find((provider) => provider.id === id))
  }

  getReviews(): Promise<ProviderReview[]> {
    return simulateNetwork(REVIEWS)
  }

  getReview(providerId: string): Promise<ProviderReview | undefined> {
    return simulateNetwork(REVIEWS.find((review) => review.providerId === providerId))
  }

  getIndividualReviews(providerId: string): Promise<IndividualReview[]> {
    const stored = readStore<IndividualReview[]>(INDIVIDUAL_REVIEWS_KEY, [])
    const seeded = INDIVIDUAL_REVIEWS.filter((r) => r.providerId === providerId)
    const merged = [...seeded, ...stored.filter((r) => r.providerId === providerId)]
    return simulateNetwork(merged)
  }

  getLeaderboard(): Promise<LeaderboardEntry[]> {
    return simulateNetwork(LEADERBOARD)
  }

  getLeaderboardWeek(): Promise<string> {
    return simulateNetwork(LEADERBOARD_WEEK)
  }

  submitReview(input: ReviewSubmissionInput): Promise<ReviewSubmission> {
    const submission: ReviewSubmission = {
      id: `RVT-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      createdAt: Date.now(),
      ...input,
    }
    writeStore(REVIEWS_KEY, [...readStore<ReviewSubmission[]>(REVIEWS_KEY, []), submission])
    writeStore(INDIVIDUAL_REVIEWS_KEY, [...readStore<IndividualReview[]>(INDIVIDUAL_REVIEWS_KEY, []), submission])
    return simulateNetwork(submission)
  }

  reportDispute(input: DisputeSubmissionInput): Promise<DisputeReport> {
    const report: DisputeReport = {
      id: `DSP-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      providerId: input.providerId,
      kind: input.kind,
      at: Date.now(),
    }
    writeStore(DISPUTES_KEY, [...readStore<DisputeReport[]>(DISPUTES_KEY, []), report])
    const notification: AppNotification = {
      id: `NOT-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      kind: 'dispute-logged',
      title: 'Laporan diterima 📮',
      body: `Kami catat: ${input.providerName} ${input.providerEmoji} — laporan disimpan di perangkat ini.`,
      at: Date.now(),
      read: false,
    }
    writeStore(NOTIFICATIONS_KEY, [
      ...readStore<AppNotification[]>(NOTIFICATIONS_KEY, []),
      notification,
    ])
    return simulateNetwork(report)
  }

  getDisputes(): Promise<DisputeReport[]> {
    return simulateNetwork(readStore<DisputeReport[]>(DISPUTES_KEY, []))
  }

  getQuote(providerId: string, request: QuoteRequest): Promise<Quote | undefined> {
    const provider = PROVIDERS.find((candidate) => candidate.id === providerId)
    if (!provider) return simulateNetwork(undefined)
    return simulateNetwork(computeQuote(provider, request))
  }

  compareQuote(request: QuoteRequest): Promise<ComparisonResult> {
    return simulateNetwork(compareQuotes(PROVIDERS, request))
  }

  placeOrder(input: PlaceOrderInput): Promise<OrderItem> {
    const order: OrderItem = {
      id: `OPS-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      createdAt: Date.now(),
      status: 'pending',
      ...input,
      reviewPendingAt: null,
    }
    writeStore(ORDERS_KEY, [...readStore<OrderItem[]>(ORDERS_KEY, []), order])
    const notification: AppNotification = {
      id: `NOT-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      kind: 'order-confirmed',
      title: 'Order via WhatsApp tercatat 📦',
      body: `${order.serviceLabel}: ${order.pickupName} → ${order.dropoffName} • ${order.providerName}`,
      at: order.createdAt,
      read: false,
    }
    writeStore(NOTIFICATIONS_KEY, [
      ...readStore<AppNotification[]>(NOTIFICATIONS_KEY, []),
      notification,
    ])
    return simulateNetwork(order)
  }

  getOrders(): Promise<OrderItem[]> {
    return Promise.resolve(readStore<OrderItem[]>(ORDERS_KEY, []).filter(order => !order.id.startsWith('OPS-DEMO-')))
  }

  updateOrderStatus(orderId: string, next: OrderStatus): Promise<OrderItem | undefined> {
    const orders = readStore<OrderItem[]>(ORDERS_KEY, [])
    const order = orders.find((candidate) => candidate.id === orderId)
    if (!order) return simulateNetwork(undefined)
    const ALLOWED_NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
      pending: ['proses', 'selesai', 'dibatalkan'],
      proses: ['selesai', 'dibatalkan'],
    }
    if (!ALLOWED_NEXT[order.status]?.includes(next)) return simulateNetwork(undefined)
    const canReview = next === 'selesai' && PROVIDERS.some(p => p.id === order.providerId)
    const updated: OrderItem = { ...order, status: next, reviewPendingAt: canReview ? Date.now() + REVIEW_HOOK_MS : null }
    writeStore(
      ORDERS_KEY,
      orders.map((candidate) => (candidate.id === orderId ? updated : candidate)),
    )
    return simulateNetwork(updated)
  }

  getNotifications(): Promise<AppNotification[]> {
    return simulateNetwork(readStore<AppNotification[]>(NOTIFICATIONS_KEY, []))
  }

  markNotificationsRead(): Promise<void> {
    const all = readStore<AppNotification[]>(NOTIFICATIONS_KEY, []).map((notification) => ({
      ...notification,
      read: true,
    }))
    writeStore(NOTIFICATIONS_KEY, all)
    return simulateNetwork(undefined)
  }

  getDueReviewHooks(now: number): Promise<DueReviewHook[]> {
    const hooks: DueReviewHook[] = readStore<OrderItem[]>(ORDERS_KEY, [])
      .filter((order) => order.status === 'selesai' && order.reviewPendingAt !== null && order.reviewPendingAt <= now)
      .map((order) => ({
        orderId: order.id,
        providerId: order.providerId,
        providerName: order.providerName,
        providerEmoji: order.providerEmoji,
        total: order.total,
      }))
    return simulateNetwork(hooks)
  }

  deliverReviewHook(orderId: string): Promise<AppNotification> {
    const orders = readStore<OrderItem[]>(ORDERS_KEY, [])
    const order = orders.find((candidate) => candidate.id === orderId)
    if (!order) throw new Error(`Order tidak ditemukan: ${orderId}`)
    writeStore(
      ORDERS_KEY,
      orders.map((candidate) =>
        candidate.id === orderId ? { ...candidate, reviewPendingAt: null } : candidate,
      ),
    )
    const notification: AppNotification = {
      id: `NOT-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      kind: 'review-hook',
      title: `Review ${order.providerName}? ⭐`,
      body: `Did ${order.providerName} save the day? Nilai sekarang — ulasanmu bantu mahasiswa lain milih.`,
      at: Date.now(),
      read: false,
    }
    writeStore(NOTIFICATIONS_KEY, [
      ...readStore<AppNotification[]>(NOTIFICATIONS_KEY, []),
      notification,
    ])
    return simulateNetwork(notification)
  }
}

export const api: ApiClient = new MockApiClient()
