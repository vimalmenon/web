import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { configureCognito } from './auth/cognito';
import { AuthProvider } from './context/AuthContext';
import { isMockMode } from './lib/apiMode';
import { initErrorTracking, initInteractionTracking, initPageViewTracking } from './lib/telemetry';
import './index.css';
import './sw';
import '@fontsource/inter/300.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';

configureCognito();

async function bootstrap() {
  initErrorTracking();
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

  createRoot(rootElement).render(
    <StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </StrictMode>
  );
}

void bootstrap();
