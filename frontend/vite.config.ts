import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { world } from './tools/world/plugin.mjs'

export default defineConfig({
  plugins: [react(), world()],
  worker: { format: 'es' }, // so that each dream stays a file of its own
  build: { assetsInlineLimit: 0 }, // the server's content policy does not let the scene fetch inlined files
  server: {
    // the globe reads the same places file as the Go server
    fs: { allow: ['.', '../backend/internal/game/content'] },
    proxy: { '/ws': { target: 'http://localhost:8080', ws: true } },
  },
})
