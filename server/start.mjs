import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes } from 'node:crypto'
import { rooms } from './rooms.mjs'
const dist = fileURLToPath(new URL('../web/dist/', import.meta.url))
const port = Number(process.env.PORT || 4212),
  origin = process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL || 'http://127.0.0.1:' + port
if (
  (process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL) &&
  (!origin.startsWith('https://') || new URL(origin).origin !== origin)
)
  throw new Error('Use an HTTPS origin without a trailing slash')
const service = rooms(process.env.PAWREPS_DB || ':memory:')
const types = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.html': 'text/html',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}
const visitors = new Map()
setInterval(() => visitors.clear(), 60000).unref()
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.url.startsWith('/room-api/')) {
    res.setHeader('Content-Type', 'application/json')
    try {
      if (
        req.method !== 'POST' ||
        req.headers.origin !== origin ||
        req.headers['content-type'] !== 'application/json'
      )
        throw Error('Same-origin JSON only')
      const client = req.socket.remoteAddress
      visitors.set(client, (visitors.get(client) || 0) + 1)
      if (visitors.get(client) > 240) throw Error('Slow down')
      let data = ''
      for await (const part of req) {
        data += part
        if (data.length > 2048) throw Error('Request too large')
      }
      const cookie = req.headers.cookie?.match(/(?:^|; *)prmember=([a-f0-9]{32})(?:;|$)/)?.[1]
      const member = cookie || randomBytes(16).toString('hex')
      if (!cookie)
        res.setHeader(
          'Set-Cookie',
          'prmember=' +
            member +
            '; Path=/room-api/; HttpOnly; SameSite=Strict; Max-Age=604800' +
            (origin.startsWith('https:') ? '; Secure' : ''),
        )
      const payload = service.call(req.url.slice(10), JSON.parse(data), member)
      res.end(JSON.stringify(payload))
    } catch (e) {
      res.statusCode = 400
      res.end(JSON.stringify({ error: e.constructor === Error && !e.code ? e.message : 'Invalid request' }))
    }
    return
  }
  try {
    if (req.method === 'HEAD' && req.url === '/') {res.end();return}
    const url = new URL(req.url, origin)
    const file = resolve(dist, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    if (!file.startsWith(resolve(dist) + sep) || req.method !== 'GET') throw Error()
    let data = await readFile(file)
    if (extname(file) === '.html')
      data = data.toString().replace('<head>', '<head><meta name="pawreps-rooms" content="enabled">')
    if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/pose/'))
      res.setHeader('Cache-Control','public, max-age=86400')
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream')
    res.end(data)
  } catch {
    res.statusCode = 404
    res.end('Not found')
  }
}).listen(port, process.env.RENDER ? '0.0.0.0' : '127.0.0.1', () =>
  console.log('Private room simulator at ' + origin),
)
