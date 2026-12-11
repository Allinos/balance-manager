import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App, { loadArticles } from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { captureAttribution } from './attribution.js';
import './styles.css';

captureAttribution();

const start = () =>
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );

// An article page: load the article pages first, so the server-rendered article is replaced only once they are ready.
if (/^\/articles(\/|$)/.test(window.location.pathname)) loadArticles().catch(() => {}).finally(start);
else start();
