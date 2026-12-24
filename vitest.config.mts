import { defineConfig } from 'vitest/config'
import path from 'node:path'
export default defineConfig({
  resolve: { alias: { '@': path.resolve('src') } },
  test: {
    env: { PHARMLY_LOCAL: '1', DATABASE_URL: '', VERCEL: '', OPS_MOBILES: '' },
    include: ['tests/**/*.test.ts'],
  },
})
