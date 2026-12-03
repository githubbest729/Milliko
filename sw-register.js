/* ==========================================================
   Service worker registration, update detection, online/offline hooks.
   Classic script (not a module). Dispatches window events:
     pwa:registered, pwa:update-available, pwa:offline, pwa:online
   Exposes window.__pwa.applyUpdate()
   ========================================================== */
(function () {
  'use strict';

  // Change to 'sw.js' if your host expects that entry point.
  var SW_FILE = 'service-worker.js';

  var emit = function (name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail: detail || null }));
  };

  var state = { registration: null, waiting: null, refreshing: false };

  window.__pwa = {
    applyUpdate: function () {
      if (state.waiting) {
        state.waiting.postMessage({ type: 'SKIP_WAITING' });
      } else {
        window.location.reload();
      }
    },
    getRegistration: function () { return state.registration; }
  };

  window.addEventListener('online', function () { emit('pwa:online'); });
  window.addEventListener('offline', function () { emit('pwa:offline'); });

  if (!('serviceWorker' in navigator)) return;

  // Only register on secure origins (localhost counts as secure).
  var secure = window.isSecureContext || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!secure) return;

  var notifyIfWaiting = function (reg) {
    if (reg.waiting && navigator.serviceWorker.controller) {
      state.waiting = reg.waiting;
      emit('pwa:update-available', { registration: reg });
    }
  };

  var trackInstalling = function (reg) {
    var worker = reg.installing;
    if (!worker) return;
    worker.addEventListener('statechange', function () {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        state.waiting = reg.waiting || worker;
        emit('pwa:update-available', { registration: reg });
      }
    });
  };

  // Reload once the new worker takes control.
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (state.refreshing) return;
    state.refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', function () {
    // Relative URL + default scope = directory of the worker (/Milliko/ on GitHub Pages, / on a custom domain).
    navigator.serviceWorker
      .register(SW_FILE, { updateViaCache: 'none' })
      .then(function (reg) {
        state.registration = reg;
        emit('pwa:registered', { scope: reg.scope });

        notifyIfWaiting(reg);
        reg.addEventListener('updatefound', function () { trackInstalling(reg); });

        // Check for updates when the tab regains focus and hourly.
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'visible') reg.update().catch(function () {});
        });
        setInterval(function () { reg.update().catch(function () {}); }, 60 * 60 * 1000);
      })
      .catch(function (err) {
        console.warn('[pwa] service worker registration failed:', err);
      });
  });

  if (!navigator.onLine) emit('pwa:offline');
})();
