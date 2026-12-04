import { fileURLToPath } from 'node:url'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

const pages = ['index', 'about', 'login', 'signup', 'register', 'notice', 'questions', 'weekly-check', 'reset-password']

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  build: {
    rolldownOptions: {
      input: Object.fromEntries(pages.map((page) => [page, fileURLToPath(new URL(page + '.html', import.meta.url))])),
    },
  },
})
