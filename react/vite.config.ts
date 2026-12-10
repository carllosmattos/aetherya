import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    hmr: {
      overlay: true,
    },
    watch: {
      // Windows / OneDrive às vezes atrasa eventos de arquivo
      usePolling: true,
      interval: 300,
    },
  },
})
