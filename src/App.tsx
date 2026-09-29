import type React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { PageLayout } from './components/PageLayout';

// Pages
import HomePage from './pages/HomePage';
import DynamicSeoPage from './pages/DynamicSeoPage';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import ContactPage from './pages/ContactPage';
import CompressionGuidePage from './pages/CompressionGuidePage';
import NotFoundPage from './pages/NotFoundPage';
import AdminPage from './pages/AdminPage';
import { routes } from './routes';

function withLayout(Page: React.ComponentType, noPadding = false): React.ReactElement {
  return (
    <PageLayout noPadding={noPadding}>
      <Page />
    </PageLayout>
  );
}

export default function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={withLayout(HomePage, true)} />
          
          {/* Dynamic SEO Tool Pages */}
          {routes.filter(r => !['/', '/privacy', '/terms', '/contact', '/compression-guide'].includes(r.path)).map(r => (
            <Route key={r.path} path={r.path} element={withLayout(DynamicSeoPage)} />
          ))}

          <Route path="/privacy" element={withLayout(PrivacyPage)} />
          <Route path="/terms" element={withLayout(TermsPage)} />
          <Route path="/contact" element={withLayout(ContactPage)} />
          <Route path="/compression-guide" element={withLayout(CompressionGuidePage)} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={withLayout(NotFoundPage)} />
        </Routes>
      </BrowserRouter>
    </HelmetProvider>
  );
}
