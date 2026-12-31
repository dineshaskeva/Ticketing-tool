import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    open: true,
    // Wait until a file is fully saved, so a half-written (empty) file is never served
    watch: {
      awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 20 },
    },
  },
})
