export interface RoadRoute {
  km: number
  minutes: number
  path: [number, number][]
}
type Point = { lat: number; lng: number }
const routes = new Map<string, RoadRoute>()

export function routeKey(start: Point, end: Point) {
  return [start, end].map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(';')
}

export async function roadRoute(key: string, signal: AbortSignal): Promise<RoadRoute> {
  const cached = routes.get(key)
  if (cached) return cached
  const base = import.meta.env.VITE_OSRM_URL || 'https://router.project-osrm.org'
  const response = await fetch(`${base}/route/v1/driving/${key}?overview=full&geometries=geojson`, {
    signal,
    referrerPolicy: 'no-referrer',
  })
  if (!response.ok) throw new Error('Routing unavailable')
  const body = await response.json()
  const route = body.routes?.[0]
  const coords = route?.geometry?.coordinates
  if (
    body.code !== 'Ok' ||
    !Number.isFinite(route?.distance) ||
    route.distance <= 0 ||
    !Number.isFinite(route.duration) ||
    route.duration <= 0 ||
    !Array.isArray(coords) ||
    coords.length < 2 ||
    !coords.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) ||
    body.waypoints?.some((p: { distance: number }) => p.distance > 300)
  )
    throw new Error('No nearby road')
  const result: RoadRoute = {
    km: route.distance / 1000,
    minutes: Math.ceil(route.duration / 60),
    path: coords.map(([lng, lat]) => [lat, lng]),
  }
  if (routes.size >= 30) routes.delete(routes.keys().next().value!)
  routes.set(key, result)
  return result
}
