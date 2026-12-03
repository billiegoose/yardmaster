import process from 'node:process';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { normalizeBasePath } from '@yardmaster/shared';
import { defineConfig } from 'vite';

const API_TARGET = 'http://127.0.0.1:4417';
const basePath = normalizeBasePath(process.env.YARDMASTER_BASE_PATH ?? process.env.T3BOARD_BASE_PATH);
const apiPath = `${basePath}/api`;

export default defineConfig({
  base: `${basePath}/`,
  plugins: [react(), tailwindcss()],
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      [apiPath]: {
        target: API_TARGET,
        // Send the loopback Host expected by the server's DNS-rebinding guard.
        changeOrigin: true,
        configure(proxy) {
          // Keep SSE unbuffered: no compression negotiation, and flush headers immediately.
          proxy.on('proxyReq', (proxyReq, req) => {
            if (req.url?.startsWith(`${apiPath}/stream`)) proxyReq.setHeader('accept-encoding', 'identity');
          });
          // When the server dies mid-response (e.g. a --watch restart), the proxy leaves the browser's
          // side open forever, so the SSE stream goes silent and EventSource never reconnects. Cut it.
          proxy.on('proxyRes', (proxyRes, _req, res) => {
            proxyRes.on('close', () => {
              if (!proxyRes.complete) res.destroy();
            });
          });
        },
      },
    },
  },
  preview: {
    port: 5173,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    // Served from localhost by the Yardmaster server; a large vendor chunk is fine.
    chunkSizeWarningLimit: 1000,
  },
});
