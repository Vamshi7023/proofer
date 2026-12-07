import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function readBackendPort(): string {
  const backendEnv = path.resolve(process.cwd(), '..', 'backend', '.env');
  try {
    const raw = fs.readFileSync(backendEnv, 'utf-8');
    const match = raw.match(/^\s*PORT\s*=\s*(\d+)/m);
    if (match?.[1]) return match[1];
  } catch {
    // ignore if backend/.env is absent when hosted separately
  }
  return '5000';
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_API_URL || `http://localhost:${readBackendPort()}`;

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
  };
});
