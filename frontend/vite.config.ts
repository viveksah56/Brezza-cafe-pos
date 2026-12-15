import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  envDir: '..',
  envPrefix: 'VITE_',
  plugins: [react(), tailwindcss()],
  preview: {
    host: '127.0.0.1',
    port: 4173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        headers: {
          origin: 'http://localhost:5173',
        },
      },
      '/health': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'next-themes': fileURLToPath(
        new URL('./src/app/providers/theme-provider.tsx', import.meta.url),
      ),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('/node_modules/react/') ||
            id.includes('/node_modules/react-dom/') ||
            id.includes('/node_modules/react-router')
          ) {
            return 'react-vendor'
          }
          if (
            id.includes('/node_modules/@tanstack/') ||
            id.includes('/node_modules/axios/')
          ) {
            return 'data-vendor'
          }
          if (
            id.includes('/node_modules/dexie') ||
            id.includes('/node_modules/i18next') ||
            id.includes('/node_modules/react-i18next')
          ) {
            return 'offline-vendor'
          }
        },
      },
    },
  },
})
