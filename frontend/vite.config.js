import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_DEV_API_PROXY || 'http://localhost:5000';
  return {
    plugins: [react()],
    server: {
      port: 5173,
      // In development the API is proxied so cookies stay same-origin.
      proxy: { '/api': target, '/uploads': target },
    },
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/') || id.includes('scheduler')) return 'react';
            }
          },
        },
      },
    },
  };
});
