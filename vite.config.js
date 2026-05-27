import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// If deploying to GitHub Pages at https://USERNAME.github.io/REPO-NAME/
// set base to '/REPO-NAME/'. For a custom domain or local dev, '/' is fine.
export default defineConfig({
  plugins: [react()],
  base: './',
})
