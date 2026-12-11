import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react(), {
    name: 'loopback-admin-demo',
    configureServer(server) {
      server.middlewares.use('/mebella-demo', async (req, res, next) => {
        const host = req.headers.host?.split(':')[0]
        if (!['127.0.0.1','localhost'].includes(host ?? '')) {
          res.statusCode = 403
          res.end('Loopback only')
          return
        }
        if (req.method !== 'GET') { next(); return }
        const html = await server.transformIndexHtml('/mebella-demo',
          '<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mebella DEMO</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>')
        res.setHeader('Content-Type','text/html; charset=utf-8')
        res.setHeader('Cache-Control','no-store')
        res.end(html)
      })
    },
  }],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three-core'
          if (id.includes('/node_modules/@react-three/')) return 'react-three'
          if (id.includes('/node_modules/@supabase/')) return 'supabase'
          if (id.includes('/node_modules/react-dom/') || id.includes('/node_modules/react/') || id.includes('/node_modules/scheduler/')) return 'react-vendor'
        },
      },
    },
  },
})

