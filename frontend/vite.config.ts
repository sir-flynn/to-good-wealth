import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { world } from './tools/world/plugin.mjs'

export default defineConfig({
  plugins: [react(), world()],
  // `es`, so that each dream stays a file of its own. What every place in the world is built with comes with the worker itself, packed
  // together, and not as a handful of small files beside each place.
  worker: { format: 'es', rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'kit', test: /places\/(built\/curves|plain\/(Mass|level|paint)|kit\/(parts|random|shape|plants\/crowns|building\/(Faces|Walls|Kit)|land\/(plan|survey)))\.ts$/ }] } } } },
  build: { assetsInlineLimit: 0 }, // the server's content policy does not let the scene fetch inlined files
  server: {
    // the globe reads the same places file as the Go server
    fs: { allow: ['.', '../backend/internal/game/content'] },
    proxy: { '/ws': { target: 'http://localhost:8080', ws: true } },
  },
})
