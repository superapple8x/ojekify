import { useEffect, useState } from 'react'
import { campusWeather } from '../../lib/weather'

export function CampusWeather({ rain, onApply }: { rain: boolean; onApply: (rain: boolean) => void }) {
  const [weather, setWeather] = useState<Awaited<ReturnType<typeof campusWeather>> | null>()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 7000)
    let active = true
    campusWeather(controller.signal)
      .then((value) => {
        if (active) setWeather(value)
      })
      .catch(() => {
        if (active) setWeather(null)
      })
      .finally(() => clearTimeout(timeout))
    const timer = setTimeout(() => retry((n) => n + 1), 900000)
    return () => {
      active = false
      controller.abort()
      clearTimeout(timeout)
      clearTimeout(timer)
    }
  }, [attempt])
  return (
    <div className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300" role="status">
      {weather === undefined ? (
        'Memeriksa cuaca kampus…'
      ) : weather === null ? (
        <>
          Cuaca tidak tersedia. Atur hujan manual.{' '}
          <button
            className="font-bold underline"
            onClick={() => {
              setWeather(undefined)
              retry((n) => n + 1)
            }}
          >
            Coba lagi
          </button>
        </>
      ) : (
        <>
          Estimasi kampus · {weather.rain ? 'Hujan' : 'Tidak hujan'} ·{' '}
          {new Date(weather.time).toLocaleTimeString('id-ID', {
            timeZone: 'Asia/Jakarta',
            hour: '2-digit',
            minute: '2-digit',
          })}{' '}
          WIB ·{' '}
          <a className="underline" href="https://open-meteo.com/" rel="noreferrer" target="_blank">
            Open-Meteo
          </a>
          {rain !== weather.rain && (
            <button className="block min-h-10 font-bold underline" onClick={() => onApply(weather.rain)}>
              Terapkan cuaca kampus
            </button>
          )}
        </>
      )}
    </div>
  )
}
