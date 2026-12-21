// Used by scripts/prerender.js to write every page to HTML when the site is built
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';

export { routes, SITE_URL } from './routes';
export { toolPages } from './data/toolPages';

export const render = (path: string) => renderToString(
  <StrictMode>
    <StaticRouter location={path}>
      <App />
    </StaticRouter>
  </StrictMode>,
);
