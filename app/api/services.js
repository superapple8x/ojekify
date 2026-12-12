// Public catalog only. Use the RLS-restricted key, never a service role.
export default async function services(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).end()
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY
  if (url && key) {
    try {
      const response = await fetch(
        new URL('/rest/v1/pilihjek_services?select=id,label,emoji,description&order=position.asc', url),
        { headers: { apikey: key }, signal: AbortSignal.timeout(5000) },
      )
      if (response.ok) {
        const rows = await response.json()
        res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300')
        return res.status(200).json(rows)
      }
      console.error('Service catalog HTTP status', response.status)
    } catch {
      console.error('Service catalog unavailable')
    }
  }
  return res.status(503).json({ error: 'Catalog unavailable' })
}
