import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Repo: carllosmattos/aetherya → Pages em /aetherya/
export default defineConfig({
  base: '/aetherya/',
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
