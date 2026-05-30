import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/auth': { target: 'http://localhost:5000', changeOrigin: true },
      '/config': { target: 'http://localhost:5000', changeOrigin: true },
      '/send': { target: 'http://localhost:5000', changeOrigin: true },
      '/dashboard': { target: 'http://localhost:5000', changeOrigin: true },
      '/report': { target: 'http://localhost:5000', changeOrigin: true },
      '/schedule': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
})
