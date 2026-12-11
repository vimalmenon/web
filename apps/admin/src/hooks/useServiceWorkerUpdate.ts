import { useEffect, useState } from 'react';

export function useServiceWorkerUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    if (
      !import.meta.env.PROD ||
      !(window.isSecureContext || window.location.protocol === 'https:')
    ) {
      return;
    }

    let cancelled = false;
    let registration: ServiceWorkerRegistration | null = null;
    let installing: ServiceWorker | null = null;
    let handleStateChange: (() => void) | null = null;

    const handleUpdateFound = () => {
      const worker = registration?.installing;
      if (!worker) return;

      if (installing && handleStateChange) {
        installing.removeEventListener('statechange', handleStateChange);
      }

      installing = worker;
      handleStateChange = () => {
        // sw.js calls self.skipWaiting(), so the new worker can skip past
        // 'installed' straight to 'activating'/'activated'. Treat any state
        // beyond 'installing' as "ready", and only flag genuine updates (the
        // page is already controlled by an older worker), not the first install.
        if (!cancelled && worker.state !== 'installing' && navigator.serviceWorker.controller) {
          setUpdateAvailable(true);
        }
      };

      worker.addEventListener('statechange', handleStateChange);
    };

    try {
      navigator.serviceWorker
        .register('/sw.js')
        .then((serviceWorkerRegistration) => {
          if (cancelled) return;

          registration = serviceWorkerRegistration;

          if (registration.waiting) {
            setUpdateAvailable(true);
          }

          registration.addEventListener('updatefound', handleUpdateFound);
        })
        .catch((error: unknown) => console.error('Service worker registration failed', error));
    } catch (error: unknown) {
      console.error('Service worker registration failed', error);
    }

    return () => {
      cancelled = true;
      registration?.removeEventListener('updatefound', handleUpdateFound);

      if (installing && handleStateChange) {
        installing.removeEventListener('statechange', handleStateChange);
      }
    };
  }, []);

  const dismiss = () => {
    setUpdateAvailable(false);
  };

  const reload = () => {
    window.location.reload();
  };

  return { updateAvailable, dismiss, reload };
}
