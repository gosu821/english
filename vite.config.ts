import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Đường dẫn tương đối: đặt web ở thư mục nào cũng chạy.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Tự đăng ký trong src/lib/register.ts, để chọn lúc tải lại cho bản mới.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Nghe Nói Mỗi Ngày',
        short_name: 'Nghe Nói',
        description: 'Luyện nghe và nói tiếng Anh mỗi ngày qua truyện ngắn.',
        lang: 'vi',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#eef2ff',
        theme_color: '#eef2ff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Audio không nằm trong gói này: người học tự tải từng bài (src/lib/offline.ts).
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg}'] },
    }),
  ],
  test: { environment: 'jsdom', include: ['src/**/*.test.ts'] },
})
