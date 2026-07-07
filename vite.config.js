import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// During `vite dev` we proxy /api/proxy to a local ServiceNow instance so the
// browser never sees credentials and CORS is avoided, mirroring the Vercel
// serverless function used in production. Only active when not using mock data.
export default defineConfig(() => {
  const target = process.env.VITE_SN_BASE

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: target
        ? {
            // Rewrites /api/proxy?path=/api/kest/keystone/cis to the SN instance.
            // The Vercel function in /api/proxy.js handles this in production.
            '/api/proxy': {
              target,
              changeOrigin: true,
              secure: true,
              rewrite: (p) => {
                const url = new URL(p, 'http://localhost')
                return url.searchParams.get('path') || '/'
              },
              configure: (proxy) => {
                const user = process.env.VITE_SN_USER
                const pass = process.env.VITE_SN_PASS
                if (user && pass) {
                  const token = Buffer.from(`${user}:${pass}`).toString('base64')
                  proxy.on('proxyReq', (proxyReq) => {
                    proxyReq.setHeader('Authorization', `Basic ${token}`)
                    proxyReq.setHeader('Accept', 'application/json')
                  })
                }
              },
            },
          }
        : undefined,
    },
  }
})
