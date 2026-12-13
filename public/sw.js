// public/sw.js
const CACHE_NAME = 'finio-cache-v1';

// Installazione: attiva subito il worker
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// Attivazione: rivendica il controllo immediatamente
self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

// Ascolta il messaggio di "SKIP_WAITING" dall'app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});