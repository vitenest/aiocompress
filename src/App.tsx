import type React from 'react';
import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { PageLayout } from './components/PageLayout';
import { toolPages } from './data/toolPages';
import { registerFinder } from './webmcp';

// Pages
import HomePage from './pages/HomePage';
import { SeoToolPage } from './pages/SeoToolPage';
import ToolsPage from './pages/ToolsPage';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import ContactPage from './pages/ContactPage';
import CompressionGuidePage from './pages/CompressionGuidePage';
import NotFoundPage from './pages/NotFoundPage';

// Visitors never open it, so it is loaded only there
const AdminPage = lazy(() => import('./pages/AdminPage'));

const withLayout = (page: React.ReactElement, noPadding = false) => <PageLayout noPadding={noPadding}>{page}</PageLayout>;

export default function App() {
  useEffect(registerFinder, []);

  return (
    <Routes>
      <Route path="/" element={withLayout(<HomePage />, true)} />
      {/* The key gives every page a compressor of its own, without files from the page before */}
      {toolPages.map((page) => (
        <Route key={page.path} path={page.path} element={withLayout(<SeoToolPage key={page.path} page={page} />)} />
      ))}
      <Route path="/tools" element={withLayout(<ToolsPage />)} />
      <Route path="/privacy" element={withLayout(<PrivacyPage />)} />
      <Route path="/terms" element={withLayout(<TermsPage />)} />
      <Route path="/contact" element={withLayout(<ContactPage />)} />
      <Route path="/compression-guide" element={withLayout(<CompressionGuidePage />)} />
      <Route path="/admin" element={<Suspense><AdminPage /></Suspense>} />
      <Route path="*" element={withLayout(<NotFoundPage />)} />
    </Routes>
  );
}
