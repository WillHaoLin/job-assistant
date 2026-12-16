import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In local dev, /api requests are proxied to the Worker (npm run dev:worker).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
});
