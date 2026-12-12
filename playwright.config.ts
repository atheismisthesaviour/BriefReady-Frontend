import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://127.0.0.1:3105',
    headless: true,
    launchOptions: {
      executablePath: '/usr/bin/chromium',
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
      env: {
        ...process.env,
        XDG_CONFIG_HOME: '/tmp/xdg',
        XDG_CACHE_HOME: '/tmp/xdg-cache',
      },
    },
  },
  webServer: {
    command: './node_modules/.bin/next start -p 3105',
    port: 3105,
    reuseExistingServer: false,
    timeout: 30000,
  },
})
