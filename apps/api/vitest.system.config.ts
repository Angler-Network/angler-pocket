import { defineConfig } from 'vitest/config'

// The system suite needs a running API (API_URL), so the unit run (`vitest run`) never picks it up: its files are `*.system.ts`.
export default defineConfig({
  test: { include: ['system-test/**/*.system.ts'], testTimeout: 60_000 },
})
