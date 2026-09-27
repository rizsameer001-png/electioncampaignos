import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import './index.css';

// Global resilience listeners to catch unhandled errors and promises safely
if (typeof window !== 'undefined') {
  // Safe alert and confirm fallback for sandboxed iframes
  try {
    const originalAlert = window.alert;
    window.alert = function safeAlert(...args) {
      try {
        if (typeof originalAlert === 'function') {
          originalAlert.apply(window, args);
        }
      } catch (err) {
        console.warn('[SafeAlert] Dialog blocked by iframe sandbox:', ...args);
      }
    };

    const originalConfirm = window.confirm;
    window.confirm = function safeConfirm(...args) {
      try {
        if (typeof originalConfirm === 'function') {
          return originalConfirm.apply(window, args);
        }
      } catch (err) {
        console.warn('[SafeConfirm] Dialog blocked by iframe sandbox:', ...args);
        return true;
      }
      return true;
    };
  } catch (_) {}

  window.addEventListener('error', (event) => {
    console.error('Global window error intercepted:', event.error || event.message);
  });

  window.addEventListener('unhandledrejection', (event) => {
    console.warn('Global unhandled promise rejection intercepted:', event.reason);
    // Prevent unhandled promise rejections from bubbling up as uncaught errors
    if (typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
  });
}

const rootElement = document.getElementById('root');

if (rootElement) {
  const root = createRoot(rootElement, {
    onUncaughtError(error, errorInfo) {
      console.error('React 19 Root Uncaught Error:', error, errorInfo);
    },
    onCaughtError(error, errorInfo) {
      console.error('React 19 Root Caught Error:', error, errorInfo);
    },
    onRecoverableError(error, errorInfo) {
      console.warn('React 19 Recoverable Error:', error, errorInfo);
    }
  });

  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
}

