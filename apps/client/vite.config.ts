import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  // Playables bundles are served from a nested, non-root path, and the
  // certification rules require all file references to be relative.
  base: './',
  plugins: [react()],
})
