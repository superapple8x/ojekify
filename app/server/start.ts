import { createServer } from 'node:http'
import sirv from 'sirv'
import { printApi } from './print.ts'

const api = printApi()
const assets = sirv('dist', { single: true, etag: true })
createServer((req, res) => {
  api(req, res, () => assets(req, res))
}).listen(Number(process.env.PORT || 3000))
