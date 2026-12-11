if (import.meta.env.PROD && (window.isSecureContext || window.location.protocol === 'https:')) {
  try {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => console.warn('Service worker registered'))
      .catch((error: unknown) => console.error('Service worker registration failed', error));
  } catch (error: unknown) {
    console.error('Service worker registration failed', error);
  }
}
