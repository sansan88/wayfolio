import { defineConfig } from 'vitest/config'

// Eigene Konfiguration: ohne PWA-Plugin und Xcode-Datei aus vite.config.ts
export default defineConfig({
  define: { __APP_BUILD__: JSON.stringify('test') },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'], restoreMocks: true, env: { TZ: 'Europe/Zurich', VITE_SUPABASE_URL: 'https://test.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'test' } },
})
