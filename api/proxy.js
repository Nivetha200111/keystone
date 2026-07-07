// Vercel serverless function.
//
// The browser calls /api/proxy?path=/api/kest/keystone/cis. This function
// injects ServiceNow basic auth server-side and forwards the request, so
// credentials never reach the client bundle and CORS is avoided.
//
// Read-only: only GET is forwarded. Anything else is rejected.
//
// Env (set in the Vercel dashboard, server-side only):
//   SN_BASE  e.g. https://ven08793.service-now.com
//   SN_USER
//   SN_PASS

const NAMESPACE = '/api/kest/keystone'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed. This proxy is read-only.' })
  }

  const base = process.env.SN_BASE
  const user = process.env.SN_USER
  const pass = process.env.SN_PASS

  if (!base || !user || !pass) {
    return res.status(500).json({
      error: 'Proxy is not configured. Set SN_BASE, SN_USER and SN_PASS in the environment.',
    })
  }

  // Only allow forwarding within the keystone namespace.
  const rawPath = typeof req.query.path === 'string' ? req.query.path : ''
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`

  if (!path.startsWith(NAMESPACE)) {
    return res.status(400).json({ error: `Path must be within ${NAMESPACE}.` })
  }

  const token = Buffer.from(`${user}:${pass}`).toString('base64')
  const target = `${base.replace(/\/$/, '')}${path}`

  try {
    const upstream = await fetch(target, {
      headers: {
        Authorization: `Basic ${token}`,
        Accept: 'application/json',
      },
    })

    const body = await upstream.text()
    res.status(upstream.status)
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json')
    // Short cache so repeated dashboard loads don't hammer the instance.
    res.setHeader('Cache-Control', 's-maxage=15, stale-while-revalidate=60')
    return res.send(body)
  } catch (err) {
    return res.status(502).json({ error: `Upstream request failed: ${err.message}` })
  }
}
