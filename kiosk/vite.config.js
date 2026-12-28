import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const bridgeProxy = {
  '/kiosk-bridge': {
    target: 'http://127.0.0.1:5182',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/kiosk-bridge/, ''),
    headers: {
      Origin: 'http://127.0.0.1:5174',
      Host: '127.0.0.1:5182',
    },
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    strictPort: true,
    proxy: bridgeProxy,
  },
  preview: {
    host: '0.0.0.0',
    port: 4174,
    strictPort: true,
    proxy: bridgeProxy,
  },
})
