import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())
const { api, computeQuote, PROVIDERS_BY_ID, compareQuotes } = await vite.ssrLoadModule('/src/api/index.ts')
const kuy = PROVIDERS_BY_ID['kuy-jek']
const route = {
  pickupZoneId: 'fak-teknik',
  dropoffZoneId: 'pasar-pagi',
  service: 'ride',
  conditions: { hour: 12, payment: 'cash', raining: false },
}
const quote = (overrides) => computeQuote(kuy, { ...route, ...overrides })

test('Kuy poster rates override distance only on supported routes', () => {
  assert.equal(quote({}).total, 7000)
  assert.equal(quote({ pickupZoneId: 'asrama-putih' }).total, 8000)
  assert.equal(quote({ dropoffZoneId: 'fak-ekonomi' }).total, 6000)
  assert.equal(quote({ service: 'food', dropoffZoneId: 'griya-sejahtera' }).total, 6000)
  assert.match(quote({ pickup: { lat: -2.92, lng: 104.66 } }).lines[0].label, /Simulasi/)
  assert.equal(compareQuotes([{ ...kuy, fares: {} }, kuy], route).rows.length, 1)
})

test('road distance changes distance bands but not the fixed tariff', () => {
  assert.equal(quote({ roadKm: 8 }).total, 7000)
  assert.equal(quote({ roadKm: 8, dropoffZoneId: 'alun-alun' }).total, 15000)
  const fallback = quote({ roadKm: NaN, dropoffZoneId: 'alun-alun' })
  assert.equal(fallback.total, quote({ dropoffZoneId: 'alun-alun' }).total)
  assert.match(fallback.lines[0].label, /lurus/)
})

test('rain excludes rides, night wraps at midnight, and fees stack', () => {
  for (const [hour, total] of [
    [21, 7000],
    [22, 9000],
    [0, 9000],
    [5, 9000],
    [6, 7000],
  ]) {
    assert.equal(quote({ conditions: { hour, raining: true, payment: 'cash' } }).total, total)
  }
  assert.equal(
    quote({
      service: 'food',
      conditions: { hour: 23, raining: true, payment: 'noncash' },
      extras: { itemCount: 11 },
    }).total,
    14000,
  )
})

test('default top-up is priced, stale values never leak into other services', () => {
  const errand = (extras) => quote({ service: 'jasa', extras }).total
  const base = errand({})
  assert.equal(errand({ errandKind: 'topup', extraStores: 3 }), base + 1000)
  assert.equal(errand({ errandKind: 'topup', topupAmount: 200000 }), base + 3000)
  assert.equal(errand({ errandKind: 'other', topupAmount: 50000 }), base)
  assert.equal(quote({ extras: { itemCount: 12, extraStores: 3, topupAmount: 50000 } }).total, 7000)
})

test('first order survives history initialization; only completed orders trigger reviews', async () => {
  const store = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
  })
  const input = {
    providerId: kuy.id,
    providerName: kuy.name,
    providerEmoji: kuy.emoji,
    serviceLabel: 'Ojek',
    total: 7000,
    pickupName: 'Fakultas Teknik',
    dropoffName: 'Pasar Pagi',
    waUrl: 'https://wa.me/',
  }
  const first = await api.placeOrder(input)
  assert.deepEqual(await api.getOrders(), [first])
  await api.updateOrderStatus(first.id, 'dibatalkan')
  assert.equal(await api.updateOrderStatus(first.id, 'selesai'), undefined)
  const second = await api.placeOrder(input)
  await api.updateOrderStatus(second.id, 'proses')
  assert.deepEqual(await api.getDueReviewHooks(Infinity), [])
  await api.updateOrderStatus(second.id, 'selesai')
  assert.deepEqual(
    (await api.getDueReviewHooks(Infinity)).map((h) => h.orderId),
    [second.id],
  )
})
