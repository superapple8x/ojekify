import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { printApi } from './server/print.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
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
