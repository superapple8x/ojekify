import { useEffect, useState } from 'react'
import { roadRoute, type RoadRoute } from '../lib/routing'

export function useRoadRoute(key: string) {
  const [response, setResponse] = useState<{ key: string; route?: RoadRoute }>()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    let active = true
    const timer = setTimeout(() => {
      roadRoute(key, controller.signal)
        .then((route) => {
          if (active) setResponse({ key, route })
        })
        .catch(() => {
          if (active) setResponse({ key })
        })
    }, 500)
    const timeout = setTimeout(() => controller.abort(), 8500)
    return () => {
      active = false
      clearTimeout(timer)
      clearTimeout(timeout)
      controller.abort()
    }
  }, [key, attempt])
  const current = response?.key === key ? response : undefined
  return {
    route: current?.route,
    loading: !!key && !current,
    retry: () => {
      setResponse(undefined)
      retry((n) => n + 1)
    },
  }
}
