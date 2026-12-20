// Separate from the static site. Bind DB to a dedicated Cloudflare D1 database.
const origin = 'https://pranatma.com'
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex',
}
function reply(status) {
  return Response.json({ accepted: status === 200 }, { status, headers })
}

async function address(request) {
  if (
    !request.body ||
    !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') || '')
  )
    return
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let size = 0,
    body = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 1024) {
      await reader.cancel()
      return
    }
    body += decoder.decode(value, { stream: true })
  }
  const data = JSON.parse(body + decoder.decode())
  if (typeof data?.email !== 'string' || Object.keys(data).length !== 1) return
  const email = data.email.trim()
  if (email.length > 254 || !/^[-A-Za-z0-9_+.%']{1,64}@[a-z0-9.-]+\.[a-z]{2,63}$/i.test(email))
    return
  if (email.includes('..') || email.startsWith('.') || email.includes('.@')) return
  if (
    email
      .split('@')[1]
      .split('.')
      .some((label) => label.length > 63 || !label || label.startsWith('-') || label.endsWith('-'))
  )
    return
  return email
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.hostname === 'www.pranatma.com') {
      url.host = 'pranatma.com'
      url.port = ''
      url.protocol = 'https:'
      return Response.redirect(url.href, 308)
    }
    if (url.origin !== 'https://launch.pranatma.com' || url.pathname !== '/notify')
      return reply(404)
    if (request.headers.get('Origin') !== origin) return reply(403)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (request.method !== 'POST') return reply(405)
    const email = await address(request).catch(() => undefined)
    if (!email) return reply(400)
    try {
      // The limiter sees a short-lived counter key. Never write IPs to the list.
      const { success } = await env.SIGNUP_LIMIT.limit({
        key: request.headers.get('CF-Connecting-IP') || 'unknown',
      })
      if (!success) return reply(429)
      await env.DB.prepare(
        'INSERT INTO subscribers (email) VALUES (?) ON CONFLICT(email) DO NOTHING',
      )
        .bind(email)
        .run()
      return reply(200)
    } catch {
      return reply(503)
    }
  },
}
