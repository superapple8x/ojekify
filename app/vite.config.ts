import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { printApi } from './server/print.ts'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      manifest: {
        name: 'PilihJek — Ojek Kampus Indralaya',
        short_name: 'PilihJek',
        lang: 'id',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#065f46',
        icons: [192, 512].map((size) => ({
          src: `/icon-${size}.png`,
          sizes: `${size}x${size}`,
          type: 'image/png',
        })),
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,svg,png,webp,woff2}'],
        navigateFallbackDenylist: [/^\/api(?:\/|$)/],
      },
    }),
    {
      name: 'pilihjek-print',
      configureServer(server) {
        server.middlewares.use(printApi())
      },
      configurePreviewServer(server) {
        server.middlewares.use(printApi())
      },
    },
  ],
})
