import type React from 'react';
import { Link } from 'react-router-dom';
import { SEO } from './SEO';
import { Breadcrumbs } from './ui';
import type { RouteConfig } from '../routes';

interface PageShellProps {
  route: RouteConfig;
  /** Extra breadcrumbs before the current page (Home is always first) */
  extraCrumbs?: { label: string; to: string }[];
  /** Children rendered below the hero/breadcrumbs, before the placeholder */
  children?: React.ReactNode;
  /** Whether to show the dashed placeholder box (default: true) */
  showPlaceholder?: boolean;
  /** Placeholder label override */
  placeholderLabel?: string;
  /** Placeholder description override */
  placeholderDescription?: string;
}

/**
 * Standard page shell used by every tool/info page.
 * Renders SEO metadata, breadcrumbs, H1, and an optional placeholder.
 */
export function PageShell({
  route,
  extraCrumbs = [],
  children,
  showPlaceholder = true,
  placeholderLabel = 'Coming Soon',
  placeholderDescription = 'This tool is under development. Check back soon.',
}: PageShellProps) {
  const crumbs = [
    { label: 'Home', to: '/' },
    ...extraCrumbs,
    { label: route.h1 },
  ];

  return (
    <>
      <SEO
        title={route.title}
        description={route.description}
        path={route.path}
        noIndex={!route.indexable}
      />
      <div className="container">
        {/* Breadcrumbs */}
        {crumbs.length > 1 && (
          <div className="page-shell__breadcrumbs">
            <Breadcrumbs items={crumbs} />
          </div>
        )}

        {/* Hero */}
        <div className="page-shell__hero">
          <h1 className="h1">{route.h1}</h1>
          {route.description && (
            <p className="body-lg" style={{ marginTop: '1rem', maxWidth: '640px' }}>
              {route.description}
            </p>
          )}
        </div>

        {/* Custom page content */}
        {children}

        {/* Placeholder workspace */}
        {showPlaceholder && (
          <div className="page-shell__placeholder" id="compressor-workspace">
            <span className="page-shell__placeholder-label">{placeholderLabel}</span>
            <p className="page-shell__placeholder-desc">{placeholderDescription}</p>
            <Link to="/" className="btn btn-secondary" style={{ marginTop: '0.5rem' }}>
              ← Back to Home
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
