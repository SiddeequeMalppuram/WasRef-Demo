/**
 * Vitest config for the web package (unit tests only).
 *
 * Deliberately separate from `vite.config.ts`: tests exercise pure modules
 * (core/lib, lib, feature *.utils) and must not pull in the React/PWA plugins
 * or the app's dev-server proxy setup.
 */
import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  resolve: {
    // Mirror vite.config.ts so tested modules can import through the '@' alias.
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
