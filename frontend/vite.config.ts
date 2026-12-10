import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/

export default defineConfig({
  plugins: [react(),tailwindcss()],
  server: {
    host: '127.0.0.1',
    hmr: {
      protocol: 'wss',
      clientPort: 8443,
    },
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/auth': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      '/friends': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/posts': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      '/chat': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      '/sockets': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        ws: true,
      },
      '/interview': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
        ws: true,
        bypass(req) {
          if (req.headers.accept?.includes('text/html')) {
            return '/index.html'
          }
        },
      },
    },
  },
})

