import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      allowedHosts: true,
      ...(env.BACKEND_PROXY_TARGET
        ? {
            proxy: {
              '/api': {
                target: env.BACKEND_PROXY_TARGET,
                changeOrigin: true,
              },
            },
          }
        : {}),
    },
    preview: { host: '0.0.0.0', allowedHosts: true },
    build: { chunkSizeWarningLimit: 1400 },
  };
});
