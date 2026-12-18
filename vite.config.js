import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Sozlamalar .env faylidan (namuna: .env.example). Backend manzili va server IP si kodda emas, .env da.
// .env har doim shu papkadan o'qiladi (npm run dev qayerdan ishga tushirilganidan qat'i nazar)
const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '')
  // Proksi manzili: VITE_BACKEND_URL, bo'lmasa VITE_API_URL dagi server, bo'lmasa shu kompyuter
  const withScheme = (v) => (/^https?:\/\//i.test(v) ? v : `http://${v}`)
  const apiUrl = (env.VITE_API_URL || '').trim()
  const fromApi = apiUrl && !apiUrl.startsWith('/') ? new URL(withScheme(apiUrl)).origin : ''
  const backend = withScheme(env.VITE_BACKEND_URL || fromApi || '127.0.0.1:8000').replace(/\/+$/, '')
  const allowed = (env.VITE_ALLOWED_HOSTS || '').split(',').map((s) => s.trim()).filter(Boolean)

  const server = {
    host: env.VITE_HOST || '0.0.0.0',
    port: Number(env.VITE_PORT) || 5173,
    // /api so'rovlari backendga uzatiladi (1-usul). VITE_API_URL to'liq manzil bo'lsa, ishlatilmaydi.
    proxy: { '/api': { target: backend, changeOrigin: true } },
    ...(allowed.length ? { allowedHosts: allowed } : {}),
  }

  return {
    root,
    envDir: root,
    plugins: [react()],
    server,
    preview: server, // npm run preview ham xuddi shunday ishlaydi
  }
})
