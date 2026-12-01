import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, configDefaults } from 'vitest/config'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          const normId = id.replace(/\\/g, '/')
          if (normId.includes('node_modules/react/') || normId.includes('node_modules/react-dom/')) {
            return 'vendor-react'
          }
          if (normId.includes('node_modules/@clerk/')) {
            return 'vendor-clerk'
          }
          if (
            normId.includes('node_modules/motion/') ||
            normId.includes('node_modules/lenis/') ||
            normId.includes('node_modules/gsap/')
          ) {
            return 'vendor-motion'
          }
          if (normId.includes('node_modules/vexflow/')) {
            return 'vendor-vexflow'
          }
          if (normId.includes('node_modules/lucide-react/')) {
            return 'vendor-icons'
          }
          if (normId.endsWith('/src/lib/music/song-catalog.ts')) {
            return 'music-catalog'
          }
          if (
            normId.endsWith('/src/lib/music/chord-voicings.ts') ||
            normId.endsWith('/src/lib/music/song-catalog-index.ts') ||
            normId.includes('node_modules/@tonaljs/') ||
            normId.includes('node_modules/tonal/')
          ) {
            return 'chord-voicings'
          }
        },
      },
    },
  },
  test: {
    environment: 'happy-dom',
    globals: true,
    testTimeout: 15000,
    setupFiles: ['./src/vitest.setup.ts'],
    exclude: [...configDefaults.exclude, 'src/components/landing/scroll-choreography.test.ts'],
  },
})
