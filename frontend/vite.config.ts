import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        ws: true,
      },
    },
  },

  build: {
    // PERF-142: split into smaller chunks for faster 3G loads
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        // Manual chunk strategy — vendor libs separated from app code
        manualChunks: (id) => {
          // Core React runtime — always cached after first load
          if (id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')) {
            return 'vendor-react';
          }
          // Router
          if (id.includes('react-router')) {
            return 'vendor-router';
          }
          // Data fetching
          if (id.includes('@tanstack/react-query')) {
            return 'vendor-query';
          }
          // Charts — heavy, rarely visited pages
          if (id.includes('recharts') || id.includes('d3-')) {
            return 'vendor-charts';
          }
          // Animation
          if (id.includes('framer-motion')) {
            return 'vendor-motion';
          }
          // Socket
          if (id.includes('socket.io')) {
            return 'vendor-socket';
          }
          // QR / camera — only used on security scanner page
          if (id.includes('html5-qrcode') || id.includes('zxing')) {
            return 'vendor-qr';
          }
          // PDF renderer — only used on QR pass page
          if (id.includes('@react-pdf')) {
            return 'vendor-pdf';
          }
          // Lucide icons
          if (id.includes('lucide-react')) {
            return 'vendor-icons';
          }
          // Other node_modules — split into a shared vendor chunk
          if (id.includes('node_modules/')) {
            return 'vendor-misc';
          }
        },
        // Chunk file naming for long-term cache
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
    // Increase chunk size warning limit — we have intentional large chunks
    chunkSizeWarningLimit: 600,
    // Enable minification + tree shaking
    minify: 'esbuild',
    sourcemap: false,
  },

  // PERF-015: CDN asset delivery — pre-compression hints
  // (actual gzip/brotli served by Nginx/CDN, not Vite)
});
