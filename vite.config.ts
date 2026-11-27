import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset paths, so the build works at a domain root and under a sub-path such as /portfolio/.
  base: './',
  plugins: [react(), tailwindcss()],
})
