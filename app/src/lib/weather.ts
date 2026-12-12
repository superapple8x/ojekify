import { CAMPUS_CENTER } from '../api/zones'

export function readWeather(
  current: { time: number; precipitation: number; weather_code: number },
  now = Date.now(),
) {
  const { time, precipitation, weather_code: code } = current
  if (
    !Number.isFinite(time) ||
    Math.abs(time * 1000 - now) > 1800000 ||
    !Number.isFinite(precipitation) ||
    precipitation < 0 ||
    !Number.isInteger(code) ||
    code < 0 ||
    code > 99
  )
    throw Error('Invalid weather')
  return {
    time: time * 1000,
    rain: precipitation > 0 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95,
  }
}

let cached: ReturnType<typeof readWeather> | undefined
export async function campusWeather(signal: AbortSignal) {
  if (cached && Date.now() - cached.time < 900000) return cached
  const { lat, lng } = CAMPUS_CENTER
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=precipitation,weather_code&timeformat=unixtime`,
    { signal },
  )
  if (!response.ok) throw Error('Weather unavailable')
  cached = readWeather((await response.json()).current)
  return cached
}
