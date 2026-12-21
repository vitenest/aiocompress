import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import './components/components.css';
import './pages/pages.css';
import App from './App.tsx';

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

// Pages are written to HTML when the site is built, so they only have to be brought to life here.
// This finishes before the ad script runs: React must not find ads in a page it has not seen yet.
if (root.hasChildNodes()) flushSync(() => { hydrateRoot(root, app); });
else createRoot(root).render(app);
