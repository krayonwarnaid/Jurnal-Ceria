import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { JournalDataProvider } from './context/JournalDataContext';
import './index.css';

declare global {
  interface Window {
    __JURNAL_CERIA_MOUNTED__?: boolean;
    __JURNAL_CERIA_BOOT_TIMER__?: number;
  }
}

if (import.meta.env.DEV) {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        Promise.all(registrations.map((registration) => registration.unregister()))
      )
      .catch(() => {});
  }
  if ('caches' in window) {
    window.caches
      .keys()
      .then((names) => Promise.all(names.map((name) => window.caches.delete(name))))
      .catch(() => {});
  }
} else {
  try {
    registerSW({
      immediate: true,
      onRegisterError: () => {
        // Ignore service worker registration errors in unsupported contexts
      },
    });
  } catch {
    // Ignore service worker errors
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <JournalDataProvider>
        <App />
      </JournalDataProvider>
    </ErrorBoundary>
  );
}
