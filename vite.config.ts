import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
  },
  worker: {
    format: 'es',
  },
  // These load their own .wasm files and workers from next to their code, which bundling ahead would break
  optimizeDeps: {
    // Found only when a file is compressed, which would reload the page halfway
    include: ['fflate', 'pdf-lib', 'upng-js', 'utif2', '@zip.js/zip.js', 'mediabunny'],
    exclude: ['@ffmpeg/ffmpeg', '@jsquash/jpeg', '@jsquash/webp', '@jsquash/avif', '@jsquash/oxipng', '7z-wasm', '@mediabunny/aac-encoder'],
  },
  server: {
    proxy: {
      '/api': `http://localhost:${process.env.API_PORT || 3101}`
    }
  }
})
