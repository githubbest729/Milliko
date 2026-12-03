/* Lightweight alias entry point.
   Some hosts/tools expect /sw.js — this simply loads the real worker.
   (importScripts resolves relative to this file, so it works under /Milliko/.) */
importScripts('service-worker.js');
