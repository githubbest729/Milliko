/* Lightweight legacy fallback for Cache.prototype.addAll / add.
   Loaded by service-worker.js only when the native method is missing.
   Reference implementation; modern browsers never use it. */
(function () {
  'use strict';
  if (typeof Cache === 'undefined') return;

  if (!Cache.prototype.add) {
    Cache.prototype.add = function add(request) {
      return this.addAll([request]);
    };
  }

  if (!Cache.prototype.addAll) {
    Cache.prototype.addAll = function addAll(requests) {
      var cache = this;

      function NetworkError(message) {
        this.name = 'NetworkError';
        this.code = 19;
        this.message = message;
      }
      NetworkError.prototype = Object.create(Error.prototype);

      return Promise.resolve().then(function () {
        if (arguments.length < 1) throw new TypeError('addAll requires at least one argument');

        requests = Array.prototype.map.call(requests, function (item) {
          return item instanceof Request ? item : String(item);
        });

        return Promise.all(
          requests.map(function (request) {
            if (typeof request === 'string') request = new Request(request);
            var scheme = new URL(request.url).protocol;
            if (scheme !== 'http:' && scheme !== 'https:') {
              throw new NetworkError('Invalid scheme');
            }
            return fetch(request.clone());
          })
        );
      }).then(function (responses) {
        if (responses.some(function (response) { return !response.ok; })) {
          throw new NetworkError('Incorrect response status');
        }
        return Promise.all(
          responses.map(function (response, i) {
            return cache.put(requests[i], response);
          })
        );
      }).then(function () {
        return undefined;
      });
    };
  }
})();
