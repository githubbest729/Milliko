/* ==========================================================
   Optional Workbox CLI configuration (CommonJS).
   The hand-written service-worker.js works without Workbox.
   To generate a Workbox-based worker into ./dist instead:

     npm i -D workbox-cli
     npx workbox generateSW workbox-config.js

   If you build into ./dist, point sw-register.js at the output file.
   ========================================================== */
module.exports = {
  globDirectory: '.',
  globPatterns: [
    'index.html',
    'offline.html',
    'styles.css',
    'app.js',
    'sw-register.js',
    'config.json',
    'manifest.webmanifest',
    'js/**/*.js',
    'data/*.json',
    'icons/*.png',
    'assets/images/*.{png,jpg,webp,svg}',
    'favicon.ico'
  ],
  globIgnores: ['node_modules/**', 'dist/**', 'tests/**', 'scripts/**', 'docs/**', 'service-worker.js', 'sw.js'],
  swDest: 'dist/service-worker.js',
  sourcemap: true,
  cleanupOutdatedCaches: true,
  clientsClaim: true,
  skipWaiting: false, // the page shows an "update available" toast instead
  navigateFallback: 'index.html',
  navigateFallbackDenylist: [/^\/\.well-known\//, /\.\w+$/],
  runtimeCaching: [
    {
      urlPattern: ({ request }) => request.destination === 'image',
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'mc-images',
        expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 }
      }
    },
    {
      urlPattern: ({ url }) => url.pathname.endsWith('.json'),
      handler: 'StaleWhileRevalidate',
      options: { cacheName: 'mc-data' }
    },
    {
      urlPattern: ({ url }) => url.hostname === 'raw.githubusercontent.com',
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'mc-remote-images',
        cacheableResponse: { statuses: [0, 200] }
      }
    }
  ]
};
