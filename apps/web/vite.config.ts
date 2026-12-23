//#region web/vite.config.ts
/**
 * This file provides the Vite configuration for the web application.
 * It sets up the React plugin, defines path aliases, 
 * Configures the development server proxy to forward API requests to the backend server.
 * - The React plugin enables support for React features such as JSX and Fast Refresh.
 * - The path alias '@' allows for cleaner import statements by referencing the 'src' directory.
 * - The proxy configuration ensures that API requests made to '/api' are forwarded to 'http://localhost:5555', 
 *   which is where the backend server is expected to be running during development.
 * This setup helps streamline the development process by providing a seamless integration 
 * between the frontend and backend during development.
 * For production builds, the proxy configuration is not used, 
 * and API requests should be directed to the appropriate backend URL.
 * Make sure to adjust the proxy target URL if your backend server is running on a different address or port.
 * For more information on the  Vite documentation: https://vite.dev/config/
 */
//#endregion

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 7777,
    host: '0.0.0.0',
    proxy: {
      '/api': {
        target: 'http://localhost:5555',
        changeOrigin: true,
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Keep stable third-party code in its own long-term-cacheable chunk so
        // app-code changes do not invalidate the whole bundle.
        //
        // Deliberately a SINGLE vendor chunk: the previous fine-grained split
        // (vendor-react / vendor-ionic / vendor-router / ...) produced circular
        // chunks - React landed in one chunk while packages importing it landed
        // in another - and the resulting ESM evaluation order crashed at runtime
        // with "Cannot access 'Xt' before initialization", leaving the Capacitor
        // WebView blank. One vendor chunk cannot be circular.
        manualChunks(id) {
          if (id.includes('node_modules')) return 'vendor'
        },
      },
    },
  },
})
