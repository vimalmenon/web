import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import App from './App';
import { configureCognito } from './auth/cognito';
import { AuthProvider } from './context/AuthContext';
import { store } from './store';
import { isMockMode } from './lib/apiMode';
import { initErrorTracking, initInteractionTracking, initPageViewTracking } from './lib/telemetry';
import './index.css';
import './sw';
import '@fontsource/inter/300.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';

// Initialize error tracking IMMEDIATELY before any other code runs
// This ensures we capture errors during module loading and initialization
initErrorTracking();

configureCognito();

async function bootstrap() {
  initPageViewTracking();
  initInteractionTracking();

  if (isMockMode()) {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledRequest: 'bypass' });
  }

  const rootElement = document.getElementById('root');

  if (!rootElement) {
    throw new Error('Root element not found');
  }

  try {
    createRoot(rootElement).render(
      <StrictMode>
        <Provider store={store}>
          <BrowserRouter>
            <AuthProvider>
              <App />
            </AuthProvider>
          </BrowserRouter>
        </Provider>
      </StrictMode>
    );
  } catch (error) {
    console.error('Failed to mount React app:', error);
    // Show error to user
    rootElement.innerHTML = `
      <div style="padding: 2rem; text-align: center; font-family: system-ui;">
        <h1 style="color: var(--destructive);">Application Error</h1>
        <p>Failed to load the application. Please try refreshing the page.</p>
        <details style="margin-top: 1rem; text-align: left;">
          <summary>Error Details</summary>
          <pre style="background: var(--muted); padding: 1rem; overflow: auto; margin-top: 0.5rem;">${
            error instanceof Error ? error.stack : String(error)
          }</pre>
        </details>
      </div>
    `;
    throw error;
  }
}

void bootstrap().catch((error) => {
  console.error('Bootstrap failed:', error);
});
