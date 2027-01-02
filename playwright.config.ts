import { defineConfig, devices } from '@playwright/test'

/** Läuft gegen den fertigen Build (`npm run build`) mit nachgestelltem Server – nie gegen Supabase. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4174', locale: 'de-CH', timezoneId: 'Pacific/Auckland', serviceWorkers: 'block', trace: 'retain-on-failure' },
  projects: [
    { name: 'app-iphone', testMatch: /(post|map|app|password)\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 }, hasTouch: true } },
    { name: 'app-ipad', testMatch: /app\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1032, height: 1376 }, hasTouch: true } },
    { name: 'web', testMatch: /(web|map|password)\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } } },
  ],
  webServer: { command: 'npx vite preview --port 4174 --strictPort', url: 'http://localhost:4174', reuseExistingServer: false },
})
