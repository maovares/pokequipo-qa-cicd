import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages publica en https://<usuario>.github.io/<repo>/, así que la app
// necesita saber su "base". El pipeline la pasa en BASE_PATH (/<repo>/).
// En local queda en "/".
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify((process.env.APP_VERSION ?? 'local').slice(0, 7)),
  },
})
