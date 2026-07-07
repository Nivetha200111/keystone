// Fetch layer for the ServiceNow Scripted REST API.
//
// Two modes:
//   - Mock  (VITE_USE_MOCK=true): returns baked-in data, zero backend.
//   - Live: calls /api/proxy?path=... which injects basic auth server-side
//           (Vercel function in prod, Vite dev proxy locally). The browser
//           never sees credentials.
//
// Every endpoint is treated as optionally missing. A 404 or empty body
// resolves to { ok: true, missing: true, data: <empty> } so the UI can render
// a clear empty state instead of throwing.

import { mockCis, mockRelationships, mockTimeline, mockHealth } from './mock.js'

// Mock is the default so `npm run dev` works with zero backend. Opt into the
// live instance explicitly with VITE_USE_MOCK=false.
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const NAMESPACE = '/api/kest/keystone'

const MOCK = {
  cis: mockCis,
  relationships: mockRelationships,
  timeline: mockTimeline,
  health: mockHealth,
}

// A resource is either an array endpoint or a single object endpoint.
const RESOURCES = {
  cis: { path: `${NAMESPACE}/cis`, empty: [] },
  relationships: { path: `${NAMESPACE}/relationships`, empty: [] },
  timeline: { path: `${NAMESPACE}/timeline`, empty: [] },
  health: { path: `${NAMESPACE}/health`, empty: null },
}

// ServiceNow Scripted REST responses are sometimes wrapped in { result: ... }.
function unwrap(json) {
  if (json && typeof json === 'object' && 'result' in json && !Array.isArray(json)) {
    return json.result
  }
  return json
}

function isEmpty(data) {
  if (data == null) return true
  if (Array.isArray(data)) return data.length === 0
  if (typeof data === 'object') return Object.keys(data).length === 0
  return false
}

async function fetchResource(key) {
  const res = RESOURCES[key]
  if (!res) throw new Error(`Unknown resource: ${key}`)

  if (USE_MOCK) {
    return { ok: true, missing: false, mock: true, data: MOCK[key] }
  }

  try {
    const url = `/api/proxy?path=${encodeURIComponent(res.path)}`
    const response = await fetch(url, { headers: { Accept: 'application/json' } })

    if (response.status === 404) {
      return { ok: true, missing: true, data: res.empty }
    }
    if (!response.ok) {
      return { ok: false, missing: false, error: `HTTP ${response.status}`, data: res.empty }
    }

    const text = await response.text()
    if (!text) return { ok: true, missing: true, data: res.empty }

    let json
    try {
      json = JSON.parse(text)
    } catch {
      return { ok: false, missing: false, error: 'Malformed JSON', data: res.empty }
    }

    const data = unwrap(json)
    if (isEmpty(data)) return { ok: true, missing: true, data: res.empty }

    return { ok: true, missing: false, data }
  } catch (err) {
    return { ok: false, missing: false, error: err.message, data: res.empty }
  }
}

// Loads everything the dashboard needs in parallel. Never rejects; each slice
// carries its own ok/missing/error so sections degrade independently.
export async function loadAll() {
  const [cis, relationships, timeline, health] = await Promise.all([
    fetchResource('cis'),
    fetchResource('relationships'),
    fetchResource('timeline'),
    fetchResource('health'),
  ])
  return { cis, relationships, timeline, health, mock: USE_MOCK }
}

export { USE_MOCK }
