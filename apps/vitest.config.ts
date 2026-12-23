/**
 * Vitest config for the API package (HTTP-surface tests via `app.request()`).
 *
 * Tests live next to the slices, as `.test.ts` files under `api/src/`. No server
 * is started — Hono handles requests in-process. Vite resolves the NodeNext-style
 * `.js` specifiers in `api/src/app.ts` to their `.ts` sources.
 */
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['api/src/**/*.test.ts'],
  },
})
