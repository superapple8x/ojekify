import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { useTheme } from '../../hooks/useTheme'
import { cn } from '../../lib/cn'

export interface MapCanvasProps {
  center: { lat: number; lng: number }
  zoom?: number
  marker: { lat: number; lng: number } | null
  onMarkerChange: (pos: { lat: number; lng: number }) => void
  className?: string
  interactive?: boolean
  destination?: { lat: number; lng: number }
  path?: [number, number][]
  onDestinationChange?: MapCanvasProps['onMarkerChange']
}

// Plain OSM standard tiles for both themes — keyless. CARTO basemaps
// (basemaps.cartocdn.com) now stamp "API KEY REQUIRED" watermarks without a
// registered key, so they can't be used here. Dark mode is done with a CSS
// filter on the tile pane (see .pilihjek-tiles-dark in index.css) — markers
// live in their own pane and keep their colors.
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIB = '© OpenStreetMap contributors'

function createBrandIcon(label = ''): L.DivIcon {
  return L.divIcon({
    className: 'pilihjek-marker',
    html: `<span style="display:grid;place-items:center;width:32px;height:32px;background:${label === 'B' ? '#b83c23' : '#016449'};color:white;font-weight:800;border:3px solid white;border-radius:9999px;box-shadow:0 2px 8px #0005;font-size:16px">${label || '●'}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })
}

export function MapCanvas({
  center,
  zoom = 15,
  marker,
  onMarkerChange,
  className,
  interactive = true,
  destination,
  path,
  onDestinationChange,
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const { isDark } = useTheme()

  // Latest-callback refs: Leaflet handlers are bound once (init / marker
  // creation), so they must read current props via refs instead of closures.
  const onMarkerChangeRef = useRef(onMarkerChange)
  const interactiveRef = useRef(interactive)
  const endRef = useRef(onDestinationChange)
  useEffect(() => {
    onMarkerChangeRef.current = onMarkerChange
    interactiveRef.current = interactive
    endRef.current = onDestinationChange
  })

  // Init / destroy map
  useEffect(() => {
    if (!containerRef.current) return
    if (mapRef.current) return

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: true,
      // Service area is Indralaya + surroundings — keep users from panning
      // to nowhere and getting lost. Markers themselves may still sit
      // outside (e.g. far GPS fix); the sheet's isFar guard handles that.
      minZoom: destination ? 8 : 12,
      maxBounds: L.latLngBounds(L.latLng(-3.3, 103.9), L.latLng(-2.5, 105.3)),
      maxBoundsViscosity: 0.8,
    }).setView([center.lat, center.lng], zoom)

    L.tileLayer(TILES, {
      attribution: ATTRIB,
      maxZoom: 19,
    }).addTo(map)

    mapRef.current = map

    const onClick = (e: L.LeafletMouseEvent) => {
      if (!interactiveRef.current || endRef.current) return
      onMarkerChangeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng })
    }
    map.on('click', onClick)

    return () => {
      map.off('click', onClick)
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // init once — center/zoom handled by separate effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Marker management
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (!marker) {
      if (markerRef.current) {
        markerRef.current.remove()
        markerRef.current = null
      }
      return
    }

    if (!markerRef.current) {
      const m = L.marker([marker.lat, marker.lng], {
        draggable: interactive,
        autoPan: true,
        icon: createBrandIcon(destination ? 'A' : ''),
        title: destination ? 'A · Jemput' : 'Lokasi pilihan',
      }).addTo(map)
      m.on('dragend', () => {
        const ll = m.getLatLng()
        onMarkerChangeRef.current({ lat: ll.lat, lng: ll.lng })
      })
      markerRef.current = m
    } else {
      const ll = markerRef.current.getLatLng()
      if (ll.lat !== marker.lat || ll.lng !== marker.lng) {
        markerRef.current.setLatLng([marker.lat, marker.lng])
      }
      // update draggable state
      if (markerRef.current.dragging) {
        if (interactive) markerRef.current.dragging.enable()
        else markerRef.current.dragging.disable()
      }
    }
    // NOTE: onMarkerChange intentionally omitted — Leaflet handlers bound above
    // read it via onMarkerChangeRef, so including it would only churn
    // dragging state on every parent re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marker, interactive, destination])

  // Imperative setView when center prop changes externally (search/GPS)
  useEffect(() => {
    const map = mapRef.current
    if (!map || destination) return
    const c = map.getCenter()
    const z = map.getZoom()
    const dLat = Math.abs(c.lat - center.lat)
    const dLng = Math.abs(c.lng - center.lng)
    if (dLat > 0.0001 || dLng > 0.0001 || z !== zoom) {
      map.setView([center.lat, center.lng], zoom, { animate: true })
    }
  }, [center.lat, center.lng, zoom, destination])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !destination || !marker) return
    const start = markerRef.current
    const resetStart = () => start?.setLatLng(marker)
    start?.on('dragend', resetStart)
    const end = L.marker(destination, {
      title: 'B · Antar',
      icon: createBrandIcon('B'),
      draggable: true,
      autoPan: true,
    }).addTo(map)
    end.on('dragend', () => {
      const { lat, lng } = end.getLatLng()
      endRef.current?.({ lat, lng })
      end.setLatLng(destination)
    })
    const line = L.polyline(
      path ?? [
        [marker.lat, marker.lng],
        [destination.lat, destination.lng],
      ],
      {
        weight: 5,
        color: path ? '#047857' : '#64748b',
        dashArray: path ? undefined : '7 9',
      },
    ).addTo(map)
    const bounds = line.getBounds().extend(marker).extend(destination)
    map.fitBounds(bounds, { padding: [35, 35], maxZoom: 18, animate: false })
    return () => {
      start?.off('dragend', resetStart)
      end.remove()
      line.remove()
    }
  }, [destination, marker, path])

  // Enable/disable interaction (all handlers — a partial toggle would still
  // let touch/keyboard users move a supposedly static map)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (interactive) {
      map.dragging.enable()
      map.scrollWheelZoom.enable()
      map.doubleClickZoom.enable()
      map.touchZoom.enable()
      map.boxZoom.enable()
      map.keyboard.enable()
    } else {
      map.dragging.disable()
      map.scrollWheelZoom.disable()
      map.doubleClickZoom.disable()
      map.touchZoom.disable()
      map.boxZoom.disable()
      map.keyboard.disable()
    }
  }, [interactive])

  // Invalidate size after container resizes / sheet opens.
  // The Modal sheet animates slide-up 0.32s — measuring mid-transform yields
  // a wrong size and grey tiles, so invalidate once early (first paint) and
  // once after the animation settles. The ResizeObserver is a debounced
  // follow-up for later resizes (keyboard, rotation).
  useEffect(() => {
    const map = mapRef.current
    const el = containerRef.current
    if (!map || !el) return

    let disposed = false
    const timeouts: number[] = []
    const invalidate = () => {
      if (disposed || document.hidden) return
      map.invalidateSize()
    }

    const raf = requestAnimationFrame(() => {
      invalidate()
      timeouts.push(window.setTimeout(invalidate, 380))
    })

    let pending = false
    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (pending) return
        pending = true
        timeouts.push(
          window.setTimeout(() => {
            pending = false
            invalidate()
          }, 100),
        )
      })
      observer.observe(el)
    }

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      timeouts.forEach((t) => window.clearTimeout(t))
      observer?.disconnect()
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className={cn(
        'isolate w-full overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-800',
        isDark && 'pilihjek-tiles-dark',
        className,
      )}
      role="region"
      aria-label="Peta lokasi"
    />
  )
}
