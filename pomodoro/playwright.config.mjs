import { defineConfig } from '@playwright/test';

const address = '127.0.0.1:18080';
const baseURL = `http://${address}`;

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL,
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
  },
  webServer: {
    command: `go run . -addr ${address}`,
    url: baseURL,
  },
});
