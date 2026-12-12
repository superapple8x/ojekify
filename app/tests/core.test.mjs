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
const { summarizeOrder } = await vite.ssrLoadModule('/src/lib/orderDetails.ts')
const { buildWaMessage } = await vite.ssrLoadModule('/src/lib/waMessage.ts')
const { selectedPages, estimatePrintJob } = await vite.ssrLoadModule('/src/api/print.ts')
const { readWeather } = await vite.ssrLoadModule('/src/lib/weather.ts')

test('scheduled pickups use WIB for night fees and reject past requests', () => {
  const scheduled = '2026-12-10T23:00'
  const now = Date.parse('2026-12-10T15:59Z')
  const ride = summarizeOrder('ride', {}, { scheduled }, now)
  assert.equal(ride.hour, 23)
  assert.ok(quote({ conditions: { ...route.conditions, hour: ride.hour } }).total > quote({}).total)
  assert.ok(summarizeOrder('ride', {}, { scheduled }, now + 60000).error)
})

test('WhatsApp food totals require all menu prices and exclude other services', () => {
  const menu = [
    { name: 'Nasi', quantity: 2, price: '15000' },
    { name: 'Teh', quantity: 1, price: '' },
  ]
  const info = { restaurant: 'Warung', menu, account: '081234567890' }
  assert.equal(summarizeOrder('food', {}, info).purchase, 0)
  menu[1].price = '5000'
  const { text, purchase } = summarizeOrder('food', {}, info)
  assert.equal(purchase, 35000)
  const fare = quote({ service: 'food', extras: { itemCount: 3 } })
  const message = buildWaMessage({ provider: kuy, quote: fare, purchase, orderDetails: text })
  assert.match(message, /2 × Nasi/)
  assert.ok(message.endsWith((fare.total + purchase).toLocaleString('id-ID')))
  assert.doesNotMatch(message, /081234567890/)
})

test('package and wallet contact checks, refill versus new container', () => {
  const info = { recipient: 'Ani', contents: 'Buku', phone: '123' }
  assert.ok(summarizeOrder('send', {}, info).error)
  assert.equal(summarizeOrder('send', {}, { ...info, phone: '+62 812-3456-7890' }).error, '')
  assert.ok(summarizeOrder('jasa', { errandKind: 'topup' }, { wallet: 'OVO' }).error)
  const gas = (purchaseNew) => quote({ service: 'jasa', extras: { errandKind: 'gas', purchaseNew } }).total
  assert.equal(gas(false) - gas(true), 3000)
})

test('PDF selection validates ranges; copies multiply print and binding but not delivery', () => {
  assert.equal(selectedPages('', 10), 10)
  assert.equal(selectedPages('1-3, 5, 8-10', 10), 7)
  for (const range of ['0', '2-1', '1,1', '1-3,3-4', '11', '3,', '1.5'])
    assert.equal(selectedPages(range, 10), null)
  const estimate = estimatePrintJob({
    pageCount: 7,
    documents: 2,
    copies: 3,
    binding: 'staples',
    colorMode: 'mixed',
    mixedBwEnd: 5,
  })
  assert.equal(estimate.printCost, 19500)
  assert.equal(estimate.finishingCost, 6000)
  assert.equal(estimate.total, 33500)
})

test('campus weather rejects stale and malformed readings and recognizes drizzle', () => {
  const sample = { time: 10000, precipitation: 0, weather_code: 51 }
  assert.equal(readWeather(sample, 10000000).rain, true)
  assert.equal(readWeather({ ...sample, weather_code: 0 }, 10000000).rain, false)
  assert.throws(() => readWeather(sample, 12000000))
  assert.throws(() => readWeather({ ...sample, precipitation: null }, 10000000))
})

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

test('service catalog accepts live labels and falls back on invalid or unavailable data', async t => {
  const { SERVICES } = await vite.ssrLoadModule('/src/api/providers.ts')
  const live = SERVICES.map(s => ({ ...s, label: s.label + ' live' }))
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(live))
  assert.deepEqual(await api.getServices(), live)
  request.mock.mockImplementation(async () => Response.json([live[0], ...live.slice(0, -1)]))
  assert.deepEqual(await api.getServices(), SERVICES)
  request.mock.mockImplementation(async () => { throw new Error('offline') })
  assert.deepEqual(await api.getServices(), SERVICES)
})
