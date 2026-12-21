import type React from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomBarPreview } from './AdSlot';

interface PageLayoutProps {
  children: React.ReactNode;
  /** When true, removes default padding from the main element (e.g., for the homepage) */
  noPadding?: boolean;
}

export function PageLayout({ children, noPadding = false }: PageLayoutProps) {
  return (
    <div className="page-layout">
      <Header />
      <main
        className={`page-layout__main${noPadding ? ' page-layout__main--no-pad' : ''}`}
        id="main-content"
        tabIndex={-1}
      >
        {children}
      </main>
      <Footer />
      <BottomBarPreview />
    </div>
  );
}
