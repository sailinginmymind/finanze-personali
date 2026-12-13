import { useState, useEffect } from 'react';

export function useServiceWorkerUpdate() {
  const [waitingWorker, setWaitingWorker] = useState(null);
  const [isUpdateAvailable, setIsUpdateAvailable] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((registration) => {
        // Ogni volta che viene trovato un nuovo worker in installazione
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          newWorker.addEventListener('statechange', () => {
            // Se il nuovo worker è installato e c'è già un controller attivo
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(newWorker);
              setIsUpdateAvailable(true);
            }
          });
        });
      });
    }
  }, []);

  // Funzione per forzare l'aggiornamento
  const updateApp = () => {
    if (waitingWorker) {
      // Invia il comando al Service Worker per saltare l'attesa
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      // Ricarica la pagina per applicare la nuova versione
      window.location.reload();
    }
  };

  return { isUpdateAvailable, updateApp };
}