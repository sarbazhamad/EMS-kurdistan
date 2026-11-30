import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const pwaManifest = {
  id: '/',
  name: 'ڕێکخەری خشتەی چاودێری تاقیکردنەوە',
  short_name: 'چاودێری',
  description:
    'بەرنامەی پیشەیی بە زمانی کوردی (سۆرانی) بۆ ڕێکخستن و دابەشکردنی دادپەروەرانەی خشتەی چاودێری هۆڵەکانی تاقیکردنەوە لە خوێندنگا.',
  dir: 'rtl' as const,
  lang: 'ckb',
  theme_color: '#0F2447',
  background_color: '#F6F8FB',
  display: 'standalone' as const,
  orientation: 'any' as const,
  prefer_related_applications: false,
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
};

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        useCredentials: true,
        includeAssets: [
          'favicon.ico',
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: pwaManifest,
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: [
            '**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff,woff2,json,webmanifest}',
          ],
          navigateFallback: '/index.html',
          runtimeCaching: [
            {
              urlPattern: ({request}) =>
                request.destination === 'script' ||
                request.destination === 'style' ||
                request.destination === 'worker',
              handler: 'CacheFirst',
              options: {
                cacheName: 'core-static-assets-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: ({request}) => request.destination === 'image',
              handler: 'CacheFirst',
              options: {
                cacheName: 'core-images-cache',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 180,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\.(?:json|webmanifest)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'core-data-manifest-cache',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 15,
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
                  maxEntries: 30,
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
          // Disabled in Vite dev server because vite-plugin-pwa's dev registration invokes
          // import.meta.hot.send(), which throws when WebSocket HMR is unavailable.
          // Full CacheFirst Service Worker (sw.js) is generated in production builds.
          enabled: false,
        },
      }),
      // Dev-only middleware & guard:
      // 1) Safely guard Vite 8 @vite/client ws.send() when WebSocket HMR is unavailable
      // 2) Serve manifest.webmanifest cleanly and evict any stale dev service workers
      {
        name: 'dev-pwa-manifest-and-cleanup',
        apply: 'serve' as const,
        transform(code: string, id: string) {
          if (
            id.includes('vite/dist/client/client.mjs') &&
            code.includes('ws.send(JSON.stringify(data))')
          ) {
            return {
              code: code.replace(
                'ws.send(JSON.stringify(data))',
                'if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(data))'
              ),
              map: null,
            };
          }
          return null;
        },
        configureServer(server: {
          middlewares: {
            use: (
              path: string,
              handler: (
                req: unknown,
                res: {
                  setHeader: (k: string, v: string) => void;
                  end: (body: string) => void;
                }
              ) => void
            ) => void;
          };
        }) {
          const cleanupSwScript =
            'self.addEventListener("install",()=>self.skipWaiting());' +
            'self.addEventListener("activate",e=>{e.waitUntil(' +
            'caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k))))' +
            '.then(()=>self.clients.claim())' +
            '.then(()=>self.registration.unregister())' +
            ');});';

          server.middlewares.use('/manifest.webmanifest', (_req, res) => {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.end(JSON.stringify(pwaManifest));
          });
          server.middlewares.use('/dev-sw.js', (_req, res) => {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(cleanupSwScript);
          });
          server.middlewares.use('/sw.js', (_req, res) => {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(cleanupSwScript);
          });
          server.middlewares.use('/@vite-plugin-pwa/pwa-entry-point-loaded', (_req, res) => {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end('export default function registerDevSW() {}');
          });
        },
        transformIndexHtml(html: string) {
          if (html.includes('rel="manifest"')) return html;
          return html.replace(
            '</head>',
            '  <link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials" />\n  </head>'
          );
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
