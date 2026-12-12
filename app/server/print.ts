import { randomBytes } from 'node:crypto'
import { execFile } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const maxBytes = 10 * 1024 * 1024
const lifetime = 24 * 60 * 60 * 1000

function countPages(data: Buffer) {
  return new Promise<number>((resolve) => {
    const parser = execFile(
      process.execPath,
      ['--max-old-space-size=128', 'server/pages.mjs'],
      { timeout: 8000, maxBuffer: 8192 },
      (error, out) => resolve(error ? 0 : Number(out)),
    )
    parser.stdin?.on('error', () => resolve(0))
    parser.stdin?.end(data)
  })
}

export function printApi(directory = process.env.PRINT_DIR || join(homedir(), '.local/share/pilihjek')) {
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(join(directory, 'print.sqlite'))
  db.exec(`PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS documents(token TEXT PRIMARY KEY, expires INTEGER, pdf BLOB)`)
  const purge = () => db.prepare('DELETE FROM documents WHERE expires <= ?').run(Date.now())
  purge()
  setInterval(purge, 60_000).unref()
  let uploading = 0
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = req.url?.split('?')[0] || ''
    if (!path.startsWith('/api/print')) return next()
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    const fail = (status: number) => {
      res.writeHead(status).end()
    }
    const token = /^\/api\/print\/([a-f0-9]{64})$/.exec(path)?.[1]
    if (token && req.method === 'GET') {
      const row = db.prepare('SELECT pdf FROM documents WHERE token=? AND expires>?').get(token, Date.now())
      if (!row) return fail(404)
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="pilihjek.pdf"',
      })
      res.end(row.pdf)
      return
    }
    if (path !== '/api/print' || req.method !== 'POST') return fail(404)
    if (req.headers['content-type'] !== 'application/pdf') return fail(415)
    const length = Number(req.headers['content-length'])
    if (!Number.isInteger(length) || length < 1 || length > maxBytes) return fail(413)
    if (uploading >= 3) return fail(429)
    uploading++
    try {
      const chunks: Buffer[] = []
      for await (const chunk of req) chunks.push(chunk)
      const data = Buffer.concat(chunks)
      if (data.length !== length || !data.subarray(0, 5).equals(Buffer.from('%PDF-'))) return fail(422)
      const pageCount = await countPages(data)
      if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 500) return fail(422)
      purge()
      const usage = db.prepare('SELECT COALESCE(SUM(length(pdf)),0) AS used FROM documents').get()
      if (Number(usage?.used) + length > 100 * maxBytes) return fail(507)
      const id = randomBytes(32).toString('hex')
      const expires = Date.now() + lifetime
      db.prepare('INSERT INTO documents VALUES (?,?,?)').run(id, expires, data)
      res.writeHead(201, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ path: `/api/print/${id}`, pageCount, expires }))
    } catch {
      fail(500)
    } finally {
      uploading--
    }
  }
}
