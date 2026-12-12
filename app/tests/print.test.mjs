import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { PDFDocument } from 'pdf-lib'
import { printApi } from '../server/print.ts'

test('print service validates the PDF, counts pages, preserves bytes and enforces expiry', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'pj-print-'))
  const server = createServer(printApi(dir))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    server.close()
    await rm(dir, { force: true, recursive: true })
  })
  const origin = `http://127.0.0.1:${server.address().port}`
  const upload = (body) =>
    fetch(origin + '/api/print', { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body })
  assert.equal((await upload('%PDF-broken')).status, 422)
  const pdf = await PDFDocument.create()
  pdf.addPage()
  pdf.addPage()
  const bytes = await pdf.save()
  const result = await upload(bytes)
  assert.equal(result.status, 201)
  const { pageCount, path } = await result.json()
  assert.equal(pageCount, 2)
  assert.match(path, /^\/api\/print\/[a-f0-9]{64}$/)
  const download = await fetch(origin + path)
  assert.deepEqual(new Uint8Array(await download.arrayBuffer()), bytes)
  const db = new DatabaseSync(join(dir, 'print.sqlite'))
  db.exec('UPDATE documents SET expires=0')
  db.close()
  assert.equal((await fetch(origin + path)).status, 404)
})
