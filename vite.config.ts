import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

function lukuluDisableHmrWsPlugin() {
  let wsDisabled = false;
  return {
    name: 'lukulu-disable-hmr-ws',
    configResolved(config: { server?: { hmr?: unknown; ws?: unknown } }) {
      wsDisabled = config.server?.hmr === false || config.server?.ws === false;
    },
    transform(code: string, id: string) {
      if (!wsDisabled) return null;
      const cleanId = id.split('?')[0].replace(/\\/g, '/');
      if (!cleanId.endsWith('/vite/dist/client/client.mjs')) return null;
      return code
        .replace(/let isConnected = !invokeableTransport\.connect;/g, 'let isConnected = true;')
        .replace(/else throw new SendBeforeConnectError\("send was called before connect"\);/g, 'else return;')
        .replace(/else throw new SendBeforeConnectError\("invoke was called before connect"\);/g, 'else return undefined;')
        .replace(/await wsTransport\.connect\(handlers\);/g, 'return;')
        .replace(/await wsTransport\.disconnect\(\);/g, 'return;')
        .replace(/wsTransport\.send\(data\);/g, 'return;');
    },
  };
}

export default defineConfig({
  plugins: [
    lukuluDisableHmrWsPlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'images/img_lukulu_logo.jpg'],
      manifest: {
        id: '/',
        name: 'Lukulu Recordings HQ',
        short_name: 'Lukulu HQ',
        description: 'Lukulu Recordings desktop and mobile label office — Music, Education & Technology.',
        theme_color: '#120d0a',
        background_color: '#120d0a',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,woff,woff2,ttf}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
    ws: false,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
