/// <reference types="vitest" />
import { defineConfig, configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'RacePlans',
        short_name: 'RacePlans',
        description: 'Interactive Running Training Plans (5K, 10K, Half Marathon, Marathon)',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        icons: [
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,yaml}']
      }
    })
  ],
  base: './',
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    exclude: [...configDefaults.exclude, '**/tests/e2e/**'],
    // Coverage floor: thresholds sit just below the measured baseline
    // (77.6% stmts / 73.4% branches / 74.3% funcs / 78.8% lines) so a
    // regression fails CI but normal churn does not. Raise as coverage grows.
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      thresholds: {
        statements: 75,
        branches: 70,
        functions: 70,
        lines: 76,
      },
    },
  },
})
