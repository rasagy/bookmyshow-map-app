import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/bookmyshow-map-app/',
  plugins: [react()],
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['maplibre-gl'] },
})
