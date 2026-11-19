import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from './theme';
import { ToastProvider } from './toast';
import { I18nProvider } from './i18n';
import './index.css';
import App from './App.jsx';
import ErrorBoundary from './components/errors/ErrorBoundary';
import ErrorScreen from './components/errors/ErrorScreen';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <ThemeProvider>
        <ToastProvider>
          {/* catch the last errors here: when the app shell itself (e.g. the navigation) crashes */}
          <ErrorBoundary fallback={() => <ErrorScreen fullPage onRetry={() => window.location.reload()} />}>
            <App />
          </ErrorBoundary>
        </ToastProvider>
      </ThemeProvider>
    </I18nProvider>
  </StrictMode>,
);