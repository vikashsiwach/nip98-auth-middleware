import http, { IncomingMessage, ServerResponse } from 'http'
import { Buffer } from 'buffer'
import { verifyEvent } from 'nostr-tools'

function parseNip98AuthHeader(header: string) {
  if (!header || !header.startsWith('Nostr ')) return null

  try {
    const base64 = header.slice('Nostr '.length).trim()
    const json = Buffer.from(base64, 'base64').toString('utf8')
    return JSON.parse(json)
  } catch {
    return null
  }
}

function validateNip98Event(event: any, req: IncomingMessage): boolean {
  // 1. Verify Schnorr signature
  if (!verifyEvent(event)) return false

  // 2. Check kind (NIP-98)
  if (event.kind !== 27235) return false

  // 3. Convert tags → object
  const tags: Record<string, string> = {}
  for (const tag of event.tags) {
    if (tag.length >= 2) {
      tags[tag[0]] = tag[1]
    }
  }

  // 4. Validate full URL (scheme + host + path)
  const host = req.headers['host']
  const fullUrl = `http://${host}${req.url}`
  if (!tags['u'] || tags['u'] !== fullUrl) return false

  // 5. Validate HTTP method
  if (!tags['method'] || tags['method'] !== req.method) return false

  // 6. Timestamp check — within 60-second window (anti-replay)
  const now = Math.floor(Date.now() / 1000)
  if (Math.abs(now - event.created_at) > 60) return false

  return true
}

const server = http.createServer((req: IncomingMessage, res: ServerResponse) => {
  const authHeader = req.headers['authorization']
  const header = Array.isArray(authHeader) ? authHeader[0] : authHeader || ''

  const event = parseNip98AuthHeader(header)

  if (!event) {
    res.writeHead(401, { 'Content-Type': 'text/plain' })
    return res.end('Unauthorized: Invalid Authorization header')
  }

  const isValid = validateNip98Event(event, req)

  if (isValid) {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('OK: NIP-98 signature verified')
  } else {
    res.writeHead(401, { 'Content-Type': 'text/plain' })
    res.end('Unauthorized: Verification failed')
  }
})

const PORT = 3000
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})