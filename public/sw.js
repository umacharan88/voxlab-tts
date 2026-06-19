/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(clients.claim());
});

self.addEventListener('fetch', (e) => {
  // Simple pass-through listener to satisfy Chrome PWA requirement
  e.respondWith(fetch(e.request));
});
